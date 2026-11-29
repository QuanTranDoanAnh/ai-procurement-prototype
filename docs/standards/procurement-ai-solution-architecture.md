# AI in Procurement, Supplier Lifecycle Wave: Solution Architecture

Draft v0.3 · 29 November 2026 · Status: for review

This version replaces v0.2, *AI Workspace for Supplier Evaluation: Solution Architecture and Component Structure*. It follows the *Customer Intent Description* (v0.1) and version 2 of the prototype brief. Section 16 lists what was kept, deferred and removed from v0.2.

## 1. Summary

The customer wants two things first: that gaps in a supplier's qualification are visible when a purchase is decided, and that buyers no longer answer routine supplier questions by hand. The architecture serves these with two small services that work inside the systems the customer already uses.

- **Qualification readiness (WP1).** A thin service on SAP Business Technology Platform (SAP BTP) holds the customer's qualification rules, compares what a purchase requires with what the supplier holds in SAP Ariba Supplier Lifecycle and Performance (SLP), and gives the result to SAP S/4HANA. The purchaser sees a warning in the purchase order, can continue, and can request an exception that the responsible function confirms in a recorded step.
- **Supplier inquiry (WP2).** An agent in the customer's Microsoft 365 tenant is triggered by a supplier's e-mail, classifies it, reads attachments, finds the answer in approved knowledge and prepares a draft reply. A buyer approves and sends it, or routes the inquiry.
- **Supplier performance (WP3).** Advisory work only in this wave. No component is built.

Five points characterise the design:

- **Rules decide, AI assists.** The readiness result comes from rules. A language model explains results, classifies messages and drafts text. It never produces a result that a control depends on.
- **Warn, do not block.** No transaction is stopped. If the readiness service cannot be reached, the order is saved and the purchaser is told that the check did not run.
- **No new workplace.** The purchaser stays in the purchase order, the buyer in Outlook. The solution adds no review application and no second inbox for them.
- **A person approves what leaves or changes.** An exception needs a confirmation by the function; a reply is sent by the buyer.
- **Target architecture and first increment are separate.** This document describes the target and marks what the first increment contains. A feasibility gate with ten checks (section 14) comes before build, because several integration points are not yet confirmed.

## 2. Scope

### 2.1 Work packages

| Work package | Content in this wave | First increment |
|---|---|---|
| WP0 Foundation | SAP BTP subaccount set-up, SAP Integration Suite configuration for the SAP-side calls, sign-on, audit, monitoring, feasibility gate | Only what WP1 and WP2 need |
| WP1 Qualification readiness | Rule store, readiness check, state reader for SAP Ariba SLP, warning in SAP S/4HANA, exception register, explanation | Two or three representative product groups, a test extract of the rule workbook, purchase order as decision point |
| WP2 Supplier inquiry | E-mail trigger, classification, attachment reading, retrieval from approved knowledge, draft in German and English, approval, routing, log | One mailbox, topics taken from the customer's sample e-mails, no SAP lookup |
| WP3 Supplier performance | Process, roles, indicators, data readiness, fit-gap against SAP Ariba NextGen Performance, plan | Advisory deliverables |

### 2.2 Out of scope in this wave

- AI scoring of onboarding questionnaires, a review workspace, replacement of approvals in SAP Ariba, a four-eyes rule on scores.
- A hard block in any purchasing transaction.
- Changes to the customer's own display of qualification status in SAP S/4HANA purchase requisitions. The solution complements it.
- A performance evaluation engine, any change to SPM scorecards.
- Automatic sending of replies to suppliers.
- An assistant for employees who ask about a supplier's data. It remains a later shared capability (section 6.5).
- Purchase-to-pay, invoice, source-to-contract, contract and Fieldglass use cases of the customer's wider roadmap.

## 3. Landscape and constraints

