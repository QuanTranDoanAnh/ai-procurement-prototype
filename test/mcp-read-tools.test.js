// Slice S17: five more read tools of the MCP adapter (D-073). Tested with the MCP client of the SDK
// against the running service on this machine, in prepared mode; no request leaves the machine.
// Acceptance criteria S17-01 to S17-07; S17-08 is the runbook and the demo run.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { TOOLS } from "../srv/assistant/tools.js";
import { PREPARE_TOOLS } from "../srv/assistant/actions.js";
import { MCP_READ_TOOLS } from "../srv/mcp/read-tools.js";

process.env.MCP_KEY_ANNA = "test-key-anna";
process.env.MCP_KEY_BEN = "test-key-ben";
process.env.MCP_KEY_KATRIN = "test-key-katrin";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const test = cds.test(root);
const { GET, POST } = test;
const as = (username, locale) => ({ auth: { username, password: "" }, ...(locale ? { headers: { "Accept-Language": locale } } : {}) });
const anna = as("anna");
const ben = as("ben");
const katrin = as("katrin");
const A = "/odata/v4/assistant";
const R = "/odata/v4/readiness";
const RULES = "/odata/v4/rules";
const S17 = ["preparedActions", "getRecord", "requisitionCheck", "ruleOpenItems", "whoAmI"];

// ---------- MCP clients ----------
const clients = [];
const base = async () => test.url ?? (await test).url;
async function mcp(key, locale) {
  const headers = { Authorization: `Bearer ${key}`, ...(locale ? { "Accept-Language": locale } : {}) };
  const client = new Client({ name: "s17-test", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${await base()}/mcp`), { requestInit: { headers } }));
  clients.push(client);
  return client;
}
const body = (result) => JSON.parse(result.content[0].text);
const call = async (client, name, args = {}) => client.callTool({ name, arguments: args });

// ---------- all tables, to prove what changed ----------
let tables = [];
/** Every row of every table; the time of the check is left out where a read runs the check (D-034) */
const snapshot = async () => {
  if (!tables.length) tables = (await cds.db.run("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")).map((r) => r.name);
  const out = {};
  for (const t of tables) {
    const rows = await cds.db.run(`SELECT * FROM "${t}"`);
    if (["ws_procurement_SupplierScopes", "ws_procurement_PurchaseRequisitionItems"].includes(t)) rows.forEach((r) => delete r.checkedAt);
    out[t] = JSON.stringify(rows.map((r) => JSON.stringify(r)).sort());
  }
  return out;
};
const changed = (a, b) => tables.filter((t) => a[t] !== b[t]);
const reset = () => POST("/odata/v4/slp/resetDemoData", {}, anna);

let annaMcp, benMcp, katrinMcp;
before(async () => {
  annaMcp = await mcp("test-key-anna");
  benMcp = await mcp("test-key-ben");
  katrinMcp = await mcp("test-key-katrin");
});
after(async () => {
  for (const c of clients) await c.close();
});

describe("S17-01: twelve tools", () => {
  it("lists the seven tools of S16 and the five of S17, with their schemas", async () => {
    const { tools } = await annaMcp.listTools();
    assert.deepEqual(
      tools.map((t) => t.name).sort(),
      [...Object.keys(TOOLS), ...Object.keys(PREPARE_TOOLS), ...S17, "requirementTrace", "myExceptionRequests"].sort(), // S18 adds two (D-074)
    );
    assert.equal(tools.length, 14);
    for (const name of S17) assert.deepEqual(tools.find((t) => t.name === name).inputSchema, MCP_READ_TOOLS[name].inputSchema, name);
  });

  it("still refuses every other operation", async () => {
    for (const name of ["record", "agentActions", "currentUser", "readinessTarget", "checkWithoutSupplier", "acceptProposal", "withdrawRequest", "answerQuestion"]) {
      const result = await call(annaMcp, name, {});
      assert.equal(result.isError, true, name);
    }
  });
});

describe("S17-02: preparedActions is the list of the panel", () => {
  beforeEach(reset);

  it("gives Ben the actions of his panel, also one prepared just now, and Anna none of them", async () => {
    await call(benMcp, "requestException", { supplier: "Salzach Anlagentechnik GmbH", requirement: "HSE questionnaire for work on site" });
    const panel = (await GET(`${A}/agentActions()`, ben)).data.value;
    assert.equal(panel.length, 2, "the seeded action (D-072) and the new one");
    const result = body(await call(benMcp, "preparedActions"));
    assert.equal(result.data.found, 2);
    assert.deepEqual(result.data.actions.map((a) => `${a.action}|${a.object}`).sort(), panel.map((a) => `${a.name}|${a.object}`).sort());
    for (const r of result.records) assert.match(r.link, /#ProcurementData-ask$/);
    assert.match(result.origin, /wait for confirmation in SAP Fiori/);

    const other = body(await call(annaMcp, "preparedActions"));
    assert.equal(other.data.found, 0);
    assert.deepEqual(other.records, []);
  });

  it("reading the list changes nothing", async () => {
    const before = await snapshot();
    await call(benMcp, "preparedActions");
    assert.deepEqual(changed(before, await snapshot()), []);
  });
});

describe("S17-03: getRecord gives what record() gives", () => {
  beforeEach(reset);

  it("for a request, a requirement and a message: the same status word and link", async () => {
    const [seeded] = (await GET(`${A}/agentActions()`, ben)).data.value;
    for (const [kind, key] of [
      ["REQUEST", "EXC-1007"],
      ["REQUIREMENT", seeded.recordKey],
      ["MESSAGE", "M5"],
    ]) {
      const app = (await GET(`${A}/record(kind='${kind}',key='${encodeURIComponent(key)}')`, anna)).data;
      const result = body(await call(annaMcp, "getRecord", { kind, key }));
      assert.equal(result.data.found, 1, kind);
      assert.equal(result.records.length, 1);
      assert.equal(result.records[0].title, app.title, kind);
      assert.equal(result.records[0].status, app.statusText, kind);
      assert.ok(result.records[0].link.endsWith(`#${app.target}`), kind);
      assert.ok(result.origin, kind);
    }
  });

  it("an unknown key or kind gives 'not found', not an error", async () => {
    for (const args of [{ kind: "REQUEST", key: "EXC-9999" }, { kind: "MESSAGE", key: "M99" }, { kind: "SUPPLIER", key: "100482" }]) {
      const raw = await call(annaMcp, "getRecord", args);
      assert.notEqual(raw.isError, true, JSON.stringify(args));
      const result = body(raw);
      assert.equal(result.data.found, 0);
      assert.match(result.data.note, /^Not found/);
    }
  });
});

