# AI for Supplier Lifecycle Management: Solution Architecture

Draft v0.5.3 · 2 December 2026 · Status: for review

This version replaces v0.3 and v0.4. It follows the *Customer Intent Description* (v0.3), which moved the centre of the first work package from the purchase order to the registration and qualification of a supplier. Section 18 lists what was kept and what changed.

Against v0.4 two things changed: the readiness view is placed in SAP S/4HANA and not in SAP Ariba SLP, and section 12.3 describes how identity and authorisation work across Microsoft Entra ID and SAP, with what was checked in the vendors' documentation.

Versions 0.5.1 to 0.5.3 are editorial updates. The screen on which a function decides in the first step is named the decision screen throughout and is listed as a component. The *User Journeys* (v0.4.2), the *UI Design Standards* (v0.3.1) and version 3 of the prototype brief now follow this design.

The *Programme Roadmap* and the WBS plan still describe the earlier design. Until they are rewritten, this document, the intent description, the user journeys and the UI design standards lead.

## 1. Summary

The customer wants three things in supplier lifecycle management. When a supplier is qualified, the purchaser applies every requirement that the customer's own rules demand, or records that the responsible function agreed to an exception. Buyers no longer answer routine supplier questions by hand. Supplier performance gets an agreed process before any tool.

The architecture serves the first two with two assistants that appear inside the tools people already use, on one shared platform:

- **Supplier Onboarding and Qualification Assistant (WP1).** One core service on SAP Business Technology Platform (SAP BTP) holds the customer's qualification rules in a normalised, signed-off form. It determines what a supplier needs, compares that with SAP Ariba Supplier Lifecycle and Performance (SLP), and keeps the register of exceptions. The purchaser meets it in two places, both in SAP S/4HANA: a readiness view for the supplier that is being qualified (journey A), and a warning at the purchase requisition (journey B). The six functions decide exceptions on a card in Teams or Outlook.
- **Supplier Inquiry Pre-Filter and Auto-Response Assistant (WP2).** An agent in the customer's Microsoft 365 tenant classifies a supplier's e-mail, reads its attachments, finds the answer in approved knowledge and prepares a draft in Outlook. The buyer approves and sends it, or routes the inquiry.
- **AI-driven Supplier Performance Assessment (WP3).** Advisory work only. No component is built.

Six points characterise the design:

- **The control sits where the decision is made.** In the qualification of the supplier and in the requisition, not in a chat.
- **Rules decide, AI assists.** A fixed rule engine determines every result. A language model proposes rules from the workbook's comments, explains results and drafts text. A person approves each proposed rule.
- **No block.** Nothing stops a qualification or a requisition. If the service cannot be reached, the requisition is saved and marked as not checked.
- **People decide.** No agent can approve an exception: the decision is not offered to agents as a tool.
- **One interface, many channels.** Every channel calls the same service through the same gateway and receives the same structured result, with its rule version, its sources and the time of the data.
- **Systems of record stay untouched.** The solution reads SAP Ariba SLP, SAP S/4HANA and the mailbox. It writes only exception records, justifications and its own log.

## 2. Scope

| Work package | Content | First step |
|---|---|---|
| WP0 Foundation | Core service runtime, gateway, sign-on, audit log, monitoring, feasibility checks | Only what the first step of WP1 needs; the Microsoft 365 parts when WP2 or the decision card start |
| WP1 Onboarding and qualification | Rule repository and rule engine, readiness against SAP Ariba SLP, exception register with decision by the function, readiness view (journey A), warning at the requisition (journey B) | One operating company and one category in which HSE and Quality both apply, with the cleaned and signed-off tabs of the workbook |
| WP2 Supplier inquiry | Agent on a mailbox: recognise, read attachments, classify, retrieve, draft, route, log | One mailbox, topics from the customer's sample e-mails, German and English, no SAP data |
| WP3 Supplier performance | Process, roles, indicators, data readiness, fit-gap to SAP Ariba NextGen Performance | Advisory only |

Out of scope: a hard block anywhere; reminders of expiring qualifications, which SAP Ariba SLP sends; the display of the central questionnaires in the requisition, which the customer's IT is building; scoring or approval of suppliers by AI; replies sent without a buyer; purchase-to-pay, invoice, sourcing, contract and external workforce functions.

## 3. Landscape and constraints

| Area | Situation | Consequence for the design |
|---|---|---|
| SAP Ariba | Classic SAP Ariba with SLP: registration and qualification on questionnaires, including 20 modular questionnaires. Sourcing and contracting modules are no longer used. The mandatory defaults for questionnaires are suspended | SLP is the system of record for qualification. It is read through its Open APIs. Nothing is embedded in it and nothing is written to it |
| Qualification rules | One Excel workbook with eight tabs, owned by the SLM process owner; flags without a common definition; conditions written as prose; reported data defects | The workbook stays the master. Its content is normalised into rules and signed off per tab before it is used |
| Exceptions | Decided by six functions (HSE, Human Rights, Quality, OT, Cyber, Data Protection), today by e-mail | A register with a recorded decision replaces the e-mail. Most of these people do not work in SAP |
| Purchase | Requisition in SAP S/4HANA; award in FUTURA Smart or in SAP, depending on a value threshold | The second control sits at the requisition. Purchase order and FUTURA Smart are later extensions |
| Existing display in SAP S/4HANA | The customer's IT is testing a qualification status in the requisition, for the central questionnaires | This solution adds the modular questionnaires, the differences between product groups and the exceptions (section 7.7) |
| Supplier inquiries | By e-mail, 13,000 to 15,000 suppliers, many questions about SAP Business Network | Recognition by content; e-mail first |
| Existing assistants | Dr. Clara for purchasers; Ask Procurement; Microsoft Copilot in use; SAP Joule entitlement reported | One place for questions, not three (section 6.4) |
| Supplier performance | No process, no structured data; SAP Ariba NextGen Performance in proof of concept | Nothing is built |
| FUTURA Smart | Third-party sourcing tool; interfaces unknown | Not designed |
| SAP S/4HANA deployment | Not confirmed | Decides the enhancement technique at the requisition (section 10.2) |
| Microsoft 365 | Information security review, identity trust to SAP and the integration pattern between Copilot and SAP are unanswered | The decision card, the one assistant and WP2 depend on these answers |
| Market | Germany; supplier contacts, e-mail content and names of deciding persons are personal data | Data protection assessment before personal data is processed; processing in the EU |

