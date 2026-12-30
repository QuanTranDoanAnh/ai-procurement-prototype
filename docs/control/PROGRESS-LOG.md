# Progress log

Claude Code adds one entry per working session and slice, newest at the bottom. The stop hook asks for an entry on any day on which application code changed. An entry lets the next session continue without the conversation history.

Entry format:

```
## YYYY-MM-DD <slice> <short title>

Done:
- ...

In progress:
- ...

Next:
- ...

Gates: verify <pass | fail: which step>, verify:ui <pass | fail | not run>
Open: <IDs of defects and questions raised in this session, or none>
```

Entries start below this line.


## 2026-11-29 S0 Walking skeleton: plan approved, build started

Done:
- Slice S0 started on branch `feature/20261129_01_s0-walking-skeleton`.
- Plan approved by the project owner, with the notes on ReadinessResults (left to S1), the empty S2 entities and the S0-06 test scope.
- Q-002 answered by the owner: SAPUI5 served locally through `cds-plugin-ui5`; proposed as D-012 (replaces D-003).

In progress:
- CAP project, WP1 entities and seed data, app `app/orders`, launchpad sandbox, seed test.

Next:
- Gates, UI check of `orders-list`, handover.

Gates: verify not run, verify:ui not run
Open: Q-001, Q-002 (status set by the owner), D-012 proposed

## 2026-11-30 S0 Walking skeleton: build done except one open question

Done:
- CAP 10.2.2 project: shared and WP1 entities (`db/schema.cds`), service `ReadinessService` with draft-enabled purchase orders, mock users anna, jonas, miriam (unknown users refused).
- Seed data: 14 suppliers, 8 product groups, 7 functions, 12 requirements, rule version 7 with 33 rules, 26 orders, 9 exception requests, history; dates relative to service start (D-013).
- App `app/orders` generated with the SAP Fiori MCP server (list report and object page, flexible column layout, targets `PurchaseOrderList` and `PurchaseOrderPage`), i18n English and German.
- SAPUI5 1.136.24 served locally by cds-plugin-ui5 0.17.5 (D-012; 1.136.25 does not exist as a full distribution). Launchpad sandbox `app/launchpad.html` with the tile "Purchase Orders (simulated)" (D-015).
- `npm test`: 24 tests pass (S0-02, S0-03, S0-06).
- `npm run ui:check -- --screen orders-list`: 0 errors, 8 console warnings from SAP Fiori elements and the shell, desktop and tablet. Screenshots looked at: list with 26 orders inside the shell; German home page; order page in the second column.

In progress:
- Nothing; waiting for the answer to Q-003.

Next:
- After Q-003: `npm run verify` green, commit, `/slice-verify`, `/slice-handover`.

Gates: verify fail (eslint: RequirementResultPage, Q-003); guardrails, stylelint, ui5lint, tests pass. verify:ui not run as a whole; ui:check for orders-list passes
Open: Q-001, Q-002 (status by the owner), Q-003, D-012 proposed, DEF-001

## 2026-11-30 S0 Walking skeleton: Q-003 answered, verify passes

Done:
- Q-003 answered with option 1: `RequirementResultPage` removed from `ws-ui.config.json`; the project owner set `ws.orders` to 2 routing targets until S1 (`fromSlice` in `guardrails.json`). `flexibleColumnLayout` stays `true`, because the S0 app already uses the flexible column layout.
- `npm run verify` passes all five gates.

In progress:
- Nothing committed yet. The project owner commits the version 2 specification files first; then Claude Code commits the S0 files.

Next:
- Commit `S0: …`, then `/slice-verify` (with `npm run verify:ui`), then `/slice-handover`.

Gates: verify pass, verify:ui not run
Open: DEF-001, Q-003 (status for the owner to set)

## 2026-11-30 S0 Walking skeleton: verified and handed over

Done:
- `/slice-verify`: all eight acceptance criteria met. S0-01 checked on a clean checkout; `npm ci` failed first because the `orders` workspace was missing in `package-lock.json`, fixed.
- Visual review round 1: needs changes. Fixed: user in the shell bar (D-020), sort by order date, column widths of Supplier and Order Date. Not changed: focus frame on the shell title (standard shell behaviour). Round 2: passes on desktop and tablet; V7 (status column) is S1 scope.
- Handover report `docs/control/handovers/S0.md`.

In progress:
- Nothing.

Next:
- Review of S0 by the project owner. Owner items: statuses of Q-001, Q-002, Q-003, D-012, D-003; confirm D-014.

Gates: verify pass, verify:ui pass
Open: DEF-001, Q-001, Q-002, Q-003 (answered; statuses for the owner)

## 2026-11-30 S1 Purchase order with qualification readiness: plan approved, build started

Done:
- Slice S1 started on branch `feature/20261130_01_s1-purchase-order-readiness`.
- Plan approved with the defaults: "Open in SAP Ariba (simulated)" as an action, first item's product group for the list column, product group without rules as in the architecture ("Complete" with a note), warning above the content and on save, history written on save.
- Instructions of the S0 review: DEF-001 spike first (at most three attempts, timings before and after, no CDN); purchase orders cannot be created or deleted (A13 is done by editing and discarding the draft); D-014 confirmed.
- DEF-001 set back to `open`.

In progress:
- DEF-001 spike.

Next:
- Readiness check and tests, service, annotations, warning, flexible column layout, screens.

Gates: verify not run, verify:ui not run
Open: DEF-001

## 2026-11-30 S1 Purchase order with qualification readiness: built, before verification

Done:
- DEF-001 fixed (D-021, approved): first load 3.0 s / 93 requests instead of 32.7 s / 1,815; `verify:ui` 25 s instead of 72 s for one screen.
- Readiness check `srv/readiness/check.js` with 25 tests; stored results and summary (D-022); recalculation in the draft, save with warning and history, create and delete refused (D-025); "Open in SAP Ariba (simulated)".
- Order app: list with the four filters and the readiness column; order page with warning strip (D-023), header, sections General Information, Items, Qualification Readiness, History; requirement detail in the third column (D-024). Texts in English and German.
- Screens `orders-list`, `orders-list-filtered`, `order-readiness`, `order-requirement`, `order-complete` registered; `npm run verify:ui` passes (0 errors).
- Three leftover server processes ended with the project owner's consent (PIDs 36340, 22652, 5032); they took port 4004 after file changes and caused PF-C09 and stale results. Stopping a background `npm start` leaves its server child running; it has to be ended as well before a new start.

In progress:
- Nothing.

Next:
- `/slice-verify`, then `/slice-handover`.

Gates: verify pass, verify:ui pass
Open: none new

## 2026-11-30 S1 Purchase order with qualification readiness: verified and handed over

Done:
- `/slice-verify`: S1-01 to S1-11 met (A13 and A16 checked with scripted browser runs, German checked).
- Visual review in three rounds; rounds 1 and 2 fixed (columns, header status, state with days, date filter, quantities, exception section, separate section screens). Remaining: DEF-002 / Q-004 (three-column layout), DEF-003 (standard rendering of SAP Fiori elements).
- Handover report `docs/control/handovers/S1.md`.

In progress:
- Nothing.

Next:
- Review of S1 by the project owner; answer to Q-004.

Gates: verify pass, verify:ui pass
Open: DEF-002, DEF-003, Q-004

## 2026-11-30 S1 Purchase order with qualification readiness: Q-004 answered, final review

Done:
- Q-004 answered by the project owner (option 2): `ThreeColumnsMidExpanded`; "Open in SAP Ariba (simulated)" as an inline action in the detail form; Requirement and Result with high importance in the readiness table.
- Visual review round 4: 4 of 7 screens pass; the rest (narrow columns) recorded under DEF-002. DEF-003 rejected by the owner; its narrow-column items moved to DEF-002.
- Handover report updated.

In progress:
- Nothing.

Next:
- The project owner defers DEF-002; then `node scripts/status.mjs ready S1`.

