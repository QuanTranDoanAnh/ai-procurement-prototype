# Demo script

Version 3.1 · 2 December 2026 · Status: draft for review by the project owner

Version 3.1 says in Flow B that the prototype shows requisition items. The steps are unchanged.

This version replaces version 2. It follows version 3 of the prototype brief. The steps are the acceptance basis for the slices; the column "Slice" names the slice of `docs/slices/` that builds the step.

The flows carry the letters of the journeys in `docs/standards/procurement-ai-user-journeys.md`: A readiness, C exception request, B requisition, D decision, E rule base, F supplier inquiry. They are shown in this order, because it is the order of a purchaser's day.

Operating companies, product groups, questionnaires, rules, comments, suppliers, e-mails and knowledge articles in this script are illustrative. They are replaced when the customer provides a test extract of the workbook and sample e-mails.

## People in the demo (mock users)

| User | Role | Sign-in name |
|---|---|---|
| Anna Becker | Purchaser and buyer, Operating Company A | `anna` |
| Jonas Weber | Representative of the OT function for Operating Company A | `jonas` |
| Katrin Vogel | Owner of the HSE tab of the workbook; representative of the HSE function for Operating Company A | `katrin` |
| Miriam Scholz | SLM process owner | `miriam` |
| Ben Krüger | Second purchaser; deputy representative of OT. Used by tests and for questions from the audience | `ben` |

## Short run

About 15 minutes: A1 to A5, C1 and C2, B1 to B4, D1 to D6, F1 to F3 and F8. The other steps are variants for questions.

## Flow A: readiness when a supplier is qualified

Starting situation. Nordwind Metall GmbH (supplier 100482) works for Operating Company A in Germany. It is qualified for the product group "Steel components" and is now to be used for "On-site installation services" as well. For that product group the active rule version 2026-12 requires five questionnaires:

| Requirement | Source | Kind | Function | In SAP Ariba SLP | State |
|---|---|---|---|---|---|
| Supplier registration | General tab, row 3 | Central | Procurement | Registered | Complete |
| Quality questionnaire | Quality tab, row 88 | Central | Quality | Approved, valid | Complete |
| Human rights questionnaire | Human Rights tab, row 41 | Central | Human Rights | Approved, valid | Complete |
| HSE questionnaire for work on site | HSE tab, row 214 | Modular | HSE | Not sent to this supplier | Missing |
| OT access questionnaire | OT tab, row 57 | Modular | OT | Not sent to this supplier | Missing |

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| A1 | Anna | Opens the tile "Supplier Qualification Readiness" | List of suppliers with number, operating company, country and "Product groups covered", for example "1 of 2", with text and semantic state. Filter bar and variant management | S6, S7 |
| A2 | Anna | Opens Nordwind Metall GmbH | Header: supplier, Operating Company A, Germany, "1 of 2 product groups covered". One status per product group: "Steel components: Ready", "On-site installation services: Gap". The five requirements of the starting situation. Below the table: "Determined by rule", rule version 2026-12, the time of the SAP Ariba SLP data "(simulated)", and "Functions with signed-off rules: Procurement, Quality, Human Rights, HSE, OT. Not covered yet: Cyber, Data Protection". No AI notice on the result. No status is shown in red | S7 |
| A3 | Anna | Selects the row "HSE questionnaire for work on site" | A second column opens: the rule (HSE tab, row 214: product group, operating companies in Germany, requirement), the state in SAP Ariba SLP, and an explanation in plain words with the AI notice. Two actions of equal weight: "Open supplier in SAP Ariba SLP (simulated)" and "Request exception" | S7 |
| A4 | Anna | Chooses "Open supplier in SAP Ariba SLP (simulated)", and there "Send questionnaire (simulated)" for the HSE questionnaire | The supplier page titled "SAP Ariba SLP (simulated)" with the questionnaires and their status. After the action the HSE questionnaire shows "Sent to supplier" with today's date | S7 |
| A5 | Anna | Returns to the readiness view | The HSE row shows "In progress", sent today. The product group still shows "Gap" | S7 |