## 4. Architecture principles

| No. | Principle | Meaning |
|---|---|---|
| A1 | Controls are embedded where decisions are made | Readiness in the qualification of the supplier, warning in the requisition, draft in the mailbox. A chat cannot be the control, because a user can pass it by |
| A2 | Rules decide, AI assists | The rule engine uses no language model. A model is used when rules are created, with a person approving, and when a result is put into words |
| A3 | People decide | Exceptions are decided by the owning function, replies are sent by the buyer. The decision on an exception has no path that an agent can call |
| A4 | Warn, never block | No qualification and no requisition is stopped. A check that did not run is shown as such |
| A5 | Systems of record stay untouched | Read from SAP Ariba SLP, SAP S/4HANA and the mailbox. Write only exception records, justifications and the log. No second store of qualification status; the service may cache what it read, with the time of the data |
| A6 | One contract, many channels | One versioned interface. Every channel receives the same structured result; no channel computes or rephrases a status |
| A7 | No new workplace | Every screen is reached from a tool the person already uses: the SAP Fiori launchpad of SAP S/4HANA for purchasers, Teams or Outlook for the functions. No separate sign-on |
| A8 | One place for questions | The assistants share one conversational entry. Which one is the customer's choice |
| A9 | No duplication | No expiry reminders, no second display of the central questionnaires, no second knowledge agent beside Dr. Clara |
| A10 | Agents are separated, the platform is shared | Each agent has its own runtime, identity and least privilege. Gateway, identity model and audit log are common |
| A11 | Every result can be traced | Each requirement carries its rule and its row in the workbook; each result its rule version and the time of the data; each answer to a supplier its source |
| A12 | Reuse what is licensed | SAP BTP with SAP Integration Suite, and Microsoft 365 with Copilot. No further platform |

## 5. Solution overview

<!-- diagram:target-overview -->
```mermaid
flowchart LR
  P["Where people work"] --> G["Gateway"] --> C["SLM core service on SAP BTP"] --> S["SAP Ariba SLP, SAP S/4HANA"]
  A["Assistants"] --> M["MCP adapter"] --> G
```

*Figure 1. Target architecture. Every channel reaches one core service through one gateway.*

A purchaser, a function representative and the SLM process owner each meet the service in the tool they use. Direct channels call the service's interface through the gateway. Assistants that use a language model call the same interface through a thin adapter. The inquiry agent lives in Microsoft 365, beside the mailbox it works on.

## 6. Component structure

### 6.1 Core service on SAP BTP

One service, built with the SAP Cloud Application Programming Model on SAP HANA Cloud.

| Component | Responsibility | First step |
|---|---|---|
| Rule repository | Normalised rules from the workbook: product group, operating company or procurement organisation, region or country, requirement, flag, conditions as fields, owning function, source tab and row. Versions; one active version; sign-off per tab | Yes, for the pilot tabs |
| Rule extraction | A language model reads the comment columns and proposes structured conditions. A person accepts, corrects or rejects every proposal. Nothing becomes a rule without that step | Yes, for the pilot tabs |
| Rule engine | Fixed evaluation. Input: supplier, product groups, operating company, country and, at the requisition, item data. Output: the required questionnaires, each with its rule | Yes |
| Product group mapping | Maps the workbook's product groups to material groups, and a product group that is not listed to its nearest parent in the hierarchy, as a proposal to confirm | Yes, for the pilot category |
| State reader | Reads from SAP Ariba SLP what exists for a supplier: registration, qualification, questionnaires with status and dates | Yes |
| Readiness | Compares required with actual and with the exception register. Returns a state per requirement and an overall status | Yes |
| Exception register | Request, routing to the function, decision, review date, history | Yes, in a minimal form (section 7.5) |
| Explanation and drafts | Puts a result into plain language and drafts the justification of a request, from the structured result only | Yes |
| Impact detection | When a rule version is activated, lists the qualified suppliers whose status changes | Later |
| Knowledge search | One search over the approved knowledge, for the assistant and the inquiry agent | Later (section 8.2) |
| Decision screen | For the function representative: one request with its rule, the state of the supplier and the justification; confirm, reject or return. Reached from the card, under the representative's own sign-on | Yes |
| Audit log | Append-only: rule version used, result, justification, request, decision, who and when | Yes |
| Rule review screen | For the SLM process owner and the tab owners: proposals, differences to the active version, sign-off, activation | Yes, in a minimal form |
| Overview | Coverage per operating company and product group, exceptions per function, differences between product groups | Later |

### 6.2 Where the service appears

| Place | Who | What | Technique |
|---|---|---|---|
| Readiness view (journey A) | Purchaser | Required questionnaires with source, comparison with SAP Ariba SLP, request for an exception | An app in the SAP Fiori launchpad of SAP S/4HANA, with the launchpad's sign-on. The warning at the requisition opens the same view for its supplier and product group (section 10.2, feasibility check F11) |
| Purchase requisition (journey B) | Purchaser | Warning without block, explanation, justification, request for an exception | Enhancement of the requisition in SAP S/4HANA that calls the service (section 10.2) |
| Decision card | Function representative | The request with its rule and the purchaser's justification; confirm, reject or ask back | Card in Teams or actionable message in Outlook (section 10.4). In the first step the card links to the decision screen of the core service (section 12.3) |
| Rule review | SLM process owner, tab owners | Section 6.1 | A screen of the core service |
| Outlook | Buyer | Labelled inquiry and draft reply | Inquiry agent (section 6.3) |
| One assistant | Purchaser, buyer | Questions; "my open items" | Section 6.4 |

### 6.3 Supplier inquiry agent in Microsoft 365

| Component | Responsibility |
|---|---|
| Trigger | Starts on a new message in the mailbox; a regular sweep catches messages that were not processed |
| Recognition and classification | Supplier inquiry or not; topic; language; responsibility: the customer, SAP Business Network, or the supplier's own organisation |
| Attachment reading | PDF, Word, Excel, PowerPoint |
| Retrieval | Approved knowledge: SLM questions and answers, common SLP tickets, supplier manual, list of supplier questions |
| Grounding rule | No approved source, no drafted answer |
| Draft | Reply on the standard template in German or English, always with the sentence that the supplier can contact the buyer again; placed in the mailbox with a label |
| Routing | Proposal along the chain buyer, key user of the operating company, central administration, ticket; with a summary |
| Log | Classification, sources, draft, what the buyer did with it |

