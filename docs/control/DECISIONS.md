# Decision log

Design decisions that the documents do not already make. Claude Code proposes; the project owner approves by changing the status.

Status values: `proposed` (waiting for the project owner), `approved`, `rejected`, `superseded` (replaced by a later decision, named in the row), `made` (a local choice that needs no approval, recorded for traceability).

A decision that changes the data model, the screen structure, the demo script or a tool version needs approval. To add one, append a row and, below the table, a short section with the same ID that gives the context, the options considered and the reason.

| ID | Decision | Slice | Status | Date |
|---|---|---|---|---|
| D-001 | Build the prototype as a CAP service with SAP Fiori elements apps, run locally in a launchpad sandbox; no static HTML mock-up | S0 | approved | 2026-11-29 |
| D-002 | Simulate every external system and the AI: seeded draft scores, scripted assistant, simulated SAP Ariba write-back. Replaced by D-009 and by section 5 of brief version 2 | S0 | superseded | 2026-11-29 |
| D-003 | Use SAPUI5 1.136 and load it from the SAP content delivery network; the demo then needs internet access | S0 | superseded. Replaced by D-012 | 2026-11-29 |
| D-004 | Demo scope is Flow A (onboarding review with second reviewer) and Flow B (assistant with confirmed action); performance evaluation is not built. Replaced by D-007 | S0 | superseded | 2026-11-29 |
| D-005 | Two apps and two tiles: `app/review` (worklist, case review, conversation) and `app/confirm` (confirmation queue and detail). Replaced by the four tiles of brief version 2, section 6 | S0 | superseded | 2026-11-29 |
| D-006 | The assistant pane is a custom page of SAP Fiori elements (`sap.fe.core.fpm`) in the end column of the flexible column layout of `ws.orders` (route `PurchaseOrders({key})/assistant`), opened by the header action "Assistant" of the order and collapsed back to two columns; shared custom UI (cards, AI notice, action confirmation) is a UI5 library of fragments in `app/reuse`, used by `ws.orders` and later by `ws.mailbox`. Proposed after the spike of S2, see the section | S2 | approved | 2026-12-01 |
| D-007 | Rescope the prototype to WP1 supplier qualification readiness and WP2 supplier inquiry, following the customer intent description. The AI scoring workspace, the four-eyes confirmation and the agent action catalogue of version 1 are dropped | S0 | approved | 2026-11-29 |
| D-008 | WP1 is shown on a simulated purchase order, not on a purchase requisition, a contract or in FUTURA Smart. Replaced by D-029 with the re-baseline of 2026-12-02 | S0 | superseded | 2026-11-29 |
| D-009 | The readiness check is real rule code on illustrative rule data; explanations, classifications and drafts are prepared texts | S0 | approved | 2026-11-29 |
| D-010 | WP2 is shown in a simulated mailbox built with SAP Fiori controls, not in Outlook or Copilot | S0 | approved | 2026-11-29 |
| D-011 | The confirmation of an exception by the responsible function is shown as a simulated inbox task. Replaced by D-031 with the re-baseline of 2026-12-02 | S0 | superseded | 2026-11-29 |
| D-012 | Serve SAPUI5 1.136 locally through `cds-plugin-ui5`, with the exact 1.136.x patch pinned in the `ui5.yaml` of every app and the plugin pinned in `package-lock.json`; nothing loaded from another host, no fallback to the content delivery network. Replaces D-003 | S0 | approved | 2026-11-29 |
| D-013 | Seed data: undated data (code lists, requirements, rules, suppliers) in `db/data/*.csv`; dated data in `db/seed/data.js` as day offsets, loaded by `db/seed/index.js` when the service is served (`srv/server.js`), so every date is relative to the start of the service | S0 | made | 2026-11-30 |
| D-014 | `npm start` runs `cds watch --port 4004 --livereload false`: the service restarts on every change; the browser live-reload script of `cds watch` is switched off because it is served from another port, which PF-C09 and condition 2 of D-012 forbid | S0 | made | 2026-11-30 |
| D-015 | Launchpad sandbox at `app/launchpad.html` (URL `/launchpad.html`); it loads SAPUI5 from `/orders/resources/`, the mount path of the app `orders` in `cds-plugin-ui5`; tile texts in `app/launchpad/i18n/` (English, German), applied by `app/launchpad/launchpad.js` before the sandbox boots; no inline script | S0 | made | 2026-11-30 |
| D-016 | Tests run with `node --test` and `@cap-js/cds-test` 1.0.2 (`npm test`) | S0 | made | 2026-11-30 |
| D-017 | `PurchaseOrders` is draft-enabled from S0, so that the order URLs (`PurchaseOrders(orderNumber='…',IsActiveEntity=true)`) do not change when S1 adds editing | S0 | superseded. Replaced by D-035 | 2026-11-30 |
| D-018 | Texts that people wrote in the seed data (justifications, conditions, reasons of rejection) and item short texts are stored in English only; code lists and requirement names exist in English and German | S0 | made | 2026-11-30 |
| D-019 | SAP Fiori elements variants are stored in the browser (`LocalStorageConnector`), because there is no layered repository; manifest of `ws.orders` migrated to version 2.0.0 as the UI5 linter requires | S0 | made | 2026-11-30 |
| D-020 | The launchpad sandbox shows the signed-in user (initials and name) in the shell bar: the mock users carry `firstName` and `lastName` as attributes in `package.json`, `ReadinessService` offers the function `currentUser()`, and `app/launchpad/launchpad.js` passes the result to the sandbox container adapter before the shell boots | S0 | made | 2026-11-30 |
| D-021 | SAPUI5 1.136.24 is built once with the UI5 tooling into `gen/ui5` (library preloads, `sap-ui-version.json`; `npm run build:ui5`, run by `prestart` when missing) and served by the service under `/ui5/`; each app is built without dependencies into `gen/apps/<app>` and served under `/apps/<app>/`, rebuilt on the next request after a change in its `webapp`. `cds-plugin-ui5` no longer serves anything and is removed. Changes the mechanism of D-012; its conditions 1 to 4 stay met | S1 | approved | 2026-11-30 |
| D-022 | `ReadinessResults` is stored, as a composition of `PurchaseOrders` (so it is part of the draft), with the summary of the order in `readinessStatus`, `openGapCount`, `requirementCount`, `readinessCriticality`, `readinessRuleVersion`, `readinessDataAt` and the product group of the first item. Only `srv/readiness/store.js` writes them, from the result of `srv/readiness/check.js`: after the seed data is loaded, when editing starts, when an item of the draft changes and on save. Texts with numbers or in the user's language ("2 gaps", the warning, "With the supplier for 12 days", the history detail) are computed when read | S1 | superseded. Replaced by D-034 | 2026-11-30 |
| D-023 | The warning above the content of the order is the message strip of the SAP Fiori elements object page, filled through the public `ExtensionAPI.showMessages` by a controller extension (`app/orders/webapp/ext/controller/OrderPage.controller.js`) with the text the service computes (`warningText`); it follows the side effects of the items. On save, the service also returns the warning as a message | S1 | made | 2026-11-30 |
| D-024 | Flexible column layout of `ws.orders`: list, order and requirement detail in three columns; two columns `TwoColumnsMidExpanded`, three columns `ThreeColumnsMidExpanded` since the answer to Q-004 (first `ThreeColumnsEndExpanded`, see the update below). `limitFCLToTwoColumns` was not used, because it shows the third level in full screen and hides the order (S1-06) | S1 | superseded. Replaced by D-036 | 2026-11-30 |
| D-025 | Purchase orders are edited, not created or deleted (review of S0): create and delete are refused by the service (405) and hidden in the app. While editing, only the product group of an item can be changed; items are not added or removed. Demo step A13 "on a copy of the order" is done by editing the order and discarding the draft: the draft is the copy, nothing is saved | S1 | made | 2026-11-30 |
| D-026 | Two additions to the data model for S2: `AssistantMessages.preparedAction` (association to `PreparedActions`, the prepared request an action card shows) and `PreparedActions.askedBy` (user ID of the person who asked, so that `confirmAction` by another user is refused) | S2 | approved | 2026-12-01 |
| D-027 | Re-baseline the prototype to version 3 of the brief. WP1 is shown as the readiness view when a supplier is qualified (journey A), the request and the decision of an exception (journeys C and D), the warning at the purchase requisition (journey B) and the review of the rule base (journey E). Slices S2 to S5 are superseded by S6 to S12 | S6 | approved | 2026-12-02 |
| D-028 | An exception belongs to supplier, product group, operating company and requirement and carries a review date. It is not tied to a purchasing document. Position of the project owner of 2 December 2026 | S6 | approved | 2026-12-02 |
| D-029 | The second control is shown on a simulated purchase requisition, not on a purchase order. Position of the project owner of 2 December 2026 | S6 | approved | 2026-12-02 |
| D-030 | The readiness view is shown as an app of the SAP S/4HANA launchpad. SAP Ariba SLP appears as a separate simulated page and nothing is embedded in it. Position of the project owner of 2 December 2026 | S6 | approved | 2026-12-02 |
| D-031 | The function is informed by a simulated card of Teams or Outlook that links to a decision screen. The card carries no decision action | S6 | approved | 2026-12-02 |
| D-032 | The assistant pane of slice S2 is retired, as the UI design standards v0.3 withdraw UI-CNV-01 and UI-CNV-02. The explanation moves to the requirement detail, the drafted justification into the exception request | S6 | approved | 2026-12-02 |
| D-033 | The rule review is shown with an illustrative workbook: its comments, and prepared conditions that stand in for the proposals of a model. The rule engine stays real code | S6 | approved | 2026-12-02 |
| D-034 | Results of the readiness check are stored and recomputed before every read: the status per scope and product group (`ScopeProductGroups`), the coverage of a scope (`SupplierScopes`) and the status of a requisition item (`PurchaseRequisitionItems`) are written only by `srv/readiness/store.js` from `srv/readiness/check.js`, at start, before every read of these entities, on every change of a draft and on save. Stored values allow filtering and sorting; recomputing before each read keeps them current when a rule, a questionnaire, a request or the date changes. Requirement-level results for the readiness page follow in S7. Replaces D-022 | S6 | approved | 2026-12-02 |
| D-035 | Renames of S6: `PurchaseOrders` and `PurchaseOrderItems` become one entity `PurchaseRequisitionItems` (key requisition number and item number); `app/orders` (`ws.orders`) becomes `app/requisitions` (`ws.requisitions`), routing targets `RequisitionList` and `RequisitionPage`, controller `ext/controller/RequisitionPage.controller.js`, annotations `srv/annotations/requisitions.cds`; `SupplierQualifications` and `SlpStates` become `SupplierQuestionnaires` and `QuestionnaireStates`; `ExceptionStatuses` becomes `ExceptionRequestStates`; `ReadinessStatuses` and `ReadinessResultTypes` become `QualificationStatuses` and `RequirementStates`; the rule version key becomes the text `YYYY-MM`; requirement code `ONSITE` becomes `CDM`; function `CYB` is named "Cyber". `test/readiness-service.test.js` becomes `test/requisitions.test.js` | S6 | approved | 2026-12-02 |
| D-036 | `app/requisitions` keeps the flexible column layout of `app/orders` with the page in full screen (`defaultTwoColumnLayoutType: MidColumnFullScreen`): list, then the page of one item at full width. A first attempt without the flexible column layout made SAP Fiori elements 1.136 request `sap/cards/ap/common/services/RetrieveCard.js` (design-time cards of the collaboration manager), which the local SAPUI5 build (D-021) does not contain: a failed request on every requisition page (PF-C12). Replaces D-024 | S6 | made | 2026-12-02 |
| D-037 | "Product groups covered" of a scope ("1 of 2") is positive when every product group is Ready or Exception confirmed, critical when any is Gap or Exception pending, neutral otherwise (for example only "Not checked"). It is a count, not a status of the supplier as a whole | S6 | approved | 2026-12-02 |
| D-038 | `EXC-1010` is seeded in the state "due for review". The check treats that state, and a confirmed request whose review date has passed, as not covering the requirement | S6 | approved | 2026-12-02 |
| D-039 | The shared custom UI stays in the UI5 library `ws.reuse` (`app/reuse`): fragments `AINotice` and `ActionConfirmation` and the handler `ws/reuse/ActionConfirmation.js` (moved from `app/orders`). The assistant fragments are retired. Keeps that part of D-006 | S6 | approved | 2026-12-02 |
| D-040 | Rule rows: the row "General, 3" for every product group of the workbook is stored with an empty product group; `ProductGroups.inWorkbook` says which groups it covers (Drone inspection services is not in the workbook). The volume "three to six per product group" counts the rows that name the group. A rule with the flag No* and no condition never applies. A rule with a proposal takes the final condition of the accepted or corrected proposal | S6 | approved | 2026-12-02 |
| D-041 | Until S9, saving a requisition item with the status Gap or Exception pending returns a message of type warning with the text of the warning; saving is never refused. Requisition items are changed, not created or deleted (carries D-025 over to the item); the warning above the content keeps the mechanism of D-023 | S6 | approved | 2026-12-02 |
| D-042 | Mock users: `ben` and `katrin` added; every user carries the attribute `operatingCompany` where the architecture names one; `jonas` no longer carries a function, because the approver directory decides who decides | S6 | approved | 2026-12-02 |

