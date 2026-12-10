// Slice S12: reset of the demo data while the service runs (D-063, demo step Z2, S12-01).
// The test changes data in every area of the demo, resets, compares every table with the state
// at start, and runs steps of the demo again.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST, PATCH } = cds.test(root);
const as = (username) => ({ auth: { username, password: "" } });
const anna = as("anna");
const jonas = as("jonas");
const katrin = as("katrin");
const miriam = as("miriam");
const R = "/odata/v4/readiness";
const S = "/odata/v4/slp";
const D = "/odata/v4/decisions";
const RS = "/odata/v4/rules";
const IS = "/odata/v4/inquiry";
const DB = "ws.procurement";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIMESTAMP = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/**
 * Every row of every table, without the values that a new start also changes: generated IDs and
 * timestamps (the dates of the seed are computed from the moment of loading).
 */
async function state() {
  const tables = (await cds.db.run("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")).map((r) => r.name);
  const result = {};
  for (const name of tables) {
    const rows = await cds.db.run(`SELECT * FROM "${name}"`);
    result[name] = rows
      .map((r) => JSON.stringify(Object.entries(r).filter(([, v]) => !(typeof v === "string" && (UUID.test(v) || TIMESTAMP.test(v))))))
      .sort();
  }
  return result;
}

const sendHse = () => POST(`${S}/SlpQuestionnaires(supplier_supplierNumber='100482',requirement_code='HSEQ')/SlpService.sendQuestionnaire`, {}, anna);
const otRow = `${R}/ScopeRequirements(scope_ID='SCP-0001',productGroup_code='INSTALL',requirement_code='OTACC')`;
const reset = (user = anna) => POST(`${S}/resetDemoData`, {}, user);

let initial;

describe("Z2 reset of the demo data (S12-01, D-063)", () => {
  it("records the state at start", async () => {
    initial = await state();
    const versions = await cds.ql.SELECT.from(`${DB}.RuleVersions`).columns("version", "state_code").orderBy("version");
    assert.deepEqual(versions.map((v) => `${v.version}:${v.state_code}`), ["2026-12:ACTIVE", "2027-01:IN_REVIEW"]);
  });

  it("changes data in every area of the demo", async () => {
    await sendHse(); // A4
    const { data: card } = await POST(`${otRow}/ReadinessService.prepareExceptionRequest`, {}, anna); // C1
    await POST(`${R}/confirmAction`, { action: card.id, justification: card.content }, anna); // C2
    await POST(`${R}/PurchaseRequisitionItems(requisitionNumber='10004512',itemNumber=10,IsActiveEntity=true)/ReadinessService.draftEdit`, { PreserveChanges: true }, anna); // B3, a draft left open
    await PATCH(`${R}/PurchaseRequisitionItems(requisitionNumber='10004512',itemNumber=10,IsActiveEntity=false)`, { justification: "Left open" }, anna);
    await cds.ql.UPDATE(`${DB}.RuleVersions`).set({ state_code: "SUPERSEDED" }).where({ version: "2026-12" }); // E7, in short
    await cds.ql.UPDATE(`${DB}.RuleVersions`).set({ state_code: "ACTIVE" }).where({ version: "2027-01" });
    const { data: send } = await POST(`${IS}/InquiryMessages('M1')/InquiryService.prepareSend`, {}, anna); // F3
    await POST(`${IS}/approveAndSend`, { action: send.id, text: send.content }, anna);
    assert.notDeepEqual(await state(), initial);
  });

  it("restores every table, drafts included, and says so in a message", async () => {
    const response = await reset();
    assert.match(response.data.value, /^Demo data reset to the initial state at /);
    assert.deepEqual(await state(), initial);
    const drafts = await cds.db.run("SELECT name FROM sqlite_master WHERE type = 'table' AND name GLOB '*_drafts'");
    for (const { name } of drafts) assert.equal((await cds.db.run(`SELECT count(*) AS n FROM "${name}"`))[0].n, 0, name);
  });

  it("runs the steps of the demo again after the reset", async () => {
    const { data: q } = await sendHse();
    assert.equal(q.state_code, "SENT");
    const { data: card } = await POST(`${otRow}/ReadinessService.prepareExceptionRequest`, {}, anna);
    const { data: done } = await POST(`${R}/confirmAction`, { action: card.id, justification: card.content }, anna);
    assert.ok(done);
    const { data: cards } = await GET(`${D}/ExceptionRequests?$select=requestNumber`, jonas);
    assert.ok(cards.value.length > 0);
    const { data: version } = await GET(`${RS}/RuleVersions('2026-12')?$select=state_code`, katrin);
    assert.equal(version.state_code, "ACTIVE");
  });

  it("can be run by any signed-in user and twice in a row", async () => {
    await reset(miriam);
    await reset(jonas);
    assert.deepEqual(await state(), initial);
  });

  it("refuses a request without sign-in", async () => {
    await assert.rejects(POST(`${S}/resetDemoData`, {}), (e) => (e.response?.status ?? e.status) === 401);
  });
});
