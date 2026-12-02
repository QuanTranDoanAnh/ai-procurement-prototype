# Seed data specification

Version 3.1 · 2 December 2026 · Status: draft for review by the project owner

Version 3.1 seeds requisition items instead of requisitions with items (sections 1 and 4). `PO-TO-PR-CONVERSION.md`, section 6, says how the purchase orders of version 2 map to them.

This version replaces version 2. The data must make the screens look real (rule PF-18) and must support every step of `DEMO-SCRIPT.md`. All of it is illustrative (position C12 of the brief): it is replaced when the customer provides a test extract of the workbook and sample e-mails.

Where this document fixes a value, use it as written; the demo script and the UI check depend on it. Where it gives a number or a rule, compose the data yourself within the content rules of section 6. Existing seed data of slices S0 to S2 is reused where it fits these values and removed where it does not.

## 1. Volumes

| Entity | Volume |
|---|---|
| Operating companies | 2 |
| Suppliers | 16 |
| Product groups | 9 |
| Functions and workbook tabs | 7 each |
| Requirements | 12 |
| Rule versions | 2: one active, one in review |
| Qualification rules | At least 40 per version, three to six per product group |
| Rule proposals | 8 in the HSE tab of the version in review; 6 decided, 2 open |
| Scopes (supplier for an operating company) | 18, plus 1 look-up without a supplier |
| Supplier questionnaires | One per supplier and requirement that a rule of the supplier's product groups can demand |
| Exception requests | 9 |
| Approver directory | One entry per function and operating company, except one |
| Decision cards | One per addressee of each request that is or was open; one of them not delivered |
| Purchase requisition items | 18, in 16 requisitions: two requisitions have two items |
| Requisition justifications | 4, for requisitions that were saved with a gap before the demo starts |
| Prepared texts | An explanation in English and German for every requirement of a named supplier that is not complete; a justification in English and German for the two missing requirements of Nordwind Metall GmbH |
| Messages | 7, exactly the messages of the demo script |
| Attachments | 4 |
| Knowledge articles | 9 |
| History entries | Consistent with the state of each supplier, request, requisition, rule version and message |

## 2. Rule base: fixed values

### 2.1 Code lists

Operating companies: Operating Company A, Germany; Operating Company B, United Kingdom. These names are placeholders on purpose; do not invent company names for them.

Product groups: Steel components; On-site installation services; Packaging materials; Logistics services; Electronic components; IT services and software; Engineering services; Facility services; Drone inspection services. The last one is in the product group hierarchy under Engineering services and is not in the workbook.

Functions and tabs: Procurement (tab General); Quality; Human Rights; HSE; OT; Cyber; Data Protection.

| Requirement | Kind | Owning function |
|---|---|---|
| Supplier registration | Central | Procurement |
| Quality questionnaire | Central | Quality |
| Human rights questionnaire | Central | Human Rights |
| Cyber security questionnaire | Central | Cyber |
| Data protection questionnaire | Central | Data Protection |
| HSE questionnaire for work on site | Modular | HSE |
| Handling of hazardous materials | Modular | HSE |
| Construction site safety (CDM) | Modular | HSE |
| OT access questionnaire | Modular | OT |
| Quality management evidence | Modular | Quality |
| Remote access to IT systems | Modular | Cyber |
| Processing of personal data | Modular | Data Protection |

### 2.2 Rule version 2026-12 (active)

Imported 40 days before today, activated 30 days before today by Miriam Scholz. Signed off: General, Quality, Human Rights, HSE, OT. Not signed off: Cyber, Data Protection; their rules exist in the data and do not take part in the check.

Fixed rules. Every other rule is composed, with its tab and row.

