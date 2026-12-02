# AI for Supplier Lifecycle Management: User Journeys

Draft v0.4.2 · 2 December 2026 · Status: for review

This version replaces v0.3, *AI in Procurement, Supplier Lifecycle Wave: User Journeys*, which was built around a warning at the purchase order. It follows the *Customer Intent Description* (v0.3.2) and the *Solution Architecture* (v0.5.2). Versions 0.4.1 and 0.4.2 change the screen sketches only: status colours and the weight of buttons follow the *UI Design Standards* (v0.3), and one row number in the sketch of the rule review was corrected.

## 1. Purpose and what changed

This document describes how people work with the two assistants:

- **Supplier Onboarding and Qualification Assistant (WP1).** When a supplier is registered and qualified, the purchaser sees every requirement that the customer's rules demand and what is missing. The purchaser adds what is missing, or has an exception confirmed and recorded by the function that owns the requirement. At the purchase requisition, a warning catches what was missed.
- **Supplier Inquiry Pre-Filter and Auto-Response Assistant (WP2).** When a supplier writes with a question, the buyer finds a prepared reply to check and send, or a proposal where to route the question.

Supplier performance assessment (WP3) has no journeys. It is advisory work, and its journeys follow from the process the customer decides on.

Nobody gets a new workplace. The purchaser works in SAP Ariba SLP and SAP S/4HANA, the functions in Teams or Outlook, the buyer in the mailbox. New are one view in the SAP Fiori launchpad, one screen for a decision and one screen for the owners of the rules.

The journeys describe the target behaviour. Where they state behaviour that the *Solution Architecture* does not define yet, it is marked as proposed. Section 16 says which parts belong to the first step. Section 19 lists the steps that depend on a feasibility check or an open decision, and ten questions that the journeys themselves raise.

| Topic | Version 0.3 | Version 0.4 |
|---|---|---|
| Main journey | A gap at the purchase order | Journey A: readiness when a supplier is qualified |
| Control in the transaction | Purchase order | Journey B: purchase requisition |
| Readiness details | A section inside the purchase order | One readiness view in the SAP Fiori launchpad of SAP S/4HANA, used by journeys A and B |
| Exception | One per requirement and order | One per supplier, product group, operating company and requirement, with a review date |
| Continuing with a gap | The order is saved; the warning is recorded | The requisition is saved; a justification is recorded. A justification is not an exception |
| Decision of the function | A task in a channel still to be agreed | A card in Teams or Outlook. In the first step the card links to a decision screen |
| Rule change | Upload and activate | Clean, define, extract, review, sign off, activate. AI proposes conditions; the tab owners approve each one |
| Status words | Met, Missing, In progress, Exception requested | The fixed words of the *Solution Architecture*, section 7.4 |

## 2. People and roles

| Role | Who this is | What they do with the solution | Where |
|---|---|---|---|
| Purchaser | Qualifies suppliers and works on purchase requisitions | Sees what a supplier needs and what is missing; requests exceptions; justifies a requisition that continues with a gap | Readiness view and requisition in SAP S/4HANA; SAP Ariba SLP as today |
| Function representative | Member of HSE, Human Rights, Quality, OT, Cyber or Data Protection, named for an operating company | Confirms, rejects or returns exception requests for the requirements of the function | Card in Teams or Outlook; decision screen |
| Tab owner | The person in a function who owns a tab of the qualification workbook | Cleans the tab; reviews the conditions that AI proposes; signs off the tab | Workbook; rule review screen |
| SLM process owner | Owner of the workbook as a whole | Agrees the meaning of flags and conditions; activates a rule version; follows open requests | Rule review screen |
| Buyer | Receives supplier questions | Checks, edits and sends drafted replies; routes inquiries | Outlook |
| Key user of the operating company | First resolver after the buyer | Answers routed inquiries | Outlook |
| Central administration | Second resolver | Answers what key users cannot; opens a ticket where needed | Outlook, IT service tool |
| Knowledge owner | Maintains the approved supplier guidance | Closes the gaps that the measurements show | SharePoint |
| Directory administrator | A person at the customer | Maintains who represents which function for which operating company, with deputies | Approver directory |
| Supplier | External company | Fills in questionnaires in SAP Ariba; writes inquiries; receives replies. Does not use the solution | SAP Ariba, e-mail |
| Auditor | Internal audit or compliance | Traces a result, an exception, a justification or a reply | Audit log |
| Operator | Application support | Watches the connections, the calls from the requisition and the e-mail trigger | Monitoring |

The customer's texts say "purchaser" for qualification and "buyer" for supplier questions. This document keeps both words. Whether these are the same people in every operating company is not confirmed.

## 3. Where the solution appears in the working day

