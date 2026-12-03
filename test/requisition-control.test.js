// Slice S9: the second control at the purchase requisition, tested through the service without the
// UI (architecture 4.3; D-050 to D-053). Acceptance criteria S9-02 to S9-11 and the conditions of the
// plan approval. The tests run in order on one service.
import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST, PATCH } = cds.test(root);
const as = (username, headers = {}) => ({ auth: { username, password: "" }, headers });
const anna = as("anna");
const R = "/odata/v4/readiness";
const NS = "ws.procurement";
const itemUrl = (r, i = 10, active = true) => `${R}/PurchaseRequisitionItems(requisitionNumber='${r}',itemNumber=${i},IsActiveEntity=${active})`;
const messages = (r) => JSON.parse(r.headers["sap-messages"] ?? "[]");
const edit = (r, i = 10) => POST(`${itemUrl(r, i)}/ReadinessService.draftEdit`, { PreserveChanges: true }, anna);
const save = (r, i = 10, headers = {}) => POST(`${itemUrl(r, i, false)}/ReadinessService.draftActivate`, {}, as("anna", headers));
const failed = (promise) => promise.then(() => null, (e) => e.response);
const row = (r, i = 10) => cds.ql.SELECT.one.from(`${NS}.PurchaseRequisitionItems`).where({ requisitionNumber: r, itemNumber: i });
const Drafts = () => cds.entities("ReadinessService").PurchaseRequisitionItems.drafts;
const draftRow = (r, i = 10) => cds.ql.SELECT.one.from(Drafts()).where({ requisitionNumber: r, itemNumber: i });
const justifications = (r, i = 10) =>
  cds.ql.SELECT.from(`${NS}.RequisitionJustifications`).where({ requisitionNumber: r, itemNumber: i }).orderBy("time");
const history = (r, i = 10) => cds.ql.SELECT.from(`${NS}.HistoryEntries`).where({ objectType: "RequisitionItem", objectKey: `${r}/${i}` }).orderBy("time");
const requestCount = async () => (await cds.ql.SELECT.from(`${NS}.ExceptionRequests`)).length;

async function read(r, i = 10, active = true) {
  const { data } = await GET(`${itemUrl(r, i, active)}?$select=status_code,criticality,warningText,reasonText,justification,justificationNote`, anna);
  return data;
}

describe("S9-02 one check for the readiness view and the requisition", () => {
  it("for the same supplier, product group and operating company, the states agree where no item data is involved", async () => {
    const { checkItem } = await import("../srv/readiness/store.js");
    const item = await row("10004512");
    const result = await checkItem(item);
    const { data } = await GET(`${R}/SupplierScopes('SCP-0001')/requirements?$filter=productGroup_code eq 'INSTALL'&$select=requirement_code,state_code`, anna);
    const view = new Map(data.value.map((r) => [r.requirement_code, r.state_code]));
    const independent = result.requirements.filter((r) => !r.because || r.because.conditionType === "countryIs");
    assert.ok(independent.length >= 5);
    for (const r of independent) assert.equal(r.state, view.get(r.requirement), r.requirement);
  });
});

describe("S9-04, S9-06 saving with a gap (D-050)", () => {
  it("without a justification the save is refused with a warning at the field, and the draft is kept", async () => {
    const savedBefore = (await row("10004512")).savedAt;
    await edit("10004512");
    const res = await failed(save("10004512"));
    assert.equal(res.status, 400);
    assert.equal(res.data.error["@Common.numericSeverity"], 3, "a warning, never an error");
    assert.equal(res.data.error.target, "in/justification");
    assert.match(res.data.error.message, /justification is needed/);
    assert.ok(await draftRow("10004512"), "the draft is kept");
    assert.equal((await row("10004512")).savedAt, savedBefore, "nothing was saved");
  });

  it("the field is labelled as a justification and its note says it is recorded with the name and is not an exception", async () => {
    const d = await read("10004512", 10, false);
    assert.equal(d.justificationNote, "The justification is recorded with your name, the time, the status and the rule version. It is not an exception and does not change the status of the supplier.");
  });

  it("with a justification the item is saved and user, time, text, status and rule version are recorded", async () => {
    const before = await requestCount();
    const text = "Line restart on Monday needs the part; the HSE questionnaire was sent to the supplier today.";
    await PATCH(itemUrl("10004512", 10, false), { justification: text }, anna);
    const res = await save("10004512");
    assert.equal(res.status, 200);
    assert.ok(messages(res).every((m) => m.numericSeverity < 3), "a success message, no warning or error");
    const [j] = await justifications("10004512");
    assert.deepEqual([j.user, j.text, j.status_code, j.ruleVersion, j.stillApplies], ["Anna Becker", text, "GAP", "2026-12", true]);
    assert.ok(j.time);
    assert.equal(await requestCount(), before, "a justification creates no exception request");
    const events = (await history("10004512")).map((h) => h.event_code);
    assert.ok(events.includes("JUSTIFICATION_RECORDED"));
  });

  it("S9-06: a justification changes no state; a second requisition for the same supplier and material group warns again", async () => {
    assert.equal((await read("10004512")).status_code, "GAP");
    const { data } = await GET(`${R}/SupplierScopes('SCP-0001')?$select=ID&$expand=productGroups($select=productGroup_code,status_code)`, anna);
    assert.equal(data.productGroups.find((g) => g.productGroup_code === "INSTALL").status_code, "GAP");
    await edit("10004533");
    await PATCH(itemUrl("10004533", 10, false), { supplier_supplierNumber: "100482" }, anna);
    const d = await read("10004533", 10, false);
    assert.equal(d.status_code, "GAP");
    assert.match(d.warningText, /^For On-site installation services, 2 of 5 requirements are not covered/);
    await cds.ql.DELETE.from(Drafts()).where({ requisitionNumber: "10004533", itemNumber: 10 });
  });
});