Variants:

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| A6 | Anna | Looks at the product group "Steel components" of Nordwind Metall GmbH | Three requirements, all "Complete"; status "Ready". Apart from them, under "Applies under a condition": Quality management evidence, "for a purchase of EUR 50,000 or more" (Quality tab, row 96). It does not count for the status (position C5) | S7 |
| A7 | Anna | Opens Alpenblick Verpackung KG and chooses "Add product group", then "Logistics services" | Before: "Packaging materials: Ready". After: a second product group with its requirements, determined at once, some of them "Missing"; status "Gap" | S7 |
| A8 | Anna | Chooses "Check requirements without a supplier" and gives "On-site installation services", Operating Company A | The five required questionnaires with source, kind and function. No state, because there is no supplier to compare with | S7 |
| A9 | Anna | Opens Rheintal Logistik AG | "Handling of hazardous materials" shows "Expired" with the date. A text says that SAP Ariba SLP has reminded supplier and purchaser. The prototype offers no reminder | S7 |
| A10 | Anna | Opens the supplier whose only product group is "Drone inspection services" | Status "Not checked". The view says that no signed-off rule covers this product group. It does not say "Ready" | S7 |
| A11 | Anna | Opens Hansekontor Elektronik GmbH | "Electronic components: Exception confirmed". The row "Handling of hazardous materials" shows "Exception confirmed" with function HSE, the person, the date, the reason and the review date | S8 |
| A12 | Anna | Opens the supplier whose exception `EXC-1010` is past its review date | The requirement is a gap again. Its history shows the exception as "Due for review" since that date (position C8) | S8 |

## Flow C: requesting an exception

Continues on Nordwind Metall GmbH after step A5.

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| C1 | Anna | Selects the row "OT access questionnaire" and chooses "Request exception" | A working state, then the request: goes to "OT, Operating Company A"; object (supplier, product group, requirement, rule with OT tab, row 57); acting person; a drafted justification with the AI notice; effect "OT receives a card. Nothing changes in SAP Ariba SLP."; the note "Nothing has been sent yet."; Cancel, Edit, Confirm | S8 |
| C2 | Anna | Chooses "Edit", changes the justification, then "Confirm" | The row shows "Exception pending" with the time. The product group still shows "Gap", because the HSE questionnaire is in progress and has no request | S8 |
| C3 | Ben | Opens Nordwind Metall GmbH and selects the row "OT access questionnaire" | "Exception pending", with the number of the request and its requester. A second request is not possible | S8 |

## Flow B: second control at the purchase requisition

Continues after step C2. The prototype shows requisition items: one row in the list and one page per item. Each requisition named below has one item, item 10; "requisition 10004512" means that item.

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| B1 | Anna | Opens the tile "Purchase Requisitions (simulated)" | List of requisition items with requisition and item number, short text, supplier, material group, value, the column "Qualification" with one of the status words, and the column "Qualification status (existing display)" | S6, S9 |
| B2 | Anna | Opens requisition 10004512 | Supplier Nordwind Metall GmbH, material group On-site installation services, service, EUR 8,400. The field "Qualification status (display of the customer's IT, central questionnaires)" shows "Qualified". A warning above the content: for On-site installation services two of five requirements are not covered, namely the HSE questionnaire for work on site (In progress) and the OT access questionnaire (Exception pending with OT); the requisition can be saved; a justification is needed to continue | S9 |
| B3 | Anna | Chooses Save without a justification; then enters one and saves | First: a warning message asks for the justification. No error. Then: the requisition is saved. A note at the field says that the justification is recorded with her name and is not an exception. The history lists the check with its result and rule version, and the justification | S9 |
| B4 | Anna | Chooses "Open readiness view" | The readiness view of Nordwind Metall GmbH opens on the product group On-site installation services | S9 |

Variants:

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| B5 | Anna | Opens requisition 10004518, then lowers the value of the item to EUR 40,000 | Nordwind Metall GmbH, Steel components, EUR 62,400: a warning that Quality management evidence is missing, and that it applies because the value of the item is EUR 50,000 or more. After the change: no warning | S9 |
| B6 | Anna | Opens requisitions 10004521 and 10004525 | Alpenblick Verpackung KG: "Ready", no warning. Hansekontor Elektronik GmbH: "Exception confirmed", no warning and no justification | S9 |
| B7 | Anna | Opens requisition 10004530 | Material group Drone inspection services: "Not checked", with the reason that no signed-off rule covers it. Saving asks for nothing | S9 |
| B8 | Anna | Opens requisition 10004533 and enters the supplier Nordwind Metall GmbH | Before: no supplier, no status, no message. After: the check runs for the person who entered the supplier | S9 |
| B9 | Anna | Opens requisition 10004536 and saves | The only gap has the pending request `EXC-1007`. The warning names it. Saving asks her to confirm that she continues with reference to this request; no text is needed (position C7) | S9 |
| B10 | Anna | On requisition 10004512, changes the supplier | A new check. The history keeps the earlier justification and marks it as no longer applying | S9 |

## Flow D: deciding an exception