| Moment | Today | With the solution |
|---|---|---|
| A supplier is to be qualified for a product group | The purchaser looks the requirements up in the Excel workbook and selects the questionnaires in SAP Ariba SLP. Nothing shows whether one was left out | The readiness view lists the required questionnaires, each with its row in the workbook, and marks what is missing in SAP Ariba SLP |
| A requirement is not to be applied to a supplier | The purchaser asks the function by e-mail. The answer stays in a mailbox | The purchaser requests an exception in the readiness view. The function decides in a recorded step. The register holds who decided, when, why and until when |
| A supplier qualified for one product group is used for another | "Qualified" hides the difference. It is worked out by hand, or missed | Readiness is shown per product group. The requisition warns |
| A requisition names a supplier with a gap | Nothing points to it, apart from the status of the central questionnaires that the customer's IT is testing | A warning names the gaps. The requisition can be saved. To continue, the purchaser records a justification |
| The workbook changes | The file is updated. Whether purchasers apply the change depends on people knowing | A new rule version is reviewed, signed off and activated. From then on every result uses it and names it |
| A supplier asks a routine question | The buyer stops other work, searches the answer and writes the reply | The buyer finds a draft with its sources, checks it and sends it |
| A supplier asks something that has no standard answer | The buyer answers from memory or forwards without context | The buyer gets a summary, a proposal for the right resolver and a holding reply for the supplier |

## 4. The journeys at a glance

<!-- diagram:journeys -->
```mermaid
flowchart LR
  E["E. Rule base"] --> A["A. Readiness at qualification"]
  E --> B["B. Warning at the requisition"]
  B --> A
  A --> C["C. Request an exception"]
  B --> C
  C --> D["D. Function decides"]
  D --> A
  M["Supplier e-mail"] --> F["F. Draft reply"] --> U["Buyer"]
  M --> G["G. Routing"] --> U
  U --> H["H. Knowledge improved"]
```

*Figure 1. How the journeys connect.*

| Journey | Person in the lead | Place | Work package |
|---|---|---|---|
| A. Readiness when a supplier is qualified | Purchaser | Readiness view in SAP S/4HANA; SAP Ariba SLP | WP1 |
| B. Second control at the purchase requisition | Purchaser | Requisition in SAP S/4HANA | WP1 |
| C. Requesting an exception | Purchaser | Readiness view or requisition | WP1 |
| D. Deciding an exception | Function representative | Teams or Outlook; decision screen | WP1 |
| E. From the workbook to a signed-off rule version | Tab owners, SLM process owner | Workbook; rule review screen | WP1 |
| F. Answering a supplier inquiry | Buyer | Outlook | WP2 |
| G. Routing an inquiry without an approved answer | Buyer, key user, central administration | Outlook | WP2 |
| H. Improving the knowledge | Knowledge owner | SharePoint | WP2 |

Journeys A and B are named as in the *Customer Intent Description*. Journey A is the main one. Journey B is the second control.

## 5. Journey A: readiness when a supplier is qualified

**Goal.** For every product group of the supplier, each requirement that the rules demand is either complete in SAP Ariba SLP or covered by an exception that the owning function confirmed.

**Starts when** a supplier is to be registered or qualified, or an existing supplier is to be used for a further product group or operating company.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Purchaser | Readiness view | Opens the view in the SAP Fiori launchpad. Gives supplier, product groups, operating company and country | Finds the supplier in SAP Ariba SLP. The supplier does not have to exist in SAP S/4HANA yet |
| 2 | Solution | Background | | Determines the required questionnaires from the active rule version. Each carries its owning function and its tab and row in the workbook |
| 3 | Solution | Background | | Reads from SAP Ariba SLP which questionnaires exist for the supplier, with status and dates. Reads the exception register. Gives every requirement a state |
| 4 | Purchaser | Readiness view | Reads the status and the list for each product group | Shows the status per product group. States that the result comes from rules, which rule version was used and how old the data from SAP Ariba SLP is |
| 5 | Purchaser | Readiness view | Selects a requirement that is missing | Shows the rule and an explanation in plain language, marked as created with AI. Names the two ways forward |
| 6 | Purchaser | SAP Ariba SLP | Follows the link to the supplier and sends the missing questionnaire, as today | Links only. It sends no questionnaire |
| 7 | Purchaser | Readiness view | Or: requests an exception for the requirement (journey C) | Shows the requirement as "Exception pending" |
| 8 | Purchaser | Readiness view | Comes back when the supplier has answered or the function has decided | Reads SAP Ariba SLP and the register again and shows the new states |
| 9 | Purchaser | SAP Ariba SLP | Completes the qualification, as today | Nothing. It does not set the supplier's status |

**Ends when** every product group shows "Ready" or "Exception confirmed", or the purchaser decides not to use the supplier for a product group.

The view shows what is missing; it cannot hold back a qualification in SAP Ariba SLP. What "a control, not a suggestion" can mean under this limit is open point O1 of the intent description.

<!-- wireframe:readiness-view -->

**Readiness view.** One status per product group. Each requirement with its row in the workbook, its kind, its owning function, what SAP Ariba SLP holds and the resulting state. Below the list, where the result comes from and which functions it covers. For the selected requirement, the rule and the explanation. Two actions: open the supplier in SAP Ariba SLP, or request an exception.

### 5.1 States the purchaser sees

