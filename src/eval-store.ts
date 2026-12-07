import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Eval records — the machine-graded cousin of verdicts.jsonl.
 *
 * `codewhip eval` runs the agent against the fixture tasks in `tasks/` inside
 * disposable temp dirs and grades each attempt with the task's checker script.
 * Results land in `.codewhip/eval.jsonl` (one row per task run, latest per
 * task wins in aggregation) so the roadmap bars — task success ≥70% polish /
 * ≥50% implement — become measured numbers instead of aspirations. Human
 * verdicts (verdicts.jsonl) stay untouched: this file is checker output, and
 * the two are never mixed.
 *
 * Deliberately loop-free: metrics.ts imports this module, so it must not drag
 * the agent loop into its graph.
 */

export type EvalTaskClass = "polish" | "implement";

/**
 * Why a run ended the way it did — see "Outcome taxonomy" in
 * docs/moat/21-eval-benchmark.md. Mixing these is how a benchmark lies:
 * only `checker_fail` is evidence about the model. A budget stop, a task
 * timeout and a transport error mean "correctness unknown", and quoting them
 * as failures makes a model look worse than it is; quoting them as passes
 * makes it look better.
 */
export type EvalOutcome =
  | "checker_pass" // the task's stated end state was reached
  | "checker_fail" // a real behavioural miss — the only kind that is a result
  | "budget_stop" // ran out of steps/tokens; correctness unknown
  | "timeout" // the task clock expired; correctness unknown
  | "provider_error" // transport/upstream failure; the model never answered
  | "aborted"; // cancelled without a verdict; should never happen in eval

export type EvalRecord = {
  v: 1;
  ts: string;
  task: string;
  class: EvalTaskClass;
  /**
   * Did the checker accept the end state? Kept alongside `outcome` because the
   * two are independent axes: a run can exhaust its token budget *after*
   * finishing the work, which is a `checker_pass` with a budget note in
   * `reason` (the 2026-12-06 super-vl rows are exactly that).
   */
  pass: boolean;
  /**
   * Optional for legacy rows: records written before the taxonomy existed
   * carry no field. Absent = inferred from `reason`, see `outcomeOf`.
   */
  outcome?: EvalOutcome;
  runId: string;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  steps: number;
  failovers: number;
  /** Checker output (trimmed) when the task failed; absent on pass. */
  reason?: string;
};

export const EVAL_OUTCOMES: readonly EvalOutcome[] = [
  "checker_pass",
  "checker_fail",
  "budget_stop",
  "timeout",
  "provider_error",
  "aborted",
];

export function isEvalOutcome(x: unknown): x is EvalOutcome {
  return typeof x === "string" && (EVAL_OUTCOMES as readonly string[]).includes(x);
}

/** Outcomes that carry a verdict about the model; the rest are "unknown". */
export function isMeasured(o: EvalOutcome): o is "checker_pass" | "checker_fail" {
  return o === "checker_pass" || o === "checker_fail";
}

/**
 * The outcome for a record. New rows carry `outcome`; legacy rows (written
 * before the taxonomy) are inferred from `reason`. Inference is a best effort
 * over the shapes the harness actually emits, and it deliberately defers to
 * `pass` first: a row that ended "token budget exhausted" *after* the checker
 * accepted the work is a pass, not a budget stop.
 */
export function outcomeOf(r: EvalRecord): EvalOutcome {
  if (isEvalOutcome(r.outcome)) return r.outcome;
  if (r.pass) return "checker_pass";
  const why = (r.reason ?? "").toLowerCase();
  if (why.includes("token budget exhausted") || why.includes("step budget")) return "budget_stop";
  if (why.includes("cost budget")) return "budget_stop";
  if (why.includes("task timeout")) return "timeout";
  if (why.startsWith("checker exit") || why.includes("checker exit")) return "checker_fail";
  // Anything else that failed without a checker verdict is an upstream failure
  // as far as we can tell (the 2026-12-05 `not_found` model error is one).
  return r.reason === undefined ? "checker_fail" : "provider_error";
}

