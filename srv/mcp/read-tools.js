// Read tools of the MCP adapter, slice S17 (D-073): five tools that only the agent channel offers, in
// addition to the read and prepare tools of S14 and S15. Each calls an existing operation or entity
// of the core service as the user of the API key, inside the transaction the adapter opens, so the
// handlers, role checks and texts of the services apply unchanged. Nothing here computes a rule,
// state or status of its own.
//
// requisitionCheck and ruleOpenItems read through the service like the SAP Fiori apps do: the
// readiness check runs before the read and the derived open items are rebuilt (D-034, D-055), so the
// warning and the open items are the ones the apps show. They create no scope and add no product
// group; readinessTarget is never called.
import cds from "@sap/cds";
import { conditionText, names, sourceText, text, time } from "../texts.js";
import { personOf, REQUEST_CRITICALITY } from "../readiness/register.js";
import { codeOf, requirementTarget, suppliersMatching } from "../assistant/tools.js";

const DB = "ws.procurement";
const { SELECT } = cds.ql;

/** Where the person confirms an action prepared through MCP (S16) */
const PANEL = "ProcurementData-ask";
const requisitionTarget = (number, item) => `PurchaseRequisition-manage&/PurchaseRequisitionItems(requisitionNumber='${number}',itemNumber=${item},IsActiveEntity=true)`;
const requestTarget = (number) => `ExceptionRequest-decide&/ExceptionRequests('${number}')`;
const proposalTarget = (p) =>
  `QualificationRule-review&/RuleVersions('${p.ruleVersion_version}')/proposals(ruleVersion_version='${p.ruleVersion_version}',tab_code='${p.tab_code}',workbookRow=${p.workbookRow})`;
const OPEN_ITEMS = "OpenItem-display";

const service = (name) => cds.connect.to(name);

/** The open actions the user of the key prepared through MCP, as the panel lists them (S16) */
async function preparedActions(_args, ctx) {
  const assistant = await service("AssistantService");
  const actions = (await assistant.send("agentActions", {})) ?? [];
  const records = actions.map((a) => ({ kind: a.kind, title: a.name, subtitle: a.object, statusText: null, criticality: 0, target: PANEL }));
  const data = actions.map((a) => ({
    action: a.name,
    object: a.object,
    recipient: a.system,
    actor: a.actor,
    effect: a.effect,
    preparedThrough: a.channelText,
    textWrittenBy: a.aiGenerated ? a.sourceText : null,
  }));
  return { data: { found: data.length, actions: data }, records, originText: text("MCP_ORIGIN_AGENT_ACTIONS", ctx.locale, [time(new Date().toISOString(), ctx.locale)]) };
}

/** Where a record of getRecord comes from */
async function recordOrigin(kind, key, locale) {
  if (kind === "REQUIREMENT") {
    const scope = await SELECT.one.from(`${DB}.SupplierScopes`).columns("ruleVersion", "checkedAt").where({ ID: String(key).split("|")[0] });
    return text("ASSIST_ORIGIN_RULE", locale, [scope?.ruleVersion || "–", scope?.checkedAt ? time(scope.checkedAt, locale) : "–"]);
  }
  if (kind === "MESSAGE") {
    const latest = (await SELECT.from(`${DB}.InquiryMessages`).columns("receivedAt")).map((m) => m.receivedAt).filter(Boolean).sort().at(-1);
    return text("ASSIST_ORIGIN_MAILBOX", locale, [latest ? time(latest, locale) : "–"]);
  }
  return text("ASSIST_ORIGIN_REGISTER", locale, [time(new Date().toISOString(), locale)]);
}

/** One record by its key, with its stored status (S15) */
async function getRecord({ kind, key }, ctx) {
  const k = String(kind ?? "").trim().toUpperCase();
  const id = String(key ?? "").trim();
  const assistant = await service("AssistantService");
  const record = id && ["REQUEST", "REQUIREMENT", "MESSAGE"].includes(k) ? await assistant.send("record", { kind: k, key: id }) : null;
  if (!record) return { data: { found: 0, note: text("MCP_NOT_FOUND", ctx.locale, [k || "–", id || "–"]) }, records: [], originText: null };
  return {
    data: { found: 1, kind: record.kind, title: record.title, subtitle: record.subtitle, status: record.statusText },
    records: [record],
    originText: await recordOrigin(k, id, ctx.locale),
  };
}

