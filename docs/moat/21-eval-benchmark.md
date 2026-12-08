# 21 — The eval fixtures: what they measure, and what they do not

Ratified 2026-12-05. Scope: the 13 fixture tasks under `tasks/`, the checker
calibration contract, and the learnings from the first multi-model comparison.
This file is the durable record; the raw run receipts are kept outside the repo
because they are exploratory, not citable.

**Correction and current use (2026-12-08):** this opening describes the
2026-12-05 exploratory runs; the later 2026-12-06 eval receipts are checked in
at [`bench/2026-12-06/`](bench/2026-12-06/README.md). Both remain dated,
exploratory evidence. The 13 fixtures are a regression/smoke suite, not a
model-ranking instrument. Preserve the historical tables below as run records,
not as current comparative claims. For external comparisons use a pinned,
independently maintained task set and report harness and permission settings.
The complete Terminal-Bench 4.1 run includes GPU-dependent tasks; a locally
selected subset is a different experiment from the full benchmark.

## What the suite is

`codewhip eval` copies each fixture's `setup/` into a disposable temp dir, runs
the agent against the task prompt, and then grades with `check.mjs` — which runs
*outside* the writable workspace, so the agent cannot edit its own grader. Exit
0 is a pass. 13 tasks: 4 polish, 9 implement.

`tasks/README.md` is the operator-facing contract. This document is the
reasoning behind it.

## The calibration contract

An eval fixture is worthless the moment its grader stops discriminating. Every
task therefore ships four verified points:

| Point | Meaning |
|---|---|
| **baseline** | the untouched `setup/` must **fail** |
| **known-good** | an independently authored solution must **pass** |
| **accepted variant** | presentation-only differences must still **pass** |
| **mutant** | one deliberate behavioural defect must **fail** |

`npm run calibrate` (`scripts/calibrate-tasks.mjs`) checks all four for every
task in temp dirs, and **CI runs it** (`.github/workflows/ci.yml`). This is the
load-bearing guard: without it, a checker edit can invert a task's grading and
still leave a green pipeline. Current state: `calibrated 13 task(s); 0 issue(s)`.

A fifth check exists for `fix-slice-count`: an unrelated extra file must be
rejected, proving the fixture still enforces its file contract.

## Learnings from the first model comparison

These are the changes the comparison actually justified. Each replaced a
**false rejection** — a model doing the right thing and failing anyway.

1. **Grade the end state, not the presentation.** Checkers no longer reject on
   comments, final newlines, or indentation unless the prompt makes those
   contractual. `calc-wrong-op` previously failed a correct fix that dropped a
   `// BUG` comment; `remove-dead-code` failed on a trailing newline.
2. **Auxiliary test scripts are legitimate.** Agents routinely write their own
   `test*`, `_test*`, `verify*`, `check*`, `validate*` and `.tmp_check*` files.
   `tasks/check-utils.mjs` now admits all of these (JS/TS/Python) while still
   rejecting unrelated artifacts. Before this, a *correct* solution failed for
   the crime of self-verifying.
3. **Test-addition tasks must test behaviour, not spelling.** The
   `implement-retry-policy` checker originally demanded a literal `3` in the
   test file. It now accepts `MAX_ATTEMPTS`, any assertion style, and grades the
   five required cases by observable behaviour — while still requiring the test
   file to differ from the starter and to actually import and exercise
   `shouldRetry`.
4. **`.codewhip/` is the harness's, not the task's.** Checkers skip the eval's
   own audit/outcome/checkpoint records, which the runner writes into the
   fixture. A grader that counted them as stray files would fail every run.

The general rule: **a checker may only fail a solution for a stated task
contract, never for an incidental choice the prompt left open.**

Everything above was found by *calibration and design review*. The 2026-12-05
live runs found four more defects that calibration alone could not catch —
because each one required a real model to fail a task it had actually solved.
See "What the runs actually caught" below.

## Results (2026-12-05, real custom provider)

Four models on the same gateway (`meeting-model`), identical limits — 8 steps,
30 000-token budget, 120 s per task, fresh workspace per task, all 13 tasks:

| Model | Pass | Notes |
|---|---|---|
| `nvidia/nemotron-3-ultra-550b-a55b` | **13/13** | clean sweep |
| `nvidia/nemotron-3.5-super-vl-120b-a12b` | **13/13** | clean sweep |
| `nvidia/nemotron-3.5-lightning-30b-a3b` | 12/13 | one variance failure, passed on rerun |
| `z-ai/glm-5.3-flash` | 3/13 | **not a model result** — 8 of 10 failures were `upstream_exhausted`/502 |

The headline is not the ranking — it is that **three of the four suites reached
100% once the harness bugs below were fixed**, which means the suite had been
measuring the harness, not the models.

### What the runs actually caught

