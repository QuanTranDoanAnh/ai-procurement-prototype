// Tests of the requisition through OData, without the UI: S6-13 and the rules of the architecture
// document, section 4.3, that slice S6 builds (when the check runs, never an error, save with a
// warning, history). Converted from the service tests of slices S0 and S1 (S6-14).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST, PATCH, DELETE } = cds.test(root);
const as = (username, headers = {}) => ({ auth: { username, password: "" }, headers });
const anna = as("anna");
const NS = "ws.procurement";
const itemUrl = (r, i = 10, active = true) => `/odata/v4/readiness/PurchaseRequisitionItems(requisitionNumber='${r}',itemNumber=${i},IsActiveEntity=${active})`;
const status = (p) => p.then((r) => r.status, (e) => e.response?.status ?? e.status);
const messages = (r) => JSON.parse(r.headers["sap-messages"] ?? "[]");

async function read(r, i = 10, active = true, headers = {}) {
  const { data } = await GET(`${itemUrl(r, i, active)}?$select=status_code,criticality,warningText,reasonText,ruleVersion,functionsText`, as("anna", headers));
  return data;
}

const edit = (r, i = 10, user = anna) => POST(`${itemUrl(r, i)}/ReadinessService.draftEdit`, { PreserveChanges: true }, user);
const save = (r, i = 10) => POST(`${itemUrl(r, i, false)}/ReadinessService.draftActivate`, {}, anna);
const discard = (r, i = 10) => DELETE(itemUrl(r, i, false), anna);

describe("S6-13 the warning of the requisition", () => {
  it("10004512, item 10: Gap in the critical state, a warning that names the material group and the two requirements not covered", async () => {
    const r = await read("10004512");
    assert.deepEqual([r.status_code, r.criticality, r.ruleVersion], ["GAP", 2, "2026-12"]);
    assert.equal(
      r.warningText,
      "For On-site installation services, 2 of 5 requirements are not covered: HSE questionnaire for work on site (Missing); OT access questionnaire (Missing). The requisition can be saved." +
        // S9: what is needed to continue, and what the existing status covers (S9-10)
        " To continue, enter a justification; it is recorded with your name." +
        ' The existing status "Qualified" covers the central questionnaires; this purchase needs the requirements above in addition.',
    );
  });

  it("10004512 in German", async () => {
    const r = await read("10004512", 10, true, { "Accept-Language": "de" });
    assert.match(r.warningText, /^Für Montageleistungen vor Ort sind 2 von 5 Anforderungen nicht abgedeckt: HSE-Fragebogen für Arbeiten vor Ort \(Fehlt\); Fragebogen OT-Zugang \(Fehlt\)\./);
  });

  it("names the functions with signed-off rules and those not covered yet (position C6)", async () => {
    assert.equal(
      (await read("10004512")).functionsText,
      "Signed-off rules of Procurement, Quality, Human Rights, HSE, OT. Not covered yet: Cyber, Data Protection.",
    );
  });

  it("10004521, item 10: Ready, no warning", async () => {
    const r = await read("10004521");
    assert.deepEqual([r.status_code, r.criticality, r.warningText], ["READY", 3, null]);
  });

  it("10004518: names why Quality management evidence applies", async () => {
    assert.match((await read("10004518")).warningText, /Quality management evidence \(Missing, applies because the value of the item is EUR 50,000 or more\)/);
  });

  it("10004536: names the pending request", async () => {
    const r = await read("10004536");
    assert.equal(r.status_code, "EXCEPTION_PENDING");
    assert.match(r.warningText, /OT access questionnaire \(Exception pending with OT, request EXC-1007\)/);
    assert.match(r.warningText, /To continue, confirm on saving that the purchase continues with reference to request EXC-1007; no text is needed\./);
  });

  it("10004530: Not checked with its reason, no warning", async () => {
    const r = await read("10004530");
    assert.deepEqual([r.status_code, r.criticality, r.warningText], ["NOT_CHECKED", 0, null]);
    assert.equal(r.reasonText, "No signed-off rule of rule version 2026-12 covers Drone inspection services.");
  });

  it("10004533: an item without a supplier is not checked and shows no status and no message", async () => {
    const r = await read("10004533");
    assert.deepEqual([r.status_code, r.criticality, r.warningText, r.reasonText], [null, null, null, null]);
  });

  // S9 (D-050) replaces the save with a warning of D-041: a gap needs a justification
  it("saving 10004512 without a justification is refused with a warning, never an error; with one it saves, with the history", async () => {
    await edit("10004512");
    const refused = await save("10004512").then(
      () => null,
      (e) => e.response,
    );
    assert.equal(refused.status, 400);
    assert.equal(refused.data.error["@Common.numericSeverity"], 3, "a warning, not an error");
    assert.equal(refused.data.error.target, "in/justification");
    assert.equal((await read("10004512", 10, false)).status_code, "GAP", "the draft is kept");
    await PATCH(itemUrl("10004512", 10, false), { justification: "Replacement part needed for the line restart; the HSE questionnaire is in progress." }, anna);
    const saved = await save("10004512");
    assert.equal(saved.status, 200);
    assert.ok(messages(saved).every((m) => m.numericSeverity < 4), "no message of type error");
    const { data } = await GET(`${itemUrl("10004512")}/history?$orderby=time desc&$select=event_code,person,detailText`, anna);
    assert.deepEqual(data.value.slice(0, 3).map((h) => h.event_code).sort(), ["JUSTIFICATION_RECORDED", "SAVED", "WARNING_SHOWN"]);
    assert.equal(data.value.find((h) => h.event_code === "SAVED").person, "Anna Becker");
    assert.equal(data.value.find((h) => h.event_code === "CHECK_RUN").detailText, "Gap, rule version 2026-12");
  });

  it("saving 10004521 returns no warning", async () => {
    await edit("10004521");
    const saved = await save("10004521");
    assert.equal(saved.status, 200);
    assert.ok(!messages(saved).some((m) => m.numericSeverity >= 3));
  });
});

