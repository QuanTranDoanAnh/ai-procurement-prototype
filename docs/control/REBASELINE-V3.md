# Re-baseline to version 3 of the brief

2 December 2026 · For the project owner and for Claude Code · Protected file

## 1. Why

The customer read the solution documents and the prototype idea again and corrected the understanding of its intent. The first work package does not start at the purchase order. It starts where a supplier is registered and qualified: the purchaser must apply every requirement the customer's rules demand, or record that the owning function agreed to an exception. A warning in a purchasing transaction is the second control, and the project owner placed it at the purchase requisition.

Versions 0 to 2 of the prototype were built around a purchase order. Version 3 is built around the readiness view.

## 2. What changes for the viewer

| Topic | Version 2 (slices S0 to S2) | Version 3 (slices S6 to S12) |
|---|---|---|
| Main screen | Purchase order with a readiness section | Readiness view of a supplier: one status per product group, each requirement with its tab and row |
| SAP Ariba SLP | Only as seed data | Also a simulated supplier page, on which the presenter sends and approves a questionnaire |
| Transaction | Purchase order, warning at save | Purchase requisition, warning and a recorded justification |
| Exception | Per purchase order and requirement | Per supplier, product group, operating company and requirement, with a review date |
| Request | Through an assistant pane | In the requirement detail, with a drafted justification in the confirmation |
| Decision | Inbox task | A card that links to a decision screen; confirm, reject or return |
| Rules | Read-only list | Review of proposed conditions beside the comments of the workbook; sign-off per tab; activation of a version |
| Assistant | Pane beside the purchase order | None. The solution has no assistant of its own |
| Status words | "Complete", "2 gaps", "Exception confirmed" | The fixed words of the UI design standards, section 6 |
| Mailbox | Planned as slice S4 | Slice S11, almost unchanged |

## 3. State of the slices

| Slice | State after the re-baseline |
|---|---|
| S0, S1 | Accepted, as built under version 2. Their acceptance stands; their screens are no longer required by the guardrails |
| S2 | Superseded. Not accepted. Its work is kept where section 4 says so |
| S3, S4, S5 | Superseded. Never started |
| S6 to S12 | New, not started |

The specifications of S0 to S5 stay in `docs/slices/` as a record. Nobody builds from them.

## 4. What becomes of the existing code

The author of version 3 has not seen the code of the repository. The first step of slice S6 is therefore an inventory by Claude Code, approved by the project owner with the plan. The principles:

| Existing | Becomes |
|---|---|
| CAP project, SAPUI5 set-up, launchpad sandbox, mock authentication, gates | Kept |
| Suppliers, product groups, functions, requirements, rule versions, rules, history | Kept and extended |
| The readiness check and its tests | Reworked: same idea, new inputs, states and status words |
| Purchase order app | Converted into the requisition app in slice S6: every screen, text, entity, test and seed row. The warning stays on the page; the requirement results move to the readiness view. `docs/brief/PO-TO-PR-CONVERSION.md` fixes what replaces what |
| Exception request per purchase order | Reworked to the exception register |
| Assistant pane and scripted assistant | Retired |
| Action confirmation, AI notice, prepared texts | Kept |
| Decisions, questions, defects and deviations of S0 to S2 | Reviewed in slice S6: each either no longer applies, is carried over, or stays open |

The prototype architecture, section 9, has the same table for Claude Code.

## 5. What the re-baseline changed in the repository

Replaced by the project owner from the delivered files:

| Path | Change |
|---|---|
| `CLAUDE.md`, `README.md`, `docs/README.md` | Version 3; no assistant pane; status words; who decides |
| `docs/brief/` | Brief, demo script, prototype architecture and data specification in version 3; `PO-TO-PR-CONVERSION.md` for the conversion of the purchase order into the requisition |
| `docs/slices/S6.md` to `S12.md` | New |
| `docs/standards/` | Customer intent v0.3.3, solution architecture v0.5.3, user journeys v0.4.2, UI design standards v0.3.1; the journeys also as HTML; the five screen sketches in `sketches/` |
| `docs/process/WORKFLOW.md`, `docs/control/REVIEW-GUIDE.md`, `docs/reference/README.md` | Slices of version 3; the state `superseded`; new reference images |
| `docs/control/guardrails.json` | Required screens and apps of S6 to S12; those of S0 and S1 removed; two more protected files |
| `docs/control/rebaseline.json`, this file | New |
| `scripts/status.mjs`, `scripts/check-guardrails.mjs`, `scripts/lib/common.mjs`, `scripts/rebaseline.mjs` | The state `superseded`; an app can be required from a slice on; the re-baseline script |
| `.claude/hooks/guard.mjs`, `.claude/rules/service.md`, `.claude/rules/ui.md`, `.claude/agents/ui-reviewer.md` | The re-baseline script is blocked for Claude Code; rules and reviewer follow version 3 |
| `tools/ws-ui-lint/` | Version 1.4.0: catalogue of the UI design standards v0.3.1; fidelity rules PF-01 to PF-25; new runtime check PF-C16 |

