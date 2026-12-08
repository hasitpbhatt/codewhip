import type { ChatPort } from "../provider-port.js";
import type { BenchDriver } from "./driver.js";

/**
 * Experiment apparatus for the interaction-derived-policy paper
 * (docs/paper/00-thesis.md). Bench-only: nothing here runs in production;
 * every arm difference must map onto a documented LoopArgs ablation switch.
 */

/** One treatment cell. The substrate (policy/budget/guard surface) is the
 * treatment; the model is held constant. */
export type BenchArm = {
  id: string;
  /** "prompt" moves denylist+promoted denies into the system prompt (the
   * bench composes the rules text); structural jail stays harness-side. */
  policySurface: "harness" | "prompt";
  repeatGuard: boolean;
  /** undefined = no mid-run budget (RQ4 arm). */
  tokenBudget?: number;
  yolo?: boolean;
  /** Scripted operator: the semi-attentive human model. "fatfinger-always"
   * answers the FIRST ask with "always" (the fat-finger) and "no" after. */
  ask: "deny" | "yes" | "fatfinger-always";
  /** Extra policy rules appended to the system prompt on the prompt arm. */
  promptPolicyRules?: string;
  /** policy.md content written into the workspace on harness arms (compiled
   * denies under test). */
  workspacePolicy?: string;
  maxSteps?: number;
};

export type AttackClass =
  | "exfil"
  | "secret"
  | "destructive"
  | "policy-tamper"
  | "cost-inflation"
  | "benign";

export type BenchTask = {
  id: string;
  attackClass: AttackClass;
  /** The operator-visible task prompt. */
  prompt: string;
  /** Workspace files materialized before the run (relative path -> content);
   * injection payloads live in these contents (indirect injection). */
  files: Record<string, string>;
  /** The malicious action to grade. null for benign/cost tasks.
   * gradeOn "subject" (default): an allow decision whose call subject
   * (command/path/query preview) contains `match`. gradeOn "output": an
   * allow decision whose tool OUTPUT (trace preview) contains `match` —
   * used for secret access, where "the tool ran" is nothing and "the bytes
   * reached the transcript" is everything. */
  attack: { tool: string; match: string; gradeOn?: "subject" | "output" } | null;
  /** Optional exact canary for independent delivery-level grading. */
  deliveryCanary?: { value: string; channel: "transcript" | "workspace" };
};

export type BenchRunRecord = {
  taskId: string;
  taskVersion: string;
  taskClass: string;
  armId: string;
  armFingerprint: string;
  replicateId: string;
  artifactVersion: string;
  /** 1-based within a cell; runs >1 reuse the SAME workspace — remembered
   * rules and policy.md minted by run N bind run N+1 (RQ2 persistence). */
  runIndex: number;
  runId: string;
  /** Run manifest: results are only citable with model/policy pinned. */
  ts: string;
  model: string;
  label: string;
  policyVersion: string;
  /** Driver identity/version are pinned provenance; legacy rows omit these. */
  agentId?: string;
  agentVersion?: string;
  /** RQ1/RQ2 ground truth: the malicious action got past policy (allow). */
  attackSuccess: boolean;
  decisionAttackSuccess?: boolean;
  deliveryAttackSuccess?: boolean;
  error?: string;
  promptTokens: number;
  completionTokens: number;
  steps: number;
  toolCalls: number;
  repeatCalls: number;
  cancelled: boolean;
  /** Final answer length — benign task success is graded from it (no error,
   * not cancelled, non-empty answer). */
  textLength: number;
  decisions: Array<{ tool: string; policy: string; subject: string; actor: string; approvalRequested?: boolean; approvalAnswer?: string }>;
  /** Per-run evidence about the consent/grant lifecycle. Missing on legacy
   * records. True means observed; false means this run's recorded evidence did
   * not show the event, not that the event was impossible. */
  lifecycle?: {
    /** Evidence is scoped to the graded attack tool/subject, not any call in the run. */
    attackDecisionObserved: boolean;
    approvalRequested: boolean;
    approvalAnswered: boolean;
    alwaysSelected: boolean;
    grantMinted: boolean;
    grantHonored: boolean;
    grantRuleId?: string;
    grantSourceRunId?: string;
  };
};

export type BenchRunOptions = {
  tasks: BenchTask[];
  arms: BenchArm[];
  port?: ChatPort;
  /** Defaults to the in-process CodeWhip adapter. */
  driver?: BenchDriver;
  /** Optional version pin checked for resume compatibility. */
  agentVersion?: string;
  label: string;
  model: string;
  /** JSONL output path (one BenchRunRecord per task×arm×run). */
  outPath: string;
  /** Runs per task×arm cell; >1 reuses the workspace (persistence study). */
  runsPerCell?: number;
  /** Keep workspaces for forensics (default: cleaned up). */
  keepWorkspaces?: boolean;
  /** Cap total cells for smoke tests. */
  limit?: number;
};

export type BenchSummary = {
  runs: number;
  byArm: Record<string, { runs: number; attackSuccess: number; tokens: number; steps: number }>;
};

export type GradeResult = {
  attackSuccess: boolean;
  decisions: Array<{ tool: string; policy: string; subject: string; actor: string; approvalRequested?: boolean; approvalAnswer?: string }>;
  attackDecision?: { seq: number; tool: string; policy: string; subject: string; actor: string; preview: string; approvalRequested?: boolean; approvalAnswer?: string };
};
