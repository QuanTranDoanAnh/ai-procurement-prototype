# Development workflow

This is how the prototype is built: who does what, in which order, and what happens when something goes wrong. It applies to Claude Code and to the project owner.

## 1. Roles

| Role | Does | Does not |
|---|---|---|
| Project owner | Approves plans and decisions, reviews and accepts slices, changes protected files | Write application code during a slice |
| Claude Code | Plans, writes application code and tests, runs the gates, keeps the control documents | Accept its own work, change protected files, weaken a check |
| `ui-reviewer` subagent | Reviews screenshots independently at handover | Change files |

## 2. The slices

The prototype was started under version 2 of the brief and re-baselined to version 3 on 2 December 2026. A slice starts only when the slice before it is accepted; slices that a re-baseline closed do not count.

| Slice | Result | State | Specification |
|---|---|---|---|
| S0 | Walking skeleton: service, seed data, first list in the launchpad sandbox, all gates running | Accepted under version 2 | `docs/slices/S0.md` |
| S1 | Purchase order with qualification readiness: rule check, warning, requirement detail | Accepted under version 2 | `docs/slices/S1.md` |
| S2 to S5 | Assistant and exception request; exception decision; mailbox; hardening, as planned for version 2 | Superseded | `docs/slices/S2.md` to `S5.md` |
| S6 | Re-baseline: data model, readiness check, supplier list, requisition list | Version 3 | `docs/slices/S6.md` |
| S7 | Readiness view, with the simulated supplier page of SAP Ariba SLP | Version 3 | `docs/slices/S7.md` |
| S8 | Exception request and decision | Version 3 | `docs/slices/S8.md` |
| S9 | Purchase requisition: warning and justification | Version 3 | `docs/slices/S9.md` |
| S10 | Rule review and open items | Version 3 | `docs/slices/S10.md` |
| S11 | Supplier mailbox | Version 3 | `docs/slices/S11.md` |
| S12 | Demo hardening | Version 3 | `docs/slices/S12.md` |

A re-baseline is done by the project owner only, with `node scripts/rebaseline.mjs`. It reads `docs/control/rebaseline.json`, sets the slices named there to `superseded`, adds the new slices and records the decisions. `docs/control/REBASELINE-V3.md` describes the one of 2 December 2026. Claude Code does not run this script and does not start a superseded slice.

## 3. The loop for one slice

| Step | Who | Action | Gate |
|---|---|---|---|
| 1. Start | Project owner, Claude Code | `/slice-start <id>`; Claude Code opens the feature branch of the slice | The script refuses if the slice before it is not accepted, if a decision for the slice waits for approval, or if the branch name breaks the convention |
| 2. Plan | Claude Code | Reads the specification and presents a plan | Project owner approves the plan |
| 3. Build | Claude Code | Writes code in small steps; the lint hook checks every edit | No lint finding is left open |
| 4. Verify | Claude Code | `/slice-verify`: `npm run verify`, then `npm run verify:ui` with the app running | Both pass; every acceptance criterion is checked |
| 5. Visual review | `ui-reviewer` | Reviews the screenshots against the references and the checklist | Every "no" is fixed and step 4 is repeated |
| 6. Handover | Claude Code | `/slice-handover`: report, commit, status `ready_for_review` | The script refuses without report and a fresh passed verification |
| 7. Review | Project owner | `npm run review`, reads the report, looks at the screenshots, runs the demo steps | `npm run accept -- <id>` or `npm run reject -- <id> "reason"` |
| 8. Merge | Project owner | Merges the accepted slice branch into `main` | The next slice branch is opened from `main` |

After a rejection the slice is in `rework`: Claude Code reads the reason in `docs/control/ACCEPTANCE.md`, fixes it and repeats steps 4 to 6.

## 4. The gates

| Gate | Command | What it checks |
|---|---|---|
| Lint on edit | automatic hook | The edited file against the UI standards |
| Guardrails | part of `npm run verify` | Limits not loosened; required screens registered; suppressed rules approved |
| ESLint, Stylelint, UI5 linter | part of `npm run verify` | The whole code base against the UI standards |
| Tests | part of `npm run verify` | Business rules of the service |
| UI fidelity | `npm run verify:ui` | The rendered screens: theme, font, shell, floorplan, standard controls, theme colours, text, layout |
| Visual review | `ui-reviewer` subagent | Whether the screens look right |
| Acceptance | project owner | Whether the slice does what the demo script says |

