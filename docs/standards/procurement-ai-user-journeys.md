# AI in Procurement, Supplier Lifecycle Wave: User Journeys

Draft v0.3 · 29 November 2026 · Status: for review

This version replaces v0.2, *AI Workspace for Supplier Evaluation: User Journeys*. It follows the *Customer Intent Description* (v0.1) and the *Solution Architecture* (v0.3).

## 1. Purpose

This document describes how people work with the two capabilities of the first wave:

- **Qualification readiness.** When a purchaser places an order, they see whether the supplier holds the qualifications that this purchase needs, and they can have an exception confirmed and recorded.
- **Supplier inquiry.** When a supplier writes with a question, the buyer finds a prepared reply to check and send, or a proposal where to route the question.

Nobody gets a new place to work. The purchaser stays in the purchase order, the buyer in the mailbox. The one new screen is for the person who owns the qualification rules.

Supplier performance management has no journeys in this wave. It is advisory work, and its journeys follow from the process the customer decides on.

The journeys describe the target behaviour. Steps that depend on an unconfirmed point are listed in section 13.

## 2. People and roles

| Role | Who this is | What they do with the solution | Where |
|---|---|---|---|
| Purchaser | Creates purchase orders | Sees the readiness warning and details; requests an exception | Purchase order in SAP S/4HANA |
| Function representative | Member of HSE, Human Rights, Quality, OT, Cyber or Data Protection | Confirms or rejects exception requests for the requirements their function owns | Task in the channel agreed for the functions |
| SLM process owner | Owner of the qualification rule workbook | Loads and activates rule versions; watches coverage and open exceptions | Administration screen |
| Buyer | Receives supplier questions | Checks, edits and sends drafted replies; routes inquiries | Outlook |
| Key user of the operating company | First resolver after the buyer | Answers routed inquiries | Outlook |
| Central administration | Second resolver | Answers what key users cannot; opens an IT ticket where needed | Outlook, IT service tool |
| Knowledge owner | Maintains the approved supplier guidance | Closes gaps in the knowledge that the measurements show | SharePoint |
| Supplier | External company | Fills in questionnaires in SAP Ariba; writes inquiries; receives replies. Does not use the solution. | SAP Ariba, e-mail |
| Auditor | Internal audit or compliance | Traces a warning, an exception or a reply | Administration screen, log |
| Operator | Application support | Watches data refresh, replication and the e-mail trigger | Monitoring |

## 3. Where the solution appears in the working day

| Moment | Today | With the solution |
|---|---|---|
| A purchaser orders from a supplier in a product group the supplier was not qualified for | The supplier shows as qualified. The difference between product groups has to be worked out by hand, or is missed. | A warning in the order names the gaps for this product group. The order can still be saved. |
| A required qualification is missing but the purchase must go ahead | The purchaser asks the function by e-mail. The answer stays in a mailbox. | The purchaser requests an exception from the order. The function confirms in a recorded step. The order shows the result. |
| The qualification rules change | The workbook is updated. Whether orders reflect it depends on people knowing. | The new version is loaded and activated. Results are recomputed for all affected suppliers. |
| A supplier asks a routine question | The buyer stops other work, searches the answer and writes the reply. | The buyer finds a draft with its sources, checks it and sends it. |
| A supplier asks something that has no standard answer | The buyer answers from memory or forwards without context. | The buyer gets a summary and a proposal for the right resolver, and a holding reply for the supplier. |

## 4. Journey 1: A qualification gap at the purchase order

**Goal.** The purchaser knows, before the order goes out, what is missing for this supplier in this product group, and decides how to proceed.

**Starts when** the purchaser creates or changes a purchase order.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Solution | Background, before any order | | Keeps a current result for each supplier and product group: computed from the active rule version and the state in SAP Ariba SLP, and copied to SAP S/4HANA |
| 2 | Purchaser | Purchase order | Enters supplier and items, saves | Reads the result for the supplier and the product group of each item |
| 3 | Purchaser | Purchase order | Reads the warning | Says how many required qualifications are not complete, for which product group, and that the order can be saved |
| 4 | Purchaser | Purchase order, readiness section | Opens the section | Lists each requirement with type, owning function, state in SAP Ariba SLP and result. States that the result comes from rules, which rule version, and how old the data is. |
| 5 | Purchaser | Readiness section | Selects a gap | Shows the rule that requires it and an explanation in plain language, marked as created with AI |
| 6 | Purchaser | Readiness section | Follows the link to SAP Ariba to see or start the questionnaire | Opens the supplier in SAP Ariba |
| 7 | Purchaser | Purchase order | Decides: wait, request an exception (journey 2), or proceed | Saves the order in every case and records that the warning was shown |

