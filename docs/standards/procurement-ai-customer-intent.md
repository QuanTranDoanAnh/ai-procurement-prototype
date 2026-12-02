# AI for Supplier Lifecycle Management: Customer Intent Description

Draft v0.3.3 · 2 December 2026 · Status: for validation with the customer

## 1. Purpose, basis and what changed

This document restates what the customer wants from AI in supplier lifecycle management. It replaces versions 0.1 and 0.2. Against version 0.2 one point changed: the purchaser sees readiness in SAP S/4HANA, and nothing is embedded in SAP Ariba SLP. Versions 0.3.1 to 0.3.3 only update section 12. It describes intent: the outcome wanted, the principles that bound it, and what is out of scope. It does not describe a solution.

Version 0.1 read the first work package as a warning at the purchase order. That was the wrong centre. The customer's problem lies earlier, where a supplier is registered and qualified, and its core is completeness and recorded exceptions.

| Basis | Nature |
|---|---|
| Consolidated summary of the customer's requirements, from the customer's scoping e-mail, the annotations of the SLM process owner and two rounds of answers to questions | Secondary text. Each point is marked there as stated, clarified or inferred |
| Review of the proposal and of the minimum viable product against these requirements, with internal review comments | Secondary text |
| Working notes on data, user experience, target architecture and the API contract | Secondary texts; they contain proposals of the delivery team as well as customer statements |
| Three decisions of the project owner of 2 December 2026: the exception belongs to the qualification; the second control sits at the purchase requisition; the readiness view lives in SAP S/4HANA | See the marks below |

The author has read these texts only. The primary sources (the qualification workbook, the question and answer log, the e-mails, the lifecycle slide) were not available. Statements are marked by how well they are supported:

| Mark | Meaning |
|---|---|
| Stated | The texts report it as the customer's own statement |
| Clarified | The SLM process owner refined or corrected an earlier statement |
| Inferred | A conclusion drawn by the delivery team; to be confirmed with the customer |
| Decided | Set by the project owner on 2 December 2026 as the working position; to be confirmed with the customer |

| Topic | Version 0.1 | Version 0.2 |
|---|---|---|
| Centre of WP1 | Gap becomes visible when a purchase is decided | The purchaser selects every applicable requirement when a supplier is qualified, or records a confirmed exception |
| Transaction control | Warning at the purchase order | Second control at the purchase requisition (Decided) |
| Exception | Requested from an order, valid for that order | Arises when a requirement is not applied during qualification; belongs to supplier, product group and requirement, with a review date (Decided) |
| Rule base | Workbook imported as it is | Workbook normalised and signed off per tab before it is used |
| Scope | Supplier lifecycle as the first wave of a procurement programme | The three supplier lifecycle pain points are the scope; other procurement domains may follow and are not part of this proposal |
| Name | AI in Procurement | The customer's names for the three assistants |

## 2. The intent in one statement

The customer wants three things in supplier lifecycle management, and nothing else for now.

First, when a supplier is registered and qualified, the purchaser must apply every qualification requirement that the customer's own rules demand for that supplier's product groups, operating company and country, or record that the responsible function agreed to an exception. Today nothing ensures this. Second, buyers must stop answering the same supplier questions by hand. Third, supplier performance needs an agreed process before any tool.

Rules decide and AI assists. People stay accountable: AI does not approve an exception, qualify a supplier or send an e-mail. Nothing blocks a transaction. Everything lives in the tools the customer already uses, and SAP Ariba SLP stays the system of record.

## 3. Where the three work packages sit

<!-- diagram:slc -->
```mermaid
flowchart LR
  R["1. Registration"] --> Q["2. Qualification"] --> S["3. Segmentation"] --> P["4. Performance management"] --> D["5. Development and interaction"] --> X["6. Disqualification"] --> O["7. Phase-out"]
```

*Figure 1. The customer's supplier lifecycle and the place of the three work packages.*

| Work package | The customer's name | Lifecycle steps | Support |
|---|---|---|---|
| WP1 | Supplier Onboarding and Qualification Assistant | 1 and 2, with a second control at the purchase requisition | Stated for the steps; Decided for the requisition |
| WP2 | Supplier Inquiry Pre-Filter and Auto-Response Assistant | All steps | Stated |
| WP3 | AI-driven Supplier Performance Assessment | 3 to 5 | Stated |

## 4. Principles the customer has set

A solution that breaks one of these is not what the customer asked for.