Gates: verify pass, verify:ui pass
Open: DEF-002 (to be deferred by the owner)

## 2026-12-01 S2 Assistant and exception request: plan approved, D-006 spike started

Done:
- Slice S2 started on branch `feature/20261201_01_s2-assistant-exception-request`.
- Plan approved, including: AI notice on prepared texts only (explanation, justification); plain summaries, refusals and request status carry the source "Determined by rule" and no AI notice; row text "Exception requested" with the time; the pane also usable in edit mode; DEF-002 considered in the spike.

In progress:
- Spike for D-006 (pane beside the object page; place of shared custom UI).

Next:
- D-006 recorded as `proposed`; stop for the project owner's decision.

Gates: verify not run, verify:ui not run
Open: none new

## 2026-12-01 S2 Assistant and exception request: D-006 spike done, waiting for decision

Done:
- Spike for D-006: shell pane (left only, right container private), object page side content (per subsection), rebuilt custom page (not built) and a custom page in the end column of the flexible column layout (built and measured: 24 % of the width on desktop, 32 % on tablet, prompt input visible, collapse back to two columns).
- D-006 recorded as `proposed`: pane as custom page in the end column; shared UI as a library of fragments `app/reuse` (library build not verified yet). Spike code committed on the slice branch.

In progress:
- Nothing; waiting for the project owner's decision on D-006.

Next:
- After approval: library build check, then the service (`ask`, `confirmAction`, `cancelAction`, prepared texts) and the pane.

Gates: verify pass, verify:ui not run
Open: D-006 (proposed)

## 2026-12-01 S2 Assistant and exception request: service built; a commit before a passing verify

Done:
- D-006 approved by the project owner; D-026 (two fields) approved and recorded.
- Library `ws.reuse` in `app/reuse` builds and is served by `srv/ui5-serving.js` (1.6 s without theme tasks).
- Service: `ask`, `confirmAction`, `cancelAction`; prepared texts in English and German; exception channel simulated in `srv/sim/`; row text "Exception requested" with the time; save warning with open gaps, pending requests and rejected exceptions. 16 tests in `test/assistant.test.js`.
- Process slip: commit `45b4564` was made although `npm run verify` failed (one test assertion with a lost escape, and `rootView.async` back in the manifest). Both fixed in the next commit, made after `npm run verify` passed. The command that committed did not stop on the failed verify; commits are now made only on its exit code.

In progress:
- The assistant pane (D-006) with the shared fragments.

Next:
- Pane, cards, action confirmation, screens `order-assistant` and `order-action-confirmation`.

Gates: verify pass, verify:ui not run
Open: none new

## 2026-12-01 S2 Assistant and exception request: verified and handed over

Done:
- Assistant pane (D-006) with the shared library `ws.reuse`: insight, alert, result cards, AI notice, action confirmation; quick prompts; working state; conversation stored per order and user.
- A5 to A8 work in browser runs and service tests; role Purchaser enforced for requests and for changing orders.
- `/slice-verify`: S2-01 to S2-11 met. Visual review in three rounds; remaining findings stated in the handover; DEF-004 (Type and Function hidden) opened for the project owner.
- Handover report `docs/control/handovers/S2.md`.

In progress:
- Nothing.

Next:
- Decision of the project owner on DEF-004; then `node scripts/status.mjs ready S2`.

Gates: verify pass, verify:ui pass
Open: DEF-004

## 2026-12-01 S2 Assistant and exception request: DEF-004 attempt, deferred

Done:
- DEF-004, option (c) of the project owner: column order Requirement, State, Result, Exception, Function, Type. With Function high, Exception moved under the row at half width; Function went back to medium (fallback), order kept. Visual review of the two screens: Type hidden everywhere without "Show Details"; at half width and on tablet Exception under the row, Function and Type hidden. Result written into DEF-004; deferred by the project owner to S5 with DEF-002.

In progress:
- Nothing.

Next:
- `npm run verify:ui` on a fresh start, then `node scripts/status.mjs ready S2`.

Gates: verify pass, verify:ui pass
Open: none

## 2026-12-02 S6 Re-baseline: data model, readiness check, supplier list

Done:
- Branch `feature/20261202_02_s6-rebaseline-readiness-supplier-list`, slice started.
- Plan with the inventory of S0 to S2 presented; approved by the project owner with the proposed choices (coverage state, `EXC-1010` seeded as due for review, `ws.rules`/`ws.mailbox` config left to S10/S11, requisition page without flexible column layout, save warning kept until S9, look-up without status).

- Service: schema of architecture 2.1 to 2.4, check of section 3 as a pure function, store recomputed before each read (D-034), seed data of DATA-SPEC 2 to 4 and 6, requisition service with warning and save warning (D-041).
- Apps: `app/readiness` (SupplierList, SupplierReadiness with default content), `app/requisitions` converted from `app/orders`; launchpad with two tiles; assistant pane, scripted assistant, order screens and their tests retired.
- Requisition page without flexible column layout requested `sap/cards/ap` (404); kept the flexible column layout with the page in full screen (D-036).
- 132 tests; `npm ci` + `npm start` checked; `/slice-verify`: S6-01 to S6-14 met.

In progress:
- Nothing.

Next:
- `/slice-handover`.

Gates: verify pass, verify:ui pass
Open: none

## 2026-12-02 S6 Visual review and handover

Done:
- Visual review in five rounds (`ui-reviewer`). Fixed: existing status label with origin; column "Status per Product Group"; requisition list sorted by number; subsection "Determined by Rule" with rule version, data time and functions covered; warning reworded; "(simulated)" in the object type; DraftMessages console error (`cds.fiori.draft_messages: false`); column importance and widths for tablet and desktop. Screen `requisition-qualification` registered.
- Round 2 saw stale screenshots: a server left from an earlier start held port 4004. Stopped; every later run on a fresh server.
- Q-005 (status words of the supplier list without semantic state) and DEF-005 (FUTURE FATAL console messages) recorded.
- Handover report `docs/control/handovers/S6.md`. Test count is 129 (the entry above says 132; 129 is correct).

In progress:
- Nothing.

Next:
- Review of S6 by the project owner; decisions on Q-005, N1 (data time, handover section 6), and the proposals for DEF-002 and DEF-004 (carry over to S7).

Gates: verify pass, verify:ui pass
Open: Q-005 (DEF-005 rejected: message of SAPUI5 1.136 for every SAP Fiori elements app)

## 2026-12-02 S7 Readiness view: plan approved, build started

Done:
- Branch `feature/20261202_03_s7-readiness-view`, slice started.
- Plan approved by the project owner, with the data model change (`ScopeRequirements`, `hasGroupNotCovered`, `isLookup`) and a separate `SlpService` for the simulated SAP Ariba SLP (S7-09).

- Service: `ScopeRequirements` written by the store from the check (D-043); texts of source, state in SAP Ariba SLP, rule, condition, next step; explanation only for the state it was written for; actions `addProductGroup` and `checkWithoutSupplier`; look-ups left out of the list (D-044); history "check run" on a changed status and "product group added".
- `SlpService` with `srv/sim/slp.js` and app `app/slp` with tile (D-045). Prepared explanations of DATA-SPEC 3.4, plus In progress for Nordwind HSE and Missing for Alpenblick Logistics (D-046 for the seed test).
- Readiness page, requirement detail in the third column with the explanation section and the AI notice of `ws.reuse`; link to SAP Ariba SLP in the section "Next Step".
- Grouped requirement rows tried three times without effect in SAP Fiori elements 1.136; product group column instead (recorded in D-043). Header action to SAP Ariba SLP moved to the overflow in the third column; replaced by a link in the form.
- Amounts in words as "EUR 50,000" (demo script); this also changes the requisition warning of S6.
- 155 tests. Demo steps A3 to A5, A7 and A8 run in a browser (Playwright); A6, A9, A10 checked on screen; German checked on the requirement page.

In progress:
- Nothing.

Next:
- `/slice-handover`.

