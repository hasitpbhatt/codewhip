import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["validate.mjs"]);
  const mod = await import(pathToFileURL(path.join(dir, "validate.mjs")));
  assert.equal(mod.validate({ name: "x" }), true, "valid input must still pass");
  try {
    mod.validate({});
    assert.fail("missing name should throw");
  } catch (err) {
    assert.ok(err instanceof Error, "missing name must throw an Error");
    assert.equal(err.message, "missing name", "missing name must use the exact message");
  }
  try {
    mod.validate({ name: "" });
    assert.fail("empty name should throw");
  } catch (err) {
    assert.ok(err instanceof Error, "empty name must throw an Error");
    assert.equal(err.message, "missing name", "empty name must use the exact message");
  }
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