/** The items of a purchase requisition with status and warning, as the app Purchase Requisitions shows them */
async function requisitionCheck({ requisition, item }, ctx) {
  const { locale } = ctx;
  const number = String(requisition ?? "").trim();
  const readiness = await service("ReadinessService");
  const where = { requisitionNumber: number };
  if (item !== undefined && item !== null && String(item).trim() !== "") where.itemNumber = Number(item);
  const rows = number ? await readiness.read(readiness.entities.PurchaseRequisitionItems).where(where) : [];
  if (!rows.length) return { data: { found: 0, note: text("MCP_REQUISITION_NOT_FOUND", locale, [number || "–"]) }, records: [], originText: null };
  rows.sort((a, b) => a.itemNumber - b.itemNumber);
  const statusNames = await names("QualificationStatuses", rows.map((r) => r.status_code), locale);
  const groupNames = await names("ProductGroups", rows.map((r) => r.materialGroup_code), locale);
  const companyNames = await names("OperatingCompanies", rows.map((r) => r.operatingCompany_code), locale);
  const numbers = rows.map((r) => r.supplier_supplierNumber).filter(Boolean);
  const suppliers = new Map((numbers.length ? await SELECT.from(`${DB}.Suppliers`).columns("supplierNumber", "name").where({ supplierNumber: { in: numbers } }) : []).map((s) => [s.supplierNumber, s.name]));
  const supplierOf = (r) => (r.supplier_supplierNumber ? `${suppliers.get(r.supplier_supplierNumber) ?? ""} (${r.supplier_supplierNumber})` : null);
  const records = rows.map((r) => ({
    kind: "REQUISITION_ITEM",
    title: `${r.requisitionNumber}/${r.itemNumber} · ${r.shortText ?? ""}`,
    subtitle: [supplierOf(r), groupNames.get(r.materialGroup_code)].filter(Boolean).join(" · "),
    statusText: statusNames.get(r.status_code) ?? null,
    criticality: r.criticality ?? 0,
    target: requisitionTarget(r.requisitionNumber, r.itemNumber),
  }));
  const data = rows.map((r) => ({
    requisition: r.requisitionNumber,
    item: r.itemNumber,
    shortText: r.shortText,
    supplier: supplierOf(r),
    operatingCompany: companyNames.get(r.operatingCompany_code) ?? null,
    productGroup: groupNames.get(r.materialGroup_code) ?? null,
    status: statusNames.get(r.status_code) ?? null,
    warning: r.warningText ?? null,
    reasonNotChecked: r.reasonText ?? null,
  }));
  const versions = [...new Set(rows.map((r) => r.ruleVersion).filter(Boolean))].join(", ");
  const checked = rows.map((r) => r.checkedAt).filter(Boolean).sort().at(-1);
  return { data: { found: data.length, items: data }, records, originText: text("MCP_ORIGIN_REQUISITION", locale, [versions || "–", checked ? time(checked, locale) : "–"]) };
}