Built in Microsoft Copilot Studio in the customer's tenant.

### 6.4 One assistant for questions

The customer already has Dr. Clara, Ask Procurement and Microsoft Copilot, and holds an SAP Joule entitlement. A purchaser must not have to use three assistants.

| Option | Consequence |
|---|---|
| Microsoft 365 Copilot, extended with the skills "qualification", "supplier inquiry" and "my open items" | Proposed default. Close to Outlook and Teams, where the decision card and the drafts are |
| The same skills inside Dr. Clara or Ask Procurement | If the customer wants its existing agent to be the entry |
| SAP Joule | Only if the customer confirms the licence and makes it the standard |

In every option the assistant calls the core service through the adapter and shows the returned status unchanged. The assistant is not part of the first step; the embedded controls are.

### 6.5 Later components

FUTURA Smart warning at the award; warning at the purchase order; impact detection; overview for the SLM process owner; write-back of an exception to SAP as evidence; one shared knowledge search; the one assistant.

## 7. WP1 design

### 7.1 Journey A: readiness when a supplier is qualified

| Step | Who or what | Action |
|---|---|---|
| 1 | Purchaser | Opens the readiness view in the SAP Fiori launchpad of SAP S/4HANA and gives supplier, product groups, operating company and country. The supplier is found through the core service in SAP Ariba SLP, so it does not have to exist in SAP S/4HANA yet. Before registration, product groups, operating company and country are enough to see what will be required |
| 2 | Rule engine | Returns the required questionnaires, each with the rule and its row in the workbook |
| 3 | State reader | Reads which questionnaires exist for the supplier in SAP Ariba SLP, with status and dates |
| 4 | Readiness | Marks every requirement: complete, in progress, missing, expired, exception pending, exception confirmed |
| 5 | Purchaser | For a missing requirement: sends the questionnaire in SAP Ariba SLP, as today, or requests an exception with a justification that the assistant drafts and the purchaser edits |
| 6 | Function representative | Decides the request on the card (section 7.5) |
| 7 | Readiness | Shows the new status. The supplier is fully covered when every requirement is complete or has a confirmed exception |

The service does not send questionnaires and does not change the supplier's status in SAP Ariba SLP. The purchaser still qualifies the supplier in SAP Ariba SLP and looks at readiness in SAP S/4HANA; the view therefore links to the supplier in SAP Ariba SLP.

### 7.2 Journey B: second control at the purchase requisition

| Step | Who or what | Action |
|---|---|---|
| 1 | Purchaser | Creates or changes a requisition item with a supplier |
| 2 | Enhancement | Calls the readiness interface with supplier, material group, operating company and item data. Short timeout |
| 3 | Core service | Returns the status from its cache or computes it |
| 4 | SAP S/4HANA | Ready or exception confirmed: no warning. Gap or exception pending: a warning that names the gaps, with the explanation |
| 5 | Purchaser | Resolves the gap, requests an exception, or continues with a justification that is recorded |

A requisition item without a supplier is not checked. Purchases that do not pass a requisition are not covered by this control; whether such purchases exist is open point O4 of the intent description.

### 7.3 Rule model and the way from workbook to rule

| Element | Content |
|---|---|
| Rule | Product group; operating company or procurement organisation; region or country; requirement; flag; conditions; owning function; source tab and row; version |
| Flag | Yes, No, No*, N/A, each with one agreed definition. No* stands for "no, unless a condition holds"; its conditions become fields |
| Condition | A field the engine can evaluate: service or supply only; value above a threshold; combination of countries; a national rule that applies in one country |
| Requirement | A questionnaire in SAP Ariba SLP, central or modular, with its owning function |
| Rule version | A released, complete set of rules. One is active. A result can be reproduced by naming the version |

| Stage | What happens | Who |
|---|---|---|
| 1. Clean | Duplicates, rows without a procurement organisation and outdated tabs are corrected in the workbook | Tab owners, with support |
| 2. Define | The meaning of each flag and of each condition type is agreed | SLM process owner |
| 3. Extract | The workbook is imported; a language model proposes structured conditions from the comments | Core service |
| 4. Review | Every proposal is accepted, corrected or rejected; unmapped product groups are resolved | Tab owners |
| 5. Sign off | Each tab is signed off; the differences to the active version are shown | Tab owners, SLM process owner |
| 6. Activate | The version becomes active as a whole | SLM process owner |

Stages 1 and 2 are conditions for starting. They are work of the customer's owners, and they cannot be replaced by the import.

### 7.4 Result and status

| State of a requirement | Meaning |
|---|---|
| Complete | The questionnaire exists in SAP Ariba SLP, is approved and valid |
| In progress | Sent or in approval |
| Missing | Required and not present |
| Expired | Was complete; validity has passed. Shown only; SAP Ariba SLP sends the reminders |
| Exception pending | A request waits for the function |
| Exception confirmed | The function confirmed; valid until the review date |
| Not determined | No signed-off rule covers the product group, or the supplier could not be matched |

| Overall status | Condition |
|---|---|
| Ready | Every requirement is complete |
| Exception confirmed | Every requirement is complete or has a confirmed exception, at least one by exception |
| Exception pending | Every requirement that is not covered has a pending request |
| Gap | At least one requirement is not covered and has no request |
| Not checked | The check could not run, or a requirement is not determined |

These words are the same in every channel.

### 7.5 Exception lifecycle

An exception belongs to supplier, product group, operating company and requirement. It is not tied to a single purchase.

| State | Entered when | Next |
|---|---|---|
| Requested | The purchaser confirms a request, in the readiness view or at the requisition | Confirmed, Rejected, Returned |
| Returned | The function asks the purchaser a question | Requested again, or withdrawn |
| Confirmed | A representative of the owning function for the operating company confirms, with a reason and a review date | Due for review, Superseded |
| Rejected | The representative rejects, with a reason | A new request is possible |
| Due for review | The review date is reached | Confirmed again, or ended |
| Superseded | A new rule version changes or removes the requirement | Closed |

