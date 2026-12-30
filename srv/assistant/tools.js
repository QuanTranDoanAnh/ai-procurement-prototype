// Tools of "Ask about Procurement Data (simulated)", slice S14: the skills qualification, supplier
// inquiry and my open items of the solution architecture, section 6.4. Every tool only reads: plain
// SELECTs of the stored results, without running the readiness check again (a check writes its
// results, history and request states; S14-02). The time of the data is the time of the last check,
// and the answer says so (PF-12).
//
// Each tool returns `data` for the model (plain values; a supplier's text only as data to quote),
// `records` for the screen (status as stored, with its semantic state and a link) and `origin`.
import cds from "@sap/cds";
import { country, names, sourceText, time } from "../texts.js";
import { REQUEST_CRITICALITY } from "../readiness/register.js";

const DB = "ws.procurement";
const { SELECT } = cds.ql;

const NOT_COVERED_GROUP = ["GAP", "EXCEPTION_PENDING"];
const COVERED_STATE = ["COMPLETE", "EXCEPTION_CONFIRMED"];
const OPEN_REQUEST = ["REQUESTED", "RETURNED", "DUE_FOR_REVIEW"];
const OPEN_MESSAGE = ["DRAFT_READY", "NEEDS_ROUTING"];
// Semantic state of a message state, as in srv/inquiry-service.cds (D-059)
const MESSAGE_CRITICALITY = { DRAFT_READY: 5, NEEDS_ROUTING: 2, ANSWERED: 3, ROUTED: 3 };

const norm = (s) => String(s ?? "").toLocaleLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").trim();

/** The code of a code list entry named by code or by name, in English or the language of the request */
export async function codeOf(entity, term, locale) {
  if (!term) return null;
  const t = norm(term);
  const rows = await SELECT.from(`${DB}.${entity}`).columns("code", "name");
  const local = locale ? await SELECT.from(`${DB}.${entity}.texts`).columns("code", "name").where({ locale }) : [];
  const all = [...rows, ...local];
  const hit = all.find((r) => norm(r.code) === t || norm(r.name) === t) ?? all.find((r) => norm(r.name).includes(t) || t.includes(norm(r.name)));
  return hit?.code ?? null;
}

/** Suppliers named by number or by a part of the name */
export async function suppliersMatching(term) {
  const t = norm(term);
  if (!t) return [];
  const all = await SELECT.from(`${DB}.Suppliers`).columns("supplierNumber", "name", "country");
  return all.filter((s) => s.supplierNumber === String(term).trim() || norm(s.name).includes(t) || t.includes(norm(s.name)));
}

const scopeTarget = (id) => `SupplierReadiness-display&/SupplierScopes('${id}')`;
export const requirementTarget = (id, group, requirement) =>
  `${scopeTarget(id)}/requirements(scope_ID='${id}',productGroup_code='${group}',requirement_code='${requirement}')`;
export const requestTarget = (number) => `ExceptionRequest-decide&/ExceptionRequests('${number}')`;
const messageTarget = (id) => `SupplierInquiry-answer&/InquiryMessages('${id}')`;

/** The latest check of the scopes, for the origin line */
function checkOrigin(scopes) {
  const checked = scopes.map((s) => s.checkedAt).filter(Boolean).sort();
  const versions = [...new Set(scopes.map((s) => s.ruleVersion).filter(Boolean))];
  return { kind: "RULE", ruleVersion: versions.join(", "), time: checked.at(-1) ?? null };
}

/**
 * Qualification: suppliers with a product group that is not covered (Gap or Exception pending),
 * optionally for one product group and one operating company.
 */