| Area | Situation | Consequence for the design |
|---|---|---|
| SAP Ariba | Classic SAP Ariba with SLP: registration and qualification on questionnaires, including 20 modular questionnaires. The sourcing and contracting modules are no longer used. | SAP Ariba is the source of qualification state, read through its Open APIs. It is not where the purchasing decision is taken. |
| Purchasing decision | Award and purchase happen in FUTURA Smart or in SAP, depending on a value threshold | The warning belongs in SAP S/4HANA at the latest, and in FUTURA Smart if that is possible |
| Qualification rules | One Excel workbook, maintained by the SLM process owner, reviewed yearly and after structural changes | The workbook stays the rule source. The solution imports it; it does not replace it. |
| Existing display in SAP S/4HANA | The customer's IT is testing a qualification status in purchase requisitions, for the main questionnaires | The solution adds context and coverage and reuses what exists (open point O3) |
| Exceptions | Confirmed by e-mail today, by six functions: HSE, Human Rights, Quality, OT, Cyber, Data Protection | A register with a confirmation step replaces the e-mail |
| Supplier inquiries | Arrive by e-mail, also through SAP Business Network, Teams and SAP support; 13,000 to 15,000 suppliers | Recognition by content. E-mail first. |
| Knowledge | SharePoint, general Q&A material, Dr. Clara (internal procurement document agent), Ask Procurement (Copilot agent) | The inquiry agent uses approved content and must not duplicate the existing agents |
| Supplier performance | No defined process, no structured data; SAP Ariba NextGen Performance in proof of concept; preferred supplier process in test | Nothing is built before the customer has decided process and tool |
| FUTURA Smart | Third-party add-on on the SAP NetWeaver stack of SAP S/4HANA | Interfaces and extension options are unknown (open point O2) |
| SAP BTP, SAP Joule, Microsoft Copilot | BTP Enterprise Agreement, Joule entitlement with AI Units, Copilot in use | Platform services and channels are available in principle; details in section 13 |
| SAP S/4HANA deployment | Not yet confirmed: on-premise, private cloud or public cloud | Decides which enhancement technique carries the warning (section 9.2) |
| Market | Germany | Processing of e-mail content and retention periods need the customer's data-protection review |

## 4. Architecture principles

The first seven are the customer's principles from the intent description. The others are technical.

1. **Rules decide, AI assists.** A control result is computed by rules from versioned rule data. Model output is explanation, classification or draft, and is marked as such.
2. **People stay accountable.** A named person confirms each exception and sends each reply.
3. **Warn, do not block.** The solution never prevents saving. A failed check is reported, not hidden.
4. **Work where the user already works.** Results appear in SAP S/4HANA, Outlook and, later, SAP Joule.
5. **Proactive before reactive.** Readiness is computed when rules or qualification state change, not only when an order is saved.
6. **Complement existing initiatives.** The customer's status display, Dr. Clara, Ask Procurement and SAP Ariba NextGen Performance are reused or left alone.
7. **Start simple.** The first increment has no integration that the two use cases do not need.
8. **Systems of record stay where they are.** The solution keeps dated copies for speed and evidence, never a competing master.
9. **Every result can be reproduced.** A readiness result links to the rule version and the state it was computed from. A sent reply links to the message, the sources and the approver.
10. **Supplier-provided content is untrusted input.** Text in e-mails, attachments and questionnaires is data. It is never treated as an instruction to an agent.
11. **Governed integration.** Calls between the SAP BTP service and other systems pass through the customer's SAP Integration Suite.
12. **Each use case runs on the platform where its work happens.** Readiness on the SAP side, inquiry on the Microsoft side. They are connected only when a use case needs both.

## 5. Solution overview

<!-- diagram:target-overview -->
```mermaid
flowchart TB
  PO["SAP S/4HANA purchase order: warning, readiness, exception"]
  JO["SAP Joule: explanation (later)"]
  CPI1["SAP Integration Suite"]
  subgraph BTP["SAP BTP: qualification readiness service"]
    RS["Rule store"]
    RC["Readiness check"]
    ER["Exception register"]
    EX["Explanation (generative AI hub)"]
    QS["Qualification state copy"]
    AU["Audit store"]
  end
  CPI2["SAP Integration Suite"]
  AR["SAP Ariba SLP"]
  S4["SAP S/4HANA"]
  FS["FUTURA Smart (open)"]
  PO --> CPI1 --> RC
  JO -.-> CPI1
  RC --> CPI2
  CPI2 --> AR
  CPI2 --> S4
  CPI2 -.-> FS
  subgraph M365["Microsoft 365 tenant"]
    IA["Supplier inquiry agent (Copilot Studio)"]
    KN["Approved knowledge: SharePoint, Q&A"]
    BU["Buyer in Outlook: approves, sends or routes"]
  end
  ML["Supplier e-mail in Outlook"] --> IA
  IA --> KN
  IA --> BU
  IA -.-> CPI1
```

*Figure 1. Target architecture. Solid elements are part of the first increment. Dashed elements are later or open.*

The two halves are deliberately independent in the first increment. The readiness service has no Microsoft dependency. The inquiry agent has no SAP dependency. The dashed link is the later step in which the inquiry agent looks up supplier status through the SAP side.

| Layer | First increment | Target |
|---|---|---|
| Channels | Purchase order in SAP S/4HANA; Outlook | Plus SAP Joule for explanation in context; FUTURA Smart if it can show a warning; further inquiry channels |
| Services | Qualification readiness service; supplier inquiry agent | Plus supplier information service for status lookups; performance components after the customer's decision |
| Integration | SAP Integration Suite for SAP Ariba and SAP S/4HANA | Plus agent protocols (A2A, MCP) where a channel needs them |
| Sources | SAP Ariba SLP, rule workbook, SAP S/4HANA; SharePoint knowledge | Plus FUTURA Smart, Dr. Clara, compliance data in the SAP back end |

## 6. Component structure

### 6.1 Channels

