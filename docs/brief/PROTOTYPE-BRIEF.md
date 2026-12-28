# Prototype brief

Version 3 · 2 December 2026 · Status: draft for review by the project owner. Three of its positions were set by the project owner on 2 December 2026 (section 8, C1 to C3)

This version replaces version 2. Version 2 showed a warning at the purchase order. The customer corrected that reading: its problem starts where a supplier is registered and qualified. This version follows `docs/standards/procurement-ai-customer-intent.md` (v0.3.3), which is the leading document for the prototype, and the solution architecture (v0.5.3), the user journeys (v0.4.2) and the UI design standards (v0.3.1) in the same folder.

`DEMO-SCRIPT.md`, `PROTOTYPE-ARCHITECTURE.md`, `DATA-SPEC.md` and the slice specifications S6 to S12 in `docs/slices/` were rewritten to match. `PO-TO-PR-CONVERSION.md` fixes how the purchase order of the existing screens becomes the purchase requisition. `docs/control/REBASELINE-V3.md` says what of the accepted slices S0 and S1 is kept.

## 1. Purpose

An interactive prototype that lets a viewer click through the two assistants the customer wants first:

- **Supplier Onboarding and Qualification Assistant (WP1).** When a supplier is qualified, the purchaser sees every requirement that the customer's rules demand for its product groups, what is missing, and either adds it or gets an exception confirmed and recorded by the function that owns the requirement. At the purchase requisition a warning catches what was missed.
- **Supplier Inquiry Pre-Filter and Auto-Response Assistant (WP2).** A supplier's e-mail is recognised, classified and answered with a drafted reply that a buyer approves, or it is routed to the right resolver.

It demonstrates the way of working. It is not the proof of concept: it connects to no system and proves none of the open integration points.

The AI-driven Supplier Performance Assessment (WP3) is advisory work and is not part of the prototype.

## 2. Audience and use

| Who | How they use it |
|---|---|
| Leadership | Watch or click through the short run of the demo script in about 15 minutes |
| The customer's SLM process owner and procurement contacts | Confirm or correct the understanding of their intent before any build, with the positions of section 8 in front of them |
| Delivery team | Reference for flows, wording and screen structure |

## 3. What the prototype must show

Each item traces to a principle of the intent description (P1 to P9).

| No. | The viewer sees that | Principle |
|---|---|---|
| 1 | The requirements come from the customer's own workbook: product group, operating company and country decide which questionnaires apply, and each requirement names its tab and row | P2 |
| 2 | Completeness is checked against SAP Ariba SLP, including modular questionnaires, per product group. A supplier can be ready for one product group and show a gap for another | P1, P2 |
| 3 | For a missing requirement the purchaser has two ways of equal weight: send the questionnaire in SAP Ariba SLP, or request an exception | P3 |
| 4 | An exception is decided by the owning function, never by the requester and never by AI, and is recorded with function, person, date, reason and review date | P3 |
| 5 | The purchaser works in SAP S/4HANA and SAP Ariba SLP, the function in Teams or Outlook. Nothing is embedded in or written to SAP Ariba SLP | P1, P5 |
| 6 | At the requisition a gap is a warning, not a stop. The purchaser continues with a justification that is recorded and that is not an exception | P4 |
| 7 | The solution adds to what exists: the status display of the customer's IT stays, and no reminder duplicates SAP Ariba SLP | P6 |
| 8 | AI proposes rule conditions from the comments of the workbook, and nothing becomes a rule before the tab owner has decided it. The rule engine itself uses no AI | P2, P3 |
| 9 | A result is shown as a result of rules, with rule version and time of the data. Only text written by AI carries the AI notice | P2 |
| 10 | A supplier's e-mail is recognised by its content, including an attachment, and classified by topic and by who is responsible | P1 |
| 11 | The reply is drafted from approved knowledge, in German or English, and a buyer approves it before it is sent. Without an approved answer there is no drafted answer, only a routing proposal | P3 |
| 12 | Every step leaves a record: what was determined, with which rule version, who requested, who decided, who justified | P3 |

## 4. Scope

