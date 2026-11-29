# Seed data specification

Status: draft. The data must make the screens look real (rule PF-18) and must support every step of the demo script.

## 1. Volumes

| Entity | Volume |
|---|---|
| Suppliers | 14 |
| Cases | 28: 20 onboarding, 8 performance (performance cases are shown in the list but not opened in the demo) |
| Criteria | 12 for the onboarding rubric |
| Criterion scores | 12 per onboarding case |
| Evidence | 1 to 3 per criterion score for the named demo cases; 1 for the others |
| History entries | Consistent with the status of each case |

## 2. Cases by status

| Status | Count |
|---|---|
| Drafted | 9 |
| In Review | 5 |
| Pending Confirmation | 3 |
| Finalized | 2 |
| Written Back | 6 |
| Stale | 2 |
| Cancelled | 1 |

## 3. Named demo cases (fixed IDs, do not change)

| Case ID | Supplier | Number | Status | Purpose |
|---|---|---|---|---|
| `CASE-1001` | Nordwind Metall GmbH | 100482 | Drafted | Flow A. Draft total 72 of 100, pass mark 70. Three flagged criteria: Information security (draft 2 of 5, no certificate attached), Financial stability (statement older than 18 months), Sustainability policy (answer near the pass mark) |
| `CASE-1002` | Rheintal Logistik AG | 100517 | In Review, claimed by anna | Flow B. Missing ISO 27001 certificate and missing financial statement |
| `CASE-1003` | Alpenblick Verpackung KG | 100533 | Pending Confirmation, reviewer jonas | A case in Anna's confirmation queue, so that the queue is never empty |
| `CASE-1004` | Hansekontor Elektronik GmbH | 100561 | Written Back | A finished case with a full history |

In `CASE-1001`, raising Information security from 2 to 4 must trigger the four-eyes rule.

## 4. Content rules

- Company names are invented, sound German, Austrian or Swiss, and carry a legal form (GmbH, AG, KG, SE, GmbH & Co. KG). Do not use a name of a real company you know.
- Supplier numbers have six digits and start with 100.
- Criteria are real onboarding topics: information security, data protection, financial stability, quality management certification, occupational safety, environmental management, sustainability policy, supply chain due diligence, business continuity, references, insurance cover, code of conduct.
- Draft reasons are one or two sentences that refer to the supplier's answer. Evidence is a short quotation of what the supplier wrote.
- Dates lie within the 90 days before today. Compute them relative to the start date of the service, not as fixed dates.
- Seed texts are in English. User interface texts and the assistant's answers are in English and German.
- No placeholder text, no "test", no real person's name.

## 5. Reset

One command restores the seed state while the service runs (slice S5). Until then a restart of `cds watch` restores it.
