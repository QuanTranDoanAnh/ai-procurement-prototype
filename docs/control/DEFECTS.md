# Defect log

Everything that is wrong and not fixed in the same step. Found by a gate, by the visual review, by the project owner or by Claude Code.

Status values: `open`, `fixed` (with the commit), `deferred` (project owner only, with the reason), `rejected` (not a defect, with the reason).

To add a defect, append a row. Put steps to reproduce and what was tried in a section with the same ID below the table.

| ID | Title | Slice | Found by | Status | Date |
|---|---|---|---|---|---|
| DEF-001 | First load of the launchpad and the order page is slow: about 2,000 requests and about 30 s until the order page shows its content | S0 | Claude Code | fixed | 2026-11-30 |
| DEF-002 | Requirement view (step A4) in three columns, layout `ThreeColumnsMidExpanded`: the readiness table in the half-width order column hides Function and State in SAP Ariba SLP, and "Open in SAP Ariba (simulated)" stands alone at the top of the narrow detail form | S1 | ui-reviewer | deferred | 2026-11-30 |
| DEF-003 | Visual review of S1, round 3, findings not fixed: focus rings and the "Ctrl+E" hint left by SAP Fiori elements and the shell after navigation; table title "Requirements (n)" as large as the section title, with the card inset of a subsection table; amount and unit far apart in pop-in rows; the header expand chevron on the edge of the message strip; supplier names wrapping in the list | S1 | ui-reviewer | rejected | 2026-11-30 |
| DEF-004 | Readiness table of the order: with four columns of high importance (requirement, state in SAP Ariba SLP, result, exception), SAP Fiori elements hides the columns Type and Function (medium importance) in the two-column view as well, although step A3 lists them; they are reachable through the "Show Details" toggle of the table | S2 | ui-reviewer | deferred | 2026-12-01 |
| DEF-005 | Console messages "[FUTURE FATAL] PropertyInfo validation is disabled" for the filter bars and tables that SAP Fiori elements generates, on every screen (PF-C12, warning) | S6 | ui-reviewer | rejected | 2026-12-02 |
| DEF-006 | The line `"async": true` is written into `sap.ui5.rootView` of `app/readiness/webapp/manifest.json` from outside the repository; the UI5 linter rejects it for manifest version 2 (`no-removed-manifest-property`) and `npm run verify` fails | S8 | Claude Code | deferred | 2026-12-03 |
| DEF-007 | UI check screen `requisition-justification` (S9-12) fails on the tablet viewport: the desktop run of the same screen leaves the draft of 10004512 open (the state the screen shows), so on the tablet run the steps that open and save the draft do not find their buttons | S9 | Claude Code | fixed | 2026-12-03 |
| DEF-008 | Table settings in `controlConfiguration` keyed by the `UI.PresentationVariant` path of a section (for example `history/@com.sap.vocabularies.UI.v1.PresentationVariant#History`) are not applied by SAP Fiori elements 1.136.24; the key must be the `UI.LineItem` path. Since S9 the setting of the history table in `app/decisions` was ignored; in S10 the grid table of the rules table was ignored and its "More" trigger failed PF-C06 | S9 | Project owner (`npm run verify:ui`), Claude Code | fixed | 2026-12-04 |
| DEF-009 | Message page of the mailbox (S11): no place for "Approve and Send" and "Route" passes the visual review. Footer custom actions render transparent and cannot be emphasized; buttons inside the custom sections read as a web form | S11 | ui-reviewer, rounds 1 to 3 | deferred | 2026-12-05 |
| DEF-010 | "Open Supplier in SAP Ariba SLP (simulated)" in the section "Next Step" of the requirement detail throws a TypeError and does nothing when it is pressed before the section is bound (the object page binds the section only when it is scrolled into view) | S7 | Claude Code (browser run of S12) | fixed | 2026-12-05 |
| DEF-011 | AI notice above the message list of the mailbox (Q-008, option 2) shows the information icon instead of the AI icon and has a close button, so the notice can be removed | S12 | ui-reviewer | deferred | 2026-12-10 |
| DEF-012 | The UI check (`npm run verify:ui`, `npm run ui:check`) passes a screen that is still loading: screenshots with the loading placeholders of SAP Fiori elements, or with tables under the busy indicator, get 0 errors | S12 | Claude Code | fixed | 2026-12-10 |
| DEF-013 | Message page of the mailbox, section "Agent's Note" (M4, M7): the field "Summary Written By" names who wrote the summary, but the only AI notice of the section stands about 400 px above it, at the top of the note; on the draft, the explanation and the justification the notice stands directly above "Written By" | S13 | ui-reviewer, rounds 1 to 3 | fixed | 2026-12-10 |
| DEF-014 | Readiness app: SAP Fiori elements sometimes requests the design-time card module `sap/cards/ap/common/services/RetrieveCard.js`, which the pinned SAPUI5 build does not contain (404, PF-C12 error); seen once on `readiness-supplier-de`, tablet, in the full UI check of 11 December 2026 | S7 | Claude Code (UI check during S15) | fixed | 2026-12-11 |
| DEF-015 | Panel "Prepared Actions from the Agent Channel": where the page can scroll when it first renders (German desktop, both tablet shots), the white page header ends 12 px short of the right edge and leaves a grey strip; the title of the DynamicPage keeps `right: 12px` while its scroll container has no scrollbar width in the headless browser | S16 | ui-reviewer (S16, round 1, V4) | deferred | 2026-12-27 |
| DEF-016 | Screen `open-items-list`: a focus rectangle around the app title "Open Items" in the shell bar (desktop and tablet), and on desktop about 40 % of the viewport empty below the six rows | S10 | ui-reviewer (S17 handover) | deferred | 2026-12-28 |
| DEF-017 | Screens `assistant-answer` and `assistant-answer-de`, tablet: a grey strip of about 12 px to the right of the white page header, as in DEF-015, outside the screens DEF-015 names | S14 | ui-reviewer (S18 handover) | deferred | 2026-12-28 |
| DEF-018 | MCP tool `findGaps` ignores an unknown operating company and returns the suppliers of all companies without a note | S14 | Claude Code (MCP tool reference) | fixed | 2026-12-30 |
| DEF-019 | MCP tool `inquiries` ignores an unknown message state and returns all e-mails without a note | S14 | Claude Code (MCP tool reference) | fixed | 2026-12-30 |
| DEF-020 | MCP tool `requestException` stores a duplicate when called again for the same requirement; five repeats use up the limit of five open actions | S16 | Claude Code (MCP tool reference) | fixed | 2026-12-30 |

