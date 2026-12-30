// Slice S8: the exception register, tested through the services without the UI (architecture 4.2).
// Demo steps C1 to C3, D1 to D5, D7 to D10, A11 and A12; acceptance criteria S8-02 to S8-07.
// The tests run in order and continue the demo, as the demo script does.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST } = cds.test(root);
const as = (username, locale) => ({ auth: { username, password: "" }, ...(locale ? { headers: { "Accept-Language": locale } } : {}) });
const anna = as("anna");
const ben = as("ben");
const jonas = as("jonas");
const katrin = as("katrin");
const miriam = as("miriam");
const R = "/odata/v4/readiness";
const D = "/odata/v4/decisions";
const S = "/odata/v4/slp";
const DB = "ws.procurement";

const reqKey = (scope, group, requirement) => `ScopeRequirements(scope_ID='${scope}',productGroup_code='${group}',requirement_code='${requirement}')`;
const prepare = (scope, group, requirement, user = anna) => POST(`${R}/${reqKey(scope, group, requirement)}/ReadinessService.prepareExceptionRequest`, {}, user);
const confirm = (action, justification, user = anna) => POST(`${R}/confirmAction`, { action, justification }, user);
const cancel = (action, user = anna) => POST(`${R}/cancelAction`, { action }, user);
const decide = (number, action, data, user) => POST(`${D}/ExceptionRequests('${number}')/DecisionService.${action}`, data, user);

async function requirement(scope, group, requirementCode, user = anna) {
  const { data } = await GET(`${R}/${reqKey(scope, group, requirementCode)}?$select=state_code,request_requestNumber,lastRequest_requestNumber,requestText`, user);
  return data;
}
async function groupStatus(scope, group) {
  const { data } = await GET(`${R}/SupplierScopes('${scope}')?$select=ID,coverageText&$expand=productGroups($select=productGroup_code,status_code)`, anna);
  return { status: data.productGroups.find((g) => g.productGroup_code === group).status_code, coverage: data.coverageText };
}
const request = (requestNumber) => cds.ql.SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber });
const requestCount = async () => (await cds.ql.SELECT.from(`${DB}.ExceptionRequests`)).length;
const cards = (requestNumber) => cds.ql.SELECT.from(`${DB}.DecisionCards`).where({ request_requestNumber: requestNumber }).orderBy("recipient");
const history = (requestNumber) =>
  cds.ql.SELECT.from(`${DB}.HistoryEntries`).where({ objectType: "ExceptionRequest", objectKey: requestNumber }).orderBy("time");
const localToday = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const inDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const refused = (promise, status, pattern) =>
  assert.rejects(promise, (e) => {
    assert.equal(e.response?.status ?? e.status, status, e.message);
    if (pattern) assert.match(e.response?.data?.error?.message ?? e.message, pattern);
    return true;
  });

let first; // the action prepared in C1

