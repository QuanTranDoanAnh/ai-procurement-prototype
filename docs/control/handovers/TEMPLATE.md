# Handover report: <slice id> <slice title>

Date: YYYY-MM-DD · Commit: <short hash>

## 1. What was built

Two to five sentences. What a user can now do that they could not do before.

## 2. Acceptance criteria

| ID | Met | Evidence |
|---|---|---|
| <slice>-01 | yes / no | Screenshot name, test name or the observation that shows it |

## 3. Demo steps covered

List the steps of `docs/brief/DEMO-SCRIPT.md` that now work, and how to run them (user, tile, case).

## 4. What is simulated or stubbed in this slice

Each simulated behaviour and where the user sees "(simulated)".

## 5. Gate results

| Gate | Result | Notes |
|---|---|---|
| `npm run verify` | pass / fail | |
| `npm run verify:ui` | pass / fail | Number of screens and viewports checked |
| Visual review by `ui-reviewer` | passes / needs changes | |

## 6. Visual review

Paste the reviewer's result tables. For each "no": what was changed, and the screenshot after the change. State what the reviewer could not judge.

## 7. Screens registered for the UI check

| Screen name | State it shows | Added or changed in this slice |
|---|---|---|

## 8. Decisions, deviations, defects, questions

IDs raised in this slice and their status. Write "none" if there are none.

## 9. Changes outside the slice

Anything changed that the slice specification did not ask for, and why. Write "none" if there is none.

## 10. Known gaps and what to look at first

What is weakest in this slice. Where the reviewer should look first.
