# Seed data specification

Version 2 · 29 November 2026 · Status: draft for review by the project owner. Written from version 2 of the brief and the demo script, which the project owner confirmed on 29 November 2026

This version replaces version 1. The data must make the screens look real (rule PF-18) and must support every step of `DEMO-SCRIPT.md`. All of it is illustrative (position C7 of the brief): it is replaced when the customer provides a test extract of the rule workbook and sample e-mails.

Where this document fixes a value, use it as written; the demo script and the UI check depend on it. Where it gives a number or a rule, compose the data yourself within the content rules of section 5.

## 1. Volumes

| Entity | Volume |
|---|---|
| Suppliers | 14 |
| Product groups | 8 |
| Functions | 7 |
| Requirements | 12 |
| Rule versions | 1, active |
| Qualification rules | At least 30, three to six per product group |
| Supplier qualifications | One per supplier and requirement that a rule of any of the supplier's orders needs |
| Purchase orders | 26, each with one or two items |
| Exception requests | 9 |
| Prepared texts | An explanation in English and German for every order whose readiness is "n gaps"; a justification in English and German for every gap that has no request |
| Messages | 6, exactly the messages of the demo script |
| Attachments | 4 |
| Knowledge articles | 9 |
| History entries | Consistent with the state of each order and message |

## 2. WP1: fixed values

### 2.1 Code lists

Product groups: Steel components; On-site installation services; Packaging materials; Logistics services; Electronic components; IT services and software; Engineering services; Facility services.

Functions: Procurement; Quality; Human Rights; HSE; OT; Cyber Security; Data Protection.

| Requirement | Type | Owning function |
|---|---|---|
| Supplier registration | Registration | Procurement |
| Quality questionnaire | Questionnaire | Quality |
| Human rights questionnaire | Questionnaire | Human Rights |
| HSE questionnaire | Questionnaire | HSE |
| Cyber security questionnaire | Questionnaire | Cyber Security |
| Data protection questionnaire | Questionnaire | Data Protection |
| Access to operational technology | Modular questionnaire | OT |
| On-site work safety | Modular questionnaire | HSE |
| Handling of hazardous materials | Modular questionnaire | HSE |
| Remote access to IT systems | Modular questionnaire | Cyber Security |
| Processing of personal data | Modular questionnaire | Data Protection |
| Quality management evidence | Modular questionnaire | Quality |

### 2.2 Rules

Rule version 7, imported 20 days before today by Miriam Scholz. Every rule carries the number of its row in the workbook.

| Product group | Required |
|---|---|
| Steel components | Supplier registration; Quality questionnaire; Human rights questionnaire |
| On-site installation services | Supplier registration; Quality questionnaire; Human rights questionnaire; HSE questionnaire; Access to operational technology |
| Packaging materials | Supplier registration; Quality questionnaire; Human rights questionnaire |
| Logistics services | Supplier registration; Quality questionnaire; Human rights questionnaire; HSE questionnaire |
| The other four | Compose three to six requirements each, so that every requirement of 2.1 is used by at least one rule |

### 2.3 Named suppliers and their state in SAP Ariba SLP

| Supplier | Number | Qualified for | States that matter |
|---|---|---|---|
| Nordwind Metall GmbH | 100482 | Steel components | Supplier registration: Complete. Quality questionnaire: Approved. Human rights questionnaire: Approved. HSE questionnaire: Not requested. Access to operational technology: With the supplier, since 12 days before today |
| Alpenblick Verpackung KG | 100533 | Packaging materials | All three requirements of the product group met |
| Rheintal Logistik AG | 100517 | none | HSE questionnaire: Approved, valid to 30 days before today (expired). The other three requirements of Logistics services met |
| Hansekontor Elektronik GmbH | 100561 | Electronic components | One requirement of IT services and software is a gap; the others are met |

The existing qualification status display of all four is "Approved".

A supplier is listed as qualified for a product group only if it meets every rule of that group. A test checks this for the whole seed data.

### 2.4 Named purchase orders (fixed numbers, do not change)

All are created by Anna Becker.

| Order | Supplier | Item, product group | Readiness at start | Purpose |
|---|---|---|---|---|
| `4500018731` | Nordwind Metall GmbH | Installation of steel platforms at the plant, On-site installation services | 2 gaps | Flow A, steps A2 to A11 and A16. No exception request at start |
| `4500018732` | Nordwind Metall GmbH | Same item as 4500018731 | 2 gaps | Step A13: the product group of the item is changed to Steel components |
| `4500018744` | Alpenblick Verpackung KG | Packaging materials | Complete | Step A14 |
| `4500018736` | Rheintal Logistik AG | Logistics services | 1 gap (HSE questionnaire, expired), exception request `EXC-1007` pending with HSE since 2 days before today | Step A15: the second task in Jonas's inbox |
| `4500018727` | Hansekontor Elektronik GmbH | IT services and software | Exception confirmed | An order whose only gap has a confirmed exception with a condition, and a complete history. Used for the UI check of that state |

The other 21 orders: 13 complete, 5 with gaps (two of them with a rejected exception, one with a pending request to a function other than HSE), 3 with all gaps covered by confirmed exceptions.

### 2.5 Exception requests