describe("C1 to C3: requesting an exception (S8-02, S8-03)", () => {
  it("C1: preparing returns recipient, object, acting person, the drafted justification and the effect, and creates no request", async () => {
    const before = await requestCount();
    const { data } = await prepare("SCP-0001", "INSTALL", "OTACC");
    first = data;
    assert.equal(data.name, "Request Exception");
    assert.equal(data.system, "OT, Operating Company A (Jonas Weber, Ben Krüger)");
    assert.equal(data.object, "Nordwind Metall GmbH · On-site installation services · OT access questionnaire · Rule: OT tab, row 57");
    assert.equal(data.actor, "Anna Becker");
    assert.match(data.content, /mechanical replacement parts/);
    assert.equal(data.aiGenerated, true);
    assert.equal(data.effect, "OT receives a card. Nothing changes in SAP Ariba SLP.");
    assert.equal(await requestCount(), before, "preparing creates no request");
  });

  it("the drafted justification exists in German", async () => {
    const { data } = await prepare("SCP-0001", "INSTALL", "OTACC", as("anna", "de"));
    assert.match(data.content, /mechanische Ersatzteile/);
    assert.equal(data.effect, "OT erhält eine Karte. In SAP Ariba SLP ändert sich nichts.");
    await cancel(data.id, anna);
    // This preparation replaced the one of C1 (S20, D-076); prepare again for the next tests
    first = (await prepare("SCP-0001", "INSTALL", "OTACC")).data;
  });

  it("confirmAction by another user than the one who prepared is refused", async () => {
    await refused(confirm(first.id, first.content, ben), 403, /prepared/);
  });

  it("Cancel discards the preparation: it can no longer be confirmed", async () => {
    const before = await requestCount();
    await cancel(first.id);
    await refused(confirm(first.id, first.content), 404, /cancelled/);
    assert.equal(await requestCount(), before);
  });

  it("an empty justification is refused", async () => {
    const { data } = await prepare("SCP-0001", "INSTALL", "OTACC");
    first = data;
    await refused(confirm(first.id, "   "), 400, /justification/);
  });

  it("C2: Confirm stores the justification as it is at Confirm, sends a card to each addressee and records the request", async () => {
    const edited = "Nordwind Metall GmbH replaces worn conveyor parts. It has no access to control systems, and our site team accompanies it.";
    const { data } = await confirm(first.id, edited);
    assert.equal(data.value, "EXC-1012");
    const r = await request("EXC-1012");
    assert.equal(r.justification, edited);
    assert.equal(r.state_code, "REQUESTED");
    assert.equal(r.requestedBy, "Anna Becker");
    assert.equal(r.requestedByUser, "anna");
    assert.equal(r.function_code, "OT");
    const c = await cards("EXC-1012");
    assert.deepEqual(c.map((x) => [x.recipient, x.recipientUser, x.state_code]), [["Ben Krüger", "ben", "OPEN"], ["Jonas Weber", "jonas", "OPEN"]]);
    assert.deepEqual((await history("EXC-1012")).map((h) => [h.event_code, h.person]), [["REQUESTED", "Anna Becker"]]);
    await refused(confirm(first.id, edited), 404);
  });

  it("C2: the row shows Exception pending; the product group still shows Gap because of the HSE questionnaire", async () => {
    const row = await requirement("SCP-0001", "INSTALL", "OTACC");
    assert.equal(row.state_code, "EXCEPTION_PENDING");
    assert.equal(row.request_requestNumber, "EXC-1012");
    assert.match(row.requestText, /^Exception pending: request EXC-1012 by Anna Becker of .+, waiting for OT\.$/);
    assert.equal((await groupStatus("SCP-0001", "INSTALL")).status, "GAP");
  });

  it("C3: a second open request for the same combination is refused and names the first", async () => {
    await refused(prepare("SCP-0001", "INSTALL", "OTACC", ben), 409, /EXC-1012 by Anna Becker/);
  });

  it("a request for a complete requirement is refused", async () => {
    await refused(prepare("SCP-0001", "INSTALL", "REG"), 409, /covered \(Complete\)/);
  });

  it("only a purchaser can request an exception", async () => {
    await refused(prepare("SCP-0001", "INSTALL", "HSEQ", jonas), 403);
  });
});

