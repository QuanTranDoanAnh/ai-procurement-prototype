# AI in Procurement, Supplier Lifecycle Wave: Customer Intent Description

Draft v0.1 · 29 November 2026 · Status: for validation with the customer

## 1. Purpose and basis

This document restates what the customer wants from agentic AI in procurement. It replaces the understanding behind the earlier solution documents (*Solution Architecture and Component Structure*, *User Journeys*, *UI Design Standards and Requirements*) and the prototype brief, which were built around an AI scoring workspace that the customer did not ask for.

It describes intent: the outcome wanted, the principles that bound it, and what is out of scope. It does not describe a solution.

| Basis | Nature |
|---|---|
| Validation review of the earlier solution documents against the customer's requirements | Secondary text, written from the customer Q&A log v0.5, the pain point overview and the first intent specification |
| Summary of the customer's requirements across procurement | Secondary text, same sources |

The author of this document has read these two texts only. The primary sources (Q&A log v0.5, pain point overview, process slides, e-mail thread) were not available. Statements here are therefore marked by how well they are supported: **confirmed** (the two texts report a direct customer statement), **interpreted** (a conclusion drawn in those texts), **open** (not yet answered by the customer). The Q&A log is reported to hold 39 questions of which 34 are still marked as sent; the intent below can change when they are answered.

## 2. The intent in one statement

The customer wants procurement to move from manual, reactive work that depends on what each person happens to know, to guided and proactive work. AI is to understand questions, documents and context; fixed rules are to protect procurement policy and data quality; people stay accountable for every decision. All of it must work inside the SAP and Microsoft systems the customer already uses, not in a new platform beside them.

Supplier Lifecycle Management is the first proving ground. Within it, two things are wanted now: that gaps in a supplier's qualification become visible at the moment a purchasing decision is made, and that buyers stop answering the same supplier questions by hand. Supplier performance needs a defined business process before any technology.

## 3. Why the customer wants this

| Situation today | Effect | Support |
|---|---|---|
| Users need detailed knowledge of processes, systems and where data lives to do routine work | Slow work, errors, dependence on a few people | Confirmed |
| Qualification rules exist in one Excel workbook, but applying them per product group is manual | A supplier can look "qualified" overall while the purchase at hand needs a different qualification | Confirmed |
| Qualification exceptions are confirmed by e-mail | No audit trail, no overview | Confirmed |
| Suppliers put repetitive questions directly to buyers and administrators | Constant interruption of buyers | Confirmed |
| Supplier performance has no standard process and no structured data; information sits in individual mailboxes and SharePoint folders | No comparable assessment of suppliers | Confirmed |
| The customer is at an early stage of its AI roadmap | It wants proof on a narrow scope before a broad programme | Confirmed |

## 4. Principles the customer has set

These bound every work package. A solution that breaks one of them is not what the customer asked for.

| No. | Principle | Meaning | Support |
|---|---|---|---|
| P1 | Rules decide, AI assists | Policy checks (which qualification applies, thresholds, mandatory fields) are deterministic. AI interprets documents, intent and exceptions, and explains results. | Confirmed |
| P2 | People stay accountable | AI prepares, checks and drafts. A person approves anything that leaves the company or changes a record. | Confirmed |
| P3 | Warn, do not block | No hard stop in a transaction for now. Volumes are low and a block could disrupt business. Warning, explanation and a controlled exception instead. | Confirmed |
| P4 | Work where the user already works | Use SAP S/4HANA, SAP Ariba, FUTURA Smart, Outlook, Copilot and Joule. No new inbox, no new review application, unless a capability cannot live anywhere else. | Interpreted from several confirmed statements |
| P5 | Proactive before reactive | Find the problem before the downstream step fails, not after. | Interpreted; recurring across the pain points |
| P6 | Do not duplicate what the customer is already building | Qualification status in S/4HANA purchase requisitions, Dr. Clara, Ask Procurement and the SAP Ariba NextGen Performance proof of concept already exist or are under way. Complement them. | Confirmed for each initiative; the scope of Ask Procurement is open |
| P7 | Start simple | The first increment avoids integrations that are not needed for the proof. | Confirmed for the supplier inquiry case |

## 5. What "agentic" means here

The customer wants agents that carry a piece of work from trigger to a prepared result, across several systems, without the user having to know where to look. It does not want agents that decide or act on their own in the first wave.

| The agent does | A person does | The agent does not |
|---|---|---|
| Notices the trigger: a purchasing context, an incoming e-mail | Decides to continue with a supplier despite a warning | Block a transaction |
| Works out what applies: looks up the rule, classifies the question | Confirms an exception | Send an e-mail to a supplier without approval |
| Gathers the facts from the systems and documents that hold them | Approves a drafted reply before it is sent | Score or approve a supplier |
| Compares required with actual and names the gap | Resolves what the agent escalates | Change the qualification rules |
| Explains the result in plain language, with its source | Owns the rule base | Replace an approval that lives in SAP Ariba |
| Drafts the next step: an exception request, a reply | | |
| Routes what it cannot resolve to the right person | | |
| Records what it did and on what basis | | |

