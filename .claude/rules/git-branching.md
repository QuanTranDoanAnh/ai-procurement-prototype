# Git branches

This rule applies to all work in this repository.

## One branch per slice, one branch per documentation change

- Every slice is built on a new branch of its own. Open it when the slice starts, before any file is changed.
- A change that touches documents only, outside a slice, also gets a new branch of its own.
- Never commit on the default branch (`main`). A hook blocks it.

## Branch name

```
<feature|docs>/YYYYMMDD_NN_<summary>
```

| Part | Rule |
|---|---|
| `feature` or `docs` | `feature` if the branch changes code. `docs` if it changes documents only. A slice changes code, so a slice branch is always `feature`, even though it also updates the control documents. |
| `YYYYMMDD` | The date on which the branch is opened, for example `20261129`. The date does not change when work continues on a later day. |
| `NN` | Running number of the branches opened on that date, across both types: `01` for the first, `02` for the second. It starts again at `01` on the next day. |
| `<summary>` | Written by you. It says what the branch contains: two to six lower-case words joined by hyphens, letters and digits only, at most 48 characters. For a slice branch, begin with the slice id. |

Examples:

```
feature/20261129_01_s0-walking-skeleton
feature/20261203_01_s1-purchase-order-readiness
docs/20261203_02_demo-runbook-first-draft
```

## How to open a branch

Do not type the date and the number yourself. Use the script; it takes the date from the clock, finds the next free number and creates the branch from `main`:

```sh
node scripts/branch.mjs create feature s1-purchase-order-readiness
```

`node scripts/branch.mjs next <feature|docs> <summary>` shows the name without creating the branch. `node scripts/branch.mjs check` tells whether the current branch follows the convention.

## During the work

- Stay on the slice branch until the slice is accepted. After a rejection, continue on the same branch; do not open a new one.
- Commit on the branch with the message `<slice>: <what changed>`.
- Do not rename or delete branches, do not merge or rebase, do not push and do not tag. The project owner merges an accepted slice into `main`.
- The next slice branch is opened from `main` after the project owner has merged the previous slice.

## What enforces this

- `node scripts/status.mjs start <slice>` refuses to start a slice unless the current branch is a `feature` branch with a valid name, and records the branch for the slice.
- `npm run verify` fails if the slice in work is not on its recorded branch.
- The guard hook blocks commits on a branch that breaks the convention, new branches with an invalid name, and merge, rebase, rename and delete.
