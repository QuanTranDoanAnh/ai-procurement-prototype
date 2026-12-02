// S6-06 and S6-08: the mock users of PROTOTYPE-ARCHITECTURE.md section 7 and the seed data of
// DATA-SPEC.md version 3.1, sections 1 to 4 and 7. Converted from the seed tests of slice S0
// (S6-14). The status at start is a result of the check and is tested in readiness-status.test.js.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET } = cds.test(root);
const NS = "ws.procurement";
const DAY = 24 * 60 * 60 * 1000;
const as = (username) => ({ auth: { username, password: "" } });
const { SELECT } = cds.ql;

/** Whole days between a date or timestamp and today (negative: in the future). */
function daysAgo(value) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const d = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  d.setHours(12, 0, 0, 0);
  return Math.round((today - d) / DAY);
}

async function status(promise) {
  try {
    return (await promise).status;
  } catch (e) {
    return e.response?.status ?? e.status ?? e.code;
  }
}

const rows = (entity, where = {}) => SELECT.from(`${NS}.${entity}`).where(where);

describe("S6-08 mock users", () => {
  const users = [
    ["anna", "Anna", "Becker"],
    ["ben", "Ben", "Krüger"],
    ["jonas", "Jonas", "Weber"],
    ["katrin", "Katrin", "Vogel"],
    ["miriam", "Miriam", "Scholz"],
  ];
  for (const [user, firstName, lastName] of users) {
    it(`signs in ${user} and returns the name`, async () => {
      assert.equal(await status(GET("/odata/v4/readiness/Suppliers?$top=1", as(user))), 200);
      const { data } = await GET("/odata/v4/readiness/currentUser()", as(user));
      assert.deepEqual({ id: data.id, firstName: data.firstName, lastName: data.lastName }, { id: user, firstName, lastName });
    });
  }

  it("gives the roles of architecture section 7", () => {
    const roles = (u) => [cds.env.requires.auth.users[u].roles].flat().flatMap((r) => (typeof r === "string" ? [r] : Object.keys(r)));
    assert.deepEqual(roles("anna"), ["Purchaser", "Buyer"]);
    assert.deepEqual(roles("ben"), ["Purchaser"]);
    assert.deepEqual(roles("jonas"), ["FunctionRepresentative"]);
    assert.deepEqual(roles("katrin"), ["FunctionRepresentative", "TabOwner"]);
    assert.deepEqual(roles("miriam"), ["SlmProcessOwner"]);
  });

  it("refuses an unknown user", async () => {
    assert.equal(await status(GET("/odata/v4/readiness/Suppliers?$top=1", as("mallory"))), 401);
  });

  it("refuses a request without sign-in", async () => {
    assert.equal(await status(GET("/odata/v4/readiness/Suppliers?$top=1")), 401);
  });
});

