# Prototype architecture

Version 3.1 · 2 December 2026 · Status: draft for review by the project owner

Version 3.1 makes the requisition item the object of the requisition app (sections 2.4, 4.3 and 6) and refers to `PO-TO-PR-CONVERSION.md` for what replaces the purchase order (section 9).

This version replaces version 2, which was built around the purchase order. It follows version 3 of `PROTOTYPE-BRIEF.md` and `DEMO-SCRIPT.md`. It is the target structure for the code Claude Code writes. A change to it is a decision and goes through `docs/control/DECISIONS.md`.

The prototype has two halves that do not depend on each other: qualification (WP1, journeys A to E) and the supplier inquiry mailbox (WP2, journeys F and G). They share the launchpad, the mock users, the history and the few custom UI parts.

The repository already holds the code of slices S0 and S1 and the work of slice S2. Section 9 says what becomes of it. Paths and names below are the target; where the existing code uses another name for the same thing, slice S6 decides whether to rename, and records it.

## 1. Repository layout for the application code

| Path | Content |
|---|---|
| `db/schema.cds` | Entities (section 2) |
| `db/data/*.csv` | Seed data (see `DATA-SPEC.md`) |
| `srv/readiness-service.cds`, `.js` | OData V4 service for WP1: suppliers and their readiness, exception register, requisitions, simulated SAP Ariba SLP, notifications |
| `srv/rules-service.cds`, `.js` | OData V4 service for the rule base: versions, tabs, proposals, sign-off, activation, open items |
| `srv/inquiry-service.cds`, `.js` | OData V4 service for WP2: messages, classification, sources, drafts, routing |
| `srv/readiness/check.js` | The readiness check: a pure function without database, clock or network access (section 3) |
| `srv/sim/` | Stand-ins for everything outside the prototype: state in SAP Ariba SLP, delivery of a card, sending of e-mail, routing. Each returns a record that says "(simulated)" |
| `srv/annotations/*.cds` | UI annotations for the SAP Fiori elements screens, one file per app |
| `_i18n/` | Texts of annotations and service messages, English and German |
| `app/readiness/` | SAP Fiori elements app "Supplier Qualification Readiness" |
| `app/slp/` | SAP Fiori elements app "SAP Ariba SLP (simulated)" |
| `app/decisions/` | SAP Fiori elements app "Notifications (simulated)" with the decision screen |
| `app/requisitions/` | SAP Fiori elements app "Purchase Requisitions (simulated)" |
| `app/rules/` | SAP Fiori elements app "Qualification Rules"; the open item list (section 6) |
| `app/mailbox/` | SAP Fiori elements app "Supplier Mailbox (simulated)" |
| `app/launchpad.html` | Launchpad sandbox with the tiles |
| `test/` | Tests of the readiness check, the service rules and the seed data |

Custom UI that more than one app uses (the AI notice, the action confirmation) exists once. Where it lives is already decided in the repository; keep that decision.

## 2. Entities

Code lists with a name carry the name in English and German (`localized`).

### 2.1 Shared