| Rule | Reason |
|---|---|
| The request is routed by a directory of function and operating company | The purchaser does not choose the decider |
| The requester cannot decide the own request | Accountability |
| The decision can be entered only on the decision screen or, later, on the decision card, under the identity of the representative | No agent can decide |
| Recorded: requester, justification, function, person who decided, date, decision, reason, review date | Evidence in place of e-mail |

First step: request, routing, decision and record. Reminders for open requests, the list "my pending confirmations" and write-back to SAP come later.

### 7.6 Behaviour when something fails

| Situation | Behaviour |
|---|---|
| The service does not answer the requisition in time | The requisition is saved. It is marked "not checked", and the event is logged |
| SAP Ariba SLP cannot be read | The last result is shown with the time of its data and marked as not current |
| No signed-off rule for a product group | "Not determined", with the reason; never "ready" |
| Supplier cannot be matched between SAP S/4HANA and SAP Ariba SLP | "Not determined"; listed for the owner of the mapping |
| The language model is not available | The structured result is shown without the explanation |
| The decision card cannot be delivered | The request stays "Requested" and is listed for the SLM process owner |

### 7.7 Relation to the status display of the customer's IT

| Option | Meaning | Assessment |
|---|---|---|
| Extend | The customer's display shows this service's result for the modular questionnaires, the product group and the exceptions | Preferred: one display in the requisition |
| Feed | This service supplies the data, the customer's IT keeps the display | Good if the customer wants to own the screen |
| Beside | Two displays in the requisition | Avoid |

The split of content is the same in each option: central questionnaires from the customer's IT; modular questionnaires, differences between product groups and exceptions from this service.

### 7.8 Where AI is used in WP1

| Use | Input | Output | Check |
|---|---|---|---|
| Rule extraction | Comment columns of the workbook | Proposed conditions | A tab owner approves each one |
| Product group mapping | Product group hierarchy | Proposed parent for a product group that is not listed | A person confirms |
| Explanation | The structured result | Plain text in German and English, from versioned templates and a model | States only what the result contains |
| Draft of a justification | The gap and what the purchaser entered | Editable text | The purchaser edits and confirms |
| Next action | The result | "Send questionnaire" or "request exception" | Fixed by rule from the state; the model does not choose |

## 8. WP2 design

### 8.1 Flow

| Step | What happens |
|---|---|
| 1 | A message arrives in the mailbox |
| 2 | The agent decides whether it is a supplier inquiry, by content |
| 3 | It reads the attachments |
| 4 | It classifies topic, language and responsibility |
| 5 | It searches the approved knowledge |
| 6 | With a source: it drafts the reply on the template and places it in the mailbox with a label. Without one: it proposes the routing and a holding reply |
| 7 | The buyer approves, edits and sends, or routes |
| 8 | The log records what was drafted and what the buyer did |

### 8.2 Design decisions

| Decision | Reason |
|---|---|
| The agent stays inside Microsoft 365 in the first step and uses SharePoint knowledge directly | The customer excluded SAP data from the first step; fewest dependencies |
| A shared knowledge search in the core service is a later step | One index for the assistant and the agent is the target, but it adds an SAP dependency the first step does not need. This departs from the working note on the interface, which routes knowledge through the core service from the start |
| The agent may read a supplier's readiness later, never create or decide an exception | Least privilege; open point O14 of the intent description |
| No reply without the buyer | Draft and approve |
| Message and attachment content is treated as untrusted | A supplier's text must not steer the agent |

### 8.3 Measures

A reference set of 300 to 500 e-mails in German and English, labelled with the buyers. Targets proposed: about 90 % correct classification; every draft with the buyer contact sentence; the share of drafts sent unchanged, edited and discarded is measured per topic.

## 9. One interface for all channels

### 9.1 Endpoints

| Purpose | Endpoint | Tool for agents | Used by |
|---|---|---|---|
| Required questionnaires for supplier, product group, operating company, country | `POST /v1/qualification/requirements` | `get_required_qualifications` | Readiness view, assistant |
| Readiness: required against SAP Ariba SLP and the register | `POST /v1/qualification/readiness` | `check_supplier_readiness` | Readiness view, requisition, assistant; later the inquiry agent |
| Create a request for an exception | `POST /v1/exceptions` | `request_exception` | Readiness view, requisition, assistant |
| State of a request | `GET /v1/exceptions/{id}` | `get_exception_status` | All |
| Decide a request | `POST /v1/exceptions/{id}/decision` | None | Decision screen and decision card only |
| Open items of the user | `GET /v1/me/open-items` | `get_my_open_items` | Assistant |
| Search approved knowledge | `POST /v1/knowledge/search` | `search_procurement_knowledge` | Later |

### 9.2 Result

Every endpoint returns the same envelope.

| Field | Purpose |
|---|---|
| `resultId` | Reference for audit and for comparing two answers |
| `status`, and `state` per requirement | Fixed values of section 7.4. No channel changes them |
| `requirements[]` with `source` | Each requirement with rule, tab and row |
| `nextActions` | Fixed by rule from the state |
| `ruleVersion` | The version the result was computed with |
| `dataAsOf` | Time of the data read from SAP Ariba SLP and SAP S/4HANA |
| `explanation` | Text in German and English, produced by the service, with the template version |
| `scopeRestricted` | Set when the user's authorisations limited what was read |

### 9.3 Rules that keep results identical

| Rule | How |
|---|---|
| The decision is deterministic | No language model in the rule engine or in readiness |
| Same input, same output | The service normalises product group, operating company and country codes. Channels do not |
| One active rule version | Released as a whole. A request may name a version to reproduce a result |
| Cache only in the service | Short-lived; cleared when the status in SAP Ariba SLP changes or a rule version is activated. Adapter and agents hold no copy |
| Agents are bound by instruction and by schema | Answer qualification questions only from the tool; keep the status; cite rule version and source; report an error and do not guess |
| The adapter holds no logic | One tool per endpoint, same schema; generated from the interface description |
| The interface is versioned | Changes within a version are backward compatible; adapter and connectors are released with it |

## 10. Integration design

### 10.1 SAP Ariba SLP

| Need | Interface | Notes |
|---|---|---|
| Registration and qualification status per supplier, with commodity and region | Supplier Data API with Pagination | A support note from SAP reports that qualification details can be missing from the response, depending on the realm's configuration. To be verified (F3) |
| Questionnaires per supplier, including modular ones, with status and dates | Supplier Data API with Pagination, questionnaires | Decides whether "selected or sent" can be told apart from "not present" |
| Certificates with expiry | Supplier Data API with Pagination, certificates | If a rule requires a certificate |