describe("S6-06 volumes (DATA-SPEC section 1)", () => {
  it("has the volumes of the rule base and the qualification", async () => {
    const count = async (entity, where) => (await rows(entity, where)).length;
    assert.equal(await count("OperatingCompanies"), 2);
    assert.equal(await count("Suppliers"), 16);
    assert.equal(await count("ProductGroups"), 9);
    assert.equal(await count("Functions"), 7);
    assert.equal(await count("WorkbookTabs"), 7);
    assert.equal(await count("Requirements"), 12);
    assert.equal(await count("RuleVersions"), 2);
    assert.equal(await count("RuleProposals"), 8);
    assert.equal(await count("SupplierScopes", { supplier_supplierNumber: { "!=": null } }), 18);
    assert.equal(await count("SupplierScopes", { supplier_supplierNumber: null }), 1);
    assert.equal(await count("ExceptionRequests"), 9);
    assert.equal(await count("ApproverDirectory"), 13);
    assert.equal(await count("PurchaseRequisitionItems"), 18);
    assert.equal(new Set((await rows("PurchaseRequisitionItems")).map((i) => i.requisitionNumber)).size, 16);
    assert.equal(await count("RequisitionJustifications"), 4);
  });

  it("has at least 40 rules per version and three to six rows per product group of the workbook (D-040)", async () => {
    for (const version of ["2026-12", "2027-01"]) {
      const rules = await rows("QualificationRules", { ruleVersion_version: version });
      assert.ok(rules.length >= 40, `${version}: ${rules.length} rules`);
      for (const group of ["STEEL", "INSTALL", "PACK", "LOGI", "ELEC", "ITSW", "ENG", "FAC"]) {
        const n = rules.filter((r) => r.productGroup_code === group).length;
        assert.ok(n >= 3 && n <= 6, `${version} ${group}: ${n}`);
      }
      const keys = rules.map((r) => `${r.tab_code}/${r.workbookRow}`);
      assert.equal(new Set(keys).size, keys.length, `${version}: a row is unique within a tab`);
    }
  });

  it("has a questionnaire for every supplier and requirement that a rule of its product groups can demand", async () => {
    const workbook = (await rows("ProductGroups", { inWorkbook: true })).map((g) => g.code);
    const rules = await SELECT.from(`${NS}.QualificationRules`).where({ flag_code: { in: ["YES", "NO_STAR"] } });
    const questionnaires = new Set((await rows("SupplierQuestionnaires")).map((q) => `${q.supplier_supplierNumber}/${q.requirement_code}`));
    const groups = await SELECT.from(`${NS}.ScopeProductGroups as g`).join(`${NS}.SupplierScopes as s`).on("g.scope_ID = s.ID").columns("s.supplier_supplierNumber as supplier", "g.productGroup_code as grp");
    for (const { supplier, grp } of groups.filter((g) => g.supplier)) {
      for (const r of rules.filter((x) => (x.productGroup_code ? x.productGroup_code === grp : workbook.includes(grp)))) {
        assert.ok(questionnaires.has(`${supplier}/${r.requirement_code}`), `${supplier}/${r.requirement_code}`);
      }
    }
  });
});

