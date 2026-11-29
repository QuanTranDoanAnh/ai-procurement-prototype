# Defect log

Everything that is wrong and not fixed in the same step. Found by a gate, by the visual review, by the project owner or by Claude Code.

Status values: `open`, `fixed` (with the commit), `deferred` (project owner only, with the reason), `rejected` (not a defect, with the reason).

To add a defect, append a row. Put steps to reproduce and what was tried in a section with the same ID below the table.

| ID | Title | Slice | Found by | Status | Date |
|---|---|---|---|---|---|
| DEF-001 | First load of the launchpad and the order page is slow: about 2,000 requests and about 30 s until the order page shows its content | S0 | Claude Code | deferred | 2026-11-30 |

## DEF-001

Observed: `http://localhost:4004/launchpad.html#PurchaseOrder-manage&/PurchaseOrders(orderNumber='4500018731',IsActiveEntity=true)`, headless Chromium, signed in as `anna`: the order page showed its content after 30.2 s and 1,995 requests. The list report alone renders within the 60 s limit of the UI check. Each request is answered in about 10 to 15 ms; the time goes into the number of requests.

Cause: SAPUI5 is served from the npm framework packages by the UI5 tooling (D-012). These contain the single modules but no library preload bundles, so every module is loaded on its own. The request `sap/ushell/preload-bundles/homepage-af-dep.js` answers 404 for the same reason; the shell then loads the modules one by one.

Not tried yet. Options for slice S5 (demo hardening): build the SAPUI5 bundles locally with the UI5 tooling (`ui5 build` with framework bundles, served from the same host), or warm the browser cache before the demo. The project owner decides when this is scheduled. It does not block an S0 acceptance criterion.

Status change of 30 November 2026: the project owner deferred DEF-001 to slice S5 (performance of the first load; the bundling of SAPUI5 is decided in S5, once all four apps exist). Entered by Claude Code on the owner's instruction in the working session.
