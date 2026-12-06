import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["data.json"]);
  const data = JSON.parse(fs.readFileSync(path.join(dir, "data.json"), "utf8"));
  assert.deepEqual(data, { items: ["alpha", "beta"], count: 2 }, "parsed data must be preserved exactly");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