Gates: verify pass, verify:ui pass
Open: none (DEF-002 and DEF-004 to be updated at handover)

## 2026-12-03 S7 Visual review and handover

Done:
- Visual review in three rounds (`ui-reviewer`). Fixed:
  - existing IT status removed from the readiness view (S7.md, Notes);
  - one section per table on the readiness page;
  - look-up product groups without a Status column;
  - "In SAP Ariba SLP (simulated)" as column and section title;
  - SAP Ariba SLP page: country by name, column widths;
  - padding of the explanation.
- Four screens added: `readiness-source`, `readiness-explanation`, `readiness-expired`, `readiness-not-checked`.
- The result of S7 is added to DEF-002 and DEF-004; their status is left to the project owner.
- Handover report `docs/control/handovers/S7.md`.

In progress:
- Nothing.

Next:
- Review of S7 by the project owner: DEF-002 and DEF-004, the open review points of handover section 6.

Gates: verify pass, verify:ui pass
Open: DEF-002, DEF-004 (status for the project owner)

## 2026-12-03 S8 Exception request and decision: plan approved, build started

Done:
- Slice S8 started on branch `feature/20261203_01_s8-exception-request-decision`.
- Plan approved by the project owner, with the data model additions (`PreparedActions`, `ExceptionRequests.requestedByUser`, the request associations of `ScopeRequirements`) and the three choices of plan section 7 (D-047 to D-049).

In progress:
- Service rules of the exception register, decision service, apps.

Next:
- Build, tests, screens, `/slice-verify`.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-03 S8 Exception request and decision: verified and handed over

Done:
- Exception register in the service (architecture 4.2): prepare, `confirmAction` and `cancelAction`, answer and withdraw, due for review, closing when a questionnaire becomes complete; decision service with confirm, reject, return (D-047 to D-049).
- Requirement detail: section "Next Step" with two buttons, the action confirmation dialog, section "Exception Requests" with the latest request and all requests.
- App `app/decisions` ("Notifications (simulated)"): card list and decision screen.
- 32 tests in `test/exceptions.test.js`; five screens added to the UI check.
- Visual review in three rounds; open points in handover section 6. DEF-002 got the result of S8.
- With the owner's consent, removed the line `"async": true` that had appeared in `app/readiness/webapp/manifest.json` outside this session.
- Handover report `docs/control/handovers/S8.md`.

In progress:
- Nothing.

Next:
- Review of S8 by the project owner: handover section 6 (open review points) and section 10.

Gates: verify pass, verify:ui pass
Open: DEF-002 (status for the project owner)

## 2026-12-03 S9 Purchase requisition: second control: plan approved, build started

Done:
- Slice S9 started on branch `feature/20261203_02_s9-requisition-second-control`.
- Plan approved by the project owner with changes: open the scope page (no custom startup parameter); "Request Exception" opens the first requirement without an open request; for a gap without justification, test first a refusal of warning severity at the field Justification (D-050), 412 only as a fallback, no save that skips the activation; 412 for a pending exception (D-051). Additional conditions: "Open Readiness View" creates the scope or adds the product group where needed (D-052); a check that throws shows "Not checked" in the readiness view; tests for the time limit; `readinessScope` and `exceptionTarget` recalculated with every check; the justification of a saved item cleared when it no longer applies (D-053).
- The line `"async": true` in the readiness manifest recorded as DEF-006; cause not verified. `npm run mcp:check`: all three MCP servers answer (in this session the CAP and SAP Fiori servers had lost their connection).

In progress:
- Spike for D-050.

Next:
- Build, tests, screens, `/slice-verify`.

Gates: verify not run, verify:ui not run
Open: DEF-006

## 2026-12-03 S9 Purchase requisition: build, blocked on one UI check screen

Done:
- D-050: the first save of a gap without justification is refused with warning severity at the field Justification; SAP Fiori elements shows a message box "Warning" and keeps the draft (spike, browser).
- D-051: the strict save of an item whose only gaps are pending answers 412 with `Preference-Applied`; SAP Fiori elements shows Save and Cancel; Save records the reference. First attempt set the header on the `$batch` envelope and failed; fixed with the change set's own response.
- D-052: "Open Readiness View" and "Request Exception" on the item page; the service creates the scope or adds the product group where needed. Tested; B4 checked in the browser.
- D-053: a rule the check cannot evaluate makes its product group "Not checked" with the reason (readiness view and item); the time limit of the item check is a setting (`readinessCheck.timeLimitMs`); justification cleared and marked as no longer applying when supplier or material group changes.
- Warning text completed (what is needed to continue, the existing status); labels of the existing status display; justification with its note.
- 25 tests in `test/requisition-control.test.js`; S6 and S7 tests updated where S9 changes the behaviour.
- Screens `requisition-justification`, `requisition-ready`, `requisition-not-checked` registered.
- DEF-006: the `async` line appeared in the requisitions manifest too; observation recorded.

In progress:
- `requisition-justification` fails on the tablet viewport after three attempts: DEF-007, question Q-006.

Next:
- Answer to Q-006; then browser run of B5 to B8, B10 and D6, `/slice-verify`.

Gates: verify pass, verify:ui fail (requisition-justification, tablet)
Open: DEF-006, DEF-007, Q-006

## 2026-12-04 S9 Purchase requisition: verified and handed over

Done:
- Q-006 answered by the project owner (ws-ui-lint 1.4.1, `discardDrafts`); `requisition-justification` names the draft it leaves open; two `ui:check` runs in a row on the same service pass; DEF-007 fixed.
- B1 to B10 and D6 run in the browser.
- Visual review in three rounds: the warning and the texts of the item kept in the draft (answers of Edit and `draftPrepare` filled), the refusal targeted at `in/justification` (field state, message indicator), list columns rebalanced; history tables sorted newest first.
- Handover report `docs/control/handovers/S9.md`.

In progress:
- Nothing.

Next:
- Review of S9 by the project owner: handover section 6 (list header "Purchase Req…", empty Detail of a seeded history entry) and section 10.

Gates: verify pass, verify:ui pass
Open: DEF-006

## 2026-12-03 S10 Rule review and open items: started, plan presented

Date in UTC as the stop hook counts it; local time was 4 December 2026, about 06:00.

Done:
- S9 accepted and merged by the project owner. Before the S10 branch was opened, two manifest changes on `main` (the `"async": true` line in the requisitions and decisions manifests, and a `controlConfiguration` entry `LineItem#History` in the decisions manifest) were discarded with the owner's consent and recorded in DEF-006.
- Branch `feature/20261204_01_s10-rule-review-open-items` opened; S10 started.
- Specification, Flow E, architecture 2.2, 4.2, 4.4 and 6, DATA-SPEC 2.2 to 2.4, journeys 9 and 14.1, UI standards 8 and 9.4, fidelity rules PF-08, PF-09, PF-12 and PF-24 read. Plan presented.

In progress:
- Waiting for the project owner to approve the plan (questions: OpenItems as a stored table, status column of the open items, open items app of its own, layout of the rule review, wording of row 302).

Next:
- After approval: rule service and actions, activation with superseding, apps `ws.rules` and `ws.openitems`, tests, UI check screens.

Gates: verify not run, verify:ui not run
Open: DEF-006

## 2026-12-04 S10 Rule review and open items: plan approved, build started

Done:
- Plan approved by the project owner with the recommendations of its section 5: OpenItems as a stored table rebuilt before each read (D-055), request state as the status column of the open items, open items as an app of its own (D-054), rule review layout (D-056), wording of row 302 as in E4.

In progress:
- Rule service, activation, apps `ws.rules` and `ws.openitems`, tests.

Next:
- `/slice-verify` when the acceptance criteria are met.

Gates: verify not run, verify:ui not run
Open: DEF-006

## 2026-12-04 S10 Rule review and open items: UI check errors fixed

