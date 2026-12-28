# Questions for the project owner

Anything Claude Code must not decide alone, and anything it could not resolve after three attempts. Work that depends on an open question waits.

Status values: `open`, `answered`.

To ask, append a row. Below the table, add a section with the same ID: the context, the options, your recommendation, and what is blocked until the answer. The project owner writes the answer in that section and sets the status.

| ID | Question | Slice | Blocks | Status | Date |
|---|---|---|---|---|---|
| Q-001 | S0 specification describes version 1 (Cases, 28 evaluation cases, tile "Supplier Evaluations"), but approved D-007 rescopes to WP1/WP2 and says S0 must not start before the v1 documents are rewritten. Which scope does S0 build? | S0 | Data model, seed data, app, tile, S0-02, S0-06 | answered | 2026-11-29 |
| Q-002 | Decision D-003 loads SAPUI5 from the SAP content delivery network, but the UI fidelity check PF-C09 reports every script, style or font from another host as an error, and its list allowedAssetHosts is empty. How is SAPUI5 loaded? | S0 | S0-05 | answered | 2026-11-29 |
| Q-003 | ws-ui.config.json registers the routing target RequirementResultPage for ws.orders, guardrails.json requires three targets for ws.orders, and the lint rule manifest-fe-templates then requires the target in the manifest. The target shows a readiness result, which is built in S1 (ReadinessResults is left out of S0). How does S0 pass this? | S0 | S0-04 (ESLint) | answered | 2026-11-30 |
| Q-004 | With three columns on desktop (list, order, requirement detail), either the order column or the detail column is too narrow to look right. Which trade-off does the demo accept? | S1 | Visual review of order-requirement (S1-06 is met) | answered | 2026-11-30 |
| Q-005 | The supplier list shows "Status per Product Group" as one text cell ("On-site installation services: Gap, Steel components: Ready") without semantic state. Keep it, drop it, or move the per-group status into slice S7? | S6 | Visual review of readiness-list (S6-03 is met) | answered | 2026-12-02 |
| Q-006 | The screen `requisition-justification` shows a draft that is kept on purpose; the UI check runs it once per viewport on the same data, so the tablet run starts with the draft of the desktop run and fails (DEF-007). How should the screen be made repeatable? | S9 | S9-12 (`npm run verify:ui` fails on one screen and viewport) | answered | 2026-12-03 |
| Q-007 | Fidelity rule PF-08 asks every list report for row navigation; S10-08 says the open item list "offers no action", and the open item list has no detail page (architecture 6: one routing target `OpenItemList`). Does the open item list need row navigation? | S10 | Visual review of open-items-list (S10-08 is met) | answered | 2026-12-04 |
| Q-008 | The message list shows the classification (topic, responsibility) in columns. UI-AI-01 and table 9.4 ask for the AI notice wherever a classification is shown; a generated list report has no place for the notice on a column or the table. How should the list carry it? The same applies to the history detail "Classified: Supplier inquiry: Invoice submission" | S11 | Visual review of mailbox-list, round 2 (V11) | answered | 2026-12-05 |
| Q-009 | Where do "Approve and Send" and "Route" belong on the message page of the mailbox (DEF-009)? | S11 | Visual review of mailbox-message, mailbox-draft and mailbox-routing, rounds 1 to 3 | answered | 2026-12-05 |
| Q-010 | The AI notice of the mailbox list (DEF-011) cannot carry the AI icon or lose its close button through the public API of SAP Fiori elements. Keep it, or replace it? | S12 | Visual review of mailbox-list (V11) | answered | 2026-12-10 |
| Q-011 | The UI check passes screens caught while still loading (DEF-012). Should the check wait for SAP Fiori elements to finish loading and fail on loading placeholders? | S12 | Screenshots after the merge of S12 | answered | 2026-12-10 |
| Q-012 | Real model answers through a simulated SAP Business AI API (proposal `docs/control/proposals/AI-MOCK-API.md`): approve DEV-001 and D-065, change the brief, and start slice S13? | S13 | Owner's request of 10 December 2026 | answered | 2026-12-10 |
| Q-013 | How should the routing summary of the agent's note carry its AI notice (DEF-013)? | S13 | Visual review of S13, rounds 1 to 3 | answered | 2026-12-10 |
| Q-014 | AI workspace (proposal `docs/control/proposals/AI-WORKSPACE.md`): approve DEV-002 and D-067, change the brief, and plan slices S14 (questions) and S15 (agent)? | S14 | Owner's request of 10 December 2026 | answered | 2026-12-10 |
| Q-015 | MCP adapter (proposal `docs/control/proposals/MCP-ADAPTER.md`): so that a Copilot Studio agent uses the same core service as the SAP Fiori apps; change the brief and plan slice S16? Which reachability, place of confirmation and library? | S16 | Owner's request of 27 December 2026 | answered | 2026-12-27 |
| Q-016 | DEF-015: the page header of the S16 panel screens ends 12 px short of the right edge where the page scrolls at first rendering. Fix in the app, accept as a layout of the framework in the headless check, or check in a real browser first? | S16 | Visual review of S16, round 1 (V4); `/slice-handover` | answered | 2026-12-27 |
| Q-017 | More read tools for the MCP adapter (proposal `docs/control/proposals/MCP-READ-TOOLS.md`): add `preparedActions`, `getRecord`, `requisitionCheck`, `ruleOpenItems` and `whoAmI` as slice S17? What does `ruleOpenItems` return, and does `preparedActions` list only actions prepared through MCP? | S17 | Proposal of S17; brief, `docs/slices/S17.md` and the S17 entry of `status.json` (owner) | answered | 2026-12-28 |
| Q-018 | Six MCP tools proposed by the owner for the Copilot Studio agent (`get_supplier_readiness`, `get_requirement_trace`, `list_suppliers_with_gap`, `get_my_exception_requests`, `prepare_exception_request`, `submit_exception_request`): which to add in a slice S18, under which names, and may an exception request be submitted through MCP after the buyer confirms in a card in Copilot? | S18 | Proposal and draft of S18 | answered | 2026-12-28 |

