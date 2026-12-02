# Conversion of the purchase order into the purchase requisition

Version 1 · 2 December 2026 · Status: draft for review by the project owner

The screens and data that slices S0 to S2 built are centred on the purchase order. Version 3 of the brief replaces the purchase order by the purchase requisition. This document says exactly what replaces what. Slice S6 carries the conversion out.

The names in the column "Version 2" are those of the version 2 specifications. Where the repository uses another name for the same thing, the inventory of slice S6 says so and the conversion applies to that name.

## 1. Principles

| Principle | Meaning |
|---|---|
| Replace, do not add | After slice S6 no screen, text, entity, file name, test, seed row or intent names a purchase order. The search for "order", "Bestellung" and "4500" in the handover report shows it |
| Convert before you retire | A part that version 3 needs in another form is converted or moved. It is retired only if version 3 has no use for it |
| The requisition item is the object | In SAP S/4HANA the supplier, the material group and the value belong to the item of a requisition. The prototype therefore has one row and one page per requisition item, and no page for a requisition as a whole |
| The warning stays where it is | The warning above the content, built in slice S1, stays on the page and is fed by the new check. Justification, the rules of saving and the link to the readiness view follow in slice S9 |
| The check is the same function | The requisition calls the function that the readiness view calls, with the data of the item |

## 2. Objects and names

| Version 2 | Version 3 | Note |
|---|---|---|
| Entities `PurchaseOrders` (header, draft-enabled) and `PurchaseOrderItems` | One entity `PurchaseRequisitionItems`, draft-enabled | The header fields that are still needed move to the item |
| App `app/orders`, namespace `ws.orders` | App `app/requisitions`, namespace `ws.requisitions` | |
| Intent `PurchaseOrder-manage` | `PurchaseRequisition-manage` | |
| Tile "Purchase Orders (simulated)" | "Purchase Requisitions (simulated)" | German: "Bestellanforderungen (simuliert)" |
| Routing target `PurchaseOrderList` | `RequisitionList` | One row per requisition item |
| Routing target `PurchaseOrderPage` | `RequisitionPage` | The page of one requisition item |
| Routing target `RequirementResultPage`, in the next column of the order | `RequirementDetail` in `app/readiness` | The requisition has no requirement detail. Its warning links to the readiness view |
| Terms "purchase order", "order", "order number", "order date" | "purchase requisition", "requisition", "requisition number", "created on" | German: "Bestellanforderung"; the short form "BANF" only where space is short |
| Object type "purchase order" in the history | "requisition item" | |

## 3. Fields

| Version 2 | Version 3 | Note |
|---|---|---|
| Order number, ten digits starting with 45000 | Requisition number, eight digits starting with 100045, and item number in steps of ten | The key is requisition number and item number |
| Supplier, in the header, mandatory | Supplier, in the item, optional | An item without a supplier is not checked. The label stays "Supplier"; whether the customer's requisition carries a fixed or a desired supplier at this point is open point O4 |
| Purchasing group | Purchasing group | Unchanged |
| Order date | Created on | |
| Net value of the order | Value of the item | |
| Currency, created by, saved at | Unchanged | |
| not present | Operating company | Operating Company A or B |
| Item: item number, short text, quantity, unit | Unchanged | |
| Item: product group | Material group | Same code list as the product groups |
| Item: net price | Value | |
| not present | Item kind (material, service) and "performed on site" | Input for rules with a condition |
| not present | Qualification status (existing display) | Read from the supplier, shown with its origin |
| Readiness of the order ("Complete", "n gaps", "Exception confirmed") | Qualification of the item: one of the status words | Section 5 |

## 4. Screens

| Version 2 | Version 3 | Slice |
|---|---|---|
| Order list with a readiness column | Requisition list, one row per item, with the column "Qualification" | S6 |
| Order page: general data | Page of the requisition item: general data | S6 |
| Order page: items | Removed. The item is the page | S6 |
| Order page: warning above the content | Kept. Its text names the material group and each requirement that is not covered, in the new status words | S6; completed in S9 |
| Order page: section "Qualification Readiness" with the table of requirement results | Removed from this page. The requirements of a supplier are shown in the readiness view | Removed in S6; readiness view in S7 |
| Requirement detail in the next column, with the link "Open in SAP Ariba (simulated)" | Requirement detail of the readiness view, with "Open supplier in SAP Ariba SLP (simulated)" | S7 |
| Assistant pane on the order, with its cards and prompts | Retired | S6 |
| Action confirmation of the exception request, opened from the assistant pane | Kept as a part. Opened from the requirement detail of the readiness view | S8 |
| AI notice | Kept | |
| Order page: history | History of the requisition item | S6 |
| not present | Justification, confirmation with a pending exception, link "Open readiness view", "Not checked" | S9 |

