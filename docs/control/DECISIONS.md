# Decision log

Design decisions that the documents do not already make. Claude Code proposes; the project owner approves by changing the status.

Status values: `proposed` (waiting for the project owner), `approved`, `rejected`, `superseded` (replaced by a later decision, named in the row), `made` (a local choice that needs no approval, recorded for traceability).

A decision that changes the data model, the screen structure, the demo script or a tool version needs approval. To add one, append a row and, below the table, a short section with the same ID that gives the context, the options considered and the reason.

| ID    | Decision                                                                                                                                                                                                                                        | Slice | Status     | Date       |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---------- | ---------- |
| D-001 | Build the prototype as a CAP service with SAP Fiori elements apps, run locally in a launchpad sandbox; no static HTML mock-up                                                                                                                   | S0    | approved   | 2026-11-28 |
| D-002 | Simulate every external system and the AI: seeded draft scores, scripted assistant, simulated SAP Ariba write-back                                                                                                                              | S0    | approved   | 2026-11-28 |
| D-003 | Use SAPUI5 1.136 and load it from the SAP content delivery network; the demo then needs internet access                                                                                                                                         | S0    | approved   | 2026-11-28 |
| D-004 | Demo scope is Flow A (onboarding review with second reviewer) and Flow B (assistant with confirmed action); performance evaluation is not built. Replaced by D-007                                                                              | S0    | superseded | 2026-11-29 |
| D-005 | Two apps and two tiles: `app/review` (worklist, case review, conversation) and `app/confirm` (confirmation queue and detail). Replaced by the four tiles of brief version 2, section 6                                                          | S0    | superseded | 2026-11-29 |
| D-006 | How the assistant pane is placed beside a SAP Fiori elements page (purchase order): to be proposed after a spike in the slice that builds the pane                                                                                              | S2    | open       | 2026-11-29 |
| D-007 | Rescope the prototype to WP1 supplier qualification readiness and WP2 supplier inquiry, following the customer intent description. The AI scoring workspace, the four-eyes confirmation and the agent action catalogue of version 1 are dropped | S0    | approved   | 2026-11-29 |
| D-008 | WP1 is shown on a simulated purchase order, not on a purchase requisition, a contract or in FUTURA Smart                                                                                                                                        | S0    | approved   | 2026-11-29 |
| D-009 | The readiness check is real rule code on illustrative rule data; explanations, classifications and drafts are prepared texts                                                                                                                    | S0    | approved   | 2026-11-29 |
| D-010 | WP2 is shown in a simulated mailbox built with SAP Fiori controls, not in Outlook or Copilot                                                                                                                                                    | S0    | approved   | 2026-11-29 |
| D-011 | The confirmation of an exception by the responsible function is shown as a simulated inbox task                                                                                                                                                 | S0    | approved   | 2026-11-29 |

## D-003

Context: the screens must render with the real SAPUI5 libraries, including SAP Fiori elements. Options: load from the SAP content delivery network (simple, needs internet during the demo), or serve SAPUI5 locally through the UI5 tooling (works offline, more set-up). Recommendation: content delivery network; revisit in S5 if the demo room has no reliable network.

## D-007

Context: the customer reviewed the solution documents and the prototype idea and stated that the scoring workspace is not what was asked for. The customer intent description (`docs/standards/procurement-ai-customer-intent.md`) is now the leading document. Consequence: `PROTOTYPE-ARCHITECTURE.md`, `DATA-SPEC.md`, the slice specifications S0 to S5, the required screens in `guardrails.json`, the routing targets in `ws-ui.config.json` and parts of `CLAUDE.md`, `.claude/rules/service.md` and the fidelity rules still describe version 1 and must be rewritten before slice S0 starts.

## D-008

Context: the customer wants the warning where the award or purchase decision is taken: FUTURA Smart or SAP depending on a threshold, in the SAP back end at the latest; exceptions mostly concern a contract or purchase order; the customer's own status display is on the purchase requisition. Options: purchase requisition, purchase order, contract, FUTURA Smart. Recommendation: purchase order, because it covers both the warning and the exception and does not repeat the customer's own work on the requisition. FUTURA Smart cannot be shown without knowing its screens.

## D-010

Context: the inquiry arrives in Outlook and the customer asked to explore Outlook and its existing Copilot. Options: a simulated mailbox inside this prototype, or a separate demonstration in a real Outlook and Copilot Studio environment. Recommendation: simulated mailbox for the leadership demo, so that both work packages are shown in one place and no tenant is needed; the real channel is a topic of the proof of concept. The simulated mailbox must not imitate the look of Outlook.