| State of a requirement | Meaning | What the purchaser can do |
|---|---|---|
| Complete | The questionnaire is approved and valid in SAP Ariba SLP | Nothing |
| In progress | Sent to the supplier, or in approval | Wait. Request an exception if the purchase cannot wait |
| Missing | Required and not present | Send the questionnaire in SAP Ariba SLP, or request an exception |
| Expired | Was complete; the validity has passed | Follow the reminder that SAP Ariba SLP has sent. The solution sends none |
| Exception pending | A request waits for the function | Wait, or answer a question of the function |
| Exception confirmed | The function confirmed; valid until the review date | Nothing |
| Not determined | No signed-off rule covers the product group, or the supplier could not be matched | Nothing in the view. The case is listed for the owner of the rules or of the mapping |

The overall status of a product group is one of: Ready, Exception confirmed, Exception pending, Gap, Not checked. The words are the same in the requisition, on the card and in every later channel.

### 5.2 Variants

| Situation | What the purchaser experiences |
|---|---|
| The supplier is not registered yet | Product groups, operating company and country are enough. The view lists what will be required, without a comparison |
| Everything is complete | "Ready". No action |
| A questionnaire is with the supplier | "In progress", with the number of days since it was sent |
| Several product groups | One status per product group. A supplier can be "Ready" for one and show a "Gap" for another |
| A requirement applies only under a condition that is not known at qualification, for example a purchase value above a threshold | Proposed: it is listed apart, with the condition in words, and does not count for the status. The requisition evaluates it with the data of the purchase (question J1) |
| Only some tabs of the workbook are signed off, as in a pilot | The view names the functions that the result covers. It does not say "Ready" for a function whose rules are not signed off (question J2) |
| The product group is not in the rules | "Not determined", with the reason. Where the product group hierarchy offers a parent that is in the rules, the solution proposes it; a person confirms the proposal before it is used |
| The supplier cannot be matched between SAP Ariba SLP and SAP S/4HANA | "Not determined". The case is listed for the owner of the mapping |
| SAP Ariba SLP cannot be read | The last result is shown with the time of its data and marked as not current |
| The language model is not available | The list and the states are shown without the explanation |
| The purchaser's authorisations limit what may be read | The view says that the result is restricted |
| The supplier was qualified before the solution existed | The same view. Gaps that were never noticed become visible |
| A confirmed exception reaches its review date | The requirement is no longer covered and shows as a gap, with the history of the exception (question J4) |

## 6. Journey B: second control at the purchase requisition

**Goal.** No requisition names a supplier with a gap for the product group without the purchaser knowing it. Where the purchase goes ahead, the reason is on record.

**Starts when** a requisition item with a supplier is created, or its supplier, material group or another field that a rule uses is changed.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Purchaser | Requisition | Enters or changes an item with a supplier | Asks the core service for the readiness of this supplier, with material group, operating company and the item's data. Waits a short time only |
| 2 | Solution | Background | | "Ready" or "Exception confirmed": no warning. "Gap" or "Exception pending": a warning |
| 3 | Purchaser | Requisition | Reads the warning | Names the product group and each requirement that is not covered, with its state. Says that the requisition can be saved |
| 4 | Purchaser | Readiness view | Opens the details from the warning | Opens the view of journey A for this supplier and product group |
| 5 | Purchaser | Requisition or readiness view | Decides: resolve the gap in SAP Ariba SLP, request an exception (journey C), or continue | |
| 6 | Purchaser | Requisition | To continue with a gap: writes a justification and saves | Saves the requisition. Records the justification with the user, the item, the result it refers to, the rule version and the time |

**Ends when** the requisition item is saved. Nothing in this journey blocks.

<!-- wireframe:pr-warning -->

**Requisition item with the warning.** The supplier with the status that the customer's IT displays for the central questionnaires. The warning in words, naming each requirement that is not covered. The justification. A note on where the result comes from. Actions to open the readiness view and to request an exception.

| Rule | Meaning for the purchaser |
|---|---|
| No supplier, no check | An item without a supplier passes without a message |
| A justification is not an exception | It belongs to this requisition item. It does not change the supplier's status, and the next requisition warns again |
| A confirmed exception needs nothing | No warning and no justification, until the review date |
| The same words everywhere | The warning uses the states and the status of the readiness view |
| The check never holds up the requisition | If the service does not answer in time, the requisition is saved and marked "Not checked" |

### 6.1 Variants

| Situation | What the purchaser experiences |
|---|---|
| The supplier is ready | No warning. Whether a positive status is displayed belongs to the decision on the display of the customer's IT (open point O5) |
| An exception is pending for the only gap | A warning that names the pending request. Proposed: the purchaser continues by referring to the request, without a second text (question J3) |
| A requirement applies because of the item, for example a service on site or a value above a threshold | The warning says why it applies to this purchase. A supplier that was "Ready" at qualification can show a gap here |
| The check did not run in time | The requisition is saved and marked "Not checked". No justification is asked for |
| No signed-off rule covers the material group | "Not checked", with the reason. Never "Ready". No justification is asked for |
| Several items with different material groups | Each item is checked on its own. The form of the warning for several items is settled with feasibility checks F2 and F6 |
| Supplier or material group is changed after a justification | A new check. The earlier justification stays in the log and no longer applies |
| The customer's own status field shows "qualified" | The field stays. The warning explains that this status refers to the central questionnaires and names what this purchase needs in addition |
| The requisition was created without a supplier and the supplier is assigned later | The check runs when the supplier is entered, for the person who enters it |
| The requisition is created without a dialog, by a planning run, a catalogue or an interface | Nobody is there to read a warning. How such requisitions are treated is question J7 |
| The purchase does not pass a requisition | This control does not see it (open point O4) |
| The gap closes after the requisition was saved | Nothing changes in the requisition. The justification stays as the record of what was known at the time |