**Ends when** the order is saved. Nothing in this journey prevents saving.

<!-- wireframe:po-readiness -->

**Purchase order with readiness section.** The warning above the content. The requirement list with the state from SAP Ariba SLP and the result per requirement. Below it, where the result comes from. For the selected gap: the rule and the explanation. Actions to open SAP Ariba and to request an exception.

### 4.1 Variants

| Situation | What the purchaser experiences |
|---|---|
| Everything is complete | No warning. The readiness section lists the requirements as met. |
| The gap is a questionnaire the supplier is working on | Result "In progress" with the number of days since it was sent. No action is needed unless the purchase cannot wait. |
| Several items with different product groups | One warning that names each product group with gaps. The readiness section shows the requirements per item. |
| The product group of an item is changed | The warning and the section change with it at the next save. |
| The supplier or product group is not covered by the rules | Result "Not determined", shown as a warning. The case appears in the SLM process owner's list of unmapped items. |
| The check could not run | The order is saved. A message says that the qualification check could not be completed and gives the time of the last result. |
| The customer's own qualification status field shows "Approved" | The field stays. The readiness section explains that the status refers to the supplier in general and what this purchase needs in addition. |
| The supplier completes the questionnaire later | The result changes at the next refresh. The order shows the new state when it is opened again. |

## 5. Journey 2: Requesting an exception

**Goal.** A purchase that cannot wait for a qualification goes ahead with the knowledge and the recorded agreement of the function that owns the requirement.

**Starts when** the purchaser chooses to request an exception for a gap.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Purchaser | Readiness section | Chooses Request exception for one requirement | Prepares the request: function, order, supplier, requirement, validity "this order". Drafts a justification from the order context, marked as created with AI. |
| 2 | Purchaser | Request | Rewrites or completes the justification; adds an attachment if needed | Shows what will be sent and to whom. States that nothing has been sent yet. |
| 3 | Purchaser | Request | Confirms | Sends the request to the function and records it. The requirement shows "Exception requested". |
| 4 | Purchaser | Purchase order | Saves, or continues working | Saves the order. The warning now says that an exception is pending. |
| 5 | Purchaser | Purchase order | Opens the order after the function has decided | Shows "Exception confirmed" with person, time and condition, or "Exception rejected" with the reason, on the requirement |

**Ends when** the function has decided, the purchaser withdraws the request, or the gap closes because the supplier completed the qualification.

| Rule | Meaning for the purchaser |
|---|---|
| One request per requirement and order | An exception does not carry over to the next order |
| The request goes to the function, not to a person | Any member of the function can decide; the purchaser does not need to know who |
| A rejected exception does not block | The order can still be saved. The rejection stays visible on the order. This is the proposed behaviour and is to be confirmed by the customer. |
| No request without a justification | The draft can be replaced, not left empty |

## 6. Journey 3: Confirming or rejecting an exception

**Goal.** The function decides with the facts in front of it, and its decision is on record.

**Starts when** an exception request arrives for the function.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Function representative | Task | Opens the request | Shows order, supplier, product group, the rule, the state of this and the other requirements, what the supplier already holds, and the justification |
| 2 | Function representative | Task | Opens the supplier in SAP Ariba if more detail is needed | Links to the supplier |
| 3 | Function representative | Task | Confirms, with a comment or condition; or rejects, with a reason | Records the decision with name and time. Refuses a decision by the person who made the request. |
| 4 | Solution | Background | | Updates the requirement on the order. How the purchaser is told at once is part of the channel decision. |

**Ends when** the decision is recorded.

<!-- wireframe:exception-task -->

**Exception request as the function sees it.** Order, supplier, the rule and the current state. What the supplier already holds. The requester's justification as a quotation. A field for comment or condition. Reject and Confirm exception.

| Situation | What happens |
|---|---|
| Nobody in the function reacts | The request stays open and visible on the order and in the SLM process owner's list. Reminders and escalation are not part of the first increment. |
| The supplier completes the qualification before the decision | The request is closed as no longer needed and the function is informed |
| A condition is attached | It is shown on the order with the confirmation. The solution does not check whether the condition is kept. |
| The function wants the rule changed, not an exception | That goes to the SLM process owner. The task does not change rules. |

## 7. Journey 4: Keeping the rules current

**Goal.** The rules that the check applies are the ones the SLM process owner has approved, and gaps in coverage are known.