describe("S9-05 saving with a pending exception, and without a gap (D-051)", () => {
  it("the strict save of 10004536 asks to continue with reference to EXC-1007; no text is needed", async () => {
    await edit("10004536");
    const res = await failed(save("10004536", 10, { Prefer: "handling=strict" }));
    assert.equal(res.status, 412);
    assert.equal(res.headers["preference-applied"], "handling=strict");
    const detail = res.data.error.details?.[0];
    assert.equal(detail?.["@Common.numericSeverity"] ?? detail?.numericSeverity, 3);
    assert.match(detail.message, /pending request EXC-1007\. Saving continues the purchase with reference to this request/);
    assert.ok(await draftRow("10004536"), "the draft is kept until the user continues");
  });

  it("continuing saves the item and records the reference to the request, without a text", async () => {
    const res = await save("10004536");
    assert.equal(res.status, 200);
    assert.match(messages(res)[0].message, /saved with reference to request EXC-1007/);
    const [j] = await justifications("10004536");
    assert.deepEqual([j.request_requestNumber, j.text, j.status_code, j.user], ["EXC-1007", null, "EXCEPTION_PENDING", "Anna Becker"]);
    const { data } = await GET(`${itemUrl("10004536")}/history?$filter=event_code eq 'JUSTIFICATION_RECORDED'&$select=detailText`, anna);
    assert.equal(data.value[0].detailText, "Continued with reference to request EXC-1007");
  });

  for (const [r, s] of [["10004521", "READY"], ["10004525", "EXCEPTION_CONFIRMED"], ["10004530", "NOT_CHECKED"]]) {
    it(`${r} (${s}) saves without asking anything and without a justification`, async () => {
      await edit(r);
      const res = await save(r, 10, { Prefer: "handling=strict" });
      assert.equal(res.status, 200);
      assert.ok(messages(res).every((m) => m.numericSeverity < 3));
      assert.equal((await row(r)).status_code, s);
      assert.deepEqual(await justifications(r), []);
    });
  }
});

describe("S9-03 never an error, never the negative state", () => {
  it("no item has the negative state, and no read returns a message of type error", async () => {
    const res = await GET(`${R}/PurchaseRequisitionItems?$filter=IsActiveEntity eq true&$select=requisitionNumber,itemNumber,status_code,criticality,warningText`, anna);
    assert.ok(res.data.value.length >= 18);
    assert.ok(res.data.value.every((i) => i.criticality !== 1), "no status with the negative state");
    assert.ok(messages(res).every((m) => m.numericSeverity < 4));
  });
});

describe("S9-07 a requirement that applies because of the item", () => {
  it("10004518 at EUR 62,400 needs Quality management evidence and says why; at EUR 40,000 it does not", async () => {
    const d = await read("10004518");
    assert.equal(d.status_code, "GAP");
    assert.match(d.warningText, /Quality management evidence \(Missing, applies because the value of the item is EUR 50,000 or more\)/);
    await edit("10004518");
    await PATCH(itemUrl("10004518", 10, false), { value: 40000 }, anna);
    const lower = await read("10004518", 10, false);
    assert.deepEqual([lower.status_code, lower.warningText], ["READY", null]);
    await cds.ql.DELETE.from(Drafts()).where({ requisitionNumber: "10004518", itemNumber: 10 });
  });
});

