// Tools that prepare, slice S15 (D-069): the agent of "Ask about Procurement Data (simulated)" may
// prepare an exception request, the sending of a drafted reply and the routing of a supplier's
// e-mail. Each tool calls the existing operation of its service (prepareExceptionRequest,
// prepareSend, prepareRoute) as the signed-in user, so the role checks and refusals of the services
// apply unchanged. A preparation creates, sends and routes nothing; only the person's Confirm in the
// action confirmation does, through the existing operations confirmAction, approveAndSend and route.
//
// Two limits that do not depend on the model: an action is prepared only for a supplier or a message
// that the user's own words name (a supplier's e-mail cannot point the agent at another record,
// S15-05), and at most MAX_ACTIONS actions are prepared for one instruction.
import cds from "@sap/cds";
import { CONTACT_AGAIN } from "../../db/seed/inquiries.js";
import { sourceLine } from "../sim/sap-ai-prompts.js";
import { names, sourceText } from "../texts.js";

const DB = "ws.procurement";
const { SELECT } = cds.ql;
export const MAX_ACTIONS = 5;

const COVERED_STATE = ["COMPLETE", "EXCEPTION_CONFIRMED"];
const norm = (s) => String(s ?? "").toLocaleLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").trim();

/** Whether the user's own words name a supplier: its number or the first word of its name */
function namesSupplier(words, supplier) {
  const w = norm(words);
  const first = norm(supplier.name).split(/\s+/)[0];
  return w.includes(supplier.supplierNumber) || (first.length >= 4 && w.includes(first));
}

/** Whether the user's own words name a message by its ID, such as M5 */
const namesMessage = (words, id) => new RegExp(`(^|[^a-z0-9])${norm(id)}([^a-z0-9]|$)`).test(norm(words));

/**
 * Calls an operation of a service within the request of the instruction: as the signed-in user, in
 * the language of the request and in its transaction (cds.context). A refusal comes back in the
 * service's words.
 */
async function callService(serviceName, ctx, query) {
  const srv = await cds.connect.to(serviceName);
  try {
    return { result: await srv.send(query) };
  } catch (e) {
    if (e.code >= 400 && e.code < 500) return { refused: e.message };
    if (e.status >= 400 && e.status < 500) return { refused: e.message };
    throw e;
  }
}

const refused = (reason) => ({ data: { prepared: false, reason }, records: [], origin: null, action: null });

/** What the conversation shows of a prepared action, and what the action confirmation needs */
function shown(kind, service, prepared, recordKey) {
  return {
    kind,
    service,
    id: prepared.id,
    name: prepared.name,
    system: prepared.system,
    object: prepared.object,
    actor: prepared.actor,
    content: prepared.content ?? "",
    contentLabel: prepared.contentLabel ?? null,
    aiGenerated: !!prepared.aiGenerated,
    sourceText: prepared.sourceText ?? null,
    effect: prepared.effect,
    recordKey,
  };
}

/** What the model learns of a prepared action: that it waits for the user's confirmation */
const forModel = (a) => ({ prepared: true, action: a.name, recipient: a.system, object: a.object, note: "Prepared only. Nothing has been requested, sent or routed. The user checks and confirms it in the action confirmation." });