| Channel | User | What it shows | Technique |
|---|---|---|---|
| Purchase order in SAP S/4HANA | Purchaser | Warning with the number of gaps; readiness details; request for an exception | Standard enhancement of purchase order processing and of the purchase order app (section 9.2) |
| Task for the function | Representative of HSE, Human Rights, Quality, OT, Cyber or Data Protection | Exception request with context; confirm or reject with comment | To be decided: a task in the inbox the functions already use, or an approval in Teams or Outlook (open point O4) |
| Outlook | Buyer | Draft reply, classification, sources, routing proposal | Draft in the mailbox, prepared by the inquiry agent |
| SAP Joule (later) | Purchaser | Explanation of a gap in conversation, in the context of the order | Joule scenario that calls the readiness service |

### 6.2 Qualification readiness service (WP1)

One CAP application on SAP BTP, Cloud Foundry, with SAP HANA Cloud.

| Component | Responsibility | Type |
|---|---|---|
| Rule store | Holds imported versions of the rule workbook: for each product group, region and business context, the required questionnaires and qualifications and the function that owns each | Data, versioned |
| Workbook import | Validates and loads a new version of the workbook; reports differences to the active version and rows it cannot interpret; shows which results would change; activates a version only after the SLM process owner confirms | Rules |
| Qualification state | Dated copy of each supplier's registration, qualification and questionnaire state from SAP Ariba SLP, including modular questionnaires | Data |
| State reader | Reads SAP Ariba SLP on a schedule and on demand | Integration |
| Readiness check | For a supplier and a purchasing context, lists required against actual and names each gap: missing, in progress, expired or denied | Rules, deterministic, tested |
| Readiness result | Stored result per supplier and product group, recomputed when rules or state change; replicated to SAP S/4HANA | Data |
| Exception register | Request, confirmation or rejection, condition, validity, the purchasing document it belongs to | Rules and data |
| Explanation | Puts a result into plain language and drafts the justification of an exception request, from the result and the rule only | Language model through the generative AI hub |
| Audit store | Every check, warning shown, request, decision and import, append-only | Data |
| Administration screen | For the SLM process owner: rule versions, import report, readiness overview, exception list | SAP Fiori elements app |

The administration screen is the only new screen, and it is for the owner of the rules, not for purchasers.

### 6.3 Extension in SAP S/4HANA (WP1)

| Element | Responsibility |
|---|---|
| Local copy of the readiness result | A small table with supplier, product group, region, result, number of gaps and time of computation, filled by replication |
| Check at save | Reads the local copy and issues a warning message. It makes no remote call, so that saving does not depend on another system. |
| Readiness section in the purchase order app | Shows the requirement list and the exception state by calling the readiness service when the user opens the section |
| Exception request | Sends the request with the purchasing document as reference |

Reading a local copy at save keeps the transaction fast and independent. The details are fetched only when the user asks for them.

### 6.4 Supplier inquiry agent (WP2)

One agent in Microsoft Copilot Studio in the customer's tenant.

| Component | Responsibility | Type |
|---|---|---|
| Trigger | Starts the agent when a message arrives in the monitored mailbox | Event trigger on the mailbox |
| Recognition | Decides whether the message is a supplier inquiry, from its content | Language model |
| Attachment reading | Extracts text from PDF, Word, Excel and PowerPoint attachments | Document extraction |
| Classification | Topic, language, and responsibility: the customer, SAP Business Network, or the supplier itself | Language model with a fixed list of classes |
| Retrieval | Finds passages in approved knowledge only | Knowledge sources of the agent |
| Grounding rule | If no approved passage answers the question, no answer is drafted | Rule |
| Draft | Reply on the standard template, in the language of the inquiry, with the buyer contact line | Language model |
| Presentation | Places the draft, the classification and the sources where the buyer works | Draft in the mailbox |
| Routing | Proposes the next resolver along the chain: buyer, key user of the operating company, central administration, IT ticket | Rule table |
| Log | Message reference, classification, sources, draft, final text, approver, routing | List in the tenant |

The buyer approves by sending the draft from Outlook. That keeps the human step in the tool the buyer already uses and needs no approval screen.

### 6.5 Deferred components

Designed in v0.2 and kept as candidates for later stages. None is built in this wave.

| Component | Why deferred | When it returns |
|---|---|---|
| Supplier information layer: supplier identity across systems, owner per attribute, metric catalogue | Not needed by either first use case. WP1 needs only the mapping between the SAP Ariba supplier and the SAP S/4HANA supplier number. | When inquiries need supplier status, or an employee assistant is wanted |
| Agent access layer with A2A, MCP and REST | No external agent calls the SAP side in the first increment | With SAP Joule as a channel, or with the status lookup for inquiries |
| Action service with a catalogue of agent actions | The two actions of this wave (request exception, send reply) are part of their own flows | When further actions are requested |
| Review workspace, scoring, case state machine | Not requested | Only if the customer asks for assisted assessment after WP3 |
| Performance evaluation components | Process and tool decision pending | After WP3 and the decision on SAP Ariba NextGen Performance |