describe("S9-08 the check does not answer (D-053)", () => {
  const broken = { ruleVersion_version: "2026-12", tab_code: "QUAL", workbookRow: 990, productGroup_code: "STEEL", requirement_code: "QMEVID", flag_code: "NO_STAR", conditionType_code: "PLANT_SIZE", conditionValue: "large" };
  after(() => cds.ql.DELETE.from(`${NS}.QualificationRules`).where({ tab_code: "QUAL", workbookRow: 990 }));

  it("a rule the check cannot evaluate: the item is saved as Not checked, with the event in its history", async () => {
    await cds.ql.INSERT.into(`${NS}.QualificationRules`).entries(broken);
    await edit("10004518");
    const res = await save("10004518");
    assert.equal(res.status, 200);
    assert.ok(messages(res).every((m) => m.numericSeverity < 3));
    const saved = await row("10004518");
    assert.deepEqual([saved.status_code, saved.checkFailed], ["NOT_CHECKED", true]);
    const events = await history("10004518");
    assert.match(events.find((h) => h.event_code === "CHECK_FAILED").detail, /condition type "PLANT_SIZE" cannot be evaluated/);
    assert.match((await read("10004518")).reasonText, /could not evaluate a rule\. The item is not checked; nothing is asked for\. Last result: /);
  });

  it("the readiness view shows that product group as Not checked with the reason, and the other one as before", async () => {
    const { data } = await GET(`${R}/SupplierScopes('SCP-0001')?$select=ID&$expand=productGroups($select=productGroup_code,status_code,reasonText)`, anna);
    const steel = data.productGroups.find((g) => g.productGroup_code === "STEEL");
    assert.equal(steel.status_code, "NOT_CHECKED");
    assert.equal(steel.reasonText, "A rule of rule version 2026-12 for Steel components could not be evaluated. The product group is not checked.");
    assert.equal(data.productGroups.find((g) => g.productGroup_code === "INSTALL").status_code, "GAP");
    await cds.ql.DELETE.from(`${NS}.QualificationRules`).where({ tab_code: "QUAL", workbookRow: 990 });
  });

  it("a check that exceeds its time limit (setting readinessCheck.timeLimitMs): saved as Not checked, with the event in its history", async () => {
    const setting = cds.env.readinessCheck.timeLimitMs;
    cds.env.readinessCheck.timeLimitMs = 0;
    try {
      await edit("10004521");
      const res = await save("10004521");
      assert.equal(res.status, 200);
      assert.equal((await row("10004521")).status_code, "NOT_CHECKED");
      const events = await history("10004521");
      assert.match(events.filter((h) => h.event_code === "CHECK_FAILED").at(-1).detail, /exceeded its time limit of 0 ms/);
    } finally {
      cds.env.readinessCheck.timeLimitMs = setting;
    }
    assert.equal((await read("10004521")).status_code, "READY", "with the normal time limit the next check answers");
  });
});

describe("S9-09 supplier or material group changed after a justification", () => {
  it("changing the supplier of 10004512 clears the justification in the draft and runs a new check", async () => {
    await edit("10004512");
    await PATCH(itemUrl("10004512", 10, false), { supplier_supplierNumber: "100533" }, anna);
    const d = await draftRow("10004512");
    assert.equal(d.justification, null);
    assert.equal(d.supplier_supplierNumber, "100533");
  });

  it("saving marks the earlier justification as no longer applying and keeps it in the history", async () => {
    const d = await read("10004512", 10, false);
    if (d.status_code === "GAP") await PATCH(itemUrl("10004512", 10, false), { justification: "Alpenblick installs the part with its own team." }, anna);
    const res = await save("10004512");
    assert.equal(res.status, 200);
    const all = await justifications("10004512");
    assert.equal(all[0].stillApplies, false, "the justification of the earlier supplier");
    const events = (await history("10004512")).map((h) => h.event_code);
    assert.ok(events.includes("JUSTIFICATION_NO_LONGER_APPLIES"));
    assert.ok(events.filter((e) => e === "JUSTIFICATION_RECORDED").length >= 1);
  });

  it("a saved item whose justification no longer applies has an empty justification field", async () => {
    await edit("10004512");
    await PATCH(itemUrl("10004512", 10, false), { supplier_supplierNumber: "100482", materialGroup_code: "STEEL", itemKind_code: "MATERIAL", performedOnSite: false }, anna);
    const res = await save("10004512");
    assert.equal(res.status, 200);
    const saved = await row("10004512");
    assert.deepEqual([saved.status_code, saved.justification], ["READY", null]);
    assert.ok((await justifications("10004512")).every((j) => j.stillApplies === false));
  });
});

