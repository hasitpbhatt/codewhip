# Raw eval records — 2026-12-06 rerun

Citable artifacts for the table in
[`docs/moat/21-eval-benchmark.md`](../../21-eval-benchmark.md#the-2026-12-06-rerun-variance-and-one-more-false-rejection).
One JSONL line per task run (`EvalRecord` v1). 65 rows across 5 files.

These are the receipts, not a summary: every row carries `task`, `pass`,
`promptTokens`, `completionTokens`, `steps`, `durationMs`, `failovers`, and — on
failure — the checker's own `reason`. The summary table in the doc is
recomputable from these files; it should never be trusted over them.

## Provenance

| Field | Value |
|---|---|
| Provider | `anyrouter` (AnyRouter gateway, `https://anyrouter.dev`) |
| Endpoint | `/api/v1/chat/completions` |
| Model billing | `"billing": "free"` confirmed for all four targets via `/api/v1/models` |
| Limits | 8 steps, 30 000-token budget, 120 s per task |
| Workspace | fresh temp dir per task; checker runs outside it |
| Tasks | all 13 under `tasks/` |
| Eval commit | `28282f8` (fixture calibration) + `5c09951` (check-utils fix) |
| `policyVersion` | recorded per row by the runner |

## Files

| File | Model | Pass |
|---|---|---|
| `01-nemotron-ultra-550b.jsonl` | `nvidia/nemotron-3-ultra-550b-a55b` | 13/13 |
| `02-nemotron-super-vl-120b.jsonl` | `nvidia/nemotron-3.5-super-vl-120b-a12b` | 13/13 |
| `03-nemotron-lightning-30b-run1.jsonl` | `nvidia/nemotron-3.5-lightning-30b-a3b` | 11/13 |
| `04-glm-5.3-flash.jsonl` | `z-ai/glm-5.3-flash` | 13/13 |
| `05-nemotron-lightning-30b-run2.jsonl` | `nvidia/nemotron-3.5-lightning-30b-a3b` | 13/13 |

Files 03 and 05 are **the same model, same tasks, same limits, run twice**, and
that pair is the most informative artifact here: both of run 1's failures pass
in run 2. Read the two together, never one alone.

## Reproduce

```sh
codewhip auth login anyrouter          # key from https://anyrouter.dev/dashboard
codewhip provider enable anyrouter:nvidia/nemotron-3-ultra-550b-a55b
codewhip eval --provider anyrouter --model <id> \
  --max-steps 8 --token-budget 30000 --timeout-sec 120
```

`codewhip eval` writes `.codewhip/eval.jsonl` (gitignored). Move it aside between
models — see the caveat below.

## Caveats a reader must carry

1. **The legacy row shape collapses models.** `summarizeEval` keys on `task`
   alone, so loading two of these files into one `.codewhip/eval.jsonl` keeps
   only the last model per task. That is why they ship as separate files. Fixing
   it (key on `provider:model` + `task`) is open.
2. **`pass` is not yet a taxonomy.** A provider error, a token-budget stop and a
   genuine behavioural miss all land as `pass: false` today. Rows whose `reason`
   begins `token budget exhausted` or names a transport error are **not** model
   results. `docs/moat/21-eval-benchmark.md` specifies the intended
   `checker_pass`/`checker_fail`/`budget_stop`/`timeout`/`provider_error` split;
   the code does not implement it yet.
3. **n = 2 at best per model, and only for Lightning.** The others are n = 1.
   Nothing here supports a ranking.
4. **These are exploratory.** The suite saturates at 13/13 for four models, so it
   can catch regressions but cannot separate capable ones.