## 7. WP1 design: qualification readiness

### 7.1 Flow

| Step | What happens | Where |
|---|---|---|
| 1 | The SLM process owner uploads a new version of the workbook; the import validates it; the owner activates it | Administration screen |
| 2 | The state reader refreshes the qualification state from SAP Ariba SLP | Readiness service |
| 3 | The readiness check recomputes results for affected suppliers and product groups and replicates them | Readiness service to SAP S/4HANA |
| 4 | A purchaser creates or changes a purchase order. On save, the local copy is read for the supplier and the product group of each item. | SAP S/4HANA |
| 5 | If there is a gap, a warning names the number of gaps and that the order can be saved | SAP S/4HANA |
| 6 | The purchaser opens the readiness section: required against actual, source and time, explanation | SAP S/4HANA, calling the readiness service |
| 7 | The purchaser requests an exception for a gap; the justification is drafted and can be edited | SAP S/4HANA, calling the readiness service |
| 8 | The function confirms or rejects, with comment and condition | Task channel |
| 9 | The result is recorded and shown in the order | Readiness service and SAP S/4HANA |

Steps 1 to 3 run ahead of any purchase. This is what makes the check proactive and keeps step 4 free of remote calls.

### 7.2 Rule model

| Element | Content |
|---|---|
| Rule | Product group, region, business context → required item, owning function, and whether a modular questionnaire or a qualification is meant |
| Rule version | Workbook file, import time, activated by, valid from |
| Purchasing context | Supplier, product group of the item, region or plant, document type and value |
| Result per required item | Met; missing; in progress; expired; denied; covered by a confirmed exception |
| Result per context | Complete; gaps (with number); complete with exceptions |

The mapping between the product groups of the workbook and the material groups of SAP S/4HANA, and between the workbook's questionnaire names and the questionnaires in SAP Ariba SLP, is master data of the rule store. Its quality decides the quality of every result (risk R2).

### 7.3 Exception lifecycle

Requested → Confirmed or Rejected. A confirmed exception has a scope (the purchasing document) and may carry a condition and an end date. Withdrawn applies when the purchaser cancels the request or the gap closes.

| Rule | Behaviour |
|---|---|
| Who confirms | A member of the function that owns the required item. The requester cannot confirm their own request. |
| After rejection | The order can still be saved; the rejection stays visible on the order and in the record. To be confirmed by the customer (open point O4). |
| Evidence | Request text, confirmation comment, condition, persons and times; optional attachment |
| No silent expiry | When an exception ends or its qualification gap closes, the result is recomputed and the order shows the new state |

### 7.4 Behaviour when something fails

| Failure | Behaviour |
|---|---|
| Local copy missing or older than the agreed age | Order is saved. Message: the qualification check could not be completed; time of the last result. |
| Readiness service not reachable when the section is opened | The section shows the last replicated result and says that details are unavailable |
| Supplier or product group cannot be mapped | Result "not determined", shown as a warning, listed for the SLM process owner |
| Explanation not available | Result and requirement list are shown without the explanation text |

### 7.5 Relation to the customer's own status display

Three options, to be decided with the customer's IT (open point O3):

| Option | Meaning | Assessment |
|---|---|---|
| Extend | The customer's field stays; the readiness section and warning are added beside it | Least dependency; recommended for the first increment |
| Feed | The customer's field is filled from the readiness result | One source of truth; needs agreement on semantics |
| Beside | Requisition keeps the customer's display; the purchase order gets the readiness check | Clean split by document, but two views of similar data |

### 7.6 Where AI is used in WP1

| Use | Input | Safeguard |
|---|---|---|
| Explanation of a result | The computed result and the rule text | The text may only restate the result; it is shown with the AI notice next to the rule-based table |
| Draft of an exception justification | The gap, the order context, the purchaser's note | Editable; sent only after the purchaser confirms |
| Help with workbook import | Rows the validator cannot interpret | Suggestion to the SLM process owner; never activated automatically |

## 8. WP2 design: supplier inquiry

### 8.1 Flow

| Step | What happens |
|---|---|
| 1 | A message arrives in the monitored mailbox and triggers the agent |
| 2 | The agent decides whether it is a supplier inquiry. If not, it does nothing and records that. |
| 3 | It reads supported attachments |
| 4 | It classifies topic, language and responsibility |
| 5 | It searches approved knowledge |
| 6 | With an approved answer: it drafts the reply on the template. Without: it drafts a holding reply and a routing proposal with a summary. |
| 7 | The buyer finds the draft with classification and sources, edits it, and sends it or routes the inquiry |
| 8 | The log records the outcome |

### 8.2 Design decisions