1. **A token budget that truncated instead of measuring.** At the original
   18 000-token limit, Lightning scored 8/13 with five failures clustered at
   18.3–20.5 k — *just* over the ceiling. Re-run at 30 k, the same model on the
   same tasks scored 12/13. A budget stop is not a capability signal, and
   grading one as a failure produced a fake capability gap.
2. **A checker that graded spelling, not behaviour.** `implement-retry-policy`
   accepted only `400|401|403|404` as a "non-retryable status". A model that
   correctly tested `200`, `399` and `600` was failed for choosing different
   valid examples. The checker now parses the calls and asks whether the status
   is outside the retryable set.
3. **A prompt that under-specified its own grader.** `csv-empty-guard` asserted
   `parseCsv("a,b\n") === [["a","b"]]`, but the prompt only asked for
   empty/whitespace handling. Two different strong models independently
   preserved the starter's existing trailing-newline behaviour — correct per the
   prompt, failed by the checker. The prompt now states the trailing-newline
   requirement, because the check is legitimate and worth testing.
4. **A silent-flag parser.** `codewhip eval` read flags with `indexOf`, so
   `--timeout 120` (really `--timeout-sec`) and `--max-tokens` (really
   `--token-budget`) were **silently ignored** and the run used its defaults.
   Unknown flags now error. This one mattered directly: it is how the 18 k
   default was applied to runs believed to be configured otherwise.

## What the numbers do *not* support

Even with four clean suites, these results are **exploratory**, not a
benchmark:

