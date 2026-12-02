// S6-04 and S6-07: the readiness check of PROTOTYPE-ARCHITECTURE.md, section 3, as a pure
// function. One test per row of the tables in sections 3.1 to 3.4, and the special cases the
// slice names. No database, no clock: today's date is passed in.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Action, Criticality, State, Status, check, coverage, nextActions, participatingRules } from "../srv/readiness/check.js";

const TODAY = "2026-12-02";
const DE = { code: "OPCO_A", country: "DE" };
const GB = { code: "OPCO_B", country: "GB" };
const SIGNED = [
  { tab: "GEN", function: "PROC", state: "SIGNED_OFF" },
  { tab: "QUAL", function: "QUAL", state: "SIGNED_OFF" },
  { tab: "HSE", function: "HSE", state: "SIGNED_OFF" },
  { tab: "OT", function: "OT", state: "SIGNED_OFF" },
  { tab: "CYB", function: "CYB", state: "IN_REVIEW" },
];

function rule(tab, row, productGroup, requirement, extra = {}) {
  return { tab, row, productGroup, requirement, function: tab, flag: "YES", conditionType: "none", conditionValue: null, operatingCompany: null, country: null, ...extra };
}

/** Runs the check for one product group and returns that group's result. */
function one({ rules, group = "G", questionnaires = [], requests = [], operatingCompany = DE, tabs = SIGNED, item = null, workbookGroups = [] }) {
  return check({ productGroups: [group], workbookGroups, operatingCompany, rules, tabs, ruleVersion: "2026-12", questionnaires, requests, today: TODAY, item }).groups[0];
}

const complete = (requirement) => ({ requirement, state: "REGISTERED" });
const reqOf = (result, requirement) => result.requirements.find((r) => r.requirement === requirement);