| Tab, row | Product group | Scope | Requirement | Flag | Condition |
|---|---|---|---|---|---|
| General, 3 | Every product group of the workbook | All | Supplier registration | Yes | none |
| Quality, 84 | Steel components | All | Quality questionnaire | Yes | none |
| Human Rights, 37 | Steel components | All | Human rights questionnaire | Yes | none |
| Quality, 96 | Steel components | All | Quality management evidence | No* | `valueAtLeast` 50,000 EUR |
| Quality, 88 | On-site installation services | All | Quality questionnaire | Yes | none |
| Human Rights, 41 | On-site installation services | All | Human rights questionnaire | Yes | none |
| HSE, 214 | On-site installation services | Operating companies in Germany | HSE questionnaire for work on site | Yes | none |
| OT, 57 | On-site installation services | All | OT access questionnaire | Yes | none |
| OT, 61 | Packaging materials | All | OT access questionnaire | Yes | none |
| HSE, 226 | Logistics services | All | Handling of hazardous materials | Yes | none |
| HSE, 233 | Electronic components | All | Handling of hazardous materials | Yes | none |

Packaging materials and Logistics services also need the Quality and the Human rights questionnaire. On-site installation services has no HSE rule for the United Kingdom in this version. No rule mentions Drone inspection services.

### 2.3 Rule version 2027-01 (in review)

Imported 8 days before today. It contains every rule of 2026-12 with the changes below. General, Quality, Human Rights and OT are signed off; HSE is in review; Cyber and Data Protection are not in scope.

| Change | Tab, row | Content |
|---|---|---|
| Removed | OT, 61 | Packaging materials no longer needs the OT access questionnaire |
| Rows of the HSE tab with a comment | see 2.4 | Eight rows |

### 2.4 Proposals for the HSE tab of version 2027-01

The comment is stored as written, in the language given. The proposed condition has a text in English and German.

| Row | Product group, requirement | Comment as written | Proposed condition | State at start |
|---|---|---|---|---|
| 118 | Steel components, HSE questionnaire for work on site, flag No* | "No*, only if work is carried out on our sites" | `serviceOnSite` | Accepted by Katrin Vogel |
| 231 | Logistics services, HSE questionnaire for work on site, flag No* | "above 50k only" | `valueAtLeast` 50,000 EUR | Corrected by Katrin Vogel: the value counts per order, not per year. Final condition `valueAtLeast` 50,000 EUR |
| 245 | Facility services, HSE questionnaire for work on site, flag No* | "check with HSE DE" | None could be derived | Open |
| 302 | On-site installation services, Construction site safety (CDM), flag No* | "Yes for UK (CDM)" | `countryIs` United Kingdom | Open |
| Four more rows | Composed, among them one comment in German | Composed | Composed, each of one of the condition types | Three accepted, one corrected |

After steps E4 to E7 of the demo script, row 302 demands Construction site safety (CDM) for On-site installation services in the United Kingdom, and row 245 demands the HSE questionnaire for work on site for Facility services when the service is performed on site.

## 3. Qualification: fixed values

### 3.1 Named suppliers, their scopes and their state in SAP Ariba SLP

| Supplier | Number | Scope | State at start |
|---|---|---|---|
| Nordwind Metall GmbH | 100482 | Operating Company A: Steel components; On-site installation services | Supplier registration: registered. Quality and Human rights questionnaire: approved, valid for another 15 months. HSE questionnaire for work on site: not sent. OT access questionnaire: not sent. Quality management evidence: not sent |
| Alpenblick Verpackung KG | 100533 | Operating Company A: Packaging materials | Every requirement of Packaging materials complete. The requirements of Logistics services: Quality and Human rights complete, Handling of hazardous materials not sent |
| Rheintal Logistik AG | 100517 | Operating Company A: Logistics services | Handling of hazardous materials: approved, valid to 30 days before today. The others complete |
| Hansekontor Elektronik GmbH | 100561 | Operating Company A: Electronic components | Handling of hazardous materials: not sent, covered by the confirmed exception `EXC-1005`. The others complete |
| A supplier of packaging materials | 100574 | Operating Company A: Packaging materials | OT access questionnaire: not sent, covered by the confirmed exception `EXC-1003`. The others complete |
| A supplier of installation services in the United Kingdom | 100590 | Operating Company B: On-site installation services | Every requirement of version 2026-12 complete. Construction site safety (CDM): not sent |
| A supplier of inspection services | 100603 | Operating Company A: Drone inspection services | Supplier registration: registered |
| A logistics supplier | 100611 | Operating Company A: Logistics services | Handling of hazardous materials: not sent. Exception `EXC-1010` confirmed 13 months before today, review date 5 days before today |
| An electronics supplier | 100627 | Operating Company A: Electronic components | Handling of hazardous materials: not sent, request `EXC-1009` pending with HSE |
| A supplier of installation services | 100634 | Operating Company A: On-site installation services | OT access questionnaire: not sent, request `EXC-1007` pending with OT. The other four complete |