describe("D1 to D5, D9, D10: deciding an exception (S8-04, S8-05, S8-06)", () => {
  it("D1: the notification list shows the cards of the signed-in user, newest first, with the link and the card state", async () => {
    const { data } = await GET(`${D}/ExceptionRequests?$select=requestNumber,openText,cardStateText,supplierName&$orderby=requestedAt desc`, jonas);
    assert.deepEqual(
      data.value.map((r) => r.requestNumber),
      ["EXC-1012", "EXC-1011", "EXC-1007", "EXC-1003"],
    );
    assert.equal(data.value[0].openText, "Open request");
    assert.equal(data.value[0].supplierName, "Nordwind Metall GmbH");
    assert.deepEqual(data.value.map((r) => r.cardStateText), ["Open", "Open", "Open", "Decided"]);
  });

  it("a user without cards sees an empty list", async () => {
    const { data } = await GET(`${D}/ExceptionRequests?$select=requestNumber`, anna);
    assert.deepEqual(data.value, []);
  });

  it("D2: the decision screen names the signed-in person, the rule and the state today", async () => {
    const { data } = await GET(`${D}/ExceptionRequests('EXC-1012')?$select=requestNumber,signedInText,ruleText,stateTodayText,stateTodayCriticality,slpTodayText,justification,decidable`, jonas);
    assert.equal(data.signedInText, "Jonas Weber, representative of OT for Operating Company A. You can decide this request.");
    assert.equal(data.ruleText, "OT tab, row 57, rule version 2026-12");
    assert.equal(data.stateTodayText, "Exception pending");
    assert.equal(data.stateTodayCriticality, 2, "critical, as in the readiness view");
    assert.equal(data.slpTodayText, "Not sent to this supplier");
    assert.equal(data.decidable, true);
    const { data: holdings } = await GET(`${D}/ExceptionRequests('EXC-1012')/holdings?$select=requirement_code,state_code`, jonas);
    assert.ok(holdings.value.some((q) => q.requirement_code === "QUALQ" && q.state_code === "APPROVED"));
  });

  it("only a person of the directory for the function and operating company decides (anna, miriam, katrin refused)", async () => {
    const data = { reason: "Accompanied on site", reviewDate: inDays(365) };
    await refused(decide("EXC-1012", "confirmException", data, anna), 403, /your own request/);
    await refused(decide("EXC-1011", "confirmException", data, anna), 403, /approver directory for OT, Operating Company A/);
    await refused(decide("EXC-1012", "confirmException", data, miriam), 403, /approver directory/);
    await refused(decide("EXC-1012", "confirmException", data, katrin), 403, /approver directory for OT/);
    assert.equal((await request("EXC-1012")).state_code, "REQUESTED");
  });

  it("D10: the requester cannot decide the own request (ben, EXC-1011)", async () => {
    const { data } = await GET(`${D}/ExceptionRequests('EXC-1011')?$select=signedInText`, ben);
    assert.match(data.signedInText, /You requested this exception and cannot decide it/);
    await refused(decide("EXC-1011", "rejectException", { reason: "Not needed" }, ben), 403, /your own request/);
    await refused(decide("EXC-1011", "confirmException", { reason: "Fine", reviewDate: inDays(30) }, ben), 403, /your own request/);
  });

  it("D9: Confirm without a reason or without a review date in the future is refused and names the field", async () => {
    await refused(decide("EXC-1012", "confirmException", { reason: "", reviewDate: inDays(365) }, jonas), 400, /reason/);
    await refused(decide("EXC-1012", "confirmException", { reason: "Accompanied on site", reviewDate: null }, jonas), 400, /review date/);
    await refused(decide("EXC-1012", "confirmException", { reason: "Accompanied on site", reviewDate: localToday() }, jonas), 400, /not in the future/);
  });

  it("Reject without a reason and Return without a question are refused", async () => {
    await refused(decide("EXC-1012", "rejectException", { reason: " " }, jonas), 400, /reason/);
    await refused(decide("EXC-1012", "returnWithQuestion", { question: "" }, jonas), 400, /question/);
    assert.equal((await request("EXC-1012")).state_code, "REQUESTED");
  });

  it("D3: Confirm records the decision with the person and the time; the cards show Decided", async () => {
    const reviewDate = inDays(365);
    const { data } = await decide("EXC-1012", "confirmException", { reason: "Mechanical work only, accompanied on site.", reviewDate }, jonas);
    assert.equal(data.state_code, "CONFIRMED");
    const r = await request("EXC-1012");
    assert.equal(r.decidedBy, "Jonas Weber");
    assert.ok(r.decidedAt);
    assert.equal(r.reviewDate, reviewDate);
    assert.deepEqual((await cards("EXC-1012")).map((c) => c.state_code), ["DECIDED", "DECIDED"]);
    assert.deepEqual((await history("EXC-1012")).map((h) => [h.event_code, h.person]), [["REQUESTED", "Anna Becker"], ["CONFIRMED", "Jonas Weber"]]);
  });

  it("a decided request cannot be decided again", async () => {
    await refused(decide("EXC-1012", "rejectException", { reason: "Changed my mind" }, ben), 409, /no longer waiting/);
    await refused(decide("EXC-1012", "confirmException", { reason: "Again", reviewDate: inDays(100) }, jonas), 409);
  });

  it("D4: the OT row shows Exception confirmed with function, person, date, reason and review date; the group still shows Gap", async () => {
    const row = await requirement("SCP-0001", "INSTALL", "OTACC");
    assert.equal(row.state_code, "EXCEPTION_CONFIRMED");
    assert.match(row.requestText, /^Exception confirmed by OT: Jonas Weber on .+ \(request EXC-1012\)\. Reason: Mechanical work only, accompanied on site\. Review date: .+\.$/);
    assert.equal((await groupStatus("SCP-0001", "INSTALL")).status, "GAP");
  });

  it("S8-06: on the day after the review date the requirement is no longer covered", async () => {
    const { run } = await import("../srv/readiness/store.js");
    const r = await request("EXC-1012");
    const at = (date) => new Date(`${date}T12:00:00`);
    const next = new Date(at(r.reviewDate).getTime() + 24 * 60 * 60 * 1000);
    const stateOn = async (now) => {
      const result = await run({ supplier: "100482", operatingCompany: "OPCO_A", productGroups: ["INSTALL"], now });
      return result.groups[0].requirements.find((x) => x.requirement === "OTACC").state;
    };
    assert.equal(await stateOn(at(r.reviewDate)), "EXCEPTION_CONFIRMED");
    assert.equal(await stateOn(next), "MISSING");
  });

  it("D5: after the HSE questionnaire is approved in SAP Ariba SLP (simulated), the group shows Exception confirmed and 2 of 2", async () => {
    const key = "SlpQuestionnaires(supplier_supplierNumber='100482',requirement_code='HSEQ')";
    await POST(`${S}/${key}/SlpService.sendQuestionnaire`, {}, anna);
    await POST(`${S}/${key}/SlpService.approveQuestionnaire`, {}, anna);
    assert.equal((await requirement("SCP-0001", "INSTALL", "HSEQ")).state_code, "COMPLETE");
    assert.deepEqual(await groupStatus("SCP-0001", "INSTALL"), { status: "EXCEPTION_CONFIRMED", coverage: "2 of 2" });
  });
});

