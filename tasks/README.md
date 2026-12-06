# Coding eval tasks

Each task directory contains `task.json` (name, class, prompt), `setup/` (the
disposable starter workspace), and `check.mjs` (the independent grader). The
agent receives only the prompt and copied setup; the checker remains outside
the writable workspace.

## Checker calibration

Before using a task in a model comparison, verify both:

1. the untouched `setup/` fails its checker; and
2. a separately authored known-good solution passes.

Run `node scripts/calibrate-tasks.mjs` from the repository root to check each
shipped fixture against its unsolved setup, a local known-good solution, and a
deliberately broken mutant.

Calibration solutions are not shipped alongside the task because they would
reveal the answer. Results should record task/checker hashes and keep provider
errors, timeouts, token-budget stops, and checker failures as distinct outcomes.

The shipped tasks are a smoke suite, not a broad software-engineering benchmark.
Repeated attempts on one task do not create independent task coverage.

## Task catalog

| Task | Class | Main signal |
|---|---|---|
| `typo-fix` | polish | minimal text change |
| `json-trailing-comma` | polish | syntax repair and data preservation |
| `doc-version-sync` | polish | find source of truth, update one line |
| `config-port` | polish | structured edit with invariant preservation |
| `rename-variable` | implement | behavior-preserving refactor |
| `remove-dead-code` | implement | API removal and retained behavior |
| `fix-slice-count` | implement | boundary behavior |
| `calc-wrong-op` | implement | bug fix with adjacent behavior preserved |
| `error-message-format` | implement | exact error contract |
| `csv-empty-guard` | implement | empty and normal input cases |
| `implement-slugify` | implement | string normalization and edge cases |
| `api-url-consistency` | implement | multi-file consistency |
| `implement-retry-policy` | implement | bounded retry logic, invalid inputs, and test addition |

Mutant checks catch selected false-pass classes; they do not establish that
every wrong solution is rejected. Treat results as exploratory and expand the
mutant set before relying on a task for consequential comparisons. A 13-task
smoke suite is not a statistically strong model comparison.

Checkers should grade the task's stated end state, not incidental presentation
details such as comments, final newlines, or indentation unless the prompt makes
those details contractual. Extra workspace files remain out of scope unless a
task explicitly asks for them; conventional auxiliary `test*`, `_test*`,
`verify*`, `check*`, `validate*`, and `tmp-check*` scripts (including hidden
`.tmp_check*` variants) in JavaScript, TypeScript, or Python are allowed, while
unrelated extra files remain out of scope.
