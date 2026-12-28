// Slice S18: requirement trace, my exception requests, counts per product group and the draft ID
// through the MCP adapter (D-074). Tested with the MCP client of the SDK against the running service
// on this machine, in prepared mode; no request leaves the machine.
// Acceptance criteria S18-01 to S18-06; S18-07 is the runbook and the demo run.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { MCP_READ_TOOLS } from "../srv/mcp/read-tools.js";

process.env.MCP_KEY_ANNA = "test-key-anna";
process.env.MCP_KEY_BEN = "test-key-ben";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const test = cds.test(root);
const { GET, POST } = test;
const as = (username) => ({ auth: { username, password: "" } });
const anna = as("anna");
const A = "/odata/v4/assistant";
const R = "/odata/v4/readiness";
const DB = "ws.procurement";
const { SELECT } = cds.ql;

// ---------- MCP clients ----------
const clients = [];
const base = async () => test.url ?? (await test).url;
async function mcp(key, locale) {
  const headers = { Authorization: `Bearer ${key}`, ...(locale ? { "Accept-Language": locale } : {}) };
  const client = new Client({ name: "s18-test", version: "1.0.0" });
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

let annaMcp, benMcp;
before(async () => {
  annaMcp = await mcp("test-key-anna");
  benMcp = await mcp("test-key-ben");
});
after(async () => {
  for (const c of clients) await c.close();
});

describe("S18-01: fourteen tools, none takes a draft ID", () => {
  it("lists the twelve tools of S17 and requirementTrace and myExceptionRequests, with their schemas", async () => {
    const { tools } = await annaMcp.listTools();
    assert.equal(tools.length, 14);
    for (const name of ["requirementTrace", "myExceptionRequests"]) {
      assert.deepEqual(tools.find((t) => t.name === name)?.inputSchema, MCP_READ_TOOLS[name].inputSchema, name);
    }
  });

  it("no tool accepts the ID of a preparation, and no tool confirms or submits", async () => {
    const { tools } = await annaMcp.listTools();
    for (const t of tools) {
      const props = Object.keys(t.inputSchema.properties ?? {});
      assert.deepEqual(props.filter((p) => /^(id|action|draft|draftId|preparation)$/i.test(p)), [], t.name);
      assert.doesNotMatch(t.name, /submit|confirm|approve|decide/i, t.name);
    }
    for (const name of ["submitExceptionRequest", "submit_exception_request", "confirmAction"]) {
      assert.equal((await call(annaMcp, name, { action: "x" })).isError, true, name);
    }
  });
});

describe("S18-02: supplierReadiness counts the requirements of each product group", () => {
  beforeEach(reset);

  it("Nordwind Metall GmbH, on-site installation services: Gap, 5 apply, 3 covered", async () => {
    const result = body(await call(annaMcp, "supplierReadiness", { supplier: "100482" }));
    const [nordwind] = result.data.readiness;
    const install = nordwind.productGroups.find((g) => g.productGroup === "On-site installation services");
    assert.equal(install.status, "Gap");
    assert.equal(install.requirementsApplying, 5);
    assert.equal(install.requirementsCovered, 3);
    const steel = nordwind.productGroups.find((g) => g.productGroup === "Steel components");
    assert.equal(steel.status, "Ready");
    assert.equal(steel.requirementsCovered, steel.requirementsApplying);
  });

  it("the counts agree with the requirements listed as not covered", async () => {
    for (const supplier of ["100482", "100497", "100611"]) {
      const result = body(await call(annaMcp, "supplierReadiness", { supplier }));
      for (const entry of result.data.readiness) {
        for (const g of entry.productGroups) {
          const open = entry.requirementsNotCovered.filter((r) => r.productGroup === g.productGroup).length;
          assert.equal(g.requirementsApplying - g.requirementsCovered, open, `${supplier} ${g.productGroup}`);
        }
      }
    }
  });
});

describe("S18-03: requirementTrace from the requirement to the person of the directory", () => {
  beforeEach(reset);

  it("Nordwind Metall GmbH, HSE questionnaire for work on site: HSE row 214, 2026-12, HSE, Katrin Vogel", async () => {
    const result = body(await call(annaMcp, "requirementTrace", { supplier: "Nordwind Metall GmbH", requirement: "HSE questionnaire for work on site" }));
    assert.equal(result.data.found, 1);
    const [t] = result.data.trace;
    assert.equal(t.productGroup, "On-site installation services");
    assert.equal(t.rule, "HSE tab, row 214");
    assert.equal(t.ruleVersion, "2026-12");
    assert.equal(t.function, "HSE");
    assert.equal(t.representative, "Katrin Vogel");
    assert.equal(t.tabOwner, "Katrin Vogel");
    // The state as stored by the check
    const scope = await SELECT.one.from(`${DB}.SupplierScopes`).where({ supplier_supplierNumber: "100482", isLookup: false });
    const row = await SELECT.one.from(`${DB}.ScopeRequirements`).where({ scope_ID: scope.ID, productGroup_code: "INSTALL", requirement_code: "HSEQ" });
    const app = (await GET(`${A}/record(kind='REQUIREMENT',key='${encodeURIComponent(`${scope.ID}|INSTALL|HSEQ`)}')`, anna)).data;
    assert.equal(t.state, app.statusText);
    assert.equal(row.ruleVersion, "2026-12");
    const links = result.records.map((r) => r.link);
    assert.ok(links.some((l) => l.endsWith(`#${app.target}`)), "link to the requirement");
    assert.ok(links.some((l) => l.endsWith("#QualificationRule-review&/RuleVersions('2026-12')")), "link to the rule version");
    assert.match(result.origin, /Determined by rule, rule version 2026-12/);
  });

  it("the OT questionnaire of Nordwind leads to Jonas Weber", async () => {
    const result = body(await call(annaMcp, "requirementTrace", { supplier: "100482", requirement: "OT access questionnaire" }));
    assert.equal(result.data.trace[0].rule, "OT tab, row 57");
    assert.equal(result.data.trace[0].representative, "Jonas Weber");
  });

  it("an unknown supplier or requirement gives 'not found', not an error", async () => {
    for (const args of [{ supplier: "Nobody GmbH", requirement: "HSE questionnaire for work on site" }, { supplier: "100482", requirement: "No such requirement" }, { supplier: "100482", requirement: "HSEQ", productGroup: "No such group" }]) {
      const raw = await call(annaMcp, "requirementTrace", args);
      assert.notEqual(raw.isError, true, JSON.stringify(args));
      assert.match(body(raw).data.note, /^Not found/);
    }
  });
});

describe("S18-04: myExceptionRequests lists the requests of the user of the key", () => {
  beforeEach(reset);

  it("Anna 5 and Ben 4, each only their own, with the status words of the register", async () => {
    for (const [client, user, count] of [[annaMcp, "anna", 5], [benMcp, "ben", 4]]) {
      const result = body(await call(client, "myExceptionRequests"));
      const own = await SELECT.from(`${DB}.ExceptionRequests`).columns("requestNumber").where({ requestedByUser: user });
      assert.equal(result.data.found, count, user);
      assert.deepEqual(result.data.requests.map((r) => r.request).sort(), own.map((r) => r.requestNumber).sort(), user);
      for (const r of result.records) {
        const number = r.title.split(" · ")[0];
        const app = (await GET(`${A}/record(kind='REQUEST',key='${number}')`, anna)).data;
        assert.equal(r.status, app.statusText, number);
        assert.ok(r.link.endsWith(`#${app.target}`), number);
      }
    }
  });

  it("the state filter works by name and by code; an unknown state gives 'not found'", async () => {
    const byCode = body(await call(annaMcp, "myExceptionRequests", { state: "CONFIRMED" }));
    assert.equal(byCode.data.found, 3);
    const confirmedName = byCode.data.requests[0].state;
    const byName = body(await call(annaMcp, "myExceptionRequests", { state: confirmedName }));
    assert.equal(byName.data.found, 3);
    const rejected = body(await call(benMcp, "myExceptionRequests", { state: "REJECTED" }));
    assert.equal(rejected.data.found, 1);
    const raw = await call(annaMcp, "myExceptionRequests", { state: "No such state" });
    assert.notEqual(raw.isError, true);
    assert.match(body(raw).data.note, /^Not found/);
  });
});

describe("S18-05: the draft ID of a preparation", () => {
  beforeEach(reset);

  it("is the ID the panel confirms; the request exists only after Confirm in SAP Fiori", async () => {
    const before = await snapshot();
    const result = body(await call(annaMcp, "requestException", { supplier: "Salzach Anlagentechnik GmbH", requirement: "HSE questionnaire for work on site" }));
    assert.match(result.action.id, /^[0-9a-f-]{36}$/);
    assert.deepEqual(changed(before, await snapshot()).sort(), ["ws_procurement_AgentChannelActions", "ws_procurement_PreparedActions"]);
    const [panel] = (await GET(`${A}/agentActions()`, anna)).data.value;
    assert.equal(panel.id, result.action.id);

    const requests = (await SELECT.from(`${DB}.ExceptionRequests`)).length;
    await POST(`${R}/confirmAction`, { action: result.action.id, justification: panel.content }, anna);
    assert.equal((await SELECT.from(`${DB}.ExceptionRequests`)).length, requests + 1);
  });
});

describe("S18-06: sources named, no AI notice, no other host, nothing written", () => {
  beforeEach(reset);

  it("the new and changed read tools name their sources in English and German and write nothing", async () => {
    const hosts = [];
    const original = globalThis.fetch;
    globalThis.fetch = (url, init) => {
      hosts.push(new URL(String(url?.url ?? url)).hostname);
      return original(url, init);
    };
    const de = await mcp("test-key-anna", "de");
    const before = await snapshot();
    try {
      for (const [tool, args] of [
        ["supplierReadiness", { supplier: "100482" }],
        ["requirementTrace", { supplier: "100482", requirement: "HSEQ" }],
        ["myExceptionRequests", {}],
      ]) {
        const en = body(await call(annaMcp, tool, args));
        assert.match(en.systems, /simulated in this prototype/, tool);
        assert.ok(en.origin, `${tool} names its source`);
        assert.doesNotMatch(JSON.stringify(en), /Created with AI/i, tool);
        const german = body(await call(de, tool, args));
        assert.match(german.systems, /simuliert/, tool);
        assert.notEqual(german.origin, en.origin, `${tool} answers in German`);
      }
    } finally {
      globalThis.fetch = original;
    }
    assert.deepEqual(changed(before, await snapshot()), []);
    assert.deepEqual([...new Set(hosts)].filter((h) => !["localhost", "127.0.0.1", "::1", "[::1]"].includes(h)), []);
  });
});