Continues after step B3.

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| D1 | Jonas | Opens the tile "Notifications (simulated)" | The cards addressed to him, newest first. The new one names supplier, product group, operating company, requirement and requester, and has one link, "Open request". It offers no decision | S8 |
| D2 | Jonas | Chooses "Open request" | The decision screen: requirement as title; requester, time, function, operating company; supplier; product group; rule and source; state today; what the supplier already holds; earlier exceptions; Anna's justification as a quotation. A line names the person who is signed in. Fields for reason and review date. Return with a Question, Reject and Confirm Exception with equal weight | S8 |
| D3 | Jonas | Enters a reason and a review date one year ahead, and chooses "Confirm Exception" | The decision is recorded with his name and the time. The card shows "Decided" | S8 |
| D4 | Anna | Opens Nordwind Metall GmbH in the readiness view | The OT row shows "Exception confirmed" with function, person, date, reason and review date. The product group still shows "Gap": the HSE questionnaire is in progress | S8 |
| D5 | Presenter | In "SAP Ariba SLP (simulated)", chooses "Approve questionnaire (simulated)" for the HSE questionnaire of Nordwind Metall GmbH; then opens the readiness view | The HSE row shows "Complete". The product group shows "Exception confirmed". The header shows "2 of 2 product groups covered" | S8 |
| D6 | Anna | Opens requisition 10004512 again | "Qualification: Exception confirmed" and no warning. The justification of step B3 stays in the history, as the record of what was known then | S9 |

Variants:

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| D7 | Jonas, then Anna | Jonas opens request `EXC-1007` and chooses "Return with a Question". Anna opens the supplier, answers and sends the request again | The requirement stays "Exception pending" and shows the question. After her answer the request is with OT again, with question and answer in its history | S8 |
| D8 | Katrin | Opens request `EXC-1009` and rejects it with a reason | The requirement is "Missing" again and shows the rejection with its reason. A new request is possible. A requisition for this supplier and product group still warns | S8 |
| D9 | Jonas | Chooses "Confirm Exception" without a review date | The decision is refused with a message that names the missing field | S8 |
| D10 | Ben | As requester of a request to OT, opens it and tries to decide | Refused: the requester cannot decide the own request | S8 |

## Flow E: from the workbook to a signed-off rule version

Rule version 2027-01 is in review. Its HSE tab has eight rows with a comment; six are decided, rows 245 and 302 are open.

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| E1 | Katrin | Opens the tile "Qualification Rules" | Rule versions: 2026-12 "Active", 2027-01 "In review", each with import date and number of rules | S10 |
| E2 | Katrin | Opens version 2027-01 | The tabs of the workbook with their state: General, Quality, Human Rights and OT "Signed off"; HSE "In review, 6 of 8 comments decided"; Cyber and Data Protection "Not in scope" | S10 |
| E3 | Katrin | Opens the proposals of the HSE tab | One row per comment: row of the workbook, product group, the comment as written, the proposed condition with the AI notice, the decision. Row 245 says that no condition could be derived | S10 |
| E4 | Katrin | Selects row 302 and chooses "Accept" | Second column: the comment "Yes for UK (CDM)", the proposed condition "Required if the country of the operating company is the United Kingdom", the rule it belongs to. Accept, Correct and Reject with equal weight. After the action: "Accepted" with her name and the time | S10 |
| E5 | Katrin | Selects row 245, chooses "Correct" and sets the condition "service on site" | "Corrected" with her name and the time. The record keeps the proposal and her condition | S10 |
| E6 | Katrin | Chooses "Sign Off Tab" | Possible only now that every row is decided. The tab shows "Signed off" with her name and the time | S10 |
| E7 | Miriam | Opens version 2027-01 and chooses "Activate" | 2027-01 is "Active", 2026-12 "Superseded". The action names what follows: results use the new version from now on | S10 |
| E8 | Anna | Opens the supplier of Operating Company B with the product group On-site installation services; then the supplier with exception `EXC-1003` | First: rule version 2027-01; "Construction site safety (CDM)" is "Missing" with its source HSE tab, row 302; status "Gap" where it was "Ready". Second: the exception is "Superseded", because the new version no longer demands the requirement | S10 |
| E9 | Miriam | Opens the tile "Open Items" | Requests that wait, by function and age; a card that was not delivered; the product group that no rule covers; the function that has no representative for Operating Company B in the directory | S10 |

