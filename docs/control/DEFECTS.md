# Defect log

Everything that is wrong and not fixed in the same step. Found by a gate, by the visual review, by the project owner or by Claude Code.

Status values: `open`, `fixed` (with the commit), `deferred` (project owner only, with the reason), `rejected` (not a defect, with the reason).

To add a defect, append a row. Put steps to reproduce and what was tried in a section with the same ID below the table.

| ID | Title | Slice | Found by | Status | Date |
|---|---|---|---|---|---|
| DEF-001 | First load of the launchpad and the order page is slow: about 2,000 requests and about 30 s until the order page shows its content | S0 | Claude Code | fixed | 2026-11-30 |
| DEF-002 | Screen order-requirement (step A4): with three columns the order column is about 340 px wide; after the detail opens its anchor bar marks "Items" and a sticky header of the items table shows under it | S1 | ui-reviewer | open | 2026-11-30 |
| DEF-003 | Visual review of S1, round 3, findings not fixed: focus rings and the "Ctrl+E" hint left by SAP Fiori elements and the shell after navigation; table title "Requirements (n)" as large as the section title, with the card inset of a subsection table; amount and unit far apart in pop-in rows; the header expand chevron on the edge of the message strip; supplier names wrapping in the list | S1 | ui-reviewer | rejected | 2026-11-30 |

## DEF-001

Observed: `http://localhost:4004/launchpad.html#PurchaseOrder-manage&/PurchaseOrders(orderNumber='4500018731',IsActiveEntity=true)`, headless Chromium, signed in as `anna`: the order page showed its content after 30.2 s and 1,995 requests. The list report alone renders within the 60 s limit of the UI check. Each request is answered in about 10 to 15 ms; the time goes into the number of requests.

Cause: SAPUI5 is served from the npm framework packages by the UI5 tooling (D-012). These contain the single modules but no library preload bundles, so every module is loaded on its own. The request `sap/ushell/preload-bundles/homepage-af-dep.js` answers 404 for the same reason; the shell then loads the modules one by one.

Not tried yet. Options for slice S5 (demo hardening): build the SAPUI5 bundles locally with the UI5 tooling (`ui5 build` with framework bundles, served from the same host), or warm the browser cache before the demo. The project owner decides when this is scheduled. It does not block an S0 acceptance criterion.

Status change of 30 November 2026: the project owner deferred DEF-001 to slice S5 (performance of the first load; the bundling of SAPUI5 is decided in S5, once all four apps exist). Entered by Claude Code on the owner's instruction in the working session.

Status change of 30 November 2026: the project owner reversed the deferral in the review of S0. DEF-001 is open again and is the first task of S1: a spike of at most three attempts to serve SAPUI5 1.136.24 locally with preload bundles, within the conditions of D-012.

Spike of 30 November 2026 (S1): solved in the second of three attempts, see D-021 (proposed). First load 32.7 s / 1,815 requests before, 3.0 s / 93 requests after; `npm run verify:ui` 72 s before, 25 s after. Status stays `open` until the project owner approves D-021 and the change is committed.

Status change of 30 November 2026: fixed in commit `828b2f1` (D-021, approved by the project owner).

## DEF-002

Found by: visual review of S1, rounds 1 and 2 (`order-requirement`, desktop and tablet).

Steps: open order 4500018731, choose the anchor "Qualification Readiness", select the row "HSE questionnaire".

Tried: `ThreeColumnsMidExpanded`, `limitFCLToTwoColumns`, `ThreeColumnsEndExpanded` (see Q-004 and D-024). Each solves one column at the cost of the other. Stopped after three attempts; question Q-004 asks the project owner to choose.

## DEF-003

Found by: visual review of S1, round 3 (all seven screens).

These come from the standard rendering of SAP Fiori elements 1.136 and the shell, not from annotations of this app: the focus is set by the framework after navigation (shell title, Edit with its keyboard hint, Share, table search after the check's Tab step); a table in a section with two subsections gets its own title and card; pop-in rows place the unit after a gap; the expand chevron of a snapped header sits on its lower edge. Changing them would need custom CSS on SAP classes or overriding SAP controls, which CLAUDE.md rule 2 and UI-THM-04 do not allow. Proposed: the project owner decides in the review of S1 whether any of them must be addressed, and how.

Status change of 30 November 2026 (DEF-003): rejected by the project owner as not a defect for the items that are standard rendering of SAP controls (focus rings, the keyboard hint, heading sizes, the card of a subsection table, the expand chevron). Items caused by a narrow column (amount and unit apart in pop-in rows, supplier names wrapping) are moved to DEF-002. Entered by Claude Code on the owner's instruction.

Update of 30 November 2026 (DEF-002): the project owner chose option 2 of Q-004 (`ThreeColumnsMidExpanded`) and allowed one more attempt with two changes: "Open in SAP Ariba (simulated)" inside the form of the detail (`Inline: true`), and high importance for Requirement and Result in the readiness table (the other columns medium). Result of the final visual review: the order column keeps its anchor bar and Requirement, Type and Result as columns; remaining, all caused by a narrow column:
- the readiness table hides Function and State in SAP Ariba SLP (behind "Show Details") when it is narrower than the full desktop width: middle column of `order-requirement` (desktop and tablet) and the section screens on tablet;
- "Open in SAP Ariba (simulated)" stands alone, right-aligned, at the top of the form "State for This Supplier" in the narrow detail column;
- from DEF-003: amount and unit apart in pop-in rows; supplier names wrapping in the list.
The project owner will defer DEF-002.