Approvals of 29 November 2026: the project owner confirmed version 2 of the brief and the demo script, including the positions C1 to C7, and the decisions D-001, D-003 and D-007 to D-011. The confirmation was given in the working session in which these documents were prepared, and was entered here on the owner's instruction.

## D-003

Context: the screens must render with the real SAPUI5 libraries, including SAP Fiori elements. Options: load from the SAP content delivery network (simple, needs internet during the demo), or serve SAPUI5 locally through the UI5 tooling (works offline, more set-up). Recommendation: content delivery network; revisit in S5 if the demo room has no reliable network.

## D-007

Context: the customer reviewed the solution documents and the prototype idea and stated that the scoring workspace is not what was asked for. The customer intent description (`docs/standards/procurement-ai-customer-intent.md`) is now the leading document. Consequence: `PROTOTYPE-ARCHITECTURE.md`, `DATA-SPEC.md`, the slice specifications S0 to S5, the required screens in `guardrails.json`, the routing targets in `ws-ui.config.json` and parts of `CLAUDE.md`, `.claude/rules/service.md` and the fidelity rules still describe version 1 and must be rewritten before slice S0 starts. Done on 29 November 2026.

## D-008

Context: the customer wants the warning where the award or purchase decision is taken: FUTURA Smart or SAP depending on a threshold, in the SAP back end at the latest; exceptions mostly concern a contract or purchase order; the customer's own status display is on the purchase requisition. Options: purchase requisition, purchase order, contract, FUTURA Smart. Recommendation: purchase order, because it covers both the warning and the exception and does not repeat the customer's own work on the requisition. FUTURA Smart cannot be shown without knowing its screens.