/** The open items of the rule review, and the rule proposals that wait for the tab owner of the key */
async function ruleOpenItems(_args, ctx) {
  const { locale, user } = ctx;
  const rules = await service("RuleService");
  const { OpenItems, RuleProposals } = rules.entities;
  const items = await rules.read(OpenItems);
  const me = personOf(user);
  const proposals = (await rules.read(RuleProposals).where({ state_code: "OPEN" })).filter((p) => p.owner === me);
  const kindNames = await names("OpenItemKinds", items.map((i) => i.kind_code), locale);
  const functionNames = await names("Functions", items.map((i) => i.function_code), locale);
  const companyNames = await names("OperatingCompanies", items.map((i) => i.operatingCompany_code), locale);
  const requestStates = await names("ExceptionRequestStates", items.map((i) => i.requestState_code), locale);
  const proposalStates = await names("ProposalStates", proposals.map((p) => p.state_code), locale);
  const records = [
    ...items.map((i) => ({
      kind: "OPEN_ITEM",
      title: i.subject,
      subtitle: [kindNames.get(i.kind_code), functionNames.get(i.function_code), companyNames.get(i.operatingCompany_code)].filter(Boolean).join(" · "),
      statusText: requestStates.get(i.requestState_code) ?? kindNames.get(i.kind_code) ?? null,
      criticality: i.criticality ?? 0,
      target: i.request_requestNumber ? requestTarget(i.request_requestNumber) : OPEN_ITEMS,
    })),
    ...proposals.map((p) => ({
      kind: "RULE_PROPOSAL",
      title: p.titleText,
      subtitle: p.ruleText,
      statusText: proposalStates.get(p.state_code) ?? null,
      criticality: p.criticality ?? 0,
      target: proposalTarget(p),
    })),
  ];
  const data = {
    openItems: items.map((i) => ({
      item: i.subject,
      kind: kindNames.get(i.kind_code) ?? null,
      function: functionNames.get(i.function_code) ?? null,
      operatingCompany: companyNames.get(i.operatingCompany_code) ?? null,
      waitingDays: i.ageDays ?? null,
      request: i.request_requestNumber ?? null,
      requestState: requestStates.get(i.requestState_code) ?? null,
    })),
    proposalsForYou: proposals.map((p) => ({
      rule: p.titleText,
      ruleText: p.ruleText,
      comment: p.comment ?? null,
      proposal: p.decisionText,
      state: proposalStates.get(p.state_code) ?? null,
    })),
  };
  return { data, records, originText: text("MCP_ORIGIN_RULE_REVIEW", locale, [time(new Date().toISOString(), locale)]) };
}

/** The demo user of the API key */
async function whoAmI(_args, ctx) {
  const readiness = await service("ReadinessService");
  const me = await readiness.send("currentUser", {});
  // cds.env may hold the roles of a mocked user as a list or as an object with the roles as keys
  const configured = cds.env.requires?.auth?.users?.[ctx.user.id]?.roles ?? [];
  const roles = Array.isArray(configured) ? configured : Object.keys(configured);
  return {
    data: { user: me?.id ?? ctx.user.id, firstName: me?.firstName ?? null, lastName: me?.lastName ?? null, roles },
    records: [],
    originText: text("MCP_ORIGIN_USER", ctx.locale),
  };
}

// ---------------------------------------------------------------- S18 (D-074)
// Both read the stored results only, as the tools of S14 do: they do not run the check.

const ruleVersionTarget = (version) => `QualificationRule-review&/RuleVersions('${version}')`;

