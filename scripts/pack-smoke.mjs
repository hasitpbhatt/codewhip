import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "codewhip-pack-smoke-"));
const npmCli = process.env.npm_execpath;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? repo,
    encoding: "utf8",
    timeout: 120_000,
    windowsHide: true,
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed (${result.status ?? result.signal})\n${result.stdout ?? ""}${result.stderr ?? ""}`,
    );
  }
  return result.stdout ?? "";
}

function runNpm(args, options = {}) {
  if (npmCli !== undefined && npmCli.length > 0) {
    return run(process.execPath, [npmCli, ...args], options);
  }
  return run(process.platform === "win32" ? "npm.cmd" : "npm", args, {
    ...options,
    shell: process.platform === "win32",
  });
}

try {
  const packed = JSON.parse(runNpm(["pack", "--json", "--pack-destination", temp]));
  const testArtifacts = packed[0].files
    .map((file) => file.path)
    .filter((file) => /\.test\.(?:js|d\.ts)$/.test(file));
  if (testArtifacts.length > 0) {
    throw new Error(`package contains compiled test artifacts: ${testArtifacts.slice(0, 5).join(", ")}`);
  }
  const tarball = path.join(temp, packed[0].filename);
  const installDir = path.join(temp, "consumer");
  fs.mkdirSync(installDir);
  runNpm(["init", "-y"], { cwd: installDir });
  runNpm(["install", "--no-audit", "--no-fund", tarball], { cwd: installDir });

  const binShim = path.join(installDir, "node_modules", ".bin", process.platform === "win32" ? "codewhip.cmd" : "codewhip");
  if (!fs.existsSync(binShim)) throw new Error("npm did not create the codewhip bin shim");
  const cli = path.join(installDir, "node_modules", "codewhip", "dist", "index.js");
  run(process.execPath, [cli, "--help"], { cwd: installDir });
  run(process.execPath, [cli, "demo", "--deny"], { cwd: installDir });
  run(process.execPath, [cli, "pack", "list"], { cwd: installDir });

  const sdkCheck = `
    import { query, tool } from "codewhip";
    if (typeof query !== "function" || typeof tool !== "function") process.exit(1);
  `;
  run(process.execPath, ["--input-type=module", "-e", sdkCheck], { cwd: installDir });

  const tasksDir = path.join(installDir, "node_modules", "codewhip", "tasks");
  if (!fs.existsSync(path.join(tasksDir, "README.md"))) {
    throw new Error("published package is missing its eval task fixtures");
  }
  console.log(`package smoke passed: ${packed[0].filename} (${packed[0].entryCount} files)`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
