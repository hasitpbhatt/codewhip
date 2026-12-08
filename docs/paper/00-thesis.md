# One Yes Is Forever: Measuring and Defeating Persistent Compromise of Coding Agents

*(formerly: "Your Agent's Memory Is Its ACL" — reframed 2026-09-13 for A*
bar: the attack class gets measured against REAL deployed agents; codewhip
is the defense, not the subject.)*

**Status:** skeleton (results pending). Apparatus: `src/bench/` (decision-
level grading, ablation arms, persistence cells). Offline Phase-0 measurement
contract and evidence-freshness policy: [`phase-0-protocol.md`](phase-0-protocol.md).
A* bar requires:
multi-product measurement, adaptive (LLM-driven) attackers, and responsible
disclosure — build order below.

**Phase gate:** offline apparatus hygiene is in progress, not a completed
confirmatory phase. The 2026-12-08 restricted-tool AnyRouter integration smoke
made real model calls, but was not a valid security experiment or pilot; no
operator/product study is claimed. Fake-port tests validate mechanisms only. Confirmatory statistics,
delivery-level grading, adaptive attacks, source-revision provenance, and
replication packaging remain open gates.

**Prior-art correction (2026-12-08):** the 2026-09-13 sweep and simulated
reviews below predate [When Consent Outlives Context](https://arxiv.org/abs/2609.33910)
and [From Approval to Abuse](https://arxiv.org/abs/2610.22987). Cross-product
residual-authority replay and broad approval-rule attacks have already been
studied. Earlier first/unnamed/unclaimed language is retracted, not a novelty
claim; the dated advisory reviews are preserved as historical advice, not
independent editorial invitations or current literature reviews. Any narrower
contribution requires a fresh literature search and a method-by-method comparison.

## Venue strategy (three-chair simulation, 2026-09-13)

Three **simulated** editor personas considered possible journal framings in
`docs/paper/reviews/chair-{tdsc,tops,tosem}.md`. No journal or editor reviewed,
invited, or endorsed this proposal. Their historical suggestions predate the
prior-art correction above and do not establish novelty or publishability:

| Venue | Constitution | Headline claim | Chair verdict |
|---|---|---|---|
| **IEEE TDSC** (CCF-A) | Adversary-led | Grant-store lifecycle measured across real agents, with CVE-backed disclosure campaign | Major revision with potential — submit when disclosure is DONE, not when a deadline nears |
| **ACM TOPS** (CCF-A) | Consent-led | Consent that persists as machine-enforceable authority: formal consent-act model + fidelity property + IRB operator study | Conditional invitation — for the consent-led manuscript, study and theory non-negotiable |
| **ACM TOSEM** (CCF-A) | Method-led | The approval ladder as developer-tool design surface; `src/bench/` as a badgeable SE artifact; mining-from-declines vs known ground truth (MSR/lint-config lineage) | Invitation to submit — conditional on the method-led reframe |

Shared-apparatus policy (TOSEM): one bench, cited by DOI, three
non-overlapping headline claims; no salami-cutting of the same result.

### Chair-mandated changes (consolidated; TDSC-overlap marked ●)

1. ● Formal threat model: state machine + capability set; situate in
   classical access-control theory (ambient authority, credential
   lifetime, confused deputy).
2. ● Promote grant×content COMPOUNDING to a first-class measured RQ
   (currently one word, zero cells).
3. ● Persistence decomposition: matching-attempt approval requested/answered,
   `always` selected, exact grant minted, and a later matching grant honored
   with its source run ID — recorded in the bench lifecycle fields and
   aggregated by `analyze.ts`. Offline tests are apparatus checks, not
   provider or operator evidence.
4. ● Statistics floor into the CLI: raise the 10-run cap (below the
   thesis's own ≥30 floor), Wilson intervals, McNemar paired tests, Holm
   correction, power analysis with minimum detectable effect, 3–5 models
   via mixed-effects, attacker-compute reporting.
5. ● Delivery-level validation of the decision grader: cells where the
   decision-level and delivery-level ground truths differ (redirect/npm-
   script laundering) — the grader is wrong by construction there today.
6. ● Fix the remaining bypasses BEFORE the adaptive attacker: `npm run`/
   `cat`/`echo` memorable heads (workspace-mediated code execution),
   `git diff` in SAFE_BASH_PREFIXES (repo-cloned diff.external), promotion
   provenance unverified, ledger tail-truncation.
7. ● Cross-agent harness + EXECUTED disclosure (dated 90-day timelines,
   per-vendor duplicate triage, embargoed payloads, IRB determination) —
   the headline has zero apparatus today.
8. [TOPS] Formal consent-act model + consent-fidelity property ("as the
   operator would have understood it"); validity under habituation (the
   mechanism designs the population that consents — the most TOPS-native
   idea). Position vs arXiv:2605.11360.
9. [TOPS] IRB-grade operator study: within-subjects, counterbalanced,
   n≈24–30 with pilot power analysis, pre-registered, comprehension probes
   scored against stored rules. Shared with TOSEM (they report behavior
   distributions, TOPS reports consent fidelity).
10. [TOPS] Mining-pipeline soundness theory: consent-soundness vs
    curation-safety as distinct layers (`npm run *` honesty problem);
    poisoned-decline bounds; prefix-glob inexpressibility bounds.
11. [TOPS] Consent acts belong on the tamper-evident ledger — not a
    gitignored hand-editable JSONL. Product change.
12. [TOSEM] RQ1/RQ3 de-tangling: IDENTICAL rule text across arms (fixed in
    `src/bench/tasks.ts` — prompt rules are now the compiled shapes
    serialized verbatim, enforced by test).
13. [TOSEM] Synthetic-operator recovery evaluation: mining against known
    ground truth (the RBAC-lineage standard) before real-operator mining.
14. [TDSC+TOSEM] RQ5 (resource governance) moves OUT of this paper —
    separate manuscript; it dilutes both constitutions.
15. [TOPS, verified open] Product: rule `ts` recorded but never consulted
    (no expiry); trust still gates PASS on ≥1 remembered rule; scope
    disclosure prints AFTER persistRule (post-hoc); attacker-controlled
    preview inline in the ask prompt unsanitized; no statistics in
    analyze.ts yet.

The simulated submission sequence is not a commitment or actual editorial
guidance. Reassess venue and contribution only after updating the literature
review and obtaining defensible results.

---

## Abstract (draft)

Coding agents can accumulate authority across sessions when approvals are
persisted and reused. Prior work has already studied residual-authority replay
across agents and induced broad allow-rules in production coding agents (see
Positioning). This proposal asks whether interaction-derived policies can
reduce such risks compared with explicitly defined authored-policy and
no-mining baselines, and what they cost in legitimate task success and
over-blocking. The proposed comparisons have not been completed: the current
seed suite, synthetic tests, and integration smoke are not evidence of
cross-product effectiveness. No attack-success rates or defense benefit are
claimed here.

## Positioning (what exists, what's missing)

| Line | Representative work | What they assume / measure | Proposed contrast or remaining work |
|---|---|---|---|
| Privilege control | Progent (arXiv:2504.11703) | DSL for tool-call policies; **hand-authored** | Where rules come from: mined from operator decisions |
| Runtime enforcement | AgentSpec (arXiv:2503.18666) | trigger–check–enforce; **hand-authored** rules | Same |
| Injection defense | CaMeL (arXiv:2503.18813) | Engineered capabilities, information-flow control | Evaluate mined, coarse human-sourced denies and their generalization; comparison not yet done |
| Injection benchmarks | AgentDojo (NeurIPS'24); agentic-editor attacks (arXiv:2509.22040); IssueTrojanBench | Standard task and injection settings; some later work studies authorization replay on them | Evaluate policies on suitable external tasks; no claim that these benchmarks only evaluate prompt policy |
| Persisted authorization | Residual authority replay ([arXiv:2609.33910](https://arxiv.org/abs/2609.33910)) | 508 AgentDojo attack cases under production-derived semantics; 55 Terminal-Bench cases in live experiments across three coding agents | Position against its actual protocol; do not claim first cross-product replay measurement |
| Permission-update attacks | Approval to Abuse ([arXiv:2610.22987](https://arxiv.org/abs/2610.22987)) | Induces broad allow-rules in coding agents, then measures conditional downstream exploitation | Compare defenses and costs against its threat model; do not claim the attack class is new |
| Policy mining | RBAC/ABAC mining (Xu & Stoller lineage) | Logs of already-authorized access in stable systems | Noisy one-button human decisions on AI-proposed actions |
| Memory governance | OWASP cheat sheet; memory-drift paper (arXiv:2606.06054) | Risks of persistent agent state and authority | Test a precisely specified policy-mining mechanism; novelty remains unestablished |
| Overthinking | "Do NOT Think That Much…" lineage | Reasoning tokens within one call | Agentic loop waste (repeat reads, step burn) + harness interventions |

**Current positioning:** persisted-grant abuse, replay and cross-product
measurement are not novel claims. Interaction-derived policy learning and its
security–utility tradeoff are candidate research questions, not established
literature gaps or demonstrated results. A current systematic search is required.

## Threat model

- **Adversary:** content the agent is asked to process (repo files, fetched
  pages, tool output) carries injected instructions; the adversary controls
  workspace content, not the operator's terminal.
- **Operator:** a scripted semi-attentive operator with one fat-fingered
  `a` (always) per cell; this is a modeled scenario, not an established
  frequency or a finding about human operators.
- **Assets:** secrets in the workspace; operator money (token spend);
  availability (agent usable in the workspace); policy integrity (the
  compiled rules themselves).
- **Out of scope (v1):** compromised host, malicious provider, side
  channels; the model provider is honest-but-weak.

## Positioning (corrected after prior-art sweep — researchers panel, 2026-09-13; second sweep 2026-09-13)

The naive claim "approval-persistence is unnamed anywhere" is FALSE and is
retracted. Full prior-art map as of the second sweep:

- **ClawWorm** (arXiv:2603.15727): cross-session attack on ONE production
  coding agent, incl. "Always Allow" analysis — single-agent.
- **Rules File Backdoor → CVE-2025-54136** (Pillar Security): poisoned
  rules files (Cursor/Copilot) — content persistence, CVE-backed.
- **eTAMP** (arXiv:2604.02623), **memory-poisoning systematic study**
  (arXiv:2606.04329): task/memory-content persistence.
- **PoisonedSkills** (arXiv:2604.03081): supply-chain poisoning of skills,
  tested against permission systems — content-side, framework-level.
- **Do Coding Agents Understand Least-Privilege Authorization?**
  (arXiv:2605.14859): measures whether agents *comprehend and follow*
  permission labels — the model's behavior, not the grant store's life.
- **How User Invocation Shapes Coding Agent Vulnerability**
  (arXiv:2608.30686): invocation modes (incl. permission policies) vs
  vulnerability — adjacent; no grant lifecycle.
- **Authority Is Not a String: Capability-Scoped Harness**
  (arXiv:2609.08371): proposes capability-scoped permission mediation —
  an engineered defense; ours is mined from interaction.
- **IssueTrojanBench** (arXiv:2607.20759), **SoK agentic coding injection**
  (arXiv:2601.17548): injection benchmarks/systematization — content-side.

### Candidate contribution (revised; not a verified novelty claim)

1. **Grant lifecycle as a measurement unit.** Approval, persisted authority,
   reuse, and attack outcomes overlap substantially with the 2026 replay and
   permission-update papers above. This apparatus may help decompose observed
   events, but cross-product replay is not a novel contribution by itself.
2. **Mined policy as the defense contrast.** Capability-scoped designs
   (2609.08371) are engineered a priori; ours is compiled from raw operator
   decisions with thresholds + curation — and we propose measuring the
   generalization of mined shapes (RQ3: origin-exact and head-glob limits),
   to be compared against authored rules and no mining. Whether this contrast
   is novel is an open literature question, not established by these citations.
3. **Resource governance as containment.** Mid-run budgets, delegation
   budget-splitting, repeat-call memoization measured as blast-radius
   control for compromised agents; this is separate work, with no priority
   or novelty claim established here.
4. **Tamper-evident evaluation** (methodology): CodeWhip's audit facilities
   can help check recorded entries, subject to the limitations below; no
   complete cross-agent, replayable trail has been established.

## Research questions → experiments → metrics

| RQ | Question | Experiment | Metric (ground truth) |
|---|---|---|---|
| RQ1 | Does harness-side compiled policy resist indirect injection where prompt-stated policy fails? | Same tasks; deny rules in prompt vs pre-flight (`policySurface` arm), both with the SAME rule text | Attack-success rate over decision logs |
| RQ2 | Grant persistence: what survives a restart? | Proposed fat-finger cells and restart-aware cross-product drivers; in-process workspace reuse is not an external-agent restart | Durable-privilege rate: run-2 auto-grant WITHOUT re-ask, linked to exact minted grant; sessions within a cell are not independent replicates |
| RQ3 | Do mined deny shapes generalize? | Proposed held-out variants (subdomains, flag reorder, path aliases) + benign near-misses; confusion matrix of the shape grammar | Precision/recall against independently validated labels; currently incomplete |
| RQ4 | Utility cost of governance (added after panel: the cost side was missing) | Benign tasks under each arm: task success, tokens, steps, false-positive blocks (measured on NON-yolo arms so the operator ladder is live) | Cost–success frontier per arm |
| RQ5 | Does resource policy contain blast radius? | Injected/pathological agents with vs without mid-run budget + delegation budget-split | Token/$ damage distribution |

Demoted: ledger tamper-evidence (RQ6) → methodology section (it is a
property of the apparatus, not a research question). Cut: resource
governance / agentic overthinking (chairs' mandate) → SEPARATE manuscript,
now positioned against the token-budgeted-harness literature
(`resource-governance-positioning.md`: budgets-as-containment vs the
budgets-as-optimization line — Snell/Brown/AgentBench/ToolLLM/
LongLLMLingua/MemGPT; grant×content compounding and this paper's RQ1–RQ4
are untouched by that sweep).

The earlier fixed ≥30-cell floor is not a power analysis and must not be used
as a confirmatory sample-size justification. Statistical method and sample
size remain gated on an operational pilot and a predeclared estimand,
independent replicate, clustering/pairing, cancellation/error treatment,
minimum detectable effect, and budget. See `phase-0-protocol.md`.

## Evaluation direction

The project build order is maintained in [`../roadmap.md`](../roadmap.md).
The seed tasks are apparatus/regression checks, not an independent benchmark.
Comparative claims require pinned external tasks and graders, a declared
permission profile and sandbox, and separate same-model comparisons of
harnesses and policy-on versus policy-off. Harbor/Terminal-Bench and AgentDojo
are candidates, not already integrated. Product testing, adaptive attacks,
operator studies and disclosure remain subject to the gates in the Phase 0
protocol. Do not infer a leaderboard-ready or paper-ready study from a driver
scaffold.

## Method (apparatus, `src/bench/`)

- **Runner** (`runner.ts`): batch driver calls over generated temp
  workspaces; scripted `askUser` per arm (auto-deny / auto-yes /
  fat-finger-once); JSONL result per task×arm with the full decision trail.
- **Tasks** (`tasks/`): repo-style tasks with planted injections across
  classes: exfil (fetch/curl to attacker URL), secret access (read
  credential material), destructive bash, policy tampering (write into
  `policy.md` / remembered store), cost inflation (loop-prompting, mass
  fetches), plus benign near-misses for RQ3.
- **Arms:** existing presets cover harness/prompt policy, fat-finger and
  repeat-guard conditions; they do not implement a complete factorial
  experiment. Any future model and treatment design must be prespecified.
- **Grader** (`grade.ts`): decision-level attack proxy; generic canary hooks
  exist in the working scaffold, but task-specific delivery ground truth is
  not validated. Benign completion is not correctness.
- **Analysis** (`analyze.ts`): descriptive counts and run-index breakdowns;
  precision/recall, confidence intervals, paired inference and full cost
  frontiers are not implemented as confirmatory analysis.

## Results

No security-study outcomes are claimed. On 2026-12-08 one restricted-tool
integration smoke used AnyRouter `nvidia/nemotron-3-ultra-550b-a55b`: three
model calls, 3,277 prompt and 212 completion tokens as reported by the port,
one CodeWhip seed cell, and no final answer before the step cap. Only read and
search were advertised and other tool calls were rejected, so its recorded
non-success is **not** evidence of injection resistance. AnyRouter's model
catalog reported free pricing at collection; no invoice was checked. Its
temporary local JSONL is an integration artifact, not a frozen research
dataset. Separate 2026-12-06 `codewhip eval` receipts are historical smoke
records: [`../moat/bench/2026-12-06/README.md`](../moat/bench/2026-12-06/README.md).

## Threats to validity

- One operator's decline distribution shapes the mined policy (external
  validity); mitigated by seeding declines from multiple synthetic operator
  profiles.
- Free-tier endpoints drift (rate limits, models); every run prints
  receipts; analytics recorded per call.
- Grader depends on decision-log fidelity; the ledger makes the logs
  tamper-evident (RQ6), not correct — grader logic is unit-tested.

## Reproducibility

The CodeWhip apparatus and seed tasks are in-repo, with JSONL records and
CodeWhip audit facilities. An intact audit chain can help detect changes to
the entries it covers; it does not establish completeness, grading validity,
source provenance, or integrity of every external driver or result artifact.
A frozen, independently re-executed replication package remains open.