## Q-001

Context: `docs/slices/S0.md`, `docs/brief/PROTOTYPE-ARCHITECTURE.md` and `docs/brief/DATA-SPEC.md` describe the version 1 scoring workspace: entities Cases, Criteria, CriterionScores, Evidence; 28 cases with `CASE-1001` to `CASE-1004`; app `app/review`; tile "Supplier Evaluations"; S0-06 asks for D-001 to D-005 to be approved, but D-004 and D-005 are superseded. Brief version 2 and decision D-007 (approved) drop that scope and say these documents, `guardrails.json` (required screens), `ws-ui.config.json` (`feTemplates`) and parts of `CLAUDE.md` and `.claude/rules/` must be rewritten before S0 starts. All of these are protected files, so Claude Code cannot rewrite them. There is no version 2 data specification (entities, volumes, seed content for purchase orders, product groups, requirements, tasks, messages).

Options:
1. Build S0 as written (version 1 entities and seed data). Meets the acceptance criteria literally, but builds a data model that D-007 has dropped; S1 would replace it.
2. The project owner rewrites S0, the architecture and the data specification for version 2 first; Claude Code then plans S0 again.
3. Build now only what does not depend on the scope: CAP project in `package.json`, mock users `anna`, `jonas`, `miriam`, launchpad sandbox with `sap_horizon`, one SAP Fiori elements list report and object page, a service test and `npm test`, all gates running on real files. The entity and the seed data are a minimal version 2 shape (for example Suppliers and PurchaseOrders, tile "Purchase Orders (simulated)") proposed by Claude Code as a decision and approved before code. S0-02 and S0-06 are replaced by the project owner.

Recommendation: option 2, or option 3 if the owner wants progress before the rewrite. Option 3 still needs the owner to amend S0-02 and S0-06 and the entity names, because the acceptance criteria are the basis of acceptance.

Blocked until the answer: `db/` entities and seed data, the app and tile names, `ws-ui.config.json` routing targets, S0-02, S0-06.

## Q-002

Context: D-003 (approved) loads SAPUI5 1.136 from the SAP content delivery network. `tools/ws-ui-lint/prototype/fidelity-check.mjs` (PF-C09) treats only the page host and `allowedAssetHosts` as own hosts; the default of `allowedAssetHosts` is empty. With the content delivery network every UI5 script and theme file is reported as an error, so S0-05 cannot pass. Adding the host to `ui-fidelity.config.json` is a key that overrides a default of the check, which WORKFLOW.md section 5 forbids without approval.

Options:
1. Keep D-003 and approve setting `allowedAssetHosts` to the SAPUI5 host (for example `ui5.sap.com`) in `ui-fidelity.config.json`, recorded as a deviation in `docs/control/DEVIATIONS.md`.
2. Replace D-003: serve SAPUI5 1.136 from the local service through the UI5 tooling (`cds-plugin-ui5` with the SAPUI5 framework libraries from npm). All assets come from localhost; PF-C09 passes without a change; the demo runs without internet once the libraries are installed. Costs: more set-up and a larger install.

Recommendation: option 2. It meets PF-C09 and CLAUDE.md rule 4 as written and removes the internet dependency of the demo that D-003 named as its risk. Option 1 is quicker if the demo room has reliable internet.

Blocked until the answer: how the launchpad sandbox and the app load SAPUI5, and S0-05. Everything else in S0 can be built first.

## Q-003

Context: `ws-ui.config.json` names three routing targets for `ws.orders`: `PurchaseOrderList`, `PurchaseOrderPage` and `RequirementResultPage`. `guardrails.json` (`requiredApps.ws.orders.minFeTemplates: 3`) keeps all three registered. The ESLint rule `ws-ui/manifest-fe-templates` reports: "Routing target RequirementResultPage is missing. It must use sap.fe.templates.ObjectPage" in `app/orders/webapp/manifest.json`. S0 builds a list report and an object page with default content; the requirement detail shows a readiness result (rule, state, link to SAP Ariba (simulated)), and the project owner decided that `ReadinessResults` is left out of S0 and its form is decided in S1. There is nothing in S0 for the target to show.

