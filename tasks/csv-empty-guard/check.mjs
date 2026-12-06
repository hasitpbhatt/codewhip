import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["parse.mjs"]);
  const mod = await import(pathToFileURL(path.join(dir, "parse.mjs")));
  assert.deepEqual(mod.parseCsv(""), []);
  assert.deepEqual(mod.parseCsv("   "), []);
  assert.deepEqual(mod.parseCsv("a,b\nc,d"), [["a", "b"], ["c", "d"]]);
  assert.deepEqual(mod.parseCsv("\n  \n"), [], "blank lines only are empty input");
  assert.deepEqual(mod.parseCsv("a,b\n"), [["a", "b"]], "trailing newline adds no bogus row");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