## D-010

Context: the inquiry arrives in Outlook and the customer asked to explore Outlook and its existing Copilot. Options: a simulated mailbox inside this prototype, or a separate demonstration in a real Outlook and Copilot Studio environment. Recommendation: simulated mailbox for the leadership demo, so that both work packages are shown in one place and no tenant is needed; the real channel is a topic of the proof of concept. The simulated mailbox must not imitate the look of Outlook.

## D-012

Context: question Q-002. D-003 loads SAPUI5 from the SAP content delivery network, but the UI fidelity check PF-C09 reports every script, style or font from another host as an error, and `allowedAssetHosts` in `ui-fidelity.config.json` is empty. Options: keep D-003 with a deviation that allows the SAPUI5 host, or serve SAPUI5 locally. The project owner chose local serving in the answer to Q-002 on 29 November 2026, with these conditions:

1. The exact 1.136.x patch is pinned in the `ui5.yaml` of every app; `cds-plugin-ui5` is pinned in `package-lock.json`, and the lockfile is committed with `package.json`.
2. Nothing is loaded from another host at run time and there is no fallback to the content delivery network. `allowedAssetHosts` stays empty.
3. One launchpad sandbox carries the tiles of all apps. If `app/launchpad.html` cannot get the SAPUI5 resources from the plugin, the sandbox is placed where it can; the location is recorded as a decision with status `made` and its URL is used in `ui-fidelity.config.json`.
4. If the plugin does not work with SAP Fiori elements and the sandbox after three attempts, Claude Code stops and raises it, and does not switch to the content delivery network.

