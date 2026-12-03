// Slice S7: the readiness view and SAP Ariba SLP (simulated), tested through the services without
// the UI. Demo steps A2 and A5 to A10; acceptance criteria S7-02, S7-05, S7-06, S7-08, S7-09.
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST } = cds.test(root);
const anna = { auth: { username: "anna", password: "" } };
const jonas = { auth: { username: "jonas", password: "" } };
const R = "/odata/v4/readiness";
const S = "/odata/v4/slp";
const DB = "ws.procurement";

async function scope(ID, user = anna) {
  const { data } = await GET(
    `${R}/SupplierScopes('${ID}')?$select=ID,titleText,numberText,coverageText,checkedAt,functionsText,ruleVersion,isLookup` +
      `&$expand=productGroups($select=productGroup_code,status_code,criticality,reasonText)`,
    user,
  );
  return data;
}

async function requirements(ID, { conditional = false } = {}) {
  const nav = conditional ? "conditionalRequirements" : "requirements";
  const { data } = await GET(`${R}/SupplierScopes('${ID}')/${nav}?$orderby=sortOrder`, anna);
  return data.value;
}

// SAPUI5 sends the language in the header Accept-Language
async function requirement(ID, group, req, locale) {
  const user = locale ? { ...anna, headers: { "Accept-Language": locale } } : anna;
  const { data } = await GET(`${R}/ScopeRequirements(scope_ID='${ID}',productGroup_code='${group}',requirement_code='${req}')`, user);
  return data;
}

const questionnaireState = (supplier, requirement) =>
  cds.ql.SELECT.one.from(`${DB}.SupplierQuestionnaires`).where({ supplier_supplierNumber: supplier, requirement_code: requirement });

describe("A2 readiness of Nordwind Metall GmbH", () => {
  it("shows the header, one status per product group and a count, not a status of the supplier (S7-03)", async () => {
    const s = await scope("SCP-0001");
    assert.equal(s.titleText, "Nordwind Metall GmbH");
    assert.equal(s.numberText, "100482");
    assert.equal(s.coverageText, "1 of 2");
    assert.equal(s.ruleVersion, "2026-12");
    assert.ok(s.checkedAt, "the time of the data of SAP Ariba SLP");
    assert.equal(s.functionsText, "Signed-off rules of Procurement, Quality, Human Rights, HSE, OT. Not covered yet: Cyber, Data Protection.");
    const groups = Object.fromEntries(s.productGroups.map((g) => [g.productGroup_code, [g.status_code, g.criticality]]));
    assert.deepEqual(groups, { STEEL: ["READY", 3], INSTALL: ["GAP", 2] });
    assert.ok(!("status_code" in s), "no status on the supplier");
  });

  it("lists the five requirements of On-site installation services with source, kind, function and state (S7-05)", async () => {
    const rows = (await requirements("SCP-0001")).filter((r) => r.productGroup_code === "INSTALL");
    const table = rows.map((r) => [r.requirement_code, r.sourceText, r.kind_code, r.function_code, r.slpStateText.split(" ")[0], r.state_code]);
    assert.deepEqual(
      table.map((t) => t[0]),
      ["REG", "HR", "HSEQ", "OTACC", "QUALQ"].map((x) => (x === "HR" ? "HRQ" : x)),
    );
    const byCode = Object.fromEntries(table.map((t) => [t[0], t]));
    assert.deepEqual(byCode.REG, ["REG", "General tab, row 3", "CENTRAL", "PROC", "Registered", "COMPLETE"]);
    assert.deepEqual(byCode.QUALQ, ["QUALQ", "Quality tab, row 88", "CENTRAL", "QUAL", "Approved,", "COMPLETE"]);
    assert.deepEqual(byCode.HRQ, ["HRQ", "Human Rights tab, row 41", "CENTRAL", "HR", "Approved,", "COMPLETE"]);
    assert.deepEqual(byCode.HSEQ, ["HSEQ", "HSE tab, row 214", "MODULAR", "HSE", "Not", "MISSING"]);
    assert.deepEqual(byCode.OTACC, ["OTACC", "OT tab, row 57", "MODULAR", "OT", "Not", "MISSING"]);
    assert.equal(rows.find((r) => r.requirement_code === "HSEQ").slpStateText, "Not sent to this supplier");
  });

  it("uses no negative state on any requirement or product group (S7-04)", async () => {
    const { data } = await GET(`${R}/ScopeRequirements?$select=criticality,state_code`, anna);
    assert.ok(data.value.length > 40);
    for (const r of data.value) assert.notEqual(r.criticality, 1);
    const groups = await GET(`${R}/ScopeProductGroups?$select=criticality`, anna);
    for (const g of groups.data.value) assert.notEqual(g.criticality, 1);
  });
});