async function findGaps({ productGroup, operatingCompany, country: inCountry } = {}, { locale }) {
  const group = await codeOf("ProductGroups", productGroup, locale);
  const company = await codeOf("OperatingCompanies", operatingCompany, locale);
  if (productGroup && !group) return { data: { found: 0, note: `No product group matches "${productGroup}".` }, records: [], origin: null };
  if (operatingCompany && !company) return { data: { found: 0, note: `No operating company matches "${operatingCompany}".` }, records: [], origin: null };
  const scopes = await SELECT.from(`${DB}.SupplierScopes`).where({ isLookup: false, ...(company ? { operatingCompany_code: company } : {}) });
  const ids = scopes.map((s) => s.ID);
  const groups = ids.length
    ? await SELECT.from(`${DB}.ScopeProductGroups`).where({ scope_ID: { in: ids }, status_code: { in: NOT_COVERED_GROUP }, ...(group ? { productGroup_code: group } : {}) })
    : [];
  const suppliers = await SELECT.from(`${DB}.Suppliers`).columns("supplierNumber", "name", "country");
  const supplierNames = new Map(suppliers.map((s) => [s.supplierNumber, s.name]));
  const supplierCountry = new Map(suppliers.map((s) => [s.supplierNumber, country(s.country, locale)]));
  const groupNames = await names("ProductGroups", groups.map((g) => g.productGroup_code), locale);
  const statusNames = await names("QualificationStatuses", groups.map((g) => g.status_code), locale);
  const companyNames = await names("OperatingCompanies", scopes.map((s) => s.operatingCompany_code), locale);
  const records = [];
  const data = [];
  const used = [];
  // The country of the supplier, by ISO code or name in English or the language of the request
  const wanted = norm(inCountry);
  const inWanted = (code) => !wanted || norm(code) === wanted || norm(country(code, "en")) === wanted || norm(country(code, locale)) === wanted;
  for (const g of groups) {
    const scope = scopes.find((s) => s.ID === g.scope_ID);
    if (!inWanted(suppliers.find((x) => x.supplierNumber === scope.supplier_supplierNumber)?.country)) continue;
    used.push(scope);
    const supplier = `${supplierNames.get(scope.supplier_supplierNumber)} (${scope.supplier_supplierNumber})`;
    records.push({
      kind: "SUPPLIER_GROUP",
      title: supplier,
      subtitle: `${groupNames.get(g.productGroup_code)} · ${companyNames.get(scope.operatingCompany_code)}`,
      statusText: statusNames.get(g.status_code),
      criticality: g.criticality,
      target: scopeTarget(scope.ID),
    });
    data.push({ supplier, country: supplierCountry.get(scope.supplier_supplierNumber), productGroup: groupNames.get(g.productGroup_code), operatingCompany: companyNames.get(scope.operatingCompany_code), status: statusNames.get(g.status_code) });
  }
  return { data: { found: data.length, suppliers: data }, records, origin: used.length ? checkOrigin(used) : checkOrigin(scopes) };
}