Versions found on 29 November 2026: the latest 1.136 patch of the SAPUI5 libraries on npm is 1.136.25; the latest `cds-plugin-ui5` is 0.17.5. The versions actually installed are stated in the S0 handover.

Note of 30 November 2026 on D-012: version 1.136.25 named above exists only for single library packages. The UI5 tooling resolves the framework through `@sapui5/distribution-metadata`, whose latest 1.136 patch on npm is 1.136.24, and failed with "No matching version found for @sapui5/distribution-metadata@1.136.25". The pinned patch is therefore 1.136.24.

## D-014

Context: S0 asks that `npm start` runs the service "with live reload". `cds watch` injects its browser live-reload script from its own port (`http://[::1]:<port>/livereload.js`); the UI fidelity check reported it as PF-C09 "Style, script or font loaded from another host", and D-012 condition 2 keeps `allowedAssetHosts` empty. `cds watch` cannot serve the script from the service's own port. With `--livereload false` the service still restarts on every change of a model, service, data or app file; only the automatic refresh of an open browser tab is lost. If the project owner reads "live reload" as the browser refresh, this needs a different decision.
I approve this.

## D-015

Context: `cds-plugin-ui5` serves the SAPUI5 resources under the mount path of each UI5 app (`/orders/resources/`), not at the root. `app/launchpad.html` is served by CAP at the root and loads `orders/resources/sap-ui-core.js` and `orders/test-resources/sap/ushell/bootstrap/sandbox.js` from the same server, so condition 3 of D-012 is met at the requested URL. The other three apps are added to the same sandbox in S3 and S4 and load from the same SAPUI5 version. `sap-ui-core.js` cannot be inserted by script (it writes to the document while booting), so the script tags are static and `launchpad.js` holds the sandbox boot task until the i18n texts are loaded. The shell is placed with `sap/ushell/Container.createRendererInternal`, which replaces the deprecated `createRenderer` from 1.120 on; it is marked private in the API, and is what the SAP Fiori tools preview uses.

