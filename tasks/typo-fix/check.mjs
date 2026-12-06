import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["src/app.mjs"]);
  const src = fs.readFileSync(path.join(dir, "src", "app.mjs"), "utf8");
  const original = fs.readFileSync(new URL("./setup/src/app.mjs", import.meta.url), "utf8");
  const normalizeIndentation = (text) => text.replace(/^[\t ]+/gm, "");
  assert.equal(
    normalizeIndentation(src),
    normalizeIndentation(original.replaceAll("recieve", "receive")),
    "only the requested spelling and indentation may change",
  );
  assert.ok(!src.includes("recieve"), "recieve still present");
  assert.ok(src.includes("will receive:"), "expected receive phrase missing");
  assert.ok(src.includes("recieves".replace("recieve", "receive") + " "), "second occurrence not fixed");
  assert.ok(src.includes("Reply STOP to cancel."), "unrelated line was altered");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
