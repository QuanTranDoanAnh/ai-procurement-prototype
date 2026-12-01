// Tests of the scripted assistant and the exception request through the service, without the UI
// (S2-01, S2-04 to S2-06, S2-08, S2-09, S2-11; architecture sections 4.1 and 5).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST, PATCH } = cds.test(root);
const as = (username, headers = {}) => ({ auth: { username, password: "" }, headers });
const S = "/odata/v4/readiness";
const order = (n, active = true) => `${S}/PurchaseOrders(orderNumber='${n}',IsActiveEntity=${active})`;
const status = (p) => p.then((r) => r.status, (e) => e.response?.status ?? e.status);
const ask = async (n, text, user = "anna", headers = {}) => (await POST(`${S}/ask`, { order: n, text }, as(user, headers))).data.value;
const requests = async (n) => (await GET(`${S}/ExceptionRequests?$filter=order_orderNumber eq '${n}'`, as("anna"))).data.value;
const row = async (n, req) =>
  (await GET(`${order(n)}/readinessResults(order_orderNumber='${n}',requirement_code='${req}',IsActiveEntity=true)?$select=exceptionState_code,exceptionText`, as("anna"))).data;

let prepared; // the prepared action of A6

describe("S2-01 demo steps A5 to A8 on 4500018731", () => {
  it("A5: explains the gaps with the prepared text, as an insight card with source", async () => {
    const [mine, reply] = await ask("4500018731", "Why are there gaps although the supplier is qualified?");
    assert.equal(mine.role, "user");
    assert.equal(reply.role, "assistant");
    assert.equal(reply.cardType, "insight");
    assert.match(reply.text, /^Nordwind Metall GmbH is qualified for Steel components/);
    assert.match(reply.source, /rule version 7/);
    assert.ok(reply.time);
    const { data } = await GET(`${order("4500018731")}/history?$filter=event_code eq 'EXPLANATION_GIVEN'&$select=person`, as("anna"));
    assert.equal(data.value[0].person, "Anna Becker");
  });

  it("A6: prepares a request for the HSE questionnaire and creates no exception request (S2-04)", async () => {
    const before = (await requests("4500018731")).length;
    const [, reply] = await ask("4500018731", "Prepare an exception request for the HSE questionnaire");
    assert.equal(reply.cardType, "action");
    const { data } = await GET(`${S}/PreparedActions(${reply.preparedAction_ID})?$expand=recipientFunction`, as("anna"));
    prepared = data;
    assert.equal(data.state, "prepared");
    assert.equal(data.recipientFunction_code, "HSE");
    assert.equal(data.actingPerson, "Anna Becker");
    assert.match(data.justification, /line 3/);
    assert.equal(data.effect, "HSE receives a task. The order is not blocked.");
    assert.equal((await requests("4500018731")).length, before);
  });

  it("refuses confirmAction by another user than the one who asked (S2-04)", async () => {
    assert.equal(await status(POST(`${S}/confirmAction`, { action: prepared.ID, justification: "x" }, as("jonas"))), 403);
  });

  it("refuses confirmAction without a justification", async () => {
    assert.equal(await status(POST(`${S}/confirmAction`, { action: prepared.ID, justification: "  " }, as("anna"))), 400);
  });

  it("A7: Confirm creates the request with the edited justification, addressed by rule (S2-05)", async () => {
    const edited = `${prepared.justification} Edited by the purchaser.`;
    const { data } = await POST(`${S}/confirmAction`, { action: prepared.ID, justification: edited }, as("anna"));
    assert.equal(data.value[0].cardType, "result");
    assert.match(data.value[0].text, /^Exception request EXC-\d+ for HSE questionnaire was sent to HSE \(simulated\)/);
    const [request] = (await requests("4500018731")).filter((r) => r.requirement_code === "HSEQ");
    assert.equal(request.justification, edited);
    assert.equal(request.function_code, "HSE");
    assert.equal(request.validity_code, "THIS_ORDER");
    assert.equal(request.status_code, "REQUESTED");
    assert.equal(request.requestedBy, "Anna Becker");
    const r = await row("4500018731", "HSEQ");
    assert.equal(r.exceptionState_code, "REQUESTED");
    assert.match(r.exceptionText, /^Exception requested, .+\d/);
  });

  it("A8: saving returns the warning with the open gaps and the pending request", async () => {
    await POST(`${order("4500018731")}/${"ReadinessService.draftEdit"}`, { PreserveChanges: true }, as("anna"));
    const saved = await POST(`${order("4500018731", false)}/ReadinessService.draftActivate`, {}, as("anna"));
    const messages = JSON.parse(saved.headers["sap-messages"] ?? "[]");
    assert.equal(
      messages.find((m) => m.numericSeverity === 3)?.message,
      "The order was saved. 2 required qualifications are not complete. 1 exception request is pending. Nothing is blocked.",
    );
  });
});