## D-020

Context: the visual review of S0 (V1) found the avatar "DU" (the sandbox default user "Default User") although the check signs in as `anna`. The sandbox takes the user from `services.Container.adapter.config` (`sap/ushell/adapters/local/ContainerAdapter.js`), and the launchpad page cannot see who signed in to the service. Options: fixed names per launchpad URL, or ask the service. The service is asked, so the shell shows whoever signed in. The function returns only the id and the names; it reads no data and changes nothing. Test: "returns the name of … as the current user" in `test/seed.test.js`.

## D-021

Context: DEF-001; the project owner asked in the review of S0 for a spike of at most three attempts to serve SAPUI5 1.136.24 locally with preload bundles, within the conditions of D-012. `cds-plugin-ui5` serves the SAPUI5 sources from npm as single files; there are no library preloads, so a first load makes about 2,000 requests.

Attempt 1: framework built with `ui5 build --all` and served from the build in front of the plugin. The library preloads worked (list 1.8 s, 101 requests), but the built `sap-ui-core.js` runs in preload mode and requests `Component-preload.js` of the app, which the plugin does not have (404); with component preload switched off, SAPUI5 requests `changes/flexibility-bundle.json` instead (404, by design in `sap/ui/fl/initial/_internal/connectors/StaticFileConnector.js`). Both are PF-C12 errors. Attempt 2 (this decision): the app is served from its own build as well, which has a real `Component-preload.js`; the build is renewed on the next request after a change of the app, so the served app is never older than its source.

Measured on 30 November 2026, cold browser, desktop:

| | Before (cds-plugin-ui5) | After (D-021) |
|---|---|---|
| List, first load | 32.7 s, 1,815 requests | 3.0 s, 93 requests |
| Order page 4500018731, first load | 28.1 s, 2,000 requests | 2.0 s, 105 requests |
| `npm run verify:ui` (1 screen, 2 viewports) | 72 s | 25 s |