| No. | Principle | Meaning | Support |
|---|---|---|---|
| P1 | The systems of record stay where they are | SAP Ariba SLP holds supplier lifecycle data. The solution reads from SAP Ariba SLP, SAP S/4HANA and the mailbox. It writes only what does not exist today: exception records, justifications and its own log. No second store of qualification status | Stated; the limit on writing is Inferred |
| P2 | Rules decide, AI assists | Which requirement applies is decided by a fixed rule that can be traced to its row in the workbook. AI extracts, explains and drafts | Inferred from several stated points |
| P3 | People stay accountable | Exceptions are decided by the owning functions. Replies are sent by buyers. AI never approves an exception, never qualifies a supplier, never sends an e-mail | Stated for replies; Inferred for the rest |
| P4 | Control without a hard block | No hard stop. A warning, with a justification where the user continues | Stated |
| P5 | Where the work is done | SAP Ariba SLP, SAP S/4HANA, FUTURA Smart, Outlook, Teams. No stand-alone tool that duplicates SAP Ariba data | Stated |
| P6 | No duplication | SAP Ariba SLP already reminds purchaser and supplier of expiry. The customer's IT is testing a display of qualification status in the purchase requisition. Dr. Clara exists for purchasers. Complement these | Clarified |
| P7 | Reuse what is licensed | SAP Ariba and Microsoft Copilot before any new platform | Stated |
| P8 | Process before platform | For supplier performance: process, roles and indicators first | Stated |
| P9 | The customer's words | The three assistants are named as the customer names them. The proposal must be readable for business leadership, not only for IT | Inferred |

## 5. WP1: Supplier Onboarding and Qualification Assistant

### 5.1 The problem

| What the customer said | Support |
|---|---|
| There is no single automated way to determine all qualification requirements and questionnaires for a supplier, to verify that every required step is complete before qualification, and to keep questionnaires up to date | Stated |
| The requirements already exist in one Excel workbook. It is comprehensive and inconvenient to use | Clarified |
| The biggest problem is that nothing ensures the purchaser selects all applicable requirements, or at least confirms that an exception was clarified with the responsible function, for example HSE or Quality | Clarified |
| Six functions confirm exceptions: HSE, Human Rights, Quality, OT, Cyber and Data Protection. Today this happens by e-mail | Clarified |
| Twenty modular questionnaires are in use and belong to the completeness check | Clarified |
| Some users look only at the overall status "qualified", which is not enough where requirements differ between product groups. Reporting on this by hand is exhausting | Clarified |
| The mandatory defaults for questionnaires in SAP Ariba SLP are suspended. The internal review sees this as the root of the completeness problem | Inferred |

The centre of WP1 therefore moves from finding requirements to ensuring completeness and recorded exceptions. A chat assistant alone does not meet the need.

### 5.2 Two journeys

| Journey | Where | What happens | Support |
|---|---|---|---|
| A, the main one | Registration and qualification of a supplier. The purchaser sees the readiness view in SAP S/4HANA | The purchaser gives supplier, product groups, operating company and country, and receives the required questionnaires, each with its source in the workbook. The list is compared with what was selected or sent in SAP Ariba SLP. For every requirement that is missing, the purchaser either adds it in SAP Ariba SLP or requests an exception | Clarified for the need; the form of the journey is Inferred; the place is Decided |
| B, the second control | Purchase requisition in SAP S/4HANA | If the supplier of a requisition has a gap for the product group, the purchaser is warned, without a block, and continues only with a justification that is recorded | Stated that the warning belongs in the SAP back end or FUTURA Smart; Decided that the requisition is the point |

Later extensions, not part of the first step: the same control at the purchase order and at the award in FUTURA Smart, depending on the value threshold.

### 5.3 Requirements

IDs WP1-01 to WP1-09 are those of the consolidated summary. WP1-10 to WP1-13 are added here from the answers and from the two decisions.

| ID | Requirement | Support |
|---|---|---|
| WP1-01 | Determine all applicable qualification requirements and questionnaires from the supplier's category, product group or service | Stated |
| WP1-02 | Use the existing qualification workbook as the rule base. Make the existing rules usable in the process; do not reinvent them | Stated |
| WP1-03 | Ensure the purchaser selects all applicable requirements. A control, not a suggestion | Clarified |
| WP1-04 | Where a requirement is not applied, require and record the confirmation of the responsible function | Clarified |
| WP1-05 | Validate that every required step or questionnaire, including the modular ones, is complete before the supplier is qualified | Stated |
| WP1-06 | Flag required updates, with a clear action for the responsible person | Stated |
| WP1-07 | Do not duplicate the expiry reminders of SAP Ariba SLP | Clarified |
| WP1-08 | When the requirement matrix changes, identify the already qualified suppliers that are affected | Clarified |
| WP1-09 | Run in, or integrate with, SAP Ariba SLP and the SAP landscape | Stated |
| WP1-10 | Warn at the purchase requisition when the supplier has a gap for the product group; never block; record the justification | Stated and Decided |
| WP1-11 | Complement the qualification status display that the customer's IT is testing in the purchase requisition. It covers the central questionnaires; this solution adds the modular questionnaires, the differences between product groups and the exceptions | Clarified |
| WP1-12 | Make differences between product groups visible, so that "qualified" overall is not mistaken for "qualified for this purchase", and replace the manual reporting | Clarified |
| WP1-13 | Record every exception with the function, the person who confirmed, the date, the reason and a review date | Clarified; the review date is Inferred |

