# Prototype brief

Version 2 · 29 November 2026 · Status: confirmed by the project owner on 29 November 2026

This version replaces version 1. Version 1 described a review workspace in which AI drafts supplier scores. The customer did not ask for that. This version follows `docs/standards/procurement-ai-customer-intent.md`, which is the leading document for the prototype.

`PROTOTYPE-ARCHITECTURE.md`, `DATA-SPEC.md` and the slice specifications in `docs/slices/` were rewritten to match this version. The decisions D-007 to D-011 in `docs/control/DECISIONS.md` are approved.

## 1. Purpose

An interactive prototype that lets a viewer click through the two capabilities the customer wants first:

- **WP1 Supplier qualification readiness.** At the purchasing decision, the purchaser sees which qualifications the purchase needs, which are missing for this supplier, and can get an exception confirmed and recorded.
- **WP2 Supplier inquiry assistant.** A supplier's e-mail is recognised, classified and answered with a drafted reply that a buyer approves, or it is routed to the right resolver.

It demonstrates the way of working. It is not the proof of concept: it connects to no system and proves none of the open integration points.

Supplier performance management (WP3) is advisory work in the first wave and is not part of the prototype.

## 2. Audience and use

| Who | How they use it |
|---|---|
| Leadership | Watch or click through the demo script in about 15 minutes |
| Customer's procurement and SLM contacts | Confirm or correct the understanding of their intent before any build |
| Delivery team | Reference for flows, wording and screen structure |

## 3. What the prototype must show

Each item traces to a principle of the intent description (P1 to P7).

| No. | The viewer sees that | Principle |
|---|---|---|
| 1 | The check runs on the customer's own rule workbook: product group decides which qualifications apply. | P1 |
| 2 | A supplier that is "qualified" in general can still have gaps for the purchase at hand, and the gap is named with its source. | P1, P5 |
| 3 | The purchaser is warned, not stopped, and the warning appears in the purchasing document, not in a separate application. | P3, P4 |
| 4 | The assistant explains the gap and prepares an exception request; it sends nothing until the purchaser confirms. | P2 |
| 5 | The responsible function confirms the exception in a recorded step that replaces today's e-mail. | P2 |
| 6 | A supplier's e-mail is recognised by its content, including an attachment, whatever the sender's domain. | P1, P7 |
| 7 | The reply is drafted from approved knowledge, in the language of the inquiry (German or English), and a buyer approves it before it is sent. | P2 |
| 8 | What cannot be answered from approved knowledge is not answered; it is routed along the customer's escalation chain. | P2 |
| 9 | The result of a rule is shown as a rule result; only text written by AI carries the AI notice. | P1 |
| 10 | Every step leaves a record: what was checked, what was shown, who decided. | P2 |

## 4. Scope

| In scope | Out of scope |
|---|---|
| Purchase order with a qualification readiness section and warning (simulated SAP S/4HANA app) | FUTURA Smart; contracts; purchase requisitions |
| Assistant pane on the purchase order: explain, prepare exception request | Any other agent action; changing a supplier's qualification |
| Exception task for the responsible function (simulated inbox task) | Delegation, substitution, escalation of exception tasks |
| Qualification requirements view, read-only, showing the rules and their source | Maintaining or uploading the rule workbook |
| Mailbox view with recognised inquiries, classification, drafted reply, approval, escalation (simulated mailbox) | Outlook, Copilot, Teams, SAP Business Network as real channels |
| Reading of PDF, Word, Excel and PowerPoint attachments (prepared results) | Live document extraction |
| German and English | Other languages; phone layout |
| Mock users with roles; seeded, resettable data | Real sign-on; persistence across restarts |
| | Supplier performance management; AI scoring; a review workspace; four-eyes review |

## 5. What is simulated

Everything outside the prototype's own service is simulated, and every simulated screen or result says so where the viewer sees it. Each launchpad tile carries "Prototype with illustrative data".

