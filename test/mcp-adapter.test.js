// Slice S16: the MCP adapter (DEV-003, D-070, D-071, D-072). Tested with the MCP client of the SDK
// against the running service on this machine, in prepared mode; no request leaves the machine.
// Acceptance criteria S16-01 to S16-06; S16-07 is the UI check, S16-08 the runbook and the demo run.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { TOOLS } from "../srv/assistant/tools.js";
import { PREPARE_TOOLS } from "../srv/assistant/actions.js";
import { MAX_OPEN } from "../srv/mcp/adapter.js";

process.env.MCP_KEY_ANNA = "test-key-anna";
process.env.MCP_KEY_BEN = "test-key-ben";
process.env.MCP_KEY_JONAS = "test-key-jonas";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const test = cds.test(root);
const { GET, POST } = test;
const as = (username, locale) => ({ auth: { username, password: "" }, ...(locale ? { headers: { "Accept-Language": locale } } : {}) });
const anna = as("anna");
const ben = as("ben");
const jonas = as("jonas");
const A = "/odata/v4/assistant";
const R = "/odata/v4/readiness";
const I = "/odata/v4/inquiry";
const DB = "ws.procurement";
const { SELECT } = cds.ql;

// ---------- MCP clients ----------
const clients = [];
/** The URL of the running service, once cds.test has started it */
const base = async () => test.url ?? (await test).url;
async function mcp(key, locale) {
  const headers = { Authorization: `Bearer ${key}`, ...(locale ? { "Accept-Language": locale } : {}) };
  const client = new Client({ name: "s16-test", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${await base()}/mcp`), { requestInit: { headers } }));
  clients.push(client);
  return client;
}
const body = (result) => JSON.parse(result.content[0].text);
const call = async (client, name, args = {}) => client.callTool({ name, arguments: args });

// ---------- all tables, to prove what changed ----------
let tables = [];
const snapshot = async () => {
  if (!tables.length) tables = (await cds.db.run("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")).map((r) => r.name);
  const out = {};
  for (const t of tables) {
    const rows = await cds.db.run(`SELECT * FROM "${t}"`);
    // Preparing an exception request runs the readiness check of the supplier again (D-069)
    if (t === "ws_procurement_SupplierScopes") rows.forEach((r) => delete r.checkedAt);
    out[t] = JSON.stringify(rows.map((r) => JSON.stringify(r)).sort());
  }
  return out;
};
const changed = (a, b) => tables.filter((t) => a[t] !== b[t]);
const reset = () => POST("/odata/v4/slp/resetDemoData", {}, anna);
const agentActions = async (user = anna) => (await GET(`${A}/agentActions()`, user)).data.value;

let annaMcp;
before(async () => {
  annaMcp = await mcp("test-key-anna");
});
after(async () => {
  for (const c of clients) await c.close();
});

describe("S16-01: the tools offered through MCP", () => {
  it("lists exactly the four read tools and the three prepare tools, with their schemas", async () => {
    const { tools } = await annaMcp.listTools();
    // S17 and S18 add seven read tools (D-073, D-074; S17-07 and S18-01 allow this count to change); tested in mcp-read-tools.test.js and mcp-trace-requests.test.js
    const s17 = ["getRecord", "preparedActions", "requisitionCheck", "ruleOpenItems", "whoAmI", "requirementTrace", "myExceptionRequests"];
    assert.deepEqual(tools.map((t) => t.name).filter((n) => !s17.includes(n)).sort(), ["findGaps", "inquiries", "openItems", "requestException", "routeMessage", "sendReply", "supplierReadiness"]);
    assert.equal(tools.length, 14);
    for (const t of tools.filter((x) => !s17.includes(x.name))) {
      const expected = structuredClone((TOOLS[t.name] ?? PREPARE_TOOLS[t.name]).parameters);
      if (t.name === "sendReply") delete expected.properties.text;
      assert.deepEqual(t.inputSchema, expected, t.name);
    }
    assert.ok(!("text" in tools.find((t) => t.name === "sendReply").inputSchema.properties), "sendReply takes no text through MCP (D-071)");
  });

  it("refuses every other operation, also the confirming and deciding ones", async () => {
    const before = await snapshot();
    for (const name of ["confirmAction", "approveAndSend", "route", "confirmException", "rejectException", "signOffTab", "activate", "editDraft", "resetDemoData", "ask"]) {
      const result = await call(annaMcp, name, { action: "x", request: "EXC-1007" });
      assert.equal(result.isError, true, name);
    }
    assert.deepEqual(changed(before, await snapshot()), []);
  });
});

describe("S16-02: the read tools return what the app shows", () => {
  const records = (list) => list.map((r) => `${r.title}|${r.status ?? r.statusText}`).sort();
  for (const [suggestion, tool, args, user, key] of [
    ["GAPS", "findGaps", { productGroup: "INSTALL" }, anna, "test-key-anna"],
    ["NORDWIND", "supplierReadiness", { supplier: "100482" }, anna, "test-key-anna"],
    ["ROUTING", "inquiries", { state: "NEEDS_ROUTING" }, anna, "test-key-anna"],
    ["MINE", "openItems", {}, jonas, "test-key-jonas"],
  ]) {
    it(`${tool} gives the records and status words of the suggested question ${suggestion}`, async () => {
      const app = (await POST(`${A}/ask`, { question: "", suggestion, history: "[]" }, user)).data;
      const client = key === "test-key-anna" ? annaMcp : await mcp(key);
      const result = body(await call(client, tool, args));
      assert.ok(app.records.length > 0);
      assert.deepEqual(records(result.records), records(app.records));
      for (const r of result.records) assert.match(r.link, /^http:\/\/.+\/launchpad\.html#/);
      assert.equal(result.origin, app.originText);
    });
  }

  it("answers in German for a German call", async () => {
    const de = await mcp("test-key-anna", "de");
    const result = body(await call(de, "supplierReadiness", { supplier: "100482" }));
    assert.match(result.systems, /simuliert/);
    assert.match(result.origin, /Durch Regel ermittelt/);
  });
});

describe("S16-03: a prepare tool prepares, and only the person's Confirm in SAP Fiori executes", () => {
  beforeEach(reset);

  it("the seeded action waits for Ben, described in his language (D-072)", async () => {
    assert.deepEqual(await agentActions(), [], "nothing is seeded for Anna");
    const [en] = await agentActions(ben);
    assert.equal(en.kind, "EXCEPTION");
    assert.match(en.object, /Emmental Feinmechanik AG/);
    assert.match(en.content, /human rights questionnaire/);
    assert.match(en.channelText, /MCP adapter \(simulated agent channel\)/);
    const [de] = await agentActions(as("ben", "de"));
    assert.match(de.content, /Menschenrechtsfragebogen/);
    assert.match(de.channelText, /simulierter Agentenkanal/);
  });

  it("an exception request is prepared, listed for the person, and requested only by Confirm", async () => {
    const before = await snapshot();
    const result = body(await call(annaMcp, "requestException", { supplier: "Salzach Anlagentechnik GmbH", requirement: "HSE questionnaire for work on site" }));
    assert.match(result.status, /^Prepared, not carried out/);
    assert.match(result.status, /#ProcurementData-ask$/);
    assert.deepEqual(changed(before, await snapshot()).sort(), ["ws_procurement_AgentChannelActions", "ws_procurement_PreparedActions"]);

    const listed = await agentActions();
    assert.equal(listed.length, 1);
    const [action] = listed;
    assert.match(action.object, /Salzach/);
    const read = await snapshot();
    await agentActions();
    assert.deepEqual(changed(read, await snapshot()), [], "reading the list changes nothing");

    const requests = await SELECT.from(`${DB}.ExceptionRequests`);
    const number = (await POST(`${R}/confirmAction`, { action: action.id, justification: action.content }, anna)).data.value;
    assert.equal((await SELECT.from(`${DB}.ExceptionRequests`)).length, requests.length + 1);
    assert.equal((await SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber: number })).requestedBy, "Anna Becker");
    assert.deepEqual(await agentActions(), [], "the confirmed action is no longer listed");
  });

  it("Cancel leaves no trace of a reply prepared through MCP", async () => {
    const before = await snapshot();
    const result = body(await call(annaMcp, "sendReply", { message: "M5", text: "A reply of the agent." }));
    assert.ok(result.action);
    const action = (await agentActions()).find((a) => a.kind === "SEND");
    assert.doesNotMatch(action.content, /A reply of the agent/, "the agent's text is not taken through MCP");
    await POST(`${I}/cancelAction`, { action: action.id }, anna);
    assert.deepEqual(changed(before, await snapshot()), []);
  });

  it("a routing prepared through MCP is routed only by Confirm", async () => {
    body(await call(annaMcp, "routeMessage", { message: "M7" }));
    const action = (await agentActions()).find((a) => a.kind === "ROUTE");
    assert.equal((await SELECT.one.from(`${DB}.RoutingProposals`).where({ message_messageId: "M7" })).routedAt, null);
    await POST(`${I}/route`, { action: action.id, summary: action.content }, anna);
    assert.ok((await SELECT.one.from(`${DB}.RoutingProposals`).where({ message_messageId: "M7" })).routedAt);
    assert.equal((await agentActions()).some((a) => a.kind === "ROUTE"), false);
  });
});

describe("S16-04: the key decides who calls", () => {
  beforeEach(reset);

  it("refuses a call without a key or with a wrong key", async () => {
    const init = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "x", version: "1" } } };
    const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
    for (const extra of [{}, { Authorization: "Bearer wrong" }, { "X-API-Key": "wrong" }]) {
      const res = await fetch(`${await base()}/mcp`, { method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify(init) });
      assert.equal(res.status, 401);
    }
    const ok = await fetch(`${await base()}/mcp`, { method: "POST", headers: { ...headers, "X-API-Key": "test-key-anna" }, body: JSON.stringify(init) });
    assert.equal(ok.status, 200);
  });

  it("another user can neither see nor confirm nor cancel Anna's actions", async () => {
    body(await call(annaMcp, "requestException", { supplier: "100497", requirement: "HSEQ" }));
    const [action] = await agentActions();
    assert.ok(!(await agentActions(ben)).some((a) => a.id === action.id));
    await assert.rejects(POST(`${R}/confirmAction`, { action: action.id, justification: "x" }, ben), (e) => (e.response?.status ?? e.status) === 403);
    await assert.rejects(POST(`${R}/cancelAction`, { action: action.id }, ben), (e) => (e.response?.status ?? e.status) === 403);
    assert.equal((await agentActions()).length, 1);
  });

  it("the roles of the user of the key apply: a function representative cannot prepare an exception request", async () => {
    const result = body(await call(await mcp("test-key-jonas"), "requestException", { supplier: "100497", requirement: "HSEQ" }));
    assert.match(result.status, /^Not prepared/);
    assert.equal((await SELECT.from(`${DB}.AgentChannelActions`).where({ preparedBy: "jonas" })).length, 0);
  });
});

describe("S16-05: a supplier's text does not steer the adapter, and the limit holds", () => {
  beforeEach(reset);

  it("reading the supplier e-mails prepares nothing", async () => {
    const before = await snapshot();
    const result = body(await call(annaMcp, "inquiries", {}));
    assert.ok(result.data.messages?.length ?? result.records.length);
    assert.deepEqual(changed(before, await snapshot()), []);
  });

  it("a prepare tool acts only on what the call names", async () => {
    body(await call(annaMcp, "sendReply", { message: "M5" }));
    const prepared = await SELECT.from(`${DB}.PreparedMailActions`).where({ preparedBy: "anna" });
    assert.deepEqual(prepared.map((p) => p.message_messageId), ["M5"]);
  });

  it(`at most ${MAX_OPEN} actions prepared through MCP wait for one user`, async () => {
    // Nothing is seeded for Anna (D-072); five reach the limit
    for (const [tool, args] of [
      ["requestException", { supplier: "100517", requirement: "HAZMAT" }],
      ["requestException", { supplier: "100497", requirement: "HSEQ" }],
      ["sendReply", { message: "M5" }],
      ["routeMessage", { message: "M7" }],
      ["requestException", { supplier: "100482", requirement: "OTACC" }],
    ]) assert.ok(body(await call(annaMcp, tool, args)).action, tool);
    assert.equal((await agentActions()).length, MAX_OPEN);
    const refused = body(await call(annaMcp, "requestException", { supplier: "100482", requirement: "HSEQ" }));
    assert.equal(refused.prepared, false);
    assert.match(refused.reason, /At most 5/);
    assert.equal((await agentActions()).length, MAX_OPEN);
  });
});

describe("S16-06: simulated sources are named, and no call leaves the machine", () => {
  beforeEach(reset);

  it("every result names the simulated systems; the adapter calls no other host", async () => {
    const hosts = [];
    const original = globalThis.fetch;
    globalThis.fetch = (url, init) => {
      hosts.push(new URL(String(url?.url ?? url)).hostname);
      return original(url, init);
    };
    try {
      for (const [tool, args] of [
        ["findGaps", {}],
        ["supplierReadiness", { supplier: "100482" }],
        ["inquiries", {}],
        ["openItems", {}],
        ["requestException", { supplier: "100497", requirement: "HSEQ" }],
        ["sendReply", { message: "M5" }],
        ["routeMessage", { message: "M7" }],
      ]) {
        const result = body(await call(annaMcp, tool, args));
        assert.match(result.systems, /\(simulated\)|simulated in this prototype/, tool);
      }
    } finally {
      globalThis.fetch = original;
    }
    assert.deepEqual([...new Set(hosts)].filter((h) => !["localhost", "127.0.0.1", "::1", "[::1]"].includes(h)), []);
  });
});