Registered screens of the UI check:

| Version 2 | Version 3 |
|---|---|
| `orders-list`, `orders-list-filtered` | `requisitions-list` (S6) |
| `order-readiness` | `requisition-warning` (S6): item 10 of requisition `10004512` |
| `order-complete` | `requisition-ready` (S9) |
| `order-requirement` | `readiness-requirement` (S7) |
| `order-assistant` | Removed |
| `order-action-confirmation` | `readiness-exception-request` (S8) |

## 5. Words

| Version 2 | Version 3 |
|---|---|
| Readiness of an order "Complete" | Status "Ready" |
| "1 gap", "2 gaps" | Status "Gap". The number is in the text of the warning, not in the status |
| Every gap covered by a confirmed exception | Status "Exception confirmed" |
| A gap with a request that waits | Status "Exception pending", if every gap has one; otherwise "Gap" |
| Result of a requirement "Met" | State "Complete" |
| "Missing", "In progress", "Expired" | Unchanged |
| "Exception requested" | "Exception pending" |
| State in SAP Ariba SLP "Complete" for the registration | "Registered" |
| "Not requested" | "Not sent" |
| "With the supplier" | "Sent to supplier" |
| "Approved" | "Approved" |

A gap is shown with the critical state. If a screen of version 2 shows a gap or a missing requirement with the negative state, that changes with the conversion.

## 6. Data

The seed data of version 2 is replaced by the data of `DATA-SPEC.md`, version 3. The named objects change as follows.

| Version 2 | Version 3 |
|---|---|
| Order `4500018731`: Nordwind Metall GmbH, installation of steel platforms at the plant, On-site installation services, 2 gaps | Requisition `10004512`, item 10: Nordwind Metall GmbH, one-day installation of a replacement part, On-site installation services, service performed on site, EUR 8,400; status "Gap" |
| Order `4500018732`: the same supplier and item, used to change the product group | Requisition `10004518`, item 10: Nordwind Metall GmbH, Steel components, EUR 62,400; a requirement applies because of the value |
| Order `4500018744`: Alpenblick Verpackung KG, Packaging materials, complete | Requisition `10004521`, item 10: the same supplier and material group; status "Ready" |
| Order `4500018727`: Hansekontor Elektronik GmbH, IT services and software, exception confirmed | Requisition `10004525`, item 10: Hansekontor Elektronik GmbH, Electronic components; status "Exception confirmed" through `EXC-1005` |
| Order `4500018736`: Rheintal Logistik AG, expired HSE questionnaire, request `EXC-1007` pending | No requisition. The expired questionnaire of Rheintal Logistik AG is shown in the readiness view. The number `EXC-1007` now belongs to another request |
| The other 21 orders | The other requisition items of the data specification, section 4 |
| Exception requests with an order as part of their key | The requests of the data specification, section 3.2, without any purchasing document. The numbers `EXC-1nnn` are assigned anew; a number of version 2 does not mean the same request |
| Prepared texts per order and requirement | Prepared texts per supplier, product group and requirement |
| "Supplier is qualified for product group" | The scope of a supplier for an operating company with its product groups. Whether a supplier is ready for a product group is a result of the check, never seed data |
| Requirements "HSE questionnaire", "Access to operational technology", "On-site work safety"; function "Cyber Security"; rule version 7 | "HSE questionnaire for work on site", "OT access questionnaire", "Construction site safety (CDM)"; function "Cyber"; rule versions 2026-12 and 2027-01 |
| Messages `M1` to `M6` of the mailbox, if they exist already | Unchanged; `M7` is added in slice S11 |

Where an existing order fits one of the other requisition items of version 3, convert the row. Where none fits, remove it. Do not keep orders beside the requisitions.

## 7. Rules that carry over, and rules that change

| Version 2 | Version 3 |
|---|---|
| Saving an order is never refused because of its readiness | Unchanged for the requisition item in slice S6. Slice S9 adds that saving with a gap asks for a justification, as a warning |
| The check runs when the order or an item changes | The check runs for an item with a supplier, when supplier, material group, kind, "performed on site" or value changes, and when the item is opened |
| The result is per order and requirement | The result is per requisition item: one status, and the requirements that apply to its supplier, material group and operating company |
| An exception request is created for an order and a requirement | A request is never created for a requisition. From the warning the purchaser reaches the requirement in the readiness view and requests there (S9) |
| The warning names the gaps of the order | The warning names the material group, the number of requirements that apply and are not covered, and each of them with its state |

## 8. Tests

Every test of version 2 that names an order is converted with its subject or removed with it. The handover report of slice S6 lists the tests of version 2 with what became of each: converted, replaced by a named test, or removed because its subject is retired.