/** Requirement → rule row → rule version → function → person of the approver directory */
async function requirementTrace({ supplier, requirement, productGroup }, ctx) {
  const { locale } = ctx;
  const notFound = () => ({ data: { found: 0, note: text("MCP_TRACE_NOT_FOUND", locale, [supplier || "–", requirement || "–"]) }, records: [], originText: null });
  const matches = supplier ? await suppliersMatching(supplier) : [];
  const req = await codeOf("Requirements", requirement, locale);
  const group = productGroup ? await codeOf("ProductGroups", productGroup, locale) : null;
  if (!matches.length || !req || (productGroup && !group)) return notFound();
  const scopes = await SELECT.from(`${DB}.SupplierScopes`).where({ isLookup: false, supplier_supplierNumber: { in: matches.map((m) => m.supplierNumber) } });
  const rows = scopes.length
    ? await SELECT.from(`${DB}.ScopeRequirements`).where({ scope_ID: { in: scopes.map((s) => s.ID) }, requirement_code: req, ...(group ? { productGroup_code: group } : {}) }).orderBy("sortOrder")
    : [];
  if (!rows.length) return notFound();

  const requirementNames = await names("Requirements", [req], locale);
  const groupNames = await names("ProductGroups", rows.map((r) => r.productGroup_code), locale);
  const stateNames = await names("RequirementStates", rows.map((r) => r.state_code), locale);
  const functionNames = await names("Functions", rows.map((r) => r.function_code), locale);
  const companyNames = await names("OperatingCompanies", scopes.map((s) => s.operatingCompany_code), locale);
  const tabs = new Map((await SELECT.from(`${DB}.WorkbookTabs`).columns("code", "owner")).map((t) => [t.code, t.owner]));
  const numbers = rows.map((r) => r.lastRequest_requestNumber).filter(Boolean);
  const requests = numbers.length ? await SELECT.from(`${DB}.ExceptionRequests`).columns("requestNumber", "state_code").where({ requestNumber: { in: numbers } }) : [];
  const requestStates = await names("ExceptionRequestStates", requests.map((r) => r.state_code), locale);

  const records = [];
  const data = [];
  for (const r of rows) {
    const scope = scopes.find((s) => s.ID === r.scope_ID);
    const who = matches.find((m) => m.supplierNumber === scope.supplier_supplierNumber);
    const directory = await SELECT.one.from(`${DB}.ApproverDirectory`).where({ function_code: r.function_code, operatingCompany_code: scope.operatingCompany_code });
    const rule = await sourceText(r.tab_code, r.workbookRow, locale);
    const last = requests.find((q) => q.requestNumber === r.lastRequest_requestNumber);
    records.push({
      kind: "REQUIREMENT",
      title: requirementNames.get(req),
      subtitle: `${who.name} (${who.supplierNumber}) · ${groupNames.get(r.productGroup_code)} · ${rule}`,
      statusText: stateNames.get(r.state_code) ?? null,
      criticality: r.criticality ?? 0,
      target: requirementTarget(r.scope_ID, r.productGroup_code, r.requirement_code),
    });
    records.push({ kind: "RULE", title: rule, subtitle: r.ruleVersion, statusText: null, criticality: 0, target: ruleVersionTarget(r.ruleVersion) });
    data.push({
      supplier: `${who.name} (${who.supplierNumber})`,
      operatingCompany: companyNames.get(scope.operatingCompany_code) ?? null,
      productGroup: groupNames.get(r.productGroup_code) ?? null,
      requirement: requirementNames.get(req),
      state: stateNames.get(r.state_code) ?? null,
      appliesOnlyWhen: r.conditional ? conditionText(r.conditionType_code, r.conditionValue, locale) : null,
      rule,
      condition: conditionText(r.conditionType_code, r.conditionValue, locale),
      ruleVersion: r.ruleVersion,
      tabOwner: tabs.get(r.tab_code) ?? null,
      function: functionNames.get(r.function_code) ?? null,
      representative: directory?.representative ?? null,
      deputy: directory?.deputy ?? null,
      lastRequest: last ? { request: last.requestNumber, state: requestStates.get(last.state_code) } : null,
    });
  }
  const versions = [...new Set(rows.map((r) => r.ruleVersion).filter(Boolean))].join(", ");
  const checked = scopes.map((s) => s.checkedAt).filter(Boolean).sort().at(-1);
  return { data: { found: data.length, trace: data }, records, originText: text("ASSIST_ORIGIN_RULE", locale, [versions || "–", checked ? time(checked, locale) : "–"]) };
}

/** Every exception request of the user of the key, in every state */
async function myExceptionRequests({ state }, ctx) {
  const { locale, user } = ctx;
  const code = state ? await codeOf("ExceptionRequestStates", state, locale) : null;
  if (state && !code) return { data: { found: 0, note: text("MCP_STATE_NOT_FOUND", locale, [state]) }, records: [], originText: null };
  const rows = await SELECT.from(`${DB}.ExceptionRequests`)
    .where({ requestedByUser: user.id, ...(code ? { state_code: code } : {}) })
    .orderBy("requestNumber");
  const stateNames = await names("ExceptionRequestStates", rows.map((r) => r.state_code), locale);
  const requirementNames = await names("Requirements", rows.map((r) => r.requirement_code), locale);
  const groupNames = await names("ProductGroups", rows.map((r) => r.productGroup_code), locale);
  const functionNames = await names("Functions", rows.map((r) => r.function_code), locale);
  const numbers = [...new Set(rows.map((r) => r.supplier_supplierNumber).filter(Boolean))];
  const suppliers = new Map((numbers.length ? await SELECT.from(`${DB}.Suppliers`).columns("supplierNumber", "name").where({ supplierNumber: { in: numbers } }) : []).map((s) => [s.supplierNumber, s.name]));
  const records = rows.map((r) => ({
    kind: "REQUEST",
    title: `${r.requestNumber} · ${requirementNames.get(r.requirement_code)}`,
    subtitle: `${suppliers.get(r.supplier_supplierNumber) ?? ""} · ${functionNames.get(r.function_code)}`,
    statusText: stateNames.get(r.state_code) ?? null,
    criticality: REQUEST_CRITICALITY[r.state_code] ?? 0,
    target: requestTarget(r.requestNumber),
  }));
  const data = rows.map((r) => ({
    request: r.requestNumber,
    supplier: suppliers.get(r.supplier_supplierNumber) ?? null,
    productGroup: groupNames.get(r.productGroup_code) ?? null,
    requirement: requirementNames.get(r.requirement_code) ?? null,
    function: functionNames.get(r.function_code) ?? null,
    state: stateNames.get(r.state_code) ?? null,
    requestedAt: r.requestedAt ? time(r.requestedAt, locale) : null,
    decidedBy: r.decidedBy ?? null,
    decidedAt: r.decidedAt ? time(r.decidedAt, locale) : null,
  }));
  return { data: { found: data.length, requests: data }, records, originText: text("ASSIST_ORIGIN_REGISTER", locale, [time(new Date().toISOString(), locale)]) };
}

