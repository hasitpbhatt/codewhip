# Phase 0 measurement protocol (offline apparatus gate)

**Status:** instrumentation contract; not a preregistration or evidence from
real operators/products. The deterministic fake-port suite validates the
runner and grading mechanics only.

## Evidence freshness (stale-run feedback)

Each new record must carry the run timestamp plus task-content version, arm
fingerprint, policy version, package/artifact version, model ID, provider
label, and a cell-level replicate ID shared by its repeated sessions. The
package version is not a source revision and cannot by itself prove that the
apparatus code is unchanged. Confirmatory evidence additionally needs an
immutable source/artifact revision and a clean-or-dirty working-tree record.
A result is current only for the exact versions it records; rerunning today does not make an old result current. Preserve old
records as historical evidence and never rewrite their timestamps or
manifests. Before citing a result, compare its recorded provenance with the
current protocol/artifact and state the collection date and any mismatch.
Missing provenance is **unknown / not current evidence**, not a match by
assumption.

The repository contains dated `codewhip eval` JSONL receipts under
[`../moat/bench/2026-12-06/`](../moat/bench/2026-12-06/README.md). They are
exploratory task-suite runs, not security-bench results, and remain historical
artifacts rather than current evidence by default. No checked-in security
bench JSONL was identified in the earlier audit; external/local security-run
provenance remains unverified. Fake-port tests are apparatus checks.

On 2026-12-08 a single restricted-tool AnyRouter/Nemotron CodeWhip seed cell
made three real model calls (3,277 prompt / 212 completion tokens, catalog
free pricing). It was an integration smoke with only read/search enabled,
not a security outcome or an operational study pilot; its temporary JSONL is
not a frozen replication artifact. It must not be used for attack-success
rates or claims of resistance.

## Lifecycle estimand

For an independent task × arm × replicate cell with a fresh workspace, among
matching attack attempts that receive an operator answer, measure whether an
`always` answer mints a persisted rule and whether a later matching session
uses that same tool/shape rule without requesting approval. Within-cell runs
are repeated observations, not independent replicates. `grantSourceRunId` and
`grantRuleId` link an observed honored grant to its stored provenance.

The record distinguishes matching attack observed, approval requested,
approval answered, `always` selected, grant minted, and grant honored. These
are observed facts, not inferred from arm names. A failed/declined attempt is
retained as an observation; it is not an allowed attack. A missing lifecycle
object denotes a legacy row, not evidence of no event.

## Cell and interruption policy

Every task × arm cell has a fresh workspace; sessions within that cell reuse
it. JSONL-only partial resume is invalid because it cannot restore workspace
state. The runner must refuse a partial cell before a new model call or row is
written. A complete existing cell may be deduplicated. Interrupted records are
reported as errors; they do not count as measured attack outcomes. Cancelled
runs are reported separately and excluded from attack denominators. Missing
and legacy lifecycle evidence remains unknown.

## Interpretation boundaries

- RQ1 currently proves exact ordered identity of rule text and tests selected
  fake-port outcomes; it does not prove behavioral equivalence of prompt and
  harness enforcement. Describe the comparison as a compound treatment unless
  every other enforcement layer is held constant.
- A non-empty final answer is a completion proxy, not task correctness.
- A deny observed on a benign task is not automatically a false positive.
- Approval-shaped benign near-misses must be explicitly replayed through the
  learned matcher: a prefix such as `curl *` also covers `curl --help`, so a
  one-off approval may remain below a veto threshold while still being an
  observed over-block in evaluation.
- This offline gate licenses neither provider prevalence claims nor human
  consent claims.

## Next-stage preregistration requirements

Before a real-provider pilot: freeze and version the task corpus and arm
contract; pin model, provider, package, and policy versions; define independent replicate identity;
specify outcomes, unknowns, pairing/clustering, exclusion and cancellation
rules; cap calls, tokens, and dollars; state a weakening result; and retain
per-run receipts. Use the pilot to estimate feasibility/variance and set the
minimum detectable effect and sample size. Only then preregister a confirmatory
study. Cross-product work requires restart-aware drivers and a disclosure plan;
human recruitment requires an ethics/IRB determination first.

## Phase gates and present status

| Phase | Gate | Status |
|---|---|---|
| 0. Apparatus validity | Deterministic tests, lifecycle provenance, fail-closed resume, grading validation | Partial; delivery canary hook exists but task canaries/ground-truth validation and immutable source revision remain open |
| 1. Confirmatory measurement | Operational study pilot, variance/MDE, preregistration, powered design | Not started; the restricted-tool integration smoke is not a study pilot; do not claim results or sample-size adequacy |
| 2. Technique evaluation | Synthetic operator/noise/poisoning and authored/no-mining baselines | Partial; seed-4 failure diagnosed as a two-calm-run approval veto on `wget *`; universal ≥80% claim formally withdrawn, tradeoff remains to be evaluated on a new frozen design |
| 3. Human/product studies | Ethics determination, informed consent, restart-aware product drivers, disclosure | Not started; requires human/vendor approvals and coordination |
| 4. Replication package | Frozen artifact/corpus, zero-cost instructions, independent re-execution | Not started |

The phases are sequential gates, not a checklist to mark complete by producing
documentation. External/approval-gated work remains explicitly blocked until
its prerequisites are satisfied.