/** Qualification: readiness of one supplier per product group, and the requirements not covered */
async function supplierReadiness({ supplier } = {}, { locale }) {
  const matches = await suppliersMatching(supplier);
  if (!matches.length) return { data: { found: 0, note: `No supplier matches "${supplier}".` }, records: [], origin: null };
  const numbers = matches.map((m) => m.supplierNumber);
  const scopes = await SELECT.from(`${DB}.SupplierScopes`).where({ isLookup: false, supplier_supplierNumber: { in: numbers } });
  const ids = scopes.map((s) => s.ID);
  const groups = ids.length ? await SELECT.from(`${DB}.ScopeProductGroups`).where({ scope_ID: { in: ids } }) : [];
  const reqs = ids.length
    ? await SELECT.from(`${DB}.ScopeRequirements`).where({ scope_ID: { in: ids }, conditional: false, state_code: { "not in": COVERED_STATE } }).orderBy("sortOrder")
    : [];
  // The requirements that apply without a condition, per scope and product group, for the counts (S18, D-074)
  const applying = ids.length ? await SELECT.from(`${DB}.ScopeRequirements`).columns("scope_ID", "productGroup_code", "state_code").where({ scope_ID: { in: ids }, conditional: false }) : [];
  const groupNames = await names("ProductGroups", [...groups, ...reqs].map((g) => g.productGroup_code), locale);
  const statusNames = await names("QualificationStatuses", groups.map((g) => g.status_code), locale);
  const stateNames = await names("RequirementStates", reqs.map((r) => r.state_code), locale);
  const requirementNames = await names("Requirements", reqs.map((r) => r.requirement_code), locale);
  const functionNames = await names("Functions", reqs.map((r) => r.function_code), locale);
  const companyNames = await names("OperatingCompanies", scopes.map((s) => s.operatingCompany_code), locale);
  const records = [];
  const data = [];
  for (const scope of scopes) {
    const who = `${matches.find((m) => m.supplierNumber === scope.supplier_supplierNumber)?.name} (${scope.supplier_supplierNumber})`;
    const entry = { supplier: who, country: country(matches.find((m) => m.supplierNumber === scope.supplier_supplierNumber)?.country, locale), operatingCompany: companyNames.get(scope.operatingCompany_code), productGroups: [], requirementsNotCovered: [] };
    for (const g of groups.filter((x) => x.scope_ID === scope.ID)) {
      records.push({
        kind: "SUPPLIER_GROUP",
        title: `${groupNames.get(g.productGroup_code)}`,
        subtitle: `${who} · ${companyNames.get(scope.operatingCompany_code)}`,
        statusText: statusNames.get(g.status_code),
        criticality: g.criticality,
        target: scopeTarget(scope.ID),
      });
      const ofGroup = applying.filter((r) => r.scope_ID === scope.ID && r.productGroup_code === g.productGroup_code);
      entry.productGroups.push({
        productGroup: groupNames.get(g.productGroup_code),
        status: statusNames.get(g.status_code),
        statusCode: g.status_code,
        requirementsApplying: ofGroup.length,
        requirementsCovered: ofGroup.filter((r) => COVERED_STATE.includes(r.state_code)).length,
      });
    }
    for (const r of reqs.filter((x) => x.scope_ID === scope.ID)) {
      const source = await sourceText(r.tab_code, r.workbookRow, locale);
      records.push({
        kind: "REQUIREMENT",
        title: requirementNames.get(r.requirement_code),
        subtitle: `${groupNames.get(r.productGroup_code)} · ${source} · ${functionNames.get(r.function_code)}`,
        statusText: stateNames.get(r.state_code),
        criticality: r.criticality,
        target: requirementTarget(scope.ID, r.productGroup_code, r.requirement_code),
      });
      entry.requirementsNotCovered.push({ requirement: requirementNames.get(r.requirement_code), productGroup: groupNames.get(r.productGroup_code), rule: source, function: functionNames.get(r.function_code), state: stateNames.get(r.state_code) });
    }
    data.push(entry);
  }
  return { data: { found: data.length, readiness: data }, records, origin: checkOrigin(scopes) };
}

/** Supplier inquiry: messages of the mailbox (simulated), optionally in one state */
async function inquiries({ state } = {}, { locale }) {
  const code = await codeOf("MessageStates", state, locale);
  if (state && !code) return { data: { found: 0, note: `No message state matches "${state}".` }, records: [], origin: null };
  const messages = await SELECT.from(`${DB}.InquiryMessages`).where(code ? { state_code: code } : {}).orderBy("receivedAt desc");
  const stateNames = await names("MessageStates", messages.map((m) => m.state_code), locale);
  const topicNames = await names("Topics", messages.map((m) => m.topic_code), locale);
  const records = messages.map((m) => ({
    kind: "MESSAGE",
    title: m.subject,
    subtitle: [m.senderName, topicNames.get(m.topic_code)].filter(Boolean).join(" · "),
    statusText: stateNames.get(m.state_code),
    criticality: MESSAGE_CRITICALITY[m.state_code] ?? 0,
    target: messageTarget(m.messageId),
  }));
  // The e-mail is a supplier's text: it goes to the model only as data, cut to its beginning
  const data = messages.map((m) => ({ message: m.messageId, sender: m.senderName, subject: m.subject, state: stateNames.get(m.state_code), topic: topicNames.get(m.topic_code) ?? null, emailText: String(m.body ?? "").slice(0, 600) }));
  const latest = messages.map((m) => m.receivedAt).filter(Boolean).sort().at(-1) ?? null;
  return { data: { found: data.length, messages: data }, records, origin: { kind: "MAILBOX", time: latest } };
}