Costs: the first `npm start` after `npm ci` builds SAPUI5 for about 4 minutes (240 s measured; 400 s with `npx ui5 build`); `gen/ui5` takes about 600 MB on disk (not committed, `gen/` is ignored). The versions stay pinned: SAPUI5 1.136.24 in `app/orders/ui5.yaml`, `@ui5/cli` 4.1.0 (with `@ui5/project`) in `package-lock.json`. Nothing is loaded from another host. `cds-plugin-ui5` 0.17.5 would be removed from `devDependencies`, so D-012 condition 1 ("pin cds-plugin-ui5") no longer applies; the other apps of S3 and S4 are served the same way. The tool version is not changed; the serving mechanism is, which is why this needs approval.

Status change of 30 November 2026: the project owner approved D-021 in the working session; entered by Claude Code on the owner's instruction. `cds-plugin-ui5` removed from `devDependencies` and `package-lock.json`.

## D-022

Context: architecture section 2.2 leaves open whether `ReadinessResults` is stored or computed on read. The list must filter and sort by qualification readiness (S1-07), which a value computed on read cannot do, and the order page must recalculate in the draft before save (rule "Recalculate"). Stored results in the draft tree give both. No seed file holds a result; the service determines all results after the seed data is loaded (test "no seed file holds a readiness result"). The texts in the user's language are computed on read; the history detail is based on the stored `detail` column rather than declared `virtual`, because CAP leaves a virtual element without a value out of the response and SAP Fiori elements then logs an error for the missing property.

## D-023

Context: architecture section 8 asks to prefer annotations or a custom header facet. There is no annotation that places a message above the content of the object page. The object page of SAP Fiori elements 1.136 has a message strip between the title and the content and a public `ExtensionAPI.showMessages` / `hideMessage` for it (checked in `sap/fe/templates/ObjectPage/ExtensionAPI` of 1.136); a custom header facet would place the text among the header fields. The strip uses the standard warning type; the text comes from the service, so the readiness check stays the only source.

## D-024

Context: architecture section 8 asks for the configuration of the flexible column layout. Tried on desktop (1440 px): `ThreeColumnsMidExpanded` leaves the requirement detail at a quarter of the width, where its action moves into an overflow menu; `limitFCLToTwoColumns` shows the detail in full screen without the order. With `ThreeColumnsEndExpanded` the order keeps a quarter of the width, its readiness table shows its columns under each row (all six columns have high importance), and the detail has half the width. A direct link to the third level opens as `ThreeColumnsMidExpanded` (behaviour of SAP Fiori elements); the screen `order-requirement` is therefore reached as in step A4, by selecting the row.

Update of 30 November 2026 on D-024: by the answer to Q-004 (option 2), the three-column layout is `ThreeColumnsMidExpanded` (order half the width, detail a quarter). "Open in SAP Ariba (simulated)" is an inline action in the form "State for This Supplier"; in the readiness table only Requirement and Result have high importance. What remains is recorded in DEF-002.

## D-006

Spike of 1 December 2026 (S2). Question 1: how the assistant pane sits beside the SAP Fiori elements object page of the order (PF-13, PF-14, PF-C14: on the right, not wider than 45 %, collapsible and reopened from the page header, prompt input at the bottom). Question 2: where custom UI used by two apps lives. Checked in the SAPUI5 1.136 sources served by this service and in the SAP Fiori elements documentation.

| Option | What it is | Finding |
|---|---|---|
| A | A pane of the launchpad shell | `sap.ushell.services.FrameBoundExtension.getSidePane` is public (since 1.124) but places the pane on the **left** (`setLeftPaneVisibility`); the floating container that can dock on the right is `@private` (`Renderer.setFloatingContainerContent`). Not built: left side contradicts PF-13; private API is not used |
| B | Side content of the object page (`ExtensionAPI.showSideContent`) | Public, but the side content belongs to one subsection (`DynamicSideContent` of a custom subsection): it scrolls with the page and is not beside the whole order. Not built: does not meet PF-13/PF-14 |
| C | Custom page with the order rebuilt from building blocks and the pane beside it (architecture fallback) | Not built: the object page template (header, anchor bar, draft, side effects, the warning strip of D-023) would be rebuilt by hand; large and against "let SAP's code draw the screens" |
| D | The pane as a custom page (`sap.fe.core.fpm`) in the end column of the existing flexible column layout | **Built** (spike code on the slice branch): route `PurchaseOrders({key})/assistant` with the targets list, order, `AssistantPage`; header action "Assistant" of the order (`content.header.actions`, public `routing.navigateToRoute`); collapse button back to the order route. Measured with `ThreeColumnsMidExpanded` (Q-004): pane on the right, 351 px of 1,440 (24 %) on desktop, 326 px of 1,024 (32 %) on tablet; prompt input fully visible at the bottom; collapse gives `TwoColumnsMidExpanded`; no new console errors. Screenshots `gen/spike-desktop.png`, `gen/spike-tablet.png` (not committed) |

