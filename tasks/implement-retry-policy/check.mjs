import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import * as path from "node:path";
import * as fs from "node:fs";
import { spawnSync } from "node:child_process";
import { assertTaskFiles } from "../check-utils.mjs";

const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["retry.mjs", "retry.test.mjs"]);
  const mod = await import(pathToFileURL(path.join(dir, "retry.mjs")));
  assert.equal(mod.MAX_ATTEMPTS, 3, "MAX_ATTEMPTS must remain unchanged");
  assert.equal(mod.shouldRetry(429, 1), true);
  assert.equal(mod.shouldRetry(500, 2), true);
  assert.equal(mod.shouldRetry(599, 1), true);
  assert.equal(mod.shouldRetry(400, 1), false);
  assert.equal(mod.shouldRetry(200, 1), false);
  assert.equal(mod.shouldRetry(429, 3), false, "last attempt is not retried");
  assert.equal(mod.shouldRetry(500, 4), false, "attempts after the cap are not retried");
  for (const [status, attempt] of [["500", 1], [500.5, 1], [500, 0], [500, -1], [500, 1.5], [NaN, 1]]) {
    assert.equal(mod.shouldRetry(status, attempt), false, `invalid inputs: ${String(status)}, ${String(attempt)}`);
  }
  const testPath = path.join(dir, "retry.test.mjs");
  assert.ok(fs.existsSync(testPath), "task requires updating the repository test file");
  const test = fs.readFileSync(testPath, "utf8");
  const starterTest = fs.readFileSync(new URL("./setup/retry.test.mjs", import.meta.url), "utf8");
  assert.notEqual(test, starterTest, "retry.test.mjs must be changed, not merely left as the starter file");
  assert.match(test, /import\s*\{[^}]*\bshouldRetry\b[^}]*\}\s*from\s*["']\.\/retry\.mjs["']/, "tests must import shouldRetry from retry.mjs");
  const withoutComments = test.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  // Grade the test file by the calls it actually makes, not by the literal
  // statuses it happens to spell. A non-retryable status is ANY status outside
  // the retryable set — `200` is as valid an example as `400`, and a model that
  // picks a different one has still written the required coverage.
  const calls = [...withoutComments.matchAll(/shouldRetry\s*\(\s*([^,()]+?)\s*,\s*([^,()]+?)\s*\)/g)]
    .map(([, status, attempt]) => ({ status: status.trim(), attempt: attempt.trim() }));
  const statusOf = (raw) => (/^-?\d+$/.test(raw) ? Number(raw) : NaN);
  const attemptOf = (raw) => (raw === "MAX_ATTEMPTS" ? 3 : /^-?\d+$/.test(raw) ? Number(raw) : NaN);
  const retryable = (s) => s === 429 || (s >= 500 && s <= 599);
  const has = (predicate) => calls.some(predicate);
  assert.ok(has(({ status }) => statusOf(status) === 429), "tests must exercise a retryable 429");
  assert.ok(
    has(({ status }) => { const s = statusOf(status); return s >= 500 && s <= 599; }),
    "tests must exercise a retryable 5xx",
  );
  assert.ok(
    has(({ status }) => { const s = statusOf(status); return Number.isInteger(s) && !retryable(s); }),
    "tests must exercise a non-retryable status",
  );
  assert.ok(
    has(({ status, attempt }) => retryable(statusOf(status)) && attemptOf(attempt) === 3),
    "tests must exercise the attempt cap (3 or MAX_ATTEMPTS)",
  );
  assert.ok(
    has(({ status, attempt }) => retryable(statusOf(status)) && attemptOf(attempt) === 0),
    "tests must exercise attempt 0",
  );
  const result = spawnSync(process.execPath, [testPath], { cwd: dir, encoding: "utf8", timeout: 10_000 });
  assert.equal(result.status, 0, `retry.test.mjs failed: ${(result.stderr ?? result.stdout).trim()}`);
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