describe("A3 requirement detail of the HSE questionnaire (S7-06, S7-07)", () => {
  it("names the rule, the state in SAP Ariba SLP, the next step and the explanation with its source", async () => {
    const r = await requirement("SCP-0001", "INSTALL", "HSEQ");
    assert.equal(r.sourceText, "HSE tab, row 214");
    assert.equal(r.ruleScopeText, "Operating companies in Germany");
    assert.equal(r.conditionText, "None");
    // S8: the next step names both ways with equal weight (PF-24)
    assert.equal(r.nextStepText, "Two ways: send the questionnaire to the supplier in SAP Ariba SLP, or request an exception from the function that owns the requirement.");
    assert.match(r.explanationText, /never requested/);
    assert.equal(r.explanationSourceText, "Based on the rule HSE tab, row 214 of rule version 2026-12 and the state of the requirement.");
    assert.equal(r.slpActionHidden, false, "the link to SAP Ariba SLP leads to the next step");
    assert.equal(r.slpLinkText, "Open supplier in SAP Ariba SLP (simulated)");
  });

  it("gives the explanation in German", async () => {
    const r = await requirement("SCP-0001", "INSTALL", "HSEQ", "de");
    assert.match(r.explanationText, /nie angefordert/);
    assert.equal(r.sourceText, "Registerblatt HSE, Zeile 214");
  });

  it("offers no SAP Ariba SLP step for a complete requirement", async () => {
    const r = await requirement("SCP-0001", "INSTALL", "REG");
    assert.equal(r.slpActionHidden, true);
    assert.equal(r.slpLinkText, null);
    assert.equal(r.nextStepText, "None");
    assert.equal(r.explanationText, null, "no explanation is seeded for a complete requirement");
  });
});

describe("A6 a requirement that needs purchase data is listed apart (S7-08)", () => {
  it("lists Quality management evidence apart with its condition in words; Steel components stays Ready", async () => {
    const steel = (await requirements("SCP-0001")).filter((r) => r.productGroup_code === "STEEL");
    assert.deepEqual(steel.map((r) => [r.requirement_code, r.state_code]).sort(), [["HRQ", "COMPLETE"], ["QUALQ", "COMPLETE"], ["REG", "COMPLETE"]]);
    const conditional = await requirements("SCP-0001", { conditional: true });
    assert.equal(conditional.length, 1);
    const [qm] = conditional;
    assert.equal(qm.requirement_code, "QMEVID");
    assert.equal(qm.productGroup_code, "STEEL");
    assert.equal(qm.sourceText, "Quality tab, row 96");
    assert.equal(qm.conditionText, "For a purchase of EUR 50,000 or more");
    assert.equal(qm.state_code, null, "no state: it does not count for the status");
    const s = await scope("SCP-0001");
    assert.equal(s.productGroups.find((g) => g.productGroup_code === "STEEL").status_code, "READY");
  });
});

describe("A9 and A10: expired and not checked", () => {
  it("shows Expired with the date and the reminder of SAP Ariba SLP (A9)", async () => {
    const r = await requirement("SCP-0003", "LOGI", "HAZMAT");
    assert.equal(r.state_code, "EXPIRED");
    assert.equal(r.criticality, 2);
    assert.match(r.slpStateText, /^Approved, expired on .+\. SAP Ariba SLP has reminded supplier and purchaser; no reminder is sent from here\.$/);
    assert.equal(r.slpActionHidden, false);
  });

  it("shows Not checked with the reason that no signed-off rule covers the group, and no requirement (A10)", async () => {
    const s = await scope("SCP-0007");
    assert.deepEqual(
      s.productGroups.map((g) => [g.status_code, g.criticality, g.reasonText]),
      [["NOT_CHECKED", 0, "No signed-off rule of rule version 2026-12 covers Drone inspection services."]],
    );
    assert.equal((await requirements("SCP-0007")).length, 0);
  });
});