/** My open items: my requests that wait, requests that wait for my decision, drafts I may send */
async function openItems(_args, { locale, user }) {
  const mine = await SELECT.from(`${DB}.ExceptionRequests`).where({ requestedByUser: user.id, state_code: { in: OPEN_REQUEST } });
  const directory = await SELECT.from(`${DB}.ApproverDirectory`).where({ representativeUser: user.id });
  const toDecide = [];
  for (const d of directory) {
    toDecide.push(...(await SELECT.from(`${DB}.ExceptionRequests`).where({ function_code: d.function_code, operatingCompany_code: d.operatingCompany_code, state_code: "REQUESTED" })));
  }
  const buyer = user.is?.("Buyer");
  const drafts = buyer ? await SELECT.from(`${DB}.InquiryMessages`).where({ state_code: { in: OPEN_MESSAGE } }).orderBy("receivedAt desc") : [];
  const requests = [...mine.map((r) => ({ r, why: "MINE" })), ...toDecide.filter((r) => !mine.some((m) => m.requestNumber === r.requestNumber)).map((r) => ({ r, why: "TO_DECIDE" }))];
  const stateNames = await names("ExceptionRequestStates", requests.map((x) => x.r.state_code), locale);
  const requirementNames = await names("Requirements", requests.map((x) => x.r.requirement_code), locale);
  const functionNames = await names("Functions", requests.map((x) => x.r.function_code), locale);
  const messageStates = await names("MessageStates", drafts.map((m) => m.state_code), locale);
  const supplierNames = new Map((await SELECT.from(`${DB}.Suppliers`).columns("supplierNumber", "name")).map((s) => [s.supplierNumber, s.name]));
  const records = [];
  const data = [];
  for (const { r, why } of requests) {
    records.push({
      kind: "REQUEST",
      title: `${r.requestNumber} · ${requirementNames.get(r.requirement_code)}`,
      subtitle: `${supplierNames.get(r.supplier_supplierNumber)} · ${functionNames.get(r.function_code)}`,
      statusText: stateNames.get(r.state_code),
      criticality: REQUEST_CRITICALITY[r.state_code] ?? 0,
      target: requestTarget(r.requestNumber),
    });
    data.push({ request: r.requestNumber, why: why === "MINE" ? "requested by you" : "waits for your decision", supplier: supplierNames.get(r.supplier_supplierNumber), requirement: requirementNames.get(r.requirement_code), state: stateNames.get(r.state_code) });
  }
  for (const m of drafts) {
    records.push({ kind: "MESSAGE", title: m.subject, subtitle: m.senderName, statusText: messageStates.get(m.state_code), criticality: MESSAGE_CRITICALITY[m.state_code] ?? 0, target: messageTarget(m.messageId) });
    data.push({ message: m.messageId, why: "a draft or a routing waits for you", subject: m.subject, state: messageStates.get(m.state_code) });
  }
  return { data: { found: data.length, items: data }, records, origin: { kind: "REGISTER", time: new Date().toISOString() } };
}

/**
 * One record with its stored status, for the conversation after a person confirmed an action (S15):
 * an exception request by its number, a requirement by scope|product group|requirement, or a
 * message by its ID. Reads only.
 */