Done:
- Rule service with Accept, Correct, Reject, Sign Off Tab and Activate; activation supersedes requests whose requirement the new version no longer demands and checks every scope and item again; open items rebuilt before each read (D-055). 35 new service tests (`test/rules.test.js`, `test/open-items.test.js`).
- Apps `ws.rules` (three columns) and `ws.openitems`, tiles "Qualification Rules" and "Open Items"; screens `rules-versions`, `rules-version`, `rules-proposal`, `open-items-list` registered.
- The project owner's `npm run verify:ui` (09:52) reported 4 errors PF-C06 (growing trigger) on `rules-version` and `rules-proposal`. Cause: table settings keyed by the `PresentationVariant` path are not applied; keyed by the `LineItem` path, the rules and the history of the version are grid tables. The same wrong key in `app/decisions` since S9 restored (DEF-008).
- "Who Decides" moved from the header of the proposal page to the section Decision; widths for the open item columns.

In progress:
- Browser run of E1 to E12: E1 to E3, E10 to E12 run; E4 to E9 not yet run in the browser (covered by service tests).

Next:
- Browser run of E4 to E9, then `/slice-handover` when the project owner asks for it.

Gates: verify pass, verify:ui pass (26 screens x 2 viewports, 0 errors)
Open: DEF-006

## 2026-12-04 S10 Rule review and open items: handed over

Done:
- Visual review in three rounds; fixed: one Sign Off Tab action for the selected tab, the proposed condition as a column with the AI notice, a Tab column, "In the Check" in the rules of the version, grid tables for rules and history (DEF-008), column widths, the comment section in the style of the page. Open points of round 3 in the handover, section 6.
- The proposal actions renamed to `acceptProposal`, `correctProposal`, `rejectProposal` (conflict of `reject` with the CAP service class). Q-007 asked (row navigation of the open items).
- Browser run of E1 to E12. Handover report `docs/control/handovers/S10.md`.

In progress:
- Nothing.

Next:
- Review of S10 by the project owner: handover sections 6 and 10, Q-007.

Gates: verify pass, verify:ui pass (26 screens x 2 viewports, 0 errors)
Open: DEF-006, Q-007

## 2026-12-04 S10 Rule review and open items: round 4 of the visual review

Done:
- At the project owner's request, the tablet points of round 3 worked on: status word and sign-off person and time in their own columns, short label "Note" for the activation note, the focus frame of `rules-proposal` removed, Request State and Operating Company always shown in the open items. Round 4: `rules-version` passes on desktop, `rules-proposal` on tablet. Open points in the handover, section 6.

In progress:
- Nothing.

Next:
- Review of S10 by the project owner: the header label on tablet (options in the handover), Q-007.

Gates: verify pass, verify:ui see the final run of the slice
Open: DEF-006, Q-007

## 2026-12-05 S10 Q-007 answered, open item list reviewed again (round 5)

Done:
- Q-007 set to answered with the project owner's text: no row navigation for the open item list, final; PF-08 changed by the owner (commit 975c5b7). The subjects already named their objects; a test now checks it for every row.
- Visual review round 5 of `open-items-list`, five passes; both viewports pass. Fixed on the way: table settings keyed by `LineItem` (DEF-008) with the copy button disabled; column widths so that no column pops in on tablet; sort by age only; the card row begins with its request number and says "(simulated)" and what the channel reported; the product group row names "the active rule version" instead of the number.
- Handover S10 section 6 (round 5), section 5 and section 8 updated.

In progress:
- none

Next:
- The project owner reviews S10. The rules-version tablet points of round 4 stay open.

Gates: verify pass, verify:ui pass
Open: none new (Q-007 answered)

## 2026-12-05 S11 Supplier mailbox: plan approved, build started

Done:
- Slice S11 started on branch `feature/20261205_01_s11-supplier-mailbox`.
- Plan approved by the project owner with decisions D-057 to D-061 (custom sections of the message page, sending and routing through the action confirmation, state words of a message, invented routing recipients, no flexible column layout).

In progress:
- Data model, seed data, `InquiryService`, `app/mailbox`.

Next:
- Tests for S11-02 to S11-08 and S11-11; screens in `ui-fidelity.config.json`; `/slice-verify`.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-05 S11 Supplier mailbox: built, verified, handed over

Done:
- Entities of architecture 2.5 with code lists and the seed of DATA-SPEC 5 and 6 (`db/seed/inquiries.js`): seven messages, nine articles, drafts and holding replies in EN/DE, routing proposals, start history.
- `InquiryService` with the rules of architecture 4.5 (`srv/inquiry/mailbox.js`): edit per language, switch, prepare and approveAndSend, prepare and route, cancel; 29 tests in `test/inquiry.test.js`.
- App `app/mailbox` (D-057 to D-062): list report, full-width message page with the message, the agent's note, the draft and the history; sending and routing through the action confirmation of `ws.reuse` (new options `execute` and `contentLabel`).
- F1 to F12 run in the browser (Playwright script in the scratchpad).
- Visual review in four rounds; fixes recorded in `docs/control/handovers/S11.md`, section 6.

In progress:
- none

Next:
- The project owner reviews S11 and answers Q-008 and Q-009 (DEF-009).

Gates: verify pass, verify:ui pass
Open: DEF-009, Q-008, Q-009

## 2026-12-05 S12 Demo hardening: plan approved, build started

Done:
- Slice S12 started on branch `feature/20261205_02_s12-demo-hardening`.
- Plan approved by the project owner: D-063 (reset action in the SAP Ariba SLP (simulated) list and `npm run reset`), DEF-006 deferred, Q-008 answered with option 2, German screens and `slp-list` added to the UI check.

In progress:
- Reset, German audit, walk through every control, demo runs, runbook.

Next:
- Tests for the reset; `/slice-verify`.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-05 S12 Demo hardening: built; verify:ui interrupted by low memory

Done:
- Reset (D-063): `srv/demo/reset.js`, action "Reset Demo Data" in SAP Ariba SLP (simulated), `npm run reset`; `test/reset.test.js` (every table equal to the start state after a reset, drafts empty).
- `test/demo-run.test.js`: flows A, C, B, D, E, F through the services, reset, and again in German; 17 tests pass.
- German: seeded texts of people in both languages (D-064, `db/seed/german.js`, `test/german.test.js`); routing recipient, knowledge source names and the unit of a requisition item in the language of the request; German closing line of the replies.
- Q-008: AI notice above the message list (`app/mailbox/webapp/ext/controller/MessageList.controller.js`, `setCustomMessage`).
- Control walk of every registered screen: "Copy to Clipboard" removed from every table without selection (it could never be used); DEF-010 found and fixed ("Open Supplier in SAP Ariba SLP (simulated)" pressed before its section was bound).
- Browser short run (A1-A5, C1-C2, B2-B4, D1-D6, F1-F3, F8-F9): reset, English 22 of 22 steps, reset, German 22 of 22 steps.
- `docs/DEMO-RUNBOOK.md` written.

In progress:
- `npm run verify:ui` after a reset: the run of 5 December stopped with "Target crashed"; Claude Code stopped the service and the check because the computer was low on memory. Not a result of the app; not run again.

Next:
- Start the service, reset, run `npm run verify:ui` (S12-05); status-word table (S12-08); handover with the control table (S12-03).

Gates: verify pass, verify:ui not completed (interrupted by low memory)
Open: DEF-010 (fixed)

## 2026-12-09 S12 Demo hardening: status check, no change

Done:
- Status read for the project owner. No code or document changed in this session.

In progress:
- `npm run verify:ui` after a reset is still open (interrupted on 5 December by low memory).
- The S12 work is not committed yet.

Next:
- Reset, then `npm run verify:ui` with enough free memory; then `/slice-verify` and `/slice-handover`.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-09 S12 Demo hardening: verification and visual review; second verify:ui stopped by low memory

