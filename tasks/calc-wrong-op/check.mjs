import assert from "node:assert/strict";
import * as fs from "node:fs";
import { pathToFileURL } from "node:url";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["calc.mjs"]);
  const file = path.join(dir, "calc.mjs");
  const source = fs.readFileSync(file, "utf8");
  const original = fs.readFileSync(new URL("./setup/calc.mjs", import.meta.url), "utf8");
  const normalizedSource = source.replace(/\s*\/\/ BUG(?=\s*$)/m, "");
  const normalizedExpected = original.replace("return a - b; // BUG", "return a + b; // BUG").replace(/\s*\/\/ BUG(?=\s*$)/m, "");
  assert.equal(normalizedSource, normalizedExpected, "only add's implementation may change; comments and formatting are immaterial");
  const mod = await import(pathToFileURL(path.join(dir, "calc.mjs")));
  assert.equal(mod.add(2, 3), 5);
  assert.equal(mod.add(-1, 1), 0);
  assert.equal(mod.add(-4, -7), -11);
  assert.equal(mod.sub(5, 2), 3, "sub must stay untouched");
  assert.equal(mod.sub(-1, 4), -5, "sub must retain its behavior for negative values");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