/** Exception request for a requirement of a supplier that is not covered */
async function requestException({ supplier, requirement, productGroup } = {}, ctx) {
  const all = await SELECT.from(`${DB}.Suppliers`).columns("supplierNumber", "name");
  const t = norm(supplier);
  const matches = t ? all.filter((s) => s.supplierNumber === String(supplier).trim() || norm(s.name).includes(t) || t.includes(norm(s.name))) : [];
  if (matches.length !== 1) return refused(matches.length ? "More than one supplier matches; ask the user which one." : `No supplier matches "${supplier ?? ""}".`);
  const s = matches[0];
  if (!namesSupplier(ctx.words, s)) return refused(`The user did not name ${s.name} in the instruction. Prepare actions only for suppliers the user named.`);
  const scopes = await SELECT.from(`${DB}.SupplierScopes`).where({ isLookup: false, supplier_supplierNumber: s.supplierNumber });
  const ids = scopes.map((x) => x.ID);
  const rows = ids.length ? await SELECT.from(`${DB}.ScopeRequirements`).where({ scope_ID: { in: ids }, conditional: false, state_code: { "not in": COVERED_STATE } }) : [];
  const reqNames = await names("Requirements", rows.map((r) => r.requirement_code), ctx.locale);
  const reqNamesEn = await names("Requirements", rows.map((r) => r.requirement_code), "en");
  const groupNames = await names("ProductGroups", rows.map((r) => r.productGroup_code), ctx.locale);
  const groupNamesEn = await names("ProductGroups", rows.map((r) => r.productGroup_code), "en");
  const fits = (wanted, code, local, en) => !wanted || norm(code) === norm(wanted) || [local.get(code), en.get(code)].some((n) => n && (norm(n).includes(norm(wanted)) || norm(wanted).includes(norm(n))));
  const hits = rows.filter((r) => fits(requirement, r.requirement_code, reqNames, reqNamesEn) && fits(productGroup, r.productGroup_code, groupNames, groupNamesEn));
  if (!hits.length) return refused(`${s.name} has no requirement that is not covered and matches "${requirement ?? ""}".`);
  if (hits.length > 1) {
    return refused(`Several requirements of ${s.name} match; ask the user which one: ${hits.map((r) => `${reqNames.get(r.requirement_code)} (${groupNames.get(r.productGroup_code)})`).join(", ")}.`);
  }
  const row = hits[0];
  const call = await callService("ReadinessService", ctx, {
    event: "prepareExceptionRequest",
    entity: "ReadinessService.ScopeRequirements",
    params: [{ scope_ID: row.scope_ID, productGroup_code: row.productGroup_code, requirement_code: row.requirement_code }],
  });
  if (call.refused) return refused(call.refused);
  const action = shown("EXCEPTION", "readiness", call.result, `${row.scope_ID}|${row.productGroup_code}|${row.requirement_code}`);
  const states = await names("RequirementStates", [row.state_code], ctx.locale);
  const record = {
    kind: "REQUIREMENT",
    title: reqNames.get(row.requirement_code),
    subtitle: `${s.name} (${s.supplierNumber}) · ${groupNames.get(row.productGroup_code)} · ${await sourceText(row.tab_code, row.workbookRow, ctx.locale)}`,
    statusText: states.get(row.state_code),
    criticality: row.criticality,
    target: `SupplierReadiness-display&/SupplierScopes('${row.scope_ID}')/requirements(scope_ID='${row.scope_ID}',productGroup_code='${row.productGroup_code}',requirement_code='${row.requirement_code}')`,
  };
  // Where the state comes from: the readiness check that the preparation ran (PF-12)
  const checked = await SELECT.one.from(`${DB}.SupplierScopes`).columns("checkedAt", "ruleVersion").where({ ID: row.scope_ID });
  // Why the requirement is not covered, in words, for the prepared answer (V13)
  const reason = { requirement: record.title, supplier: s.name, state: record.statusText, rule: await sourceText(row.tab_code, row.workbookRow, ctx.locale) };
  return { data: forModel(action), records: [record], origin: { kind: "RULE", ruleVersion: row.ruleVersion ?? checked?.ruleVersion, time: checked?.checkedAt ?? null }, action, reason };
}

/** The message the user named, by its ID */
async function namedMessage(message, ctx) {
  const id = String(message ?? "").trim().toUpperCase();
  const msg = id ? await SELECT.one.from(`${DB}.InquiryMessages`).where({ messageId: id }) : null;
  if (!msg) return { refusal: `No message has the ID "${message ?? ""}". Messages are named by their ID, such as M5.` };
  if (!namesMessage(ctx.words, msg.messageId)) return { refusal: `The user did not name the message ${msg.messageId}. Prepare actions only for messages the user named by their ID.` };
  return { msg };
}

