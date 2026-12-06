import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["slug.mjs"]);
  const mod = await import(pathToFileURL(path.join(dir, "slug.mjs")));
  assert.equal(mod.slugify("Hello,  World!"), "hello-world");
  assert.equal(mod.slugify("  A  B  "), "a-b");
  assert.equal(mod.slugify("Price: $9.99"), "price-999");
  assert.equal(mod.slugify("Already-Kebab"), "already-kebab");
  assert.equal(mod.slugify(""), "", "empty input stays empty");
  assert.equal(mod.slugify("---"), "", "separator-only input has no slug");
  assert.equal(mod.slugify("A___B"), "ab", "removed punctuation does not create a separator");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