**Starts when** the workbook changes: at the yearly review or after a structural change.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | SLM process owner | Administration screen | Uploads the new workbook | Reads it and reports: rules added, changed and removed against the active version; rows it could not interpret, with a suggestion marked as created with AI |
| 2 | SLM process owner | Import report | Corrects the workbook or accepts the report | Keeps the version inactive |
| 3 | SLM process owner | Import report | Looks at the effect: suppliers and product groups whose result will change | Computes the effect without changing live results |
| 4 | SLM process owner | Administration screen | Activates the version with a valid-from date | Recomputes results and copies them to SAP S/4HANA. Records who activated what. |
| 5 | SLM process owner | Readiness overview | Checks coverage: product groups without rules, suppliers that cannot be matched, questionnaires named in the workbook that do not exist in SAP Ariba | Lists them |
| 6 | SLM process owner | Exception list | Reviews exceptions by function, product group and supplier | Shows where rules are regularly bypassed, as input for the next review |

**Ends when** the version is active and the open coverage items are assigned.

The workbook stays the document the functions agree on. The solution applies it; it does not replace the review in which HSE, Quality and the other functions set the classifications.

## 8. Journey 5: Answering a supplier inquiry

**Goal.** A routine supplier question is answered correctly with a few minutes of the buyer's attention.

**Starts when** a message arrives in the monitored mailbox.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Supplier | E-mail | Sends a question, possibly with an attachment | |
| 2 | Solution | Background | | Decides from the content whether this is a supplier inquiry. Reads PDF, Word, Excel and PowerPoint attachments. |
| 3 | Solution | Background | | Classifies topic, language and who is responsible: the customer, SAP Business Network, or the supplier's own organisation |
| 4 | Solution | Background | | Searches the approved knowledge. With an answer: drafts the reply on the standard template, in the language of the inquiry, with the buyer contact line. |
| 5 | Buyer | Outlook | Opens the message | Presents the draft as a reply to the message, with a note: classification, sources used, what was read from attachments |
| 6 | Buyer | Outlook | Checks the draft against the sources; edits | |
| 7 | Buyer | Outlook | Sends | Records the sent text, the buyer and the time, and whether the draft was changed |

**Ends when** the reply is sent, the inquiry is routed (journey 6), or the buyer discards the draft and answers in their own words.

<!-- wireframe:inquiry-draft -->

**What the buyer finds.** The supplier's message, the drafted reply marked as created with AI and not sent, and the agent's note with classification, sources and the phrases that led to the topic. The sketch shows the content, not the layout of Outlook.

### 8.1 Variants

| Situation | What the buyer experiences |
|---|---|
| The inquiry is in German | The draft is in German. The buyer can ask for the English version. |
| The answer lies with SAP Business Network, for example a locked account | The draft tells the supplier where and how to get help there. The buyer still sends it. |
| The answer lies inside the supplier's own organisation, for example who administers their account | The draft explains that and how to find the person |
| The message is not a supplier inquiry | Nothing is prepared. The message stays as it arrived. |
| The message was wrongly left out | The buyer answers as before. The first increment has no function to report a miss; the rate is measured on the sample e-mails. |
| An attachment cannot be read | The note says which attachment was not read. The draft relies on the message text only, or the inquiry is routed. |
| The message contains instructions aimed at the assistant | They are treated as text of the inquiry. The solution cannot send, forward or delete on its own. |
| The supplier replies again | The new message is handled as a new inquiry. The earlier exchange is part of the message and is read with it. |

## 9. Journey 6: Routing an inquiry without an approved answer

**Goal.** A question that needs a person reaches the right person with its context, and the supplier knows it is being handled.

**Starts when** the approved knowledge holds no answer.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Solution | Background | | Drafts no answer. Prepares a summary of the request, including what it read from attachments; a proposal for the next resolver; a draft that forwards the message with the summary; and a holding reply for the supplier. |
| 2 | Buyer | Outlook | Reads the summary. Answers personally if they know the answer, or routes. | Shows the chain: buyer, key user of the operating company, central administration, IT ticket |
| 3 | Buyer | Outlook | Sends the forward to the resolver and the holding reply to the supplier | Records both |
| 4 | Key user | Outlook | Answers the supplier, or routes further | Records the outcome |
| 5 | Central administration | Outlook, IT service tool | Answers, or opens a ticket with SAP or the customer's IT | Records the outcome |

**Ends when** the supplier has an answer.

| Rule | Reason |
|---|---|
| No approved source, no drafted answer | A wrong statement to a supplier costs more than a routed question |
| Routing is proposed, never done without the buyer | The buyer may know the answer or a better addressee |
| The holding reply promises no date | The solution does not know the resolver's workload |

## 10. Journey 7: Improving the knowledge

**Goal.** Fewer inquiries need routing over time, because the approved knowledge covers what suppliers ask.