## 6. First wave: what is wanted in each work package

### 6.1 WP1 Supplier qualification readiness and compliance

**Intent.** Make the completeness of a supplier's qualification visible, for the specific purchasing context, at the point where the supplier is selected or the order is placed, and make exceptions controlled and auditable, without disrupting the business.

| Aspect | What the customer wants | Support |
|---|---|---|
| Rule source | The existing qualification workbook: which questionnaires and requirements apply per product group, region and business context. It is maintained by the SLM process owner and reviewed annually and after structural changes. It stays the source; no new classification model. | Confirmed |
| Check | Required qualification compared with actual qualification for the product group of the purchase at hand, not a supplier-level status. Deviations between product groups made visible. | Confirmed |
| Coverage | All questionnaires, including the 20 modular questionnaires and niche questionnaires, not only the main central ones. | Confirmed |
| Where it appears | Where the award or purchase decision is taken: FUTURA Smart or SAP depending on the threshold; in the SAP back end at the latest. The sourcing and contracting modules of SAP Ariba are no longer used. | Confirmed |
| Behaviour | Warning with explanation. The purchaser can continue. | Confirmed |
| Exceptions | The confirmation that today runs by e-mail becomes a recorded step. Six functions are involved: HSE, Human Rights, Quality, OT, Cyber, Data Protection. Exceptions mostly concern a contract or purchase order. | Confirmed |
| Further context | Compliance information from the SAP back end may be combined with the qualification view. | Confirmed as of interest; extent open |
| Existing work | The customer's IT is already testing the display of qualification status in purchase requisitions in S/4HANA, for the main questionnaires only. | Confirmed |

**What the work package adds.** Context-aware readiness on top of the customer's own status display: the full questionnaire set, product-group deviations, the exception flow and its evidence.

**Flow the customer has in mind.** Purchasing context → relevant product group → applicable requirements from the rule workbook → actual questionnaire state from SAP Ariba SLP → gaps and deviations → warning to the purchaser with explanation → if an exception applies, capture confirmation and evidence → purchaser continues.

### 6.2 WP2 Supplier inquiry assistant

**Intent.** Reduce the interruption of buyers and administrators: understand an incoming supplier question, find the authoritative answer, draft the reply for a buyer to approve, and route what cannot be answered to the right resolver.

| Aspect | What the customer wants | Support |
|---|---|---|
| Entry point | Incoming supplier e-mail in Outlook. Other channels named: SAP Business Network, Teams, SAP support. | Confirmed; e-mail first is interpreted |
| Recognition | By the content of the message. Sender domains cannot be used: there are 13,000 to 15,000 suppliers. | Confirmed |
| Attachments | PowerPoint, Word, PDF and Excel must be read. | Confirmed |
| Classification | By topic, and by who is responsible: the customer, SAP Business Network, or the supplier itself. | Interpreted |
| Knowledge | Approved procurement content in SharePoint, general Q&A material, and what Dr. Clara already serves. | Confirmed |
| Reply | A draft on a standard template, in German and English at least, approved by a buyer before sending. | Confirmed |
| Escalation | Buyer → key user of the operating company → central administration → ticket with SAP or the customer's IT. | Confirmed |
| SAP data | Useful later. Too complex for the first step. | Confirmed |
| Existing agents | Dr. Clara is the internal procurement document agent. Ask Procurement is a further Copilot agent. The assistant must not become one more procurement chatbot. | Confirmed; scope of Ask Procurement open |

**What the work package is.** Triage and reply preparation that lives in the mailbox and uses the customer's existing knowledge agents.

**What it is not.** An assistant that an employee asks about a supplier's status. That capability is useful as a shared service later, but it is not this work package.

### 6.3 WP3 Supplier performance management

**Intent.** Help the customer define how supplier performance is to be managed, and decide how AI and SAP Ariba NextGen Performance work together, before anything is built.

| Aspect | Situation | Support |
|---|---|---|
| Process | Not defined. Process, roles and indicators have to be designed first; experience from other clients is expected. | Confirmed |
| Data | No structured source. | Confirmed |
| Timing | Yearly for category suppliers; after the project for project suppliers. | Confirmed |
| Pilot | Power and OPEA. | Confirmed |
| Adjacent changes | The preferred supplier process is in test, expected in force around 31 December 2026. SAP Ariba NextGen Performance is in proof of concept. | Confirmed |

