# Prototype architecture

Version 2 · 29 November 2026 · Status: draft for review by the project owner. Written from version 2 of the brief and the demo script, which the project owner confirmed on 29 November 2026

This version replaces version 1, which described the scoring workspace. It follows version 2 of `PROTOTYPE-BRIEF.md` and `DEMO-SCRIPT.md`. It is the target structure for the code Claude Code writes. A change to it is a decision and goes through `docs/control/DECISIONS.md`.

The prototype has two halves that do not depend on each other: qualification readiness at the purchase order (WP1) and the supplier inquiry mailbox (WP2). They share the launchpad, the mock users, the history and the few custom UI parts.

## 1. Repository layout for the application code

| Path | Content |
|---|---|
| `db/schema.cds` | Entities (section 2) |
| `db/data/*.csv` | Seed data (see `DATA-SPEC.md`) |
| `srv/readiness-service.cds`, `srv/readiness-service.js` | OData V4 service for WP1: purchase orders, readiness results, exception requests, qualification rules, assistant |
| `srv/inquiry-service.cds`, `srv/inquiry-service.js` | OData V4 service for WP2: messages, classification, sources, drafts, routing |
| `srv/readiness/check.js` | The readiness check: a pure function without database or network access (section 3) |
| `srv/assistant/` | Scripted assistant of the purchase order: intents and the look-up of prepared texts |
| `srv/sim/` | Stand-ins for everything outside the prototype: state in SAP Ariba SLP, exception channel, sending of e-mail, routing. Each returns a record that says "(simulated)" |
| `srv/annotations/*.cds` | UI annotations for the SAP Fiori elements screens, one file per app |
| `_i18n/` | Texts of annotations and service messages, English and German |
| `app/orders/` | SAP Fiori elements app "Purchase Orders (simulated)" |
| `app/inbox/` | SAP Fiori elements app "My Inbox (simulated)" |
| `app/rules/` | SAP Fiori elements app "Qualification Requirements" |
| `app/mailbox/` | SAP Fiori elements app "Supplier Mailbox (simulated)" |
| `app/launchpad.html` | Launchpad sandbox with the four tiles |
| `test/` | Tests of the readiness check, the service rules and the seed data |

Custom UI that more than one app uses (the AI notice, the side pane) exists once. Where it lives, in a reuse library or in one app, is part of decision D-006.

## 2. Entities

Code lists with a name carry the name in English and German (`localized`).

### 2.1 Shared

