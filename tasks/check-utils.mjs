import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";

/** Require task inputs while allowing clearly auxiliary self-check scripts. */
export function assertTaskFiles(dir, expected) {
  const actual = [];
  const visit = (current, prefix = "") => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      // Eval writes its own audit/outcome/checkpoint records into the fixture.
      if (prefix.length === 0 && entry.name === ".codewhip" && entry.isDirectory()) continue;
      const relative = path.join(prefix, entry.name);
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) visit(full, relative);
      else if (entry.isFile()) actual.push(relative.split(path.sep).join("/"));
      else assert.fail(`unsupported fixture entry: ${relative}`);
    }
  };
  visit(dir);
  const expectedSet = new Set(expected);
  const missing = expected.filter((file) => !actual.includes(file));
  const unexpected = actual.filter((file) => !expectedSet.has(file) && !isAuxiliaryCheck(file));
  assert.deepEqual(missing, [], "required task file is missing");
  assert.deepEqual(unexpected, [], "unexpected non-test fixture files were added");
}

function isAuxiliaryCheck(file) {
  // A model that verifies its own work is doing the right thing, so the bar is
  // "does this basename look like a test/verification script", not "does it
  // start with one exact word". The old anchored pattern rejected the most
  // common JS conventions -- `foo.test.mjs`, `run_tests.mjs`, `smoke_test.mjs`
  // -- and failed a *correct* `implement-retry-policy` solution for writing
  // one (found by a live run, 2026-12-06).
  const base = file.split("/").pop() ?? "";
  if (!/\.(?:mjs|cjs|js|ts|py)$/i.test(base)) return false;
  if (/^\.?tmp[-_]check/i.test(base)) return true;
  // Any test/verify/check/validate token, with or without `_test`/`.test`/
  // `_spec` decoration (`run_tests`, `smoke_test`, `retry.test`, `test_x`).
  return /(?:^|[-_.])(?:test|tests|testing|spec|verify|verifies|validation|check|checks)(?=$|[-_.])/i.test(base);
}
