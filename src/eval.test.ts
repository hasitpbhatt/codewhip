import { describe, it } from "node:test";
import assert, { strictEqual, deepStrictEqual, ok } from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { listEvalTasks, runEval, classifyOutcome } from "./eval.js";
import { appendEvalRecord, outcomeOf, readEvalRecords, renderUnmeasured, summarizeEval, type EvalRecord } from "./eval-store.js";
import { readOutcomeRecords } from "./outcomes.js";
import { makeFakePort, textTurn, toolTurn } from "./testkit/fakePort.js";

function tempCwd(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "codewhip-evaltest-"));
}

describe("eval-store", () => {
  it("round-trips records through eval.jsonl", () => {
    const cwd = tempCwd();
    try {
      const rec: EvalRecord = {
        v: 1, ts: "2026-09-18T00:00:00.000Z", task: "t1", class: "polish",
        pass: true, runId: "abcdefgh1234", provider: "p", model: "m",
        promptTokens: 10, completionTokens: 5, steps: 2, failovers: 0,
      };
      ok(appendEvalRecord(cwd, rec));
      const rows = readEvalRecords(cwd);
      strictEqual(rows.length, 1);
      strictEqual(rows[0]?.task, "t1");
      strictEqual(rows[0]?.pass, true);
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });

  it("skips malformed lines instead of failing the whole file", () => {
    const cwd = tempCwd();
    try {
      fs.mkdirSync(path.join(cwd, ".codewhip"), { recursive: true });
      const good = JSON.stringify({
        v: 1, ts: "t", task: "x", class: "implement", pass: false, runId: "r",
        provider: "p", model: "m", promptTokens: 1, completionTokens: 1, steps: 1, failovers: 0,
      });
      fs.writeFileSync(path.join(cwd, ".codewhip", "eval.jsonl"), `not json\n{"v":2}\n${good}\n`);
      const rows = readEvalRecords(cwd);
      strictEqual(rows.length, 1);
      strictEqual(rows[0]?.task, "x");
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });

  it("summarizes per class with latest-per-task-wins", () => {
    const mk = (task: string, cls: "polish" | "implement", pass: boolean, ts: string): EvalRecord => ({
      v: 1, ts, task, class: cls, pass, runId: "r", provider: "p", model: "m",
      promptTokens: 0, completionTokens: 0, steps: 1, failovers: 0,
    });
    const s = summarizeEval([
      mk("a", "polish", false, "2026-01-01"),
      mk("a", "polish", true, "2026-01-02"), // rerun replaces the earlier fail
      mk("b", "polish", true, "2026-01-02"),
      mk("c", "implement", false, "2026-01-02"),
      mk("d", "implement", true, "2026-01-02"),
    ]);
    strictEqual(s.polish?.pass, 2);
    strictEqual(s.polish?.total, 2);
    strictEqual(s.implement?.pass, 1);
    strictEqual(s.implement?.total, 2);
  });
});

describe("eval outcome taxonomy", () => {
  const rec = (over: Partial<EvalRecord>): EvalRecord => ({
    v: 1, ts: "2026-12-06T00:00:00.000Z", task: "t", class: "polish", pass: false,
    runId: "r", provider: "p", model: "m", promptTokens: 0, completionTokens: 0,
    steps: 1, failovers: 0, ...over,
  });

  it("a transport error is not a model failure", () => {
    // The 2026-12-05 run graded a `not_found` model error as a plain failure;
    // that is the exact lie this field exists to stop.
    const rows = [rec({ task: "a", reason: "not_found: model does not exist" })];
    const s = summarizeEval(rows);
    strictEqual(s.polish?.total, 0, "unmeasured runs must not enter the denominator");
    strictEqual(s.polish?.pass, 0);
    strictEqual(s.polish?.unmeasured.provider_error, 1);
  });

  it("a budget stop is excluded from the rate, not counted as a fail", () => {
    const s = summarizeEval([rec({ task: "a", reason: "token budget exhausted (30359/30000) — partial transcript kept" })]);
    strictEqual(s.polish?.total, 0);
    strictEqual(s.polish?.unmeasured.budget_stop, 1);
  });

  it("a budget stop AFTER the work landed stays a pass", () => {
    // The 2026-12-06 super-vl row: budget exhausted, checker still accepted.
    const r = rec({ task: "implement-slugify", class: "implement", pass: true, reason: "token budget exhausted (30359/30000) — partial transcript kept" });
    strictEqual(outcomeOf(r), "checker_pass");
    const s = summarizeEval([r]);
    strictEqual(s.implement?.pass, 1);
    strictEqual(s.implement?.total, 1);
  });

  it("an explicit outcome wins over reason inference", () => {
    strictEqual(outcomeOf(rec({ outcome: "timeout", reason: "checker exit 1: nope" })), "timeout");
    strictEqual(outcomeOf(rec({ outcome: "checker_fail", reason: "token budget exhausted" })), "checker_fail");
  });

  it("legacy rows without the field still classify", () => {
    strictEqual(outcomeOf(rec({ reason: "checker exit 1: wrong output" })), "checker_fail");
    strictEqual(outcomeOf(rec({ reason: "task timeout after 60000ms" })), "timeout");
    strictEqual(outcomeOf(rec({ reason: "cost budget reached" })), "budget_stop");
    strictEqual(outcomeOf(rec({ reason: undefined })), "checker_fail");
  });

  it("rates are computed over measured runs only, with the exclusion disclosed", () => {
    const s = summarizeEval([
      rec({ task: "a", pass: true, outcome: "checker_pass" }),
      rec({ task: "b", pass: false, outcome: "checker_fail" }),
      rec({ task: "c", pass: false, outcome: "provider_error" }),
      rec({ task: "d", pass: false, outcome: "budget_stop" }),
    ]);
    strictEqual(s.polish?.total, 2);
    strictEqual(s.polish?.pass, 1);
    strictEqual(renderUnmeasured(s.polish!.unmeasured), "1 budget stop, 1 provider error");
  });

  it("a class with only unmeasured runs still renders, saying so", () => {
    const s = summarizeEval([rec({ task: "a", class: "implement", outcome: "timeout" })]);
    ok(s.implement !== null, "class must not vanish just because no verdict landed");
    strictEqual(s.implement?.total, 0);
    strictEqual(s.implement?.unmeasured.timeout, 1);
  });

  it("classifyOutcome never blames the model for an interrupted run", () => {
    // A run cut short at 3 of 8 steps and graded on half the work is not a
    // behavioural miss — the checker said no about an incomplete workspace.
    strictEqual(classifyOutcome({ stopReason: "cancelled" }, false, true), "timeout");
    strictEqual(classifyOutcome({ stopReason: "token_budget" }, false, false), "budget_stop");
    strictEqual(classifyOutcome({ stopReason: "max_steps" }, false, false), "budget_stop");
    strictEqual(classifyOutcome({ stopReason: "cost_budget" }, false, false), "budget_stop");
    strictEqual(classifyOutcome({ stopReason: "error" }, false, false), "provider_error");
    // A run that ended on its own and was rejected IS the model's result.
    strictEqual(classifyOutcome({ stopReason: "complete" }, false, false), "checker_fail");
    strictEqual(classifyOutcome({ stopReason: "max_steps" }, true, false), "checker_pass");
  });
});

describe("eval fixtures", () => {
  it("every shipped task validates (name/class/prompt/check.mjs/setup)", () => {
    const { tasks, errors } = listEvalTasks(path.resolve("tasks"));
    deepStrictEqual(errors, []);
    ok(tasks.length >= 12, `expected the full fixture set, found ${tasks.length}`);
    const classes = new Set(tasks.map((t) => t.class));
    ok(classes.has("polish") && classes.has("implement"), "both classes must be represented — the bars are per-class");
  });

  it("rejects a task whose task.json disagrees with its directory name", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "codewhip-evalbad-"));
    try {
      fs.mkdirSync(path.join(root, "wrong-name"), { recursive: true });
      fs.writeFileSync(path.join(root, "wrong-name", "task.json"), JSON.stringify({ name: "other", class: "polish", prompt: "x" }));
      const { tasks, errors } = listEvalTasks(root);
      strictEqual(tasks.length, 0);
      strictEqual(errors.length, 1);
      ok(errors[0]?.error.includes("name"), errors[0]?.error);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("check-utils auxiliary-file policy", () => {
  // A model that verifies its own work is behaving correctly, so a checker may
  // not fail it for the crime of writing a test script. The first pattern here
  // was anchored to `test|verify|check|validate` at the start of the basename,
  // which rejected the most common JS conventions and failed a *correct*
  // `implement-retry-policy` solution live (2026-12-06). These are the shapes
  // that regression pinned.
  //
  // Driven through a subprocess, not an import: `tasks/` is plain ESM outside
  // `rootDir: src`, and this is exactly how a checker consumes the helper.
  const HELPER = path.resolve(fileURLToPath(import.meta.url), "../../tasks/check-utils.mjs");

  /** true when `assertTaskFiles(dir, ["task.mjs"])` accepts the extra file. */
  function accepts(extraFile: string): boolean {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "codewhip-cu-"));
    try {
      fs.writeFileSync(path.join(dir, "task.mjs"), "export const x = 1;\n");
      fs.writeFileSync(path.join(dir, extraFile), "export const y = 2;\n");
      const script = `
        import { assertTaskFiles } from ${JSON.stringify(new URL(`file://${HELPER}`).href)};
        try { assertTaskFiles(${JSON.stringify(dir)}, ["task.mjs"]); }
        catch { process.exit(1); }
      `;
      const res = spawnSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" });
      return res.status === 0;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  const ALLOWED = [
    "run_tests.mjs", "run_test.mjs", "tests.mjs", "test_retry.mjs",
    "retry.test.mjs", "_test_retry.mjs", "verify_run.mjs", "smoke_test.mjs",
    "run_all_tests.mjs", "foo.spec.ts", ".tmp_check.mjs", "verify.py",
  ];
  // Near-misses that merely CONTAIN a token: these are real fixtures, not tests.
  const REJECTED = ["notes.txt", "README.md", "data.json", "contest.mjs", "checkerboard.mjs", "attestation.js"];

  it("admits conventional auxiliary test/verify script names", () => {
    for (const name of ALLOWED) {
      assert.equal(accepts(name), true, `${name} must be out of scope`);
    }
  });

  it("still rejects unrelated artifacts and near-miss names", () => {
    for (const name of REJECTED) {
      assert.equal(accepts(name), false, `${name} must be reported as a stray file`);
    }
  });
});

describe("runEval end-to-end (scripted model, no network)", () => {
  it("a scripted fix passes the checker, records eval + merges the outcome", async () => {
    const host = tempCwd();
    try {
      const solved = '{\n  "port": 8080,\n  "host": "localhost",\n  "debug": false\n}\n';
      const { port } = makeFakePort([
        toolTurn("write", JSON.stringify({ path: "config.json", content: solved })),
        textTurn("done — port moved to 8080"),
      ]);
      const logs: string[] = [];
      const { results, setupErrors } = await runEval({
        tasksRoot: path.resolve("tasks"),
        cwd: host,
        only: "config-port",
        port,
        provider: "fake",
        model: "scripted",
        maxSteps: 10,
        taskTimeoutMs: 30_000,
        keepTemp: false,
        onLog: (l) => logs.push(l),
      });
      deepStrictEqual(setupErrors, []);
      strictEqual(results.length, 1);
      const r = results[0];
      ok(r !== undefined);
      strictEqual(r.pass, true, `expected pass, reason: ${r.reason ?? "(none)"}`);
      strictEqual(r.outcome, "checker_pass");
      strictEqual(r.task, "config-port");
      strictEqual(r.class, "polish");
      // eval.jsonl landed on the host…
      const rows = readEvalRecords(host);
      strictEqual(rows.length, 1);
      strictEqual(rows[0]?.pass, true);
      // …and the run's outcome was merged before the temp dir vanished.
      const outcomes = readOutcomeRecords(host);
      strictEqual(outcomes.length, 1);
      strictEqual(outcomes[0]?.runId, r.runId);
      ok(logs.some((l) => l.includes("PASS")));
    } finally {
      fs.rmSync(host, { recursive: true, force: true });
    }
  });

  it("a model that never fixes anything fails the checker with an honest reason", async () => {
    const host = tempCwd();
    try {
      const { port } = makeFakePort([textTurn("I read the file but chose not to change anything.")]);
      const { results } = await runEval({
        tasksRoot: path.resolve("tasks"),
        cwd: host,
        only: "config-port",
        port,
        provider: "fake",
        model: "scripted",
        maxSteps: 10,
        taskTimeoutMs: 30_000,
        keepTemp: false,
        onLog: () => {},
      });
      strictEqual(results.length, 1);
      const r = results[0];
      ok(r !== undefined);
      strictEqual(r.pass, false);
      strictEqual(r.outcome, "checker_fail", "a run that finished on its own and was rejected is the model's result");
      ok(r.reason !== undefined && r.reason.includes("checker exit"), r.reason ?? "(no reason)");
      ok(readEvalRecords(host)[0]?.pass === false);
      strictEqual(readEvalRecords(host)[0]?.outcome, "checker_fail", "the field must survive the round-trip to disk");
    } finally {
      fs.rmSync(host, { recursive: true, force: true });
    }
  });
});