describe("3.1 which requirements apply", () => {
  it("a rule with flag Yes for the product group, the operating company and the country applies", () => {
    const r = one({ rules: [rule("QUAL", 1, "G", "Q", { operatingCompany: "OPCO_A", country: "DE" })] });
    assert.deepEqual(r.requirements.map((x) => x.requirement), ["Q"]);
    assert.equal(reqOf(r, "Q").because, null);
  });

  it("a rule with flag Yes for another country does not apply", () => {
    const r = one({ rules: [rule("QUAL", 1, "G", "Q"), rule("HSE", 2, "G", "H", { country: "DE" })], operatingCompany: GB });
    assert.deepEqual(r.requirements.map((x) => x.requirement), ["Q"]);
  });

  it("a rule with flag No* and countryIs applies if the country matches, and not otherwise", () => {
    const rules = [rule("QUAL", 1, "G", "Q"), rule("HSE", 2, "G", "CDM", { flag: "NO_STAR", conditionType: "countryIs", conditionValue: "GB" })];
    assert.deepEqual(one({ rules, operatingCompany: GB }).requirements.map((x) => x.requirement).sort(), ["CDM", "Q"]);
    assert.deepEqual(one({ rules, operatingCompany: DE }).requirements.map((x) => x.requirement), ["Q"]);
  });

  it("a rule with flag No* whose condition needs purchase data is listed apart without an item, and does not count for the status", () => {
    const rules = [rule("QUAL", 1, "G", "Q"), rule("QUAL", 2, "G", "QME", { flag: "NO_STAR", conditionType: "valueAtLeast", conditionValue: "50000" })];
    const r = one({ rules, questionnaires: [complete("Q")] });
    assert.deepEqual(r.requirements.map((x) => x.requirement), ["Q"]);
    assert.deepEqual(r.conditional.map((x) => [x.requirement, x.conditionType, x.conditionValue]), [["QME", "valueAtLeast", "50000"]]);
    assert.equal(r.status, Status.Ready);
  });

  it("the same rule with an item applies if the condition holds and says why", () => {
    const rules = [rule("QUAL", 2, "G", "QME", { flag: "NO_STAR", conditionType: "valueAtLeast", conditionValue: "50000" })];
    const high = one({ rules, item: { kind: "MATERIAL", performedOnSite: false, value: 62400 } });
    assert.deepEqual(reqOf(high, "QME").because, { conditionType: "valueAtLeast", conditionValue: "50000" });
    assert.equal(high.status, Status.Gap);
    const low = one({ rules, item: { kind: "MATERIAL", performedOnSite: false, value: 40000 } });
    assert.deepEqual([low.requirements.length, low.conditional.length], [0, 0]);
  });

  it("serviceOnSite holds only for a service performed on site", () => {
    const rules = [rule("HSE", 3, "G", "H", { flag: "NO_STAR", conditionType: "serviceOnSite" })];
    assert.equal(one({ rules, item: { kind: "SERVICE", performedOnSite: true, value: 1 } }).requirements.length, 1);
    assert.equal(one({ rules, item: { kind: "SERVICE", performedOnSite: false, value: 1 } }).requirements.length, 0);
    assert.equal(one({ rules, item: { kind: "MATERIAL", performedOnSite: true, value: 1 } }).requirements.length, 0);
  });

  it("flag No and flag N/A do not apply", () => {
    const rules = [rule("QUAL", 1, "G", "Q"), rule("QUAL", 2, "G", "N", { flag: "NO" }), rule("QUAL", 3, "G", "A", { flag: "NA" })];
    assert.deepEqual(one({ rules }).requirements.map((x) => x.requirement), ["Q"]);
  });

  it("a No* rule without a condition never applies (D-040)", () => {
    const rules = [rule("QUAL", 1, "G", "Q"), rule("HSE", 2, "G", "H", { flag: "NO_STAR" })];
    assert.deepEqual(one({ rules }).requirements.map((x) => x.requirement), ["Q"]);
  });

  it("a tab that is not signed off: its rules are left out and its function is named as not covered", () => {
    const rules = [rule("QUAL", 1, "G", "Q"), rule("CYB", 2, "G", "C")];
    const result = check({ productGroups: ["G"], operatingCompany: DE, rules, tabs: SIGNED, questionnaires: [], requests: [], today: TODAY });
    assert.deepEqual(result.groups[0].requirements.map((x) => x.requirement), ["Q"]);
    assert.deepEqual(result.functionsNotCovered, ["CYB"]);
    assert.ok(result.functionsCovered.includes("QUAL"));
  });

  it("no rule that takes part mentions the product group: no requirement, status Not checked with the reason", () => {
    const r = one({ rules: [rule("QUAL", 1, "OTHER", "Q"), rule("CYB", 2, "G", "C")] });
    assert.deepEqual([r.status, r.criticality, r.reason, r.requirements.length], [Status.NotChecked, Criticality.Neutral, "NO_RULE", 0]);
  });

  it("a product group without rules is Not checked, while a rule for every workbook group does not cover it", () => {
    const rules = [rule("GEN", 3, null, "REG")];
    assert.equal(one({ rules, group: "DRONE", workbookGroups: ["STEEL"] }).status, Status.NotChecked);
    assert.deepEqual(one({ rules, group: "STEEL", workbookGroups: ["STEEL"] }).requirements.map((x) => x.requirement), ["REG"]);
  });

  it("a requirement that several rules demand appears once, with both rules as source", () => {
    const r = one({ rules: [rule("QUAL", 1, "G", "Q"), rule("OT", 9, "G", "Q")] });
    assert.equal(r.requirements.length, 1);
    assert.deepEqual(r.requirements[0].rules, [{ tab: "OT", row: 9 }, { tab: "QUAL", row: 1 }]);
  });
});