| Topic | Decision | Reason |
|---|---|---|
| Platform | Microsoft Copilot Studio in the customer's tenant, with an event trigger on the mailbox | The customer asked to explore Outlook and its existing Copilot; the knowledge is in SharePoint |
| SAP data | None in the first increment | The customer judged it too complex for the first step |
| Sending | By the buyer, from the draft | Draft-and-approve is the accepted model |
| Recognition | By content | Sender domains cannot be relied on |
| Languages | German and English; reply in the language of the inquiry | Stated minimum |
| Knowledge | Only sources the customer has approved for answers to suppliers | A wrong answer to a supplier is worse than a routed one |
| Existing agents | Reuse of Dr. Clara's content and the boundary to Ask Procurement are settled before build | Avoids a third procurement assistant (open point O6) |
| Mailbox | Shared or personal mailbox to be decided | Decides trigger, permissions and licensing (open point O5) |

### 8.3 Safeguards

- The content of a message and its attachments is untrusted. The agent's instructions tell it to ignore instructions found there, and the agent has no tool that sends, forwards or deletes without the buyer.
- A draft is addressed only to the original sender. The agent cannot add recipients.
- Personal data in messages is processed in the customer's tenant under the customer's data-protection rules. The log holds references and classifications; how much message text it keeps is a customer decision.
- The share of drafts sent unchanged, edited or discarded is measured per topic, to find weak knowledge.

### 8.4 Later steps

| Step | Adds | Needs |
|---|---|---|
| Supplier status in answers | Registration and qualification state, order and invoice status | The supplier information service on the SAP side, called through SAP Integration Suite with the buyer's identity |
| Further channels | SAP Business Network messages, Teams | Access to those channels |
| Ticket creation | Routing into the IT service tool | An interface to that tool |
| Partial automation | Sending without approval for topics with a proven record | A customer decision based on the measured results |

## 9. Integration design

### 9.1 SAP Ariba

| Need | Interface | Notes |
|---|---|---|
| Registration and qualification status per supplier, with commodity and region | Supplier Data API with Pagination | A support note from SAP reports that the qualification details can be missing from the response in a realm, depending on its configuration. To be verified on the customer's realm (check F3). |
| Questionnaires per supplier, including modular questionnaires, with status and dates | Supplier Data API with Pagination, questionnaires | |
| Certificates with expiry | Supplier Data API with Pagination, certificates | If the workbook requires certificates |

Read access only. The External Approval API, write-back to questionnaires and the reporting API of v0.2 are not used.

### 9.2 SAP S/4HANA

The enhancement technique depends on the deployment (assumption A6).

| Need | On-premise or private cloud | Public cloud |
|---|---|---|
| Warning when a purchase order is saved | Enhancement of purchase order processing, for example the BAdI ME_PROCESS_PO_CUST | Released BAdIs for the purchase order check, for example Check of Purchase Order Before Saving |
| Readiness section in the purchase order app | Extension of the SAP Fiori app, or a custom tab in the classic transaction | Extension of the SAP Fiori app |
| Local copy of the readiness result | Custom table, filled through an inbound interface | Custom business object, filled through its API |
| Reading order context and compliance data | Standard OData services | Released APIs |

A support note from SAP reports that warning messages issued from the classic purchase order BAdIs are not always shown in the message log. Whether a warning is reliably displayed, in the classic transaction and in the SAP Fiori app, is feasibility check F2.

Replication of the result runs from the readiness service through SAP Integration Suite, with Cloud Connector where the system is not reachable from the internet.

### 9.3 FUTURA Smart

Not designed. The customer wants the warning where the award is decided, which above a threshold is FUTURA Smart. Whether FUTURA Smart can show a warning from an external source, read the replicated result from SAP S/4HANA, or cannot be extended, has to be asked of its vendor (open point O2, feasibility check F5). Until then the SAP S/4HANA warning is the control "at the latest", as the customer put it.

### 9.4 Microsoft 365

| Need | Capability |
|---|---|
| Start on a new message | Event trigger of Copilot Studio on the mailbox (new e-mail, also for a shared mailbox) |
| Read message and attachments | Outlook connector; document extraction for Office and PDF files |
| Approved knowledge | Knowledge sources on SharePoint |
| Draft in the mailbox | Outlook connector |
| Log | A list or table in the tenant |

Reports from users of Copilot Studio describe e-mail triggers that do not fire every time. Reliability of the trigger on the customer's mailbox is feasibility check F7.

### 9.5 Generative AI hub

Used by the readiness service for explanation and drafting. Models are consumed through the generative AI hub in SAP AI Core; model and region must match the customer's data policy. The inquiry agent uses the models of Copilot Studio in the customer's tenant.

### 9.6 SAP Integration Suite

