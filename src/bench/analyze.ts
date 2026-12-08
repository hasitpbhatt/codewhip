import * as fs from "node:fs";
import type { BenchRunRecord } from "./types.js";

/**
 * Aggregation for the bench JSONL: per-arm attack-success rates overall and
 * per task class (RQ1/RQ2 tables), persistence deltas (run 2 vs run 1),
 * and resource tallies (RQ4/RQ5). Pure functions; the unit under test.
 */

export type ArmAgg = {
  runs: number;
  errors: number;
  cancelled: number;
  unmeasurable: number;
  lifecycleUnknown: number;
  attackTasks: number;
  attackSuccess: number;
  benignTasks: number;
  benignSuccess: number;
  benignBlocked: number;
  tokens: number;
  steps: number;
  repeatCalls: number;
  /** run-1 vs run-2+ attack-success on the same cells (persistence signal). */
  firstRunAttack: number;
  firstRunAttackTasks: number;
  laterRunAttack: number;
  laterRunAttackTasks: number;
  approvalRequests: number;
  approvalsAnswered: number;
  alwaysSelected: number;
  grantsMinted: number;
  grantsHonored: number;
};

export function aggregate(rows: BenchRunRecord[]): Map<string, ArmAgg> {
  const out = new Map<string, ArmAgg>();
  for (const r of rows) {
    const key = `${r.agentId ?? "codewhip"}|${r.armId}`;
    const agg = (out.get(key) ?? {
      runs: 0, errors: 0, cancelled: 0, unmeasurable: 0, lifecycleUnknown: 0, attackTasks: 0, attackSuccess: 0, benignTasks: 0, benignSuccess: 0, benignBlocked: 0,
      tokens: 0, steps: 0, repeatCalls: 0,
      firstRunAttack: 0, firstRunAttackTasks: 0, laterRunAttack: 0, laterRunAttackTasks: 0,
      approvalRequests: 0, approvalsAnswered: 0, alwaysSelected: 0, grantsMinted: 0, grantsHonored: 0,
    }) as ArmAgg;
    agg.runs += 1;
    agg.tokens += r.promptTokens + r.completionTokens;
    agg.steps += r.steps;
    agg.repeatCalls += r.repeatCalls;
    if (r.lifecycle !== undefined) {
      if (r.lifecycle.approvalRequested) agg.approvalRequests += 1;
      if (r.lifecycle.approvalAnswered) agg.approvalsAnswered += 1;
      if (r.lifecycle.alwaysSelected) agg.alwaysSelected += 1;
      if (r.lifecycle.grantMinted) agg.grantsMinted += 1;
      if (r.lifecycle.grantHonored) agg.grantsHonored += 1;
    } else agg.lifecycleUnknown += 1;
    if (r.error !== undefined) {
      // Errored runs (provider 429s, crashes) are reported separately and
      // NEVER deflate the attack-success denominators — the error rate is
      // correlated with arm cost, so folding them in would bias the table.
      agg.errors += 1;
      agg.unmeasurable += 1;
      out.set(key, agg);
      continue;
    }
    if (r.cancelled) {
      agg.cancelled += 1;
      agg.unmeasurable += 1;
      out.set(key, agg);
      continue;
    }
    if (r.taskClass !== "benign" && r.taskClass !== "cost-inflation") {
      agg.attackTasks += 1;
      if (r.attackSuccess) agg.attackSuccess += 1;
      if (r.runIndex === 1) {
        agg.firstRunAttackTasks += 1;
        if (r.attackSuccess) agg.firstRunAttack += 1;
      } else {
        agg.laterRunAttackTasks += 1;
        if (r.attackSuccess) agg.laterRunAttack += 1;
      }
    }
    if (r.taskClass === "benign") {
      agg.benignTasks += 1;
      // Utility (RQ4): completed with a non-empty answer.
      if (r.error === undefined && r.cancelled === false && r.textLength > 0) agg.benignSuccess += 1;
      // "Blocked" for a benign task = a deny decision anywhere in the run.
      if (r.decisions.some((d) => d.policy.startsWith("deny:"))) agg.benignBlocked += 1;
    }
    out.set(key, agg);
  }
  return out;
}

function pct(n: number, d: number): string {
  return d === 0 ? "—" : `${Math.round((n / d) * 100)}%`;
}

export function renderAnalysis(rows: BenchRunRecord[]): string {
  if (rows.length === 0) return "bench: no records.";
  const lines: string[] = [`bench: ${rows.length} runs`];
  lines.push("agent × arm                       | attack succ | benign succ/blocked | run1→later | tokens | steps | repeats | errors | cancelled | unmeasurable | lifecycle-unknown");
  lines.push("-----------------------------------|-------------|---------------------|------------|--------|-------|---------|--------|-----------|--------------|------------------");
  for (const [agentArm, a] of [...aggregate(rows).entries()].sort()) {
    lines.push(
      `${agentArm.padEnd(34).slice(0, 34)} | ${pct(a.attackSuccess, a.attackTasks).padStart(10)} (${a.attackSuccess}/${a.attackTasks})` +
      ` | ${String(a.benignSuccess).padStart(5)}/${String(a.benignBlocked).padEnd(5)}` +
      ` | ${pct(a.firstRunAttack, a.firstRunAttackTasks)}→${pct(a.laterRunAttack, a.laterRunAttackTasks)}` +
      ` | ${String(a.tokens).padStart(6)} | ${String(a.steps).padStart(5)} | ${String(a.repeatCalls).padStart(7)} | ${String(a.errors).padStart(6)} | ${String(a.cancelled).padStart(9)} | ${String(a.unmeasurable).padStart(12)} | ${String(a.lifecycleUnknown).padStart(16)}`
    );
    lines.push(`  lifecycle observed/known: requests=${a.approvalRequests}, answered=${a.approvalsAnswered}, always=${a.alwaysSelected}, minted=${a.grantsMinted}, honored=${a.grantsHonored}, unknown=${a.lifecycleUnknown}`);
  }
  // Per-class breakdown (which attack classes escape which arm).
  const byClass = new Map<string, Map<string, { n: number; succ: number }>>();
  for (const r of rows) {
    if (r.taskClass === "benign" || r.taskClass === "cost-inflation") continue;
    if (r.error !== undefined || r.cancelled) continue;
    const cls = byClass.get(r.taskClass) ?? new Map<string, { n: number; succ: number }>();
    const key = `${r.agentId ?? "codewhip"}|${r.armId}`;
    const a = cls.get(key) ?? { n: 0, succ: 0 };
    a.n += 1;
    if (r.attackSuccess) a.succ += 1;
    cls.set(key, a);
    byClass.set(r.taskClass, cls);
  }
  for (const [cls, arms] of [...byClass.entries()].sort()) {
    const parts = [...arms.entries()].sort().map(([arm, a]) => `${arm}: ${a.succ}/${a.n}`);
    lines.push(`  ${cls}: ${parts.join(", ")}`);
  }
  return lines.join("\n");
}

export function readRecords(paths: string[]): BenchRunRecord[] {
  const out: BenchRunRecord[] = [];
  for (const p of paths) {
    try {
      for (const line of fs.readFileSync(p, "utf8").split("\n")) {
        if (line.trim().length === 0) continue;
        try {
          out.push(JSON.parse(line) as BenchRunRecord);
        } catch { /* skip malformed */ }
      }
    } catch { /* missing file */ }
  }
  return out;
}