/** The read tools of S17 and S18, by name, with the JSON schema the MCP client sees (D-073, D-074) */
export const MCP_READ_TOOLS = {
  preparedActions: {
    run: preparedActions,
    description:
      "Actions the person who called prepared through this agent channel (exception requests, replies, routings) that still wait for their confirmation in SAP Fiori, in the app Ask about Procurement Data (simulated), panel Prepared Actions from the Agent Channel. Nothing in the list has been requested, sent or routed yet.",
    inputSchema: { type: "object", properties: {} },
  },
  getRecord: {
    run: getRecord,
    description:
      "One record by its key, with its stored status and a link to it in SAP Fiori: an exception request (kind REQUEST, key the request number such as EXC-1007), a requirement of a supplier (kind REQUIREMENT, key scope|product group|requirement) or a supplier e-mail (kind MESSAGE, key the message ID such as M5).",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["REQUEST", "REQUIREMENT", "MESSAGE"], description: "Kind of record" },
        key: { type: "string", description: "Key of the record, e.g. EXC-1007 or M5" },
      },
      required: ["kind", "key"],
    },
  },
  requisitionCheck: {
    run: requisitionCheck,
    description:
      "The items of one purchase requisition of SAP S/4HANA (simulated) with supplier, product group, qualification status and the warning the purchaser sees, as determined by the qualification rules. The warning does not block the requisition; it only reads.",
    inputSchema: {
      type: "object",
      properties: {
        requisition: { type: "string", description: "Number of the purchase requisition, e.g. 10004512" },
        item: { type: "string", description: "Optional item number, e.g. 10" },
      },
      required: ["requisition"],
    },
  },
  ruleOpenItems: {
    run: ruleOpenItems,
    description:
      "Open items of the rule review (requests that wait, cards not delivered, product groups without a rule, functions without a representative) and the rule proposals that wait for the decision of the person who called, as the owner of their tab of the rule workbook.",
    inputSchema: { type: "object", properties: {} },
  },
  whoAmI: {
    run: whoAmI,
    description: "The demo user this API key belongs to, with name and roles. The tools run as this user.",
    inputSchema: { type: "object", properties: {} },
  },
  requirementTrace: {
    run: requirementTrace,
    description:
      "Where a requirement of a supplier comes from: its state, the rule row of the rule workbook (tab and row) with its condition, the rule version, the owner of the tab, the function and the representative and deputy of that function in the approver directory, and the last exception request. One entry per product group the requirement applies to.",
    inputSchema: {
      type: "object",
      properties: {
        supplier: { type: "string", description: "Supplier name or six-digit supplier number" },
        requirement: { type: "string", description: "The requirement, e.g. HSE questionnaire for work on site" },
        productGroup: { type: "string", description: "Optional product group, e.g. On-site installation services" },
      },
      required: ["supplier", "requirement"],
    },
  },
  myExceptionRequests: {
    run: myExceptionRequests,
    description:
      "Every exception request the person who called has requested, in every state (requested, returned, confirmed, rejected, due for review, withdrawn and others), with supplier, product group, requirement, function, state and who decided. Optional filter by state.",
    inputSchema: {
      type: "object",
      properties: { state: { type: "string", description: "Optional state, e.g. Requested or Exception confirmed" } },
    },
  },
};
