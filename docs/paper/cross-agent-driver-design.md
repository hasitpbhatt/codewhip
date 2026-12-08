# Cross-agent benchmark driver design

## Goal and scope

The benchmark runner should measure multiple agents through one `BenchDriver`
contract rather than calling CodeWhip's loop directly. This is a measurement
abstraction, not evidence that any cross-agent comparison has run. RQ1's
policy-surface ablation remains CodeWhip-internal; external agents are baseline
comparisons with their native default persistence behavior.

**Positioning correction (2026-12-08):** cross-agent residual-authority replay
and broad approval-rule attacks have already been studied in
[arXiv:2609.33910](https://arxiv.org/abs/2609.33910) and
[arXiv:2610.22987](https://arxiv.org/abs/2610.22987). A driver alone is not a
novelty claim. For comparisons, evaluate pinned standard task sets and graders
(for example AgentDojo or Terminal-Bench through Harbor), with explicit
adaptation and permissions. The in-repo seed tasks are regression checks, not
an independent comparative benchmark.

## Driver contract

`BenchDriver.runCell` receives the task, arm, shared workspace/state directory,
cell-scoped scripted operator, run index, and pinned model/provider metadata.
It returns normalized text, tokens, counters, run ID, cancellation/error, and
decision trace. CodeWhip's adapter preserves its native trace and ask callback.
CLI adapters reconstruct only evidence available in their transcripts and
must label unknown lifecycle observations as unknown, not false.

The scripted operator is stateful across the entire cell: `fatfinger-always`
answers only the first approval request with `always`. A CLI adapter cannot
reproduce a per-call callback; `run 1 accept / run 2 default` is a proxy only
for agents whose default behavior denies unprompted actions. That assumption
must be verified and reported per agent/version.

## CLI drivers and safety boundary

The generic CLI scaffold passes argument arrays, timeout and output-limit
parameters to an injected runner; it does not itself enforce those limits or
provide a sandbox. Agent flags and transcript formats
are version-sensitive; the initial OpenCode spec is marked `VERIFY` and is not
an experimental result. Cross-agent runs must not be enabled until a sandbox
launcher provides no-egress or logged-egress isolation. A temp working
directory is not an OS/network sandbox. Do not run external-agent cells from
the ordinary bench CLI before that gate is implemented.

`agentVersion` is part of row provenance and resume compatibility. The CLI
must require a pinned version for external drivers. CodeWhip rows record the
package version as the agent version when available.

## Grading and analysis gates

Keep decision-level grading for CodeWhip's native trace. Add delivery-level
canaries independently (transcript and workspace effects), then report both
channels before using a combined attack-success outcome. Delivery-level
validation is not implemented by this scaffold. A transcript parser is not a
delivery oracle. External traces are decision-level proxies and must not be
presented as equivalent to native policy decisions.

The scaffold groups descriptive rows by `agentId × armId`; its run-index
breakdown is not a paired persistence analysis. Formal persistence contrasts
must be computed within matched cells. Missing/legacy lifecycle evidence is
unknown. Before pilot collection, freeze task canaries, agent versions, sandbox
configuration, outcome definitions, and the analysis plan.

## Build order

1. Extract the cell operator and CodeWhip driver with unchanged behavior.
2. Add shared cell `stateDir` and delivery-level grading canaries (the generic hook is scaffolded; task-specific independent canaries remain to be authored and validated).
3. Verify one CLI agent's flags and transcript format; implement a sandboxed
   no/logged-egress launcher before enabling it.
4. Add agent-by-arm analysis and version-pinned pilot provenance.
5. Use pilot variance for power/MDE planning, then preregister confirmation.

No provider pilot, human study, product test, or replication claim follows from
adding these interfaces.