describe("S6-06 fixed rules (DATA-SPEC 2.1 to 2.4)", () => {
  it("has the requirements with kind and owning function", async () => {
    const req = Object.fromEntries((await rows("Requirements")).map((r) => [r.name, [r.kind_code, r.owningFunction_code]]));
    assert.deepEqual(req["HSE questionnaire for work on site"], ["MODULAR", "HSE"]);
    assert.deepEqual(req["OT access questionnaire"], ["MODULAR", "OT"]);
    assert.deepEqual(req["Construction site safety (CDM)"], ["MODULAR", "HSE"]);
    assert.deepEqual(req["Supplier registration"], ["CENTRAL", "PROC"]);
    assert.deepEqual(req["Remote access to IT systems"], ["MODULAR", "CYB"]);
  });

  it("puts Drone inspection services under Engineering services, outside the workbook", async () => {
    const [drone] = await rows("ProductGroups", { code: "DRONE" });
    assert.deepEqual([drone.parent_code, drone.inWorkbook], ["ENG", false]);
  });

  it("has version 2026-12 active, imported 40 and activated 30 days ago by Miriam Scholz; 2027-01 in review, imported 8 days ago", async () => {
    const [v1] = await rows("RuleVersions", { version: "2026-12" });
    const [v2] = await rows("RuleVersions", { version: "2027-01" });
    assert.deepEqual([v1.state_code, v1.activatedBy, daysAgo(v1.importedAt), daysAgo(v1.activatedAt)], ["ACTIVE", "Miriam Scholz", 40, 30]);
    assert.deepEqual([v2.state_code, daysAgo(v2.importedAt)], ["IN_REVIEW", 8]);
  });

  it("has the tab reviews of 2.2 and 2.3", async () => {
    const state = async (version) => Object.fromEntries((await rows("TabReviews", { ruleVersion_version: version })).map((t) => [t.tab_code, t.state_code]));
    assert.deepEqual(await state("2026-12"), { GEN: "SIGNED_OFF", QUAL: "SIGNED_OFF", HR: "SIGNED_OFF", HSE: "SIGNED_OFF", OT: "SIGNED_OFF", CYB: "IN_REVIEW", DP: "IN_REVIEW" });
    assert.deepEqual(await state("2027-01"), { GEN: "SIGNED_OFF", QUAL: "SIGNED_OFF", HR: "SIGNED_OFF", OT: "SIGNED_OFF", HSE: "IN_REVIEW", CYB: "NOT_IN_SCOPE", DP: "NOT_IN_SCOPE" });
  });

  it("has the fixed rules of version 2026-12 (2.2)", async () => {
    const rules = await rows("QualificationRules", { ruleVersion_version: "2026-12" });
    const find = (tab, row) => rules.find((r) => r.tab_code === tab && r.workbookRow === row);
    const shape = (r) => [r.productGroup_code ?? "*", r.country ?? "*", r.requirement_code, r.flag_code, r.conditionType_code, r.conditionValue ?? null];
    const fixed = [
      ["GEN", 3, ["*", "*", "REG", "YES", "none", null]],
      ["QUAL", 84, ["STEEL", "*", "QUALQ", "YES", "none", null]],
      ["HR", 37, ["STEEL", "*", "HRQ", "YES", "none", null]],
      ["QUAL", 96, ["STEEL", "*", "QMEVID", "NO_STAR", "valueAtLeast", "50000"]],
      ["QUAL", 88, ["INSTALL", "*", "QUALQ", "YES", "none", null]],
      ["HR", 41, ["INSTALL", "*", "HRQ", "YES", "none", null]],
      ["HSE", 214, ["INSTALL", "DE", "HSEQ", "YES", "none", null]],
      ["OT", 57, ["INSTALL", "*", "OTACC", "YES", "none", null]],
      ["OT", 61, ["PACK", "*", "OTACC", "YES", "none", null]],
      ["HSE", 226, ["LOGI", "*", "HAZMAT", "YES", "none", null]],
      ["HSE", 233, ["ELEC", "*", "HAZMAT", "YES", "none", null]],
    ];
    for (const [tab, row, expected] of fixed) assert.deepEqual(shape(find(tab, row)), expected, `${tab} ${row}`);
    const yes = (group, requirement) => rules.some((r) => r.productGroup_code === group && r.requirement_code === requirement && r.flag_code === "YES");
    for (const group of ["PACK", "LOGI"]) assert.ok(yes(group, "QUALQ") && yes(group, "HRQ"), group);
    assert.ok(!rules.some((r) => r.productGroup_code === "INSTALL" && r.tab_code === "HSE" && r.country === "GB"));
    assert.ok(!rules.some((r) => r.productGroup_code === "DRONE"));
  });

  it("has version 2027-01 as 2026-12 without OT 61 and with eight HSE rows (2.3)", async () => {
    const key = (r) => `${r.tab_code}/${r.workbookRow}`;
    const v1 = new Set((await rows("QualificationRules", { ruleVersion_version: "2026-12" })).map(key));
    const v2 = new Set((await rows("QualificationRules", { ruleVersion_version: "2027-01" })).map(key));
    assert.deepEqual([...v1].filter((k) => !v2.has(k)), ["OT/61"]);
    assert.deepEqual([...v2].filter((k) => !v1.has(k)).sort(), ["HSE/118", "HSE/231", "HSE/241", "HSE/245", "HSE/250", "HSE/256", "HSE/262", "HSE/302"]);
  });

  it("has the proposals of 2.4: six decided, two open, one comment in German", async () => {
    const proposals = await rows("RuleProposals", { ruleVersion_version: "2027-01", tab_code: "HSE" });
    const p = Object.fromEntries(proposals.map((x) => [x.workbookRow, x]));
    assert.deepEqual([p[118].comment, p[118].proposedConditionType_code, p[118].state_code, p[118].decidedBy], ["No*, only if work is carried out on our sites", "serviceOnSite", "ACCEPTED", "Katrin Vogel"]);
    assert.deepEqual([p[231].comment, p[231].state_code, p[231].finalConditionType_code, p[231].finalConditionValue], ["above 50k only", "CORRECTED", "valueAtLeast", "50000"]);
    assert.deepEqual([p[245].comment, p[245].proposedConditionType_code, p[245].state_code], ["check with HSE DE", "none", "OPEN"]);
    assert.deepEqual([p[302].comment, p[302].proposedConditionType_code, p[302].proposedConditionValue, p[302].state_code], ["Yes for UK (CDM)", "countryIs", "GB", "OPEN"]);
    const others = proposals.filter((x) => ![118, 231, 245, 302].includes(x.workbookRow));
    assert.deepEqual(others.map((x) => x.state_code).sort(), ["ACCEPTED", "ACCEPTED", "ACCEPTED", "CORRECTED"]);
    assert.ok(new Set(others.map((x) => x.finalConditionType_code)).size >= 3, "each of one of the condition types");
    assert.ok(others.some((x) => /\b(nur|bei|vor)\b/.test(x.comment)), "one comment in German");
    const texts = await rows("RuleProposals.texts", { locale: "de" });
    assert.equal(texts.length, 8);
  });
});

