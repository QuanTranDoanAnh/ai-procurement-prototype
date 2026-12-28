// MCP adapter, slice S16 (DEV-003, D-070, D-071): the box "MCP adapter" of the solution architecture,
// figure 1. An agent outside the prototype, such as a Copilot Studio agent, calls the same core
// service as the SAP Fiori apps through MCP (streamable HTTP, stateless). The adapter is thin: each
// tool is an existing tool of "Ask about Procurement Data (simulated)" (srv/assistant/tools.js and
// srv/assistant/actions.js), run as the demo user of the API key, so the role checks, refusals and
// rules of the services apply unchanged. It computes no rule, state or text of its own.
//
// What the adapter does not do: confirm, decide, send or route anything; call SAP S/4HANA, SAP Ariba
// SLP or any other host (they are simulated behind the core service). A prepare tool stores a
// preparation that the same person confirms or cancels in SAP Fiori (AssistantService.agentActions).
import cds from "@sap/cds";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { TOOLS, originLine, runTool as runReadTool } from "../assistant/tools.js";
import { PREPARE_TOOLS } from "../assistant/actions.js";
import { MCP_READ_TOOLS } from "./read-tools.js";
import { text } from "../texts.js";

const DB = "ws.procurement";
const { SELECT, INSERT } = cds.ql;
const log = cds.log("mcp");

/** At most this many actions prepared through MCP wait for a person's confirmation, per user (D-071) */
export const MAX_OPEN = 5;
/** Where the person confirms an action prepared through MCP */
const PANEL = "ProcurementData-ask";

/** The tools offered through MCP: the read tools of S14, the prepare tools of S15 (D-070) and the read tools of S17 (D-073) */
function mcpTools() {
  const confirmIn = " The person who called confirms or cancels it in SAP Fiori, in the app Ask about Procurement Data (simulated), panel Prepared Actions from the Agent Channel.";
  const read = Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: t.parameters }));
  const prepare = Object.entries(PREPARE_TOOLS).map(([name, t]) => {
    const inputSchema = structuredClone(t.parameters);
    let description = t.description;
    // Through MCP no model of the prototype writes a reply text; the person edits it in the confirmation (D-071)
    if (name === "sendReply") {
      delete inputSchema.properties.text;
      description = description.replace(/ Optionally a reply text of your own, in the language of the draft\./, "");
    }
    return { name, description: description + confirmIn, inputSchema };
  });
  const agentRead = Object.entries(MCP_READ_TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: t.inputSchema }));
  return [...read, ...prepare, ...agentRead];
}

/** The demo user an API key belongs to: keys from MCP_KEY_<USER> in .env, users from package.json */
export function userOfKey(key) {
  const users = cds.env.requires?.auth?.users ?? {};
  if (!key) return null;
  for (const [id, conf] of Object.entries(users)) {
    const expected = process.env[`MCP_KEY_${id.toUpperCase()}`];
    if (expected && expected === key) return new cds.User({ id, roles: conf.roles ?? [], attr: conf.attr ?? {} });
  }
  return null;
}

/** The API key of a request: "Authorization: Bearer <key>" or "X-API-Key: <key>" */
function keyOf(req) {
  const auth = String(req.headers.authorization ?? "");
  if (/^bearer\s+/i.test(auth)) return auth.replace(/^bearer\s+/i, "").trim();
  return String(req.headers["x-api-key"] ?? "").trim() || null;
}

const localeOf = (req) => (/^de\b/i.test(String(req.headers["accept-language"] ?? "")) ? "de" : "en");

/** The base of absolute links, as the caller reached the service (also through a tunnel) */
function baseOf(req) {
  const proto = String(req.headers["x-forwarded-proto"] ?? req.protocol ?? "http").split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost:4004").split(",")[0].trim();
  return `${proto}://${host}`;
}

/**
 * Open actions prepared through MCP of a user: rows whose preparation still exists (D-071). Confirm,
 * Cancel and a replacing preparation remove the row together with the preparation; the check here
 * keeps the list right in any case. Reads only.
 */
export async function openAgentActions(userId) {
  const rows = await SELECT.from(`${DB}.AgentChannelActions`).where({ preparedBy: userId }).orderBy("preparedAt");
  const open = [];
  for (const row of rows) {
    const table = row.service === "readiness" ? "PreparedActions" : "PreparedMailActions";
    const prep = await SELECT.one.from(`${DB}.${table}`).where({ ID: row.ID, preparedBy: userId });
    if (prep) open.push({ row, prep });
  }
  return open;
}

/**
 * Runs one MCP tool as the user, in the language of the call. Returns the MCP result. The "named"
 * check of D-069 runs against the arguments of the call (D-071).
 */