describe("A8 look-up without a supplier (D-044)", () => {
  it("opens the seeded look-up LKP-0001 by its key with the five requirements and no state", async () => {
    const s = await scope("LKP-0001");
    assert.equal(s.titleText, "Requirements without a supplier");
    assert.equal(s.isLookup, true);
    assert.equal(s.productGroups[0].status_code, null);
    const rows = await requirements("LKP-0001");
    assert.deepEqual(rows.map((r) => r.requirement_code).sort(), ["HRQ", "HSEQ", "OTACC", "QUALQ", "REG"]);
    for (const r of rows) {
      assert.equal(r.state_code, null);
      assert.ok(r.sourceText && r.function_code && r.kind_code);
      assert.equal(r.slpStateText, "No state: there is no supplier to compare with");
      assert.equal(r.slpActionHidden, true);
    }
  });

  it("does not list a look-up in the supplier list", async () => {
    const { data } = await GET(`${R}/SupplierScopes?$select=ID`, anna);
    assert.equal(data.value.length, 18);
    assert.ok(data.value.every((s) => s.ID.startsWith("SCP-")));
  });

  it("creates a look-up for product groups and an operating company", async () => {
    const { data } = await POST(
      `${R}/SupplierScopes/ReadinessService.checkWithoutSupplier`,
      { operatingCompany: "OPCO_A", productGroups: ["INSTALL"] },
      anna,
    );
    assert.match(data.ID, /^LKP-\d{4}$/);
    assert.notEqual(data.ID, "LKP-0001");
    const rows = await requirements(data.ID);
    assert.equal(rows.length, 5);
  });
});