Read access only. Nothing is embedded in SAP Ariba SLP: no documented way to add a custom panel was found, and the project owner decided to place the readiness view in SAP S/4HANA.

### 10.2 SAP S/4HANA

The technique depends on the deployment, which is not confirmed.

| Need | On-premise or private cloud | Public cloud |
|---|---|---|
| Readiness view as an app in the SAP Fiori launchpad | Custom app on the front-end server that calls the core service, or a launchpad tile that opens the app hosted on SAP BTP | Side-by-side app on SAP BTP, shown in the launchpad |
| Navigation from the requisition warning to the readiness view | Intent-based navigation with supplier and material group | Same |
| Check when a requisition item is created or changed | Enhancement of requisition processing, for example the BAdI ME_PROCESS_REQ_CUST | Released BAdI for the check of a purchase requisition item |
| Call of the core service | HTTP destination to the gateway, short timeout, the requisition is saved when the call fails | Communication arrangement to the gateway, same behaviour |
| Justification | A text or field of the requisition item, and a copy in the audit log of the service; place to be agreed | Custom field, same |
| Reading supplier, material group, operating company, item category, value | Standard data of the requisition | Released APIs |
| Product group hierarchy, supplier master | Standard services | Released APIs |

A support note from SAP reports that messages issued from the classic requisition and purchase order BAdIs are not always shown. Whether the warning is displayed reliably, in the transaction and in the SAP Fiori app, is feasibility check F2.

Version 0.3 computed results ahead and copied them into SAP S/4HANA, so that saving read a local table. Version 0.4 calls the service directly: the requisition is saved in any case, the result is current, and no copy of qualification data is kept in SAP S/4HANA. If the response time target of section 13 is not met on the customer's network, the copied result remains the fallback.

### 10.3 FUTURA Smart

Not designed. Above a value threshold the award is decided there. Whether it can show a warning from an external source has to be asked of its vendor (F5).

### 10.4 Microsoft 365

| Need | Capability | Notes |
|---|---|---|
| Start on a new message | Event trigger of Copilot Studio on the mailbox | Users report triggers that do not fire every time; reliability is F7 |
| Read message and attachments; place a draft | Outlook connector | Restricted to the mailboxes in scope |
| Approved knowledge | Knowledge sources on SharePoint | |
| Decision card | Adaptive card posted to the representative in Teams, with a wait for the response; or an actionable message in Outlook | Power Automate offers such an action for Teams. A card of this kind can be submitted once and is posted by the flow's bot. Whether the decision can be bound to the representative's identity so that it satisfies section 7.5 is feasibility check F12 |
| Call of the core service by an agent | Tools of an MCP server in Copilot Studio, or a custom connector from the same interface description | Copilot Studio supports MCP servers as tools; it requires generative orchestration and the streamable transport |
| One assistant | Skills in Microsoft 365 Copilot through an agent built in Copilot Studio | Licences and the customer's choice are open |

### 10.5 Language model

One endpoint in an EU region for the core service: the generative AI hub in SAP AI Core, or Azure OpenAI. The customer chooses one. Prompts and outputs are not used for training. The inquiry agent uses the models of Copilot Studio in the customer's tenant.

### 10.6 SAP Integration Suite

| Direction | Traffic | Capability |
|---|---|---|
| Inbound to the core service | All channels: readiness view, requisition, decision card, adapter | API Management: one gateway with policies, rate limits, logging and OAuth |
| Outbound from the core service | SAP Ariba Open APIs; SAP S/4HANA and master data | API Management or Cloud Integration, with Cloud Connector where the system is not reachable from the internet |
| Adapter | Calls the gateway, never a back end | A small service on SAP BTP, or the MCP gateway of SAP Integration Suite if it is available in the customer's tenant |

## 11. Data model

| Entity | Content | Kept by |
|---|---|---|
| Rule version, rule, condition, requirement, flag definition | Section 7.3 | Core service |
| Rule proposal | What the model proposed, what the owner decided, who and when | Core service |
| Mapping | Product group to material group; workbook item to questionnaire; supplier in SAP Ariba to supplier in SAP S/4HANA | Core service |
| Readiness result | Cache of the last result per supplier, product group and operating company, with rule version and time of the data | Core service, short-lived |
| Exception | Section 7.5 | Core service |
| Approver directory | Function, operating company, representative, deputy | Core service, maintained by the customer |
| Justification | Requisition, item, user, text, result it refers to | SAP S/4HANA and audit log |
| Audit entry | Append-only | Core service |
| Inquiry log | Message reference, classification, sources, draft, action of the buyer | Microsoft 365 tenant |

Qualification status, questionnaires and supplier master data are read and not stored beyond the cache.

## 12. Security, identity, data protection and the deployment of several agents

### 12.1 Agents and their limits

| Agent or channel | Runs in | May | May not |
|---|---|---|---|
| Core service | SAP BTP subaccount | Read SAP Ariba SLP and SAP S/4HANA; write its own data | Write to SAP Ariba SLP; change a requisition |
| Assistant | Microsoft 365 or the customer's chosen agent | Read requirements, readiness, open items; create a request on the user's instruction | Decide a request; change a status |
| Inquiry agent | Copilot Studio environment | Read the mailboxes in scope; write drafts and labels; later read readiness | Send, forward or delete without the buyer; create or decide an exception |
| Decision card | Teams or Outlook | Submit the decision of the signed-in representative | Anything else |

Each has its own service identity and the smallest set of scopes. No agent connects to a back end directly. Agents do not call each other freely: the assistant calls tools, and every call is logged.

### 12.2 Controls

| Area | Control |
|---|---|
| Identity | Microsoft Entra ID as identity provider, with trust to SAP Cloud Identity Services. Calls run on behalf of the user, so a user sees the same data from every channel and only what the user's authorisations allow |
| Authorisation | Roles: purchaser, function representative per function and operating company, tab owner, SLM process owner, administrator |
| Data residency | Processing and model endpoints in EU regions |
| Data protection | Assessment before personal data is processed; data minimisation: no contract, price, invoice or payment data; retention periods for e-mail-derived data and exception records set by the customer; works council where required |
| Mailbox access | Restricted to the mailboxes in scope; no tenant-wide read |
| Untrusted content | Supplier e-mails and attachments cannot give instructions; prompt-injection filtering; answers only from approved knowledge, with the source shown |
| Audit | One log: rule version, result, justification, request, decision, draft and what the buyer did |
| Environments | Development, test, production on both platforms; rule versions and prompts under version control |