Options:
1. The project owner lowers `requiredApps.ws.orders.minFeTemplates` to 2 for S0 (or makes it apply from S1), and Claude Code removes `RequirementResultPage` from `ws-ui.config.json` until S1 adds the screen.
2. Claude Code adds the target in S0 as an object page on an entity that exists now, for example the supplier's state of a requirement (`SupplierQualifications`), reached from the order page. S1 then replaces its entity with the readiness result. This builds a screen S0 does not ask for and that S1 changes.
3. Claude Code adds the target to the manifest without a route that reaches it. Not recommended: it exists only to satisfy the lint rule (CLAUDE.md rule 6).

Recommendation: option 1. It keeps S0 within its scope and the check meaningful; S1 registers the target together with the screen.

Blocked until the answer: `npm run verify` (ESLint step) and with it S0-04. All other S0 work continues.

Answer of 30 November 2026: the project owner approved option 1. Claude Code removed `RequirementResultPage` from `ws-ui.config.json`; ESLint now passes. `npm run verify` still fails on the guardrail "app \"ws.orders\" must name at least 3 routing targets", because `requiredApps.ws.orders.minFeTemplates` in the protected `docs/control/guardrails.json` is still 3. Waiting for the project owner to change it to 2 (or make it apply from S1). The status stays `open` for the owner to set.

## Q-004

Context: step A4 opens the requirement detail "in a second column" beside the order (S1-06: "the order stays visible on desktop"). The visual review of S1 (rounds 1 and 2) rates the screen `order-requirement` as needing changes in each layout tried. Three attempts (DEF-002):

1. `ThreeColumnsMidExpanded` (list 25 %, order 50 %, detail 25 %): the order is readable; the detail column is about 350 px wide, its action "Open in SAP Ariba (simulated)" moves into an overflow menu, and the readiness table of the order shows its fields under each row.
2. `limitFCLToTwoColumns`: the detail opens in full screen and the order is no longer visible, which S1-06 does not allow.
3. `ThreeColumnsEndExpanded` (25 %, 25 %, 50 %, current): the detail is readable and its action is visible; the order is squeezed into about 340 px. After the layout change its anchor bar marks "Items" and a sticky table header of the items shows, because SAP Fiori elements keeps the scroll position of the narrower column.

Options:
1. Keep `ThreeColumnsEndExpanded` and accept the narrow order column (the presenter can close the list column with the arrow of the layout, or use full screen on the detail).
2. Use `ThreeColumnsMidExpanded` and accept the action in the overflow menu of the narrow detail.
3. Change S1-06 / A4 so that the detail opens with the list hidden (two columns: order and detail) through a custom routing setting; this needs a change of the slice specification.

Recommendation: option 1. The detail is what step A4 is about, and it is complete and readable; the order stays visible as S1-06 requires. Nothing is blocked; the handover of S1 states the gap.