The existing qualification status display of all of them is "Qualified".

The status that follows from this at the start, by the check and not by the seed data: Nordwind Metall GmbH "Ready" and "Gap"; Alpenblick Verpackung KG "Ready"; Rheintal Logistik AG "Gap" (expired); Hansekontor Elektronik GmbH "Exception confirmed"; 100574 "Exception confirmed"; 100590 "Ready"; 100603 "Not checked"; 100611 "Gap"; 100627 and 100634 "Exception pending". A test checks these ten.

The other six suppliers: four ready for all their product groups, two with a gap.

One look-up without a supplier is seeded, with the ID `LKP-0001`: On-site installation services, Operating Company A.

### 3.2 Exception requests

| Number | Supplier, product group, requirement | Function | State | Notes |
|---|---|---|---|---|
| `EXC-1003` | 100574, Packaging materials, OT access questionnaire | OT | Confirmed | By Jonas Weber, 4 months before today, review date 8 months ahead. Becomes superseded when version 2027-01 is activated |
| `EXC-1005` | Hansekontor Elektronik GmbH, Electronic components, Handling of hazardous materials | HSE | Confirmed | By Katrin Vogel, 2 months before today, with a reason and a review date 10 months ahead |
| `EXC-1007` | 100634, On-site installation services, OT access questionnaire | OT | Requested | By Anna Becker, 3 days before today. Used in steps B9 and D7 |
| `EXC-1008` | One of the two other suppliers with a gap | Composed, not HSE or OT | Rejected | With a reason, by an invented person |
| `EXC-1009` | 100627, Electronic components, Handling of hazardous materials | HSE | Requested | By Ben Krüger, 2 days before today. Used in step D8 |
| `EXC-1010` | 100611, Logistics services, Handling of hazardous materials | HSE | Confirmed, past its review date | Shown as "Due for review" |
| `EXC-1011` | Composed | OT | Requested | By Ben Krüger. Its card for Jonas Weber is delivered; used in step D10, where Ben Krüger, as deputy of OT, tries to decide it |
| Two more | Composed | Composed | Confirmed | By invented persons of other functions |

The request that Anna creates in step C1 gets the next number, `EXC-1012`.

Decisions of functions other than HSE and OT carry an invented person's name and the function. These people are not mock users.

### 3.3 Approver directory and cards

| Function | Operating Company A | Operating Company B |
|---|---|---|
| OT | Jonas Weber; deputy Ben Krüger | Invented person |
| HSE | Katrin Vogel; deputy an invented person | Invented person |
| Human Rights | Invented person | No entry |
| The others | Invented persons | Invented persons |

Cards: one per addressee of `EXC-1007`, `EXC-1009` and `EXC-1011`, delivered at the time of the request, except the card of `EXC-1009` for the deputy of HSE, which is marked as not delivered. Decided requests have cards in state "decided".

At the start of the demo the notification list of Jonas Weber therefore shows two open cards and one decided one; after step C2 it shows three open cards.

### 3.4 Prepared texts