describe("S17-04: requisitionCheck gives the warning of the app, and creates nothing", () => {
  beforeEach(reset);

  it("status and warning of each item are those of the app Purchase Requisitions", async () => {
    for (const number of ["10004512", "10004521", "10004530"]) {
      const app = (await GET(`${R}/PurchaseRequisitionItems?$filter=requisitionNumber eq '${number}' and IsActiveEntity eq true&$expand=status&$orderby=itemNumber`, anna)).data.value;
      const result = body(await call(annaMcp, "requisitionCheck", { requisition: number }));
      assert.ok(app.length > 0);
      assert.equal(result.data.found, app.length, number);
      assert.deepEqual(result.data.items.map((i) => i.warning), app.map((a) => a.warningText), number);
      assert.deepEqual(result.records.map((r) => r.status), app.map((a) => a.status?.name ?? null), number);
      for (const r of result.records) assert.match(r.link, /#PurchaseRequisition-manage&\/PurchaseRequisitionItems\(requisitionNumber='\d+',itemNumber=\d+,IsActiveEntity=true\)$/);
      assert.match(result.origin, /SAP S\/4HANA \(simulated\)/);
    }
  });

  it("the warning of the gap of 10004512 is there", async () => {
    const result = body(await call(annaMcp, "requisitionCheck", { requisition: "10004512", item: "10" }));
    assert.equal(result.data.found, 1);
    assert.ok(result.data.items[0].warning, "10004512/10 has a warning");
  });

  it("creates no scope and adds no product group; it changes what a read in the app changes, nothing more", async () => {
    // A read in the app runs the check of every item (D-034); after it, the MCP read changes nothing else
    await GET(`${R}/PurchaseRequisitionItems?$filter=IsActiveEntity eq true`, anna);
    const before = await snapshot();
    for (const number of ["10004512", "10004521", "10004530", "99999999"]) await call(annaMcp, "requisitionCheck", { requisition: number });
    assert.deepEqual(changed(before, await snapshot()), []);
  });

  it("an unknown requisition gives 'not found', not an error", async () => {
    const raw = await call(annaMcp, "requisitionCheck", { requisition: "99999999" });
    assert.notEqual(raw.isError, true);
    assert.match(body(raw).data.note, /^Not found/);
  });
});

describe("S17-05: ruleOpenItems gives the open items of the app and the proposals of the tab owner", () => {
  beforeEach(reset);

  it("Katrin gets the open items of the app Open Items and her open proposals", async () => {
    const result = body(await call(katrinMcp, "ruleOpenItems"));
    const app = (await GET(`${RULES}/OpenItems`, katrin)).data.value;
    assert.ok(app.length > 0);
    assert.deepEqual(result.data.openItems.map((i) => i.item).sort(), app.map((i) => i.subject).sort());
    const open = (await GET(`${RULES}/RuleProposals?$filter=state_code eq 'OPEN'`, katrin)).data.value.filter((p) => p.owner === "Katrin Vogel");
    assert.ok(open.length > 0, "the seed has open proposals for the HSE tab");
    assert.deepEqual(result.data.proposalsForYou.map((p) => p.rule).sort(), open.map((p) => p.titleText).sort());
    const links = result.records.filter((r) => /#QualificationRule-review/.test(r.link));
    assert.equal(links.length, open.length);
    assert.match(result.origin, /rule review/);
  });

  it("Ben owns no tab: the open items, and no proposals", async () => {
    const result = body(await call(benMcp, "ruleOpenItems"));
    assert.ok(result.data.openItems.length > 0);
    assert.deepEqual(result.data.proposalsForYou, []);
  });

  it("changes what opening the app Open Items changes, nothing more", async () => {
    await GET(`${RULES}/OpenItems`, katrin);
    const before = await snapshot();
    await call(katrinMcp, "ruleOpenItems");
    assert.deepEqual(changed(before, await snapshot()), []);
  });
});

describe("S17-06: whoAmI names the user of the key", () => {
  it("Ben and Katrin, with their roles", async () => {
    const b = body(await call(benMcp, "whoAmI"));
    assert.equal(b.data.user, "ben");
    assert.equal(b.data.firstName, "Ben");
    assert.ok(b.data.roles.includes("Purchaser"));
    const k = body(await call(katrinMcp, "whoAmI"));
    assert.equal(k.data.user, "katrin");
    assert.equal(k.data.lastName, "Vogel");
    assert.ok(k.data.roles.includes("TabOwner"));
    assert.match(k.origin, /Mocked user .*\(simulated sign-on\)/);
  });

  it("a call without a valid key is refused", async () => {
    const init = { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "whoAmI", arguments: {} } };
    const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
    for (const extra of [{}, { Authorization: "Bearer wrong" }]) {
      const res = await fetch(`${await base()}/mcp`, { method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify(init) });
      assert.equal(res.status, 401);
    }
  });
});

describe("S17-07: sources named, no AI notice, no other host", () => {
  beforeEach(reset);

  it("every new tool names the simulated systems and its source, in English and German", async () => {
    const hosts = [];
    const original = globalThis.fetch;
    globalThis.fetch = (url, init) => {
      hosts.push(new URL(String(url?.url ?? url)).hostname);
      return original(url, init);
    };
    const de = await mcp("test-key-katrin", "de");
    try {
      for (const [tool, args] of [
        ["preparedActions", {}],
        ["getRecord", { kind: "REQUEST", key: "EXC-1007" }],
        ["requisitionCheck", { requisition: "10004512" }],
        ["ruleOpenItems", {}],
        ["whoAmI", {}],
      ]) {
        const en = body(await call(katrinMcp, tool, args));
        assert.match(en.systems, /simulated in this prototype/, tool);
        assert.ok(en.origin, `${tool} names its source`);
        assert.doesNotMatch(JSON.stringify(en), /Created with AI/i, tool);
        const german = body(await call(de, tool, args));
        assert.match(german.systems, /simuliert/, tool);
        assert.ok(german.origin, tool);
        assert.notEqual(german.origin, en.origin, `${tool} answers in German`);
      }
    } finally {
      globalThis.fetch = original;
    }
    assert.deepEqual([...new Set(hosts)].filter((h) => !["localhost", "127.0.0.1", "::1", "[::1]"].includes(h)), []);
  });
});