Changed by `scripts/rebaseline.mjs`: `docs/control/status.json`, `docs/control/DECISIONS.md`, `docs/control/ACCEPTANCE.md`.

Not touched: the application code, `ws-ui.config.json`, `ui-fidelity.config.json`, `package.json`, the logs of defects, questions, deviations and progress, the handover reports. Claude Code changes the two configuration files in slice S6.

## 6. How the project owner applies it

1. Check where slice S2 stands: `npm run status`. Commit what is uncommitted on its branch.
2. Decide what happens to the work of slice S2. Recommended: merge its branch into `main` without accepting it, so that the action confirmation, the AI notice and the prepared texts are there for slice S6. The alternative is to leave the branch unmerged; slices S7 and S8 then build these parts again.

   ```sh
   git switch main
   git merge --no-ff <branch of slice S2>
   ```

3. Open a branch for the re-baseline and copy the delivered files over the repository:

   ```sh
   node scripts/branch.mjs create docs brief-v3
   ```

   Then look at `git status` and `git diff`. If a file you had changed yourself is among the replaced ones, compare before you go on.

4. Read `docs/brief/PROTOTYPE-BRIEF.md`, in particular section 8, and the slice specifications. Change what is not right.
5. See what the script will do, then apply it:

   ```sh
   node scripts/rebaseline.mjs
   node scripts/rebaseline.mjs --apply --approve
   ```

   With `--approve` the seven decisions of the re-baseline are recorded as approved. Without it they are recorded as proposed, and slice S6 cannot start until you have set them to approved in `docs/control/DECISIONS.md`.

6. Check the gates and commit:

   ```sh
   npm run verify
   git add -A
   git commit -m "docs: re-baseline to version 3 of the brief"
   git switch main
   git merge --no-ff <the docs branch>
   ```

   `npm run verify` must pass on the existing code: the re-baseline changes no application code and no lint rule's behaviour. If it fails, the cause is in the copied files; do not start slice S6 before it passes.

7. Set the open and deferred defects of slice S2 in `docs/control/DEFECTS.md` to `deferred` with the reason "re-examined in slice S6". Slice S6 proposes what becomes of each.
8. Replace the reference images as `docs/reference/README.md` says.
9. Start Claude Code and run `/slice-start S6`.

Run step 5 before step 6: until the script has closed slice S2, the guardrail check reports that the slice in work belongs to another branch.

## 7. What was tested, and what was not

Tested in a scratch repository that imitated the state after slice S2 (S0 and S1 accepted, S2 in work on its own branch, the old apps and screens registered, decisions up to D-014):

- the dry run and both ways of applying the script; a second run is refused;
- the decision rows D-015 to D-021, the change of D-008 and D-011 to superseded, the rows in the acceptance record;
- `status start S6`: refused with proposed decisions and on `main`; started on a feature branch; S2 and S7 refused afterwards;
- the guardrail check: no finding after the re-baseline with the old configuration; at the handover of S6 it asks for the two new screens and the two new apps;
- the guard hook: the script and `rebaseline.json` are blocked for Claude Code;
- the lint set 1.4.0 and its two self-tests, including the new check PF-C16.

Not tested: `npm run verify` on the real code of the repository after the copy; the script against the real `DECISIONS.md`, whose rows may differ from the imitated ones; anything inside a Claude Code session. The script changes a decision row only if it finds the ID and five columns; otherwise it reports the row and leaves it alone.

The specifications of version 3 have not been tried by building. Expect slice S6 to show where one needs a correction, and expect Claude Code to raise it in `docs/control/QUESTIONS.md`.

## 8. Update of 2 December 2026, afternoon: purchase order becomes requisition

The project owner pointed out that every screen built up to slice S2 is centred on the purchase order and that the data has to become requisitions. Version 3 already replaced the purchase order; this update fixes the conversion in detail and changes one thing: slice S6 converts the existing order screens and keeps the warning on the page, where the first delivery removed it in S6 and built it again in S9.

| File | Change |
|---|---|
| `docs/brief/PO-TO-PR-CONVERSION.md` | New: what replaces what, for objects, fields, screens, words, data, rules and tests |
| `docs/brief/PROTOTYPE-ARCHITECTURE.md`, `DATA-SPEC.md`, `DEMO-SCRIPT.md` | Version 3.1: the requisition item is the object; one row and one page per item |
| `docs/brief/PROTOTYPE-BRIEF.md` | One sentence that names the conversion document |
| `docs/slices/S6.md`, `S9.md` | S6 converts and keeps the warning, with three more acceptance criteria; S9 completes it |
| `docs/control/guardrails.json` | The screen `requisition-warning` is required from S6 on, not from S9 |

If the first delivery is already applied: open a docs branch, copy the delivered files over the repository again, commit and merge. Do not run `scripts/rebaseline.mjs` again; it refuses, because the re-baseline is recorded. If slice S6 is already started, tell Claude Code to read `docs/slices/S6.md` and `docs/brief/PO-TO-PR-CONVERSION.md` again and to present its plan anew.