- Explanation for Nordwind Metall GmbH, On-site installation services, HSE questionnaire for work on site, written for the state "Missing": the supplier was qualified for delivering components; work on the customer's sites adds health and safety requirements that were never requested from this supplier.
- Explanation for the same supplier and product group, OT access questionnaire, written for the state "Missing": installation on site can touch plant equipment, which is why the OT function asks for this questionnaire; it was never sent to this supplier.
- Justification for the OT access questionnaire of Nordwind Metall GmbH: two to three sentences a purchaser would write, saying that the supplier installs mechanical replacement parts, has no access to control systems or networks, and works accompanied by the site team.
- Every explanation states only what the rule and the state contain. It does not assess the supplier and does not recommend a decision.
- An explanation exists for the state it was written for only. After step A4 the HSE questionnaire is "In progress", and the requirement detail then shows no explanation, unless one is seeded for that state as well. Seed one.

## 4. Requisitions: fixed values

Requisition numbers have eight digits and start with 100045; item numbers go in steps of ten. Each named requisition has one item, item 10. All are created by Anna Becker for Operating Company A unless stated.

| Requisition | Supplier | Item | Status at start | Purpose |
|---|---|---|---|---|
| `10004512` | Nordwind Metall GmbH | One-day installation of a replacement part; On-site installation services; service, performed on site; EUR 8,400 | Gap | Steps B2 to B4, B10, D6. No justification at start |
| `10004518` | Nordwind Metall GmbH | Steel components; material; EUR 62,400 | Gap, because Quality management evidence applies from EUR 50,000 | Step B5 |
| `10004521` | Alpenblick Verpackung KG | Packaging materials; material | Ready | Step B6 |
| `10004525` | Hansekontor Elektronik GmbH | Electronic components; material | Exception confirmed | Step B6 |
| `10004530` | 100603 | Drone inspection services; service | Not checked | Step B7 |
| `10004533` | none | On-site installation services; service, performed on site | No status | Step B8 |
| `10004536` | 100634 | On-site installation services; service, performed on site | Exception pending (`EXC-1007`) | Step B9 |

The other eleven items: six ready, one with a confirmed exception, four with a gap that were saved with a justification before the demo starts. Two requisitions among them have two items with different material groups, so that the list shows two rows with one requisition number and different status. Their justifications read like a purchaser wrote them, in one or two sentences.

The status in the column "Status at start" is a result of the check and is tested, not seeded.

## 5. Supplier inquiry: fixed values

### 5.1 Messages (fixed IDs, do not change)

| ID | Language | From | Recognised supplier | Subject | Attachment | Recognised as | Responsibility | State at start |
|---|---|---|---|---|---|---|---|---|
| `M1` | English | Accounts receivable, Hansekontor Elektronik GmbH | 100561 | Where to send invoices for purchase orders | none | Inquiry: invoice submission | Customer | Draft ready |
| `M2` | German | Sales office, Nordwind Metall GmbH | 100482 | Qualification questionnaire cannot be submitted | PDF, 2 pages | Inquiry: supplier questionnaire | Customer | Draft ready |
| `M3` | English | Dispatch, Rheintal Logistik AG | 100517 | Account on SAP Business Network is locked | none | Inquiry: SAP Business Network access | SAP Business Network | Draft ready |
| `M4` | German | Sales, Alpenblick Verpackung KG | 100533 | Request to adjust prices of a framework agreement | Excel, 1 sheet | Inquiry: commercial terms | Customer, no approved answer | Needs routing |
| `M5` | English | A person at one of the other suppliers, writing from a public mail provider | That supplier, recognised from the content | Who in our company administers our network account | Word, 1 page | Inquiry: supplier account roles | Supplier | Draft ready |
| `M6` | English | An event organiser | none | Invitation to a trade fair | PowerPoint, 8 slides | Not a supplier inquiry | none | Not an inquiry |
| `M7` | English | Quality manager of supplier 100627 | 100627 | Where does our qualification stand | none | Inquiry: qualification status | Customer, needs data of the supplier that the agent does not read | Needs routing |