Consequences of D:
- The pane and the requirement detail of S1 share the end column: selecting a requirement replaces the pane and opening the pane replaces the detail. The conversation is stored per order and user (`AssistantMessages`), so it is shown again when the pane is reopened (S2-03). DEF-002 is not made worse: the order keeps half the width in both cases.
- After Confirm the pane tells the order page through `sap/ui/core/EventBus`; the controller extension of the order page refreshes the readiness section with the public `ExtensionAPI.refresh` of the object page, so the row shows "Exception requested" without a reload by the user.
- Only custom code: the view and controller of the pane, the header action handler, and the pane layout CSS within the 80 declarations. No custom routing code: the route and target are manifest configuration.
- For S4 the mailbox would use the same mechanism: a flexible column layout with the message in the middle column and the assistant panel in the end column. Architecture section 6 says the mailbox "navigates from list to page"; this is therefore a change of the screen structure of `ws.mailbox`, part of this decision.

Question 2, shared custom UI. Options: (1) a UI5 library `ws.reuse` in `app/reuse` with XML fragments (AI notice, insight card, action confirmation, result card) and their i18n texts, built and served by `srv/ui5-serving.js` like the apps and declared as a dependency in the manifests; (2) a reusable UI5 component for the conversation; (3) fragments inside `ws.orders`, loaded by `ws.mailbox` from there. (3) makes one app depend on the other; (2) is more than is shared (the mailbox panel is not a conversation, architecture section 5). Recommendation (1), fragments only and no custom control types, which also keeps within six project control types per screen (PF-03). Not built in the spike: whether the build of a library project works in `srv/ui5-serving.js` is **not verified**; it is checked first when D-006 is approved.

Recommendation: option D for the pane, option (1) for the shared UI.

## D-026

Context: architecture section 2.2 lists the fields of `AssistantMessages` and `PreparedActions`. An action card in the conversation must show its own prepared request, also after it was confirmed or cancelled, and S2-04 requires that `confirmAction` by another user than the one who asked is refused; `actingPerson` holds a display name. Alternative without new fields: find the prepared action by order and user and compare display names; fragile. The project owner approved the two additions on 1 December 2026.

## Re-baseline v3 (2026-12-02)

The customer corrected the understanding of its intent: the first work package starts at supplier registration and qualification, not at the purchase order. Version 3 of the brief, the demo script, the prototype architecture and the data specification follow the customer intent description v0.3.3, the solution architecture v0.5.3, the user journeys v0.4.2 and the UI design standards v0.3.1. Slices S0 and S1 stay accepted as built; slices S2 to S5 are closed without acceptance; slices S6 to S12 replace them. docs/control/REBASELINE-V3.md describes what is kept and what is retired. The rows D-027, D-028, D-029, D-030, D-031, D-032, D-033 were written by `scripts/rebaseline.mjs`, run by the project owner, who approved them with the option `--approve`.

## D-034 to D-042 (slice S6)

Context: the inventory of slice S6, approved by the project owner with the plan on 2 December 2026, together with the choices proposed in point 7 of the plan.

D-034. Options: (1) compute on read only (virtual fields): no filter or sort on a status in SAP Fiori elements, because CAP cannot filter virtual elements; (2) store, written when an input changes: a change made outside a service operation (a test, a later slice that forgets a trigger) or the passing of a review date leaves a stale value; (3) store and recompute before each read. Chosen (3): 18 scopes and 18 items are checked in a few milliseconds.

D-040. The data specification fixes "General, 3" for every product group of the workbook and also asks for unique rows per tab, so the row is one rule with an empty product group. "At least 40 rules per version" and "three to six per product group" can only both hold if the row of the General tab is not counted per group.