| Direction | Traffic | Capability |
|---|---|---|
| Outbound from the readiness service | SAP Ariba Open APIs | API Management |
| Outbound from the readiness service | Replication to SAP S/4HANA; reading order context | Cloud Integration or API Management, with Cloud Connector where needed |
| Inbound to the readiness service | Calls from the SAP S/4HANA extension | API Management |
| Later | Calls from SAP Joule and from the inquiry agent | A2A connectivity or MCP gateway, subject to their availability in the customer's tenant |

The administration screen calling its own service, and the service's bindings to platform services, are not routed through SAP Integration Suite.

## 10. Data model

| Object | Content | Kept in |
|---|---|---|
| Rule version, rule | Section 7.2 | Rule store |
| Mapping | Workbook product group to SAP S/4HANA material group; workbook item to SAP Ariba questionnaire; SAP Ariba supplier to SAP S/4HANA supplier number | Rule store |
| Qualification state | Supplier, item, status, dates, time read | Readiness service |
| Readiness result | Supplier, product group, region, result, gaps, rule version, state time | Readiness service; copy in SAP S/4HANA |
| Exception | Purchasing document, supplier, required item, requester, justification, function, decision, condition, validity | Exception register |
| Audit entry | Event, object, person or job, time, rule version | Audit store |
| Inquiry log entry | Message reference, classification, sources, draft, final text, approver, routing | Microsoft 365 tenant |

## 11. Security, identity and data protection

| Topic | Design |
|---|---|
| Sign-on | SAP Cloud Identity Services, federated with the customer's corporate identity provider, for the administration screen and for calls from SAP S/4HANA |
| Who may see readiness | Anyone who may display the purchase order. The result holds no questionnaire content. |
| Who may request an exception | Anyone who may change the purchase order |
| Who may confirm | Members of the owning function, maintained as groups; never the requester |
| Rule maintenance | SLM process owner only; import and activation are separate steps and both are recorded |
| SAP Ariba access | One technical application with read scope; credentials held in SAP Integration Suite |
| Calls from SAP S/4HANA | With the user's identity where the deployment supports principal propagation; otherwise a technical user with the acting user passed and recorded (open point O8) |
| Inquiry agent | Runs with the permissions of the monitored mailbox and of the knowledge sources; no access to SAP systems in the first increment |
| Untrusted content | Section 8.3; the same rule applies to questionnaire text if it is ever shown |
| Data protection | E-mail content and names of employees in exception records are personal data. Legal basis, information of the works council and retention periods are the customer's decisions (assumption A9). |
| Retention | Exception and audit records: period to be set by the customer; seven years is proposed as a starting point for discussion. This is not legal advice. |

## 12. Qualities and cost drivers

| Quality | Approach |
|---|---|
| Reproducibility | Every result carries rule version and state time; every reply its sources and approver |
| Availability of purchasing | No remote call at save; fail-open with a visible message |
| Freshness | Scheduled refresh from SAP Ariba plus refresh on demand when the readiness section is opened; the age of the data is always shown |
| Testability | The readiness check is pure rule code with test cases from the workbook |
| Observability | Import reports, replication status, unmapped suppliers and product groups, trigger failures, draft outcomes |
| Languages | German and English |

Run-cost drivers:

- **Platform.** SAP HANA Cloud and the application runtime for a small service.
- **Model tokens on SAP BTP.** Only for explanations and justification drafts, on request of a user. Low compared with v0.2, which scored every questionnaire.
- **SAP Integration Suite.** Calls for refresh and replication.
- **Copilot Studio.** Consumption per processed message, driven by the volume of the mailbox and the size of attachments. To be estimated from the customer's sample period.
- **AI Units.** Only if SAP Joule becomes a channel or premium SAP AI services are added.

## 13. Delivery structure

| Stage | Content | Result |
|---|---|---|
| 0. Feasibility gate | The ten checks of section 14, on the customer's test systems | Go, adjust or stop per work package |
| 1. WP1 first increment | Rule store and import for a test extract; state reader; readiness check; replication; warning and readiness section in the purchase order; exception register with one task channel | Readiness for two or three product groups |
| 2. WP2 first increment | Agent on one mailbox; topics from sample e-mails; German and English; attachment reading; draft and approve; routing; log | Measured draft quality on real inquiries |
| 3. WP3 advisory | Process, roles, indicators, data readiness, fit-gap, plan | Decision basis for the customer |
| 4. Scale-up | Full workbook and all product groups; FUTURA Smart; SAP Joule; supplier status for inquiries; further channels | Planned after stages 1 to 3 |

Stages 1 to 3 can run in parallel. They share only the foundation.

## 14. Assumptions and feasibility checks

### 14.1 Assumptions