describe("S9-10 the existing status display", () => {
  it("is read from the supplier and never changed by the check; the warning says what this purchase needs in addition", async () => {
    const supplier = await cds.ql.SELECT.one.from(`${NS}.Suppliers`).where({ supplierNumber: "100482" });
    assert.equal(supplier.qualificationStatus_code, "QUALIFIED");
    assert.match((await read("10004518")).warningText ?? "", /The existing status "Qualified" covers the central questionnaires/);
  });
});

describe("S9-11, D-052 the way to the readiness view", () => {
  const target = (r, forException) => POST(`${itemUrl(r)}/ReadinessService.readinessTarget`, { forException }, anna);

  it("for 10004536: the scope of the supplier and operating company and the product group; no requirement while the only one is pending", async () => {
    const { data } = await target("10004536", true);
    assert.deepEqual([data.scope, data.productGroup, data.requirement], ["SCP-0010", "INSTALL", null]);
  });

  it("for an item with a gap, the first requirement of the warning without an open request", async () => {
    await cds.ql.UPDATE(`${NS}.PurchaseRequisitionItems`).set({ materialGroup_code: "INSTALL", itemKind_code: "SERVICE", performedOnSite: true }).where({ requisitionNumber: "10004512", itemNumber: 10 });
    const { data } = await target("10004512", true);
    assert.deepEqual([data.scope, data.productGroup, data.requirement], ["SCP-0001", "INSTALL", "HSEQ"]);
    const item = await row("10004512");
    assert.deepEqual([item.readinessScope, item.exceptionTarget], ["SCP-0001", "HSEQ"], "recalculated with the check");
  });

  it("a product group that the scope does not have is added under the rule 'add a product group', then the target is returned", async () => {
    await cds.ql.UPDATE(`${NS}.PurchaseRequisitionItems`).set({ supplier_supplierNumber: "100517", materialGroup_code: "PACK" }).where({ requisitionNumber: "10004533", itemNumber: 10 });
    const { data } = await target("10004533", false);
    assert.deepEqual([data.scope, data.productGroup], ["SCP-0003", "PACK"]);
    const groups = await cds.ql.SELECT.from(`${NS}.ScopeProductGroups`).where({ scope_ID: "SCP-0003" });
    assert.ok(groups.some((g) => g.productGroup_code === "PACK" && g.status_code));
    const added = await cds.ql.SELECT.one.from(`${NS}.HistoryEntries`).where({ objectType: "SupplierScope", objectKey: "SCP-0003", event_code: "PRODUCT_GROUP_ADDED" });
    assert.deepEqual([added.person, added.detail], ["Anna Becker", "PACK"]);
  });

  it("a supplier without a scope for the operating company gets one; no dead link", async () => {
    await cds.ql.UPDATE(`${NS}.PurchaseRequisitionItems`).set({ supplier_supplierNumber: "100482", operatingCompany_code: "OPCO_B", materialGroup_code: "STEEL" }).where({ requisitionNumber: "10004533", itemNumber: 10 });
    const { data } = await target("10004533", false);
    assert.match(data.scope, /^SCP-00\d\d$/);
    const scope = await cds.ql.SELECT.one.from(`${NS}.SupplierScopes`).where({ ID: data.scope });
    assert.deepEqual([scope.supplier_supplierNumber, scope.operatingCompany_code], ["100482", "OPCO_B"]);
    const { data: page } = await GET(`${R}/SupplierScopes('${data.scope}')?$select=ID,titleText&$expand=productGroups($select=productGroup_code,status_code)`, anna);
    assert.equal(page.titleText, "Nordwind Metall GmbH");
    assert.deepEqual(page.productGroups.map((g) => g.productGroup_code), ["STEEL"]);
  });

  it("an item without a supplier has no readiness view", async () => {
    await cds.ql.UPDATE(`${NS}.PurchaseRequisitionItems`).set({ supplier_supplierNumber: null }).where({ requisitionNumber: "10004533", itemNumber: 10 });
    const res = await failed(target("10004533", false));
    assert.equal(res.status, 409);
  });
});

describe("S9-13 texts in German", () => {
  it("the warning and the note exist in German", async () => {
    const { data } = await GET(`${itemUrl("10004518")}?$select=warningText,justificationNote`, as("anna", { "Accept-Language": "de" }));
    assert.match(data.justificationNote, /^Die Begründung wird mit Ihrem Namen/);
  });
});
