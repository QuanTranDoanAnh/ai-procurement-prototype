// Slice S10: the rule review, tested through the services without the UI (architecture 4.4).
// Demo steps E1 to E8 and E10 to E12; acceptance criteria S10-02 to S10-06. The tests run in
// order and continue the demo, as the demo script does.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST } = cds.test(root);
const as = (username, locale) => ({ auth: { username, password: "" }, ...(locale ? { headers: { "Accept-Language": locale } } : {}) });
const anna = as("anna");
const jonas = as("jonas");
const katrin = as("katrin");
const miriam = as("miriam");
const RS = "/odata/v4/rules";
const R = "/odata/v4/readiness";
const DB = "ws.procurement";

const proposalKey = (row, version = "2027-01", tab = "HSE") => `RuleProposals(ruleVersion_version='${version}',tab_code='${tab}',workbookRow=${row})`;
const tabKey = (tab, version = "2027-01") => `TabReviews(ruleVersion_version='${version}',tab_code='${tab}')`;
const act = (row, action, data, user) => POST(`${RS}/${proposalKey(row)}/RuleService.${action}`, data ?? {}, user);
const signOff = (tab, user) => POST(`${RS}/${tabKey(tab)}/RuleService.signOffTab`, {}, user);
const activate = (version, user) => POST(`${RS}/RuleVersions('${version}')/RuleService.activate`, {}, user);
const proposal = (row) => cds.ql.SELECT.one.from(`${DB}.RuleProposals`).where({ ruleVersion_version: "2027-01", tab_code: "HSE", workbookRow: row });
const refused = (promise, status, pattern) =>
  assert.rejects(promise, (e) => {
    assert.equal(e.response?.status ?? e.status, status, e.message);
    if (pattern) assert.match(e.response?.data?.error?.message ?? e.message, pattern);
    return true;
  });
const localToday = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** The check on the rules of 2027-01 as if every tab in scope were signed off, for one product group */
async function checkWith2027(productGroup, operatingCompany, item = null) {
  const { ruleBase } = await import("../srv/readiness/store.js");
  const { check } = await import("../srv/readiness/check.js");
  const base = await ruleBase("2027-01");
  const tabs = base.tabs.map((t) => (t.state === "IN_REVIEW" ? { ...t, state: "SIGNED_OFF" } : t));
  return check({ productGroups: [productGroup], workbookGroups: base.workbookGroups, operatingCompany, rules: base.rules, tabs, ruleVersion: base.ruleVersion, questionnaires: null, today: localToday(), item }).groups[0];
}
const UK = { code: "OPCO_B", country: "GB" };
const DE = { code: "OPCO_A", country: "DE" };
const ON_SITE = { kind: "SERVICE", performedOnSite: true, value: 10000 };
const demands = (group, requirement) => group.requirements.some((r) => r.requirement === requirement) || group.conditional.some((r) => r.requirement === requirement);