/** A record of a message, with its stored state */
async function messageRecord(msg, locale) {
  const state = (await names("MessageStates", [msg.state_code], locale)).get(msg.state_code);
  const MESSAGE_CRITICALITY = { DRAFT_READY: 5, NEEDS_ROUTING: 2, ANSWERED: 3, ROUTED: 3 };
  return { kind: "MESSAGE", title: `${msg.messageId} · ${msg.subject}`, subtitle: msg.senderName, statusText: state, criticality: MESSAGE_CRITICALITY[msg.state_code] ?? 0, target: `SupplierInquiry-answer&/InquiryMessages('${msg.messageId}')` };
}

/** Sending the drafted reply or holding reply of a message; a text of the agent replaces the draft in the confirmation */
async function sendReply({ message, text } = {}, ctx) {
  const { msg, refusal } = await namedMessage(message, ctx);
  if (refusal) return refused(refusal);
  const call = await callService("InquiryService", ctx, { event: "prepareSend", entity: "InquiryService.InquiryMessages", params: [{ messageId: msg.messageId }] });
  if (call.refused) return refused(call.refused);
  const prepared = { ...call.result };
  const own = String(text ?? "").trim();
  if (own && ctx.model) {
    // The draft's language decides the closing sentence; the mailbox sends only a text that ends with it
    const draftLanguage = (await SELECT.one.from(`${DB}.PreparedMailActions`).where({ ID: prepared.id }))?.language_code ?? "en";
    const closing = CONTACT_AGAIN[draftLanguage];
    prepared.content = own.trimEnd().endsWith(closing) ? own : `${own.trimEnd()}\n\n${closing}`;
    prepared.aiGenerated = true;
    prepared.sourceText = sourceLine({ text: "x", source: "MODEL", model: ctx.model }, ctx.locale);
  }
  const action = shown("SEND", "inquiry", prepared, msg.messageId);
  return { data: forModel(action), records: [await messageRecord(msg, ctx.locale)], origin: { kind: "MAILBOX", time: msg.receivedAt }, action };
}

/** Routing of a message along its proposed routing */
async function routeMessage({ message } = {}, ctx) {
  const { msg, refusal } = await namedMessage(message, ctx);
  if (refusal) return refused(refusal);
  const call = await callService("InquiryService", ctx, { event: "prepareRoute", entity: "InquiryService.InquiryMessages", params: [{ messageId: msg.messageId }] });
  if (call.refused) return refused(call.refused);
  const action = shown("ROUTE", "inquiry", call.result, msg.messageId);
  return { data: forModel(action), records: [await messageRecord(msg, ctx.locale)], origin: { kind: "MAILBOX", time: msg.receivedAt }, action };
}

/** The tools that prepare, by name, with the JSON schema the model sees */
export const PREPARE_TOOLS = {
  requestException: {
    run: requestException,
    description: "Prepares an exception request for one requirement of a supplier that is not covered. It requests nothing: the user checks the request and confirms it. Only for a supplier the user named.",
    parameters: { type: "object", properties: { supplier: { type: "string", description: "Supplier name or six-digit supplier number, as the user named it" }, requirement: { type: "string", description: "The requirement, e.g. HSE questionnaire for work on site" }, productGroup: { type: "string", description: "Product group, if the requirement occurs in several" } }, required: ["supplier", "requirement"] },
  },
  sendReply: {
    run: sendReply,
    description: "Prepares sending the drafted reply (or holding reply) of a supplier e-mail. It sends nothing: the user checks the text and confirms it. Only for a message the user named by its ID, such as M5. Optionally a reply text of your own, in the language of the draft.",
    parameters: { type: "object", properties: { message: { type: "string", description: "Message ID, e.g. M5" }, text: { type: "string", description: "Optional reply text to propose instead of the draft" } }, required: ["message"] },
  },
  routeMessage: {
    run: routeMessage,
    description: "Prepares routing a supplier e-mail to the recipient of its routing proposal. It routes nothing: the user checks recipient and summary and confirms it. Only for a message the user named by its ID, such as M7.",
    parameters: { type: "object", properties: { message: { type: "string", description: "Message ID, e.g. M7" } }, required: ["message"] },
  },
};