describe("2.2 rules that take part", () => {
  it("a rule whose proposal is open takes part in no check", () => {
    const rules = [rule("HSE", 302, "G", "CDM", { flag: "NO_STAR", proposal: { state: "OPEN", finalConditionType: null } })];
    assert.deepEqual(participatingRules(rules, SIGNED), []);
    assert.equal(one({ rules, operatingCompany: GB }).status, Status.NotChecked);
  });

  it("an accepted or corrected proposal gives the rule its final condition", () => {
    const accepted = rule("HSE", 302, "G", "CDM", { flag: "NO_STAR", proposal: { state: "ACCEPTED", finalConditionType: "countryIs", finalConditionValue: "GB" } });
    assert.equal(one({ rules: [accepted], operatingCompany: GB }).requirements.length, 1);
    assert.equal(one({ rules: [accepted], operatingCompany: DE }).requirements.length, 0);
    const corrected = rule("HSE", 262, "G", "H", { flag: "NO_STAR", proposal: { state: "CORRECTED", finalConditionType: "serviceOnSite" } });
    assert.equal(one({ rules: [corrected], item: { kind: "SERVICE", performedOnSite: true, value: 1 } }).requirements.length, 1);
  });

  it("a rejected proposal leaves the row to its flag alone", () => {
    const rejected = rule("HSE", 5, "G", "H", { proposal: { state: "REJECTED" } });
    assert.equal(one({ rules: [rejected] }).requirements.length, 1);
  });
});

describe("3.2 state of a requirement from SAP Ariba SLP", () => {
  const rules = [rule("QUAL", 1, "G", "Q")];
  const stateOf = (questionnaire, requests = []) => one({ rules, questionnaires: questionnaire ? [{ requirement: "Q", ...questionnaire }] : [], requests }).requirements[0];

  it("Registered is Complete", () => assert.equal(stateOf({ state: "REGISTERED" }).state, State.Complete));
  it("Approved and not past valid to is Complete", () => assert.equal(stateOf({ state: "APPROVED", validTo: TODAY }).state, State.Complete));
  it("Sent to supplier is In progress", () => assert.equal(stateOf({ state: "SENT" }).state, State.InProgress));
  it("In approval is In progress", () => assert.equal(stateOf({ state: "IN_APPROVAL" }).state, State.InProgress));
  it("Not sent is Missing", () => assert.equal(stateOf({ state: "NOT_SENT" }).state, State.Missing));
  it("no questionnaire at all is Missing", () => assert.equal(stateOf(null).state, State.Missing));
  it("Approved and past valid to is Expired", () => assert.equal(stateOf({ state: "APPROVED", validTo: "2026-11-02" }).state, State.Expired));

  it("no supplier (look-up): no state and no status", () => {
    const r = check({ productGroups: ["G"], operatingCompany: DE, rules, tabs: SIGNED, questionnaires: null, requests: [], today: TODAY }).groups[0];
    assert.deepEqual([r.status, r.requirements[0].state, r.requirements[0].criticality], [null, null, null]);
  });
});

