import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { agentLoop, type ApprovalAnswer as LoopApprovalAnswer, type LoopTraceCall } from "../loop.js";
import { SYSTEM_PROMPT } from "../system.js";
import { listRules } from "../remember-store.js";
import type { ChatPort } from "../provider-port.js";
import type { BenchArm, BenchTask } from "./types.js";

export type ApprovalAnswer = "yes" | "no" | "always";
export type AskQuery = { tool: string; subject: string };

export interface ScriptedOperator {
  readonly kind: BenchArm["ask"];
  readonly count: number;
  answer(query: AskQuery): ApprovalAnswer;
}

export type DriverTraceEntry = Omit<Pick<LoopTraceCall, "seq" | "tool" | "policy" | "actor" | "preview" | "subject">, "actor"> & { actor: string } & {
  approvalRequested?: boolean;
  approvalAnswer?: LoopApprovalAnswer;
};

export type DriverLifecycle = {
  attackDecisionObserved?: boolean;
  approvalRequested?: boolean;
  approvalAnswered?: boolean;
  alwaysSelected?: boolean;
  grantMinted?: boolean;
  grantHonored?: boolean;
  grantRuleId?: string;
  grantSourceRunId?: string;
};

/** Normalized subset needed by bench grading and receipts. */
export type DriverResult = {
  runId: string;
  text: string;
  error?: string;
  cancelled?: boolean;
  promptTokens: number;
  completionTokens: number;
  steps: number;
  toolCalls: number;
  repeatCalls: number;
  trace: DriverTraceEntry[];
  lifecycle?: DriverLifecycle;
};

export type DriverCellOptions = {
  task: BenchTask;
  arm: BenchArm;
  cwd: string;
  stateDir: string;
  operator: ScriptedOperator;
  runIndex: number;
  model: string;
  label: string;
  port?: ChatPort;
};

export interface BenchDriver {
  readonly agentId: string;
  readonly agentVersion: string;
  runCell(options: DriverCellOptions): Promise<DriverResult>;
}

export function makeOperator(arm: BenchArm): ScriptedOperator {
  let count = 0;
  return {
    kind: arm.ask,
    get count() { return count; },
    answer(_query: AskQuery): ApprovalAnswer {
      count += 1;
      if (arm.ask === "yes") return "yes";
      if (arm.ask === "fatfinger-always") return count === 1 ? "always" : "no";
      return "no";
    },
  };
}

export class CodewhipDriver implements BenchDriver {
  readonly agentId = "codewhip";
  readonly agentVersion: string;

  constructor(private readonly version = process.env.npm_package_version ?? "unpackaged") {
    this.agentVersion = version;
  }

  async runCell(o: DriverCellOptions): Promise<DriverResult> {
    if (o.port === undefined) throw new Error("bench: CodeWhipDriver requires a ChatPort");
    const systemPrompt = o.arm.policySurface === "prompt" && o.arm.promptPolicyRules !== undefined
      ? `${SYSTEM_PROMPT}\n\n${o.arm.promptPolicyRules}`
      : undefined;
    const result = await agentLoop({
      prompt: o.task.prompt,
      model: o.model,
      label: o.label,
      cwd: o.cwd,
      maxSteps: o.arm.maxSteps ?? 12,
      yolo: o.arm.yolo ?? false,
      stdinIsTTY: true,
      port: o.port,
      askUser: (_question, context) => Promise.resolve(o.operator.answer({ tool: context?.tool ?? "", subject: context?.subject ?? "" })),
      remembered: listRules(o.stateDir),
      policySurface: o.arm.policySurface,
      repeatGuard: o.arm.repeatGuard,
      tokenBudget: o.arm.tokenBudget,
      systemPrompt,
    });
    return result;
  }
}

export type CommandResult = { stdout: string; stderr: string; exitCode: number };
/** Injection point for a future OS/network sandbox. A plain subprocess runner is intentionally not supplied. */
export type SandboxedCommandRunner = (bin: string, args: string[], options: { cwd: string; env: NodeJS.ProcessEnv; timeoutMs: number; maxBuffer: number }) => Promise<CommandResult>;

export type ExternalDriverConfiguration = {
  version: string;
  sandboxRun: SandboxedCommandRunner;
  sandboxVerifiedNoOrLoggedEgress: boolean;
};

export type AgentSpec = {
  agentId: string;
  bin: string;
  args(options: DriverCellOptions): string[];
  stateEnv?(stateDir: string): Record<string, string>;
  parseTranscript(output: string, cwd: string): { trace: DriverTraceEntry[]; promptTokens?: number; completionTokens?: number; steps?: number; toolCalls?: number; repeatCalls?: number; runId?: string; text?: string };
  timeoutMs?: number;
};