describe("E1 to E3: versions, tabs and proposals", () => {
  it("E1: 2026-12 is active and 2027-01 in review, each with import date and number of rules", async () => {
    const { data } = await GET(`${RS}/RuleVersions?$select=version,state_code,importedAt,ruleCount&$orderby=version`, katrin);
    assert.deepEqual(data.value.map((v) => [v.version, v.state_code]), [["2026-12", "ACTIVE"], ["2027-01", "IN_REVIEW"]]);
    for (const v of data.value) {
      assert.ok(v.importedAt);
      assert.ok(v.ruleCount >= 40, `${v.version}: ${v.ruleCount} rules`);
    }
  });

  it("E2: the tabs of 2027-01 with their state; HSE in review with 6 of 8 comments decided", async () => {
    const { data } = await GET(`${RS}/RuleVersions('2027-01')/tabs?$select=tab_code,state_code,stateText,signedOffBy`, katrin);
    const state = Object.fromEntries(data.value.map((t) => [t.tab_code, t.state_code]));
    assert.deepEqual(state, { GEN: "SIGNED_OFF", QUAL: "SIGNED_OFF", HR: "SIGNED_OFF", OT: "SIGNED_OFF", HSE: "IN_REVIEW", CYB: "NOT_IN_SCOPE", DP: "NOT_IN_SCOPE" });
    assert.equal(data.value.find((t) => t.tab_code === "HSE").stateText, "In review, 6 of 8 comments decided");
    const ot = data.value.find((t) => t.tab_code === "OT");
    assert.equal(ot.stateText, "Signed off");
    const { data: otNote } = await GET(`${RS}/${tabKey("OT")}?$select=signOffNote`, katrin);
    assert.match(otNote.signOffNote, /^By Ralf Neumann on /);
  });

  it("E3: one proposal per comment; the comment as written; row 245 needs a manual rule", async () => {
    const { data } = await GET(`${RS}/RuleVersions('2027-01')/proposals?$select=workbookRow,comment,proposedText,state_code,decisionText,productGroupName`, katrin);
    assert.equal(data.value.length, 8);
    const byRow = Object.fromEntries(data.value.map((p) => [p.workbookRow, p]));
    assert.equal(byRow[302].comment, "Yes for UK (CDM)");
    assert.equal(byRow[241].comment, "nur bei Montage beim Kunden vor Ort");
    assert.equal(byRow[302].proposedText, "Required if the country of the operating company is the United Kingdom.");
    assert.equal(byRow[245].proposedText, "No condition could be derived from the comment.");
    assert.equal(byRow[245].decisionText, "Open: needs a manual rule");
    assert.equal(byRow[302].productGroupName, "On-site installation services");
  });

  it("S10-11: the comment stays as written, also in German", async () => {
    const { data } = await GET(`${RS}/${proposalKey(241)}?$select=comment,proposedText`, as("katrin", "de"));
    assert.equal(data.comment, "nur bei Montage beim Kunden vor Ort");
    assert.match(data.proposedText, /^Gilt, wenn/);
  });

  it("S10-07: the rule list marks the rows with an open proposal as not yet decided", async () => {
    const { data } = await GET(`${RS}/RuleVersions('2027-01')/rules?$select=tab_code,workbookRow,proposalText,conditionText&$top=200`, katrin);
    const row = (tab, n) => data.value.find((r) => r.tab_code === tab && r.workbookRow === n);
    assert.equal(row("HSE", 302).proposalText, "Not yet decided: takes part in no check");
    assert.equal(row("HSE", 245).proposalText, "Not yet decided: takes part in no check");
    assert.equal(row("HSE", 118).proposalText, "Accepted");
    assert.equal(row("HSE", 214).proposalText, null);
    assert.equal(row("CYB", 12).proposalText, "Tab not in scope: takes part in no check");
    const { data: old } = await GET(`${RS}/RuleVersions('2026-12')/rules?$select=tab_code,workbookRow,proposalText&$filter=tab_code eq 'DP'`, katrin);
    assert.ok(old.value.length > 0);
    assert.ok(old.value.every((r) => r.proposalText === "Tab not signed off: takes part in no check"));
  });
});

describe("S10-02: an open proposal takes part in no check", () => {
  it("row 302 open: CDM is not demanded for On-site installation services in the United Kingdom, even with every tab signed off", async () => {
    assert.equal(demands(await checkWith2027("INSTALL", UK), "CDM"), false);
  });

  it("row 245 open: the HSE questionnaire is not demanded for Facility services performed on site", async () => {
    assert.equal(demands(await checkWith2027("FAC", DE, ON_SITE), "HSEQ"), false);
  });
});

describe("E10 to E12: who decides and what is refused (S10-03)", () => {
  it("E10: Sign Off Tab is not available while a row is open, with the reason; the service refuses it", async () => {
    const { data } = await GET(`${RS}/${tabKey("HSE")}?$select=signable,signOffNote`, katrin);
    assert.equal(data.signable, false);
    assert.equal(data.signOffNote, "Sign-off is possible when every row is decided: 2 of 8 rows are still open.");
    await refused(signOff("HSE", katrin), 409, /2 rows are still open/);
  });

  for (const [name, user] of [["jonas", jonas], ["anna", anna], ["miriam", miriam]]) {
    it(`E11: ${name} reads the proposals and cannot decide one or sign off the tab`, async () => {
      const { data } = await GET(`${RS}/${proposalKey(302)}?$select=decidable,decideNote`, user);
      assert.equal(data.decidable, false);
      assert.equal(data.decideNote, "Only Katrin Vogel, the owner of the HSE tab, decides this proposal.");
      await refused(act(302, "acceptProposal", {}, user), 403, /Only Katrin Vogel/);
      await refused(act(245, "correctProposal", { conditionType: "serviceOnSite" }, user), 403, /Only Katrin Vogel/);
      await refused(act(302, "rejectProposal", {}, user), 403, /Only Katrin Vogel/);
      await refused(signOff("HSE", user), 403, /Only Katrin Vogel/);
      assert.equal((await proposal(302)).state_code, "OPEN");
    });
  }

  it("E12: Reject for a row with the flag No* is refused; the row stays open", async () => {
    await refused(act(302, "rejectProposal", {}, katrin), 400, /flag No\*/);
    assert.equal((await proposal(302)).state_code, "OPEN");
  });

  it("row 245 cannot be accepted without a condition, nor corrected to no condition", async () => {
    await refused(act(245, "acceptProposal", {}, katrin), 400, /Choose Correct/);
    await refused(act(245, "correctProposal", { conditionType: "none" }, katrin), 400, /needs a condition/);
    await refused(act(245, "correctProposal", { conditionType: "valueAtLeast", conditionValue: "a lot" }, katrin), 400);
    assert.equal((await proposal(245)).state_code, "OPEN");
  });
});

