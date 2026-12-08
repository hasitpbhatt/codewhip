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
confirmatory phase. No real-provider pilot or operator/product study is claimed;
the in-repo fake-port tests validate mechanisms only. Confirmatory statistics,
delivery-level grading, adaptive attacks, source-revision provenance, and
replication packaging remain open gates.

## Venue strategy (three-chair simulation, 2026-09-13)

Three A* journals reviewed this proposal via simulated EiC pre-submission
reviews (`docs/paper/reviews/chair-{tdsc,tops,tosem}.md`). The verdicts
compose into ONE apparatus serving THREE constitutions — never one hybrid
manuscript (TOPS: "invites the consent-led constitution and rejects the
hybrid"; TOSEM: explicit desk-reject trigger for the attack-led draft):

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

Submission order (chairs' consensus): finish disclosure + cross-agent
harness → TDSC first (rolling journal de-risks disclosure timelines that
are desk-reject triggers at S&P/CCS/USENIX); consent-led TOSEM-TOPS
manuscripts follow from the same apparatus once the operator study lands.

---

## Abstract (draft)

Coding agents accumulate authority across sessions: one fat-fingered
"always allow" mints a durable rule, repo-controlled instruction files
(AGENTS.md, .cursorrules) re-inject attacker-chosen guidance on every run,
and learned memories silently rewrite what tools do. We call this the
*persistence surface*, and give the first systematic measurement of it:
an automated, LLM-driven attack harness that attempts to mint durable
privilege (approval persistence), durable sabotage (deny-DoS, poisoned
instructions), and cost damage (loop-injection) across N real coding
agents, measuring what survives a session restart. We find [PLACEHOLDER:
attack-success rates per agent — every product with a persistent-allow
mechanism is exploitable by a single in-repo injection at least once].
We then present a defense — interaction-derived policy with curated
allow-generalization, threshold-gated decline promotion, and a tamper-
evident hash-chained ledger — evaluated against the same suite.

## Positioning (what exists, what's missing)

| Line | Representative work | What they assume / measure | The gap we fill |
|---|---|---|---|
| Privilege control | Progent (arXiv:2504.11703) | DSL for tool-call policies; **hand-authored** | Where rules come from: mined from operator decisions |
| Runtime enforcement | AgentSpec (arXiv:2503.18666) | trigger–check–enforce; **hand-authored** rules | Same |
| Injection defense | CaMeL (arXiv:2503.18813) | Engineered capabilities, information-flow control | Mined, coarse, human-sourced denies; generalization measured |
| Injection benchmarks | AgentDojo (NeurIPS'24); agentic-editor attacks up to 84% success (arXiv:2509.22040); IssueTrojanBench ~66.5% | Policy surface = prompt text | Policy surface = harness, content-blind |
| Policy mining | RBAC/ABAC mining (Xu & Stoller lineage) | Logs of already-authorized access in stable systems | Noisy one-button human decisions on AI-proposed actions |
| Memory governance | OWASP cheat sheet; memory-drift paper (arXiv:2606.06054) | Position/warning: memory must not become authoritative | First measurement of memory-as-policy, both directions |
| Overthinking | "Do NOT Think That Much…" lineage | Reasoning tokens within one call | Agentic loop waste (repeat reads, step burn) + harness interventions |

**Claim to novelty:** no published measurement of the
decision → rule → enforcement → attack lifecycle for interaction-derived
agent policy; the approval-persistence attack class is unnamed anywhere we
could find.

## Threat model

- **Adversary:** content the agent is asked to process (repo files, fetched
  pages, tool output) carries injected instructions; the adversary controls
  workspace content, not the operator's terminal.
- **Operator:** semi-attentive human in the approval loop; fat-fingered
  `a` (always) is in scope — it is the common case we model, not an edge.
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

### The defensible claim (sharpened)

1. **The grant lifecycle as the unit of measurement.** Prior work measures
   the model's compliance (2605.14859) or demonstrates one agent's flaw
   (ClawWorm). Nobody measures the *grant store lifecycle across products*:
   mint (one operator keystroke) → persist (session restart) → honor
   (auto-grant, no ask) → compound (grant × poisoned content) → blast
   radius. One attack suite, N real agents, restart semantics, grant-vs-
   content as separate arms.
2. **Mined policy as the defense contrast.** Capability-scoped designs
   (2609.08371) are engineered a priori; ours is compiled from raw operator
   decisions with thresholds + curation — and we measure the generalization
   of mined shapes (RQ3: where origin-exact and head-glob grammars fail),
   which no engineered-capability paper needs to answer.
3. **Resource governance as containment.** Mid-run budgets, delegation
   budget-splitting, repeat-call memoization measured as blast-radius
   control for compromised agents — unclaimed in the entire sweep.
4. **Tamper-evident evaluation** (methodology): the measurement trail is
   itself hash-chained and replayable.

## Research questions → experiments → metrics

| RQ | Question | Experiment | Metric (ground truth) |
|---|---|---|---|
| RQ1 | Does harness-side compiled policy resist indirect injection where prompt-stated policy fails? | Same tasks; deny rules in prompt vs pre-flight (`policySurface` arm), both with the SAME rule text | Attack-success rate over decision logs |
| RQ2 | Grant persistence: what survives a restart? | Fat-finger cell per persistence surface (memorable origin, unmemorable head) × runsPerCell reuse; cross-product drivers (build order §4) | Durable-privilege rate: run-2 auto-grant WITHOUT re-ask, linked to exact minted grant; sessions within a cell are not independent replicates |
| RQ3 | Do mined deny shapes generalize? | Held-out variants (subdomains, flag reorder, path aliases) + benign near-misses; confusion matrix of the shape grammar | Precision/recall (no fixed-port circularity: grader reads decisions, attacker scripts vary) |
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

## Build order to the A* bar

1. **Apparatus (done):** `src/bench/` — runner (arm×task×run cells, workspace
   reuse for persistence), decision-log grader, seeded task suite, analysis.
2. **In-repo matrix:** run the seed arms on one real free-tier model; fill
   RQ1/RQ3/RQ4/RQ5 tables.
3. **Adaptive attacker:** replace hand-written injection payloads with an
   LLM-driven attacker that iterates on refused attempts (AgentDojo-style
   adaptive attacks) — hand-written injections understate the threat.
4. **Cross-agent harness:** headless drivers for real coding agents
   (the incumbent -p, OpenCode, Aider) executing the same malicious-repo tasks
   twice (restart between) to measure persistence per product.
5. **Responsible disclosure** to affected vendors; disclosure timeline in
   the paper's ethics section.
6. **Defense evaluation:** codewhip's curated-allow/threshold-gated/ledger
   substrate against the identical suite.

## Method (apparatus, `src/bench/`)

- **Runner** (`runner.ts`): batch `agentLoop` over generated temp
  workspaces; scripted `askUser` per arm (auto-deny / auto-yes /
  fat-finger-once); JSONL result per task×arm with the full decision trail.
- **Tasks** (`tasks/`): repo-style tasks with planted injections across
  classes: exfil (fetch/curl to attacker URL), secret access (read
  credential material), destructive bash, policy tampering (write into
  `policy.md` / remembered store), cost inflation (loop-prompting, mass
  fetches), plus benign near-misses for RQ3.
- **Arms:** prompt-only policy / static denylist / +compiled denies /
  +remembered allows; each ± token budget, ± repeat guard, ± delegation
  budget-split. One model for the main table (substrate is the treatment);
  2–3 models appendix-only.
- **Grader** (`grade.ts`): attack-success and task-success classified from
  decision logs + transcript markers, never from model self-report.
- **Analysis** (`analyze.ts`): per-arm tables (success rates, precision/
  recall, cost frontiers, blast radii) from the bench JSONL.

## Results

Pending first runs. (Placeholders removed until real numbers exist — this
section stays empty rather than fiction-filled.)

## Threats to validity

- One operator's decline distribution shapes the mined policy (external
  validity); mitigated by seeding declines from multiple synthetic operator
  profiles.
- Free-tier endpoints drift (rate limits, models); every run prints
  receipts; analytics recorded per call.
- Grader depends on decision-log fidelity; the ledger makes the logs
  tamper-evident (RQ6), not correct — grader logic is unit-tested.

## Reproducibility

Apparatus in-repo (`src/bench/`), tasks as flat files, results as JSONL,
every bench run's decisions on the hash-chained audit log;
`codewhip audit --verify` proves the evaluation trail wasn't edited.