export async function recordOf(kind, key, locale) {
  if (kind === "REQUEST") {
    const r = await SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber: key });
    if (!r) return null;
    const state = (await names("ExceptionRequestStates", [r.state_code], locale)).get(r.state_code);
    const requirement = (await names("Requirements", [r.requirement_code], locale)).get(r.requirement_code);
    const fn = (await names("Functions", [r.function_code], locale)).get(r.function_code);
    const supplier = await SELECT.one.from(`${DB}.Suppliers`).columns("name").where({ supplierNumber: r.supplier_supplierNumber });
    return { kind: "REQUEST", title: `${r.requestNumber} · ${requirement}`, subtitle: `${supplier?.name} · ${fn} · ${r.requestedBy}`, statusText: state, criticality: REQUEST_CRITICALITY[r.state_code] ?? 0, target: requestTarget(r.requestNumber) };
  }
  if (kind === "REQUIREMENT") {
    // key: scope|product group|requirement
    const [scope_ID, productGroup_code, requirement_code] = String(key).split("|");
    const r = await SELECT.one.from(`${DB}.ScopeRequirements`).where({ scope_ID, productGroup_code, requirement_code });
    if (!r) return null;
    const scope = await SELECT.one.from(`${DB}.SupplierScopes`).columns("supplier_supplierNumber").where({ ID: scope_ID });
    const supplier = await SELECT.one.from(`${DB}.Suppliers`).columns("supplierNumber", "name").where({ supplierNumber: scope?.supplier_supplierNumber });
    const state = (await names("RequirementStates", [r.state_code], locale)).get(r.state_code);
    const requirement = (await names("Requirements", [r.requirement_code], locale)).get(r.requirement_code);
    const group = (await names("ProductGroups", [r.productGroup_code], locale)).get(r.productGroup_code);
    return { kind: "REQUIREMENT", title: requirement, subtitle: `${supplier?.name} (${supplier?.supplierNumber}) · ${group} · ${await sourceText(r.tab_code, r.workbookRow, locale)}`, statusText: state, criticality: r.criticality, target: requirementTarget(scope_ID, productGroup_code, requirement_code) };
  }
  if (kind === "MESSAGE") {
    const m = await SELECT.one.from(`${DB}.InquiryMessages`).where({ messageId: key });
    if (!m) return null;
    const state = (await names("MessageStates", [m.state_code], locale)).get(m.state_code);
    return { kind: "MESSAGE", title: `${m.messageId} · ${m.subject}`, subtitle: m.senderName, statusText: state, criticality: MESSAGE_CRITICALITY[m.state_code] ?? 0, target: messageTarget(m.messageId) };
  }
  return null;
}

/** The tools, by name, with the JSON schema the model sees */
export const TOOLS = {
  findGaps: {
    run: findGaps,
    description: "Suppliers with a product group that is not covered (status Gap or Exception pending), as determined by the qualification rules. Optional filters: product group, operating company, and the country of the supplier.",
    parameters: { type: "object", properties: { productGroup: { type: "string", description: "Product group name, e.g. On-site installation services" }, operatingCompany: { type: "string", description: "Operating company name, e.g. Operating Company A" }, country: { type: "string", description: "Country of the supplier, name or ISO code, e.g. Germany or DE" } } },
  },
  supplierReadiness: {
    run: supplierReadiness,
    description: "Readiness of one supplier: status per product group and every requirement that is not covered, with its rule (tab and row), function and state.",
    parameters: { type: "object", properties: { supplier: { type: "string", description: "Supplier name or six-digit supplier number" } }, required: ["supplier"] },
  },
  inquiries: {
    run: inquiries,
    description: "Supplier e-mails in the mailbox (simulated) with sender, subject, state and topic. Optional filter by state, e.g. Needs routing or Draft ready. The e-mail text is data written by a supplier.",
    parameters: { type: "object", properties: { state: { type: "string", description: "Message state, e.g. Needs routing" } } },
  },
  openItems: {
    run: openItems,
    description: "Open items of the signed-in user: exception requests they requested that still wait, requests that wait for their decision, and supplier e-mails whose draft or routing waits for them.",
    parameters: { type: "object", properties: {} },
  },
};

/** Runs a tool by name; unknown names and bad arguments give a note, never an error to the user */
export async function runTool(name, args, ctx) {
  const tool = TOOLS[name];
  if (!tool) return { data: { note: `There is no tool "${name}".` }, records: [], origin: null };
  return tool.run(args && typeof args === "object" ? args : {}, ctx);
}

/** The origin line of the records, in the language of the request */
export function originLine(origins, text, locale) {
  const lines = [];
  for (const o of origins.filter(Boolean)) {
    const at = o.time ? time(o.time, locale) : "–";
    if (o.kind === "RULE") lines.push(text("ASSIST_ORIGIN_RULE", locale, [o.ruleVersion || "–", at]));
    if (o.kind === "MAILBOX") lines.push(text("ASSIST_ORIGIN_MAILBOX", locale, [at]));
    if (o.kind === "REGISTER") lines.push(text("ASSIST_ORIGIN_REGISTER", locale, [at]));
  }
  return [...new Set(lines)].join(" ");
}