describe("E4 to E6: Katrin decides and signs off (S10-02, S10-06)", () => {
  it("E4: Accept for row 302 takes the proposed condition, with her name and the time", async () => {
    const { data } = await GET(`${RS}/${proposalKey(302)}?$select=decidable,decideNote`, katrin);
    assert.equal(data.decidable, true);
    await act(302, "acceptProposal", {}, katrin);
    const p = await proposal(302);
    assert.equal(p.state_code, "ACCEPTED");
    assert.equal(p.decidedBy, "Katrin Vogel");
    assert.ok(p.decidedAt);
    assert.deepEqual([p.proposedConditionType_code, p.proposedConditionValue], ["countryIs", "GB"]);
    assert.deepEqual([p.finalConditionType_code, p.finalConditionValue], ["countryIs", "GB"]);
    const { data: shown } = await GET(`${RS}/${proposalKey(302)}?$select=decisionText,finalConditionText`, katrin);
    assert.match(shown.decisionText, /^Accepted by Katrin Vogel on /);
    assert.equal(shown.finalConditionText, "When the operating company is in United Kingdom");
  });

  it("E5: Correct for row 245 takes her condition; the record keeps the proposal", async () => {
    await act(245, "correctProposal", { conditionType: "serviceOnSite", conditionValue: "" }, katrin);
    const p = await proposal(245);
    assert.equal(p.state_code, "CORRECTED");
    assert.equal(p.decidedBy, "Katrin Vogel");
    assert.ok(p.decidedAt);
    assert.equal(p.proposedConditionType_code, "none");
    assert.equal(p.proposedText, "No condition could be derived from the comment.");
    assert.equal(p.comment, "check with HSE DE");
    assert.deepEqual([p.finalConditionType_code, p.finalConditionValue], ["serviceOnSite", null]);
  });

  it("S10-06: a decided proposal cannot be changed", async () => {
    const before = await proposal(302);
    await refused(act(302, "correctProposal", { conditionType: "countryIs", conditionValue: "DE" }, katrin), 409, /already decided/);
    await refused(act(245, "acceptProposal", {}, katrin), 409, /already decided/);
    assert.deepEqual(await proposal(302), before);
  });

  it("S10-02: the accepted condition and the corrected condition apply in the check", async () => {
    assert.equal(demands(await checkWith2027("INSTALL", UK), "CDM"), true);
    assert.equal(demands(await checkWith2027("INSTALL", DE), "CDM"), false);
    assert.equal(demands(await checkWith2027("FAC", DE, ON_SITE), "HSEQ"), true);
    assert.equal(demands(await checkWith2027("FAC", DE, { ...ON_SITE, performedOnSite: false }), "HSEQ"), false);
  });

  it("S10-04: the version cannot be activated before the HSE tab is signed off", async () => {
    await refused(activate("2027-01", miriam), 409, /not every tab in scope is signed off \(HSE\)/);
  });

  it("E6: Sign Off Tab is possible now; the tab shows Signed off with her name and the time", async () => {
    const { data } = await GET(`${RS}/${tabKey("HSE")}?$select=signable,signOffNote`, katrin);
    assert.equal(data.signable, true);
    await signOff("HSE", katrin);
    const { data: tab } = await GET(`${RS}/${tabKey("HSE")}?$select=state_code,stateText,signOffNote,signedOffBy,signedOffAt`, katrin);
    assert.equal(tab.state_code, "SIGNED_OFF");
    assert.equal(tab.signedOffBy, "Katrin Vogel");
    assert.equal(tab.stateText, "Signed off");
    assert.match(tab.signOffNote, /^By Katrin Vogel on /);
  });

  it("S10-06: a signed-off tab cannot be changed", async () => {
    await refused(signOff("HSE", katrin), 409, /cannot be changed/);
  });

  it("the history of 2027-01 records the decisions and the sign-off", async () => {
    const rows = await cds.ql.SELECT.from(`${DB}.HistoryEntries`).where({ objectType: "RuleVersion", objectKey: "2027-01" });
    assert.ok(rows.some((h) => h.event_code === "PROPOSAL_DECIDED" && h.detail === "HSE 302 ACCEPTED" && h.person === "Katrin Vogel"));
    assert.ok(rows.some((h) => h.event_code === "PROPOSAL_DECIDED" && h.detail === "HSE 245 CORRECTED" && h.person === "Katrin Vogel"));
    assert.ok(rows.some((h) => h.event_code === "TAB_SIGNED_OFF" && h.detail === "HSE" && h.person === "Katrin Vogel"));
  });
});