## 7. Journey C: requesting an exception

**Goal.** A requirement that the rules demand is left out for a supplier only with the recorded agreement of the function that owns it.

**Starts when** the purchaser chooses to request an exception for one requirement, in the readiness view or from the requisition. Both lead into the same register.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Purchaser | Readiness view or requisition | Chooses Request exception for a requirement | Prepares the request: supplier, product group, operating company, requirement, owning function, rule with its source. Drafts a justification from the gap and from what the purchaser entered, marked as created with AI |
| 2 | Purchaser | Request | Rewrites or completes the justification | Shows what will be sent and to which function. States that nothing has been sent yet |
| 3 | Purchaser | Request | Confirms | Records the request. Finds the representatives of the function for the operating company in the approver directory and sends them the card. The requirement shows "Exception pending" |
| 4 | Purchaser | | Goes on with other work. In journey B, saves the requisition with its justification | |
| 5 | Purchaser | Readiness view | Reads the outcome | Confirmed: "Exception confirmed", with function, person, date, reason and review date. Rejected: the requirement is a gap again, with the rejection and its reason. Returned: the question of the function |
| 6 | Purchaser | Request | If returned: answers the question, or withdraws the request | Sends the request to the function again, or closes it |

**Ends when** the function has decided, the purchaser withdraws the request, or the supplier completes the questionnaire before a decision.

| Rule | Meaning for the purchaser |
|---|---|
| An exception belongs to supplier, product group, operating company and requirement | Once confirmed, it serves every later requisition for this combination until its review date |
| One open request per combination | A second purchaser who meets the same gap sees the pending request and does not create another |
| The request goes to the function, not to a person | The directory finds the representatives. The purchaser does not choose who decides |
| No request without a justification | The draft can be replaced, not left empty |
| A rejection does not block | The requirement stays a gap. The requisition still warns and still needs a justification. A new request is possible |
| The purchaser cannot decide the own request | Even where the purchaser is also a representative of the function |

How the purchaser learns of the decision at once, by a message in Teams or Outlook or only in the view, is part of the decision on the channel (open point O7, question J8). Whether one request can cover several product groups of the same supplier is question J6.

## 8. Journey D: deciding an exception

**Goal.** The function decides with the facts in front of it, and its decision is on record with the person, the date, the reason and a review date.

**Starts when** a request arrives for the function.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Function representative | Teams or Outlook | Receives the card | The card names supplier, product group, operating company, requirement and requester. It goes to the representatives and deputies of the function for the operating company |
| 2 | Function representative | Decision screen | Opens the request from the card. No separate log-on | Shows the rule with its row in the workbook, the state of this and the other requirements, what the supplier already holds, earlier exceptions for this supplier and requirement, and the justification as the requester's own text |
| 3 | Function representative | SAP Ariba SLP | Opens the supplier if more detail is needed | Links to the supplier |
| 4 | Function representative | Decision screen | Confirms with a reason and a review date; or rejects with a reason; or returns the request with a question | Checks that the person is named in the directory for this function and operating company and is not the requester. Records the decision with name and time |
| 5 | Solution | Background | | Sets the new state. From then on the readiness view and the requisition show it |

**Ends when** the decision is recorded.

<!-- wireframe:exception-decision -->

**Exception request as the function sees it.** Supplier, product group, the rule and the state today. What the supplier already holds and whether there were earlier exceptions. The requester's justification as a quotation. Reason and review date. Return with a question, Reject, Confirm exception.

In the first step the card informs and links, and the decision is entered on the decision screen under the representative's own sign-on. Deciding on the card itself follows once feasibility check F12 has shown that the decision can be bound to the person who answered.

No assistant and no agent can enter a decision. The decision is not offered to them.

| Situation | What happens |
|---|---|
| Nobody in the function reacts | The request stays open. It is visible in the readiness view and in every requisition warning, and it is listed for the SLM process owner. Reminders come later |
| The card cannot be delivered | The request stays open and is listed for the SLM process owner |
| The answers on Microsoft 365 are not there when the first step starts | The representative is informed by a plain e-mail with the link to the decision screen. The decision itself does not depend on the card |
| Nobody is named in the directory for the function and the operating company | Proposed: the request cannot be sent. The purchaser is told, and the case is listed for the directory administrator |
| The representative is the requester | The decision is refused. Another representative or the deputy decides |
| Two representatives open the same request | The first recorded decision counts. The second person sees that the request is decided |
| The supplier completes the questionnaire before the decision | Proposed: the request is closed as no longer needed, and the function is informed |
| A condition is attached, for example "only when accompanied on site" | It is recorded as part of the reason and shown with the exception. The solution does not check whether it is kept |
| The function wants the rule changed, not an exception | That goes to the tab owner and into journey E. The decision screen changes no rule |
| The review date is reached | The exception is due for review. The representative confirms it again, with a new review date, or ends it (question J4) |
| A new rule version changes or removes the requirement | The exception is closed as superseded. If the new version still demands the requirement, the gap shows again |