| ID | Assumption |
|---|---|
| A1 | The customer provides a test extract of the rule workbook and names the product groups for the first increment. |
| A2 | The workbook can be interpreted as rules with reasonable effort: its structure is regular, or the SLM process owner agrees to a template. |
| A3 | Product groups of the workbook can be mapped to material groups of SAP S/4HANA, and its questionnaire names to questionnaires in SAP Ariba SLP. |
| A4 | Suppliers in SAP Ariba carry the SAP S/4HANA supplier number, or another reliable key exists. |
| A5 | The Supplier Data API with Pagination is enabled for the realm and returns qualification details and modular questionnaires with status. |
| A6 | The customer confirms the deployment of SAP S/4HANA and permits the enhancements of section 9.2. |
| A7 | SAP AI Core with the generative AI hub is entitled in the customer's subaccount, with a model in a region the customer's data policy allows. |
| A8 | The customer provides the Copilot Studio environment, the licences, the mailbox and the approved knowledge sources. |
| A9 | The customer's data-protection function and, where needed, the works council agree to the processing of supplier e-mails and of exception records. |
| A10 | The customer's SAP Integration Suite has API Management and Cloud Integration with capacity for the added calls. |
| A11 | The six functions name the people who confirm exceptions and accept a recorded step in place of e-mail. |
| A12 | The customer accepts an advisory first phase for supplier performance. |

### 14.2 Feasibility checks

| No. | Check | Affects |
|---|---|---|
| F1 | A sample of the workbook loads into the rule model; share of rows that need manual interpretation | WP1 |
| F2 | A warning from the purchase order enhancement is shown reliably in the transaction and in the SAP Fiori app, and does not prevent saving | WP1 |
| F3 | The Supplier Data API returns, for test suppliers, qualification by commodity and region and every modular questionnaire with its status | WP1 |
| F4 | Share of suppliers and product groups that map across the workbook, SAP Ariba and SAP S/4HANA | WP1 |
| F5 | What FUTURA Smart can show from an external check, according to its vendor | WP1 |
| F6 | The readiness section can be added to the purchase order app the purchasers use | WP1 |
| F7 | The e-mail trigger fires for every message on the customer's mailbox over a test period | WP2 |
| F8 | Text is extracted from PDF, Word, Excel and PowerPoint attachments of the sample e-mails | WP2 |
| F9 | A draft can be placed in the mailbox as a reply to the original message, in both languages | WP2 |
| F10 | On the sample e-mails: share recognised correctly, share classified correctly, share with an approved answer | WP2 |

## 15. Risks and open points

### 15.1 Risks

| ID | Risk | Effect | Response |
|---|---|---|---|
| R1 | The workbook is less regular than assumed | Import needs interpretation; results are disputed | F1 before build; template agreed with the SLM process owner |
| R2 | Mappings between product groups, questionnaires and suppliers are incomplete | "Not determined" results; loss of trust | F4; unmapped items listed for the owner; coverage reported |
| R3 | Warnings are ignored because there are too many | The control has no effect | Start with few product groups; measure warnings against exceptions requested |
| R4 | The customer's own status display and the readiness result disagree | Confusion at the decision point | Decide the option of section 7.5 early |
| R5 | FUTURA Smart cannot show a warning | Awards above the threshold get the warning only at order creation | Stated openly; SAP S/4HANA remains the latest control |
| R6 | Approved knowledge is thin or outdated | Many inquiries are routed instead of answered | F10; knowledge gaps reported per topic to the content owners |
| R7 | The e-mail trigger is not reliable | Inquiries without a draft | F7; a scheduled sweep of unprocessed messages as fallback |
| R8 | The inquiry agent overlaps with Ask Procurement or Dr. Clara | Duplicate investment, user confusion | Boundary agreed before build (open point O6) |
| R9 | A reply contains a wrong statement | Damage to supplier relations | Grounding rule; buyer approval; measurement of edits |
| R10 | NextGen Performance changes the role of SLP data | Rework in WP1 integration | SAP Ariba access isolated in the state reader |

### 15.2 Open points