## DEF-001

Observed: `http://localhost:4004/launchpad.html#PurchaseOrder-manage&/PurchaseOrders(orderNumber='4500018731',IsActiveEntity=true)`, headless Chromium, signed in as `anna`: the order page showed its content after 30.2 s and 1,995 requests. The list report alone renders within the 60 s limit of the UI check. Each request is answered in about 10 to 15 ms; the time goes into the number of requests.

Cause: SAPUI5 is served from the npm framework packages by the UI5 tooling (D-012). These contain the single modules but no library preload bundles, so every module is loaded on its own. The request `sap/ushell/preload-bundles/homepage-af-dep.js` answers 404 for the same reason; the shell then loads the modules one by one.

Not tried yet. Options for slice S5 (demo hardening): build the SAPUI5 bundles locally with the UI5 tooling (`ui5 build` with framework bundles, served from the same host), or warm the browser cache before the demo. The project owner decides when this is scheduled. It does not block an S0 acceptance criterion.

Status change of 30 November 2026: the project owner deferred DEF-001 to slice S5 (performance of the first load; the bundling of SAPUI5 is decided in S5, once all four apps exist). Entered by Claude Code on the owner's instruction in the working session.

Status change of 30 November 2026: the project owner reversed the deferral in the review of S0. DEF-001 is open again and is the first task of S1: a spike of at most three attempts to serve SAPUI5 1.136.24 locally with preload bundles, within the conditions of D-012.

Spike of 30 November 2026 (S1): solved in the second of three attempts, see D-021 (proposed). First load 32.7 s / 1,815 requests before, 3.0 s / 93 requests after; `npm run verify:ui` 72 s before, 25 s after. Status stays `open` until the project owner approves D-021 and the change is committed.

Status change of 30 November 2026: fixed in commit `828b2f1` (D-021, approved by the project owner).

## DEF-002

Found by: visual review of S1 (`ui-reviewer`), rounds 1 to 4, screen `order-requirement` (desktop and tablet); round 4 also marks the section screens on tablet.

Steps: open order 4500018731, choose the anchor "Qualification Readiness", select the row "HSE questionnaire". The requirement detail opens in the third column beside the order (S1-06).

Layout in use: `ThreeColumnsMidExpanded` (list a quarter, order half, detail a quarter of the width), chosen by the project owner in the answer to Q-004 (option 2). "Open in SAP Ariba (simulated)" is an inline action in the form "State for This Supplier"; in the readiness table Requirement and Result have high importance, the other columns medium.

Attempts:
1. `ThreeColumnsMidExpanded` without changes: the order is readable; the detail is a quarter of the width and its action moves into an overflow menu.
2. `limitFCLToTwoColumns`: the detail opens in full screen and the order is not visible (S1-06 not met).
3. `ThreeColumnsEndExpanded`: the detail is readable; the order column is about 340 px wide, its anchor bar marks "Items" and a sticky header fragment of the items table shows.
4. `ThreeColumnsMidExpanded` with the two changes allowed by the project owner (commit `6ba7ec9`): the order column keeps a correct anchor bar and shows Requirement, Type and Result as columns; the action is inside the detail form.

What the reviewer still marks after attempt 4:
- `order-requirement`, desktop and tablet: V5, the readiness table in the order column hides Function and State in SAP Ariba SLP (they are behind "Show Details"); V4, "Open in SAP Ariba (simulated)" stands alone, right-aligned, at the top of the form "State for This Supplier".
- `order-readiness-section` and `order-complete-section`, tablet: V5, Function and State in SAP Ariba SLP hidden in the same way.
- Moved from DEF-003 (narrow columns): amount and unit apart in pop-in rows; supplier names wrapping in the list.

Deferred by the project owner on 2026-11-30. Reason: with three columns no layout gives both the order and the detail enough width. The layout is looked at again with the assistant pane in the D-006 spike of S2, and in S5.

## DEF-003

Found by: visual review of S1, round 3 (all seven screens).