| In scope | Out of scope |
|---|---|
| Readiness view: supplier list, readiness per product group, requirement detail with rule and explanation, look-up without a supplier | Registration of a supplier; sending a questionnaire from the readiness view |
| A simulated supplier page of SAP Ariba SLP on which the presenter sends and approves a questionnaire | Anything else of SAP Ariba SLP; a panel inside SAP Ariba SLP |
| Exception request with a drafted justification; simulated card; decision screen with confirm, reject and return | Reminders, substitution rules, escalation; a decision on the card itself; write-back to SAP |
| Purchase requisition (simulated) with warning, justification and link to the readiness view | Purchase order; contract; FUTURA Smart; requisitions created without a dialog |
| Rule review: proposed conditions beside the comments of the workbook, decision per proposal, sign-off per tab, activation of a version; list of open items | Upload and parsing of a real workbook; a comparison of two versions; a list of affected suppliers before activation |
| Mailbox (simulated) with recognised inquiries, classification, drafted reply, approval, routing | Outlook, Copilot and Teams as real channels; SAP data in a reply |
| Reading of PDF, Word, Excel and PowerPoint attachments (prepared results) | Live document extraction |
| German and English | Other languages; phone layout |
| Mock users with roles; seeded, resettable data | Real sign-on; the identity set-up across Microsoft Entra ID and SAP; persistence across restarts |
| From slice S14: "Procurement Assistant (simulated)", the one assistant of the solution architecture (section 6.4) as a separate app: questions about the data with the records and statuses returned by the services (S14); later an agent that only prepares actions, each confirmed by a person (S15). DEV-002, D-067 | An assistant pane or chat inside the other apps; Microsoft 365 Copilot, Dr. Clara or SAP Joule as real channels |
| From slice S16: an MCP adapter (`/mcp`) in front of the core service, which an agent outside the prototype (a Copilot Studio agent) may call with the read tools of S14 and the prepare tools of S15; from slice S17 also five read tools (prepared actions waiting for confirmation, one record, the purchase requisition warning, the open items of the rule review, the user of the key); from slice S18 also the trace of a requirement to its rule and the person of the directory, the exception requests of the user, the counts per product group and the ID of a preparation, but no tool that confirms or submits; each prepared action is confirmed by a person in SAP Fiori. DEV-003, D-070, D-073, D-074 | The Copilot Studio agent itself; OAuth and token exchange; a deployment to SAP BTP; confirming, deciding, sending or routing through MCP |
| | The one assistant of the customer as a real channel; supplier performance |

## 5. What is simulated

Everything outside the prototype's own service is simulated, and every simulated screen or result says so where the viewer sees it. Each launchpad tile carries "Prototype with illustrative data".

| In the solution | In the prototype |
|---|---|
| Qualification workbook of the SLM process owner, normalised into rules | Seed data: illustrative product groups, questionnaires, rules with tab and row, and comments |
| Proposals of a language model for the conditions of a rule | Prepared proposals in the seed data, matched to the seeded comments |
| The rule engine and the readiness check | Real code. No prepared result stands in for it |
| Registration, qualification and questionnaires in SAP Ariba SLP | Seed data, shown on a supplier page titled "(simulated)". Two presenter actions change a questionnaire's state |
| Readiness view in the launchpad of SAP S/4HANA | An app in the launchpad sandbox |
| Purchase requisition in SAP S/4HANA with the enhancement | A requisition screen built for the prototype, titled "(simulated)" |
| The status display of the customer's IT in the requisition | One field on the requisition, shown with its origin |
| Card in Teams or Outlook | A list of notifications titled "(simulated)", one row per card, with one link |
| Decision screen of the core service | An app in the launchpad sandbox |
| Approver directory | Seed data |
| Supplier e-mail in Outlook; draft reply in Outlook | A mailbox screen built with SAP Fiori controls, titled "(simulated)". It does not imitate Outlook |
| Approved knowledge in SharePoint | Seed articles with title and source name |
| Explanation, drafted justification, classification and drafted reply by a language model | Prepared texts in the seed data |
| Sending e-mail; routing to key user, central administration, ticket | A recorded entry "sent (simulated)" or "routed (simulated)" |

## 6. Screens

| Tile | Screens | For | Journey |
|---|---|---|---|
| Supplier Qualification Readiness | Supplier list; readiness of a supplier per product group; requirement detail; exception request | Purchaser | A, C |
| SAP Ariba SLP (simulated) | Supplier list; supplier page with questionnaires | Presenter, in the role of the purchaser | A |
| Notifications (simulated) | Cards of the signed-in person; decision screen | Function representative | D |
| Purchase Requisitions (simulated) | Requisition list; requisition with warning and justification | Purchaser | B |
| Qualification Rules | Rule versions; a version with its tabs; proposal detail | Tab owner, SLM process owner | E |
| Open Items | Requests that wait, cards that were not delivered, product groups without a rule, missing directory entries | SLM process owner | E, supporting |
| Supplier Mailbox (simulated) | Message list; message with agent's note and draft | Buyer | F, G |