| Entity | Purpose | Key fields |
|---|---|---|
| OperatingCompanies | Code list | code, name, country |
| Suppliers | Supplier master data for display | supplier number, name, city, country, existing qualification status (the status display of the customer's IT, shown with its origin) |
| ProductGroups | Code list; a product group is also the material group of a requisition item | code, name, parent |
| Functions | Procurement, Quality, Human Rights, HSE, OT, Cyber, Data Protection | code, name |
| HistoryEntries | What happened to a supplier's readiness, a request, a requisition, a rule version or a message | object type, object key, time, person or "System", event, detail |

### 2.2 Rule base

| Entity | Purpose | Key fields |
|---|---|---|
| Requirements | Catalogue of questionnaires | code, name, kind (central, modular), owning function |
| RuleVersions | One import of the workbook | version, imported at, state (in review, active, superseded), activated by, activated at |
| WorkbookTabs | The tabs of the workbook, one per function | code, name, function, tab owner |
| TabReviews | State of a tab in a rule version | version, tab, state (not in scope, in review, signed off), signed off by, signed off at |
| QualificationRules | "This product group needs this requirement" | version, tab, row, product group, operating company or all, country or all, requirement, flag (Yes, No, No*, N/A), condition type, condition value |
| RuleProposals | What stands in for a model's proposal for a row with a comment | version, tab, row, comment as written, proposed condition type and value, state (open, accepted, corrected, rejected), decided by, decided at, final condition type and value |

Condition types: `none`; `countryIs` (country of the operating company); `serviceOnSite` (the item is a service performed on a site of the customer); `valueAtLeast` (value of the purchase, per order). The first two can be evaluated when a supplier is qualified. The last two need the data of a purchase.

A rule takes part in the check when its version is active, its tab is signed off in that version, its flag is Yes or No*, and, for a row with a proposal, the proposal is accepted or corrected. A rule with the flag No* applies only when its condition holds.

### 2.3 Qualification

| Entity | Purpose | Key fields |
|---|---|---|
| SupplierScopes | What a purchaser looks at in the readiness view: a supplier for an operating company, or a look-up without a supplier | ID, supplier (empty for a look-up), operating company |
| ScopeProductGroups | The product groups of a scope | scope, product group |
| SupplierQuestionnaires | State of one questionnaire for one supplier in SAP Ariba SLP (simulated) | supplier, requirement, state (not sent, sent to supplier, in approval, approved, registered), state since, valid to |
| ExceptionRequests | The exception register | request number, supplier, product group, operating company, requirement, function, requested by, requested at, justification, state (requested, returned, confirmed, rejected, due for review, superseded, withdrawn, closed), question, answer, decided by, decided at, reason, review date, rule version |
| ApproverDirectory | Who decides for a function and an operating company | function, operating company, representative, deputy |
| DecisionCards | The card sent for a request (simulated) | request, recipient, sent at, delivered, state (open, decided) |
| PreparedTexts | Stand-ins for model output | kind (explanation, justification), supplier, product group, requirement, the state the text was written for, text in English and German |

The result of the check (status per product group, state per requirement) is not seeded. Whether it is stored or computed on read is already decided in the repository for the earlier form of the check; slice S6 keeps or changes that decision and records it. In both cases every value comes from the function of section 3.

### 2.4 Requisition

| Entity | Purpose | Key fields |
|---|---|---|
| PurchaseRequisitionItems | One item of a requisition, draft-enabled. The prototype has no entity for the requisition as a whole | requisition number, item number, short text, operating company, supplier (optional), material group, item kind (material, service), performed on site, quantity, unit, value, currency, purchasing group, created by, created on, saved at |
| RequisitionJustifications | What was recorded when a requisition item continued with a gap | requisition, item, user, time, text or the request it refers to, status and rule version of the check it answers, still applies |

The supplier, the material group and the value belong to the item, as in SAP S/4HANA. Two items of one requisition are two rows that share the requisition number. Each has its own status.

### 2.5 Supplier inquiry

Unchanged against version 2.

| Entity | Purpose | Key fields |
|---|---|---|
| InquiryMessages | An e-mail in the mailbox | message ID, received at, sender name, sender address, subject, body as plain text, language, recognised supplier (optional), is an inquiry, topic, responsibility, approved answer found, state |
| Attachments | Files of a message | message, file name, type (PDF, Word, Excel, PowerPoint), size, pages or sheets or slides, read, passage used |
| Topics | Code list of inquiry topics | code, name |
| ClassificationPhrases | The phrases of the message that led to topic and responsibility | message, phrase, leads to (topic or responsibility) |
| KnowledgeArticles | Approved knowledge | article ID, title, source name, location, topic, last changed |
| MessageSources | The articles used for a message | message, article |
| Drafts | Drafted reply or holding reply, one per message, kind and language | message, kind (reply, holding reply), language, prepared text, current text, edited by, edited at, state (draft, sent), approved by, sent at |
| RoutingProposals | Where a message without a drafted answer should go | message, proposed level, recipient, summary in English and German |
| EscalationLevels | The customer's chain: buyer, key user of the operating company, central administration, ticket | sequence, name |

## 3. The readiness check

`srv/readiness/check.js` exports one function. The readiness view and the requisition both call it; no screen and no service action computes a state or a status in another way.

Input: the product groups; the operating company and its country; the rules that take part in the check (section 2.2); the supplier's questionnaire states, or none for a look-up; the exception requests of the supplier for the operating company; today's date, passed in; and, for a requisition, the item's data (kind, performed on site, value). It reads no clock, no database and no network. The same input gives the same output.

Output, per product group: the status, the requirements with their state, the requirements that apply only under a condition that cannot be evaluated, the functions covered and not covered, and for each requirement its source (tab, row), its next actions and, where the state comes from the register, the request.

### 3.1 Which requirements apply

| Case | Result |
|---|---|
| Rule with flag Yes for the product group, the operating company and the country | The requirement applies |
| Rule with flag No* and a condition of type `countryIs` | Applies if the country matches |
| Rule with flag No* and a condition that needs purchase data, and no item is given | Listed apart, with the condition in words. It does not count for the status |
| The same rule, with an item | Applies if the condition holds for the item. The result says why it applies |
| Flag No or N/A | Does not apply |
| A tab that is not signed off in the active version | Its rules are left out. Its function is named as not covered |
| No rule that takes part mentions the product group | No requirement. Status "Not checked", with the reason |
| A requirement that several rules demand | Appears once |

### 3.2 State of a requirement

From the state in SAP Ariba SLP:

| State in SAP Ariba SLP | State |
|---|---|
| Registered; approved and not past "valid to" | Complete |
| Sent to supplier; in approval | In progress |
| Not sent | Missing |
| Approved and past "valid to" | Expired |
| No supplier (look-up) | No state |

Then, for a requirement that is not complete, from the register:

| Register | State |
|---|---|
| A request in state confirmed whose review date is today or later | Exception confirmed |
| A request in state requested or returned | Exception pending |
| Anything else, including rejected, due for review, superseded, withdrawn, closed | The state from SAP Ariba SLP |

A confirmed request becomes "due for review" on the day after its review date. The check does not change the register; it reads the date.

### 3.3 Status of a product group

| Condition | Status | Semantic state |
|---|---|---|
| Every requirement is complete | Ready | Positive |
| Every requirement is complete or has a confirmed exception, at least one by exception | Exception confirmed | Positive |
| Every requirement that is not covered has a pending request | Exception pending | Critical |
| At least one requirement is not covered and has no request | Gap | Critical |
| No rule covers the product group | Not checked | Neutral |

Requirement states use: positive for Complete and Exception confirmed; critical for In progress, Missing, Expired and Exception pending. Nothing in the check maps to the negative state.

The requirement state "Not determined" of the solution documents does not occur as a row in the prototype: a product group that no rule covers has the status "Not checked" and no requirements, and the matching of suppliers between systems is not simulated.

### 3.4 Next actions

Fixed by the state; never chosen by a text.

| State | Next actions |
|---|---|
| Missing | Send the questionnaire in SAP Ariba SLP; request an exception |
| In progress | Wait; request an exception |
| Expired | Open the supplier in SAP Ariba SLP; request an exception |
| Exception pending, request returned | Answer the question |
| Complete, Exception confirmed, Exception pending | None |

## 4. Rules enforced in the services

Each rule has a test that calls the service directly, without the UI.

### 4.1 Readiness and scope

| Rule | Behaviour |
|---|---|
| One source | Every state and status that a screen shows comes from the check function. Changing a rule, a questionnaire state or a request in a test changes the result |
| Add a product group | A purchaser can add a product group to a scope; the result includes it at once. Nothing is written to SAP Ariba SLP |
| Look-up | A scope without a supplier returns the requirements without states |
| Read only | No operation of the readiness service changes a rule, a requirement or a questionnaire state. Only the simulated SAP Ariba SLP page changes a questionnaire state, and it says "(simulated)" |
| Explanation | The prepared explanation is returned only if it was written for the current state of the requirement. Otherwise none is returned, and the screen shows the rule and the state without AI text |
| History | Check with a changed result, product group added, each with person or "System" and time |

### 4.2 Exception register

| Rule | Behaviour |
|---|---|
| Request only for what is not covered | A request can be created for a requirement in state Missing, In progress or Expired |
| One open request | For supplier, product group, operating company and requirement, at most one request in state requested or returned exists. A second one is refused and names the first |
| Addressed by the directory | The request goes to the representative and the deputy of the owning function for the operating company. The requester cannot choose. Without a directory entry the request is refused with that reason. The missing entry is listed in the open items |
| Confirmed actions only | The request is created only by `confirmAction`, called by the user who prepared it. `cancelAction` discards the preparation. The justification the user confirms is the one stored, and it is not empty |
| Card | Creating a request creates a card for each addressee. A card carries no decision |
| Who decides | Only a user named in the directory for the function and the operating company of the request, and not its requester |
| Decision content | Confirm needs a reason and a review date in the future. Reject needs a reason. Return needs a question. A decided request cannot be changed |
| Returned | The requester answers and sends the request again, or withdraws it |
| After a rejection | The requirement has its state from SAP Ariba SLP again. A new request is possible |
| Questionnaire completed first | When the requirement becomes complete while a request is open, the request is closed as no longer needed |
| New rule version | When a version is activated in which the requirement no longer applies to the product group, operating company and country, confirmed and open requests for it become superseded |
| No agent | No service operation decides a request for a caller that is not a person of the directory |
| History | Requested, returned, answered, confirmed, rejected, withdrawn, closed, superseded, each with person or "System" and time |

### 4.3 Requisition

| Rule | Behaviour |
|---|---|
| When the check runs | For an item with a supplier, when supplier, material group, kind, "performed on site" or value changes, and when the requisition is opened. An item without a supplier is not checked and shows no status |
| Never an error | No result of the check produces a message of type error |
| Save with a gap | Saving an item whose status is "Gap" needs a justification. Without one the save returns a warning that asks for it; the draft stays. With one, the requisition is saved and the justification is recorded with user, time, status and rule version |
| Save with a pending exception | Saving an item whose status is "Exception pending" needs the user's confirmation that the purchase continues with reference to the request. No text is needed. The reference is recorded like a justification |
| Ready, Exception confirmed, Not checked | Saved without a justification. "Not checked" is recorded in the history with its reason |
| A justification is not an exception | It creates no request and changes no state. The next requisition for the same supplier and material group warns again |
| Changed item | When supplier or material group changes after a justification, the justification is marked as no longer applying and the new result decides |
| The check does not answer | When the check throws or exceeds its time limit, the item is saved, marked "Not checked", and the event is recorded. A test forces this case |
| Existing status display | The field is read from the supplier and is never derived from the check |
| History | Check with its status and rule version, warning shown, justification recorded, saved |

### 4.4 Rule base

| Rule | Behaviour |
|---|---|
| Who decides a proposal | Only the owner of the tab. Accept takes the proposed condition; Correct takes the owner's condition; Reject discards the proposal, and the row then applies by its flag alone |
| No* needs a condition | A proposal for a row with the flag No* cannot be rejected |
| Nothing active before a decision | A rule whose proposal is open does not take part in the check, in any version |
| Sign-off | Only the owner of the tab, and only when no proposal of the tab is open |
| Activation | Only the SLM process owner, and only when every tab that is in scope of the version is signed off. The version becomes active as a whole; the version that was active becomes superseded |
| Effect of activation | From then on every result uses the new version and names it. Requests are superseded as section 4.2 says |
| Decided is final | A decided proposal and a signed-off tab cannot be changed in the prototype |
| Record | Each proposal keeps what was proposed, what was decided, by whom and when |
| Open items | A read-only list of: requests in state requested or returned, with function and age; cards not delivered; product groups in use that no rule covers; functions that have no representative for an operating company in the directory |

### 4.5 Supplier inquiry

| Rule | Behaviour |
|---|---|
| Approval before sending | A reply is sent only by `approveAndSend`, called by a user with the buyer role. The text sent is the current text of the draft in the chosen language. Approver and time are stored |
| No approved source, no drafted answer | A message without an approved answer has no draft of kind "reply"; `approveAndSend` for kind "reply" is refused. It has a holding reply and a routing proposal |
| No SAP data | A message whose answer needs data of the supplier in SAP is treated like a message without an approved answer, and the note says why |
| Edits per language | Each language of a draft keeps its own current text. Switching the language does not discard an edit |
| Sent is final | A sent draft cannot be edited or sent again |
| Routing is confirmed | `route` is executed only after the user confirmed recipient and summary. It records "routed (simulated)" |
| Not an inquiry | A message that is not an inquiry has no draft, no routing proposal and no action; its attachments are listed and not read |
| States | Draft ready → Answered. Needs routing → Routed. Not an inquiry stays. A message is "Routed" when it was routed, whether or not the holding reply was sent |
| Supplier text is data | The body of a message and the text of an attachment are stored and returned as plain text and are never interpreted |
| History | Received, classified, attachment read, sources used, draft created, draft edited, approved and sent, routed, each with time and, where a person acted, the person |

## 5. Prepared texts in place of a model

| Element | Design |
|---|---|
| Explanation | Stored per supplier, product group and requirement, with the state it was written for, in English and German. Shown in the requirement detail with the AI notice and the rule as its source |
| Drafted justification | Stored per supplier, product group and requirement. Returned by the action that prepares an exception request, after a wait of 0.6 to 1.5 seconds, so that the working state is visible. If none is stored, the request opens with an empty justification and without the AI notice |
| Proposed condition | Stored with the proposal. Shown beside the comment with the AI notice |
| Classification, drafted reply | As in the seed data of the messages |
| What a prepared text may say | Only what the result, the rule or the message contains. It does not assess a supplier and does not recommend a decision |

There is no assistant pane and no conversation in the prototype.

## 6. Apps and screens

| App | Intent | Screens (routing targets) | Custom parts |
|---|---|---|---|
| `app/readiness`, namespace `ws.readiness` | `SupplierReadiness-display` | `SupplierList` (list report on the scopes with a supplier); `SupplierReadiness` (object page: header, product groups with their status, requirements, where the result comes from, history); `RequirementDetail` (object page in the next column: rule, state, explanation, exception, next actions) | AI notice; action confirmation for the exception request; if needed, the line that says where the result comes from |
| `app/slp`, namespace `ws.slp` | `SlpSupplier-display` | `SlpSupplierList` (list report); `SlpSupplierPage` (object page with the questionnaires and the two simulated actions) | none |
| `app/decisions`, namespace `ws.decisions` | `ExceptionRequest-decide` | `NotificationList` (list report: the cards of the signed-in user); `ExceptionDecision` (object page with the three decisions) | none |
| `app/requisitions`, namespace `ws.requisitions` | `PurchaseRequisition-manage` | `RequisitionList` (list report, one row per requisition item); `RequisitionPage` (object page of one item: general data, qualification, history) | The warning above the content |
| `app/rules`, namespace `ws.rules` | `QualificationRule-review` | `RuleVersionList` (list report); `RuleVersionDetail` (object page: tabs with their state, proposals, rules); `RuleProposalDetail` (object page in the next column) | AI notice |
| Open items | `OpenItem-display` | `OpenItemList` (list report, read-only) | none |
| `app/mailbox`, namespace `ws.mailbox` | `SupplierInquiry-answer` | `InquiryMessageList` (list report); `InquiryMessagePage` (object page: message, agent's note, draft, attachments, history) | AI notice; routing confirmation |

The target names of the readiness, decision and rule screens are those of the floorplan mapping in the UI design standards, section 8.

Every target is a SAP Fiori elements template and is registered per app in `ws-ui.config.json`. `app/readiness` and `app/rules` use the flexible column layout. Whether the open item list is a second entry of `app/rules` or an app of its own is a decision of slice S10 with status `made`.

How one status per product group and the requirements per product group are placed on `SupplierReadiness` (a table of product groups with a filtered requirement table, grouped rows, or tabs) is a decision of slice S7 with status `made`. The rule is fixed: one status per product group, and never a status for the supplier as a whole.

The message page shows the message, the agent's note and the draft as sections of the object page. If the repository already has an approved mechanism for a side panel, slice S11 may propose to reuse it; that needs approval.

The exception request, the card and the decision screen show their fields in the order that the UI design standards fix in section 9.5.

Every tile has the subtitle "Prototype with illustrative data".

## 7. Mock users and roles

CAP mock authentication with the users of `DEMO-SCRIPT.md`.

| User | Roles | Attributes |
|---|---|---|
| `anna` | `Purchaser`, `Buyer` | operating company A |
| `ben` | `Purchaser` | operating company A; deputy of OT for Operating Company A in the directory |
| `jonas` | `FunctionRepresentative` | representative of OT for Operating Company A in the directory |
| `katrin` | `FunctionRepresentative`, `TabOwner` | representative of HSE for Operating Company A in the directory; owner of the HSE tab |
| `miriam` | `SlmProcessOwner` | none |

Every signed-in user may read every screen, because the launchpad sandbox shows all tiles to everyone. The actions are restricted: adding a product group, requesting an exception, justifying and saving a requisition and the two simulated SAP Ariba SLP actions need `Purchaser`; deciding a request needs an entry in the directory; deciding a proposal and signing off need ownership of the tab; activating needs `SlmProcessOwner`; approving, sending and routing need `Buyer`. The notification list shows the cards of the signed-in user; for a user without cards it is empty and says why. An unknown user is refused.

## 8. Open technical points

| Point | Where it is settled |
|---|---|
| Layout of product groups and requirements on `SupplierReadiness` | Slice S7; decision with status `made` |
| How a look-up without a supplier opens the same page | Slice S7; decision with status `made` |
| Navigation from the requisition to the readiness view for a supplier and a product group | Slice S9. Prefer intent-based navigation with parameters inside the launchpad sandbox |
| How the save of a requisition asks for the justification as a warning | Slice S9; decision with status `made`. A message of type error is not an option |
| Open item list: second entry or own app | Slice S10; decision with status `made` |
| Message page: sections, or reuse of an approved side panel | Slice S11; reuse needs approval |

## 9. What becomes of the existing code

Slice S6 starts with an inventory of the repository and proposes, for each existing part, one of: keep, rework, move, retire. `PO-TO-PR-CONVERSION.md` says in detail what replaces the purchase order: objects, fields, screens, words, data, rules and tests. The principles:

| Existing | Becomes |
|---|---|
| CAP project, SAPUI5 set-up, launchpad sandbox, mock authentication, gates, tests of the seed data | Kept |
| Suppliers, product groups, functions, requirements, rule versions, rules, history | Kept and extended to the entities of section 2 |
| The readiness check and its tests | Reworked to section 3. The idea is the same; inputs, states and status words change |
| Purchase order app with list, page, warning and requirement detail | Converted into the requisition app in slice S6, with the requisition item as its object. The warning stays on the page. The table of requirement results leaves the page; the requirement detail belongs to the readiness view |
| Exception request per purchase order | Reworked to the register of section 4.2 |
| Assistant pane and scripted assistant of slice S2 | Retired. The prepared explanation moves to the requirement detail, the prepared justification into the request |
| Action confirmation, AI notice, prepared texts | Kept |

Prefer converting or moving a part to where version 3 needs it over retiring it and building it again in a later slice. Where a part is retired in slice S6 and its successor comes later, the inventory names the commit in which the part can be looked up.

Nothing that is retired stays in the repository as unused code, unused seed data or an unreachable screen.