describe("E7 and E8: activation and its effect (S10-04, S10-05)", () => {
  it("S10-04: only miriam activates", async () => {
    for (const user of [katrin, jonas, anna]) await refused(activate("2027-01", user), 403, /Only the SLM process owner/);
    const { data } = await GET(`${RS}/RuleVersions('2027-01')?$select=activatable`, katrin);
    assert.equal(data.activatable, false);
  });

  it("E7: Miriam activates 2027-01; 2026-12 is superseded, and exactly one version is active", async () => {
    const { data } = await GET(`${RS}/RuleVersions('2027-01')?$select=activatable,activationNote`, miriam);
    assert.equal(data.activatable, true);
    assert.match(data.activationNote, /Activating makes 2027-01 the rule version of every result/);
    await activate("2027-01", miriam);
    const versions = await cds.ql.SELECT.from(`${DB}.RuleVersions`).orderBy("version");
    assert.deepEqual(versions.map((v) => [v.version, v.state_code]), [["2026-12", "SUPERSEDED"], ["2027-01", "ACTIVE"]]);
    assert.equal(versions.filter((v) => v.state_code === "ACTIVE").length, 1);
    assert.equal(versions[1].activatedBy, "Miriam Scholz");
    await refused(activate("2027-01", miriam), 409, /Only a version in review/);
  });

  it("E8: supplier 100590 has a gap for Construction site safety (CDM), source HSE tab, row 302", async () => {
    const { data } = await GET(
      `${R}/SupplierScopes('SCP-0006')?$select=ID,ruleVersion&$expand=productGroups($select=productGroup_code,status_code),requirements($select=requirement_code,state_code,tab_code,workbookRow,ruleVersion)`,
      anna,
    );
    assert.equal(data.ruleVersion, "2027-01");
    assert.equal(data.productGroups.find((g) => g.productGroup_code === "INSTALL").status_code, "GAP");
    const cdm = data.requirements.find((r) => r.requirement_code === "CDM");
    assert.deepEqual([cdm.state_code, cdm.tab_code, cdm.workbookRow, cdm.ruleVersion], ["MISSING", "HSE", 302, "2027-01"]);
  });

  it("E8: EXC-1003 is superseded, with System and the time; its supplier is Ready for Packaging materials", async () => {
    const r = await cds.ql.SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber: "EXC-1003" });
    assert.equal(r.state_code, "SUPERSEDED");
    const h = await cds.ql.SELECT.from(`${DB}.HistoryEntries`).where({ objectType: "ExceptionRequest", objectKey: "EXC-1003", event_code: "SUPERSEDED" });
    assert.equal(h.length, 1);
    assert.equal(h[0].person, "System");
    const { data } = await GET(`${R}/SupplierScopes('SCP-0005')?$select=ID&$expand=productGroups($select=productGroup_code,status_code)`, anna);
    assert.equal(data.productGroups.find((g) => g.productGroup_code === "PACK").status_code, "READY");
  });

  it("requests whose requirement the new version still demands are not superseded", async () => {
    const states = Object.fromEntries(
      (await cds.ql.SELECT.from(`${DB}.ExceptionRequests`).where({ requestNumber: { in: ["EXC-1005", "EXC-1007", "EXC-1009"] } })).map((r) => [r.requestNumber, r.state_code]),
    );
    assert.deepEqual(states, { "EXC-1005": "CONFIRMED", "EXC-1007": "REQUESTED", "EXC-1009": "REQUESTED" });
  });

  it("S10-05: every result names version 2027-01", async () => {
    await GET(`${R}/SupplierScopes?$select=ID`, anna);
    await GET(`${R}/PurchaseRequisitionItems?$select=requisitionNumber`, anna);
    const scopes = await cds.ql.SELECT.from(`${DB}.SupplierScopes`).columns("ID", "ruleVersion");
    assert.ok(scopes.length >= 18);
    assert.deepEqual([...new Set(scopes.map((s) => s.ruleVersion))], ["2027-01"]);
    const items = await cds.ql.SELECT.from(`${DB}.PurchaseRequisitionItems`).columns("requisitionNumber", "ruleVersion", "supplier_supplierNumber");
    assert.deepEqual([...new Set(items.filter((i) => i.supplier_supplierNumber).map((i) => i.ruleVersion))], ["2027-01"]);
  });

  it("the history records the activation and the superseded version", async () => {
    const rows = await cds.ql.SELECT.from(`${DB}.HistoryEntries`).where({ objectType: "RuleVersion" });
    assert.ok(rows.some((h) => h.objectKey === "2027-01" && h.event_code === "ACTIVATED" && h.person === "Miriam Scholz" && h.detail === "2026-12"));
    assert.ok(rows.some((h) => h.objectKey === "2026-12" && h.event_code === "SUPERSEDED" && h.detail === "2027-01"));
  });
});
