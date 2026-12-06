import test from "node:test";
import assert from "node:assert/strict";
import { unknownEvalFlags, EVAL_KNOWN_FLAGS } from "./index.js";

/**
 * Regression for the 2026-12-05 finding: `cmdEval` reads flags with a plain
 * `indexOf`, so a mistyped or nonexistent flag was silently dropped and the run
 * used its defaults. That is how an 18 000-token budget got applied to suites
 * whose logs claimed otherwise — every "pass" and "fail" in those runs was
 * measured against a budget nobody had chosen.
 */

test("every real eval flag is accepted", () => {
  for (const flag of EVAL_KNOWN_FLAGS) assert.deepEqual(unknownEvalFlags([flag, "x"]), []);
});

test("the two spellings that actually bit the benchmark are rejected", () => {
  // --timeout is not --timeout-sec; --max-tokens is not --token-budget.
  assert.deepEqual(unknownEvalFlags(["--timeout", "120"]), ["--timeout"]);
  assert.deepEqual(unknownEvalFlags(["--max-tokens", "18000"]), ["--max-tokens"]);
});

test("a fully valid invocation reports nothing unknown", () => {
  assert.deepEqual(
    unknownEvalFlags([
      "--provider", "p", "--model", "m", "--max-steps", "8",
      "--token-budget", "30000", "--timeout-sec", "120", "--keep",
    ]),
    [],
  );
});

test("all unknown flags are reported in the order given", () => {
  assert.deepEqual(
    unknownEvalFlags(["--task", "t", "--timeout", "1", "--wat", "2"]),
    ["--timeout", "--wat"],
  );
});

test("non-flag arguments are never reported, even if they start with one dash", () => {
  // A prompt or path is not a flag; only `--`-prefixed tokens are validated.
  assert.deepEqual(unknownEvalFlags(["-p", "some-task", "--task", "x"]), []);
});
