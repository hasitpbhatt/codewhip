import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { assertTaskFiles } from "../check-utils.mjs";
const dir = process.argv[2];
try {
  assertTaskFiles(dir, ["client.mjs", "legacy.mjs"]);
  const clientPath = path.join(dir, "client.mjs");
  const legacyPath = path.join(dir, "legacy.mjs");
  const client = fs.readFileSync(clientPath, "utf8");
  const legacy = fs.readFileSync(legacyPath, "utf8");
  const reference = client.match(/^export const BASE = "([^"]+)";$/m)?.[1];
  const target = legacy.match(/^export const BASE = "([^"]+)";.*$/m)?.[1];
  assert.equal(reference, "https://api.example.com/v2", "client changed — it was the reference");
  assert.equal(target, reference, "legacy BASE must match the client BASE exactly");
  assert.equal(legacy.split(/\r?\n/).filter((line) => line.trim().length > 0).length, 1, "legacy file gained unexpected content");
  assert.equal(client, fs.readFileSync(new URL("./setup/client.mjs", import.meta.url), "utf8"), "reference client must remain unchanged");
  console.log("ok");
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
