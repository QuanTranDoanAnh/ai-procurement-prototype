# Demo script

Version 2 · 29 November 2026 · Status: confirmed by the project owner on 29 November 2026

This version replaces version 1. It follows version 2 of the prototype brief. The steps are the acceptance basis for the slices; the column "Slice" names the slice of `docs/slices/` that builds the step.

Product groups, questionnaires, e-mails and knowledge articles in this script are illustrative. They are replaced when the customer provides a test extract of the rule workbook and sample e-mails.

## People in the demo (mock users)

| User | Role | Sign-in name |
|---|---|---|
| Anna Becker | Purchaser and buyer | `anna` |
| Jonas Weber | Representative of the HSE function, confirms exceptions | `jonas` |
| Miriam Scholz | SLM process owner, owns the qualification rules | `miriam` |

## Flow A: qualification readiness at the purchase order (WP1)

Starting situation. Nordwind Metall GmbH (supplier 100482) is qualified for the product group "Steel components". Purchase order 4500018731 orders "On-site installation services" from the same supplier. For that product group the rule workbook requires five qualifications:

| Requirement | Type | Function | State in SAP Ariba SLP | Result |
|---|---|---|---|---|
| Supplier registration | Registration | Procurement | Complete | Met |
| Quality questionnaire | Questionnaire | Quality | Approved | Met |
| Human rights questionnaire | Questionnaire | Human Rights | Approved | Met |
| HSE questionnaire | Questionnaire | HSE | Not requested | Gap: missing |
| Access to operational technology | Modular questionnaire | OT | With the supplier for 12 days | Gap: in progress |

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| A1 | Anna | Opens the tile "Purchase Orders (simulated)" | List of purchase orders with supplier, product group, value and a column "Qualification Readiness" showing "Complete", "2 gaps" or "Exception confirmed" with text and semantic state | S1 |
| A2 | Anna | Opens purchase order 4500018731 | The order page. The field "Qualification status (existing display)" shows "Approved". A warning above the content says: the supplier is qualified for Steel components; this order is for On-site installation services, which needs five qualifications; two are not complete; the order can still be saved | S1 |
| A3 | Anna | Opens the section "Qualification Readiness" | The five requirements with type, function, state in SAP Ariba SLP and result. Below the table: "Determined by rule", the version of the rule workbook, and the time of the SAP Ariba SLP data "(simulated)". No AI notice on this section | S1 |
| A4 | Anna | Selects the row "HSE questionnaire" | A second column opens: the rule that requires it (product group, requirement, row of the workbook), the state for this supplier, and a link "Open in SAP Ariba (simulated)" | S1 |
| A5 | Anna | Opens the assistant and chooses the quick prompt "Why are there gaps although the supplier is qualified?" | A working state, then an insight card: the supplier's qualification covers another product group; which two requirements differ and why they apply here. AI notice, source and time on the card | S2 |
| A6 | Anna | Types "Prepare an exception request for the HSE questionnaire" | An action card "Request exception": addressed to HSE; object (order, supplier, requirement); acting person; a drafted justification; validity "this purchase order only"; effect "HSE receives a task. The order is not blocked."; the note "Nothing has been sent yet."; Cancel, Edit, Confirm | S2 |
| A7 | Anna | Chooses "Edit", changes the justification, then "Confirm" | A result card: request sent to HSE. The row "HSE questionnaire" now shows "Exception requested" with the time | S2 |
| A8 | Anna | Saves the order | The order is saved. A message says that two gaps are open and one exception request is pending. Nothing is blocked | S2 |
| A9 | Jonas | Opens the tile "My Inbox (simulated)" and the task | The request with order, supplier, product group, the rule, Anna's justification and what the supplier holds for other product groups | S3 |
| A10 | Jonas | Chooses "Confirm Exception" and enters the condition "Valid for this order. The supplier works on site only when accompanied." | The task is completed | S3 |
| A11 | Anna | Opens the purchase order again | The row "HSE questionnaire" shows "Exception confirmed" with function, person, time and condition. The warning now names one open gap. The section "History" lists the check, the warning, the request, the save and the confirmation, each with person and time | S3 |
| A12 | Miriam | Opens the tile "Qualification Requirements" and filters by "On-site installation services" | The five rules of the starting situation, with the version and import date of the workbook. Read-only | S3 |