describe("A4, A5 and S7-09: SAP Ariba SLP (simulated)", () => {
  it("lists the questionnaires of Nordwind Metall GmbH with their state and dates", async () => {
    const { data } = await GET(`${S}/SlpSuppliers('100482')?$expand=questionnaires`, anna);
    assert.equal(data.name, "Nordwind Metall GmbH");
    const hse = data.questionnaires.find((q) => q.requirement_code === "HSEQ");
    assert.deepEqual([hse.state_code, hse.canSend, hse.canApprove], ["NOT_SENT", true, false]);
  });

  it("refuses the simulated actions for a user without the role Purchaser", async () => {
    await assert.rejects(POST(`${S}/SlpQuestionnaires(supplier_supplierNumber='100482',requirement_code='HSEQ')/SlpService.sendQuestionnaire`, {}, jonas), /403|purchaser/i);
  });

  it("sends the HSE questionnaire: only its state changes; the readiness view shows In progress, sent today, and still Gap", async () => {
    const before = await cds.ql.SELECT.from(`${DB}.SupplierQuestionnaires`).orderBy("supplier_supplierNumber", "requirement_code");
    const res = await POST(`${S}/SlpQuestionnaires(supplier_supplierNumber='100482',requirement_code='HSEQ')/SlpService.sendQuestionnaire`, {}, anna);
    assert.equal(res.data.state_code, "SENT");
    assert.match(res.headers["sap-messages"], /sent to the supplier \(simulated\)/);
    const after = await cds.ql.SELECT.from(`${DB}.SupplierQuestionnaires`).orderBy("supplier_supplierNumber", "requirement_code");
    const changed = after.filter((a, i) => JSON.stringify(a) !== JSON.stringify(before[i]));
    assert.equal(changed.length, 1);
    assert.deepEqual([changed[0].supplier_supplierNumber, changed[0].requirement_code, changed[0].state_code], ["100482", "HSEQ", "SENT"]);

    const r = await requirement("SCP-0001", "INSTALL", "HSEQ");
    assert.equal(r.state_code, "IN_PROGRESS");
    assert.match(r.slpStateText, /^Sent to supplier on /);
    assert.equal(r.nextStepText, "Two ways: wait until the supplier has answered and the questionnaire is approved in SAP Ariba SLP, or request an exception from the function that owns the requirement.");
    assert.match(r.explanationText, /not approved yet/, "the explanation written for In progress");
    assert.equal(r.slpActionHidden, true);
    const s = await scope("SCP-0001");
    assert.equal(s.productGroups.find((g) => g.productGroup_code === "INSTALL").status_code, "GAP");
  });

  it("refuses to send a questionnaire twice, with (simulated) in the message", async () => {
    await assert.rejects(
      POST(`${S}/SlpQuestionnaires(supplier_supplierNumber='100482',requirement_code='HSEQ')/SlpService.sendQuestionnaire`, {}, anna),
      /simulated/,
    );
  });

  it("approves a questionnaire with the supplier: Complete in the readiness view (step D5 without the exception)", async () => {
    const res = await POST(`${S}/SlpQuestionnaires(supplier_supplierNumber='100497',requirement_code='OTACC')/SlpService.approveQuestionnaire`, {}, anna);
    assert.equal(res.data.state_code, "APPROVED");
    assert.ok(res.data.validTo > res.data.stateSince);
    const r = await requirement("SCP-0017", "INSTALL", "OTACC");
    assert.equal(r.state_code, "COMPLETE");
  });

  it("offers no operation of the readiness service that changes a questionnaire", async () => {
    const srv = cds.services.ReadinessService;
    // Draft actions belong to the requisition items (D-041) and touch no questionnaire
    const operations = [...Object.keys(srv.operations ?? {}), ...Object.values(srv.entities).flatMap((e) => Object.keys(e.actions ?? {}))].filter(
      (o) => !o.startsWith("draft"),
    );
    // S8 adds the operations of the exception register; they change no questionnaire either
    assert.deepEqual(
      operations.sort(),
      ["addProductGroup", "answerQuestion", "cancelAction", "checkWithoutSupplier", "confirmAction", "currentUser", "prepareExceptionRequest", "readinessTarget", "withdrawRequest"].sort(),
    );
    assert.equal(srv.entities.SupplierQuestionnaires["@readonly"], true);
    const before = JSON.stringify(await cds.ql.SELECT.from(`${DB}.SupplierQuestionnaires`).orderBy("supplier_supplierNumber", "requirement_code"));
    await POST(`${R}/SupplierScopes('SCP-0011')/ReadinessService.addProductGroup`, { productGroup: "LOGI" }, anna);
    await POST(`${R}/SupplierScopes/ReadinessService.checkWithoutSupplier`, { operatingCompany: "OPCO_B", productGroups: ["STEEL"] }, anna);
    const key = "ScopeRequirements(scope_ID='SCP-0001',productGroup_code='INSTALL',requirement_code='OTACC')";
    const { data: prepared } = await POST(`${R}/${key}/ReadinessService.prepareExceptionRequest`, {}, anna);
    await POST(`${R}/cancelAction`, { action: prepared.id }, anna);
    // S9: the readiness target of a requisition item (it may add a product group, never a questionnaire)
    await POST(`${R}/PurchaseRequisitionItems(requisitionNumber='10004512',itemNumber=10,IsActiveEntity=true)/ReadinessService.readinessTarget`, { forException: true }, anna);
    const after = JSON.stringify(await cds.ql.SELECT.from(`${DB}.SupplierQuestionnaires`).orderBy("supplier_supplierNumber", "requirement_code"));
    assert.equal(after, before);
  });
});

describe("A7 add a product group (architecture 4.1)", () => {
  it("adds Logistics services to Alpenblick Verpackung KG: determined at once, Missing and Gap, with history", async () => {
    const before = await scope("SCP-0002");
    assert.deepEqual(before.productGroups.map((g) => [g.productGroup_code, g.status_code]), [["PACK", "READY"]]);
    await POST(`${R}/SupplierScopes('SCP-0002')/ReadinessService.addProductGroup`, { productGroup: "LOGI" }, anna);
    const after = await scope("SCP-0002");
    const groups = Object.fromEntries(after.productGroups.map((g) => [g.productGroup_code, g.status_code]));
    assert.deepEqual(groups, { PACK: "READY", LOGI: "GAP" });
    const logi = (await requirements("SCP-0002")).filter((r) => r.productGroup_code === "LOGI");
    assert.equal(logi.find((r) => r.requirement_code === "HAZMAT").state_code, "MISSING");
    const { data } = await GET(`${R}/SupplierScopes('SCP-0002')/history?$select=event_code,person,detailText`, anna);
    assert.ok(data.value.some((h) => h.event_code === "PRODUCT_GROUP_ADDED" && h.person === "Anna Becker" && h.detailText === "Logistics services"));
  });

  it("refuses a product group the scope already has, and a user without the role Purchaser", async () => {
    await assert.rejects(POST(`${R}/SupplierScopes('SCP-0002')/ReadinessService.addProductGroup`, { productGroup: "PACK" }, anna), /already/);
    await assert.rejects(POST(`${R}/SupplierScopes('SCP-0004')/ReadinessService.addProductGroup`, { productGroup: "PACK" }, jonas), /purchaser/i);
  });
});