**Wanted in the first wave.** Advisory results: target process, roles, indicator catalogue and weighting, assessment triggers, pilot design, data ownership and readiness, fit-gap against SAP Ariba NextGen Performance, the places where AI helps, and a plan for the build. Whether the customer accepts an advisory-only first phase is open.

### 6.4 WP0 Shared foundation

**Intent.** Only what the first two work packages need: governed access to the systems, a thin service for rules, state and audit, and sign-on. Interpreted; the customer has not specified it. The technical preconditions are open (section 9).

## 7. What the customer did not ask for

| Earlier assumption | Customer's position |
|---|---|
| AI drafts scores for onboarding questionnaires and a reviewer sets the final score | Not requested. Onboarding is about which requirements apply and whether they are complete. |
| A new review workspace takes over the approval from SAP Ariba; decisions in SAP Ariba are banned by policy | Not requested. A change of operating model with a second inbox. |
| Four-eyes rule on score changes | Not requested for onboarding or performance. Four-eyes exists elsewhere in the customer's procurement; treat it as an option to confirm. |
| Supplier inquiry means an employee asking Copilot or Joule about a supplier | The inquiry comes from the supplier, by e-mail. |
| A performance evaluation engine with scheduler, survey, rubric and weighted score | Premature. Process and indicators first; NextGen Performance decision pending. |
| Freeze SPM and move performance evaluation to internal questionnaires | Not a decision the customer has taken; may conflict with its NextGen Performance direction. |
| Hard stop when qualification is missing | Explicitly not wanted for now. |
| A catalogue of twelve agent actions with write access | Ahead of the requirement. |
| FUTURA Smart as a read-only data source | It is one of the two places where the award decision is taken and where a warning may need to appear. |

What remains valid from the earlier work as technical background: systems of record stay where they are; rules for deterministic checks and a language model for qualitative content; identity per user, audit and traceability; confirmation before any action; integration through the customer's SAP Integration Suite; the supplier identity and information layer as a later shared capability.

## 8. The wider ambition

The supplier lifecycle wave is the first step of a roadmap that covers the whole procurement lifecycle. The customer has described pain points and intended solutions for the other areas. They are context for the first wave, not part of it.

| Wave | Domain | Examples from the customer's list |
|---|---|---|
| 1 | Supplier lifecycle | Sections 6.1 to 6.4 |
| 2 | Purchase-to-pay guardrails | Guidance to the right buying channel; checks before requisition; detection of stalled replication between SAP Ariba and S/4HANA; matching requisitions to catalogues and framework agreements |
| 2 | Invoice prevention | Purchase order quality; supplier confirmation discrepancies; goods receipt and service entry reminders |
| 3 | Invoice intelligence | Field extraction; three-way match with root cause; exception triage. Reported baseline: about 3 % of invoices post automatically, and invoice issues cause about 95 % of payment delays. |
| 3 | Supplier performance build | After the NextGen Performance decision |
| 4 | Source-to-contract and contract lifecycle | Negotiation preparation, offer evaluation, contract summarisation and risk screening |
| 4 | Fieldglass | Its own backlog |

The same principles recur in every wave: P1, P2 and P5 in particular. Many of the listed items are fixed validations with an AI explanation, not agents.

## 9. Open points that can change the intent or its feasibility

| No. | Open point | Affects |
|---|---|---|
| O1 | Budget envelope and phased funding | Size of the first wave |
| O2 | Whether and how a warning can be shown in FUTURA Smart | WP1 |
| O3 | How the work package relates to the customer's own S/4HANA qualification display: extend it, feed it or sit beside it | WP1 |
| O4 | Who confirms an exception in each of the six functions, and what counts as evidence | WP1 |
| O5 | Mailbox model (shared or personal) and Copilot licensing | WP2 |
| O6 | Scope of Ask Procurement and the way Dr. Clara can be used by another agent | WP2 |
| O7 | Acceptance of an advisory-only first phase for supplier performance | WP3 |
| O8 | Preferred pattern for Copilot to SAP integration; capability and set-up of SAP Integration Suite; trust between Microsoft Entra ID and SAP Cloud Identity Services; S/4HANA deployment and connectivity; acceptance of a technical user for write access | WP0 |
| O9 | Status of the Q&A log: 34 of 39 questions marked as sent although several have answers | All |

## 10. How success would be recognised

Proposed for confirmation; the customer has not stated measures.

| Work package | Signal |
|---|---|
| WP1 | For a set of representative product groups, the purchaser sees the correct list of missing or deviating qualifications at the decision point, and every exception has a recorded confirmation. |
| WP2 | For the customer's sample e-mails, the share of drafts a buyer sends unchanged or with small edits, in German and English, and correct routing of the rest. |
| WP3 | The customer can decide on the performance process and on the role of NextGen Performance from the delivered design. |