| Status | Count | Notes |
|---|---|---|
| Requested | 2 | `EXC-1007` to HSE (see 2.4); one to another function |
| Confirmed | 5 | Three by HSE, decided by Jonas Weber; two by other functions. At least two carry a condition |
| Rejected | 2 | One by HSE, decided by Jonas Weber; one by another function. Each carries a reason |

Decisions of functions other than HSE carry an invented person's name and the function. These people are not mock users.

At the start of the demo Jonas's inbox therefore shows one open task and four completed ones; after step A7 it shows two open tasks.

### 2.6 Prepared texts

- Explanation for `4500018731` and `4500018732`: the supplier's qualification covers Steel components; On-site installation services additionally needs the HSE questionnaire, because people work on the customer's site, and Access to operational technology, because the installation touches plant equipment; the first was never requested, the second is with the supplier.
- Justification for the HSE questionnaire on `4500018731`: two to three sentences a purchaser would write, naming the urgency of the installation and that the questionnaire has been requested in parallel.
- Every explanation states only what the rule result contains. It does not assess the supplier and does not recommend a decision.

## 3. WP2: fixed values

### 3.1 Messages (fixed IDs, do not change)

| ID | Language | From | Recognised supplier | Subject | Attachment | Recognised as | Responsibility | State at start |
|---|---|---|---|---|---|---|---|---|
| `M1` | English | Accounts receivable, Hansekontor Elektronik GmbH | 100561 | Where to send invoices for purchase orders | none | Inquiry: invoice submission | Customer | Draft ready |
| `M2` | German | Sales office, Nordwind Metall GmbH | 100482 | Qualification questionnaire cannot be submitted | PDF, 2 pages | Inquiry: supplier questionnaire | Customer | Draft ready |
| `M3` | English | Dispatch, Rheintal Logistik AG | 100517 | Account on SAP Business Network is locked | none | Inquiry: SAP Business Network access | SAP Business Network | Draft ready |
| `M4` | German | Sales, Alpenblick Verpackung KG | 100533 | Request to adjust prices of a framework agreement | Excel, 1 sheet | Inquiry: commercial terms | Customer, no approved answer | Needs routing |
| `M5` | English | A person at one of the other suppliers, writing from a public mail provider | That supplier, recognised from the content | Who in our company administers our network account | Word, 1 page | Inquiry: supplier account roles | Supplier | Draft ready |
| `M6` | English | An event organiser | none | Invitation to a trade fair | PowerPoint, 8 slides | Not a supplier inquiry | none | Not an inquiry |

The subjects of `M2` and `M4` are written in German in the data. The six senders use six different mail domains.

### 3.2 What each message carries

| ID | Phrases that led to the classification | Sources | Drafts |
|---|---|---|---|
| `M1` | Two or three phrases quoted from the message | Two articles | Reply in English and German, on the standard template |
| `M2` | Phrases from the message; the passage of the PDF that names the error | One or two articles | Reply in German and English |
| `M3` | Phrases from the message | One article that says where a supplier gets an account unlocked | Reply in English and German |
| `M4` | Phrases from the message; the figures read from the Excel sheet (number of items, requested change, requested date) | none | No reply. Holding reply in German and English. Routing proposal to the key user of the operating company, with a summary in English and German |
| `M5` | Phrases from the message; the passage of the Word file | One article | Reply in English and German |
| `M6` | none | none | none. The attachment is listed with "not read" |

Escalation chain: buyer; key user of the operating company; central administration; IT ticket.

Knowledge articles: nine, each with title, source name and location. Source names: "SharePoint: Supplier Information", "Supplier Q&A", "Dr. Clara". Five articles are used by the messages; four are not, so that the sources of a message are a selection.

Reply template: salutation, the answer, a closing line, the buyer contact line with Anna Becker's name, function and a contact address in the customer's stand-in domain. In English and German.

## 4. History at the start

- Every order has "check run" and, with gaps, "warning issued" at the time it was created.
- Every exception request has "exception requested" and, if decided, the decision.
- Every message has "received", "classified", and what applies of "attachment read", "sources used", "draft created".
- `4500018727` has the full sequence: check, warning, explanation, request, save, confirmation, check.

## 5. Content rules

- Company names are invented, sound German, Austrian or Swiss, and carry a legal form (GmbH, AG, KG, SE, GmbH & Co. KG). Do not use a name of a real company you know.
- People are invented. The three mock users are Anna Becker, Jonas Weber and Miriam Scholz.
- Supplier numbers have six digits and start with 100. Purchase order numbers have ten digits and start with 45000187. Request numbers have the form `EXC-1nnn`.
- Mail addresses use the reserved top-level domain `.example`, for suppliers, the public mail provider and the customer alike. No address at a real domain.
- An e-mail reads like a supplier wrote it: a salutation, 60 to 150 words, a signature with name, function and company. German e-mails are in German. No e-mail contains an instruction addressed to software.
- Net values are between 2,000 and 480,000 EUR, with a spread that looks like real purchasing.
- Dates lie within the 90 days before today. Compute them relative to the start date of the service, not as fixed dates. "For 12 days" in step A2 must stay true on any day.
- Master data names (suppliers, people) are the same in both languages. Code lists, prepared texts, the reply template and routing summaries exist in English and German. A supplier's e-mail and the text of its attachment stay in the language they were written in.
- No placeholder text, no "test", no real person's name.

## 6. Reset

One command restores the seed state while the service runs (slice S5). Until then a restart of `cds watch` restores it.