### 5.4 The exception

Working position, Decided on 2 December 2026:

| Aspect | Position |
|---|---|
| When it arises | During qualification, when a requirement that the rules demand is not to be applied to a supplier |
| What it belongs to | Supplier, product group, operating company and requirement. Not a single purchase |
| Who decides | A representative of the function that owns the requirement, for the operating company. Never the requester, never AI |
| What is recorded | Requester, justification, function, person who decided, date, decision, reason, review date |
| How long it holds | Until its review date, or until the rule changes |
| Effect on the status | A requirement with a confirmed exception counts as covered. A pending or rejected one remains a gap |
| At the purchase requisition | A confirmed exception shows as such and causes no warning. A gap warns and can lead to a request, which enters the same register |

Status vocabulary, the same in every channel: Ready, Gap, Exception pending, Exception confirmed.

One answer of the customer points elsewhere: exceptions "apply mainly at contract and purchase order level" and would therefore be recorded in the SAP back end. This document does not drop that statement; it is open point O3.

### 5.5 The rule base

| Finding about the workbook | Consequence |
|---|---|
| Eight tabs, consolidated from separate lists; each classification comes from a risk assessment by the owning function | One owner per tab signs off |
| Flags Yes, No, No* and N/A are used without a common definition | The meaning of each flag is defined before rules are built |
| Conditions are written as prose: country combinations for Human Rights, value thresholds, service or supply only for HSE, national rules such as minimum wage in Germany | Each condition becomes a field that a rule can evaluate |
| Data defects are reported: a duplicated product group, about one hundred rows without a procurement organisation, tabs last updated long ago | Clean-up is a work item of its own |
| The workbook is reviewed once a year and when the product group structure changes, a few times a year on a small scale | Rule versions; each change shows the suppliers it affects (WP1-08) |

Normalising the workbook and obtaining the sign-off per tab is a condition for starting, not a side task. A pilot on one operating company and one category in which HSE and Quality both apply is proposed by the delivery team (Inferred).

### 5.6 What AI does in WP1, and what it does not

| AI does | A person does | AI does not |
|---|---|---|
| Reads the comment columns of the workbook and proposes structured rules | Reviews and approves every rule before it is active | Decide which requirement applies; the approved rule does |
| Maps a product group that is not in the list to its nearest parent in the product group hierarchy, as a proposal | Confirms the mapping | Approve or reject an exception |
| Explains a gap in plain language, with its source | Selects the missing questionnaire or requests an exception | Set a supplier to "qualified" |
| Drafts the justification of an exception request and suggests the next action | Edits and confirms the request; decides it as the function | Send reminders that SAP Ariba SLP already sends |

### 5.7 How the customer would recognise success

| Measure | Target proposed by the delivery team | Support |
|---|---|---|
| Requirements determined match the workbook on an agreed test set, as validated by the tab owners | At least 95 % | Inferred |
| Qualifications in the pilot show either full coverage or a recorded exception | 100 % | Inferred |
| Exceptions carry function, person, date and reason | 100 % | Clarified |
| The warning appears for every test gap, never blocks, and the justification is recorded | 100 % | Stated for "never blocks" |
| Effort of a purchaser to find the requirements, against today's look-up in Excel | Visibly lower; baseline to be measured | Inferred |

The summary also names "no supplier reaches the status qualified with missing mandatory items". As long as the solution only reads SAP Ariba SLP and nothing blocks, it cannot guarantee that. See open point O1.

## 6. WP2: Supplier Inquiry Pre-Filter and Auto-Response Assistant