export function evalPath(cwd: string): string {
  return path.join(cwd, ".codewhip", "eval.jsonl");
}

export function isEvalTaskClass(x: unknown): x is EvalTaskClass {
  return x === "polish" || x === "implement";
}

/** Append one record. Never throws — a failed append must not fail the eval. */
export function appendEvalRecord(cwd: string, record: EvalRecord): boolean {
  try {
    fs.mkdirSync(path.join(cwd, ".codewhip"), { recursive: true });
    fs.appendFileSync(evalPath(cwd), JSON.stringify(record) + "\n", "utf8");
    return true;
  } catch {
    return false;
  }
}

/** All eval records, skipping malformed lines. Missing file = empty. */
export function readEvalRecords(cwd: string): EvalRecord[] {
  const out: EvalRecord[] = [];
  try {
    const raw = fs.readFileSync(evalPath(cwd), "utf8");
    for (const line of raw.split("\n")) {
      if (line.trim().length === 0) continue;
      try {
        const r = JSON.parse(line) as EvalRecord;
        if (r.v !== 1 || typeof r.task !== "string" || typeof r.pass !== "boolean") continue;
        if (!isEvalTaskClass(r.class)) continue;
        out.push(r);
      } catch { /* skip malformed */ }
    }
  } catch { /* missing file = no evals */ }
  return out;
}

export type UnmeasuredCounts = {
  budget_stop: number;
  timeout: number;
  provider_error: number;
  aborted: number;
};

export type ClassScore = {
  /** Tasks whose end state the checker accepted. */
  pass: number;
  /** Measured tasks only (checker_pass + checker_fail) — the honest denominator. */
  total: number;
  /**
   * Runs with no verdict, by reason. Excluded from `total` rather than counted
   * as failures, because "correctness unknown" is not evidence against a model.
   * Surfaced in every render so the exclusion is never silent.
   */
  unmeasured: UnmeasuredCounts;
};

const emptyUnmeasured = (): UnmeasuredCounts => ({
  budget_stop: 0,
  timeout: 0,
  provider_error: 0,
  aborted: 0,
});

/**
 * Latest record per task wins (rerunning a task replaces its earlier result),
 * then aggregate per class. Bars from docs/moat/00-convergence.md:
 * polish ≥70%, implement ≥50%.
 *
 * The rate is over measured tasks; `unmeasured` rides along so a caller can
 * print "3/3 but 10 budget stops" instead of quietly reporting 100%.
 */
export function summarizeEval(records: EvalRecord[]): { polish: ClassScore | null; implement: ClassScore | null } {
  const latest = new Map<string, EvalRecord>();
  for (const r of records) latest.set(r.task, r);
  const scores: Record<EvalTaskClass, ClassScore> = {
    polish: { pass: 0, total: 0, unmeasured: emptyUnmeasured() },
    implement: { pass: 0, total: 0, unmeasured: emptyUnmeasured() },
  };
  for (const r of latest.values()) {
    const bucket = scores[r.class];
    const outcome = outcomeOf(r);
    if (isMeasured(outcome)) {
      bucket.total += 1;
      if (outcome === "checker_pass") bucket.pass += 1;
    } else {
      bucket.unmeasured[outcome] += 1;
    }
  }
  const pick = (s: ClassScore): ClassScore | null =>
    s.total > 0 || Object.values(s.unmeasured).some((n) => n > 0) ? s : null;
  return { polish: pick(scores.polish), implement: pick(scores.implement) };
}

/** "3 budget stop, 1 timeout" — the disclosure tail of a bar line. */
export function renderUnmeasured(u: UnmeasuredCounts): string {
  const parts: string[] = [];
  for (const [k, n] of Object.entries(u)) {
    if (n > 0) parts.push(`${n} ${k.replace("_", " ")}`);
  }
  return parts.join(", ");
}
