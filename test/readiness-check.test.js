// Tests of the readiness check (S1-02, S1-03): every row of the three tables of the architecture
// document, section 3, a requirement needed by two items, and a product group without rules.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { check, Criticality, Result, Summary } from "../srv/readiness/check.js";

const ASOF = "2026-11-30";
const rule = (productGroup, requirement, workbookRow = 1) => ({ productGroup, requirement, ruleVersion: 7, workbookRow });
const state = (requirement, s, extra = {}) => ({ requirement, state: s, stateSince: "2026-11-18", ...extra });
const request = (requirement, status, requestedAt = "2026-11-20T10:00:00Z", requestNumber = "EXC-1") => ({
  requirement, status, requestedAt, requestNumber,
});

/** Result of a single requirement REQ of group G with the given state. */
function one(qualification, exceptions = []) {
  const out = check({
    productGroups: ["G"],
    rules: [rule("G", "REQ")],
    qualifications: qualification ? [qualification] : [],
    exceptions,
    asOf: ASOF,
  });
  return out.results[0];
}

describe("S1-03 result per requirement (table 1)", () => {
  for (const s of ["COMPLETE", "APPROVED"]) {
    it(`${s} and not past "valid to" is Met`, () => {
      assert.equal(one(state("REQ", s)).result, Result.Met);
      assert.equal(one(state("REQ", s, { validTo: "2026-12-31" })).result, Result.Met);
      assert.equal(one(state("REQ", s, { validTo: ASOF })).result, Result.Met);
    });
  }

  it("Not requested is Gap: missing", () => {
    assert.equal(one(state("REQ", "NOT_REQUESTED")).result, Result.Missing);
  });

  it("no state in SAP Ariba SLP at all is Gap: missing, shown as Not requested", () => {
    const r = one(null);
    assert.equal(r.result, Result.Missing);
    assert.equal(r.state, "NOT_REQUESTED");
  });

  for (const s of ["REQUESTED", "WITH_SUPPLIER", "IN_APPROVAL"]) {
    it(`${s} is Gap: in progress`, () => {
      assert.equal(one(state("REQ", s)).result, Result.InProgress);
    });
  }

  it('Approved past "valid to" is Gap: expired', () => {
    assert.equal(one(state("REQ", "APPROVED", { validTo: "2026-11-29" })).result, Result.Expired);
  });

  it("Expired is Gap: expired", () => {
    assert.equal(one(state("REQ", "EXPIRED")).result, Result.Expired);
  });

  it("counts the days in the state up to the date of the check", () => {
    assert.equal(one(state("REQ", "WITH_SUPPLIER")).daysInState, 12);
  });
});

describe("S1-03 exception state per requirement (table 2)", () => {
  it("is none without a request", () => {
    assert.equal(one(state("REQ", "NOT_REQUESTED")).exception, "NONE");
  });

  for (const status of ["REQUESTED", "CONFIRMED", "REJECTED"]) {
    it(`is ${status} with a request in that state`, () => {
      const r = one(state("REQ", "NOT_REQUESTED"), [request("REQ", status)]);
      assert.equal(r.exception, status);
      assert.equal(r.exceptionRequest, "EXC-1");
    });
  }

  it("takes the last request of the order for the requirement", () => {
    const r = one(state("REQ", "NOT_REQUESTED"), [
      request("REQ", "REJECTED", "2026-11-10T10:00:00Z", "EXC-1"),
      request("REQ", "CONFIRMED", "2026-11-20T10:00:00Z", "EXC-2"),
    ]);
    assert.equal(r.exception, "CONFIRMED");
    assert.equal(r.exceptionRequest, "EXC-2");
  });
});