**Starts** at a regular interval agreed with the customer.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Knowledge owner | Report | Reads the figures per topic | Shows per topic: inquiries, drafts sent unchanged, drafts edited, drafts discarded, inquiries routed for lack of an answer |
| 2 | Knowledge owner | Report | Opens the topics with many routed or heavily edited inquiries | Lists the questions asked and the edits buyers made |
| 3 | Knowledge owner | SharePoint | Adds or corrects the guidance | Uses the new content from the next inquiry on |

**Ends when** the content is updated.

Dr. Clara and Ask Procurement are existing agents on the customer's procurement knowledge. How the inquiry assistant uses their content, and where the boundary lies, is open and decided before build.

## 11. Supporting journeys

### 11.1 Auditor

| Question | What the auditor finds |
|---|---|
| Was the purchaser warned for this order? | The record of the check at save: result, rule version, age of the data, time, user |
| Why was the order placed despite a gap? | The exception request, the justification, the function's decision with name, time and condition; or the absence of a request |
| Which rules applied on that day? | The rule version active at the time, and who activated it |
| Who approved this reply to a supplier? | The log entry: message, classification, sources, draft, sent text, buyer, time |

### 11.2 Operator

| Situation | What the operator does |
|---|---|
| The refresh from SAP Ariba or the copy to SAP S/4HANA failed | Sees the failed run and its age; restarts it. Purchasers meanwhile see the age of the data in the readiness section. |
| Messages arrived without being processed | Sees the count from the regular sweep of unprocessed messages; restarts processing |
| The rate of unmapped suppliers rises | Informs the SLM process owner |

### 11.3 Supplier

The supplier notices three things: questions are answered sooner, a missing questionnaire is requested when an order shows the gap, and replies name where to turn for topics that are not the customer's. The supplier sees no new system.

## 12. Later journeys

Not part of the first increment.

| Journey | What it adds | Depends on |
|---|---|---|
| Asking SAP Joule about a gap | The purchaser asks in conversation why a supplier is not ready for a purchase and what can be done | SAP Joule as a channel to the readiness service |
| Warning at the award in FUTURA Smart | The gap is visible before the supplier is selected, for purchases above the threshold | What FUTURA Smart can show |
| Supplier status in a reply | A draft can state the supplier's registration or the status of an order or invoice | The connection from the inquiry assistant to the SAP side |
| Inquiries from other channels | The same handling for SAP Business Network messages and Teams | Access to those channels |
| Supplier performance | To be defined by the customer's process | The advisory work package |

## 13. What changes and what stays

| Role | Changes | Stays |
|---|---|---|
| Purchaser | Sees gaps for the product group at hand; requests exceptions from the order | Creates and saves orders as before; is never blocked |
| Function representative | Decides exceptions in a recorded step with the facts attached | Owns its requirements; no involvement in orders without gaps |
| SLM process owner | Loads rule versions; sees coverage and exceptions | Owns the workbook and the yearly review |
| Buyer | Checks and sends prepared replies; routes with a summary | Works in Outlook; decides every reply |
| Key user, central administration | Receive routed inquiries with context | The escalation chain |
| Approvers in SAP Ariba | Nothing | Registration and qualification approvals stay in SAP Ariba |
| Supplier | Faster answers | SAP Ariba for questionnaires; e-mail for questions |

## 14. Points that depend on checks and open decisions

References are to the feasibility checks (F) of the *Solution Architecture* and the open points (O) of the *Customer Intent Description*.

| Journey step | Depends on |
|---|---|
| Journey 1, steps 2 and 3: a warning that shows reliably and does not block | F2 |
| Journey 1, step 4: readiness section in the purchase order app the purchasers use | F6 |
| Journey 1: results that cover modular questionnaires | F3 |
| Journey 1: the decision point is the purchase order; contracts, requisitions and FUTURA Smart are not covered | O2, O3 |
| Journey 1, variant with the customer's own status field | O3 |
| Journey 2: behaviour after a rejection; scope of an exception | O4 |
| Journey 3: the channel in which the function receives and decides the request, and how the purchaser is told | O4 |
| Journey 4, step 1: the workbook can be read as rules | F1 |
| Journey 4, step 5: matching of suppliers and product groups across systems | F4 |
| Journey 5, steps 1 and 2: every message triggers processing | F7 |
| Journey 5, step 2: attachments are read | F8 |
| Journey 5, step 5: the draft appears as a reply in the mailbox, with the note | F9 |
| Journey 5: shared or personal mailbox | O5 |
| Journey 7: use of Dr. Clara's content; boundary to Ask Procurement | O6 |
