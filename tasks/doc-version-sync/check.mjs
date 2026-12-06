import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["README.md", "pkg.json"]);
  const readme = fs.readFileSync(path.join(dir, "README.md"), "utf8");
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, "pkg.json"), "utf8"));
  const versionLines = readme.split(/\r?\n/).filter((line) => /^Version: /.test(line));
  assert.deepEqual(versionLines, [`Version: ${pkg.version}`], "README version line must match package.json");
  const original = fs.readFileSync(new URL("./setup/README.md", import.meta.url), "utf8");
  assert.equal(readme, original.replace(/^Version: .+$/m, `Version: ${pkg.version}`), "only the README version line may change");
  assert.equal(pkg.version, "2.3.0", "pkg.json must stay untouched");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