export async function callTool(name, args, { user, locale, base }) {
  const read = TOOLS[name];
  const prepare = PREPARE_TOOLS[name];
  const agentRead = MCP_READ_TOOLS[name];
  if (!read && !prepare && !agentRead) return { content: [{ type: "text", text: text("MCP_UNKNOWN_TOOL", locale, [name]) }], isError: true };
  const input = args && typeof args === "object" ? { ...args } : {};
  if (name === "sendReply") delete input.text;
  return cds.tx({ user, locale }, async () => {
    const ctx = { locale, language: locale, user, words: JSON.stringify(input), prepared: 0, model: null };
    const link = (target) => `${base}/launchpad.html#${target}`;
    const panel = link(PANEL);
    if (prepare && (await openAgentActions(user.id)).length >= MAX_OPEN) {
      return answer({ prepared: false, reason: text("MCP_LIMIT", locale, [MAX_OPEN, panel]) });
    }
    const result = prepare ? await prepare.run(input, ctx) : agentRead ? await agentRead.run(input, ctx) : await runReadTool(name, input, ctx);
    const body = {
      data: result.data,
      records: (result.records ?? []).map((r) => ({ title: r.title, subtitle: r.subtitle, status: r.statusText, link: link(r.target) })),
      origin: result.originText ?? (originLine([result.origin], text, locale) || null),
      systems: text("MCP_SYSTEMS", locale),
    };
    if (prepare && result.action) {
      const a = result.action;
      await INSERT.into(`${DB}.AgentChannelActions`).entries({ ID: a.id, service: a.service, kind: a.kind, preparedBy: user.id, preparedAt: new Date().toISOString(), recordKey: a.recordKey });
      // The ID of the preparation ("draft ID", S18, D-074): the key the panel confirms; no MCP tool accepts it
      body.action = { id: a.id, name: a.name, recipient: a.system, object: a.object, textWrittenBy: a.aiGenerated ? a.sourceText : null };
      body.status = text("MCP_PREPARED", locale, [a.name, panel]);
    } else if (prepare) {
      body.status = text("MCP_REFUSED", locale, [result.data?.reason ?? ""]);
    }
    return answer(body);
  });
}

const answer = (body) => ({ content: [{ type: "text", text: JSON.stringify(body, null, 2) }] });

/** An MCP server for one request, for the user of its key */
function serverFor(caller) {
  const server = new Server({ name: "procurement-core-service-simulated", version: "1.0.0" }, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: mcpTools() }));
  server.setRequestHandler(CallToolRequestSchema, async (request) => callTool(request.params.name, request.params.arguments, caller));
  return server;
}

/** Mounts POST /mcp; GET and DELETE are not offered in stateless mode */
export function serveMcp(app, express) {
  const refuse = (res, status, message) => res.status(status).json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null });
  app.post("/mcp", express.json({ limit: "1mb" }), async (req, res) => {
    const user = userOfKey(keyOf(req));
    if (!user) return refuse(res, 401, "A valid API key of a demo user is required (Authorization: Bearer <key> or X-API-Key).");
    const caller = { user, locale: localeOf(req), base: baseOf(req) };
    const server = serverFor(caller);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => {
      transport.close();
      server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (e) {
      log.error("MCP request failed", e);
      if (!res.headersSent) refuse(res, 500, "Internal error");
    }
  });
  app.all("/mcp", (req, res) => refuse(res, 405, "Method not allowed: this MCP endpoint is stateless and takes POST only."));
}

/** The seeded action of the demo: who prepared it through MCP, and for which requirement (D-072) */
const SEEDED = { user: "ben", supplier: "100504", productGroup: "ELEC", requirement: "HRQ", minutesAgo: 20 };

/**
 * Seeds one exception request prepared through the MCP adapter, waiting for Ben's confirmation
 * (D-072), so that the demo and the UI check show the panel without an agent. It is written as the
 * prepare operation writes it, with the prepared justification, and without a call of the model.
 * A preparation is not a result: the state of the requirement still comes from the check.
 */
export async function seedAgentAction(start = new Date()) {
  const scope = await SELECT.one.from(`${DB}.SupplierScopes`).where({ supplier_supplierNumber: SEEDED.supplier, isLookup: false });
  const row = scope && (await SELECT.one.from(`${DB}.ScopeRequirements`).where({ scope_ID: scope.ID, productGroup_code: SEEDED.productGroup, requirement_code: SEEDED.requirement }));
  if (!row) return log.warn("Seeded agent action: requirement not found");
  const draft = (await SELECT.one.from(`${DB}.PreparedTexts`).where({ kind: "justification", supplier_supplierNumber: SEEDED.supplier, productGroup_code: SEEDED.productGroup, requirement_code: SEEDED.requirement }))?.text ?? "";
  const ID = cds.utils.uuid();
  const preparedAt = new Date(start.getTime() - SEEDED.minutesAgo * 60000).toISOString();
  await INSERT.into(`${DB}.PreparedActions`).entries({
    ID,
    preparedBy: SEEDED.user,
    preparedAt,
    scope_ID: scope.ID,
    supplier_supplierNumber: SEEDED.supplier,
    productGroup_code: row.productGroup_code,
    operatingCompany_code: scope.operatingCompany_code,
    requirement_code: row.requirement_code,
    function_code: row.function_code,
    draft,
    aiGenerated: !!draft,
  });
  await INSERT.into(`${DB}.AgentChannelActions`).entries({ ID, service: "readiness", kind: "EXCEPTION", preparedBy: SEEDED.user, preparedAt, recordKey: `${scope.ID}|${row.productGroup_code}|${row.requirement_code}` });
}