describe("S6-06 named requests and directory (DATA-SPEC 3.2, 3.3)", () => {
  it("has the named requests", async () => {
    const r = Object.fromEntries((await rows("ExceptionRequests")).map((x) => [x.requestNumber, x]));
    const shape = (x) => [x.supplier_supplierNumber, x.productGroup_code, x.requirement_code, x.function_code, x.state_code];
    assert.deepEqual(shape(r["EXC-1003"]), ["100574", "PACK", "OTACC", "OT", "CONFIRMED"]);
    assert.deepEqual([r["EXC-1003"].decidedBy, Math.round(daysAgo(r["EXC-1003"].decidedAt) / 30), Math.round(-daysAgo(r["EXC-1003"].reviewDate) / 30)], ["Jonas Weber", 4, 8]);
    assert.deepEqual(shape(r["EXC-1005"]), ["100561", "ELEC", "HAZMAT", "HSE", "CONFIRMED"]);
    assert.deepEqual([r["EXC-1005"].decidedBy, Math.round(daysAgo(r["EXC-1005"].decidedAt) / 30), Math.round(-daysAgo(r["EXC-1005"].reviewDate) / 30)], ["Katrin Vogel", 2, 10]);
    assert.ok(r["EXC-1005"].reason);
    assert.deepEqual(shape(r["EXC-1007"]), ["100634", "INSTALL", "OTACC", "OT", "REQUESTED"]);
    assert.deepEqual([r["EXC-1007"].requestedBy, daysAgo(r["EXC-1007"].requestedAt)], ["Anna Becker", 3]);
    assert.equal(r["EXC-1008"].state_code, "REJECTED");
    assert.ok(!["HSE", "OT"].includes(r["EXC-1008"].function_code) && r["EXC-1008"].reason);
    assert.deepEqual(shape(r["EXC-1009"]), ["100627", "ELEC", "HAZMAT", "HSE", "REQUESTED"]);
    assert.deepEqual([r["EXC-1009"].requestedBy, daysAgo(r["EXC-1009"].requestedAt)], ["Ben Krüger", 2]);
    assert.deepEqual(shape(r["EXC-1010"]), ["100611", "LOGI", "HAZMAT", "HSE", "DUE_FOR_REVIEW"]);
    assert.deepEqual([Math.round(daysAgo(r["EXC-1010"].decidedAt) / 30.4), daysAgo(r["EXC-1010"].reviewDate)], [13, 5]);
    assert.deepEqual([r["EXC-1011"].function_code, r["EXC-1011"].state_code, r["EXC-1011"].requestedBy], ["OT", "REQUESTED", "Ben Krüger"]);
    const others = Object.values(r).filter((x) => !["EXC-1003", "EXC-1005", "EXC-1007", "EXC-1008", "EXC-1009", "EXC-1010", "EXC-1011"].includes(x.requestNumber));
    assert.deepEqual(others.map((x) => x.state_code), ["CONFIRMED", "CONFIRMED"]);
    assert.ok(others.every((x) => !["HSE", "OT"].includes(x.function_code)));
    assert.ok(!r["EXC-1012"], "EXC-1012 is the next number");
  });

  it("has the directory of 3.3: OT and HSE for A, no Human Rights entry for B", async () => {
    const d = await rows("ApproverDirectory");
    const at = (fn, opco) => d.find((x) => x.function_code === fn && x.operatingCompany_code === opco);
    assert.deepEqual([at("OT", "OPCO_A").representative, at("OT", "OPCO_A").deputy], ["Jonas Weber", "Ben Krüger"]);
    assert.equal(at("HSE", "OPCO_A").representative, "Katrin Vogel");
    assert.ok(at("HSE", "OPCO_A").deputy && at("OT", "OPCO_B") && at("HSE", "OPCO_B"));
    assert.equal(at("HR", "OPCO_B"), undefined);
  });

  it("has the cards of 3.3: Jonas Weber two open and one decided; the card of EXC-1009 for the HSE deputy not delivered", async () => {
    const cards = await rows("DecisionCards");
    const jonas = cards.filter((c) => c.recipient === "Jonas Weber");
    assert.deepEqual(jonas.map((c) => c.state_code).sort(), ["DECIDED", "OPEN", "OPEN"]);
    const notDelivered = cards.filter((c) => !c.delivered);
    assert.deepEqual(notDelivered.map((c) => [c.request_requestNumber, c.recipient]), [["EXC-1009", "Stefan Roth"]]);
    assert.ok(cards.find((c) => c.request_requestNumber === "EXC-1011" && c.recipient === "Jonas Weber").delivered);
  });
});