describe("4.3 the check runs when an input of the item changes", () => {
  it("the value of 10004518 below EUR 50,000 removes the warning in the draft; discarding keeps the item", async () => {
    await edit("10004518");
    assert.equal((await read("10004518", 10, false)).status_code, "GAP");
    await PATCH(itemUrl("10004518", 10, false), { value: 40000 }, anna);
    const draft = await read("10004518", 10, false);
    assert.deepEqual([draft.status_code, draft.warningText], ["READY", null]);
    await discard("10004518");
    assert.equal((await read("10004518")).status_code, "GAP");
  });

  it("entering a supplier on 10004533 runs the check", async () => {
    await edit("10004533");
    await PATCH(itemUrl("10004533", 10, false), { supplier_supplierNumber: "100482" }, anna);
    assert.equal((await read("10004533", 10, false)).status_code, "GAP");
    await discard("10004533");
  });

  it("changing the material group changes the status", async () => {
    await edit("10004512");
    await PATCH(itemUrl("10004512", 10, false), { materialGroup_code: "STEEL", itemKind_code: "MATERIAL", performedOnSite: false }, anna);
    assert.equal((await read("10004512", 10, false)).status_code, "READY");
    await discard("10004512");
  });
});

describe("One source: every status follows the data of the check", () => {
  it("follows a changed questionnaire state in SAP Ariba SLP", async () => {
    await cds.ql.UPDATE(`${NS}.SupplierQuestionnaires`).set({ state_code: "SENT" }).where({ supplier_supplierNumber: "100533", requirement_code: "OTACC" });
    assert.equal((await read("10004521")).status_code, "GAP");
    await cds.ql.UPDATE(`${NS}.SupplierQuestionnaires`).set({ state_code: "APPROVED" }).where({ supplier_supplierNumber: "100533", requirement_code: "OTACC" });
    assert.equal((await read("10004521")).status_code, "READY");
  });

  it("follows a changed request in the register", async () => {
    await cds.ql.UPDATE(`${NS}.ExceptionRequests`).set({ state_code: "REJECTED" }).where({ requestNumber: "EXC-1005" });
    assert.equal((await read("10004525")).status_code, "GAP");
    await cds.ql.UPDATE(`${NS}.ExceptionRequests`).set({ state_code: "CONFIRMED" }).where({ requestNumber: "EXC-1005" });
    assert.equal((await read("10004525")).status_code, "EXCEPTION_CONFIRMED");
  });

  it("follows a tab that is no longer signed off", async () => {
    const where = { ruleVersion_version: "2026-12", tab_code: "HSE" };
    await cds.ql.UPDATE(`${NS}.TabReviews`).set({ state_code: "IN_REVIEW" }).where(where);
    assert.equal((await read("10004525")).status_code, "READY");
    await cds.ql.UPDATE(`${NS}.TabReviews`).set({ state_code: "SIGNED_OFF" }).where(where);
  });
});

describe("Requisition items are changed, not created or deleted (D-041)", () => {
  it("refuses to create an item", async () => {
    assert.equal(await status(POST("/odata/v4/readiness/PurchaseRequisitionItems", { requisitionNumber: "10004599", itemNumber: 10 }, anna)), 405);
  });

  it("refuses to delete an item", async () => {
    assert.equal(await status(DELETE(itemUrl("10004521"), anna)), 405);
  });

  it("refuses to change a requisition for a user without the role Purchaser", async () => {
    assert.equal(await status(edit("10004521", 10, as("jonas"))), 403);
  });
});

describe("History of the start (DATA-SPEC section 6)", () => {
  it("every scope has a check run with the status of each product group", async () => {
    const { data } = await GET("/odata/v4/readiness/HistoryEntries?$filter=objectType eq 'SupplierScope' and event_code eq 'CHECK_RUN'&$select=objectKey,detailText", anna);
    assert.equal(data.value.length, 18);
    assert.equal(data.value.find((h) => h.objectKey === "SCP-0001").detailText, "On-site installation services: Gap, Steel components: Ready; rule version 2026-12");
  });

  it("every requisition item with a supplier has a check run; the four saved with a gap have their justification", async () => {
    const { data } = await GET("/odata/v4/readiness/HistoryEntries?$filter=objectType eq 'RequisitionItem'&$select=objectKey,event_code", anna);
    const checked = new Set(data.value.filter((h) => h.event_code === "CHECK_RUN").map((h) => h.objectKey));
    assert.ok(checked.size >= 17);
    assert.ok(!checked.has("10004533/10"));
    // 10004512 is saved with a justification by an earlier test of this file; the seed has the other four
    const justified = data.value.filter((h) => h.event_code === "JUSTIFICATION_RECORDED" && h.objectKey !== "10004512/10").map((h) => h.objectKey).sort();
    assert.deepEqual(justified, ["10004503/20", "10004516/10", "10004520/10", "10004539/20"]);
  });
});