| In the solution | In the prototype |
|---|---|
| Purchase order in SAP S/4HANA, extended with the readiness section | A purchase order screen built for the prototype, titled "(simulated)" |
| Qualification rule workbook maintained by the SLM process owner | Seed data with illustrative product groups and questionnaires, until the customer provides a test extract |
| Questionnaire and qualification state in SAP Ariba SLP, including modular questionnaires | Seed data |
| The customer's own qualification status display in S/4HANA | One field on the purchase order, shown for contrast |
| Task for the function that confirms an exception; channel not yet decided | An inbox task screen, titled "(simulated)" |
| Supplier e-mail in Outlook; draft reply in Outlook or Copilot | A mailbox screen built with SAP Fiori controls, titled "(simulated)". It does not imitate Outlook. |
| Approved knowledge in SharePoint, Q&A material, Dr. Clara | Seed articles with title and source name |
| Classification, explanation and drafting by a language model | Prepared classifications, explanations and drafts in the seed data, matched to the seeded e-mails and purchase orders |
| Sending e-mail; routing to key user, central administration, IT ticket | A recorded entry "sent (simulated)" or "routed (simulated)" |

## 6. Screens

| Tile | Screen | For | Purpose |
|---|---|---|---|
| Purchase Orders (simulated) | List and purchase order page with readiness section, warning and assistant pane | Purchaser | WP1, steps A1 to A8 and A11 |
| My Inbox (simulated) | Exception task | Function representative | WP1, steps A9 and A10 |
| Qualification Requirements | Rules by product group, read-only | SLM process owner | WP1, step A12 |
| Supplier Mailbox (simulated) | Message list and message with assistant panel | Buyer | WP2, steps B1 to B10 |

## 7. Technical frame

| Topic | Choice |
|---|---|
| Service | SAP Cloud Application Programming Model (CAP), Node.js, SQLite in memory, mock authentication |
| UI | SAP Fiori elements for OData V4 for lists and pages; SAPUI5 freestyle only for the assistant pane and panel, the action confirmation and the AI notice |
| SAPUI5 version | 1.136 |
| Shell and theme | Launchpad sandbox, theme `sap_horizon`, compact density on desktop |
| Rules | The readiness check is code that reads the rule data. It is deterministic and has tests. No prepared result stands in for it. |
| AI | No model call. Explanations, classifications and drafts are prepared texts. |
| Run | `npm start` on `http://localhost:4004` |
| Standards | `docs/standards/procurement-ai-ui-standards.md` and `tools/ws-ui-lint/prototype/UI-FIDELITY-RULES.md`, as far as they apply to the new screens |

The readiness check is real in the prototype on purpose: it is the part the customer wants decided by rules, and a viewer may change the product group of an order to see the result change.

## 8. Points the prototype takes a position on, to confirm with the customer

The project owner confirmed these seven positions for the prototype on 29 November 2026. The customer has not confirmed them. The prototype is the means to ask.

| No. | Position in the prototype | Why it needs confirmation |
|---|---|---|
| C1 | The decision point shown is the purchase order. | The customer named the SAP back end "at the latest", FUTURA Smart for awards above a threshold, and contract or purchase order for exceptions. |
| C2 | After a rejected exception the purchaser can still save the order; the rejection stays visible and is recorded. | The customer wants no hard block. What follows a rejection was not stated. |
| C3 | An exception is requested per missing qualification and per purchase order, from the function that owns the qualification. | Scope and validity of an exception were not stated. |
| C4 | The function confirms in an inbox task. | Today it is e-mail. The future channel is open. |
| C5 | The reply language follows the language of the inquiry; the buyer can switch. | German and English are the stated minimum; the rule for choosing was not stated. |
| C6 | An inquiry without an approved answer gets no drafted answer, only a holding reply and a routing proposal. | Follows from "authoritative answers"; the customer has not seen it. |
| C7 | Product groups, questionnaires and knowledge articles are illustrative. | The rule workbook and sample e-mails have not been provided. |

## 9. Done means

The demo script in `docs/brief/DEMO-SCRIPT.md` runs from the first step to the last, twice in a row after a data reset, in English and in German, with all verification gates passed and every slice accepted by the project owner.