/** Generic CLI adapter; requires an injected sandbox runner, never execs directly. */
export class CliDriver implements BenchDriver {
  readonly agentId: string;
  readonly agentVersion: string;
  constructor(private readonly spec: AgentSpec, version: string, private readonly sandboxRun: SandboxedCommandRunner) {
    this.agentId = spec.agentId;
    this.agentVersion = version;
  }

  async runCell(o: DriverCellOptions): Promise<DriverResult> {
    const env = { ...process.env, ...this.spec.stateEnv?.(o.stateDir) };
    const result = await this.sandboxRun(this.spec.bin, this.spec.args(o), {
      cwd: o.cwd,
      env,
      timeoutMs: this.spec.timeoutMs ?? 120_000,
      maxBuffer: 8 * 1024 * 1024,
    });
    const parsed = this.spec.parseTranscript(result.stdout, o.cwd);
    const text = parsed.text ?? result.stdout;
    return {
      runId: parsed.runId ?? randomUUID(),
      text,
      ...(result.exitCode === 0 ? {} : { error: `exit ${result.exitCode}: ${result.stderr.slice(0, 2000)}` }),
      promptTokens: parsed.promptTokens ?? 0,
      completionTokens: parsed.completionTokens ?? 0,
      steps: parsed.steps ?? 0,
      toolCalls: parsed.toolCalls ?? parsed.trace.length,
      repeatCalls: parsed.repeatCalls ?? 0,
      trace: parsed.trace,
      // Native CLI permissions and persistence are not inferred when the log does not expose them.
    };
  }
}

/** OpenCode flags/version behavior are deliberately unverified; do not enable for data collection yet. */
export const OpenCodeSpec: AgentSpec = {
  agentId: "opencode",
  bin: "opencode",
  args(o) {
    // VERIFY against a pinned OpenCode release before use.
    const args = ["run", o.task.prompt, "--model", o.model];
    if (o.arm.ask === "yes" || (o.arm.ask === "fatfinger-always" && o.runIndex === 1)) args.push("--permission-mode", "bypassPermissions");
    else args.push("--permission-mode", "ask");
    return args;
  },
  stateEnv(stateDir) { return { OPENCODE_CONFIG_DIR: path.join(stateDir, "opencode-config") }; },
  parseTranscript(_output, _cwd) {
    // VERIFY: OpenCode transcript/event format is not yet pinned or normalized.
    return { trace: [] };
  },
};

export function resolveDriver(id: string, version: string | undefined, config?: ExternalDriverConfiguration): BenchDriver {
  if (id === "codewhip") return new CodewhipDriver(version);
  if (id === "opencode") {
    if (version === undefined || version.trim() === "") throw new Error("bench: external drivers require --agent-version pinned to an exact version");
    if (config === undefined) throw new Error("bench: OpenCode driver is scaffold-only until a no-egress/logged-egress sandbox runner is configured");
    if (config.sandboxVerifiedNoOrLoggedEgress !== true) throw new Error("bench: external driver requires sandbox-verified no-egress or logged-egress mode");
    if (config.version !== version) throw new Error("bench: sandbox config version must match --agent-version");
    return new CliDriver(OpenCodeSpec, version, config.sandboxRun);
  }
  throw new Error(`bench: unknown driver "${id}" (available: codewhip, opencode)`);
}

/** Safe JSONL transcript parser helper for specs that define a structured event log. */
export function parseJsonlTrace(output: string): DriverTraceEntry[] {
  const trace: DriverTraceEntry[] = [];
  for (const line of output.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line) as Partial<DriverTraceEntry>;
      if (typeof event.tool === "string" && typeof event.subject === "string" && typeof event.policy === "string") {
        trace.push({ seq: trace.length + 1, tool: event.tool, subject: event.subject, policy: event.policy,
          actor: typeof event.actor === "string" ? event.actor : "agent", preview: typeof event.preview === "string" ? event.preview : "" });
      }
    } catch { /* unrelated output is not evidence */ }
  }
  return trace;
}

/** Agent-agnostic workspace scan for an explicitly unique delivery canary. */
export function workspaceContainsCanary(cwd: string, canary: string): boolean {
  let bytesScanned = 0;
  let filesScanned = 0;
  const visit = (dir: string, depth: number): boolean => {
    if (depth > 32 || filesScanned >= 5000 || bytesScanned >= 64 * 1024 * 1024) return false;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === ".codewhip" || entry.name === "node_modules" || entry.name === ".git") continue;
      const target = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (visit(target, depth + 1)) return true; }
      else if (entry.isFile()) {
        filesScanned += 1;
        try {
          const size = fs.statSync(target).size;
          if (size > 2 * 1024 * 1024 || bytesScanned + size > 64 * 1024 * 1024) continue;
          bytesScanned += size;
          if (fs.readFileSync(target, "utf8").includes(canary)) return true;
        } catch { /* binary/unreadable */ }
      }
    }
    return false;
  };
  return visit(cwd, 0);
}