The journeys are those of `docs/standards/procurement-ai-user-journeys.md`.

## 7. Technical frame

| Topic | Choice |
|---|---|
| Service | SAP Cloud Application Programming Model (CAP), Node.js, SQLite in memory, mock authentication. As set up in slice S0 |
| UI | SAP Fiori elements for OData V4 for lists and pages. Custom UI only for the AI notice, the action confirmation of the exception request and, where annotations cannot place them, the warning in the requisition and the line that says where a result comes from. From slice S14 also the conversation screen of the Procurement Assistant (DEV-002) |
| SAPUI5 version | As decided in slice S0 and recorded in `docs/control/DECISIONS.md` |
| Shell and theme | Launchpad sandbox, theme `sap_horizon`, compact density on desktop |
| Rules | The readiness check is code that reads the rule data. It is deterministic and has tests. The same function serves the readiness view and the requisition |
| AI | Prepared texts by default (`SAP_AI_MODE=prepared`). From slice S13, in `live` mode, the drafted reply and the agent's note of the mailbox, the explanation of a requirement and the drafted justification of an exception request come from a model through a simulated SAP Business AI API that forwards to the OpenAI API (DEV-001, D-065); the prepared text is the fallback. Classifications and proposed rule conditions stay prepared texts |
| Agent channel | From slice S16, an MCP endpoint `/mcp` (streamable HTTP, MCP TypeScript SDK, D-070) in the CAP server; one API key per demo user. Inbound only; reachable from outside only through a tunnel opened for the demo (DEV-003). SAP S/4HANA and SAP Ariba SLP stay simulated behind the core service |
| Status | The fixed words of the UI design standards, section 6, with their semantic states. A gap is never shown as an error |
| Run | `npm start` on `http://localhost:4004` |
| Standards | `docs/standards/procurement-ai-ui-standards.md` and `tools/ws-ui-lint/prototype/UI-FIDELITY-RULES.md` |

The readiness check is real in the prototype on purpose: it is the part the customer wants decided by rules. A viewer may add a product group to a supplier, change the value of a requisition item or activate a rule version and see the result change.

## 8. Positions the prototype takes, to confirm with the customer

C1 to C3 were set by the project owner on 2 December 2026. The others follow from the solution documents; the user journeys list them as questions J1 to J10. The customer has confirmed none of them. The prototype is the means to ask.

| No. | Position in the prototype | Why it needs confirmation |
|---|---|---|
| C1 | The purchaser sees readiness in SAP S/4HANA and qualifies in SAP Ariba SLP | Two systems for one task (open point O2) |
| C2 | An exception belongs to supplier, product group, operating company and requirement, and holds until its review date | The customer also spoke of exceptions at contract and order level (open point O3) |
| C3 | The second control sits at the purchase requisition. A requisition with a gap can be saved; saving asks for a justification | Whether every purchase passes a requisition, and whether a required text is acceptable under "no hard block" (open points O4 and O6) |
| C4 | The function is informed by a card and decides on a decision screen under its own sign-on | The channel is open (open point O7) |
| C5 | A requirement whose condition needs purchase data is listed apart in the readiness view and is evaluated at the requisition | Question J1 |
| C6 | A result names the functions whose rules are signed off and makes no statement on the others | Question J2 |
| C7 | With a pending exception as the only gap, the purchaser continues by referring to the request, without a second text | Question J3 |
| C8 | After its review date an exception no longer covers the requirement | Question J4 |
| C9 | "Exception confirmed" is shown as positive, like "Ready", and differs by its word | UI design standards, section 6.4 |
| C10 | The reply language follows the language of the inquiry; the buyer can switch | German and English are the stated minimum; the rule for choosing was not stated |
| C11 | An inquiry without an approved answer gets no drafted answer, only a holding reply and a routing proposal | Follows from the customer's wish for reliable answers; the customer has not seen it |
| C12 | Operating companies, product groups, questionnaires, rules, comments, suppliers and e-mails are illustrative | The workbook and sample e-mails have not been provided |

## 9. Done means

The demo script in `docs/brief/DEMO-SCRIPT.md` runs from the first step to the last, twice in a row after a data reset, in English and in German, with all verification gates passed and every slice from S6 to S12 accepted by the project owner.

The slices are ordered so that the demo is usable early: after S9 the journeys A to D of WP1 can be shown; S10 adds the rule base, S11 the mailbox, S12 the hardening.