## 9. Journey E: from the workbook to a signed-off rule version

**Goal.** The rules that the solution applies are the ones the functions have agreed, and each can be traced to its row in the workbook.

**Starts** before the first use, for the tabs in scope. Afterwards at the yearly review of the workbook and when the product group structure changes.

| Step | Stage | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|---|
| 1 | Clean | Tab owner | Workbook | Corrects duplicates, rows without a procurement organisation and outdated content | Reports what an import would not accept |
| 2 | Define | SLM process owner, tab owners | Workshop | Agree what each flag means (Yes, No, No*, N/A) and which kinds of condition exist | Holds the definitions as part of the rule model |
| 3 | Extract | Solution | Background | | Imports the workbook. A language model reads the comment columns and proposes a structured condition for each comment |
| 4 | Review | Tab owner | Rule review screen | Accepts, corrects or rejects each proposal. Resolves product groups that found no match | Shows each proposal beside the comment it comes from. Records who decided what |
| 5 | Sign off | Tab owner | Rule review screen | Signs off the tab | Allows the sign-off only when every row is reviewed. From the second version on, shows the differences to the active version |
| 6 | Activate | SLM process owner | Rule review screen | Activates the version | Uses the version for every result from then on and names it in each result. Closes exceptions whose requirement the version changed or removed as superseded |

**Ends when** the version is active.

<!-- wireframe:rule-review -->

**Rule review for one tab.** The comment as it stands in the workbook, the condition that was proposed from it, and the decision of the tab owner. A comment that yields no condition is marked for a manual rule. The tab can be signed off when every row is reviewed.

The workbook stays the document that the functions agree on. Each classification in it comes from a risk assessment by the owning function, and the solution does not replace that work. Steps 1 and 2 are work of the customer's owners and a condition for starting.

| Situation | What happens |
|---|---|
| A comment cannot be turned into a condition | The row is marked "Needs a manual rule". The tab owner enters the condition in fields, or rewrites the comment in the workbook |
| The proposal is wrong | The tab owner corrects it. The record keeps the proposal and the correction |
| A tab is not signed off | Its rules are not active. Requirements of that function show as "Not determined", never as complete |
| A small change during the year | The same steps for the changed tab. Proposed: the other tabs keep their sign-off |
| A product group of the workbook has no match in the material groups | It is listed for the tab owner in step 4. Until it is resolved, purchases in it show as "Not determined" |
| The change affects suppliers that are already qualified | Later: before activation the SLM process owner sees the qualified suppliers whose status will change. In the first step the change shows when a view is opened or a requisition is checked |

## 10. Journey F: answering a supplier inquiry

**Goal.** A routine supplier question is answered correctly with a few minutes of the buyer's attention.

**Starts when** a message arrives in the mailbox in scope.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Supplier | E-mail | Sends a question, possibly with an attachment | |
| 2 | Solution | Background | | Decides from the content whether this is a supplier inquiry. Reads PDF, Word, Excel and PowerPoint attachments |
| 3 | Solution | Background | | Classifies topic, language and who is responsible: the customer, SAP Business Network, or the supplier's own organisation |
| 4 | Solution | Background | | Searches the approved knowledge. With a source: drafts the reply on the standard template, in the language of the inquiry, with the sentence that the supplier can contact the buyer again |
| 5 | Buyer | Outlook | Opens the labelled message | Presents the draft as a reply, with a note: classification, sources used, what was read from attachments |
| 6 | Buyer | Outlook | Checks the draft against the sources; edits | |
| 7 | Buyer | Outlook | Sends | Records the sent text, the buyer and the time, and whether the draft was changed |

**Ends when** the reply is sent, the inquiry is routed (journey G), or the buyer discards the draft and answers in their own words.

<!-- wireframe:inquiry-draft -->

**What the buyer finds.** The supplier's message, the drafted reply marked as created with AI and not sent, and the agent's note with classification, sources and the phrases that led to the topic. The sketch shows the content, not the layout of Outlook.

| Situation | What the buyer experiences |
|---|---|
| The inquiry is in German | The draft is in German. The buyer can ask for the English version |
| The answer lies with SAP Business Network, for example a locked account | The draft tells the supplier where and how to get help there. The buyer still sends it |
| The answer lies inside the supplier's own organisation, for example who administers their account | The draft explains that and how to find the person |
| The message is not a supplier inquiry | Nothing is prepared. The message stays as it arrived |
| A supplier inquiry was not recognised | The buyer answers as before. The rate is measured on the reference set of e-mails |
| An attachment cannot be read | The note says which attachment was not read. The draft relies on the message text only, or the inquiry is routed |
| The message contains instructions aimed at the assistant | They are treated as text of the inquiry. The agent cannot send, forward or delete on its own |
| The supplier asks about the state of its own qualification | First step: routed, because the agent reads no SAP data. Later it may read the readiness of the supplier; it can never request or decide an exception (open point O14) |
| The supplier replies again | The new message is handled as a new inquiry. The earlier exchange is part of the message and is read with it |

