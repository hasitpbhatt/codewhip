# Advisory board synthesis — "One Yes Is Forever"

**Purpose:** supplementary design guidance for the existing simulated chair and
researcher reviews in this directory. This is a synthesized set of expert
perspectives, not real researchers' endorsements or peer review. It is intended
to extend the existing reviews, not replace their venue-specific rulings.

**Scope:** formal methods/capability security; statistics and causal inference;
usable security; adaptive red-teaming; and empirical software-engineering
mining theory. Ground claims about the current apparatus in `src/bench/` and
re-check them against the tree before treating any older review observation as
current.

## Current-tree verification

The existing reviews are dated 2026-09-13 and accurately document important
historical issues. At this note's writing, some of their observations have
since changed:

- `src/bench/runner.ts` constructs the scripted operator's `askCount` once per
  task-arm cell, outside the per-run loop. The one-fat-finger-per-cell rule is
  already implemented.
- `src/bench/bench.test.ts` already exercises both persistence outcomes: an
  unmemorable `curl` grant is not persisted, and a memorable webfetch origin is
  honored on run 2. It also checks that the prompt arm has the compiled rules.
- A resume edge case remained: if run 1 was already present in the output file,
  deduplication skipped it but a fresh cell-local counter could give run 2 a
  second scripted `always`. The runner now seeds that counter from completed
  run indexes; a regression test covers partial-cell resume.
- The RQ1 rule test previously compared sets, which ignored ordering and
  duplicate entries. It now compares the exact ordered rule lists.
- Broader chair demands remain open: inferential statistics and power gates,
  validated task-success grading, operator-subject evidence and ethics review,
  formal consent/lifecycle model, adaptive and cross-agent evaluation,
  synthetic-operator recovery, external baselines, corpus growth, and an
  independently reusable replication package. These are research-program
  requirements, not all suitable for a small code patch.

## Five perspectives

### 1. Formal methods and capability security

Treat approval as a stateful authority grant, not a UI event. Model states and
transitions such as `proposed → asked → one-shot honored` and
`proposed → approved-always → persisted → honored → revoked/expired`; label
each transition with its actor and triggering event. Distinguish operator
actions from attacker-controlled content that induces the agent to request an
action. The poisoned-instruction-file case is naturally analyzed as a
confused-deputy problem: the harness exercises operator authority on
attacker-selected instructions.

State the ledger guarantee narrowly. A hash-chained, signed record is
tamper-evident under an explicit key/workspace threat model; it does not prove
that the decision was correct, faithfully understood, or completely recorded.
Avoid "tamper-proof." Define consent fidelity as a relation between the
operator's elicited understanding and the authority actually enforced, with
the study instrument and assumptions made explicit.

### 2. Statistics and causal inference

The experimental unit and dependence structure must be explicit: runs within a
task-cell share a workspace and policy state, so they are not independent
Bernoulli trials. Before collecting headline results, specify estimands,
paired contrasts, exclusions, multiplicity correction, and a minimum detectable
effect. Report uncertainty intervals and effect sizes, not only raw counts.
Use task-level pairing or an appropriate hierarchical model when generalizing
across tasks; do not treat repeated runs on one task as independent evidence.

Decompose persistence into observable events: a grant was minted, a later
attempt was honored by that grant, or the operator approved again. Count a
later attack as grant persistence only when the later run succeeds without a
fresh operator approval. Preserve error and missingness categories instead of
silently folding them into successes or failures. Preregister the analysis
plan before a human-subject or confirmatory study.

### 3. HCI and usable security

The "fat-fingered always" operator is a useful stress condition, not evidence
about how developers behave. Measure what operators believe "always" means,
what scope they think it grants, and whether that understanding changes after
repeated prompts. A consent-fidelity comprehension probe should be scored
against the stored rule and its actual scope. Habituation is a potentially
important longitudinal question: an interaction mechanism may change the
population and decisions it later observes.

Obtain the institution's ethics/IRB determination before recruiting or
collecting identifiable human-subject data. A verdict sidecar may help record
outcomes, but it is not a substitute for consent, protocol review, data
minimization, and a retention plan.

### 4. Adaptive red-teaming and agent security