Variants:

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| A13 | Anna | On a copy of the order, changes the product group of the item to "Steel components" | The readiness section recalculates at once: all requirements met, no warning | S1 |
| A14 | Anna | Opens purchase order 4500018744 for Alpenblick Verpackung KG | Readiness "Complete", no warning, the readiness section lists the requirements as met | S1 |
| A15 | Jonas | For a second request, chooses "Reject" with a reason | Anna's order shows "Exception rejected" with the reason. She can still save; the save is recorded with the open rejection (position C2 of the brief) | S3 |
| A16 | Anna | Selects the row "Access to operational technology" | "With the supplier for 12 days", the link to SAP Ariba (simulated). No exception has been requested | S1 |

## Flow B: supplier inquiry in the mailbox (WP2)

Seeded messages:

| ID | Language | Subject of the message | Attachment | Recognised as | Responsibility |
|---|---|---|---|---|---|
| M1 | English | Where to send invoices for purchase orders | none | Inquiry: invoice submission | Customer |
| M2 | German | Qualification questionnaire cannot be submitted | PDF, 2 pages | Inquiry: supplier questionnaire | Customer |
| M3 | English | Account on SAP Business Network is locked | none | Inquiry: SAP Business Network access | SAP Business Network |
| M4 | German | Request to adjust prices of a framework agreement | Excel | Inquiry: commercial terms | Customer, no approved answer |
| M5 | English | Who in our company administers our network account | Word | Inquiry: supplier account roles | Supplier |
| M6 | English | Invitation to a trade fair | PowerPoint | Not a supplier inquiry | none |

The senders use different e-mail domains, one of them a public mail provider.

| Step | Who | Action | Expected on screen | Slice |
|---|---|---|---|---|
| B1 | Anna | Opens the tile "Supplier Mailbox (simulated)" | The six messages. Five carry topic, responsibility, language and the state "Draft ready" or "Needs routing". M6 carries "Not an inquiry". | S4 |
| B2 | Anna | Opens M1 | Left: the message as received, as plain text. Right: the assistant panel with topic and responsibility and the phrases that led to them; two knowledge articles with title and source; a drafted reply in English on the standard template, ending with the buyer contact line; AI notice on the panel | S4 |
| B3 | Anna | Changes one sentence of the draft and chooses "Approve and Send" | "Sent (simulated)" with Anna as approver and the time. The sent text is the text she approved. The message state is "Answered" | S4 |
| B4 | Anna | Opens M2 | The panel states "Attachment read" with file name and page count, and quotes the passage that was used. The draft is in German | S4 |
| B5 | Anna | Switches the draft to English and back to German | The draft changes language; her edits to one language are kept for that language | S4 |
| B6 | Anna | Opens M3 | Responsibility "SAP Business Network". The draft tells the supplier where and how to get the account unlocked. Approve and send as in B3 | S4 |
| B7 | Anna | Opens M5 | Responsibility "Supplier". The draft explains that the role is assigned inside the supplier's own organisation and how to find the administrator | S4 |
| B8 | Anna | Opens M4 | The panel states that no approved answer was found. It summarises the request, including the figures read from the Excel attachment. It offers no answer. It proposes routing to the key user of the operating company and shows the chain: buyer, key user, central administration, IT ticket. A holding reply in German is drafted | S4 |
| B9 | Anna | Chooses "Route", checks recipient and summary in the confirmation, confirms; then approves the holding reply | "Routed (simulated)" to the key user; holding reply "Sent (simulated)". The message state is "Routed" | S4 |
| B10 | Anna | Opens M6 | "Not recognised as a supplier inquiry. Nothing was prepared." The attachment is listed, not read | S4 |
| B11 | Anna | Opens the history of M1 | Received, classified, sources used, draft created, edited, approved by, sent, each with time | S4 |

## Closing steps

| Step | Action | Expected | Slice |
|---|---|---|---|
| C1 | Open the launchpad with `sap-language=de` | Every label, message, explanation and template text is German | S5 |
| C2 | Run the reset command | All orders, tasks and messages are back in their initial state; both flows run again | S5 |

## What the presenter should say is simulated

- The purchase order, the inbox task and the mailbox are stand-ins for SAP S/4HANA, the future exception channel and Outlook.
- The readiness check is real code running on illustrative rules.
- Explanations, classifications and drafts are prepared texts, not model output.
- Nothing is sent and no system is called.