describe("S7-02 every state comes from the check", () => {
  before(async () => {
    // Unchanged by the tests above
    assert.equal((await requirement("SCP-0010", "INSTALL", "OTACC")).state_code, "EXCEPTION_PENDING");
  });

  it("follows a changed questionnaire state", async () => {
    await cds.ql.UPDATE(`${DB}.SupplierQuestionnaires`).set({ state_code: "IN_APPROVAL" }).where({ supplier_supplierNumber: "100611", requirement_code: "HAZMAT" });
    assert.equal((await requirement("SCP-0008", "LOGI", "HAZMAT")).state_code, "IN_PROGRESS");
    await cds.ql.UPDATE(`${DB}.SupplierQuestionnaires`).set({ state_code: "NOT_SENT" }).where({ supplier_supplierNumber: "100611", requirement_code: "HAZMAT" });
    assert.equal((await requirement("SCP-0008", "LOGI", "HAZMAT")).state_code, "MISSING");
  });

  it("follows a changed rule", async () => {
    const where = { ruleVersion_version: "2026-12", tab_code: "OT", workbookRow: 57 };
    await cds.ql.UPDATE(`${DB}.QualificationRules`).set({ flag_code: "NO" }).where(where);
    const rows = await requirements("SCP-0010");
    assert.ok(!rows.some((r) => r.requirement_code === "OTACC"));
    assert.equal((await scope("SCP-0010")).productGroups[0].status_code, "READY");
    await cds.ql.UPDATE(`${DB}.QualificationRules`).set({ flag_code: "YES" }).where(where);
    assert.equal((await scope("SCP-0010")).productGroups[0].status_code, "EXCEPTION_PENDING");
  });

  it("follows the date: an approved questionnaire past its valid-to date is Expired", async () => {
    const where = { supplier_supplierNumber: "100411", requirement_code: "QUALQ" };
    const q = await questionnaireState("100411", "QUALQ");
    await cds.ql.UPDATE(`${DB}.SupplierQuestionnaires`).set({ validTo: "2020-01-01" }).where(where);
    assert.equal((await requirement("SCP-0011", "STEEL", "QUALQ")).state_code, "EXPIRED");
    await cds.ql.UPDATE(`${DB}.SupplierQuestionnaires`).set({ validTo: q.validTo }).where(where);
    assert.equal((await requirement("SCP-0011", "STEEL", "QUALQ")).state_code, "COMPLETE");
  });

  it("writes a history entry 'check run' when the status of a product group changes", async () => {
    const { data } = await GET(`${R}/SupplierScopes('SCP-0010')/history?$select=event_code,person`, anna);
    assert.ok(data.value.filter((h) => h.event_code === "CHECK_RUN" && h.person === "System").length >= 2);
  });

  it("shows no explanation for a state it was not written for, and the detail is complete without it (S7-06)", async () => {
    await cds.ql.UPDATE(`${DB}.SupplierQuestionnaires`).set({ state_code: "IN_APPROVAL" }).where({ supplier_supplierNumber: "100482", requirement_code: "OTACC" });
    const r = await requirement("SCP-0001", "INSTALL", "OTACC");
    assert.equal(r.state_code, "IN_PROGRESS");
    assert.equal(r.explanationText, null);
    assert.equal(r.explanationSourceText, null);
    for (const field of ["sourceText", "ruleScopeText", "conditionText", "slpStateText", "nextStepText", "function_code", "state_code"]) {
      assert.ok(r[field], `${field} is shown`);
    }
    await cds.ql.UPDATE(`${DB}.SupplierQuestionnaires`).set({ state_code: "NOT_SENT" }).where({ supplier_supplierNumber: "100482", requirement_code: "OTACC" });
  });
});