describe("S6-06 named suppliers and requisitions (DATA-SPEC 3.1, 4)", () => {
  it("has the scopes of the named suppliers and the look-up LKP-0001", async () => {
    const scopes = await rows("SupplierScopes");
    const groups = await rows("ScopeProductGroups");
    const of = (id) => groups.filter((g) => g.scope_ID === id).map((g) => g.productGroup_code).sort();
    const scope = (supplier) => scopes.find((s) => s.supplier_supplierNumber === supplier);
    assert.deepEqual(of(scope("100482").ID), ["INSTALL", "STEEL"]);
    assert.equal(scope("100590").operatingCompany_code, "OPCO_B");
    assert.deepEqual(of("LKP-0001"), ["INSTALL"]);
    assert.equal(scopes.find((s) => s.ID === "LKP-0001").operatingCompany_code, "OPCO_A");
  });

  it("has the questionnaire states of Nordwind Metall GmbH", async () => {
    const q = Object.fromEntries((await rows("SupplierQuestionnaires", { supplier_supplierNumber: "100482" })).map((x) => [x.requirement_code, x]));
    assert.deepEqual(["REG", "QUALQ", "HRQ", "HSEQ", "OTACC", "QMEVID"].map((r) => q[r].state_code), ["REGISTERED", "APPROVED", "APPROVED", "NOT_SENT", "NOT_SENT", "NOT_SENT"]);
    assert.equal(Math.round(-daysAgo(q.QUALQ.validTo) / 30.4), 15);
  });

  it("has the named requisitions", async () => {
    const items = Object.fromEntries((await rows("PurchaseRequisitionItems", { itemNumber: 10 })).map((i) => [i.requisitionNumber, i]));
    const n = items["10004512"];
    assert.deepEqual([n.supplier_supplierNumber, n.materialGroup_code, n.itemKind_code, n.performedOnSite, Number(n.value), n.createdBy], ["100482", "INSTALL", "SERVICE", true, 8400, "Anna Becker"]);
    assert.deepEqual([items["10004518"].materialGroup_code, items["10004518"].itemKind_code, Number(items["10004518"].value)], ["STEEL", "MATERIAL", 62400]);
    assert.deepEqual([items["10004521"].supplier_supplierNumber, items["10004521"].materialGroup_code], ["100533", "PACK"]);
    assert.deepEqual([items["10004525"].supplier_supplierNumber, items["10004525"].materialGroup_code], ["100561", "ELEC"]);
    assert.deepEqual([items["10004530"].supplier_supplierNumber, items["10004530"].materialGroup_code], ["100603", "DRONE"]);
    assert.deepEqual([items["10004533"].supplier_supplierNumber, items["10004533"].materialGroup_code, items["10004533"].performedOnSite], [null, "INSTALL", true]);
    assert.deepEqual([items["10004536"].supplier_supplierNumber, items["10004536"].materialGroup_code], ["100634", "INSTALL"]);
    assert.equal((await rows("RequisitionJustifications", { requisitionNumber: "10004512" })).length, 0, "no justification at start");
  });

  it("has the existing status display Qualified for every supplier", async () => {
    assert.ok((await rows("Suppliers")).every((s) => s.qualificationStatus_code === "QUALIFIED"));
  });
});