### 12.3 Identity and authorisation across Microsoft Entra ID and SAP

What the vendors' documentation says, checked on 2 December 2026:

| Topic | Finding | Source |
|---|---|---|
| Sign-on | Microsoft recommends that SAP BTP trusts SAP Cloud Identity Services, and that SAP Cloud Identity Services federates with Microsoft Entra ID as corporate identity provider | Microsoft Learn, Entra ID and SAP identity integration |
| Who authorises | Microsoft's recommendation: Microsoft Entra ID for authentication, SAP Cloud Identity Services and SAP BTP for authorisation; Entra groups mapped to role collections | Same |
| Groups | Users and groups can be provisioned from Microsoft Entra ID to SAP Cloud Identity Services. Group provisioning needs a Microsoft Entra ID P1 licence. The number and length of group names in an assertion is limited | Microsoft Learn, provisioning tutorial; SAP note named there |
| User identifier | The name identifier needs care: a user principal name is not necessarily an e-mail address | Microsoft Learn |
| From Power Platform and Copilot Studio to SAP | The SAP OData connector supports single sign-on with Microsoft Entra ID through Azure API Management, which converts the Entra token into the assertion SAP expects. A generic OAuth 2.0 option, for example with SAP Cloud Identity Services, is in preview. The connector is available in Copilot Studio as a premium connector | Microsoft Learn, SAP OData connector |
| From a non-SAP agent to SAP | SAP describes a token exchange at SAP Cloud Identity Services with the JWT bearer grant; users must be represented there. SAP marks parts of the agent scenarios as still in preparation | SAP Architecture Center |
| Through SAP API Management to an on-premise system | Described by SAP: the incoming Entra token is exchanged, and the call goes on through Cloud Connector under the user's identity | SAP Community |

The design that follows:

| Element | Design |
|---|---|
| Authentication | Microsoft Entra ID is the leading identity provider. SAP Cloud Identity Services acts as proxy for SAP BTP and, where the customer already uses it, for SAP S/4HANA |
| Coarse authorisation | Role collections of the core service: purchaser, function representative, tab owner, SLM process owner, administrator. Each is assigned through a group that comes from Microsoft Entra ID. The customer governs membership in Entra |
| Fine authorisation | The approver directory of the core service: which person may decide for which function and operating company. A decision is accepted only if the signed-in person is in the directory for that request and is not its requester. Operating company restrictions of purchasers come from a user attribute |
| No authorisation in agents | An agent or a card passes the user's identity on. It never holds rights of its own that exceed the user's, and the decision endpoint is not among its tools |
| One identifier | One agreed attribute, for example the e-mail address or a global user ID, identifies a person in all four systems (F15) |

Paths by which a user's identity reaches the core service:

| Path | How | Standing |
|---|---|---|
| Readiness view in the SAP Fiori launchpad | The browser session is signed on through the same identity provider; the app calls the core service as the user | Standard pattern; to be confirmed with the launchpad's set-up (F11) |
| Requisition enhancement | SAP S/4HANA calls the gateway as a trusted system and names the user. The readiness of a supplier is not personal to the user; the justification is stored under the user's own change of the requisition | Simple and usual. A request for an exception from the requisition is recorded for the named user |
| Decision, step 1 | The card notifies and links to the decision screen of the core service; the representative decides there under single sign-on | Strong binding to the person, little dependency |
| Decision, step 2 | The representative decides on the card. The flow that posts the card runs under its own connection, so it has to pass on who answered | Whether this binds the decision to the person well enough is F12 |
| Assistant in Microsoft 365 | SAP OData connector with single sign-on through Azure API Management; or an MCP or custom connector with OAuth and a token exchange at SAP Cloud Identity Services | Both documented. Which one fits depends on whether the customer runs Azure API Management and on its tenant policies (F13) |
| Inquiry agent | Works in Microsoft 365 only in the first step; no SAP identity needed | No dependency |

What was not checked: the customer's actual set-up of Microsoft Entra ID, SAP Cloud Identity Services and SAP S/4HANA sign-on; whether the customer runs Azure API Management; and how a Teams card reports the person who answered.

## 13. Qualities and cost drivers

| Quality | Target, to be agreed |
|---|---|
| Response to the requisition | At most 2 seconds for 95 % of calls; otherwise "not checked" |
| Draft after arrival of an e-mail | Within 2 minutes |
| Languages | German and English |
| Traceability | Every requirement and every answer with its source |
| Availability | Business hours of the operating companies; no transaction depends on it |

| Cost driver | Depends on |
|---|---|
| Normalising the workbook | Number of tabs and rows in scope; quality of the data; availability of the owners |
| Model consumption | Rule extraction once per version; explanation per result, largely from templates; inquiries per month |
| Microsoft 365 | Copilot Studio capacity; licences for the decision card flow |
| SAP BTP | Runtime, SAP HANA Cloud, API Management calls |

## 14. Delivery structure

Stages only. Sprints and effort follow in the reworked WBS plan; version 3 of that plan and version 0.3 of the roadmap describe the earlier design.

| Stage | Content | Result |
|---|---|---|
| 0. Conditions for starting | Pilot scope named; pilot tabs cleaned, flags defined, owners named; test access to SAP Ariba SLP and SAP S/4HANA; model and region decided; approver directory for the pilot | The first step can start |
| 1. First step of WP1 | Rule repository with extraction and review for the pilot tabs; rule engine; state reader; readiness view in SAP S/4HANA; exception register with request and decision; warning at the requisition with justification | For the pilot scope: every qualification shows full coverage or a recorded exception; the requisition warns |
| 2. Completion of WP1 | Remaining tabs and operating companies; rule review with differences and activation; overview; impact detection; reminders for open requests; production | WP1 in use |
| 3. WP2 | Feasibility checks, then the agent on one mailbox | Measured draft quality |
| 4. WP3 | Advisory deliverables | Decision basis |
| 5. Extensions | One assistant; purchase order; FUTURA Smart; write-back of exceptions; shared knowledge search | By the customer's priorities |