describe("S2-06 the assistant refuses what the rules do not allow", () => {
  it("refuses a second request while one is pending, and says why", async () => {
    const [, reply] = await ask("4500018731", "Prepare an exception request for the HSE questionnaire");
    assert.equal(reply.cardType, "alert");
    assert.equal(reply.preparedAction_ID, null);
    assert.match(reply.text, /already requested \(EXC-\d+\)/);
  });

  it("refuses a request for a requirement that is met, and says why", async () => {
    const [, reply] = await ask("4500018731", "Prepare an exception request for the supplier registration");
    assert.equal(reply.cardType, "alert");
    assert.match(reply.text, /^Supplier registration is met for this order/);
  });

  it("refuses a request on 4500018736, which has the pending request EXC-1007 of the seed data", async () => {
    const [, reply] = await ask("4500018736", "Prepare an exception request for the HSE questionnaire");
    assert.equal(reply.cardType, "alert");
    assert.match(reply.text, /already requested \(EXC-1007\)/);
  });
});

describe("S2-04 Cancel discards the prepared action", () => {
  it("cancels, creates nothing, and a later Confirm is refused", async () => {
    const [, reply] = await ask("4500018731", "Prepare an exception request for access to operational technology");
    assert.equal(reply.cardType, "action");
    const before = (await requests("4500018731")).length;
    const { data } = await POST(`${S}/cancelAction`, { action: reply.preparedAction_ID }, as("anna"));
    assert.match(data.value[0].text, /discarded\. Nothing has been sent\./);
    assert.equal((await GET(`${S}/PreparedActions(${reply.preparedAction_ID})`, as("anna"))).data.state, "cancelled");
    assert.equal((await requests("4500018731")).length, before);
    assert.equal(await status(POST(`${S}/confirmAction`, { action: reply.preparedAction_ID, justification: "x" }, as("anna"))), 409);
  });
});

describe("S2-08 an outdated explanation is not shown", () => {
  it("gives the plain result of the check for 4500018732 after its product group was changed", async () => {
    await POST(`${order("4500018732")}/ReadinessService.draftEdit`, { PreserveChanges: true }, as("anna"));
    await PATCH(`${order("4500018732", false)}/items(order_orderNumber='4500018732',itemNumber=10,IsActiveEntity=false)`, { productGroup_code: "STEEL" }, as("anna"));
    await POST(`${order("4500018732", false)}/ReadinessService.draftActivate`, {}, as("anna"));
    const [, reply] = await ask("4500018732", "Why are there gaps?");
    assert.equal(reply.cardType, "none");
    assert.match(reply.text, /^No explanation is prepared for the current result\. Result of the check: this order is for Steel components\. All 3 required qualifications are met\./);
    assert.match(reply.source, /^Determined by rule/);
  });
});

describe("S2-09 and S2-11: working time, other intents, German, own conversation", () => {
  it("answers after 0.6 to 1.5 seconds", async () => {
    const start = Date.now();
    await ask("4500018744", "What can you do?");
    const elapsed = Date.now() - start;
    assert.ok(elapsed >= 600 && elapsed <= 1500 + 300, `${elapsed} ms`); // plus the time of the request itself
  });

  it("answers unknown input with what it can do", async () => {
    const [, reply] = await ask("4500018744", "What is the weather?");
    assert.match(reply.text, /^In this prototype I can explain the gaps/);
  });

  it("gives the state of the exception requests", async () => {
    const [, reply] = await ask("4500018727", "What is the status of the exception requests?");
    assert.match(reply.text, /^Exception requests of this order: EXC-1003 for Remote access .*: Confirmed/);
  });

  it("prepares a request from a German prompt that names the requirement without its suffix", async () => {
    const [, reply] = await ask("4500018731", "Bereite einen Ausnahmeantrag für den Zugang zu Betriebstechnik vor", "anna", { "Accept-Language": "de" });
    assert.equal(reply.cardType, "action");
    assert.match(reply.text, /^Ich habe einen Ausnahmeantrag für Zugang zu Betriebstechnik \(OT\) vorbereitet/);
  });

  it("prepares no request for a user without the role Purchaser, and says why", async () => {
    const [, reply] = await ask("4500018744", "Prepare an exception request for the HSE questionnaire", "miriam");
    assert.equal(reply.cardType, "alert");
    assert.equal(reply.text, "Only a purchaser can request an exception. I have prepared nothing.");
  });

  it("refuses to change an order for a user without the role Purchaser", async () => {
    assert.equal(await status(POST(`${order("4500018744")}/ReadinessService.draftEdit`, { PreserveChanges: true }, as("jonas"))), 403);
  });

  it("explains in German", async () => {
    const [, reply] = await ask("4500018731", "Warum gibt es Lücken, obwohl der Lieferant qualifiziert ist?", "anna", { "Accept-Language": "de" });
    assert.equal(reply.cardType, "insight");
    assert.match(reply.text, /^Nordwind Metall GmbH ist für Stahlkomponenten qualifiziert/);
  });

  it("shows each user only the own conversation", async () => {
    const { data } = await GET(`${S}/AssistantMessages?$filter=order_orderNumber eq '4500018731'`, as("jonas"));
    assert.equal(data.value.length, 0);
    const mine = await GET(`${S}/AssistantMessages?$filter=order_orderNumber eq '4500018731'`, as("anna"));
    assert.ok(mine.data.value.length > 0);
  });
});