describe("S1-03 summary of the order (table 3)", () => {
  const rules = [rule("G", "A"), rule("G", "B")];
  const summary = (qualifications, exceptions = []) =>
    check({ productGroups: ["G"], rules, qualifications, exceptions, asOf: ASOF }).summary;

  it("is Complete with the positive state when no requirement is a gap", () => {
    const s = summary([state("A", "COMPLETE"), state("B", "APPROVED")]);
    assert.equal(s.status, Summary.Complete);
    assert.equal(s.criticality, Criticality.Positive);
    assert.equal(s.warning, false);
  });

  it('is "n gaps" with the critical state while a gap has no confirmed exception', () => {
    const s = summary([state("A", "NOT_REQUESTED"), state("B", "WITH_SUPPLIER")], [request("A", "REQUESTED")]);
    assert.equal(s.status, Summary.Gaps);
    assert.equal(s.openGaps, 2);
    assert.equal(s.criticality, Criticality.Critical);
    assert.equal(s.warning, true);
  });

  it("counts only the gaps without a confirmed exception", () => {
    const s = summary([state("A", "NOT_REQUESTED"), state("B", "WITH_SUPPLIER")], [request("A", "CONFIRMED")]);
    assert.equal(s.status, Summary.Gaps);
    assert.equal(s.gaps, 2);
    assert.equal(s.openGaps, 1);
  });

  it("is Exception confirmed with the information state when every gap has a confirmed exception", () => {
    const s = summary([state("A", "COMPLETE"), state("B", "NOT_REQUESTED")], [request("B", "CONFIRMED")]);
    assert.equal(s.status, Summary.ExceptionConfirmed);
    assert.equal(s.criticality, Criticality.Information);
    assert.equal(s.warning, false);
  });

  it("never uses the negative (error) state", () => {
    const all = [
      summary([state("A", "COMPLETE"), state("B", "COMPLETE")]),
      summary([state("A", "EXPIRED"), state("B", "NOT_REQUESTED")], [request("A", "REJECTED")]),
      summary([state("A", "EXPIRED"), state("B", "COMPLETE")], [request("A", "CONFIRMED")]),
    ];
    for (const s of all) assert.ok([Criticality.Positive, Criticality.Critical, Criticality.Information].includes(s.criticality));
  });
});

describe("S1-03 special cases", () => {
  it("lists a requirement that two items need once", () => {
    const out = check({
      productGroups: ["G1", "G2"],
      rules: [rule("G1", "A", 12), rule("G1", "B", 13), rule("G2", "A", 20)],
      qualifications: [state("A", "COMPLETE"), state("B", "COMPLETE")],
      exceptions: [],
      asOf: ASOF,
    });
    assert.deepEqual(out.results.map((r) => r.requirement), ["A", "B"]);
    assert.equal(out.results[0].workbookRow, 12);
  });

  it("gives no requirement and Complete for a product group without rules, and names that group", () => {
    const out = check({ productGroups: ["NONE"], rules: [rule("G", "A")], qualifications: [], exceptions: [], asOf: ASOF });
    assert.equal(out.results.length, 0);
    assert.equal(out.summary.status, Summary.Complete);
    assert.deepEqual(out.summary.productGroupsWithoutRules, ["NONE"]);
  });

  it("gives the same output for the same input", () => {
    const input = { productGroups: ["G"], rules: [rule("G", "A")], qualifications: [state("A", "WITH_SUPPLIER")], exceptions: [], asOf: ASOF };
    assert.deepEqual(check(input), check(input));
  });
});

describe("S1-02 the result follows the rules and the states", () => {
  const base = { productGroups: ["G"], qualifications: [state("A", "COMPLETE")], exceptions: [], asOf: ASOF };

  it("changes when a rule is added", () => {
    assert.equal(check({ ...base, rules: [rule("G", "A")] }).summary.status, Summary.Complete);
    assert.equal(check({ ...base, rules: [rule("G", "A"), rule("G", "B")] }).summary.status, Summary.Gaps);
  });

  it("changes when a state changes", () => {
    const rules = [rule("G", "A")];
    assert.equal(check({ ...base, rules }).summary.status, Summary.Complete);
    assert.equal(check({ ...base, rules, qualifications: [state("A", "REQUESTED")] }).summary.status, Summary.Gaps);
  });
});