The subjects of `M2` and `M4` are written in German in the data. The seven senders use seven different mail domains.

### 5.2 What each message carries

| ID | Phrases that led to the classification | Sources | Drafts |
|---|---|---|---|
| `M1` | Two or three phrases quoted from the message | Two articles | Reply in English and German, on the standard template |
| `M2` | Phrases from the message; the passage of the PDF that names the error | One or two articles | Reply in German and English |
| `M3` | Phrases from the message | One article that says where a supplier gets an account unlocked | Reply in English and German |
| `M4` | Phrases from the message; the figures read from the Excel sheet (number of items, requested change, requested date) | none | No reply. Holding reply in German and English. Routing proposal to the key user of the operating company, with a summary in English and German |
| `M5` | Phrases from the message; the passage of the Word file | One article | Reply in English and German |
| `M6` | none | none | none. The attachment is listed with "not read" |
| `M7` | Phrases from the message | none | No reply. Holding reply in English and German. Routing proposal to the buyer named for the supplier, with a summary |

Escalation chain: buyer; key user of the operating company; central administration; ticket.

Knowledge articles: nine, each with title, source name and location. Source names: "SharePoint: Supplier Information", "Supplier Q&A", "Supplier Manual". Five articles are used by the messages; four are not, so that the sources of a message are a selection.

Reply template: salutation, the answer, the sentence that the supplier can contact the buyer again, with Anna Becker's name, function and a contact address in the customer's stand-in domain. In English and German.

## 6. History at the start

- Every scope has "check run" at the time it was created, with the status of each product group.
- Every exception request has "requested" and, if decided, the decision. `EXC-1010` also has "due for review".
- Every requisition with a supplier has "check run"; those saved with a gap have "justification recorded".
- Rule version 2026-12 has "imported", one "tab signed off" per signed-off tab, and "activated". Version 2027-01 has "imported", the sign-offs of four tabs and one entry per decided proposal.
- Every message has "received", "classified", and what applies of "attachment read", "sources used", "draft created".

## 7. Content rules

- Company names of suppliers are invented and carry a legal form (GmbH, AG, KG, SE, GmbH & Co. KG; Ltd for the supplier in the United Kingdom). Do not use a name of a real company you know.
- The two operating companies keep their placeholder names. No name of a real company, division or brand of any group is used for them.
- People are invented. The five mock users are Anna Becker, Ben Krüger, Jonas Weber, Katrin Vogel and Miriam Scholz.
- Supplier numbers have six digits and start with 100. Requisition numbers have eight digits and start with 100045. Request numbers have the form `EXC-1nnn`. Rule versions have the form `YYYY-MM`.
- Rules carry the name of their tab and a row number. A row number is unique within a tab and a version.
- Comments of the workbook read like notes of a specialist: short, with abbreviations, some of them in German. No comment contains an instruction addressed to software.
- Mail addresses use the reserved top-level domain `.example`, for suppliers, the public mail provider and the customer alike. No address at a real domain.
- An e-mail reads like a supplier wrote it: a salutation, 60 to 150 words, a signature with name, function and company. German e-mails are in German.
- Values of requisition items are between 2,000 and 480,000 EUR, with a spread that looks like real purchasing.
- Dates lie within the 90 days before today, except "valid to" and review dates, which may lie in the future or, where this document says so, further in the past. Compute them relative to the start date of the service, not as fixed dates. The two rule version names are fixed texts.
- Master data names (suppliers, people) are the same in both languages. Code lists, status words, prepared texts, proposed conditions, the reply template and routing summaries exist in English and German. A supplier's e-mail, the text of its attachment and a comment of the workbook stay in the language they were written in.
- No placeholder text, no "test", no real person's name.

## 8. Reset

One command restores the seed state while the service runs (slice S12). Until then a restart of `cds watch` restores it.