The decision card needs the Microsoft 365 answers. Section 12.3 therefore proposes two steps: first a card that notifies and links to the decision screen of the core service, where the representative decides under single sign-on; then the decision on the card itself, once feasibility check F12 has shown that it can be bound to the person.

## 15. Assumptions and feasibility checks

### 15.1 Assumptions

| ID | Assumption |
|---|---|
| A1 | The customer names the pilot scope: one operating company and one category in which HSE and Quality apply |
| A2 | The tab owners clean the pilot tabs, agree the flag definitions and sign off the rules |
| A3 | Product groups of the workbook map to material groups, and its questionnaire names to questionnaires in SAP Ariba SLP |
| A4 | Suppliers in SAP Ariba carry the SAP S/4HANA supplier number, or another reliable key exists |
| A5 | The Supplier Data API with Pagination is enabled and returns qualification details and modular questionnaires with status |
| A6 | The customer confirms the deployment of SAP S/4HANA and permits the enhancement of the requisition |
| A7 | A model endpoint in an EU region is available and approved |
| A8 | The customer provides the Copilot Studio environment, the licences, the mailbox and the approved knowledge |
| A9 | Data protection and, where needed, the works council agree to the processing of supplier e-mails and of exception records with names |
| A10 | SAP Integration Suite has API Management with capacity for the calls |
| A11 | The six functions name representatives per operating company and accept a recorded decision in place of e-mail |
| A12 | Identity trust between Microsoft Entra ID and SAP Cloud Identity Services can be set up |
| A13 | A mandatory justification at the requisition is acceptable to the customer under "no hard block" |
| A14 | The customer accepts an advisory phase for supplier performance |

### 15.2 Feasibility checks

F2 and F6 changed their object from the purchase order to the requisition. F11 to F15 are new.

| No. | Check | Affects |
|---|---|---|
| F1 | The pilot tabs load into the rule model; share of rows whose conditions the model proposes correctly; share that needs manual work | WP1 |
| F2 | A warning from the requisition enhancement is shown reliably in the transaction and in the SAP Fiori app, and does not prevent saving | WP1 |
| F3 | The Supplier Data API returns qualification by commodity and region and every modular questionnaire with its status, and shows which questionnaires were sent | WP1 |
| F4 | Share of suppliers and product groups that map across the workbook, SAP Ariba and SAP S/4HANA | WP1 |
| F5 | What FUTURA Smart can show from an external check | Later |
| F6 | The requisition app the purchasers use can show the readiness details and take the justification | WP1 |
| F7 | The e-mail trigger fires for every message over a test period | WP2 |
| F8 | Text is extracted from the attachment types of the sample e-mails | WP2 |
| F9 | A draft can be placed in the mailbox as a reply, in both languages, with a label | WP2 |
| F10 | On the reference set: share recognised, classified and answerable from approved knowledge | WP2 |
| F11 | The readiness view appears as an app in the SAP Fiori launchpad of SAP S/4HANA with the launchpad's sign-on, and the requisition warning opens it for its supplier and product group | WP1 |
| F12 | A decision card reaches a representative in Teams or Outlook, and the decision returns to the service bound to that person | WP1 |
| F13 | A call from Microsoft 365 reaches the core service on behalf of the user, by one of the paths of section 12.3 | Assistant, decision card |
| F15 | The same person is recognised as one user in Microsoft Entra ID, SAP Cloud Identity Services, SAP BTP and SAP S/4HANA, by one agreed identifier | All |
| F14 | The requisition call meets the response time target on the customer's network | WP1 |

## 16. Acceptance of the first step

| Area | Criterion |
|---|---|
| Rules | At least 95 % of the results on an agreed test set match what the tab owners expect |
| Completeness | Every qualification in the pilot shows full coverage or a recorded exception |
| Exceptions | Every exception carries function, person, date, reason and review date |
| Requisition | The warning appears for every test gap, never blocks, and the justification is recorded |
| Consistency | The same case gives the same status, requirements and rule version in every channel |
| Users | Pilot purchasers and function representatives confirm that they needed no new workplace |

For WP2: section 8.3.

## 17. Risks and open points

| ID | Risk | Effect | Response |
|---|---|---|---|
| R1 | The owners do not clean and sign off the pilot tabs in time | No rules, no start | Named as a condition; small pilot scope; support for the owners |
| R2 | The workbook's conditions resist structuring | Many rows need manual rules | F1; flag and condition definitions first |
| R3 | The solution shows gaps but SAP Ariba SLP still lets a supplier become qualified | The customer's "control" is weaker than expected | Stated openly; measure "full coverage or recorded exception"; the customer may re-enable mandatory defaults in SAP Ariba SLP |
| R4 | Purchasers qualify in SAP Ariba SLP and see readiness in SAP S/4HANA | Journey A is not used at the moment of qualification | The view links to the supplier in SAP Ariba SLP; the requisition warning catches what was missed; usage is measured in the pilot |
| R5 | The Microsoft 365 answers are late | No decision card, no assistant, no WP2 | Decision on the decision screen of the core service first (section 14) |
| R6 | Representatives do not act on requests | Requests stay pending; purchasers continue with justifications | Reminders; list for the SLM process owner; measured |
| R7 | The requisition call is slow or the warning is not displayed | The second control is unreliable | F2, F14; copied result as fallback |
| R8 | The customer's own display and this result disagree | Confusion in the requisition | Decide the option of section 7.7 early |
| R9 | Warnings are ignored because there are too many | The control has no effect | Small pilot; measure warnings against requests and justifications |
| R10 | The inquiry agent or the assistant overlaps with Dr. Clara or Ask Procurement | Duplicate investment | Boundary agreed before build |
| R11 | A reply contains a wrong statement | Damage to supplier relations | Grounding rule; buyer approval; measurement of edits |
| R12 | Personal data is processed before approval | Compliance breach | Test data until the assessment is done |

