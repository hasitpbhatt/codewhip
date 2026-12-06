# 21 — The eval fixtures: what they measure, and what they do not

Ratified 2026-12-05. Scope: the 13 fixture tasks under `tasks/`, the checker
calibration contract, and the learnings from the first multi-model comparison.
This file is the durable record; the raw run receipts are kept outside the repo
because they are exploratory, not citable.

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
  disappeared on rerun. No variance estimate, no confidence interval.
- **Provider instability is load-bearing.** GLM's 3/13 is almost entirely
  `upstream_exhausted`, 402 credit errors and 401s from upstream backends. Its
  one genuine miss was the CSV task. Reporting 3/13 as a capability figure would
  be false.
- **A ceiling of 13/13 has no discrimination left.** Three models saturating
  means the suite cannot separate them; it can only catch regressions by weaker
  models. Growing it means harder tasks and deeper mutants, not more runs.
- **Budget stops must stay separate.** They are recorded as their own outcome,
  never folded into "passed" or "failed".

The honest claim: **the suite is a usable regression harness across four real
models on one provider, and every failure it reported in this pass was traced to
a harness defect or provider error rather than an unexplained model miss.** That
is a good property for a smoke suite and a bad one for a leaderboard — a suite
that no longer fails good solutions is measuring less than it appears to.

## Outcome taxonomy (keep these distinct)

Mixing these is how a benchmark lies to its operator:

| Outcome | Meaning |
|---|---|
| `checker_pass` | the task's stated end state was reached |
| `checker_fail` | a real behavioural miss — the only kind that is a model result |
| `budget_stop` | ran out of steps/tokens; correctness unknown |
| `timeout` | the task clock expired; correctness unknown |
| `provider_error` | transport/upstream failure; the model never answered |

Only `checker_fail` is evidence about the model. Retrying `provider_error` is
allowed, but only in a **fresh workspace** and with the original record kept.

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