| ID | Requirement | Support |
|---|---|---|
| WP2-01 | Identify supplier inquiries among incoming e-mails and classify them by topic | Stated |
| WP2-02 | Classify also by responsibility: the customer, SAP Business Network, or the supplier's own organisation | Clarified |
| WP2-03 | Provide standardised responses to common questions | Stated |
| WP2-04 | Escalate only complex or non-standard cases to the purchaser | Stated |
| WP2-05 | Integrate directly into Outlook | Stated |
| WP2-06 | Assess whether the customer's existing Microsoft Copilot can do this | Stated |
| WP2-07 | Every reply states that the supplier can contact the buyer again | Stated |
| WP2-08 | Reduce interruptions and manual effort for purchasers | Stated |

| Answer of the customer | Support |
|---|---|
| "Draft and approve" for the first release: the assistant drafts, the buyer reviews and sends | Clarified |
| 13,000 to 15,000 suppliers; inquiries cannot be filtered by e-mail domain | Clarified |
| Attachments must be read: PowerPoint, Word, PDF, Excel | Clarified |
| One standard template is enough; German and English as a minimum | Clarified |
| SAP data would help but would make the first step too complex; out of the first step | Clarified |
| Escalation: buyer, key user of the operating company, central administration, ticket to SAP or the customer's IT | Clarified |
| Dr. Clara serves purchasers only, not suppliers | Clarified |
| Material for the knowledge base was provided: SLM questions and answers, common SLP tickets, the supplier manual, a list of supplier questions | Clarified |

Success as the customer would recognise it: a share of inquiries handled without purchaser effort, with the baseline to be agreed; questions about SAP Business Network and supplier-internal matters routed correctly; every reply with the buyer contact statement; fewer interruptions without more supplier complaints. The delivery team proposes a reference set of 300 to 500 e-mails in German and English and about 90 % correct classification (Inferred).

## 7. WP3: AI-driven Supplier Performance Assessment

| ID | Requirement | Support |
|---|---|---|
| WP3-01 | The delivery partner's perspective and reference approaches from other clients | Stated |
| WP3-02 | Define the end-to-end process, roles and indicators before implementation | Stated |
| WP3-03 | Find a way to run supplier performance management where no standard exists today | Clarified |
| WP3-04 | Guide stakeholders through a structured, harmonised, cross-functional assessment | Stated |
| WP3-05 | Consolidate the assessment inputs of the functions | Stated |
| WP3-06 | Give buyers a supplier score, risk indicators and recommendations | Stated |
| WP3-07 | Understand what AI could enable before committing to a build | Stated |
| WP3-08 | Align with the SAP Ariba and SAP landscape | Stated |

No structured data exists, only single files in Outlook and SharePoint. The pilot would be in Power and OPEA. Category suppliers are reviewed yearly, project suppliers after the project. SAP Ariba NextGen Performance is in a proof of concept. WP3 stays advisory in this proposal.

## 8. What the customer expects across the three

| ID | Expectation | Support |
|---|---|---|
| X-01 | The three supplier lifecycle pain points first, before any other procurement domain | Stated |
| X-02 | Integration with the existing SAP landscape; SAP Ariba SLP stays the system of record | Stated |
| X-03 | Reuse of licensed tools | Stated and Inferred |
| X-04 | AI supports people; accountable decisions stay with them | Inferred |
| X-05 | The partner's own expert view and client references, not only capacity | Stated |
| X-06 | A solution that business leadership and the process owner understand | Inferred |
| X-07 | A clear, controllable investment for building the agents | Stated |

The internal review adds what a proposal must answer before the customer can decide (Inferred): how users interact with the assistants, with one place for questions and not three; what infrastructure and permissions must exist before work starts; measurable acceptance criteria; and how several agents are deployed and secured, including data protection for supplier data and mailbox content.

## 9. What the customer did not ask for

| Not asked for | Why it matters |
|---|---|
| A hard block in SAP Ariba SLP or in a transaction | Excluded by the customer because of business disruption |
| A warning that lives only in a chat | The control must sit in the transaction |
| Reminders of expiring qualifications | SAP Ariba SLP sends them |
| A second display of the central questionnaires in the purchase requisition | The customer's IT is building it |
| A new application or a second store of qualification status | SAP Ariba SLP is the system of record |
| AI that approves exceptions, qualifies or scores suppliers in WP1 | People stay accountable |
| Automatic sending of replies in the first release of WP2; SAP data in its first step | Draft and approve; kept simple |
| A performance tool before the process is agreed | Process before platform |
| Purchase-to-pay, invoice, sourcing, contract and external workforce functions | Raised in an earlier workshop; the customer narrowed this proposal to the three supplier lifecycle topics. They may follow later |

## 10. Data the solution would read and write

