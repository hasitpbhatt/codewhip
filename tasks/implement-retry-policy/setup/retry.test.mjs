import assert from "node:assert/strict";
import { MAX_ATTEMPTS, shouldRetry } from "./retry.mjs";

assert.equal(MAX_ATTEMPTS, 3);
assert.equal(typeof shouldRetry, "function");