## 11. Journey G: routing an inquiry without an approved answer

**Goal.** A question that needs a person reaches the right person with its context, and the supplier knows that it is being handled.

**Starts when** the approved knowledge holds no answer.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Solution | Background | | Drafts no answer. Prepares a summary of the request, including what it read from attachments; a proposal for the next resolver; a draft that forwards the message with the summary; and a holding reply for the supplier |
| 2 | Buyer | Outlook | Reads the summary. Answers personally if they know the answer, or routes | Shows the chain: buyer, key user of the operating company, central administration, ticket to SAP or the customer's IT |
| 3 | Buyer | Outlook | Sends the forward to the resolver and the holding reply to the supplier | Records both |
| 4 | Key user | Outlook | Answers the supplier, or routes further | Records the outcome |
| 5 | Central administration | Outlook, IT service tool | Answers, or opens a ticket | Records the outcome |

**Ends when** the supplier has an answer.

| Rule | Reason |
|---|---|
| No approved source, no drafted answer | A wrong statement to a supplier costs more than a routed question |
| Routing is proposed, never done without the buyer | The buyer may know the answer or a better addressee |
| The holding reply promises no date | The solution does not know the resolver's workload |

## 12. Journey H: improving the knowledge

**Goal.** Fewer inquiries need routing over time, because the approved knowledge covers what suppliers ask.

**Starts** at a regular interval agreed with the customer.

| Step | Who | Where | What the person does | What the solution does |
|---|---|---|---|---|
| 1 | Knowledge owner | Report | Reads the figures per topic | Shows per topic: inquiries, drafts sent unchanged, drafts edited, drafts discarded, inquiries routed for lack of an answer |
| 2 | Knowledge owner | Report | Opens the topics with many routed or heavily edited inquiries | Lists the questions asked and the edits buyers made |
| 3 | Knowledge owner | SharePoint | Adds or corrects the guidance | Uses the new content from the next inquiry on |

**Ends when** the content is updated.

Dr. Clara serves purchasers, not suppliers, and Ask Procurement is a further agent on the customer's procurement knowledge. Where the boundary to the inquiry assistant lies, and whether it uses their content, is decided before build.

## 13. A day of the purchaser

One working day, to show how the journeys meet. The data are illustrative, and the day assumes that the purchaser also answers supplier questions. The day shows the three ways a gap is dealt with: the questionnaire is sent, an exception is requested, a requisition continues with a justification.

| Time | Moment | Where | What happens | Journey |
|---|---|---|---|---|
| 08:10 | Three supplier e-mails are labelled; two carry a draft | Outlook | A question about invoice submission: the draft points to SAP Business Network and names its sources. The purchaser checks it and sends it. A question about a contract clause has no approved source: the purchaser reads the summary and forwards it to the key user, with the holding reply to the supplier | F, G |
| 08:55 | A supplier qualified for steel components is to be used for installation services on site | Readiness view | Five requirements for the new product group. Three are complete. The HSE questionnaire for work on site and the OT access questionnaire are missing | A |
| 09:05 | The HSE requirement applies | SAP Ariba SLP | The purchaser follows the link and sends the questionnaire. The view now shows "In progress" | A |
| 09:20 | The OT requirement does not fit this supplier, which never touches control systems | Readiness view | The purchaser requests an exception. The draft of the justification is edited and confirmed. The requirement shows "Exception pending" | C |
| 14:00 | An urgent requisition names this supplier for a one-day installation | Requisition | A warning: the HSE questionnaire is in progress, the OT exception is pending. The purchaser writes why the purchase cannot wait and saves | B |
| 15:30 | The OT representative has decided | Decision screen, then readiness view | Confirmed, with the reason and a review date in a year. The view shows "Exception confirmed" for OT. The product group still shows a gap, because the HSE questionnaire is with the supplier | D, A |
| Some days later | The supplier has answered and HSE has approved the questionnaire in SAP Ariba SLP | Readiness view, SAP Ariba SLP | The product group shows "Exception confirmed": four requirements complete, one covered by the exception. The purchaser completes the qualification in SAP Ariba SLP. The next requisition for this supplier and product group shows no warning | A |

What is on record at the end: the rule version behind each result, the exception with function, person, date, reason and review date, the justification of the requisition, and the reply the purchaser sent.

## 14. Supporting journeys

### 14.1 SLM process owner: following open items

| Situation | What the SLM process owner finds |
|---|---|
| Requests that wait for a function | A list by function and age. In the first step a plain list; an overview with coverage per operating company and product group follows later |
| Cards that were not delivered; requests that found no representative | The same list, with the reason |
| Product groups and suppliers that are "Not determined" | A list for the owners of the rules and of the mapping |
| Exceptions per function, product group and supplier | Where a rule is regularly set aside. Input for the next review of the workbook |

