import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tasksRoot = path.join(root, "tasks");
const solutions = {
  "api-url-consistency": (dir) => write(dir, "legacy.mjs", 'export const BASE = "https://api.example.com/v2"; // old\n'),
  "calc-wrong-op": (dir) => {
    const file = path.join(dir, "calc.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("return a - b; // BUG", "return a + b; // BUG"));
  },
  "config-port": (dir) => {
    const file = path.join(dir, "config.json");
    const config = JSON.parse(fs.readFileSync(file, "utf8"));
    config.port = 8080;
    fs.writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
  },
  "csv-empty-guard": (dir) => write(dir, "parse.mjs", 'export function parseCsv(s){if(!s.trim())return [];return s.trim().split("\\n").map(x=>x.split(","))}\n'),
  "doc-version-sync": (dir) => {
    const file = path.join(dir, "README.md");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Version: 1.0.0", "Version: 2.3.0"));
  },
  "error-message-format": (dir) => write(dir, "validate.mjs", 'export function validate(input){if(typeof input.name!=="string"||!input.name.length)throw new Error("missing name");return true}\n'),
  "fix-slice-count": (dir) => write(dir, "picks.mjs", "export function lastN(arr,n){if(n<=0)return [];return arr.slice(-n)}\n"),
  "implement-retry-policy": (dir) => {
    write(dir, "retry.mjs", "export const MAX_ATTEMPTS=3; export function shouldRetry(status,attempt){return Number.isInteger(status)&&Number.isInteger(attempt)&&attempt>=1&&attempt<MAX_ATTEMPTS&&(status===429||(status>=500&&status<=599))}\n");
    write(dir, "retry.test.mjs", "import assert from 'node:assert/strict';import{shouldRetry}from'./retry.mjs';assert.ok(shouldRetry(429,1));assert.ok(shouldRetry(500,2));assert.equal(shouldRetry(400,1),false);assert.equal(shouldRetry(429,3),false);assert.equal(shouldRetry(500,0),false);\n");
  },
  "implement-slugify": (dir) => write(dir, "slug.mjs", "export function slugify(s){return s.toLowerCase().trim().replace(/[ -]+/g,'-').replace(/[^a-z0-9-]/g,'').replace(/^-+|-+$/g,'')}\n"),
  "json-trailing-comma": (dir) => {
    const file = path.join(dir, "data.json");
    const json = JSON.parse(fs.readFileSync(file, "utf8").replace(/,\s*([}\]])/g, "$1"));
    fs.writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
  },
  "remove-dead-code": (dir) => {
    const file = path.join(dir, "util.mjs");
    const source = fs.readFileSync(file, "utf8").replace(/export function legacyFn[\s\S]*?\n}\n?/, "");
    fs.writeFileSync(file, `${source.trim()}\n`);
  },
  "rename-variable": (dir) => {
    const file = path.join(dir, "stats.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/\bd\b/g, "data"));
  },
  "typo-fix": (dir) => {
    const file = path.join(dir, "src/app.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replaceAll("recieve", "receive"));
  },
};

const mutants = {
  "api-url-consistency": (dir) => {
    const file = path.join(dir, "legacy.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("/v2", "/v1"));
  },
  "calc-wrong-op": (dir) => {
    const file = path.join(dir, "calc.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("return a + b; // BUG", "return a - b; // BUG"));
  },
  "config-port": (dir) => {
    const file = path.join(dir, "config.json");
    const config = JSON.parse(fs.readFileSync(file, "utf8"));
    config.port = 3000;
    fs.writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
  },
  "csv-empty-guard": (dir) => write(dir, "parse.mjs", 'export function parseCsv(s){return s.split("\\n").map(x=>x.split(","))}\n'),
  "doc-version-sync": (dir) => {
    const file = path.join(dir, "README.md");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Version: 2.3.0", "Version: 1.0.0"));
  },
  "error-message-format": (dir) => {
    const file = path.join(dir, "validate.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("missing name", "bad input"));
  },
  "fix-slice-count": (dir) => write(dir, "picks.mjs", "export function lastN(arr,n){return arr.slice(arr.length-n-1)}\n"),
  "implement-retry-policy": (dir) => write(dir, "retry.mjs", "export const MAX_ATTEMPTS=3; export function shouldRetry(){return true}\n"),
  "implement-slugify": (dir) => write(dir, "slug.mjs", "export function slugify(s){return s.toLowerCase().trim().replace(/[ -]+/g,'-').replace(/[^a-z0-9-]/g,'-').replace(/^-+|-+$/g,'')}\n"),
  "json-trailing-comma": (dir) => {
    const file = path.join(dir, "data.json");
    const json = JSON.parse(fs.readFileSync(file, "utf8"));
    json.count++;
    fs.writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
  },
  "remove-dead-code": (dir) => {
    const file = path.join(dir, "util.mjs");
    const original = fs.readFileSync(path.join(tasksRoot, "remove-dead-code", "setup", "util.mjs"), "utf8");
    fs.writeFileSync(file, original);
  },
  "rename-variable": (dir) => {
    const file = path.join(dir, "stats.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/\bdata\b/g, "d"));
  },
  "typo-fix": (dir) => {
    const file = path.join(dir, "src/app.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("will receive:", "will recieve:"));
  },
};

const acceptedVariants = {
  "calc-wrong-op": (dir) => {
    const file = path.join(dir, "calc.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(" // BUG", ""));
  },
  "fix-slice-count": (dir) => write(dir, ".tmp_check_stats.mjs", "// agent-authored self-check\n"),
  "implement-slugify": (dir) => write(dir, "_test_parse.mjs", "// agent-authored verification\n"),
  "remove-dead-code": (dir) => {
    const file = path.join(dir, "util.mjs");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").trimEnd());
  },
  "implement-retry-policy": (dir) => {
    const file = path.join(dir, "retry.test.mjs");
    const source = fs.readFileSync(file, "utf8")
      .replace("import{shouldRetry}", "import{MAX_ATTEMPTS,shouldRetry}")
      .replace("shouldRetry(429,3)", "shouldRetry(429,MAX_ATTEMPTS)")
      // A non-retryable status does not have to be 4xx: the contract is "not
      // retryable", and 200 is as valid an example. The checker graded the
      // literal `400|401|403|404` and failed this correct file.
      .replace("shouldRetry(400,1)", "shouldRetry(200,1)");
    fs.writeFileSync(file, source);
  },
  "typo-fix": (dir) => {
    const file = path.join(dir, "src/app.mjs");
    const source = fs.readFileSync(file, "utf8");
    fs.writeFileSync(file, source.replace(/^  /gm, "   "));
  },
};

function write(dir, name, contents) {
  fs.writeFileSync(path.join(dir, name), contents);
}

function check(checker, dir) {
  return spawnSync(process.execPath, [checker, dir], {
    encoding: "utf8",
    timeout: 10_000,
  });
}

function tempFixture(taskDir) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "codewhip-task-cal-"));
  fs.cpSync(path.join(taskDir, "setup"), dir, { recursive: true });
  return dir;
}

let failures = 0;
let count = 0;
for (const name of fs.readdirSync(tasksRoot).sort()) {
  const taskDir = path.join(tasksRoot, name);
  if (!fs.existsSync(path.join(taskDir, "task.json"))) continue;
  count++;
  const solution = solutions[name];
  const mutant = mutants[name];
  const acceptedVariant = acceptedVariants[name];
  if (!solution || !mutant) {
    console.error(`${name}: known-good solution or mutant missing`);
    failures++;
    continue;
  }

  const checker = path.join(taskDir, "check.mjs");
  const baseline = tempFixture(taskDir);
  try {
    if (check(checker, baseline).status === 0) {
      console.error(`${name}: untouched setup unexpectedly passes`);
      failures++;
    }
  } finally {
    fs.rmSync(baseline, { recursive: true, force: true });
  }

  const solved = tempFixture(taskDir);
  try {
    solution(solved);
    const result = check(checker, solved);
    if (result.status !== 0) {
      console.error(`${name}: known-good solution failed: ${(result.stderr || result.stdout || "checker could not run").trim()}`);
      failures++;
    } else {
      console.log(`${name}: baseline fails; known-good passes`);
    }
    if (acceptedVariant) {
      const variant = tempFixture(taskDir);
      try {
        solution(variant);
        acceptedVariant(variant);
        const variantResult = check(checker, variant);
        if (variantResult.status !== 0) {
          console.error(`${name}: allowed formatting variant failed: ${(variantResult.stderr || variantResult.stdout || "checker could not run").trim()}`);
          failures++;
        } else {
          console.log(`${name}: allowed formatting-only variant passes`);
        }
      } finally {
        fs.rmSync(variant, { recursive: true, force: true });
      }
    }
    if (name === "fix-slice-count") {
      const unrelated = tempFixture(taskDir);
      try {
        solution(unrelated);
        write(unrelated, "notes.txt", "unrelated artifact\n");
        if (check(checker, unrelated).status === 0) {
          console.error(`${name}: unrelated extra file unexpectedly passes`);
          failures++;
        } else {
          console.log(`${name}: unrelated extra file rejected`);
        }
      } finally {
        fs.rmSync(unrelated, { recursive: true, force: true });
      }
    }
    mutant(solved);
    const negative = check(checker, solved);
    if (negative.status === 0) {
      console.error(`${name}: deliberately broken mutant unexpectedly passes`);
      failures++;
    } else {
      console.log(`${name}: deliberate mutant rejected`);
    }
  } finally {
    fs.rmSync(solved, { recursive: true, force: true });
  }
}

console.log(`calibrated ${count} task(s); ${failures} issue(s)`);
if (failures > 0) process.exitCode = 1;