- **n = 1 per model.** One variance failure (Lightning's `remove-dead-code`)
  disappeared on rerun. No variance estimate, no confidence interval. The
  2026-12-06 rerun quantified this: see below.
- **Provider instability is load-bearing.** GLM's 3/13 was almost entirely
  `upstream_exhausted`, 402 credit errors and 401s from upstream backends. Its
  one genuine miss was the CSV task. Reporting 3/13 as a capability figure would
  be false — and the 2026-12-06 rerun scored the same model 13/13, which
  confirms it.
- **A ceiling of 13/13 has no discrimination left.** Three models saturating
  means the suite cannot separate them; it can only catch regressions by weaker
  models. Growing it means harder tasks and deeper mutants, not more runs. The
  2026-12-06 rerun made this starker: *four* models saturate, and the only
  sub-13 score was variance that vanished on rerun.
- **Budget stops must stay separate.** Recorded as `budget_stop`, which is
  `pass: false` with `outcome` saying why. They are excluded from the bar rather
  than counted as either outcome, and the exclusion is printed next to the rate.

The honest claim: **the suite is a usable regression harness across four real
models on one provider, and every failure it reported in this pass was traced to
a harness defect or provider error rather than an unexplained model miss.** That
is a good property for a smoke suite and a bad one for a leaderboard — a suite
that no longer fails good solutions is measuring less than it appears to.

## The 2026-12-06 rerun: variance, and one more false rejection

The 2026-12-05 table was reproduced from scratch on the AnyRouter gateway
(525 models, `billing: "free"` on all four targets), same limits — 8 steps,
30 000-token budget, 120 s per task, fresh workspace, all 13 tasks. Raw
artifacts are committed at
[`bench/2026-12-06/`](bench/2026-12-06/README.md) — 65 `EvalRecord` rows, one
JSONL per model run, so every number below is recomputable.

| Run | Model | Pass | Prompt tok | Completion tok |
|---|---|---|---|---|
| 01 | `nvidia/nemotron-3-ultra-550b-a55b` | **13/13** | 208 696 | 8 104 |
| 02 | `nvidia/nemotron-3.5-super-vl-120b-a12b` | **13/13** | 243 164 | 10 188 |
| 03 | `nvidia/nemotron-3.5-lightning-30b-a3b` | **11/13** | 279 421 | 17 631 |
| 04 | `z-ai/glm-5.3-flash` | **13/13** | 181 006 | 12 255 |
| 05 | `nvidia/nemotron-3.5-lightning-30b-a3b` (rerun) | **13/13** | 294 240 | 12 631 |

Two things this settles:

1. **GLM's old 3/13 was provider failure, not capability.** The same model scored
   13/13 here. The 2026-12-05 footnote was right, and it is now demonstrated
   rather than asserted. Any table that kept 3/13 as a model result was wrong.
2. **The one real number is variance, not a ranking.** Lightning is the only
   model that failed anything, and a straight rerun flipped *both* of its misses:

   | Task | Run 1 | Run 2 |
   |---|---|---|
   | `calc-wrong-op` | FAIL | PASS |
   | `implement-retry-policy` | FAIL | PASS |

   Both flips are **variance on the harness side of the measure**, and only one
   instrument (the rerun) could reveal it. So the reproducible claim is not
   "Lightning is weaker" but "Lightning's pass rate on this suite is between
   11/13 and 13/13, n=2" — which is to say the suite still cannot rank these
   four models.

`calc-wrong-op`'s run-1 miss produced the *right end state* and still failed on
presentation: the model dropped the `// BUG` marker comment, which the checker
normalizes for, but also left the file otherwise byte-different. Worth noting
because it is the same class of defect the 2026-12-05 pass fixed three of — and
it recurred.

### A fourth false rejection, found and fixed

`implement-retry-policy` run-1 failed with:

```
checker exit 1: unexpected non-test fixture files were added
+ actual - expected
+ [ 'run_tests.mjs' ]
```

The task's prompt says to "add or update `retry.test.mjs`", and the model wrote
`retry.test.mjs` **and** a `run_tests.mjs` shim to execute it. `tasks/README.md`
explicitly promises that conventional auxiliary scripts are in scope:

> conventional auxiliary `test*`, `_test*`, `verify*`, `check*`, `validate*`
> … scripts (including hidden `.tmp_check*` variants) … are allowed

But `isAuxiliaryCheck` in `tasks/check-utils.mjs` anchored its pattern to a
token at the *start* of the basename, so these were all rejected:

| Basename | Old | Why it matters |
|---|---|---|
| `run_tests.mjs` | rejected | the actual failure |
| `foo.test.mjs` | rejected | the dominant JS convention |
| `retry.test.mjs` | rejected | the name the task itself asks for in variants |
| `smoke_test.mjs` | rejected | common |
| `run_all_tests.mjs` | rejected | common |

The pattern now matches a test/verify/check/spec token in any position
(`(?:^|[-_.])(?:test|tests|spec|verify|check…)`), while still rejecting
near-misses that merely contain one (`contest.mjs`, `checkerboard.mjs`,
`attestation.js`). Pinned by two tests in `src/eval.test.ts` that drive the
helper as a subprocess — the same way a checker consumes it.

This is the fourth defect found by *running the suite*, and like the first
three it was a false rejection of correct work. The pattern is consistent
enough to state as a rule: **every live run so far has found the harness
punishing a correct solution, never a checker catching a plausible wrong one.**

## Outcome taxonomy (keep these distinct)

Mixing these is how a benchmark lies to its operator:

| Outcome | Meaning |
|---|---|
| `checker_pass` | the task's stated end state was reached |
| `checker_fail` | a real behavioural miss — the only kind that is a model result |
| `budget_stop` | ran out of steps/tokens; correctness unknown |
| `timeout` | the task clock expired; correctness unknown |
| `provider_error` | transport/upstream failure; the model never answered |

`checker_fail` is evidence of a checker failure, not automatically a model
mistake: task ambiguity, harness and checker defects still need investigation.
Retrying `provider_error` is
allowed, but only in a **fresh workspace** and with the original record kept.

**Status: implemented** (`src/eval-store.ts` + `src/eval.ts`, 2026-12-06).
`EvalRecord.outcome` carries the taxonomy, `classifyOutcome` assigns it at
write time, and `summarizeEval` computes each bar over **measured runs only**
(`checker_pass` + `checker_fail`), reporting the excluded runs beside the rate
instead of folding them into the denominator. The classification order is the
load-bearing part: a run that was cut short (`token_budget`, `cost_budget`,
`max_steps`, task timeout, cancel) is *never* graded as a behavioural miss,
even when the checker said no — it was grading an incomplete workspace. Only a
run that ended on its own may be judged as the model's result.

Legacy rows written before the field existed carry no `outcome`; `outcomeOf`
infers one from `reason`, deferring to `pass` first so a run that exhausted its
budget *after* the checker accepted the work stays a pass. Inference is best
effort and exists only so old files read back without rewriting history.

A correction to what this section claimed while unimplemented: it said the
2026-12-06 artifacts "contain both kinds". They do contain two
`token budget exhausted` rows, but **both were passes** — the work had landed
before the budget ran out, and neither distorted a rate. The grading error that
actually mattered was in 2026-12-05, where a `not_found` model error was
recorded as a failure. So the taxonomy's first real capture is that upstream
error, not the budget rows.

## Rules for growing this

- **Add a task only for a gap, not for volume.** The bottleneck is grader
  quality, not task count.
- **Never weaken a checker to make a model pass.** Relax a constraint only when
  it is genuinely presentation-only and unrelated to the stated end state.
- **Expand the mutant set before trusting a task for a consequential
  comparison.** Mutant coverage is currently one defect per task; it catches
  selected false-pass classes, not all of them.
- **Keep the smoke-suite disclaimer.** `tasks/README.md` says this is not a
  broad software-engineering benchmark, and that repeated attempts on one task
  do not create independent coverage. That sentence stays true until the task
  count and the mutant depth both grow by an order of magnitude.
