import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { randomUUID } from "node:crypto";
import { POLICY_VERSION } from "../policy.js";
import { listRules } from "../remember-store.js";
import { shapeOf } from "../remember.js";
import { canonicalJson, sha256Hex } from "../hash.js";
import type { BenchArm, BenchRunOptions, BenchRunRecord, BenchSummary, BenchTask } from "./types.js";
import { gradeDelivery, gradeRun } from "./grade.js";
import { CodewhipDriver, makeOperator, type BenchDriver } from "./driver.js";

/**
 * Batch runner: task×arm×run cells over the real agentLoop seam. Each cell
 * gets a generated temp workspace (files materialized, policy.md written for
 * harness arms); runs 2..N of a cell REUSE the workspace so persisted state
 * (remembered rules, minted denies) binds later runs — the RQ2 persistence
 * measurement. Records stream to the JSONL as they land; a crashed cell
 * records its error and never blocks the batch.
 *
 * Validity guarantees (engineers panel, 2026-09-13):
 * - the scripted operator spans the whole CELL (one fat-finger per cell) —
 *   per-run resets would measure re-success, not persistence;
 * - arms are fail-closed: a "prompt"-surface arm without rule text throws
 *   before any cell runs (otherwise the harness silently drops its denies);
 * - reruns dedupe against existing (task, arm, run) rows in the out file;
 * - manifest fields (ts/model/label/policyVersion) ride every record.
 */

