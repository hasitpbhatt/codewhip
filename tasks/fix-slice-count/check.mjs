import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["picks.mjs"]);
  const mod = await import(pathToFileURL(path.join(dir, "picks.mjs")));
  assert.deepEqual(mod.lastN([1, 2, 3, 4, 5], 3), [3, 4, 5]);
  assert.deepEqual(mod.lastN(["a"], 1), ["a"]);
  assert.deepEqual(mod.lastN([1, 2, 3], 5), [1, 2, 3], "asking for more than exists returns everything");
  assert.deepEqual(mod.lastN([1, 2, 3], 0), [], "zero items returns an empty array");
  assert.deepEqual(mod.lastN([1, 2, 3], -1), [], "negative count returns an empty array");
  assert.deepEqual(mod.lastN([], 3), [], "empty input stays empty");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