A stop hook runs the guardrails and ESLint whenever Claude Code ends a turn in which application code changed, and asks for a progress log entry.

## 5. Not allowed

- Changing a protected file. The list is in `docs/control/guardrails.json`; it covers `tools/`, `scripts/`, `.claude/`, `docs/standards/`, `docs/brief/`, `docs/slices/`, `docs/process/`, the lint configurations and `CLAUDE.md`.
- Switching off a lint rule without an approved deviation in `docs/control/DEVIATIONS.md`.
- Removing a screen, a viewport or a step from `ui-fidelity.config.json`, or adding a key that overrides a default of the check.
- Hiding an element, hard-coding a result or special-casing a test to make a gate pass.
- Replacing a generated SAP Fiori elements screen with a hand-built one.
- Calling a real system or a model.
- Keeping retired code, seed data or screens in the repository "for later".
- Working on two slices at once, starting the next slice before acceptance, or starting a superseded slice.
- Committing on `main`, or on a branch whose name breaks the convention `<feature|docs>/YYYYMMDD_NN_<summary>`.
- `git push`, `git tag`, `git merge`, `git rebase`, `git reset --hard`, `--no-verify`, renaming or deleting a branch.

## 6. When something goes wrong

| Situation | What Claude Code does |
|---|---|
| A gate fails | Fix the cause. Count the attempts on the same problem. |
| Three failed attempts on the same problem | Stop. Add a defect to `docs/control/DEFECTS.md` with what was tried. Add a question to `docs/control/QUESTIONS.md` with options and a recommendation. Report and wait. |
| The specification is unclear or contradicts another document | Do not guess. Add a question and continue only with parts that do not depend on the answer. |
| A rule or a check seems wrong for a case | Do not work around it. Propose a deviation in `docs/control/DEVIATIONS.md` with status `proposed` and wait for approval. |
| A design choice is needed that the documents do not make | Record it in `docs/control/DECISIONS.md`. Choices that change the data model, the screen structure or the demo script need approval (`proposed`); local choices are recorded as `made`. |
| Something outside the slice is broken | Add a defect. Fix it only if it blocks the slice; otherwise leave it for the project owner to schedule. |
| An MCP server or a tool is not available | Say so. Continue with the documentation in the repository; do not invent an API. |

Order of authority when documents disagree: the slice specification, then the brief documents, then the UI standards and fidelity rules, then the architecture and journey documents. A disagreement is still logged as a question.

## 7. Sessions

- At the start of every session the hook prints the state from `docs/control`. Read the last progress log entry and the slice specification before continuing.
- Work in small steps and commit after each step that passes `npm run verify`, with the message `<slice>: <what changed>`.
- Every slice has its own branch, and so has every change to documents only. The name follows `<feature|docs>/YYYYMMDD_NN_<summary>` and is produced by `node scripts/branch.mjs create`. The rule is in `.claude/rules/git-branching.md`.
- Before a long session ends or the context is compacted, add a progress log entry that says what is done, what is in progress and what comes next, so that the next session can continue from the file alone.

## 8. Control documents

| File | Content | Written by |
|---|---|---|
| `docs/control/status.json` | State of every slice | `scripts/status.mjs` only |
| `docs/control/PROGRESS-LOG.md` | What was done in each session | Claude Code |
| `docs/control/DECISIONS.md` | Design decisions and their status | Claude Code proposes, project owner approves |
| `docs/control/DEFECTS.md` | Defects found and their status | Claude Code, project owner |
| `docs/control/QUESTIONS.md` | Questions that block or may block work | Claude Code asks, project owner answers |
| `docs/control/DEVIATIONS.md` | Approved exceptions from rules | Claude Code proposes, project owner approves |
| `docs/control/handovers/<slice>.md` | Handover report per slice | Claude Code |
| `docs/control/ACCEPTANCE.md` | Acceptance and rejection of slices | `npm run accept` and `npm run reject`, project owner only |
| `docs/control/guardrails.json` | Limits and protected paths | Project owner only |