| Data | Source | Read or write | Status |
|---|---|---|---|
| Qualification matrix: questionnaire, owner, product group, operating company or region, flag, comment | Workbook of the SLM process owner | Read, after normalisation and sign-off | Available as a workbook |
| Product group hierarchy | SAP S/4HANA | Read | Partly confirmed |
| Supplier master: number, name, country, procurement organisation | SAP S/4HANA, master data governance, SAP Ariba SLP | Read | Test access open |
| Qualification status per supplier and product group; questionnaires selected, sent and completed; validity | SAP Ariba SLP | Read | Master system for the status not settled |
| Requisition data: supplier, material group, value, company code or plant, service or supply | SAP S/4HANA | Read | Direction confirmed |
| Award data | FUTURA Smart | Read, later | Interface unknown |
| Exception record | New | Write | New |
| Justification when a requisition is continued with a gap | New; place to be agreed | Write | New |
| Supplier e-mails and attachments | Outlook | Read | Mailbox scope open |
| Knowledge base and reply template | SharePoint | Read | Material received; template to be written |
| Drafts and what the buyer did with them | Mailbox and log | Write to the log | New |
| Approver directory: function by operating company | The customer | Read | To be provided |

Contract content, prices, invoices and payment data are not needed for the first step.

## 11. Open points that can change the intent or its feasibility

| No. | Open point | Why it matters |
|---|---|---|
| O1 | "A control, not a suggestion", without a block and with read-only access to SAP Ariba SLP | The solution can make a missing requirement visible and record the exception. It cannot stop a qualification in SAP Ariba SLP. Either the success measure is "full coverage or a recorded exception is visible for every qualification", or the customer changes something in SAP Ariba SLP, for example the suspended mandatory defaults |
| O2 | Journey A is shown in SAP S/4HANA (Decided), while the purchaser qualifies the supplier in SAP Ariba SLP | Two systems for one task. To confirm with the customer: that purchasers have SAP S/4HANA open when they qualify, and that the customer accepts this in place of a view inside SAP Ariba SLP |
| O3 | The customer's statement that exceptions apply mainly at contract and purchase order level | The working position ties the exception to the qualification. To be reconciled: one register with two points of entry, and whether evidence must also be written to SAP |
| O4 | The purchase requisition as the point of the second control | Does every purchase pass a requisition, and at which moment does a requisition carry a supplier? Orders without a requisition would pass unseen |
| O5 | Relation to the status display of the customer's IT in the requisition | Extend it, feed it, or stand beside it |
| O6 | The justification at the requisition | Is a mandatory text acceptable under "no hard block", and where is it stored |
| O7 | Channel in which the six functions decide | Teams or Outlook is proposed, without an SAP log-on. Depends on the Microsoft 365 answers below and on an approver directory |
| O8 | One place for questions | Microsoft 365 Copilot, Dr. Clara or SAP Joule; licences and the customer's strategy |
| O9 | Master system for the qualification status | Decides what "actual" is read from |
| O10 | Meaning of the flags, especially No*, and of the thresholds | Rules cannot be built before this is defined |
| O11 | Pilot scope and the owners who sign off | One operating company and one category are proposed |
| O12 | Information security and data protection approval, works council, model provider and region | Lead time before any personal data is processed |
| O13 | Identity trust between Microsoft Entra ID and SAP, integration pattern between Copilot and SAP, plan for SAP Integration Suite, deployment of SAP S/4HANA | Decide what can be built in the first weeks |
| O14 | Whether the inquiry assistant may read a supplier's qualification readiness | The customer excluded SAP data from the first step of WP2 |
| O15 | Mailbox scope, sample e-mails and volumes for WP2 | Needed for the reference set and the baseline |
| O16 | FUTURA Smart: what it is and whether it has an interface | Decides the later extension to the award |
| O17 | Budget and its source | Decides the size of the first step |

## 12. What this changes in the other documents

| Document | Effect |
|---|---|
| Solution Architecture | Rewritten as version 0.5.3 on this basis |
| User Journeys | Rewritten as version 0.4.2: journey A, journey B at the requisition, the request and the decision of an exception, and the way from the workbook to a rule version. Its section 19.2 adds ten questions (J1 to J10) that are not yet among the open points above |
| UI Design Standards | Rewritten as version 0.3.1: seven surfaces, one presentation of the status words, five new requirements, two withdrawn |
| Prototype brief, demo script and slices | Rewritten as version 3 of the brief in the prototype repository: readiness view, exception request and decision, requisition, rule review, mailbox. The existing repository is re-baselined, not restarted |
| Programme roadmap and WBS plan | The first step has a different content. The later procurement waves are an outlook, not part of the proposal |

The programme roadmap and the WBS plan are not yet changed. Until they are, this document leads where they differ.