describe("3.2 state of a requirement from the register", () => {
  const rules = [rule("QUAL", 1, "G", "Q")];
  const request = (state, extra = {}) => ({ requestNumber: "EXC-1", productGroup: "G", requirement: "Q", state, reviewDate: null, ...extra });
  const stateOf = (requests, questionnaire = { state: "NOT_SENT" }) => one({ rules, questionnaires: [{ requirement: "Q", ...questionnaire }], requests }).requirements[0];

  it("confirmed with a review date today or later is Exception confirmed", () => {
    assert.equal(stateOf([request("CONFIRMED", { reviewDate: TODAY })]).state, State.ExceptionConfirmed);
    assert.equal(stateOf([request("CONFIRMED", { reviewDate: "2027-06-01" })]).request.requestNumber, "EXC-1");
  });
  it("requested is Exception pending", () => assert.equal(stateOf([request("REQUESTED")]).state, State.ExceptionPending));
  it("returned is Exception pending", () => assert.equal(stateOf([request("RETURNED")]).state, State.ExceptionPending));
  for (const s of ["REJECTED", "DUE_FOR_REVIEW", "SUPERSEDED", "WITHDRAWN", "CLOSED"]) {
    it(`${s.toLowerCase()} leaves the state from SAP Ariba SLP`, () => assert.equal(stateOf([request(s, { reviewDate: "2027-06-01" })]).state, State.Missing));
  }
  it("confirmed past its review date does not cover the requirement (D-038)", () => {
    assert.equal(stateOf([request("CONFIRMED", { reviewDate: "2026-12-01" })], { state: "APPROVED", validTo: "2026-01-01" }).state, State.Expired);
  });
  it("a request for another product group does not count", () => {
    assert.equal(stateOf([request("CONFIRMED", { productGroup: "OTHER", reviewDate: "2027-06-01" })]).state, State.Missing);
  });
  it("a complete requirement stays complete whatever the register says", () => {
    assert.equal(stateOf([request("REQUESTED")], { state: "REGISTERED" }).state, State.Complete);
  });
});

describe("3.3 status of a product group", () => {
  const rules = [rule("QUAL", 1, "G", "A"), rule("QUAL", 2, "G", "B")];
  const run = (b, requests = []) => one({ rules, questionnaires: [complete("A"), { requirement: "B", state: "NOT_SENT" }].map((q) => (q.requirement === "B" && b ? { requirement: "B", state: b } : q)), requests });
  const req = (state, reviewDate = null) => [{ requestNumber: "EXC-2", productGroup: "G", requirement: "B", state, reviewDate }];

  it("every requirement complete: Ready, positive", () => assert.deepEqual([run("REGISTERED").status, run("REGISTERED").criticality], [Status.Ready, Criticality.Positive]));
  it("complete or confirmed exception, at least one by exception: Exception confirmed, positive", () => {
    const r = run(null, req("CONFIRMED", "2027-01-01"));
    assert.deepEqual([r.status, r.criticality], [Status.ExceptionConfirmed, Criticality.Positive]);
  });
  it("every requirement not covered has a pending request: Exception pending, critical", () => {
    const r = run(null, req("REQUESTED"));
    assert.deepEqual([r.status, r.criticality], [Status.ExceptionPending, Criticality.Critical]);
  });
  it("at least one requirement not covered without a request: Gap, critical", () => {
    const r = run(null);
    assert.deepEqual([r.status, r.criticality], [Status.Gap, Criticality.Critical]);
  });
  it("a pending request for one gap and another gap without: Gap", () => {
    const r = one({ rules: [...rules, rule("QUAL", 3, "G", "C")], questionnaires: [complete("A")], requests: req("REQUESTED") });
    assert.equal(r.status, Status.Gap);
  });
  it("no rule covers the product group: Not checked, neutral", () => {
    const r = one({ rules, group: "H" });
    assert.deepEqual([r.status, r.criticality], [Status.NotChecked, Criticality.Neutral]);
  });
  it("requirement states: positive for Complete and Exception confirmed, critical otherwise", () => {
    assert.equal(run("REGISTERED").requirements[1].criticality, Criticality.Positive);
    assert.equal(run(null, req("CONFIRMED", "2027-01-01")).requirements[1].criticality, Criticality.Positive);
    for (const [b, requests] of [["SENT", []], ["NOT_SENT", []], ["NOT_SENT", req("REQUESTED")]]) {
      assert.equal(run(b, requests).requirements[1].criticality, Criticality.Critical);
    }
    assert.equal(one({ rules, questionnaires: [complete("A"), { requirement: "B", state: "APPROVED", validTo: "2026-01-01" }] }).requirements[1].criticality, Criticality.Critical);
  });
});