The open points O1 to O9 of the intent description apply unchanged. The ones that decide architecture are O2 (FUTURA Smart), O3 (relation to the customer's status display), O4 (exception confirmation), O5 (mailbox and licensing), O6 (existing agents) and O8 (integration and identity preconditions).

## 16. Decision register

### 16.1 Decisions of v0.2

| ID | Decision in v0.2 | Now |
|---|---|---|
| D1 | Build side by side on SAP BTP | Kept, reduced to one thin service |
| D2 | Scoring core in CAP with the generative AI hub | Changed. No scoring. The generative AI hub is used for explanation and drafts. |
| D3 | Fixed state machine per evaluation case | Removed. A small lifecycle for exceptions replaces it. |
| D4 | Rules for quantitative criteria, model for qualitative | Kept as principle and widened: rules decide, AI assists |
| D5 | Bulk acceptance and flags | Removed |
| D6 | Four-eyes rule on score changes | Removed. An option to raise with the customer if assisted assessment is ever wanted. |
| D7 | Write-back under the reviewer's identity through the External Approval API | Removed. No approval is taken over from SAP Ariba. |
| D8 to D12 | Approval steps, claim and lock, delegation, policy against decisions in SAP Ariba, linked cases | Removed |
| D13 | Append-only audit store, seven years | Kept, smaller; retention to be set by the customer |
| D14, D15 | Performance evaluation on internal questionnaires, SPM frozen, internal survey | Withdrawn. WP3 is advisory; the design is a candidate only. |
| D16 | Suppliers do not see evaluation results | No longer applies |
| D17 | Agent access layer with A2A, MCP and REST | Deferred to the target architecture |
| D18 | Supplier information layer | Deferred. Only the supplier key mapping is needed now. |
| D19 | Principal propagation for SAP S/4HANA and FUTURA Smart | Kept for SAP S/4HANA, subject to O8 |
| D20 | Direct connection for Copilot | No longer applies in the first increment; revisit with the status lookup |
| D21 | SAP Joule for questions and short confirmed actions | Kept as a later channel for WP1 explanation |
| D22 | Agent prepares, user confirms, then execution | Kept as the pattern for the exception request and the reply. The Workspace agent as a component is removed. |
| D23, D24 | Agent actions in SAP Ariba; action catalogue in three channels | Removed from this wave |
| D25 | All traffic through SAP Integration Suite | Kept for the SAP side. The inquiry agent's first increment stays inside Microsoft 365. |

### 16.2 New decisions

| ID | Decision | Reason |
|---|---|---|
| N1 | The customer's workbook is the rule source; it is imported as versions and stays owned by the SLM process owner | The rules exist; the problem is applying them |
| N2 | Readiness is computed for the purchasing context, by rules | A supplier-level status hides product-group deviations |
| N3 | Results are computed ahead and replicated; saving an order reads a local copy | Purchasing must not depend on another system |
| N4 | Warn, never block; a failed check is shown as such | Customer decision |
| N5 | The warning and the details appear in the purchasing document; purchasers get no new application | Work where the user works |
| N6 | Exceptions are requested per gap and document, confirmed by the owning function, and recorded | Replaces confirmation by e-mail |
| N7 | In WP1 a language model explains and drafts; it never determines a result | Rules decide |
| N8 | The inquiry agent runs in the customer's Microsoft 365 tenant, triggered by e-mail, without SAP integration in the first increment | Customer preference and "start simple" |
| N9 | Without an approved source there is no drafted answer, only routing | Wrong answers to suppliers cost more than routed ones |
| N10 | The buyer sends the reply from the draft | Draft-and-approve |
| N11 | WP3 is advisory; nothing is built before the customer decides on process and on SAP Ariba NextGen Performance | Customer statement |
| N12 | A feasibility gate precedes build | Several integration behaviours are unconfirmed |

## 17. References

- SAP Help: [Supplier Data API with Pagination](https://help.sap.com/doc/63527aca54584ec19ae53a5b28d4b8f1/cloud/en-US/6e56c0b1fd1c49eb8e87befeae6c4ff2.pdf)
- SAP Support: [Qualifications array missing from the Supplier Data API response (3748340)](https://userapps.support.sap.com/sap/support/knowledge/en/3748340)
- SAP Support: [Pagination with the Supplier Data API questionnaires endpoint (3684436)](https://userapps.support.sap.com/sap/support/knowledge/en/3684436)
- SAP Support: [Messages ignored in BAdIs ME_PROCESS_REQ_CUST, ME_PROCESS_PO_CUST and ME_PURCHDOC_POSTED (1709562)](https://userapps.support.sap.com/sap/support/knowledge/en/1709562)
- SAP Support: [Purchase order checks with released BAdIs in SAP S/4HANA Cloud Public Edition (3468887)](https://userapps.support.sap.com/sap/support/knowledge/en/3468887)
- SAP Support: [BAdI Check of Purchase Requisition Item (3639973)](https://userapps.support.sap.com/sap/support/knowledge/en/3639973)
- SAP Architecture Center: [Integrating AI agents with Joule](https://architecture.learning.sap.com/docs/ref-arch/ae6821)
- SAP Architecture Center: [Microsoft Copilot Studio and the MCP gateway in SAP Integration Suite](https://architecture.learning.sap.com/docs/ref-arch/d2e34e)
- Microsoft Learn: [Create autonomous agents triggered by events](https://learn.microsoft.com/en-gb/power-platform/release-plan/2024wave2/microsoft-copilot-studio/create-automated-copilots-triggered-events)
- Microsoft Learn: [Make your agent autonomous in Copilot Studio](https://learn.microsoft.com/training/modules/autonomous-agents-online-workshop)
- Microsoft: [AutoReply agent pattern for Copilot Studio](https://microsoft.github.io/FastTrack/r/autoreply-agent/)
- Microsoft Learn: [Problem with triggers in Copilot Studio (community question)](https://learn.microsoft.com/en-us/answers/questions/5833512/problem-with-triggers-in-copilot-studio)