These come from the standard rendering of SAP Fiori elements 1.136 and the shell, not from annotations of this app: the focus is set by the framework after navigation (shell title, Edit with its keyboard hint, Share, table search after the check's Tab step); a table in a section with two subsections gets its own title and card; pop-in rows place the unit after a gap; the expand chevron of a snapped header sits on its lower edge. Changing them would need custom CSS on SAP classes or overriding SAP controls, which CLAUDE.md rule 2 and UI-THM-04 do not allow. Proposed: the project owner decides in the review of S1 whether any of them must be addressed, and how.

Status change of 30 November 2026 (DEF-003): rejected by the project owner as not a defect for the items that are standard rendering of SAP controls (focus rings, the keyboard hint, heading sizes, the card of a subsection table, the expand chevron). Items caused by a narrow column (amount and unit apart in pop-in rows, supplier names wrapping) are moved to DEF-002. Entered by Claude Code on the owner's instruction.

## DEF-004

Found by: visual review of S2, rounds 1 and 2 (`order-readiness-section`, `order-requirement`); confirmed in the screenshots.

Steps: open order 4500018731, choose the anchor "Qualification Readiness". In the two-column view the table shows Requirement, Type, State in SAP Ariba SLP, Result and Exception; Function is hidden. With the assistant pane or the requirement detail open (order at half the width), Type is hidden as well. On tablet, Type and Function are hidden.

Cause: SAP Fiori elements hides columns of medium importance in a responsive table, also when there is free width (observed: about 95 px free). By the answer to Q-004 only Requirement and Result had high importance; S2 added State (the reason of a gap, step A3) and Exception ("Exception requested" with its time beside the pane, step A7).

Tried: (1) narrower column widths, no change; (2) State with high importance, State shown, Function hidden. Not tried: all six columns with high importance, because then in the half-width column the rightmost columns (Result, Exception) move under the row first, against condition (b) of the answer to Q-004.

Options: (a) keep as is: Type and Function behind "Show Details" in narrow views and Function in the two-column view; (b) all six columns with high importance: every value visible, in narrow columns Result and Exception under the row; (c) another selection of high-importance columns chosen by the project owner. Recommendation: (a) for S2, and decide the table layout together with DEF-002 in S5.

Attempt of 1 December 2026 (DEF-004), by the project owner's answer, option (c), annotations only: column order Requirement, State in SAP Ariba SLP, Result, Exception, Function, Type.
- With Function of high importance (Type medium): in the two-column view Requirement, State, Result, Exception and Function were columns; at half width (requirement detail open) Exception and Function moved under the row, Result stayed a column. Because Exception moved under the row, Function went back to medium importance as the answer prescribes; the column order was kept.
- Result after the fallback, confirmed by the visual review of `order-readiness-section` and `order-requirement`: two-column view on desktop: Requirement, State, Result, Exception, Function as columns, Type hidden (behind "Show Details") although about 100 px stay free; half width (desktop) and tablet: Requirement, State, Result as columns, Exception under the row ("Exception: None" on every row), Function and Type hidden.
- What remains: Type is never shown without "Show Details"; Function is hidden at half width and on tablet; Exception is under the row at half width, also with Function of medium importance, because four columns of high importance do not fit into half the width. The reviewer also noted the empty strip to the right of the table on desktop and the empty band above the first field of the "Rule" card in the third column.

Deferred by the project owner on 2026-12-01 to S5, together with DEF-002.

## DEF-005

Found by: the UI check (PF-C12, warning) and the visual review of S6, rounds 3 and 4. Steps: open any list or the requisition page. Every filter bar and table generated by SAP Fiori elements 1.136.24 logs "[FUTURE FATAL] PropertyInfo validation is disabled for control ws.readiness::SupplierList--fe::FilterBar::SupplierScopes. Migrate this control …", and the same for the tables and the history table. The UI check rates it as a warning; no gate fails.

Not tried yet. The message names controls that SAP Fiori elements generates; whether an annotation of the app causes it, or SAP Fiori elements 1.136 itself, is not known. Options: look it up with the UI5 MCP server and the release notes of 1.136 in slice S12 (demo hardening), or accept it as a message of the framework. Recommendation: examine it in S12.

Status change of 2 December 2026 (DEF-005): rejected as not a defect of the app. Source: `sap/ui/mdc/util/PropertyHelperUtil.js` of SAPUI5 1.136.24, function `_checkValidationExceptions`. It switches off the strict PropertyInfo validation whenever the library `sap.fe.core` is loaded (`bExceptionForFE`). `sap/ui/mdc/mixin/PropertyHelperMixin.js` then logs "PropertyInfo validation is disabled for control …" as a future error for every filter bar and table. Every SAP Fiori elements app gets it, whatever its annotations. The report of slices S1 and S2 (commit `a736369`, `ui-fidelity/report.json`) has the same message 64 times. The project owner can reopen it.

Status change of 2 December 2026 (DEF-002, DEF-004): the project owner carried both over to slice S7, as proposed in the handover of S6. The order page and its readiness table are retired. The same trade-offs return with the readiness page: the three columns `SupplierList`, `SupplierReadiness`, `RequirementDetail` (DEF-002), and the importance of the columns of the requirement table (DEF-004). The status stays `deferred`, now to S7. Entered by Claude Code on the owner's instruction.

Result in slice S7 (2 December 2026, DEF-002 and DEF-004, entered by Claude Code). The same trade-off returns on the readiness page: `SupplierList`, `SupplierReadiness` and `RequirementDetail` in three columns (`ThreeColumnsMidExpanded`, as chosen in the answer to Q-004).
- DEF-004 (columns of the requirement table): the requirement cell holds name, source and kind, so the table has five columns in this order: Product Group, Requirement, State, In SAP Ariba SLP (simulated), Function, all of high importance, with widths. Two columns (beside the list) on desktop: all five are columns (`readiness-supplier-desktop`). Three columns and tablet: Product Group, Requirement and State are columns; In SAP Ariba SLP and Function move under the row (`readiness-requirement-*`). Grouping the rows by product group was tried three times and SAP Fiori elements 1.136 did not apply it (D-043).
- DEF-002 (third column): a header action of the requirement detail moves into the overflow menu at a quarter of the width. The link "Open supplier in SAP Ariba SLP (simulated)" is therefore a link in the section "Next Step" (D-043). The anchor bar of the detail shows "Rule" and "+3"; the other sections are reached by scrolling or through "+3"; the full screen button shows all four (`readiness-explanation`). The empty band above the first field of the "Rule" card is still there.
- Proposed: the project owner decides whether DEF-002 and DEF-004 are fixed with this layout or stay deferred. Status unchanged.

Result in slice S8 (3 December 2026, DEF-002, entered by Claude Code). In the requirement detail in the third column, the section "Next Step" holds the buttons "Open Supplier in SAP Ariba SLP (simulated)" and "Request Exception" (D-049). On tablet (1024 px) the first button is wider than the column and runs past the right edge of the card (screen `readiness-next-step`, visual review of S8, round 3). The end margin of the section was removed; the label is the wording of demo step A3 and was kept. Status unchanged; left to the project owner.

## DEF-006

Found by: the UI5 linter (`npm run verify`, gate ui5lint) and `git status`. Seen three times on 3 December 2026: during the handover of S8 (removed with the owner's consent), on `main` before the S8 merge, and on `main` after it (discarded before S9 was opened). Each time the only change is one line in `app/readiness/webapp/manifest.json`, `sap.ui5.rootView`: `"async": true` after `"id": "appRootView"`. No other manifest changes; `app/requisitions`, `app/slp` and `app/decisions` were not touched.

What was checked (Claude Code, 3 December 2026):
- No file of the repository writes manifests: `srv/ui5-serving.js` writes only a build stamp under `gen/`; hooks, scripts and package scripts run no `--fix`.
- No package in `node_modules` writes the flag. `@ui5/linter` 1.23.10 only reads it (`asyncComponentFlags.js`, `ManifestLinter.js`); for manifest version 2 it reports the flag as removed.
- The VS Code workspace settings and tasks do not touch the manifest. The VS Code local history has no entry for the file.
- Installed editor extensions that edit Fiori manifests: SAP Fiori tools (extension pack 1.34.0, Application Modeler 1.34.2, Annotation Modeler, Service Modeler), UI5 Language Assistant 4.0.99, XML Toolkit. `package.json` lists `app/readiness` under `sapux`, so SAP Fiori tools treat it as a Fiori elements project. Their code is bundled; a search for "rootView" in the extension folders finds nothing readable.

Cause: not verified. Most likely an action of SAP Fiori tools on the project `app/readiness` (for example opening the Page Map or Application Information), which adds the flag for older manifest versions. Claude Code cannot run the editor to confirm it.

Options: (1) the project owner notes which editor action precedes the change, so the cause is confirmed; (2) take `app/readiness` out of `sapux` in `package.json` if SAP Fiori tools are not used for it; (3) leave it and discard the line when it appears, each time with the owner's consent. Recommendation: (1), then decide between (2) and keeping the tools. Until then Claude Code does not discard the line without asking.

Observation of 3 December 2026 (DEF-006, entered by Claude Code during S9): the same line appeared in `app/requisitions/webapp/manifest.json` (mtime 21:39:02 local time), in the uncommitted change in which Claude Code had added the header actions "Open Readiness View" and "Request Exception" to that manifest. In all four cases the flag appeared in a manifest shortly after the file had been changed (by Claude Code's edits or by the merge of S8). This fits a tool that reacts to a changed manifest, such as SAP Fiori tools in the editor; still not verified. Claude Code removed the line from its own change of the requisitions manifest and told the project owner.

Observation of 4 December 2026 (entered by Claude Code before S10 was opened): after the merge of S9 into `main` (05:48:19 local time), two manifests changed without Git, 9 and 13 seconds later: `app/requisitions/webapp/manifest.json` (05:48:28) received the `"async": true` line, and `app/decisions/webapp/manifest.json` (05:48:32) received the same line and, new, a `controlConfiguration` entry `history/@com.sap.vocabularies.UI.v1.LineItem#History` with `tableSettings.type` ResponsiveTable. S9 had moved the configuration of that table to the key `history/@com.sap.vocabularies.UI.v1.PresentationVariant#History`; the tool put the old key back beside it. Again a tool reacting to a changed manifest, now also rewriting the page configuration, which fits SAP Fiori tools (Page Map or Application Modeler) in the editor. Not verified. Both changes were discarded on `main` with the project owner's consent, before the S10 branch was opened.

## DEF-007

Found by: `npm run ui:check` (PF-C05, error), screen `requisition-justification`, viewport tablet. The desktop viewport passes and shows the intended state (screenshot `requisition-justification-desktop.png`: the message box "Warning" asking for the justification, the item kept in draft).

Cause: the UI check (`tools/ws-ui-lint/prototype/fidelity-check.mjs`) runs each screen once per viewport, on the same running service and with the same user, and the screen's state is a draft that is kept on purpose (D-050). After the desktop run the draft of 10004512 exists. The service keeps its data until it restarts.

Steps to reproduce: start the app, run `npm run ui:check -- --screen requisition-justification`.

Attempts (three, then stopped as the workflow requires):
1. Steps from the item page: Edit, Save, wait for the message box. Desktop passes. Tablet: the page opens on the saved version; clicking Edit does not open the existing draft, and the step "wait for Save" times out.
2. Steps that open the draft in either case: click Edit or the draft switch ("Saved Version"), then Save or the menu entry "Draft", Escape, Save. Tablet: the saved version again offered Edit and no switch, and the click on Save timed out.
3. Start from the list, where an own draft replaces the saved row: the item opens in the second column beside the list (no footer), and the comma selector with `:visible` matched no button; both viewports failed.

The configuration is back at attempt 1. Question Q-006 asks the project owner how to proceed.

Status change of 3 December 2026 (DEF-007): fixed. The project owner answered Q-006 with option 1 and extended the UI check (ws-ui-lint 1.4.1, `discardDrafts`). The screen `requisition-justification` names the draft of item 10 of 10004512, which its own steps leave open. Two runs of `npm run ui:check` in a row on the same service (no restart in between): 0 errors on desktop and tablet in both. The service answered the deletes with 404 where no draft existed and deleted the open draft after each screenshot without an error.

Observation of 4 December 2026, 07:33 (entered by Claude Code during S10): the `git restore` of the two manifests (about 05:51:10 local time) was followed by the same line `"async": true` in both again, at 05:51:12 (`app/requisitions`) and 05:51:14 (`app/decisions`); the `controlConfiguration` entry did not come back. A restore is a change of the file without an editor action, so the writer reacts to any change of a manifest within seconds, as a file watcher does. `app/readiness` and `app/slp`, not changed since 3 December, were not touched. Not discarded this time; left uncommitted for the project owner's decision.

Discard of 4 December 2026, 07:59 (S10, with the project owner's consent for this slice): the line in `app/requisitions` and `app/decisions` removed with `git restore`. The owner allowed Claude Code to remove the line whenever it appears during S10, with a note here each time.

## DEF-008

Found by: the project owner's `npm run verify:ui` of S10 (4 December 2026, 09:52): PF-C06 "sap.ui.core.HTML renders hand-written HTML" at `div.sapMGrowingListTrigger`, screens `rules-version` and `rules-proposal`, desktop and tablet. The same error was in Claude Code's own run at 08:20.

Steps: open `#QualificationRule-review&/RuleVersions('2027-01')`. The rules table (47 rows) shows "More [ 10 / 47 ]" although the manifest sets `tableSettings.type` GridTable for it.

Cause, verified in the browser: the manifest keyed the table settings with the target of the section facet, `rules/@com.sap.vocabularies.UI.v1.PresentationVariant#Rules`. SAP Fiori elements did not apply them; keyed with `rules/@com.sap.vocabularies.UI.v1.LineItem#Rules`, the table is a grid table and the trigger is gone. The history of 2027-01 has 11 entries, so its table showed "More [ 10 / 11 ]" as well; it is a grid table now too. S9 had changed the key of the history table in `app/decisions` to the `PresentationVariant` path (D-053 work, commit 185f734); its setting (ResponsiveTable, the default) was therefore ignored without a visible effect. Restored to `LineItem#History`. This also explains the `LineItem#History` entry that the tool of DEF-006 wrote into that manifest on 4 December. `app/readiness` keys `requirements/@…PresentationVariant#LookUp` (accepted slice); not changed in S10, named in the handover.

## DEF-009

Found by: visual review of S11 (ui-reviewer), `mailbox-message`, `mailbox-draft` and `mailbox-routing`, rounds 1 to 3 on 5 December 2026.

Steps: open the mailbox as `anna`, open M1 or M4.

Three attempts, each answered "no":
1. Round 1: "Approve and Send" and "Route" as custom footer actions of the manifest, beside the annotated footer actions "Edit Draft" and "Switch Language". The custom actions render transparent, the annotated ones outlined: the main action looks weakest (V8, V10).
2. Round 2: `buttonType: "Ghost"` on the custom footer actions has no effect (SAP Fiori elements 1.136 allows only Ghost or Transparent and does not apply it in the footer); "Edit Draft" and "Switch Language" moved to the page header, so the footer held only the two transparent actions. They read as links; nothing is emphasized (V8).
3. Round 3: "Approve and Send" as an emphasized button under the draft and "Route" as a button in the agent's note, inside the custom sections. They read as a web form; actions of the draft sit in two places (V4, V10).

Not tried, because each needs a decision: an annotated action with the standard confirmation of SAP Fiori elements in place of the action confirmation (breaks UI-CNV-03 to UI-CNV-05 and D-058); a toolbar of the custom section (not offered for a custom section by the manifest of SAP Fiori elements 1.136, not verified with the Fiori MCP server, which was not available). Question Q-009.

Status of DEF-009 changed to deferred on 5 December 2026 by the project owner (answer in chat): the buttons stay inside the sections, as answered in Q-009 (option 1).

Status change of 5 December 2026 (DEF-006): deferred by the project owner with the approval of the plan of S12. The cause lies outside the repository (a tool that rewrites a manifest after it changes) and cannot be fixed in the code. The demo runbook tells the presenter to run `git status` before a demo and to discard such a line. Entered by Claude Code.

DEF-010 (5 December 2026, found by Claude Code in the browser run of the short run, slice S12). Steps: open Nordwind Metall GmbH, select the row "HSE questionnaire for work on site", scroll the requirement detail to "Next Step" and press "Open Supplier in SAP Ariba SLP (simulated)" at once. Console: "Event Listener for event 'press' failed … TypeError: Cannot read properties of null (reading 'getProperty') at onOpenInSlp"; the supplier page does not open. Cause: the button was visible while its binding context was still null. Fix in S12: the button is enabled only when the requirement is bound (`enabled="{= !!%{supplierNumber} }"`), and the handler returns when there is no context. Status: fixed in the S12 commit.

DEF-011 (10 December 2026, found by the ui-reviewer in the visual review of S12, screen `mailbox-list`, V11). The strip is set with `setCustomMessage` of the list report ExtensionAPI, the public way of SAP Fiori elements. In SAPUI5 1.136 the strip of the list report is built with `showIcon="true"` and `showCloseButton="true"` fixed (`sap/fe/templates/ListReport/view/fragments/CollectionVisualization.fragment.xml`, lines 16 and 17), and the API takes no icon. A strip with the AI icon and without a close button needs custom UI or a change of a control that SAP Fiori elements owns. Question Q-010.

Status change of 10 December 2026 (DEF-011): deferred by the project owner, who answered Q-010 with option 1 (keep the strip as built; icon and close button are SAP standard for it). Entered by Claude Code on the owner's instruction in the working session.

DEF-012 (10 December 2026, found by Claude Code after the merge of S12). Screenshots of passed runs that show the page still loading: 9/10 December `readiness-ready` desktop, `readiness-expired` desktop, `readiness-requirement` tablet; 10 December `readiness-list` tablet; in the final run of S12, merged into `main`, `readiness-supplier` desktop, `readiness-not-checked` tablet and `readiness-expired` tablet (the last one with no placeholders but "Unnamed Object" and empty fields). All were checked against the same screens taken alone, which show their data, so the app is not at fault. The handover of S12 had said that no screenshot of the final run showed placeholders; that check had looked at file sizes only.

Attempts to retake the three screens of the final run (branch `docs/20261210_01_s12-screenshot-correction`): (1) `npm run ui:check -- --screen <name>` one after another under `cds watch`: the tablet captures were right, all three desktop captures half-loaded, because each check writes `ui-fidelity/report.json` and `cds watch` restarts on it, so the next run meets a cold app; (2) and (3) the same under `cds serve all` without file watching: `readiness-supplier` desktop right, `readiness-not-checked` and `readiness-expired` desktop half-loaded. Result kept: the retaken `readiness-supplier` desktop and the three tablet captures; the two desktop captures of `readiness-not-checked` and `readiness-expired` from the final run, which were right. All 78 screenshots on the branch were looked at and show their data. The cause lies in `tools/ws-ui-lint/prototype/` (protected): the check takes the screenshot before SAP Fiori elements has finished loading, and nothing in its rules detects the placeholders. On this computer, short of memory, loading takes longer. Question Q-011.

Status of DEF-012 on 10 December 2026: Q-011 answered with option 1; the project owner extends the UI check (protected files). Status stays `open` until then. Entered by Claude Code on the owner's instruction.

Status change of 10 December 2026 (DEF-012): fixed on branch `feature/20261210_01_def012-ui-check-waits-for-loading`. Claude Code wrote the patch; the project owner applied it to the protected `tools/ws-ui-lint/prototype/fidelity-check.mjs` (Claude Code's permission settings block that folder). The check now waits, after the existing waits, until no element matching `loadingSelectors` (`.sapFePlaceholderContainer`, the placeholders of SAP Fiori elements, and `.sapUiLocalBusyIndicator`, the busy indicator of a control) is visible, for at most `loadingTimeoutMs` (30 s); otherwise it reports PF-C05 as an error ("The screen was still loading …"). Evidence: (1) a probe of `readiness-supplier` while it loads: placeholders and busy indicator visible from 2.9 s to 8.3 s, none once the page shows its data; (2) the error path: `readiness-list` with the shell bar as loading selector (test config outside the repository) reports the PF-C05 error on both viewports; (3) full `npm run verify:ui` after a reset: 78 runs, 0 errors, and all 78 screenshots looked at: none shows a page still loading.

DEF-013 (10 December 2026, visual review of S13, screen `mailbox-routing`, prepared and live mode, V11). Three attempts: (1) round 1, the source line was a plain text after the summary; changed to the label "Summary Written By" with its value: still far from the notice (round 2). (2) Round 2: moved "Summary Written By" above "Summary of the Request": still about 400 px below the notice (round 3). (3) A second AI notice (`ws.reuse.fragments.AINotice`) directly above "Summary Written By": the fragment contains a control with the fixed ID `aiNotice`; used twice in the note it gives "adding element with duplicate id …Note--aiNotice", and every mailbox message page stayed in its loading state (full `npm run verify:ui` of 10 December, 17:18: 10 screen runs failed with PF-C05). Attempt 3 was undone; `npm run ui:check -- --screen mailbox-routing` after it: 0 errors. Question Q-013.

Status change of 10 December 2026 (DEF-013): fixed after the owner's answer to Q-013 (option 1). The ID prefix proposed in Q-013 (`<core:Fragment id="summaryAi" …/>`) did not work: SAP Fiori elements does not prefix the ID of a fragment nested in a custom section, and the page again stayed in its loading state with "duplicate id …Note--aiNotice" (single-screen check of mailbox-routing, 17:55). The notice is now written out in `app/mailbox/webapp/ext/fragment/Note.fragment.xml` (HBox `summaryAiNotice` with the AI icon and the text `{reuse>aiNotice}`), directly above "Summary Written By". Review round 4 confirmed it (V11 yes). Its finding V12 (the routing looked AI-written) led to D-066. Full `npm run verify:ui` of 19:11: pass, 80 runs, 0 errors, no duplicate ID.

## DEF-014

Found by: `npm run verify:ui` of 11 December 2026, 2 errors of 96 screen runs: `readiness-supplier-de`, tablet, "Request failed: 404 http://localhost:4004/ui5/resources/sap/cards/ap/common/services/RetrieveCard.js" (PF-C12). The run before, 45 minutes earlier with the same readiness code, passed; the screen alone passed twice right after. The readiness app is not changed by S15.

Cause, as far as known: the same module as in D-036 (requisitions) and D-062 (mailbox): the collaboration manager of SAP Fiori elements 1.136 loads design-time cards that the local build (D-021) does not contain. The mailbox switched it off in its Component.js (D-062); the readiness app did not, and the request seems to depend on timing.

Steps to see it: run `npm run verify:ui` several times; watch `readiness-supplier-de` on tablet.

Option: switch off the collaboration manager in the readiness app as in D-062 (and in the other Fiori elements apps), in a slice that may change the readiness app. Recommendation: do so in the next slice that touches the readiness app, or in a small fix slice the owner starts.

## DEF-015

Observed: `npm run ui:check -- --screen assistant-agent-channel-de` (desktop) and `--screen assistant-agent-channel` (tablet), signed in as Ben with the seeded action prepared through MCP (D-072). The white header of the DynamicPage (title, intro, suggestions) ends at x = 1428 of 1440 (tablet: 1012 of 1024); a grey strip shows to its right. English desktop is not affected: there the page fits the window and does not scroll.

Cause found with a probe in headless Chromium (Playwright, same browser as the check): on Ben's German screen the title wrapper of the DynamicPage has the inline style `right: 12px` and the header is 1428 px wide, while the content wrapper has `clientWidth` = `offsetWidth` = 1440 (no scrollbar width). On the accepted S14 screen `assistant-answer-de` (Anna, page also scrolls) the same element has `right: 0px` and the header is 1440 px: there the content changes after the user's click and the DynamicPage computes the offset again. On the S16 screens the panel arrives during the first rendering, and the offset of 12 px stays.

Tried (three attempts, then stopped as the project rules require):
1. A step clicking the panel title after load (as the S15 screens click into the page): fixed the focus ring on the shell title (V10), not the strip.
2. A step clicking the intro text, as the S14 screens do: same result.
3. A step pressing "Refresh" in the panel, so that the list is rendered again after load: the strip stays.

Not verified: whether a person sees the strip in a desktop browser with classic scrollbars; there the 12 px would be taken by the visible scrollbar, and the header would end where the scrollbar begins. Question Q-016.

Status change of 27 December 2026 (DEF-015): deferred, on the project owner's answer to Q-016 (option 3, then option 2 because the strip does not show in a real browser). Check in Chrome on Windows (the owner's browser, through Claude in Chrome), signed in as Ben, `launchpad.html?sap-language=de#ProcurementData-ask`, window 1552 × 880: the content wrapper has a visible scrollbar of 15 px (`offsetWidth` 1536, `clientWidth` 1521), the title has `right: 15px`, and the white header ends at x = 1521, where the scrollbar begins; no strip shows. The strip is the scrollbar offset of the DynamicPage in the headless browser of the UI check, which draws no scrollbar. Not checked in a real browser at tablet width; the mechanism is the same. The app is not changed.

## DEF-016

Observed: visual review at the handover of S17, screen `open-items-list` (desktop and tablet), V4 and V10: the shell-bar title "Open Items" has a dark focus rectangle, as after keyboard focus; no other screen of the review shows it. V9 (desktop only): below the six rows of the list, the lower part of the viewport stays empty grey.

Steps: `npm run ui:check -- --screen open-items-list`, or open the tile "Open Items" in the launchpad as any user; look at `ui-fidelity/shots/open-items-list-desktop.png`.

Not caused by S17: the screenshot of this run is the same as the one committed with S10 on 5 December 2026 (commit c79d553), compared side by side. S17 changes no screen and no code of `app/`. The empty space follows from the six open items of the seed data. The S14 and S15 screens remove a similar focus ring with a click step into the page after load; the screen `open-items-list` has no such step.

Not fixed in S17, whose scope has no screen change. Options for the owner: a step in `ui-fidelity.config.json` that clicks into the page after load, as on the S14 to S16 screens (likely the focus is left by the start of the check, not by the app; not verified); or accept both as they are.

## DEF-017

Observed: visual review at the handover of S18, screens `assistant-answer` and `assistant-answer-de` on the tablet viewport (1024 px), V4: the white page header (title, intro, suggestions) ends at about x 1012; the 12 px to its right are grey, from the shell bar down to the end of the header.

Steps: `npm run ui:check -- --screen assistant-answer`; look at `ui-fidelity/shots/assistant-answer-tablet.png` and `assistant-answer-de-tablet.png`.

Not caused by S18 or S16: the screenshot committed with S15 (commit 79dc9e8, 11 December 2026) shows the same strip, compared side by side by Claude Code; S18 changes no screen and no code of `app/`. The mechanism is likely the one of DEF-015 (the DynamicPage keeps a scrollbar offset computed at first rendering; the headless browser draws no scrollbar), on a page that scrolls at tablet width; not verified for these screens.

Not fixed in S18, whose scope has no screen change. Options for the owner: treat it with DEF-015 (deferred: in a real browser the scrollbar takes the 12 px), or look at it in a real browser at tablet width first.

Status change of 28 December 2026 (DEF-014): fixed in S19 (branch feature/20261229_02_s19-defect-fixes, commit "S19: …"). The Component.js of readiness, decisions, openitems, requisitions, rules and slp returns false from `isCollaborationManagerServiceEnabled`, as the mailbox does since D-062 (D-075). Two full runs of `npm run verify:ui` in a row after the change: pass, 0 errors, 350 warnings each, no request for `sap/cards/ap` in either log or report. The defect depended on timing; two clean runs make the fix likely, they do not prove it.

S19 result of 28 December 2026 (DEF-016), status stays open for the owner:
- (a) Focus rectangle: checked in Chrome on Windows (the owner's browser, through Claude in Chrome). Opened by deep link (`launchpad.html#OpenItem-display`), the shell sets the focus on its app title (`shellAppTitle-button`, `:focus-visible`); the readiness app opened by deep link shows the same, so it is the launchpad sandbox, not the app. Opened from the tile, as in the demo, the focus goes to the first filter field and no rectangle shows. Fixed in the check: `open-items-list` and `open-items-list-de` click `#shell-header` after load, as the mailbox screens do; the screenshots of both screens, desktop and tablet, show no rectangle. No screen, step or expectation removed.
- (b) Empty space below the six rows on desktop: not changed. It follows from the six open items of the seed data; a list report with six rows shows it in SAP Fiori too. Recommendation: deferred by the owner.

S19 result of 28 December 2026 (DEF-017), status stays open for the owner: checked in Chrome on Windows with the app in a frame of 1024 × 768 px on the same local page (Chrome kept the window at 1552 px), signed in as Ben, `#ProcurementData-ask`: the page scrolls, the content wrapper has `offsetWidth` 1024 and `clientWidth` 1009 (a visible scrollbar of 15 px), the title wrapper has `right: 15px`, and the white header ends at x = 1009, where the scrollbar begins; no strip shows. The answer to the Nordwind question did not render in the frame (not investigated), but the page scrolls already before the answer. Same mechanism as DEF-015. Recommendation: deferred by the owner, as DEF-015. App not changed.

Status change of 28 December 2026 (DEF-016): deferred by the project owner. Part (a), the focus rectangle on the shell title, was fixed in S19 (accepted-S19). Part (b), the empty space below the six rows on desktop, stays: it follows from the six open items of the seed data, and seed data is not added only to fill the screen.

Status change of 28 December 2026 (DEF-017): deferred by the project owner, as DEF-015. In Chrome at 1024 px width the visible scrollbar takes the 12 px and no strip shows (S19 measurement above); the strip appears only in the headless browser of the UI check, which draws no scrollbar. The app is not changed.

## DEF-018

Steps: `findGaps` with `{"operatingCompany": "zzz"}` and Anna's key. Observed on 30 December 2026: seven suppliers, all of Operating Company A, no note. Expected: `found: 0` with a note, as for an unknown product group. Cause: `findGaps` in `srv/assistant/tools.js` checks only the product group for a missing match. An agent could present the list as filtered.

Not fixed: no slice is in work. Proposal: `docs/control/proposals/MCP-DEFECT-FIXES-S20.md`.

## DEF-019

Steps: `inquiries` with `{"state": "zzz"}` and Anna's key. Observed on 30 December 2026: all seven e-mails, no note. Expected: `found: 0` with a note. Cause: `inquiries` in `srv/assistant/tools.js` leaves out the filter when the state has no match.

Not fixed: no slice is in work. Proposal as for DEF-018.

## DEF-020

Steps: `requestException` with `{"supplier": "Salzach", "requirement": "HSE questionnaire for work on site"}` and Anna's key, six times. Observed on 30 December 2026: five preparations are stored; the sixth call, and `sendReply` for M5 after it, are refused because of the limit of five. Expected: a repeated call replaces the earlier preparation, as `sendReply` and `routeMessage` do. Cause: `prepareExceptionRequest` in `srv/readiness-service.js` inserts without removing the user's earlier preparation of the same requirement.

Not fixed: no slice is in work. Proposal as for DEF-018.

Status change of 30 December 2026 (DEF-018, DEF-019, DEF-020): fixed in S20 (branch feature/20261230_02_s20-mcp-defect-fixes, commit "S20: …"). `findGaps` and `inquiries` return `found: 0` with a note for an unknown operating company or state; `prepareExceptionRequest` replaces the user's earlier preparation of the same requirement (D-076). Tests: `test/mcp-defects.test.js`; the tests of the defects failed before the fix and pass after it.