| Entity | Purpose | Key fields |
|---|---|---|
| Suppliers | Supplier master data for display | supplier number, name, city, country, existing qualification status (the customer's own status display, shown for contrast) |
| HistoryEntries | What happened to a purchase order or a message | object type, object key, time, person or "System", event, detail |

### 2.2 WP1: qualification readiness

| Entity | Purpose | Key fields |
|---|---|---|
| ProductGroups | Code list | code, name |
| Functions | The functions that own requirements and confirm exceptions: Procurement, Quality, Human Rights, HSE, OT, Cyber Security, Data Protection | code, name |
| Requirements | Catalogue of qualifications a purchase can need | code, name, type (registration, questionnaire, modular questionnaire), owning function |
| RuleVersions | One import of the rule workbook | version, import date, imported by, active |
| QualificationRules | "This product group requires this requirement" | rule version, product group, requirement, row of the workbook |
| SupplierQualifications | State of one requirement for one supplier in SAP Ariba SLP (simulated) | supplier, requirement, state, state since, valid to |
| SupplierProductGroups | Product groups a supplier is qualified for in SAP Ariba SLP (simulated) | supplier, product group, qualified since |
| PurchaseOrders | Purchase order header, draft-enabled | order number, supplier, purchasing group, order date, net value, currency, created by, saved at |
| PurchaseOrderItems | Items of an order | item number, short text, product group, quantity, unit, net price |
| ReadinessResults | Result of the check for one order and one requirement | order, requirement, product group, rule, state in SAP Ariba SLP, result, exception state, rule version, time of the data |
| ExceptionRequests | Exception register | request number, order, requirement, supplier, product group, function, requested by, requested at, justification, validity, status, decided by, decided at, condition, reason of rejection |
| AssistantMessages | Conversation in the assistant pane of an order | order, user, role (user or assistant), text, card type (none, insight, action, result, alert), source, time |
| PreparedActions | An action the assistant prepared and the user has not confirmed yet | action type (request exception), order, requirement, recipient function, acting person, justification, effect, state (prepared, confirmed, cancelled) |
| PreparedTexts | Texts that stand in for model output | kind (explanation, justification), order, requirement, language, text, the result of the check the text was written for |

Whether `ReadinessResults` is stored or computed on read is an implementation choice of slice S1. Record it as a decision with status `made`. In both cases every value comes from the function of section 3.

### 2.3 WP2: supplier inquiry

| Entity | Purpose | Key fields |
|---|---|---|
| InquiryMessages | An e-mail in the mailbox | message ID, received at, sender name, sender address, subject, body as plain text, language, recognised supplier (optional), is an inquiry, topic, responsibility, approved answer found, state |
| Attachments | Files of a message | message, file name, type (PDF, Word, Excel, PowerPoint), size, pages or sheets or slides, read, passage used |
| Topics | Code list of inquiry topics | code, name |
| ClassificationPhrases | The phrases of the message that led to topic and responsibility | message, phrase, leads to (topic or responsibility) |
| KnowledgeArticles | Approved knowledge | article ID, title, source name, location, topic, last changed |
| MessageSources | The articles used for a message | message, article |
| Drafts | Drafted reply or holding reply, one per message, kind and language | message, kind (reply, holding reply), language, prepared text, current text, edited by, edited at, state (draft, sent), approved by, sent at |
| RoutingProposals | Where a message without an approved answer should go | message, proposed level, recipient, summary in English and German |
| EscalationLevels | The customer's chain: buyer, key user of the operating company, central administration, IT ticket | sequence, name |

## 3. The readiness check

`srv/readiness/check.js` exports one function. Input: the product groups of the order's items, the rules of the active rule version, the supplier's qualification states, the exception requests of the order. Output: one result per required requirement and the summary of the order. It reads no clock, no database and no network; the same input gives the same output. Every screen and every service action takes its readiness values from this function.

Result per requirement, from the state in SAP Ariba SLP:

| State in SAP Ariba SLP | Result |
|---|---|
| Complete, Approved (and not past "valid to") | Met |
| Not requested | Gap: missing |
| Requested, With the supplier, In approval | Gap: in progress |
| Approved, past "valid to"; Expired | Gap: expired |

Exception state per requirement, from the exception register: none, requested, confirmed, rejected. The last request of the order for the requirement counts.

Summary of the order:

| Condition | Qualification readiness | Semantic state |
|---|---|---|
| No requirement is a gap | Complete | Positive |
| At least one gap has no confirmed exception | "1 gap", "2 gaps", … (the number of gaps without a confirmed exception) | Critical |
| Every gap has a confirmed exception | Exception confirmed | Information |

A warning is shown while the summary is "n gaps". The summary never uses the negative (error) state, because nothing is blocked.

A requirement that several items need appears once. A product group without rules in the active version gives no requirements and the summary "Complete"; the readiness section then states that no rule exists for the product group.

## 4. Rules enforced in the services

Each rule has a test that calls the service directly, without the UI.

### 4.1 WP1

| Rule | Behaviour |
|---|---|
| Never block | Saving an order succeeds whatever the readiness is. With open gaps, pending requests or rejected exceptions, the save returns a warning message that names their numbers |
| Recalculate | Changing the product group of an item changes the readiness results and the summary in the same draft, before save |
| Request only for a gap | An exception can be requested only for a requirement whose result is a gap, and only while no request for the same order and requirement is pending or confirmed |
| Addressed by rule | The request goes to the function that owns the requirement. The requester cannot choose another function |
| Validity | A request is valid for its purchase order and its requirement only (position C3 of the brief) |
| Confirmed actions only | The assistant prepares a request (`PreparedActions`). The request is created only by `confirmAction`, called by the user who asked. `cancelAction` discards it. The justification the user confirms is the one stored |
| Who decides | Only a user who represents the owning function can confirm or reject. The requester cannot decide the own request |
| Decision content | A rejection needs a reason. A confirmation may carry a condition. A decided request cannot be changed |
| After a rejection | The order can still be saved; the save is recorded with the open rejection (position C2 of the brief). A new request for the same requirement is possible |
| Rules are read-only | No service operation changes rule versions, rules, requirements or the supplier's qualification states |
| History | Each of these events adds a history entry to the order: check run with its result (when the result changes), warning issued, explanation given, exception requested, order saved, exception confirmed, exception rejected |

### 4.2 WP2

| Rule | Behaviour |
|---|---|
| Approval before sending | A reply is sent only by `approveAndSend`, called by a user with the buyer role. The text sent is the current text of the draft in the chosen language. Approver and time are stored |
| No approved source, no drafted answer | A message without an approved answer has no draft of kind "reply"; `approveAndSend` for kind "reply" is refused. It has a holding reply and a routing proposal |
| Edits per language | Each language of a draft keeps its own current text. Switching the language does not discard an edit |
| Sent is final | A sent draft cannot be edited or sent again |
| Routing is confirmed | `route` is executed only after the user confirmed recipient and summary. It records "routed (simulated)" |
| Not an inquiry | A message that is not an inquiry has no draft, no routing proposal and no action; its attachments are listed and not read |
| States | Draft ready → Answered. Needs routing → Routed. Not an inquiry stays. A message is "Routed" when it was routed, whether or not the holding reply was sent |
| Supplier text is data | The body of a message and the text of an attachment are stored and returned as plain text and are never interpreted |
| History | Received, classified, attachment read, sources used, draft created, draft edited, approved and sent, routed, each with time and, where a person acted, the person |

## 5. Scripted assistant of the purchase order

| Element | Design |
|---|---|
| Entry point | Action `ask(order, text)` returns the assistant's messages |
| Intent matching | Keywords per intent, in English and German; no model call |
| Intents | Explain the gaps of this order; prepare an exception request for a named requirement; state of the exception requests of this order; anything else |
| Explanation | The prepared text for the order and language, returned as an insight card with AI notice, source (the rule) and time. If the current result of the check differs from the result the text was written for, or no text exists, the assistant returns the result of the check as a plain summary without AI notice, and says that no explanation is prepared |
| Exception request | An action card built from a `PreparedAction`: recipient function, object (order, supplier, requirement), acting person, the prepared justification, validity, effect, the note that nothing has been sent. Edit changes the justification on the card; Confirm calls `confirmAction` with the text on the card |
| Refusals | For a requirement that is met, or with a request already pending or confirmed, the assistant says so and prepares nothing |
| Delay | The service waits 0.6 to 1.5 seconds before it answers, so that the working state is visible |
| Unknown input | A fixed answer that lists what the assistant can do in the prototype |

The assistant panel of the mailbox is not a conversation. It shows the stored classification, sources and drafts of the message and calls the actions of section 4.2.

## 6. Apps and screens

| App | Intent | Screens (routing targets) | Custom parts |
|---|---|---|---|
| `app/orders`, namespace `ws.orders` | `PurchaseOrder-manage` | `PurchaseOrderList` (list report); `PurchaseOrderPage` (object page: general data, items, Qualification Readiness, History); `RequirementResultPage` (object page in the next column: rule, state, link "Open in SAP Ariba (simulated)") | Warning above the content; assistant pane; action confirmation; AI notice |
| `app/inbox`, namespace `ws.inbox` | `QualificationException-decide` | `ExceptionTaskList` (list report, the tasks of the signed-in user's function); `ExceptionTaskPage` (object page with the actions Confirm Exception and Reject) | none |
| `app/rules`, namespace `ws.rules` | `QualificationRule-display` | `QualificationRuleList` (list report, read-only, with rule version and import date); `QualificationRulePage` (object page, read-only) | none |
| `app/mailbox`, namespace `ws.mailbox` | `SupplierInquiry-answer` | `InquiryMessageList` (list report); `InquiryMessagePage` (object page: message, attachments, history) | Assistant panel; routing confirmation; AI notice |

All nine targets are SAP Fiori elements templates and are registered per app in `ws-ui.config.json`. `app/orders` uses the flexible column layout, so that the requirement detail opens beside the order. The other apps navigate from list to page.

The exception task shows its fields in the order that UI-CNV-06 fixes: purchase order, supplier, product group, requirement, rule, state, justification, validity, decision.

Every tile has the subtitle "Prototype with illustrative data".

## 7. Mock users and roles

CAP mock authentication with the users of `DEMO-SCRIPT.md`.

| User | Roles | Attribute |
|---|---|---|
| `anna` | `Purchaser`, `Buyer` | none |
| `jonas` | `FunctionRepresentative` | function = HSE |
| `miriam` | `SlmProcessOwner` | none |

Every signed-in user may read every screen, because the launchpad sandbox shows all tiles to everyone. The actions are restricted: requesting an exception and saving an order need `Purchaser`; deciding a request needs `FunctionRepresentative` of the owning function; approving, sending and routing need `Buyer`. The inbox lists the tasks of the user's function; for a user without a function it is empty and says why. An unknown user is refused.

## 8. Open technical points

| Point | Where it is settled |
|---|---|
| How the assistant pane sits beside a SAP Fiori elements object page, and where shared custom UI lives. The mailbox panel uses the same mechanism (decision D-006) | A spike at the start of slice S2, recorded as a decision before the pane is built. Fallback: a custom page of SAP Fiori elements with the order on the left and the pane on the right |
| How the warning is placed above the content of the object page | Slice S1. Prefer what annotations or a custom header facet give; record the choice as a decision with status `made` |
| The exact configuration of the flexible column layout for list, order and requirement detail | Slice S1, with the SAP Fiori MCP server |