The open points O1 to O17 of the intent description apply. Those that decide architecture: O1 (what "control" can mean), O3 (exceptions at contract and order level; evidence in SAP), O5 (relation to the customer's display), O7 (decision channel), O8 (one assistant), O12 and O13 (approvals, identity, integration pattern).

## 18. Decision register

### 18.1 Decisions of v0.3

| ID | Decision in v0.3 | Now |
|---|---|---|
| N1 | The workbook is the rule source, imported as versions | Kept, with normalisation, review and sign-off per tab before use |
| N2 | Readiness is computed for the purchasing context | Changed. Computed for supplier, product group, operating company and country when the supplier is qualified; the requisition is the second context |
| N3 | Results are computed ahead and copied to SAP S/4HANA | Changed. The requisition calls the service directly; the copied result is the fallback |
| N4 | Warn, never block; a failed check is shown | Kept |
| N5 | Warning and details appear in the purchasing document; no new application | Changed. Journey A needs a readiness view; it is an app in the SAP Fiori launchpad of SAP S/4HANA |
| N6 | Exceptions per gap and document | Changed. Per supplier, product group, operating company and requirement, with a review date |
| N7 | A language model explains and drafts; it never determines a result | Kept, and widened: it also proposes rules, which a person approves |
| N8 | The inquiry agent runs in Microsoft 365 without SAP integration at first | Kept |
| N9 | No approved source, no drafted answer | Kept |
| N10 | The buyer sends the reply | Kept |
| N11 | WP3 is advisory | Kept |
| N12 | A feasibility gate precedes build | Changed. Conditions for starting, and the checks of the first step, replace a general gate |

### 18.2 New decisions

| ID | Decision | Reason |
|---|---|---|
| M1 | WP1 has two journeys: readiness at qualification as the main one, the requisition as the second control | The customer's problem lies at qualification |
| M2 | The second control sits at the purchase requisition | Decision of the project owner; earliest point in SAP S/4HANA; the customer's IT works there |
| M3 | One core service with one versioned interface; assistants reach it through a thin adapter | Identical results in every channel |
| M4 | The decision on an exception is not offered to agents | People decide |
| M5 | Functions decide in Teams or Outlook, without an SAP log-on | They do not work in SAP |
| M6 | One assistant for questions; Microsoft 365 Copilot proposed, the customer chooses | No third assistant |
| M7 | The status words Ready, Gap, Exception pending, Exception confirmed and Not checked are fixed for all channels | One vocabulary |
| M8 | Stages 1 and 2 of section 7.3 are conditions for starting | Rules cannot be better than the workbook |
| M9 | Nothing is written to SAP Ariba SLP; the justification is the only new data in SAP S/4HANA | Systems of record stay untouched |
| M11 | The readiness view lives in SAP S/4HANA, not in SAP Ariba SLP | Decision of the project owner; SAP Ariba SLP offers no documented way to embed it; the requisition is in the same launchpad |
| M12 | Authentication comes from Microsoft Entra ID; authorisation is decided on the SAP side, by role collections fed from Entra groups and by the approver directory | Section 12.3; recommended by Microsoft for SAP BTP |
| M10 | The purchase-to-pay, invoice, sourcing, contract and external workforce functions are not part of this architecture | The customer narrowed the scope |

## 19. References

- SAP Help: [Supplier Data API with Pagination](https://help.sap.com/doc/63527aca54584ec19ae53a5b28d4b8f1/cloud/en-US/6e56c0b1fd1c49eb8e87befeae6c4ff2.pdf)
- SAP Support: [Qualifications array missing from the Supplier Data API response (3748340)](https://userapps.support.sap.com/sap/support/knowledge/en/3748340)
- SAP Support: [Pagination with the Supplier Data API questionnaires endpoint (3684436)](https://userapps.support.sap.com/sap/support/knowledge/en/3684436)
- SAP Support: [Messages ignored in BAdIs ME_PROCESS_REQ_CUST, ME_PROCESS_PO_CUST and ME_PURCHDOC_POSTED (1709562)](https://userapps.support.sap.com/sap/support/knowledge/en/1709562)
- SAP Support: [BAdI Check of Purchase Requisition Item (3639973)](https://userapps.support.sap.com/sap/support/knowledge/en/3639973)
- SAP Architecture Center: [Microsoft Copilot Studio and the MCP gateway in SAP Integration Suite](https://architecture.learning.sap.com/docs/ref-arch/d2e34e)
- Microsoft Learn: [Using Microsoft Entra ID to secure access to SAP platforms and applications](https://learn.microsoft.com/en-us/entra/fundamentals/scenario-azure-first-sap-identity-integration)
- Microsoft Learn: [Configure SAP Cloud Identity Services for automatic user provisioning](https://learn.microsoft.com/en-us/entra/identity/saas-apps/sap-cloud-platform-identity-authentication-provisioning-tutorial)
- Microsoft Learn: [SAP OData connector: Microsoft Entra ID with Azure API Management](https://learn.microsoft.com/en-us/power-platform/sap/connect/entra-id-apim-oauth)
- Microsoft Learn: [Copilot Studio with SAP BTP services: architecture](https://learn.microsoft.com/en-us/azure/sap/microsoft-ai/copilot-studio/architecture-business-technology-platform-api)
- SAP Architecture Center: [Non-SAP agent principal propagation](https://architecture.learning.sap.com/docs/ref-arch/07cfe4)
- SAP Community: [Principal propagation between Azure AD and an on-premise SAP system through SAP API Management](https://blogs.sap.com/2021/07/12/principal-propagation-between-azure-ad-and-an-on-premise-sap-system-through-sap-api-management/)
- Microsoft Learn: [Overview of adaptive cards for Microsoft Teams in Power Automate](https://learn.microsoft.com/power-automate/overview-adaptive-cards)
- Microsoft Learn: [Extend your agent with Model Context Protocol](https://learn.microsoft.com/en-us/microsoft-copilot-studio/agent-extend-action-mcp)
- Microsoft: [Model Context Protocol is now generally available in Microsoft Copilot Studio](https://www.microsoft.com/en-us/microsoft-copilot/blog/copilot-studio/model-context-protocol-mcp-is-now-generally-available-in-microsoft-copilot-studio)
- Microsoft Learn: [Create autonomous agents triggered by events](https://learn.microsoft.com/en-gb/power-platform/release-plan/2024wave2/microsoft-copilot-studio/create-automated-copilots-triggered-events)
- Microsoft Learn: [Problem with triggers in Copilot Studio (community question)](https://learn.microsoft.com/en-us/answers/questions/5833512/problem-with-triggers-in-copilot-studio)