Variants:

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| E10 | Katrin | Before step E4, looks at "Sign Off Tab" | Not available while a row is open, with the reason | S10 |
| E11 | Jonas | Opens the HSE proposals | He can read them. He cannot decide a proposal or sign off the tab, because he does not own it | S10 |
| E12 | Katrin | Chooses "Reject" for a row with the flag "No*" | Refused: the flag has no meaning without a condition; the row is accepted or corrected | S10 |

## Flow F: supplier inquiry in the mailbox

Seeded messages:

| ID | Language | Subject of the message | Attachment | Recognised as | Responsibility |
|---|---|---|---|---|---|
| M1 | English | Where to send invoices for purchase orders | none | Inquiry: invoice submission | Customer |
| M2 | German | Qualification questionnaire cannot be submitted | PDF, 2 pages | Inquiry: supplier questionnaire | Customer |
| M3 | English | Account on SAP Business Network is locked | none | Inquiry: SAP Business Network access | SAP Business Network |
| M4 | German | Request to adjust prices of a framework agreement | Excel | Inquiry: commercial terms | Customer, no approved answer |
| M5 | English | Who in our company administers our network account | Word | Inquiry: supplier account roles | Supplier |
| M6 | English | Invitation to a trade fair | PowerPoint | Not a supplier inquiry | none |
| M7 | English | Where does our qualification stand | none | Inquiry: qualification status | Customer, needs data the agent does not read |

The senders use different e-mail domains, one of them a public mail provider.

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| F1 | Anna | Opens the tile "Supplier Mailbox (simulated)" | The seven messages. Six carry topic, responsibility, language and the state "Draft ready" or "Needs routing". M6 carries "Not an inquiry" | S11 |
| F2 | Anna | Opens M1 | The message as received, as plain text. The agent's note with the AI notice: topic and responsibility with the phrases that led to them, and two knowledge articles with title and source. Apart from the note, a drafted reply in English on the standard template, ending with the sentence that the supplier can contact the buyer again, marked as a draft that has not been sent | S11 |
| F3 | Anna | Changes one sentence of the draft and chooses "Approve and Send" | "Sent (simulated)" with Anna as approver and the time. The sent text is the text she approved. The message state is "Answered" | S11 |
| F4 | Anna | Opens M2 | The note states "Attachment read" with file name and page count, and quotes the passage that was used. The draft is in German | S11 |
| F5 | Anna | Switches the draft to English and back to German | The draft changes language; her edits to one language are kept for that language | S11 |
| F6 | Anna | Opens M3 | Responsibility "SAP Business Network". The draft tells the supplier where and how to get the account unlocked. Approve and send as in F3 | S11 |
| F7 | Anna | Opens M5 | Responsibility "Supplier". The draft explains that the role is assigned inside the supplier's own organisation and how to find the administrator | S11 |
| F8 | Anna | Opens M4 | The note states that no approved answer was found. It summarises the request, including the figures read from the Excel attachment. It offers no answer. It proposes routing to the key user of the operating company and shows the chain: buyer, key user, central administration, ticket. A holding reply in German is drafted | S11 |
| F9 | Anna | Chooses "Route", checks recipient and summary in the confirmation, confirms; then approves the holding reply | "Routed (simulated)" to the key user; holding reply "Sent (simulated)". The message state is "Routed" | S11 |
| F10 | Anna | Opens M6 | "Not recognised as a supplier inquiry. Nothing was prepared." The attachment is listed, not read | S11 |
| F11 | Anna | Opens M7 | The note states that the answer needs the supplier's qualification data, which the agent does not read in this step. No answer is drafted; routing and a holding reply as in F8 | S11 |
| F12 | Anna | Opens the history of M1 | Received, classified, sources used, draft created, edited, approved by, sent, each with time | S11 |

## Closing steps

| Step | Action | Expected | Slice |
|---|---|---|---|
| Z1 | Open the launchpad with `sap-language=de` | Every label, message, status word, explanation and template text is German. The comments of the workbook and the suppliers' e-mails stay as written | S12 |
| Z2 | Run the reset command | Suppliers, questionnaires, requests, requisitions, rule versions and messages are back in their initial state; all flows run again | S12 |

## What the presenter should say is simulated

- SAP Ariba SLP, the requisition, the card and the mailbox are stand-ins for the real systems. The readiness view and the decision screen stand for apps that would run in the launchpad of SAP S/4HANA and on SAP BTP.
- The rule engine and the readiness check are real code running on illustrative rules.
- Explanations, drafted justifications, proposed conditions, classifications and drafted replies are prepared texts, not model output.
- Nothing is sent and no system is called.
- The positions C1 to C12 of the brief are questions to the customer, not agreed behaviour.