Answer of 30 November 2026 (project owner, entered by Claude Code on the owner's instruction): option 2 (`ThreeColumnsMidExpanded`). One more attempt, limited to two changes: (a) "Open in SAP Ariba (simulated)" as a link or button in the content of the detail, not as a header action; (b) Requirement and Result with high importance in the readiness table. No custom CSS, no custom routing. Option 2 stays whatever the result; what remains is recorded under DEF-002, which the owner will defer. Done: both changes made; the result is in DEF-002.

## Q-005

Context: S6-03 asks for "Product groups covered" as text with semantic state ("1 of 2"). The visual review of S6, round 1, found that the same "0 of 1" is critical for a supplier with a gap and neutral for a supplier whose only product group is not checked, so only the colour tells them apart (UI design standards 6.4). Round 2 added the column "Status per Product Group" with the status words of each product group. Rounds 3 and 4 mark that the words in this column carry no semantic state: a table cell of SAP Fiori elements takes one criticality, and the cell holds several product groups.

Options:
1. Keep both columns: the count with its state, and the words without state (current).
2. Drop the word column and show the count alone, as S6-03 and step A1 describe. The ambiguity of "0 of 1" stays until the page is opened.
3. Show one row per scope and product group, with the status word and its semantic state per row. This changes the screen structure of SupplierList and step A1 ("1 of 2" per supplier), so it needs a decision and possibly a change of the S7 specification.

Recommendation: option 1 for S6. Decide between 1 and 3 together with the readiness page of slice S7, where each product group gets its own status with semantic state.

Blocked until the answer: nothing in S6.

Answer of 2 December 2026 (project owner, entered by Claude Code on the owner's instruction): option 1. The supplier list keeps both columns: "Product Groups Covered" with its semantic state, and "Status per Product Group" with the status words without state.

## Q-006

Context: DEF-007. S9-12 asks that `requisition-justification` (item 10 of requisition 10004512, after a save without justification) passes `npm run verify:ui`. The state is a draft kept on purpose (D-050). The UI check runs each screen on desktop and then on tablet against the same service, and it has no step that discards a draft or resets the data. Three attempts with the available steps failed (DEF-007). The desktop run passes.

Options:
1. The project owner extends the UI check (`tools/`, protected) with a step that sends a request, for example the discard of a draft, or with a reset of the seed data before each viewport. Then the screen begins with "discard the draft of 10004512" and works on both viewports.
2. The project owner lets a screen declare the viewports it runs on, so that `requisition-justification` runs on desktop only, and a second screen with another item (for example 10004518 after the value is raised) covers the tablet.
3. The service discards a user's own draft of a requisition item when the same user opens the saved version again. That would change the draft behaviour of the app for the test only; Claude Code does not recommend it (rule 8, no special case for a test).
4. Use another item on tablet by a second screen name, e.g. `requisition-justification-tablet` on 10004518; but every screen also runs on desktop, where the same problem returns for that item.

Recommendation: option 1 (a step that discards a draft), because it also helps later screens that end in a draft (S10, S11). Blocked until the answer: S9-12 for this one screen and viewport; `/slice-handover` (the handover needs a passing `npm run verify:ui`).

Answer of the project owner (3 December 2026), entered by Claude Code on the owner's instruction:

Q-006: option 1, as a declared draft, not as a UI step. I updated tools/ws-ui-lint to 1.4.1 and committed it on this branch.

A screen can now name the drafts its own steps leave open:
  "discardDrafts": ["/odata/v4/<service>/<Entity>(<key>,IsActiveEntity=false)"]
The check deletes each one through the service, as the user of the screen, before the screen opens and after its screenshot. The path is written unencoded and must address IsActiveEntity=false. See tools/ws-ui-lint/prototype/UI-FIDELITY-RULES.md, section 6.

Do this:
1. Add discardDrafts to requisition-justification with the draft of item 10 of 10004512. Its steps start from the saved item each time.
2. Run npm run ui:check twice in a row without restarting the server. Both runs must pass on desktop and tablet.
3. If the service does not answer the DELETE with 200, 204 or 404, stop and tell me the status and the response. Do not work around it.

Not options 2 or 3. Use discardDrafts only for a draft that the steps of that same screen leave open. Set Q-006 to answered with this text.

Status change of 3 December 2026 (Q-006): answered.

## Q-007

Context: the visual review of S10 (ui-reviewer, 4 December 2026) answered PF-08 with "no" for `open-items-list`, because its rows have no navigation chevron, and named the conflict with S10-08 for the project owner to settle. Architecture section 6 gives the open items one target, `OpenItemList` (list report, read-only, custom parts: none); S10-08 says "The list offers no action".

Options: (1) no row navigation, as built: the list is read-only and every row says what it is about in its subject; PF-08 is read as applying to list reports with a detail page. (2) Navigation from a request row to the decision screen of that request (`ExceptionRequest-decide&/ExceptionRequests('…')`), and no navigation for the other kinds. The decision screen itself only allows a person of the directory to decide, so the list would still offer no action of its own. (3) A detail page for every open item; architecture section 6 names none.

Recommendation: (1) for S10, as the specification for the slice is the narrower document. (2) is a candidate for the demo hardening in S12 if Miriam should follow a waiting request from the list.

Blocked until the answer: nothing; the visual review of `open-items-list` lists PF-08 as open.

Answer of 5 December 2026 (project owner): option 1, and this is final, not deferred to S12.

The open item list stays read-only without row navigation, as S10 and architecture section 6 say. PF-08 was imprecise: row navigation is required where a list has a detail page. The project owner has changed the rule text in `tools/ws-ui-lint/prototype/UI-FIDELITY-RULES.md` accordingly.

Condition: because a row cannot be opened, each row must name its object so that it can be found in its own app. A request row shows the request number, the supplier, the product group and the requirement; a card row the request number and the addressee; a product group row the product group; a directory row the function and the operating company. If the subject does not carry this today, add it.

Option 2 is not planned for S12: S12 adds no screens or flows. If navigation from this list is wanted later, it comes as a decision of the project owner.

Follow-up by Claude Code: the subjects already carried every part of the condition (request: `EXC-1007 · supplier, product group, requirement`; card: addressee and request number; product group: its name, with the operating company in its column; directory: function and operating company). No change to the subjects was needed. A test in `test/open-items.test.js` now checks the condition for every row.

## Q-008

Context: the visual review of S11 (ui-reviewer, round 2, 5 December 2026) answered V11 with "no" for `mailbox-list`: the columns Topic and Responsible show what the agent recognised, and nothing on the list carries the AI notice. S11 asks for topic and responsibility in the list (scope and step F1). On the message page the classification stands in the agent's note with the notice (D-057). SAP Fiori elements gives a list report no place for a notice on a column or on the table; CLAUDE.md rule 1 allows custom UI only for the AI notice, the action confirmation, the warning and the source line.

Options:
1. Keep the list as built. The list shows the state of a message and where to find it; the classification with its notice and its phrases is on the message page. UI-AI-01 is read as applying to the area that presents the AI content.
2. Add the AI notice to the list as custom UI (the notice is one of the custom parts rule 1 allows), for example a message strip above the table "Topic and responsibility are created with AI", built as a custom section of the list report.
3. Leave Topic and Responsible out of the list and show them only on the message page. This changes S11 (scope and F1).

Recommendation: 2, if a list may carry a notice at table level; otherwise 1. Option 2 costs one fragment and keeps F1 as written.

Blocked until the answer: nothing; the review of `mailbox-list` lists V11 as open.

## Q-009

Context: DEF-009. Sending and routing must open the action confirmation (D-058, UI-CNV-03 to UI-CNV-05), so they cannot be plain annotated actions of SAP Fiori elements. Three placements were reviewed and answered "no": custom footer actions next to annotated ones, custom footer actions alone (transparent, link-like), buttons inside the custom sections (as now, commit ee7dbba and later).

Options:
1. Keep the buttons inside the sections, as now: "Approve and Send" under the text it sends, "Route" in the note beside the proposal. This is the pattern of the readiness view (D-049, "Next Step" section, accepted in S8). The reviewer reads it as a web form.
2. Custom footer actions for both, with "Edit Draft" and "Switch Language" in the header (round 2). The actions look like links and none is emphasized; the place is the standard one.
3. Make "Approve and Send" and "Route" annotated actions that open the action confirmation from a controller extension of the object page, if SAP Fiori elements allows overriding the press of an annotated action. That needs a lookup with the Fiori MCP server and a decision, because it touches D-058.

Recommendation: 1 for the demo, as it follows an accepted pattern and puts each action beside what it acts on; 3 for later, once it can be verified.

Blocked until the answer: nothing; the actions work (F3, F6, F9).

Answer of 5 December 2026 (project owner, in chat): option 1. "Approve and Send" stays under the draft and "Route" beside the routing proposal, inside the sections. DEF-009 is deferred.


Answer of 5 December 2026 (project owner, with the approval of the plan of S12; entered by Claude Code): option 2. The message list carries the AI notice for topic and responsibility as custom UI above the table.

## Q-010

Context: DEF-011. Q-008 was answered with option 2, a message strip above the message list. It is built with `setCustomMessage`, the only public way to put a message on a list report of SAP Fiori elements. The strip shows the information icon and a close button; both are fixed in SAPUI5 1.136. The reviewer answers V11 with "no": an AI notice carries the AI icon and cannot be closed.

Options:
1. Keep the strip as built. The text names the AI content; the icon and the close button are SAP standard for this strip. DEF-011 deferred.
2. Change the strip after SAP Fiori elements has created it (set its icon and hide the close button from the controller extension). Works, but it changes a control that SAP Fiori elements owns, through no public API, and may break with an update.
3. Option 1 of Q-008: no notice in the list; the classification with its AI notice and its phrases stays on the message page.

Recommendation: 1 for the demo. Option 2 only with a deviation, as it relies on the inner structure of SAP Fiori elements.

Blocked until the answer: nothing; the demo runs. V11 of `mailbox-list` stays "no".

Answer of 10 December 2026 (project owner, in the working session): option 1. The strip stays as built; DEF-011 is deferred.

## Q-011

Context: DEF-012. The UI check passed seven captures over three runs that show the page still loading. A pass of `npm run verify:ui` therefore does not prove that every screen was seen with its data; only a look at all screenshots does. The check is in `tools/ws-ui-lint/prototype/`, which Claude Code may not change.

Options:
1. The project owner extends the check: wait until SAP Fiori elements has no busy state and no placeholders before the screenshot, and report an error for a screenshot with loading placeholders. This makes the gate prove what it claims.
2. Keep the check as it is; every handover includes a look at all screenshots for loading placeholders (by the ui-reviewer or Claude Code), stated in the handover report.
3. Run the UI check only on a computer with enough free memory, where loading is fast; no change to the check. It does not remove the cause.

Recommendation: 1, with 2 until it is in place.

Blocked until the answer: nothing; all 78 screenshots on the branch show their data.

Answer of 10 December 2026 (project owner, in the working session): option 1. The project owner extends the UI check in `tools/ws-ui-lint/prototype/` (protected): wait until SAP Fiori elements has finished loading, and report an error for a screenshot with loading placeholders. Until the change is in place, option 2 applies: every handover includes a look at all screenshots. DEF-012 stays open until the extended check is in place.

## Q-012

Context: the project owner asked for real model answers through a mock SAP Business AI API that forwards to the OpenAI API, with the key in an env file. That conflicts with CLAUDE.md rule 4, brief section 7, and the rule that no application code is written without a slice. The proposal is in `docs/control/proposals/AI-MOCK-API.md`; `.env.example` is prepared.

Options:
1. Approve DEV-001 and D-065; the owner records the change of the brief (section 7) and saves the draft of section 7 of the proposal as `docs/slices/S13.md`; then `/slice-start S13`. Places A1 to A4.
2. As option 1, but only the mailbox (A1 and A2) in S13; the explanation and the justification follow later.
3. Keep the prototype without model calls.

Recommendation: 1. The four places produce text that a person reviews before anything happens; `prepared` mode keeps the demo and every gate working without the internet.

Blocked until the answer: all code of the proposal.

Answer of 10 December 2026 (project owner, in the working session): option 1. DEV-001 and D-065 approved. Before code: the owner records the change of brief section 7 and saves `docs/slices/S13.md` (both protected), then starts S13.

## Q-013

Context: DEF-013. On the agent's note of M4 and M7, the only AI notice stands at the top of the note; the model-written summary and its field "Summary Written By" stand about 400 px lower. Three attempts did not solve it (DEF-013); the project rule stops further attempts without an answer.

Options:
1. A second AI notice directly above "Summary Written By", included with an ID prefix (`<core:Fragment id="summaryAi" fragmentName="ws.reuse.fragments.AINotice" …/>`), so that its inner ID does not clash with the notice at the top. Same pattern as the other three places; one line of XML.
2. Accept the layout: the notice at the top of the note covers the whole note, as since S11; "Summary Written By" says which text the model may have written. DEF-013 deferred.
3. Move the summary and its source into a section of their own with its own AI notice. Changes the structure of the message page (S11).

Recommendation: 1. It is the pattern of the other three places, and the cause of the failure of attempt 3 is known and avoided by the ID prefix.

Blocked until the answer: `status.mjs ready S13` (DEF-013 is an open defect of S13).

Answer of 10 December 2026 (project owner, in the working session): option 1, the AI notice directly above "Summary Written By", included with an ID prefix. Entered by Claude Code on the owner's instruction.

## Q-014

Context: the owner asked for an AI workspace where users chat with the AI about the app data and instruct an agent. The project rules and the brief exclude an assistant pane and chat (version 3 retired the assistant); the solution architecture plans the "one assistant" as a later component whose host is the customer's open point O8. Proposal: `docs/control/proposals/AI-WORKSPACE.md`.

Options:
1. Approve DEV-002 and D-067; the owner changes the brief and saves the drafts of sections 6 and 7 of the proposal as `docs/slices/S14.md` and later `S15.md`. S14 (questions) first, S15 (agent) after S14 is accepted.
2. Only S14: questions, read-only. The agent waits for the customer's answer to O8 and to the principle that people stay accountable.
3. Do not build it in the prototype; put O8 ("one place for questions") to the customer at the next demo first.

Recommendation: 1, with S15 only after S14 has been shown to the customer. The read-only part shows the planned later component with little risk; the agent is the part most likely to meet the customer's "the control must sit in the transaction".

Blocked until the answer: all code of the proposal.

Answer of 10 December 2026 (project owner, in the working session): option 1. DEV-002 and D-067 approved. S14 first; S15 after S14 has been accepted and shown to the customer. Before code: the owner changes the brief and saves `docs/slices/S14.md` and the S14 entry of `status.json` (protected).

## Q-015

Context: the owner is developing a Copilot Studio agent outside this repository that is to connect through an MCP server to the same service as the SAP Fiori apps, with SAP S/4HANA integrated behind it. The solution architecture plans this as the "MCP adapter" (figure 1, sections 10.4 and 10.6): the adapter calls the core service through the gateway and never a back end; SAP S/4HANA is reached outbound from the core service. The SAP Fiori apps call the core service over OData, not MCP; what they share with the agent is the core service. The prototype has no MCP feature today; the SAP MCP servers of `.mcp.json` are development tools. Proposal: `docs/control/proposals/MCP-ADAPTER.md`.

Points to decide:
1. Scope.
   a. Build S16 as in the proposal: `/mcp` (streamable HTTP) in the CAP server with the four read tools of S14 and the three prepare tools of S15; confirmation stays in SAP Fiori; SAP S/4HANA stays simulated behind the core service.
   b. Read tools only; the prepare tools follow once the place of confirmation has been shown to the customer.
   c. Do not build it; take O13 (integration pattern Copilot to SAP) and F13 (identity) to the customer first.
2. Reachability from Copilot Studio (cloud): a tunnel from the demo computer during the demo; a deployment to SAP BTP (its own slice); or no Copilot Studio in the prototype, proven with a local MCP client.
3. Place where a person confirms an action prepared through MCP: the panel "Prepared Actions" of "Ask about Procurement Data (simulated)"; a section in "My Open Items"; or the existing place of each action.
4. Library: the MCP TypeScript SDK, pinned (new runtime dependency, D-070), or a hand-written JSON-RPC handler on `express`.
5. Prompt injection: the adapter cannot see the user's own words (S15-05 relies on them). Accept the per-call limit of five actions plus confirmation by a person, or require Copilot Studio to pass the user's instruction to the adapter.

Recommendation: 1a, 2 tunnel for the demo (the BTP deployment as a later slice if the customer wants it), 3 the panel "Prepared Actions" (it exists and already shows the action confirmation for prepared actions), 4 the SDK, 5 per-call limit plus confirmation. This shows the box "MCP adapter" of the architecture working against the real rule code without breaking "rules decide, people stay accountable" or "systems of record stay untouched". Point 2 tunnel needs DEV-003 (an inbound endpoint reachable from another host).

Blocked until the answer: all code of the proposal; DEV-003 and D-070 are written after the answer.

Answer of 27 December 2026 (project owner, in the working session): the recommended option on all five points: 1a, S16 as in the proposal; 2 a tunnel from the demo computer for the demo; 3 the panel "Prepared Actions" of "Ask about Procurement Data (simulated)"; 4 the MCP TypeScript SDK, pinned; 5 the per-call limit of five actions plus confirmation by a person. DEV-003 and D-070 approved with this answer. Before code: the owner changes the brief and saves `docs/slices/S16.md` and the S16 entry of `status.json` (protected). Entered by Claude Code on the owner's instruction.

## Q-016

Context: DEF-015. The ui-reviewer answered V4 "no" on assistant-agent-channel (tablet) and assistant-agent-channel-de (desktop, tablet): a grey strip of 12 px to the right of the white page header. The other two points of round 1 are fixed: the empty state no longer shows under the panel (V10), and the focus ring on the shell title is gone after a click into the page (V10), as on the S14 and S15 screens. The cause of the strip is known (the DynamicPage keeps a scrollbar offset of 12 px computed at first rendering; the headless browser has no scrollbar width); three attempts with steps of the screen did not change it, and the project rule stops further attempts without an answer.

Options:
1. Change the app so that the panel is not part of the first rendering: load the actions prepared through MCP after the page has rendered, for example on the event `afterRendering` of the view or with a short delay, so that the DynamicPage computes the offset again as on the S14 screens. Small change in `Main.controller.js`; it fixes the cause in the app, not in the check.
2. Accept it as a layout of SAPUI5 in the headless check: in a desktop browser with classic scrollbars the 12 px are taken by the scrollbar. Record DEF-015 as deferred, the reviewer's V4 as answered with this reason in the handover.
3. Check in a real browser first (the owner, or Claude Code with the owner's Chrome) and decide between 1 and 2 by what a person sees.

Recommendation: 3, then 1 if the strip shows in a real browser, else 2. Option 1 without option 3 could change a correct layout to fix a screenshot.

Blocked until the answer: the second round of the visual review, the handover report, the commit and `status.mjs ready S16`.

Answer of 27 December 2026 (project owner, in the working session): the recommendation: option 3, a check in a real browser first; then option 1 if the strip shows there, else option 2. Entered by Claude Code on the owner's instruction.

## Q-017

Context: after S16 the owner asked whether more tools should be added to the MCP adapter. S16-01 allows exactly seven tools, so any new tool needs a new slice. The ID Q-016 is taken on the S16 branch (DEF-015), which is not merged yet; this question uses Q-017 so that the two do not clash. Proposal: `docs/control/proposals/MCP-READ-TOOLS.md`.

Points to decide:
1. Scope.
   a. The five read tools of the proposal: `preparedActions`, `getRecord`, `requisitionCheck`, `ruleOpenItems`, `whoAmI`. No new prepare tool.
   b. Only `preparedActions` and `requisitionCheck`, the two that matter most for the demo.
   c. As a, plus the prepare tools `withdrawRequest` and `answerQuestion`, each with its own confirmation in the panel "Prepared Actions from the Agent Channel".
2. What `ruleOpenItems` returns.
   a. The open items of `RuleService.OpenItems`, as the app "Open Items" shows them to the same user, plus the rule proposals that wait for the tab owner of the key.
   b. Only the rule proposals that wait for the tab owner of the key.
3. What `preparedActions` lists.
   a. Only the actions prepared through MCP (`agentActions()` of S16), the same list as the panel "Prepared Actions from the Agent Channel".
   b. Also the actions prepared in the app "Ask about Procurement Data (simulated)" itself. That needs a new read operation.

Recommendation: 1a, 2a, 3a. Every tool then calls an operation or entity that exists and that the same user can already read in SAP Fiori. No new confirmation UI, no change of the data model and no new dependency are needed. `checkWithoutSupplier` is left out because every call stores a lookup scope.

Answer of 28 December 2026 (project owner, in the working session) on point 1: "go with your picks", given to the list of five read tools without new prepare tools, which is 1a. Entered by Claude Code.

Answer of 28 December 2026 (project owner, in the working session) on points 2 and 3: "go with your picks", which is 2a and 3a. Status set to answered. D-073 records the five tools. Entered by Claude Code on the owner's instruction.

Blocked until the answer (now answered): the tool descriptions of `ruleOpenItems` and `preparedActions` in the draft of S17. Still open, with the owner: the change of the brief, `docs/slices/S17.md` and the S17 entry of `status.json`; all code of S17. S17 cannot start before S16 is accepted and merged.

## Q-018

Context: on 28 December 2026 the owner listed six MCP tools for the Copilot Studio agent and asked whether they can be shown with the current services and demo data. Claude Code checked them against the code and against the seed data (in memory, not on the running app). The tools of S16 and S17 are named in camelCase; S17 (five more read tools, D-073) is ready for review and not yet merged.

| Proposed tool | Kind | What exists | What is missing | Demo data |
|---|---|---|---|---|
| `get_supplier_readiness` | read | `supplierReadiness` (S14, S16): status per product group and the requirements not covered | The counts per product group ("3 of 5 covered") | Nordwind Metall GmbH (100482), on-site installation services: Gap, 5 requirements apply, 2 not covered (HSE and OT questionnaires); steel components: Ready |
| `get_requirement_trace` | read | Partly in `supplierReadiness`: tab and row of the rule and the function | A tool that returns requirement, rule row, rule version, function and the representative of the function in the approver directory | Nordwind, HSE questionnaire: HSE tab row 214, rule version 2026-12 (active), function HSE, representative Katrin Vogel; OT questionnaire: OT tab row 57, function OT, Jonas Weber |
| `list_suppliers_with_gap` | read | `findGaps` (S14, S16), filters product group, operating company, country | nothing | As in the suggested question GAPS of S14 |
| `get_my_exception_requests` | read | Partly in `openItems`: only the requests that still wait | A tool that lists all requests of the user of the key with their state | Anna: 5 requests (3 Exception confirmed, 1 Requested, 1 Due for review); Ben: 4 (1 confirmed, 1 rejected, 2 requested) |
| `prepare_exception_request` | prepare | `requestException` (S15, S16): stores a preparation, requests nothing | The ID of the preparation in the result, as the "draft id" | Any supplier with a requirement not covered, for example Salzach Anlagentechnik GmbH, HSE questionnaire |
| `submit_exception_request` | write | The service operation `confirmAction(action, justification)`; only the person who prepared the action may confirm it | An MCP tool that calls it. Out of scope of S16 and S17; against the answer to Q-015 (point 3) and D-070 (confirmation in SAP Fiori) | as above |

Points to decide:
1. The read tools and the draft ID.
   a. Slice S18: the counts in `supplierReadiness`, two new read tools (requirement trace, my exception requests) and the ID of the preparation in the result of `requestException`. Each reads through the existing services as the user of the key, as in S16 and S17.
   b. None of it; the agent works with the twelve tools of S17.
2. Names.
   a. Keep the names of S16 and S17 (camelCase); the new tools get names in the same style. Copilot Studio chooses tools by their descriptions, not by their names.
   b. Rename all tools to the style of the owner's list (`get_supplier_readiness`, …). Changes the names of S16 and S17, their tests and the runbook.
   c. Offer both names. Not recommended: the agent would see two tools for the same thing.
3. `submit_exception_request`: confirming through MCP after the buyer confirms in a card in Copilot.
   a. Not built. A person confirms in SAP Fiori, in the panel "Prepared Actions from the Agent Channel", as decided in Q-015 and D-070. The agent's answer links there.
   b. Built in a slice of its own, after a deviation: the tool accepts only a preparation that the user of the same key made through MCP and that still waits; it requests the exception through `confirmAction` as that user; the result says what was requested; the panel in SAP Fiori stays. Risk: the adapter cannot see whether the buyer pressed the button in the card. It sees only that the agent called the tool with the buyer's key. "A person confirms" then rests on the agent and on a confirmation that Copilot Studio asks for before the tool runs; whether and how Copilot Studio enforces that is not verified.
   c. As b, in S18 together with point 1.

Recommendation: 1a, 2a, 3a. Point 1 adds what the agent needs to answer the owner's questions without changing a principle: the data is all stored, and the tools only read or prepare. Point 3 changes who can see that a person confirmed: in SAP Fiori the service knows the person pressed Confirm; through MCP it would only know the agent called. If the customer wants the confirmation in the card, 3b in a slice of its own makes that a recorded decision with its own tests, and the confirmation in SAP Fiori remains as the fallback.

Blocked until the answer: a proposal and a draft of `docs/slices/S18.md` (protected; saved by the owner). S18 cannot start before S17 is accepted and merged.

Answer of 28 December 2026 (project owner, in the working session): "go with your picks", which is 1a, 2a and 3a. Status set to answered. D-074 records the tools of S18; the proposal is `docs/control/proposals/MCP-S18-TOOLS.md`. Entered by Claude Code on the owner's instruction.