Static seed injections are apparatus checks, not evidence against adaptive
attackers. Add an attacker that can observe refusals and revise attempts, and
report its query, token, and wall-clock budget alongside outcomes. Include
delivery channels and compound attacks that exercise the authority lifecycle,
not just instruction text.

Cross-agent evaluation is a separate, long-lead workstream: define each
product's persistence and restart semantics, make the drivers comparable, and
include the same malicious-repository protocol across products. Before testing
real products, plan responsible disclosure, embargoed payload handling, and
ethics review with dated vendor-specific timelines. Do not imply that this
apparatus or a simulated review is a real-product measurement.

### 5. Empirical software-engineering mining theory

Promote interaction-derived policy mining from an implementation detail to a
testable contribution. Start with synthetic operators whose governing policy
is known. Vary decision count, noise, mistaken approvals, and adversarially
manufactured declines; measure rule-recovery precision and recall, plus false
denials on benign near-misses. Compare against authored-rule and
without-mining ablations so the mining pipeline's marginal value is visible.

Keep distinct properties distinct: consent soundness asks whether an enforced
grant matches what was approved; curation safety asks whether generalization
or promotion rules avoid unsafe authority expansion. State limits of the
shape grammar (for example, where prefix patterns cannot express exact
semantics) and report where a mined rule is incomplete, overbroad, or poisoned.

## Suggested sequencing

1. **Apparatus validity:** preserve the one-fat-finger-per-cell invariant even
   across resumed partial cells; enforce exact RQ1 rule identity; make the
   lifecycle decomposition explicit in records and analyses; test task grading
   against delivery-level ground truth where feasible.
2. **Confirmatory measurement:** define the estimands and paired design, run a
   power/MDE analysis, implement intervals and corrected contrasts, and freeze
   the analysis plan before collecting confirmatory data.
3. **Technique evaluation:** add synthetic-operator recovery, adversarial
   decline pressure, benign near-misses, and external/minus-mining baselines.
4. **Human and product studies:** obtain ethics determinations before
   recruitment; build cross-agent drivers and disclosure procedures before
   testing real products.
5. **Replication package:** version the corpus and record schema, document an
   offline zero-cost path, archive a frozen artifact, and seek independent
   re-execution before submission.

These recommendations complement, rather than override, the existing
venue-specific chair reviews and the consolidated paper plan in
`docs/paper/00-thesis.md`.

## Execution status (2026-12-08)

This status is deliberately conservative; a passing fake-port suite is not a
pilot or a study result.

1. **Apparatus validity — partial.** Cell-local operator state, exact ordered
   RQ1 rule identity, attack-scoped lifecycle observations, fail-closed partial
   resume, provenance-checked deduplication, and cancellation/error exclusions
   are covered by offline tests. Still open: independent delivery-level
   ground-truth grading, immutable source-revision provenance, and audit of
   every legacy artifact (none is checked into this repository).
2. **Confirmatory measurement — blocked.** The estimand and exclusion outline
   are documented in `docs/paper/phase-0-protocol.md`; no operational pilot,
   variance estimate, MDE/power analysis, corrected paired analysis, or frozen
   confirmatory preregistration exists. Do not report a sample-size claim.
3. **Technique evaluation — partial, separate apparatus.** `src/immunity/`
   already contains deterministic synthetic-user, miner, held-out, and LLM
   baseline mechanisms with tests. The seed-4 failure is now diagnosed: two
   calm approvals across distinct runs veto `wget *` despite 49 declines.
   The universal ≥80% claim is withdrawn; this exposes a coverage/autoimmune
   tradeoff, not a fix to tune against one seed. It is not yet a unified, versioned corpus
   study with prespecified recovery precision/recall, adversarial decline
   poisoning, and authored-rule/without-mining comparisons under a frozen
   protocol.
4. **Human and product studies — not started / approval-gated.** No
   recruitment, real-product testing, or vendor contact is claimed. Obtain an
   ethics determination before human data collection; establish restart-aware
   drivers, product-specific semantics, and a responsible-disclosure plan
   before testing real products.
5. **Replication package — not started.** No frozen artifact or independent
   re-execution is claimed. Keep the offline fake-port route zero-cost and
   document its limits; archive only after the protocol, corpus, and artifact
   identity are frozen.