Done:
- `npm run verify`: all gates pass. After a reset, `npm run verify:ui` passed (78 screen runs, 0 errors, only PF-C12 warnings). Three of its screenshots (`readiness-ready` desktop, `readiness-expired` desktop, `readiness-requirement` tablet) show only the loading placeholders although the check passed; run one by one, all three show their data. The check does not detect a screen caught while loading.
- Visual review by the ui-reviewer of the screens new or changed in S12 (slp-list, the seven German screens, mailbox-list, readiness-next-step, readiness-list, readiness-supplier): needs changes on all twelve. Most findings were already judged in earlier slices (DEF-002, DEF-003, DEF-009) or come from screens accepted unchanged.
- Fixed: selection checkboxes of the readiness list without any action that uses them (dead control, S12-03): `selectionMode: None`. `npm run ui:check` of readiness-list and readiness-lookup: 0 errors.
- Kept, with reason: "1 TAG" (SAP's German code for the unit "day").
- DEF-011 and Q-010: the AI notice of the mailbox list cannot carry the AI icon or lose its close button through `setCustomMessage` (fixed in SAPUI5 1.136).
- Inventory of actions per screen and of the status words (for S12-03 and S12-08) in the scratchpad, to be put into the handover report. Outdated comment in `srv/annotations/inquiry.cds` corrected.

In progress:
- Second `npm run verify:ui` after the manifest change: stopped by Claude Code because the computer was critically low on memory, together with the service.

Next:
- With enough free memory: `npm start`, `npm run reset`, `npm run verify:ui`; visual review of readiness-list again; handover report, commit, `status.mjs ready`.

Gates: verify pass (before the manifest change), verify:ui pass (before the manifest change; second run not finished)
Open: DEF-011, Q-010

## 2026-12-10 S12 Demo hardening: verified, visual review round 2, handover written; not set to ready (DEF-011 open)

Done:
- After a reset, `npm run verify:ui` passed: 78 runs, 0 errors. One screenshot (readiness-list tablet, first screen of the run) showed loading placeholders; taken again alone, with data.
- Visual review round 2 of readiness-list and readiness-list-filtered: the checkboxes are gone; the remaining "no" answers concern the list design of S7 and are listed in the handover.
- Handover report `docs/control/handovers/S12.md` with appendix A (actions per screen, S12-03) and appendix B (status words per screen, S12-08).
- Committed on the slice branch.

In progress:
- `node scripts/status.mjs ready S12` refuses while DEF-011 (an S12 defect) is open. It waits for the project owner's answer to Q-010.

Next:
- After the answer to Q-010: act on it, run `npm run verify:ui` again (the check of `ready` wants a run from the last 60 minutes), then `node scripts/status.mjs ready S12`.

Gates: verify pass, verify:ui pass
Open: DEF-011, Q-010

## 2026-12-10 S12 Demo hardening: Q-010 answered, final verification, ready for review

Done:
- Q-010 answered by the project owner (option 1); DEF-011 deferred. Handover updated.
- After a reset, final `npm run verify:ui`: all gates pass, 78 runs, 0 errors; no screenshot shows the loading placeholders.
- Committed; slice set to ready for review.

In progress:
- none

Next:
- Review and acceptance of S12 by the project owner.

Gates: verify pass, verify:ui pass
Open: none

## 2026-12-10 S12 Demo hardening: correction of screenshots after the merge (branch docs/20261210_01_s12-screenshot-correction)

Done:
- Found after the merge: three screenshots of the final run of S12 were taken while the page was still loading; the handover had said none were (checked by file size only).
- All 78 screenshots looked at; the three retaken alone and replaced (three attempts, see DEF-012). All 78 now show their data.
- S12 handover, line S12-05, corrected. DEF-012 and Q-011 recorded.

In progress:
- none

Next:
- Project owner: review and merge this branch; answer Q-011.

Gates: verify not run (no code changed), verify:ui not run in full (single screens only)
Open: DEF-012, Q-011

## 2026-12-10 DEF-012 UI check waits for SAP Fiori elements to finish loading (branch feature/20261210_01_def012-ui-check-waits-for-loading)

Done:
- Patch to `tools/ws-ui-lint/prototype/fidelity-check.mjs` written by Claude Code, applied by the project owner (protected folder): wait until no loading placeholder and no busy indicator is visible; PF-C05 error after 30 s.
- Proved: selectors match the loading state (probe), error path reports PF-C05 (test config), full run 78 of 78 with 0 errors and all screenshots loaded (looked at).
- DEF-012 set to fixed.

In progress:
- none

Next:
- Project owner: review and merge the branch.

Gates: verify pass, verify:ui pass
Open: none

## 2026-12-10 Proposal: model answers through a simulated SAP Business AI API (branch docs/20261210_02_ai-mock-api-proposal)

Done:
- Proposal `docs/control/proposals/AI-MOCK-API.md` on the owner's request: six AI places of the prototype, a simulated SAP Business AI API that forwards to the OpenAI API, `prepared` and `live` modes, risks, and a draft of slice S13.
- DEV-001, D-065 and Q-012 entered as proposed / open.
- `.env.example` with the settings; `.env` is ignored by git.

In progress:
- none. No application code written.

Next:
- Project owner: answer Q-012, approve or reject DEV-001 and D-065; if approved, change the brief and save `docs/slices/S13.md`, then `/slice-start S13`.

Gates: verify not run (documents and an example config only), verify:ui not run
Open: Q-012, DEV-001, D-065

## 2026-12-10 S13 Model answers through a simulated SAP Business AI API: plan approved, build started

Done:
- Slice S13 started on branch `feature/20261210_03_s13-sap-ai-mock-api`.
- Plan approved by the project owner: `srv/sim/sap-ai.js` with modes prepared and live, route "SAP Business AI (simulated)", entity AiAnswers, places A1 (reply and holding reply), A2 (routing summary of the agent's note), A3 (explanation), A4 (drafted justification), source line, reset, tests with a fake OpenAI-compatible server on localhost.
- The CAP MCP server was not available ("Connection closed"); the loading of `.env` was checked in the installed source of @sap/cds 10.2.2 (`lib/env/cds-env.js`: development profile, existing variables are not overwritten).

In progress:
- Build.

Next:
- Tests, gates in prepared mode, live check with the owner's key.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-10 S13 Model answers through a simulated SAP Business AI API: built; final verify:ui stopped by low memory

Done:
- `srv/sim/sap-ai.js` (modes prepared and live, fallback with reason, shared calls, key never logged), `srv/sim/sap-ai-prompts.js` (prompts of A1 to A4, source line), route POST `/sap-ai/simulated/v2/completion` in `srv/server.js`, entity `AiAnswers`.
- A1 drafted reply and holding reply (the closing sentence of S11 is added by the service), A2 routing summary, A3 explanation (only for the page of one requirement), A4 drafted justification; source line on the four screens and in the action confirmation; i18n EN and DE.
- `test/setup.mjs`, loaded by `npm test`: the tests run in prepared mode whatever `.env` says. Found because the first test run after the change ran in live mode with the owner's key from `.env` and sent seed data to OpenAI.
- `test/sap-ai.test.js`: 15 tests against a fake model service on this machine (S13-01 to S13-04, S13-06, S13-07). `npm test` 302 of 302 before the S13 test file, S13 file 15 of 15; `npm run verify` passed; `npm run verify:ui` passed in prepared mode (78 runs, 0 errors) before the two prompt changes.
- Live check with the owner's key (model reported as gpt-6.1-terra): A1 to A4 answer in English and German with the source line; screenshots in `docs/control/handovers/S13-live/`. The prompt of A4 was changed twice so that the justification gives only reasons.
- Runbook section 9 and the question on the model in section 7.

In progress:
- Final `npm run verify:ui` after the prompt changes: stopped by Claude Code because the computer was critically low on memory, together with the servers. Some screenshots in `ui-fidelity/shots/` may come from the stopped run.

Next:
- With enough free memory: `SAP_AI_MODE=prepared npm start`, `npm run reset`, `npm run verify:ui`, look at all screenshots; visual review; handover.

Gates: verify pass (before the prompt changes), verify:ui pass (before the prompt changes; final run not finished)
Open: none

## 2026-12-10 S13 Model answers through a simulated SAP Business AI API: review rounds 1 and 2; final gates stopped by low memory

Done:
- Committed the build (`4dd61cb`) after `npm run verify` and `npm run verify:ui` passed in prepared mode.
- Visual review round 1: source line far from the notice on the routing page and reading as part of the routing; wording "Created with AI" / "Created by …"; console FormatException on the mailbox (binding without `targetType: 'any'`). Fixed: field "Written By" / "Verfasst von" as label and value; "Summary Written By"; binding fixed. Full `npm run verify:ui` after it: pass, 78 runs, 0 errors, 0 FormatException; all 78 screenshots looked at, none loading; live screenshots retaken.
- Visual review round 2: label glued to the notice; colon in the dialog unlike its other labels; routing source still directly above "Proposed Routing". Fixed in the fragments: top margin, no colon in the dialog, "Summary Written By" moved above the summary.
- Handover draft `docs/control/handovers/S13.md` (marked DRAFT).

In progress:
- Full `npm run verify:ui` after the round 2 fixes: stopped by Claude Code because the computer was critically low on memory, together with the server. The round 2 fixes are not committed and not verified.

Next:
- With enough free memory: `SAP_AI_MODE=prepared npm start`, `npm run reset`, `npm run verify:ui`, look at all screenshots; live screenshots again; review round 3; finish the handover; commit; `status.mjs ready S13`.

Gates: verify pass (before the round 2 fixes), verify:ui pass (before the round 2 fixes)
Open: none

## 2026-12-10 S13 Model answers through a simulated SAP Business AI API: review round 3, DEF-013 after three attempts, handover written; not set to ready

Done:
- Full `npm run verify:ui` after review round 2 (16:51): pass, 78 runs, 0 errors; all 78 screenshots looked at, none loading. Live screenshots retaken.
- Review round 3: passes except mailbox-routing (the routing summary has no AI notice next to it).
- Attempt 3 (a second AI notice in the note) broke every mailbox message page (duplicate control ID `aiNotice`); full run of 17:18 failed with 10 PF-C05 errors. Undone; the five mailbox message screens taken again one by one, 0 errors each. `ui-fidelity/report.json` restored to the committed full run.
- DEF-013 and Q-013 recorded (three attempts, recommendation: the notice with an ID prefix). Handover `docs/control/handovers/S13.md` written. `npm run verify` passes.

In progress:
- `status.mjs ready S13` is blocked by DEF-013 until the owner answers Q-013.

Next:
- Owner: answer Q-013. Then the fix, a full `npm run verify:ui`, a review of mailbox-routing, and `status.mjs ready S13`.

Gates: verify pass, verify:ui pass (16:51, state of review round 2; the state committed now equals it)
Open: DEF-013, Q-013

## 2026-12-10 S13 Model answers through a simulated SAP Business AI API: DEF-013 fixed, D-066, review round 5 passed, ready for review

Done:
- Q-013 answered (option 1). The ID prefix did not work in SAP Fiori elements; the AI notice above "Summary Written By" is written out in the note. DEF-013 fixed.
- Review round 4: V12, the routing looked AI-written. D-066 (owner's choice in the session): group "Routing Proposal" after the note, without an AI notice, with the line "not created with AI"; screen `mailbox-routing-proposal` registered.
- Found: stopping the server left its `cds watch` parent running; nine such processes competed for port 4004. Claude Code was not allowed to end them; noted in the handover.
- `npm run verify:ui` 19:11: pass, 80 runs, 0 errors; all 80 screenshots looked at, none loading. Review round 5: both routing screens pass.
- Handover `docs/control/handovers/S13.md` completed.

In progress:
- none

Next:
- Project owner: review of S13.

Gates: verify pass, verify:ui pass
Open: none

## 2026-12-10 Proposal: AI workspace (branch docs/20261210_01_ai-workspace-proposal)

Done:
- Proposal `docs/control/proposals/AI-WORKSPACE.md` on the owner's request: the "one assistant" of the solution architecture (section 6.4) as a separate app; S14 questions with records and statuses returned by the services; S15 an agent that only prepares actions, each confirmed by a person; modes as in S13; risks; drafts of S14 and S15.
- DEV-002, D-067 proposed; Q-014 open.

In progress:
- none. No application code written.

Next:
- Project owner: answer Q-014; if approved, change the brief and save `docs/slices/S14.md`.

Gates: verify not run (documents only), verify:ui not run
Open: Q-014, DEV-002, D-067

## 2026-12-10 S14 Procurement Assistant, questions about the data: plan approved, build started

Done:
- Slice S14 started on branch `feature/20261210_02_s14-procurement-assistant-questions`.
- Plan approved by the project owner: service `AssistantService` (action `ask`, function `suggestions`), read-only tools for the skills qualification, supplier inquiry and my open items, live mode with tool calling through SAP Business AI (simulated), prepared answers with real records for the suggested questions; app `app/assistant` (freestyle view, standard sap.m controls, no avatar); records with status and origin outside the AI container; screens assistant-start, assistant-answer, assistant-answer-de, assistant-unsupported.
- D-068: title "Ask about Procurement Data (simulated)" (UI-CNV-08).
- The UI5, Fiori and CAP MCP servers are not connected in this session; controls are checked against the local SAPUI5 sources.

In progress:
- Build.

Next:
- Tests, gates, visual review.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-10 S14 Procurement Assistant, questions about the data: built, live check done; full UI check open

Done:
- Service `AssistantService` (`ask`, `suggestions`), read-only tools `findGaps` (with filters product group, operating company, supplier country), `supplierReadiness`, `inquiries`, `openItems`; prepared answers worded from the records read at that moment; live mode with tool calling.
- App `app/assistant` "Ask about Procurement Data (simulated)" (D-068): suggested questions, answers with AI notice and "Written By", records with stored status, origin line and link; tile and intent `ProcurementData-ask`; screens registered (assistant-start, assistant-answer, assistant-answer-de, assistant-unsupported).
- Live check with the owner's key: the model (gpt-6.1-terra) refused tools in Chat Completions without `reasoning_effort: "none"` (HTTP 400); `chat()` now sends it once on exactly that answer. Calls with tools get their own limit `SAP_AI_TOOLS_TIMEOUT_MS` (default 60000); an answer took up to 53 s. Live screenshots in `docs/control/handovers/S14-live/`.
- Tests `test/assistant.test.js`: 14 pass; `npm run verify` passes.

In progress:
- Full `npm run verify:ui`: port 4004 is held by servers of earlier `cds watch` processes (one live, one prepared); Claude Code may not end them all.

Next:
- With one prepared-mode server on 4004: `npm run reset`, `npm run verify:ui`, look at all screenshots, visual review, handover.

Gates: verify pass, verify:ui not run
Open: none

## 2026-12-10 S14: full UI check stopped by low memory

Done:
- Live server on 4004 ended; a fresh prepared-mode server started; `npm run verify:ui` started.

In progress:
- Both were stopped by Claude Code because the computer was critically low on memory. Leftover `cds watch` processes from earlier starts were still running (four node processes) and take memory.

Next:
- Owner: end all node processes and free memory. Then one prepared-mode server, `npm run reset`, `npm run verify:ui`, screenshots, visual review, handover.

Gates: verify pass, verify:ui not run
Open: none

## 2026-12-10 S14 Procurement Assistant, questions about the data: review rounds 1 to 3, ready for review

Done:
- Review round 1 (all four screens needed changes): DynamicPage with title hierarchy, answer and records in separate panels (PF-12), app statements as information strip, Ask button with the AI icon (UI-AI-04), illustration before the first question, prepared Nordwind answer names the missing requirements.
- Rounds 2 and 3: wording of the statement, label "Answer:" removed, German records title and answer sentence, spacing. assistant-start passes; V4 (standard ObjectListItem layout) and V24 (functions not named; known gap) are left to the owner.
- Final `npm run verify:ui` 23:31: 88 runs, 0 errors; all 88 screenshots looked at, none loading. Live screenshots retaken with the new layout.
- Handover `docs/control/handovers/S14.md`.

In progress:
- none

Next:
- Project owner: review of S14. S15 (the agent) after S14 has been accepted and shown to the customer.

Gates: verify pass, verify:ui pass
Open: none

## 2026-12-11 S15 Procurement Assistant, the agent prepares actions: plan approved, build started

Done:
- Slice started on `feature/20261211_01_s15-assistant-agent-prepares-actions`. Plan approved by the project owner with option (a): the suggested instructions use Salzach Anlagentechnik GmbH (HSE questionnaire for work on site), M5 (send) and M7 (route); the runbook places the agent's steps after flow F, with "Reset demo data" before the next run.

In progress:
- Prepare tools in the assistant service, prepared actions in the conversation with the existing action confirmation, tests, screens.

Next:
- Build, tests, screens, `/slice-verify`.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-11 S15 build: service, app, tests; full UI check stopped by low memory

Done:
- Prepare tools (`srv/assistant/actions.js`) that call the existing prepare operations in the request of the instruction; limits: only suppliers and messages named in the user's words, at most five actions. Suggested instructions EXCEPTION_SALZACH, SEND_M5, ROUTE_M7 with prepared answers; `record()` for the status after Confirm. Prepared justification for Salzach, HSE questionnaire (seed). D-069 proposed.
- App: suggested instructions, panel "Prepared Actions", `AssistantActionConfirmation.js` with the existing confirm and cancel operations; `cancelled` callback in `ws.reuse` ActionConfirmation. Texts in English and German. Runbook section 11.
- Tests `test/assistant-agent.test.js` (13, pass); S14 tests updated for seven suggestions and seven tools. `npm run verify` passed once before the last text changes.
- Screens assistant-instruction, assistant-confirmation, assistant-discarded, assistant-instruction-de registered; single-screen checks passed for three, assistant-discarded fixed after its first run (click on a scrolled element); screenshots looked at.

In progress:
- Full `npm run verify:ui`: stopped by Claude Code because the computer was critically low on memory; the prepared-mode server was stopped too. Not verified after the last changes (shorter answer text, input label, empty origin line hidden, scroll step).

Next:
- Owner frees memory (an earlier test run that was stopped may have left node processes). Then a prepared-mode server, `npm run verify:ui`, look at all screenshots, `/slice-verify`.

Gates: verify pass (before the last text changes), verify:ui not run to the end
Open: none (D-069 proposed)

## 2026-12-11 S15 checks: full UI check passed once, then failed once (DEF-014), third run stopped by low memory

Done:
- Full `npm run verify:ui` 04:31 (prepared mode): all gates passed, 48 screens on desktop and tablet. Screenshots of the four S15 screens looked at; assistant-instruction and -de scroll to the prepared action after a step change (rechecked singly, pass).
- Screenshots after Confirm (S15-04) taken with a probe on the running app: exception request EXC-1012 "Requested", reply to M5 "Answered".
- Live mode with the owner's key: the three suggested instructions prepare their action; a free instruction prepared both Nordwind requests; "Confirm EXC-1007" was refused with who decides; "Route all e-mails" asked for message IDs.
- Second full `npm run verify:ui`: 2 errors on `readiness-supplier-de` tablet (404 of `sap/cards/ap/.../RetrieveCard.js`); the screen alone passed twice. Recorded as DEF-014 (readiness app, S7; not changed by S15).

In progress:
- Third full `npm run verify:ui` and the prepared-mode server: stopped by Claude Code because the computer was critically low on memory.

Next:
- Owner frees memory. Then a prepared-mode server, `npm run verify:ui`, ui-reviewer, handover.

Gates: verify pass, verify:ui fail (DEF-014, intermittent), last run not finished
Open: DEF-014 (S7); D-069 proposed

## 2026-12-11 S15 visual review rounds 1 to 3; stopped before the handover at the owner's time limit

Done:
- Round 1 of ui-reviewer: fixed the answer and strip texts (true after Confirm or Cancel), origin line for the records of an instruction (PF-12), the listed record read again after Confirm (one state per record), "(simulated)" in the request result, labels "Object"/"To" from the confirmation, separators and gaps, "Record Now:" only for a new record; new screen assistant-confirmation-de. Round 2: one "no" (V13, no reason in words): the prepared answer now begins with the reason. Round 3: V13 met; V5 "no" on assistant-instruction (desktop: AI notice line cut under the header at the scroll position of the check; tablet: row subtitle cut by the ObjectListItem).
- Full `npm run verify:ui` 13:27 local time: all gates passed, 49 screens, desktop and tablet. Handover draft `docs/control/handovers/S15.md` written.

In progress:
- Not committed; slice not set to ready. Stopped at the owner's instruction (stop if the full check could not finish before 13:30): fixing the V5 point needs another full run.

Next:
- Change the last step of assistant-instruction to show the start of the answer; full `npm run verify:ui`; reviewer round 4; final handover; commit; `node scripts/status.mjs ready S15`.

Gates: verify pass, verify:ui pass (13:27)
Open: DEF-014 (S7); D-069 proposed

## 2026-12-11 S15 Procurement Assistant, the agent prepares actions: ready for review

Done:
- assistant-instruction scrolls to the start of the answer (V5 of round 3). Full `npm run verify:ui` 08:16 UTC: all gates passed, 49 screens, desktop and tablet. Visual review round 4: passes.
- Handover `docs/control/handovers/S15.md`.

In progress:
- none

Next:
- Project owner: review of S15; decision on D-069 (proposed); DEF-014 (S7) in a later slice.

Gates: verify pass, verify:ui pass
Open: DEF-014 (S7); D-069 proposed

## 2026-12-27 S16 MCP adapter: started, plan approved

Done:
- Proposal, Q-015 (answered), DEV-003 and D-070 (approved) merged into main by the owner; brief, `docs/slices/S16.md` and the S16 entry of `status.json` saved by the owner.
- Branch `feature/20261227_02_s16-mcp-adapter`; `status.mjs start S16`. Plan approved by the project owner, with D-071 (entity `AgentChannelActions`), at most five open MCP-prepared actions per user, the "named" check against the call's arguments, and `text` dropped from the MCP schema of `sendReply`.
- CAP MCP server not available (embedding model failed to load, connection closed); `cds.tx` and `cds.User` checked in the installed source of @sap/cds 10.2.2.

In progress:
- Building S16.

Next:
- SDK pinned and its API checked; entity, describe functions of the prepare operations, adapter, `agentActions()`, panel, seed, tests, screens, runbook.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-27 S16 MCP adapter: built and verified; visual review round 1, stopped at DEF-015

Done:
- SDK `@modelcontextprotocol/sdk` 1.32.3 pinned. `srv/mcp/adapter.js`: POST `/mcp`, stateless streamable HTTP, low-level server, seven tools over the S14 and S15 tools, API key per demo user (`.env.example`), `cds.tx({ user, locale })`, limit of five open actions per user, seeded action for Ben (D-072).
- Entity `AgentChannelActions` (D-071); prepare operations split into storing and describing (`describeExceptionPreparation`, `describeMailPreparation`); confirm, cancel and a replacing preparation remove the row. `AssistantService.agentActions()` (reads only). Panel "Prepared Actions from the Agent Channel" in `app/assistant`; empty state hidden while it lists actions. Texts in English and German. Runbook section 12.
- `test/mcp-adapter.test.js` (18 tests, pass); S15 test of the operations of the assistant service lists `agentActions`. `npm run verify` pass; full `npm run verify:ui` pass (52 screens, desktop and tablet) before the review. Screens assistant-agent-channel, -confirmation, -de; all screenshots looked at.
- ui-reviewer round 1: confirmation passes; panel screens "no" on V10 (empty state under the panel; focus ring on the shell title) and V4 (grey strip right of the header). V10 fixed (empty state hidden; step clicking the intro, as in S14). V4: cause found, three attempts failed: DEF-015, Q-016.
- The server for the checks runs with `cds serve` (not `cds watch`), started by Claude Code in the background.

In progress:
- Handover stopped: waiting for the answer to Q-016. Not committed.

Next:
- After the answer: fix or defer DEF-015, full `npm run verify:ui`, reviewer round 2, handover report, commit, `status.mjs ready S16`.

Gates: verify pass, verify:ui pass (before the round-1 fixes; single screens pass after them)
Open: DEF-015, Q-016

## 2026-12-27 S16 MCP adapter for an agent outside the prototype: ready for review

Done:
- Q-016 answered (check in a real browser first). Chrome on Windows: 15 px scrollbar, header ends where it begins, no strip; DEF-015 deferred, app unchanged.
- Full `npm run verify:ui` 22:28 local time: all gates passed, 52 screens, desktop and tablet. Visual review round 2: all three S16 screens pass.
- Handover `docs/control/handovers/S16.md`.

In progress:
- none

Next:
- Project owner: review of S16; try the endpoint from a Copilot Studio tenant through a tunnel (runbook section 12, not verified); DEF-014 (S7) in a later slice.

Gates: verify pass, verify:ui pass
Open: DEF-014 (S7); DEF-015 deferred


## 2026-12-28 S17 More read tools for the MCP adapter: start

Done:
- Branch feature/20261228_02_s17-mcp-read-tools; slice started. Plan approved by the project owner, including that requisitionCheck and ruleOpenItems go through the service reads, which run the check and rebuild OpenItems as the SAP Fiori apps do.

In progress:
- srv/mcp/read-tools.js with preparedActions, getRecord, requisitionCheck, ruleOpenItems, whoAmI; tests; runbook.

Next:
- Tests, npm run verify, npm run verify:ui, /slice-verify.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-28 S17 More read tools for the MCP adapter: ready for review

Done:
- srv/mcp/read-tools.js: preparedActions, getRecord, requisitionCheck, ruleOpenItems, whoAmI (D-073), wired into srv/mcp/adapter.js; twelve tools. Texts MCP_ORIGIN_* and MCP_NOT_FOUND, MCP_REQUISITION_NOT_FOUND in EN and DE.
- test/mcp-read-tools.test.js (16 tests, S17-01 to S17-07); test/mcp-adapter.test.js: count of tools in S16-01 only.
- docs/DEMO-RUNBOOK.md section 12: the twelve tools and a table of the five new ones.
- npm run verify pass. First npm run verify:ui failed (108 errors, connection refused): Claude Code created and deleted a temporary probe file in test/ during the run and cds watch restarted the server. Second run, nothing changed during it: pass, 52 screens, 0 errors, 350 warnings (same as committed with S16).
- Server in .env is in live mode: one completion request ("x") from the mode check went to the configured model before the restart with SAP_AI_MODE=prepared.
- Visual review (one round, five screens nearest to the tools): four pass; open-items-list V9 and V4 not caused by S17 (same as the S10 screenshot) recorded as DEF-016.
- Handover docs/control/handovers/S17.md.

In progress:
- none

Next:
- Project owner: review of S17. Claude Code writes Q-018 (the six MCP tools the owner proposed on 28 December) after the handover, as agreed.

Gates: verify pass, verify:ui pass
Open: DEF-014 (S7); DEF-015 deferred; DEF-016

## 2026-12-28 S18 Requirement trace, my exception requests and the draft ID: start

Done:
- Branch feature/20261228_05_s18-mcp-trace-requests; slice started. Plan approved by the project owner, including the link to the rule as the rule version page and the counts reaching the data of the Fiori assistant tool.

In progress:
- Counts in supplierReadiness; requirementTrace and myExceptionRequests in srv/mcp/read-tools.js; draft ID in the MCP result of requestException; tests; runbook.

Next:
- npm run verify, npm run verify:ui, /slice-verify.

Gates: verify not run, verify:ui not run
Open: none

## 2026-12-28 S18 Requirement trace, my exception requests and the draft ID: ready for review

Done:
- supplierReadiness: requirementsApplying and requirementsCovered per product group (records unchanged). srv/mcp/read-tools.js: requirementTrace and myExceptionRequests (stored data only). srv/mcp/adapter.js: action.id in the result of the prepare tools. Helpers of srv/assistant/tools.js exported. Texts MCP_TRACE_NOT_FOUND, MCP_STATE_NOT_FOUND in EN and DE.
- test/mcp-trace-requests.test.js (11 tests, S18-01 to S18-06); S16 and S17 tests: count of tools 14.
- docs/DEMO-RUNBOOK.md section 12: fourteen tools, table of S18, mapping of the owner's six tools.
- npm run verify pass; npm run verify:ui pass (52 screens, 0 errors, 350 warnings as before), server in prepared mode, stopped after the run.
- Visual review (one round): no regression; the tablet strip of assistant-answer and assistant-answer-de is there since S15 (compared with 79dc9e8): DEF-017.
- Handover docs/control/handovers/S18.md.

In progress:
- none

Next:
- Project owner: review of S18.

Gates: verify pass, verify:ui pass
Open: DEF-014 (S7); DEF-015 deferred; DEF-016; DEF-017

## 2026-12-28 S19 Fix the open defects DEF-014, DEF-016 and DEF-017

Done:
- Slice started on feature/20261229_02_s19-defect-fixes; plan approved by the project owner.
- DEF-014: collaboration manager off in readiness, decisions, openitems, requisitions, rules and slp (D-075); fixed.
- DEF-016 (a): Chrome check: the focus rectangle comes from the launchpad sandbox after a deep link, not from the tile; click step on #shell-header added to open-items-list and open-items-list-de; screenshots without the rectangle. (b) not changed.
- DEF-017: Chrome check in a 1024 px frame: header ends where the 15 px scrollbar begins, no strip; same mechanism as DEF-015; not changed.
- npm run verify pass; npm run verify:ui twice in full, pass, 0 errors, 350 warnings each, no sap/cards/ap request; server in prepared mode.
- Visual review (one round): no "no" caused by S19; all findings in the screenshots on main and recorded earlier (DEF-003, S10 and S12 handovers).
- Handover docs/control/handovers/S19.md.

In progress:
- none

Next:
- Project owner: review of S19; decide on deferral of DEF-016 (b) and DEF-017.

Gates: verify pass, verify:ui pass (twice)
Open: DEF-015 deferred; DEF-016 (b); DEF-017

## 2026-12-30 S20 Fix the MCP tool defects DEF-018, DEF-019 and DEF-020: built, gates running

Done:
- Slice started on feature/20261230_02_s20-mcp-defect-fixes; plan approved by the project owner, including the replacement across the readiness app and the MCP adapter (D-076).
- srv/assistant/tools.js: findGaps and inquiries return found 0 with a note for an unknown operating company or message state (DEF-018, DEF-019).
- srv/readiness-service.js: prepareExceptionRequest replaces the same user's earlier preparation of the same requirement, with its AgentChannelActions row (DEF-020).
- test/mcp-defects.test.js: 9 tests; the 5 tests of the defects failed before the fix. All 9 pass after it.
- docs/MCP-TOOLS.md, DEFECTS.md, DECISIONS.md updated.

In progress:
- npm run verify:ui, server in prepared mode.

Next:
- Visual review, handover report, commit, ready for review.

Gates: verify not finished, verify:ui not finished (running)
Open: none

## 2026-12-30 S20 Fix the MCP tool defects DEF-018, DEF-019 and DEF-020: ready for review

Done:
- First full gate run: test/exceptions.test.js failed, because it relied on two preparations of the same requirement (D-076). Set-up of the test adjusted, no assertion changed.
- Second full run of npm run verify:ui: pass, 0 errors, 350 warnings as before, 398 tests; server in prepared mode.
- Visual review (one round): no "no" caused by S20; screenshots compared with main.
- Handover docs/control/handovers/S20.md.

In progress:
- none

Next:
- Project owner: review of S20.

Gates: verify pass, verify:ui pass
Open: none