describe("D7, D8: returned and rejected requests", () => {
  it("D7: Return keeps the requirement Exception pending and shows the question", async () => {
    await decide("EXC-1007", "returnWithQuestion", { question: "Does the supplier connect any device to the plant network?" }, jonas);
    const row = await requirement("SCP-0010", "INSTALL", "OTACC");
    assert.equal(row.state_code, "EXCEPTION_PENDING");
    assert.match(row.requestText, /returned by Jonas Weber \(OT\) with a question: Does the supplier connect any device/);
    await refused(decide("EXC-1007", "confirmException", { reason: "x", reviewDate: inDays(30) }, jonas), 409, /Returned/);
  });

  it("D7: only the requester answers; the answer sends the request to the function again, with question and answer in its history", async () => {
    const path = `${R}/${reqKey("SCP-0010", "INSTALL", "OTACC")}/ReadinessService.answerQuestion`;
    await refused(POST(path, { answer: "No." }, ben), 403, /Anna Becker/);
    await refused(POST(path, { answer: "" }, anna), 400, /answer/);
    await POST(path, { answer: "No. It mounts mechanical parts only and brings no devices." }, anna);
    const r = await request("EXC-1007");
    assert.equal(r.state_code, "REQUESTED");
    assert.equal(r.question, "Does the supplier connect any device to the plant network?");
    assert.equal(r.answer, "No. It mounts mechanical parts only and brings no devices.");
    assert.deepEqual(
      (await history("EXC-1007")).map((h) => [h.event_code, h.person]),
      [["REQUESTED", "Anna Becker"], ["RETURNED", "Jonas Weber"], ["ANSWERED", "Anna Becker"]],
    );
    assert.equal((await requirement("SCP-0010", "INSTALL", "OTACC")).state_code, "EXCEPTION_PENDING");
  });

  it("a returned request can be withdrawn by its requester; its cards are no longer open", async () => {
    await decide("EXC-1007", "returnWithQuestion", { question: "Who accompanies the supplier on site?" }, ben);
    await POST(`${R}/${reqKey("SCP-0010", "INSTALL", "OTACC")}/ReadinessService.withdrawRequest`, {}, anna);
    assert.equal((await request("EXC-1007")).state_code, "WITHDRAWN");
    assert.deepEqual((await cards("EXC-1007")).map((c) => c.state_code), ["DECIDED", "DECIDED"]);
    const row = await requirement("SCP-0010", "INSTALL", "OTACC");
    assert.equal(row.state_code, "MISSING");
    assert.match(row.requestText, /withdrawn/);
  });

  it("D8: after a rejection the requirement is Missing again with the rejection and its reason, and a new request is possible", async () => {
    await decide("EXC-1009", "rejectException", { reason: "Relays may contain hazardous substances; the questionnaire is needed." }, katrin);
    const row = await requirement("SCP-0009", "ELEC", "HAZMAT");
    assert.equal(row.state_code, "MISSING");
    assert.match(row.requestText, /rejected by HSE: Katrin Vogel .+ Reason: Relays may contain hazardous substances/);
    assert.equal((await groupStatus("SCP-0009", "ELEC")).status, "GAP");
    const { data } = await prepare("SCP-0009", "ELEC", "HAZMAT");
    assert.equal(data.aiGenerated, false, "no prepared justification for this requirement");
    assert.equal(data.content, "");
    await cancel(data.id);
  });

  it("the negative state is used only for a rejected request", async () => {
    const { data } = await GET(`${R}/ExceptionRequests?$select=state_code,criticality`, anna);
    for (const r of data.value) assert.equal(r.criticality === 1, r.state_code === "REJECTED", `${r.state_code} has criticality ${r.criticality}`);
    assert.ok(data.value.some((r) => r.state_code === "REJECTED"));
  });
});