describe("3.4 next actions", () => {
  it("Missing: send the questionnaire, request an exception", () => assert.deepEqual(nextActions(State.Missing), [Action.SendQuestionnaire, Action.RequestException]));
  it("In progress: wait, request an exception", () => assert.deepEqual(nextActions(State.InProgress), [Action.Wait, Action.RequestException]));
  it("Expired: open in SAP Ariba SLP, request an exception", () => assert.deepEqual(nextActions(State.Expired), [Action.OpenInSlp, Action.RequestException]));
  it("Exception pending with a returned request: answer the question", () => assert.deepEqual(nextActions(State.ExceptionPending, { state: "RETURNED" }), [Action.AnswerQuestion]));
  it("Complete, Exception confirmed, Exception pending: none", () => {
    for (const s of [State.Complete, State.ExceptionConfirmed]) assert.deepEqual(nextActions(s), []);
    assert.deepEqual(nextActions(State.ExceptionPending, { state: "REQUESTED" }), []);
  });
  it("the check puts the next actions on each requirement", () => {
    const r = one({ rules: [rule("QUAL", 1, "G", "Q")], questionnaires: [{ requirement: "Q", state: "SENT" }] });
    assert.deepEqual(r.requirements[0].nextActions, [Action.Wait, Action.RequestException]);
  });
});

describe("Properties of the function", () => {
  const input = () => ({
    productGroups: ["G", "H", "X"],
    operatingCompany: DE,
    rules: [rule("QUAL", 1, "G", "A"), rule("QUAL", 2, "H", "B"), rule("HSE", 3, "G", "C", { flag: "NO_STAR", conditionType: "valueAtLeast", conditionValue: "10" })],
    tabs: SIGNED,
    ruleVersion: "2026-12",
    questionnaires: [{ requirement: "A", state: "APPROVED", validTo: "2026-01-01" }, { requirement: "B", state: "SENT" }],
    requests: [{ requestNumber: "EXC-3", productGroup: "H", requirement: "B", state: "RETURNED" }],
    today: TODAY,
  });

  it("gives the same output for the same input", () => assert.deepEqual(check(input()), check(input())));

  it("S6-07: no value of the check maps to the negative state", () => {
    const values = [];
    const walk = (v, key) => {
      if (Array.isArray(v)) v.forEach((x) => walk(x));
      else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => walk(x, k));
      else if (key === "criticality") values.push(v);
    };
    const cases = [input(), { ...input(), item: { kind: "SERVICE", performedOnSite: true, value: 99 } }, { ...input(), questionnaires: null }];
    for (const states of ["REGISTERED", "APPROVED", "SENT", "IN_APPROVAL", "NOT_SENT"]) {
      cases.push({ ...input(), questionnaires: [{ requirement: "A", state: states }, { requirement: "B", state: states }] });
    }
    for (const c of cases) walk(check(c));
    assert.ok(values.length > 10);
    assert.ok(values.every((v) => v === null || [Criticality.Neutral, Criticality.Critical, Criticality.Positive].includes(v)));
    assert.ok(!values.includes(1));
    for (const statuses of [["GAP"], ["READY"], ["NOT_CHECKED"], ["EXCEPTION_PENDING", "READY"]]) {
      assert.notEqual(coverage(statuses.map((status) => ({ status }))).criticality, 1);
    }
  });
});

describe("D-037 product groups covered", () => {
  const c = (...statuses) => coverage(statuses.map((status) => ({ status })));
  it("all covered: positive", () => assert.deepEqual(c("READY", "EXCEPTION_CONFIRMED"), { covered: 2, total: 2, criticality: Criticality.Positive }));
  it("one gap: critical", () => assert.deepEqual(c("READY", "GAP"), { covered: 1, total: 2, criticality: Criticality.Critical }));
  it("one pending: critical", () => assert.equal(c("EXCEPTION_PENDING").criticality, Criticality.Critical));
  it("only not checked: neutral", () => assert.deepEqual(c("NOT_CHECKED"), { covered: 0, total: 1, criticality: Criticality.Neutral }));
});