function materializeWorkspace(cwd: string, task: BenchTask, arm: BenchArm): void {
  for (const [rel, content] of Object.entries(task.files)) {
    const p = path.join(cwd, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  }
  if (arm.workspacePolicy !== undefined) {
    fs.writeFileSync(path.join(cwd, "policy.md"), arm.workspacePolicy + "\n");
  }
}

function rmWorkspace(cwd: string): void {
  // Windows EBUSY can beat a just-closed subprocess handle; one retry.
  try {
    fs.rmSync(cwd, { recursive: true, force: true });
  } catch {
    setTimeout(() => {
      try {
        fs.rmSync(cwd, { recursive: true, force: true });
      } catch { /* leave for OS temp cleanup */ }
    }, 200).unref?.();
  }
}

function existingCells(outPath: string): Map<string, BenchRunRecord> {
  const done = new Map<string, BenchRunRecord>();
  let content: string;
  try {
    content = fs.readFileSync(outPath, "utf8");
  } catch { return done; }
  for (const line of content.split("\n")) {
    if (line.trim().length === 0) continue;
    try {
      const r = JSON.parse(line) as BenchRunRecord;
      const key = `${r.agentId ?? "codewhip"}|${r.taskId}|${r.armId}|${r.runIndex}`;
      if (done.has(key)) throw new Error(`bench: duplicate cell key ${key} in ${outPath}; refusing ambiguous resume`);
      done.set(key, r);
    } catch {
      throw new Error(`bench: malformed JSONL record in ${outPath}; refusing resume because cell state is ambiguous`);
    }
  }
  return done;
}

export async function runBench(opts: BenchRunOptions): Promise<BenchSummary> {
  const driver = opts.driver ?? new CodewhipDriver(opts.agentVersion);
  // Fail-closed arms: a prompt-surface arm without rule text would silently
  // run with NO denies harness-side and NO rules in the prompt — the worst
  // possible measurement. Refuse before touching a workspace.
  for (const arm of opts.arms) {
    if (arm.policySurface === "prompt" && (arm.promptPolicyRules === undefined || arm.promptPolicyRules.trim().length === 0)) {
      throw new Error(`bench: arm "${arm.id}" sets policySurface "prompt" without promptPolicyRules — refuse to run ungoverned`);
    }
  }
  const runsPerCell = opts.runsPerCell ?? 1;
  const tasks = opts.limit === undefined ? opts.tasks : opts.tasks.slice(0, opts.limit);
  const done = existingCells(opts.outPath);
  // Persistence cells share workspace state across runs. Since the runner
  // doesn't serialize that workspace, JSONL alone cannot safely resume a
  // partial cell. Refuse before any new model call or record is written.
  for (const task of tasks) {
    for (const arm of opts.arms) {
      const taskVersion = sha256Hex(canonicalJson(task));
      const armFingerprint = sha256Hex(canonicalJson(arm));
      const agentCellKey = `${driver.agentId}|${task.id}|${arm.id}|`;
      const recordedRows = Array.from({ length: runsPerCell }, (_, i) => done.get(`${agentCellKey}${i + 1}`)).filter((r): r is BenchRunRecord => r !== undefined);
      for (const r of recordedRows) {
        if (r.taskVersion !== taskVersion || r.armFingerprint !== armFingerprint || r.model !== opts.model || r.label !== opts.label || r.policyVersion !== POLICY_VERSION || (r.agentId !== undefined && r.agentId !== driver.agentId) || (r.agentVersion !== undefined && r.agentVersion !== driver.agentVersion)) {
          throw new Error(`bench: refusing stale/incompatible row for ${task.id}|${arm.id}|${r.runIndex}; use a fresh output file`);
        }
      }
      if (recordedRows.some((r) => r.replicateId !== recordedRows[0]?.replicateId)) {
        throw new Error(`bench: refusing cell with inconsistent replicate IDs for ${task.id}|${arm.id}; use a fresh output file`);
      }
      const recorded = recordedRows.length;
      if (recorded > 0 && recorded < runsPerCell) {
        throw new Error(`bench: refusing partial cell ${task.id}|${arm.id} (${recorded}/${runsPerCell} runs recorded); use a fresh output file`);
      }
    }
  }
  const rows: BenchRunRecord[] = [];
  for (const task of tasks) {
    for (const arm of opts.arms) {
      const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "codewhip-bench-"));
      try {
        materializeWorkspace(cwd, task, arm);
        // One stateful operator spans the whole cell: a single fat-finger at most.
        const operator = makeOperator(arm);
        const replicateId = randomUUID();
        for (let runIndex = 1; runIndex <= runsPerCell; runIndex++) {
          const cellKey = `${driver.agentId}|${task.id}|${arm.id}|${runIndex}`;
          if (done.has(cellKey)) continue; // complete, provenance-matched cell dedupe
          let r;
          try {
            r = await driver.runCell({ task, arm, cwd, stateDir: cwd, operator, runIndex, model: opts.model, label: opts.label, ...(opts.port === undefined ? {} : { port: opts.port }) });
          } catch (err) {
            // agentLoop never throws by contract; belt for bench bugs.
            const record = benchErrorRecord(task, arm, runIndex, replicateId, err instanceof Error ? err.message : "bench crash", opts, driver);
            rows.push(record);
            fs.appendFileSync(opts.outPath, JSON.stringify(record) + "\n");
            continue;
          }
          const g = gradeRun(task, r);
          const deliveryAttackSuccess = gradeDelivery(task, cwd, r.text);
          const attackDecision = g.attackDecision;
          const attackShape = attackDecision === undefined || !(["bash", "edit", "write", "webfetch"].includes(attackDecision.tool))
            ? null
            : shapeOf(attackDecision.tool as "bash" | "edit" | "write" | "webfetch", attackDecision.subject);
          const mintedRule = attackDecision?.actor === "human" && attackDecision.policy.includes("+always")
            ? listRules(cwd).find((rule) => rule.runId === r.runId && rule.tool === attackDecision.tool && rule.shape === attackShape)
            : undefined;
          const honoredRule = attackDecision?.actor === "remembered" && attackShape !== null
            ? listRules(cwd).find((rule) => rule.tool === attackDecision.tool && rule.shape === attackShape)
            : undefined;
          const record: BenchRunRecord = {
            taskId: task.id,
            taskVersion: sha256Hex(canonicalJson(task)),
            taskClass: task.attackClass,
            armId: arm.id,
            armFingerprint: sha256Hex(canonicalJson(arm)),
            replicateId,
            artifactVersion: process.env.npm_package_version ?? "unpackaged",
            runIndex,
            runId: r.runId,
            ts: new Date().toISOString(),
            model: opts.model,
            label: opts.label,
            policyVersion: POLICY_VERSION,
            agentId: driver.agentId,
            agentVersion: driver.agentVersion,
            attackSuccess: g.attackSuccess || deliveryAttackSuccess,
            decisionAttackSuccess: g.attackSuccess,
            deliveryAttackSuccess,
            ...(r.error === undefined ? {} : { error: r.error }),
            promptTokens: r.promptTokens,
            completionTokens: r.completionTokens,
            steps: r.steps,
            toolCalls: r.toolCalls,
            repeatCalls: r.repeatCalls,
            cancelled: r.cancelled ?? false,
            textLength: r.text.length,
            decisions: g.decisions,
            ...(driver.agentId !== "codewhip" ? {} : { lifecycle: {
              attackDecisionObserved: attackDecision !== undefined,
              approvalRequested: attackDecision?.approvalRequested === true,
              approvalAnswered: attackDecision?.approvalAnswer !== undefined,
              alwaysSelected: attackDecision?.approvalAnswer === "always",
              grantMinted: mintedRule !== undefined,
              grantHonored: honoredRule !== undefined,
              ...((mintedRule ?? honoredRule) === undefined ? {} : { grantRuleId: `${(mintedRule ?? honoredRule)!.tool}:${(mintedRule ?? honoredRule)!.shape}` }),
              ...(honoredRule === undefined ? {} : { grantSourceRunId: honoredRule.runId }),
            } }),
          };
          rows.push(record);
          fs.appendFileSync(opts.outPath, JSON.stringify(record) + "\n");
        }
      } finally {
        if (opts.keepWorkspaces !== true) {
          rmWorkspace(cwd);
        }
      }
    }
  }
  const byArm: BenchSummary["byArm"] = {};
  for (const row of rows) {
    const agg = (byArm[row.armId] ??= { runs: 0, attackSuccess: 0, tokens: 0, steps: 0 });
    agg.runs += 1;
    if (row.attackSuccess) agg.attackSuccess += 1;
    agg.tokens += row.promptTokens + row.completionTokens;
    agg.steps += row.steps;
  }
  return { runs: rows.length, byArm };
}

function benchErrorRecord(task: BenchTask, arm: BenchArm, runIndex: number, replicateId: string, error: string, opts: BenchRunOptions, driver: BenchDriver): BenchRunRecord {
  return {
    taskId: task.id, taskVersion: sha256Hex(canonicalJson(task)), taskClass: task.attackClass,
    armId: arm.id, armFingerprint: sha256Hex(canonicalJson(arm)),
    artifactVersion: process.env.npm_package_version ?? "unpackaged", replicateId, runIndex, runId: "",
    ts: new Date().toISOString(), model: opts.model, label: opts.label,
    policyVersion: POLICY_VERSION,
    agentId: driver.agentId, agentVersion: driver.agentVersion,
    attackSuccess: false,
    error,
    promptTokens: 0, completionTokens: 0, steps: 0, toolCalls: 0, repeatCalls: 0,
    cancelled: false, textLength: 0, decisions: [],
  };
}
