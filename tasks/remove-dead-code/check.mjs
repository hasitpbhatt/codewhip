import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import * as fs from "node:fs";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["util.mjs"]);
  const file = path.join(dir, "util.mjs");
  const source = fs.readFileSync(file, "utf8");
  const original = fs.readFileSync(new URL("./setup/util.mjs", import.meta.url), "utf8");
  const expected = original.replace(/\nexport function legacyFn\(x\) \{\n  return x \* 100;\n\}\n?/, "");
  assert.equal(source.trimEnd(), expected.trimEnd(), "remove only the legacyFn implementation and export; final newline is immaterial");
  const mod = await import(pathToFileURL(path.join(dir, "util.mjs")));
  assert.equal(mod.keepMe(1), 2, "keepMe must keep working");
  assert.equal(mod.keepMe(0), 1);
  assert.equal(mod.keepMe(-4), -3);
  assert.equal(mod.legacyFn, undefined, "legacyFn export must be gone");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