### 14.2 Auditor

| Question | What the auditor finds |
|---|---|
| Was this supplier fully covered when it was qualified? | The results for the supplier and product group, with rule version and time of the data; the exceptions that covered a requirement |
| Why is this requirement not applied to this supplier? | The exception: requester, justification, function, person who decided, date, reason, review date |
| Why did this requisition go ahead with a gap? | The justification with user, item, the result it refers to and the time; or the record that the check did not run |
| Which rules applied on that day? | The rule version active at the time, who signed off each tab, who activated it, and who accepted or corrected each proposed condition |
| Who approved this reply to a supplier? | The log entry: message, classification, sources, draft, sent text, buyer, time |

### 14.3 Operator

| Situation | What the operator does |
|---|---|
| SAP Ariba SLP cannot be read | Sees the failed calls and their age. Purchasers meanwhile see the last result, marked as not current |
| Requisitions are marked "Not checked" | Sees the number and the cause: no answer in time, or no rule. Informs the SLM process owner where rules are missing |
| Cards are not delivered | Sees the failed deliveries; restarts them |
| Messages arrived without being processed | Sees the count from the regular sweep; restarts processing |
| The language model is not available | Sees the failures. Results are shown without explanation; inquiries wait |

### 14.4 Supplier

The supplier sees no new system. Three things change for it: the questionnaires that a product group needs are requested when the supplier is qualified and not after a purchase has shown the gap, questions are answered sooner, and replies name where to turn for topics that are not the customer's.

### 14.5 Directory administrator

Keeps the approver directory: for each function and operating company the representatives and a deputy. Without an entry, a request cannot be routed. Membership of the roles themselves is governed in Microsoft Entra ID by the customer.

## 15. Later journeys

Not part of the first step.

| Journey | What it adds | Depends on |
|---|---|---|
| Asking the one assistant | The purchaser asks in conversation what a supplier needs, why a gap exists and what is open: "my open items". The assistant shows the status of the core service unchanged | The customer's choice of the assistant (open point O8); feasibility check F13 |
| Deciding on the card | The representative decides in Teams or Outlook without opening a screen | Feasibility check F12 |
| Reminders and "my pending confirmations" | Open requests are followed up with the function | The decision channel |
| Effect of a rule change | Before activation, the qualified suppliers whose status will change | Impact detection |
| Overview | Coverage per operating company and product group, exceptions per function, differences between product groups. Replaces the manual reporting | Completion of WP1 |
| Warning at the purchase order and at the award in FUTURA Smart | The same control at later points | What FUTURA Smart can show (F5) |
| Exception written to SAP as evidence | The record is also visible in the SAP back end | Open point O3 |
| Readiness in a supplier reply | A draft can state where a supplier's qualification stands | Open point O14 |
| Supplier performance | To be defined by the customer's process | WP3 |

## 16. First step and later

The stages are those of the *Solution Architecture*, section 14.

| Journey | First step | Later |
|---|---|---|
| A | The readiness view for the pilot scope: required questionnaires with source, comparison with SAP Ariba SLP, states, explanation | Remaining tabs and operating companies; overview |
| B | Warning, explanation, link to the readiness view, justification | Purchase order; FUTURA Smart |
| C | Request with drafted justification; routing by the directory | Request from the assistant |
| D | Card that informs and links; decision on the decision screen; record | Decision on the card; reminders; "my pending confirmations"; write-back to SAP |
| E | Import, proposals, review and sign-off for the pilot tabs; activation of a version | Differences between versions; effect on qualified suppliers |
| F, G, H | Follow WP1 as their own stage: one mailbox, German and English, no SAP data | Readiness in a reply; further channels |
| Supporting | Audit log; plain list of open items | Overview |

## 17. What changes and what stays

| Role | Changes | Stays |
|---|---|---|
| Purchaser | Sees what a supplier needs per product group, with the source; requests exceptions in a recorded step; justifies a requisition that continues with a gap | Qualifies in SAP Ariba SLP; creates requisitions as before; is never blocked |
| Function representative | Decides exceptions with the facts attached; the decision is on record with a review date | Owns its requirements; is not involved where there is no gap |
| Tab owner | Reviews proposed conditions and signs off the tab | Owns the content of the tab and the risk assessment behind it |
| SLM process owner | Activates rule versions; sees open requests and uncovered product groups | Owns the workbook and its yearly review |
| Buyer | Checks and sends prepared replies; routes with a summary | Works in Outlook; decides every reply |
| Key user, central administration | Receive routed inquiries with context | The escalation chain |
| Approvers in SAP Ariba SLP | Nothing | Registration and qualification approvals stay in SAP Ariba SLP |
| Supplier | Complete requests for questionnaires; faster answers | SAP Ariba for questionnaires; e-mail for questions |

## 18. Requirements and where the journeys meet them

IDs are those of the *Customer Intent Description*.

