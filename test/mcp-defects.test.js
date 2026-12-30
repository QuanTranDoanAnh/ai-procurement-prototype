// Slice S20: the defects DEF-018, DEF-019 and DEF-020 of the MCP tools. Tested with the MCP client of
// the SDK against the running service on this machine, in prepared mode. Acceptance criteria S20-01 to
// S20-03.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

process.env.MCP_KEY_ANNA = "test-key-anna";
process.env.MCP_KEY_BEN = "test-key-ben";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const test = cds.test(root);
const { GET, POST } = test;
const anna = { auth: { username: "anna", password: "" } };
const ben = { auth: { username: "ben", password: "" } };
const R = "/odata/v4/readiness";
const DB = "ws.procurement";
const { SELECT } = cds.ql;

const clients = [];
async function mcp(key) {
  const url = test.url ?? (await test).url;
  const client = new Client({ name: "s20-test", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${url}/mcp`), { requestInit: { headers: { Authorization: `Bearer ${key}` } } }));
  clients.push(client);
  return client;
}
const call = async (client, name, args = {}) => JSON.parse((await client.callTool({ name, arguments: args })).content[0].text);
const reset = () => POST("/odata/v4/slp/resetDemoData", {}, anna);
const panel = async (user = anna) => (await GET("/odata/v4/assistant/agentActions()", user)).data.value;
const statusOf = (promise) => promise.then((r) => r.status, (e) => e.response?.status ?? e.status);

let annaMcp;
let benMcp;
before(async () => {
  annaMcp = await mcp("test-key-anna");
  benMcp = await mcp("test-key-ben");
});
after(async () => {
  for (const c of clients) await c.close();
});

describe("S20-01: findGaps and the operating company (DEF-018)", () => {
  it("an unknown operating company gives nothing and a note that names it", async () => {
    for (const args of [{ operatingCompany: "Company Z" }, { operatingCompany: "Company Z", productGroup: "INSTALL" }]) {
      const result = await call(annaMcp, "findGaps", args);
      assert.equal(result.data.found, 0);
      assert.match(result.data.note, /No operating company matches "Company Z"/);
      assert.deepEqual(result.records, []);
      assert.equal(result.origin, null);
    }
  });

  it("a known operating company and a call without the filter give the suppliers as before", async () => {
    const all = await call(annaMcp, "findGaps");
    assert.deepEqual(
      all.data.suppliers.map((s) => s.supplier.match(/\((\d{6})\)/)[1]).sort(),
      ["100482", "100497", "100504", "100517", "100611", "100627", "100634"],
    );
    // Every scope of the seed data belongs to Operating Company A
    for (const operatingCompany of ["Operating Company A", "OPCO_A"]) assert.deepEqual(await call(annaMcp, "findGaps", { operatingCompany }), all);
    const other = await call(annaMcp, "findGaps", { operatingCompany: "OPCO_B" });
    assert.equal(other.data.found, 0);
    assert.equal(other.data.note, undefined, "a known company without a gap is not 'no match'");
  });
});

describe("S20-02: inquiries and the state (DEF-019)", () => {
  it("an unknown state gives nothing and a note that names it", async () => {
    const result = await call(annaMcp, "inquiries", { state: "Archived" });
    assert.equal(result.data.found, 0);
    assert.match(result.data.note, /No message state matches "Archived"/);
    assert.deepEqual(result.records, []);
    assert.equal(result.origin, null);
  });

  it("a known state and a call without the filter give the e-mails as before", async () => {
    const ids = (result) => result.data.messages.map((m) => m.message).sort();
    assert.deepEqual(ids(await call(annaMcp, "inquiries")), ["M1", "M2", "M3", "M4", "M5", "M6", "M7"]);
    for (const state of ["Needs routing", "NEEDS_ROUTING"]) assert.deepEqual(ids(await call(annaMcp, "inquiries", { state })), ["M4", "M7"]);
  });
});

describe("S20-03: preparing the same exception request again (DEF-020)", () => {
  beforeEach(reset);
  const HSEQ = { supplier: "100497", requirement: "HSEQ" };

  it("replaces the earlier preparation; the newer one can be confirmed, the older ID is refused", async () => {
    const first = await call(annaMcp, "requestException", HSEQ);
    const second = await call(annaMcp, "requestException", HSEQ);
    assert.notEqual(first.action.id, second.action.id);
    assert.deepEqual((await panel()).map((a) => a.id), [second.action.id]);
    assert.equal((await call(annaMcp, "preparedActions")).data.found, 1);
    assert.equal((await SELECT.from(`${DB}.PreparedActions`).where({ preparedBy: "anna" })).length, 1);
    assert.equal((await SELECT.from(`${DB}.AgentChannelActions`).where({ preparedBy: "anna" })).length, 1);

    assert.equal(await statusOf(POST(`${R}/confirmAction`, { action: first.action.id, justification: "x" }, anna)), 404);
    assert.equal(await statusOf(POST(`${R}/confirmAction`, { action: second.action.id, justification: "x" }, anna)), 200);
  });

  it("keeps the preparations of other requirements and of other users", async () => {
    const [seeded] = await panel(ben);
    const other = await call(annaMcp, "requestException", { supplier: "100482", requirement: "HSEQ" });
    const bens = await call(benMcp, "requestException", HSEQ);
    await call(annaMcp, "requestException", HSEQ);
    const again = await call(annaMcp, "requestException", HSEQ);
    assert.deepEqual((await panel()).map((a) => a.id).sort(), [other.action.id, again.action.id].sort());
    assert.deepEqual((await panel(ben)).map((a) => a.id).sort(), [seeded.id, bens.action.id].sort());
  });

  it("a refused call removes nothing", async () => {
    const first = await call(annaMcp, "requestException", HSEQ);
    const number = await POST(`${R}/confirmAction`, { action: (await call(benMcp, "requestException", HSEQ)).action.id, justification: "x" }, ben);
    assert.ok(number.data.value);
    const refused = await call(annaMcp, "requestException", HSEQ);
    assert.equal(refused.data.prepared, false);
    assert.deepEqual((await panel()).map((a) => a.id), [first.action.id]);
  });

  it("a preparation in the readiness app replaces the one of the agent, and the reverse (D-076)", async () => {
    const [{ ID: scope }] = await SELECT.from(`${DB}.SupplierScopes`).columns("ID").where({ supplier_supplierNumber: "100497", isLookup: false });
    const inApp = `${R}/ScopeRequirements(scope_ID='${scope}',productGroup_code='INSTALL',requirement_code='HSEQ')/ReadinessService.prepareExceptionRequest`;
    await call(annaMcp, "requestException", HSEQ);
    const app = (await POST(inApp, {}, anna)).data;
    assert.deepEqual(await panel(), []);
    const agent = await call(annaMcp, "requestException", HSEQ);
    assert.deepEqual((await panel()).map((a) => a.id), [agent.action.id]);
    assert.equal(await statusOf(POST(`${R}/confirmAction`, { action: app.id, justification: "x" }, anna)), 404);
  });

  it("six calls for the same requirement do not reach the limit of five", async () => {
    for (let i = 0; i < 6; i++) assert.ok((await call(annaMcp, "requestException", HSEQ)).action);
    assert.ok((await call(annaMcp, "sendReply", { message: "M5" })).action);
    assert.equal((await panel()).length, 2);
  });
});