describe("S8-07: directory and completed questionnaires", () => {
  it("a request for a function without a directory entry for the operating company is refused with that reason", async () => {
    const where = { supplier_supplierNumber: "100411", requirement_code: "HRQ" };
    const before = await cds.ql.SELECT.one.from(`${DB}.SupplierQuestionnaires`).where(where);
    await cds.ql.UPDATE(`${DB}.SupplierQuestionnaires`).set({ state_code: "NOT_SENT" }).where(where);
    try {
      await refused(prepare("SCP-0012", "STEEL", "HRQ"), 409, /Nobody is named in the approver directory for Human Rights, Operating Company B/);
    } finally {
      await cds.ql.UPDATE(`${DB}.SupplierQuestionnaires`).set({ state_code: before.state_code }).where(where);
    }
  });

  it("when a questionnaire becomes complete while its request is open, the request is closed", async () => {
    assert.equal((await request("EXC-1011")).state_code, "REQUESTED");
    await POST(`${S}/SlpQuestionnaires(supplier_supplierNumber='100497',requirement_code='OTACC')/SlpService.approveQuestionnaire`, {}, anna);
    const row = await requirement("SCP-0017", "INSTALL", "OTACC");
    assert.equal(row.state_code, "COMPLETE");
    assert.equal((await request("EXC-1011")).state_code, "CLOSED");
    assert.ok((await cards("EXC-1011")).every((c) => c.state_code === "DECIDED"));
    assert.deepEqual((await history("EXC-1011")).map((h) => [h.event_code, h.person]).at(-1), ["CLOSED", "System"]);
  });
});

describe("A11, A12: confirmed and due exceptions in the readiness view", () => {
  it("A11: Hansekontor Elektronik GmbH shows Exception confirmed with function, person, date, reason and review date", async () => {
    assert.equal((await groupStatus("SCP-0004", "ELEC")).status, "EXCEPTION_CONFIRMED");
    const row = await requirement("SCP-0004", "ELEC", "HAZMAT");
    assert.equal(row.state_code, "EXCEPTION_CONFIRMED");
    assert.match(row.requestText, /^Exception confirmed by HSE: Katrin Vogel on .+ \(request EXC-1005\)\. Reason: Sealed goods/);
  });

  it("A12: the requirement of EXC-1010 is a gap again, and its history shows Due for review", async () => {
    const row = await requirement("SCP-0008", "LOGI", "HAZMAT");
    assert.equal(row.state_code, "MISSING");
    assert.equal(row.lastRequest_requestNumber, "EXC-1010");
    assert.match(row.requestText, /EXC-1010 of HSE is due for review since its review date/);
    assert.deepEqual((await history("EXC-1010")).map((h) => h.event_code), ["REQUESTED", "CONFIRMED", "DUE_FOR_REVIEW"]);
    const { data } = await GET(`${R}/${reqKey("SCP-0008", "LOGI", "HAZMAT")}/requests?$select=requestNumber,state_code,criticality`, anna);
    assert.deepEqual(data.value.map((r) => [r.requestNumber, r.state_code, r.criticality]), [["EXC-1010", "DUE_FOR_REVIEW", 2]]);
  });

  it("the texts of a request exist in German", async () => {
    const { data } = await GET(`${R}/${reqKey("SCP-0004", "ELEC", "HAZMAT")}?$select=requestText`, as("anna", "de"));
    assert.match(data.requestText, /^Ausnahme bestätigt von HSE: Katrin Vogel am .+ Grund: /);
  });
});
