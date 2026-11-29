# Prototype architecture

Status: draft. This is the target structure for the code Claude Code writes. A change to it is a decision and goes through `docs/control/DECISIONS.md`.

## 1. Repository layout for the application code

| Path | Content |
|---|---|
| `db/schema.cds` | Entities |
| `db/data/*.csv` | Seed data (see `docs/brief/DATA-SPEC.md`) |
| `srv/review-service.cds`, `srv/review-service.js` | OData V4 service for review, confirmation and conversation |
| `srv/annotations/*.cds` | UI annotations for the SAP Fiori elements screens |
| `srv/sim/` | Simulated systems: SAP Ariba write-back and task return |
| `srv/agent/` | Scripted assistant: intents, answers in English and German, prepared actions |
| `app/review/` | SAP Fiori elements app "Supplier Evaluations": worklist and case review, with the conversation pane |
| `app/confirm/` | SAP Fiori elements app "Confirmations": queue and detail |
| `app/*/webapp/test/flpSandbox.html` | Launchpad sandbox with both tiles |
| `test/` | Service tests for the business rules |

## 2. Entities

| Entity | Purpose | Key fields |
|---|---|---|
| Suppliers | Supplier master data for display | supplier number, name, country, category |
| Cases | One evaluation case | supplier, type, status, step, draft total, final total, pass mark, due date, claimed by, decided by |
| Criteria | Criterion of a rubric version | name, weight, maximum score, type (rule or model) |
| CriterionScores | One criterion in one case | draft score, draft reason, final score, change reason, flagged, flag reason, reviewed |
| Evidence | Evidence for a criterion score | quoted supplier answer, source question, document name |
| HistoryEntries | What happened to a case | time, person, event, detail |
| Messages | Conversation messages | case, role (user or assistant), text, card type, source, time |
| PreparedActions | Actions waiting for confirmation | action type, system, object, acting person, change, effect, state |

Use SAP Fiori elements draft handling for the editable case review.

## 3. Case states used in the prototype

`Drafted` → `In Review` → `Pending Confirmation` (only when the four-eyes rule triggers) → `Finalized` → `Written Back`.

Seed data also contains cases in every one of these states and a few in `Stale` and `Cancelled`, so that the worklist looks real. The states `New`, `Collecting Input`, `Collected` and `Failed` of the full solution are not built.

## 4. Business rules enforced in the service

| Rule | Behaviour |
|---|---|
| Claim | Opening a drafted case for edit sets `In Review` and the reviewer |
| Accept unflagged | Sets the final score to the draft for all criteria that are not flagged |
| Change needs reason | A final score that differs from the draft is rejected without a reason |
| Flagged criteria | A case cannot be submitted while a flagged criterion is not reviewed |
| Four-eyes trigger (prototype values) | A change of 2 points or more on a criterion, or a change that moves the total across the pass mark |
| Second reviewer | Must be a different user than the reviewer; confirms or returns with a comment |
| Write-back | After finalisation the simulated SAP Ariba module is called with the reviewer's name; the case becomes `Written Back` |
| History | Every one of these steps adds a history entry |

The thresholds are fixed values in the prototype. In the solution they are parameters of the rubric.

## 5. Scripted assistant

| Element | Design |
|---|---|
| Entry point | Unbound action `ask(caseID, text)` returns the assistant's messages |
| Intent matching | Keywords per intent, in English and German; no model call |
| Answers | Templates filled from the case data, so that the answer fits the open case |
| Actions | `prepareAction` creates a PreparedAction and returns the card content; `confirmAction(id)` executes it; `cancelAction(id)` discards it |
| Delay | The service waits 0.6 to 1.5 seconds before it answers, so that the working state is visible |
| Unknown input | A fixed answer that lists what the assistant can do in the prototype |

Intents for the first version: missing items of a case; request more information from the supplier (medium risk, simulated SAP Ariba); add an internal note (low risk); open cases of a supplier; status of a case.

## 6. Mock users

CAP mock authentication with the users of `docs/brief/DEMO-SCRIPT.md`. Roles: `Reviewer` (anna, jonas), `RubricAdmin` (miriam). The second-reviewer rule compares user names.

## 7. Open technical point

How the conversation pane sits beside a SAP Fiori elements page is not settled. Slice S4 starts with a short spike and records the result as a decision. The fallback is a custom page with the case summary on the left and the pane on the right.