describe("S6-06 content rules (DATA-SPEC section 7)", () => {
  it("follows the rules for names and numbers", async () => {
    const suppliers = await rows("Suppliers");
    assert.ok(suppliers.every((s) => /^100\d{3}$/.test(s.supplierNumber)));
    assert.ok(suppliers.every((s) => / (GmbH|AG|KG|SE|GmbH & Co\. KG|Ltd)$/.test(s.name)), "legal form");
    assert.ok(suppliers.filter((s) => s.country === "GB").every((s) => / Ltd$/.test(s.name)));
    const items = await rows("PurchaseRequisitionItems");
    assert.ok(items.every((i) => /^100045\d{2}$/.test(i.requisitionNumber) && i.itemNumber % 10 === 0));
    assert.ok(items.every((i) => i.value >= 2000 && i.value <= 480000));
    assert.ok((await rows("ExceptionRequests")).every((r) => /^EXC-1\d{3}$/.test(r.requestNumber)));
    assert.ok((await rows("RuleVersions")).every((v) => /^\d{4}-\d{2}$/.test(v.version)));
    const companies = (await rows("OperatingCompanies")).map((o) => o.name);
    assert.deepEqual(companies.sort(), ["Operating Company A", "Operating Company B"]);
  });

  it("uses no name of a real operating company or well-known group", () => {
    const forbidden = /\b(Siemens|Bosch|BASF|Thyssen|Krupp|Daimler|Mercedes|BMW|Volkswagen|Bayer|Henkel|Linde|Continental|Evonik|Covestro|Heidelberg|Lufthansa|Telekom|Deutsche Bahn|DHL|Schaeffler|Merck|SAP SE|Airbus|Rheinmetall|RWE|E\.ON|Uniper|Wacker|Lanxess|Fresenius|Zeiss|Trumpf|Festo|Kuka|ABB|Unilever|Nestl[eé]|Shell|BP)\b/i;
    for (const dir of ["db/data", "db/seed"]) {
      for (const file of readdirSync(path.join(root, dir))) {
        assert.doesNotMatch(readFileSync(path.join(root, dir, file), "utf8"), forbidden, file);
      }
    }
  });

  it("fixes no date: dates lie within the 90 days before today, except valid to, review dates and the decisions the specification places earlier", async () => {
    const values = [];
    const collect = async (entity, fields, where = {}) => {
      for (const row of await rows(entity, where)) for (const f of fields) if (row[f]) values.push([entity, f, row[f]]);
    };
    await collect("RuleVersions", ["importedAt", "activatedAt"]);
    await collect("TabReviews", ["signedOffAt"]);
    await collect("RuleProposals", ["decidedAt"]);
    await collect("SupplierScopes", ["createdAt"]);
    await collect("SupplierQuestionnaires", ["stateSince"]);
    await collect("ExceptionRequests", ["requestedAt", "decidedAt"], { requestNumber: { "not in": ["EXC-1003", "EXC-1010"] } });
    await collect("DecisionCards", ["sentAt"], { request_requestNumber: { "not in": ["EXC-1003", "EXC-1010"] } });
    await collect("PurchaseRequisitionItems", ["createdOn", "savedAt"]);
    await collect("RequisitionJustifications", ["time"]);
    await collect("HistoryEntries", ["time"], { objectKey: { "not in": ["EXC-1003", "EXC-1010"] } });
    assert.ok(values.length > 200);
    for (const [entity, field, value] of values) {
      const d = daysAgo(value);
      assert.ok(d >= 0 && d <= 90, `${entity}.${field} = ${value} is ${d} days ago`);
    }
  });

  it("writes no calendar date into the seed files", () => {
    const files = [
      ...readdirSync(path.join(root, "db/data")).map((f) => path.join(root, "db/data", f)),
      ...readdirSync(path.join(root, "db/seed")).map((f) => path.join(root, "db/seed", f)),
    ];
    for (const file of files) assert.doesNotMatch(readFileSync(file, "utf8"), /\b20\d{2}-\d{2}-\d{2}\b/, path.basename(file));
  });
});
