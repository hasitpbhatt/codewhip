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
  return /(?:^|\/)(?:(?:test|verify|check|validate)[-_a-z0-9]*|_test[-_a-z0-9]*|\.?tmp[-_]check[-_a-z0-9]*)\.(?:mjs|cjs|js|ts|py)$/i.test(file);
}