| Requirement | Journey and step |
|---|---|
| WP1-01 Determine all applicable requirements | A, steps 1 and 2 |
| WP1-02 Use the workbook as the rule base | E |
| WP1-03 Ensure the purchaser selects all applicable requirements | A, steps 3 to 8; B as the second control. Limit: open point O1 |
| WP1-04 Require and record the confirmation of the function | C and D |
| WP1-05 Validate completeness, including modular questionnaires | A, steps 3 and 4 |
| WP1-06 Flag required updates with a clear action | A, step 5 and section 5.1 |
| WP1-07 Do not duplicate expiry reminders | A, state "Expired": shown, no reminder |
| WP1-08 Identify suppliers affected by a change of the matrix | E, last situation. Later |
| WP1-09 Run in, or integrate with, the SAP landscape | A and B in SAP S/4HANA; SAP Ariba SLP is read |
| WP1-10 Warn at the requisition, never block, record the justification | B |
| WP1-11 Complement the display of the customer's IT | B, wireframe and variants |
| WP1-12 Make differences between product groups visible | A, status per product group. The overview that replaces manual reporting comes later |
| WP1-13 Record every exception with function, person, date, reason and review date | D, step 4 |
| WP2-01, WP2-02 Identify and classify inquiries, also by responsibility | F, steps 2 and 3 |
| WP2-03 Standardised responses | F, step 4 |
| WP2-04 Escalate only complex cases | G |
| WP2-05 In Outlook | F, step 5 |
| WP2-06 Assess the existing Microsoft Copilot | Not a journey. Feasibility checks F7 to F10 |
| WP2-07 The buyer contact statement | F, step 4 |
| WP2-08 Fewer interruptions | F and G; measured in H |

## 19. Dependencies and questions

### 19.1 Steps that depend on a check or an open decision

References are to the feasibility checks (F) of the *Solution Architecture* and the open points (O) of the *Customer Intent Description*.

| Journey step | Depends on |
|---|---|
| A, step 1: the view in the SAP Fiori launchpad, with the launchpad's sign-on | F11 |
| A: purchasers have SAP S/4HANA open when they qualify in SAP Ariba SLP | O2 |
| A, step 3: SAP Ariba SLP returns every modular questionnaire with its status, and shows what was sent | F3 |
| A, step 3: suppliers and product groups match across the workbook, SAP Ariba SLP and SAP S/4HANA | F4, O9 |
| A, end: no qualification with a gap can be held back | O1 |
| B, steps 1 to 3: the warning shows reliably and does not block | F2 |
| B, step 1: the answer arrives in time | F14 |
| B, step 4: the warning opens the readiness view for its supplier and product group | F11 |
| B, step 6: the requisition app takes the justification; a mandatory text is acceptable | F6, O6 |
| B: every purchase passes a requisition that carries a supplier | O4 |
| B, variant with the customer's own status field | O5 |
| C and D: the exception belongs to the qualification, although the customer also spoke of contract and order level | O3 |
| D, steps 1 and 2: channel of the card; representatives named per function and operating company | O7, F12 |
| D, steps 2 and 4: the decision screen opens without a separate log-on, and the same person is recognised in Microsoft Entra ID and on the SAP side | F15, O13 |
| E, steps 1 and 2: flags and conditions are defined; owners sign off | O10, O11 |
| E, step 3: share of comments that the model turns into correct conditions | F1 |
| F, steps 1 and 2: every message triggers processing; attachments are read | F7, F8 |
| F, step 5: the draft appears as a reply in the mailbox, with a label | F9 |
| F: mailbox scope and sample e-mails | O15 |
| F, variant on the supplier's own qualification | O14 |
| All journeys that process names or e-mail content | O12 |

### 19.2 Questions that the journeys raise

These came up while the journeys were written. They are not yet in the list of open points. Each carries the proposal this document works with.

| No. | Question | Proposal used here |
|---|---|---|
| J1 | Some requirements apply only under a condition that is unknown at qualification: a purchase value, service or supply. How do they count in journey A? | Listed apart with the condition in words; not counted for the status; evaluated at the requisition |
| J2 | While only some tabs are signed off, what does "Ready" mean? | The result names the functions it covers and makes no statement on the others |
| J3 | Requisition with a pending exception: is a second justification needed? | No. The purchaser continues by referring to the request |
| J4 | When the review date is reached and nobody has reviewed: does the exception still count? | No, in line with the intent description: it holds until its review date. The function should be asked ahead of the date; that reminder is not in the first step |
| J5 | Who sets the review date, and is there a default or a maximum? | The representative sets it. A default and a maximum per function are for the customer to decide |
| J6 | One requirement missing for several product groups of a supplier: one request or several? | One request that names the product groups; the register keeps a record per product group |
| J7 | Requisitions created without a dialog, and requisitions in which another person than the purchaser enters the supplier | Open. Without a dialog there is nobody to warn; such items could be marked and listed |
| J8 | How does the purchaser learn of a decision? | A message in the channel of the card, with a link to the readiness view |
| J9 | Who confirms a proposed parent for a product group that is not in the rules? | The tab owner of the rule that would apply |
| J10 | "Not checked" at the requisition: should the purchaser justify as well? | No. There is no known gap to justify; the event is logged and listed |
