// The scripted assistant of the purchase order (architecture section 5). Answers come from the
// stored result of the readiness check, the prepared texts (stand-ins for model output) and
// fixed texts in _i18n/messages*. An exception request is created only by confirm().
import cds from "@sap/cds";
import { matchIntent, signature } from "./intents.js";
import { determine } from "../readiness/store.js";
import { sendToFunction } from "../sim/exception-channel.js";

const DB = "ws.procurement";
const { SELECT, INSERT, UPDATE } = cds.ql;
const text = (key, locale, args) => cds.i18n.messages.at(key, locale ?? "", args);
const lang = (locale) => (String(locale ?? "").startsWith("de") ? "de" : "en");
const fullName = (user) => [user.attr?.firstName, user.attr?.lastName].filter(Boolean).join(" ") || user.id;

/** Waits 0.6 to 1.5 seconds, so that the working state of the pane is visible (PF-17, S2-09). */
export const think = () => new Promise((resolve) => setTimeout(resolve, 600 + Math.floor(Math.random() * 800)));

async function names(entity, codes, locale) {
  if (!codes.length) return new Map();
  const base = await SELECT.from(`${DB}.${entity}`).where({ code: { in: codes } });
  const local = await SELECT.from(`${DB}.${entity}.texts`).where({ code: { in: codes }, locale: lang(locale) });
  return new Map(codes.map((c) => [c, local.find((t) => t.code === c)?.name ?? base.find((b) => b.code === c)?.name ?? c]));
}

/** Everything the assistant knows about an order: header, supplier, readiness rows with names. */
async function context(orderNumber, locale) {
  const order = await SELECT.one.from(`${DB}.PurchaseOrders`).where({ orderNumber });
  if (!order) return null;
  const supplier = await SELECT.one.from(`${DB}.Suppliers`).where({ supplierNumber: order.supplier_supplierNumber });
  const rows = await SELECT.from(`${DB}.ReadinessResults`).where({ order_orderNumber: orderNumber }).orderBy("workbookRow");
  const codes = rows.map((r) => r.requirement_code);
  const reqNames = await names("Requirements", codes, locale);
  const allNames = new Map();
  for (const c of codes) {
    const texts = await SELECT.from(`${DB}.Requirements.texts`).where({ code: c });
    const base = await SELECT.one.from(`${DB}.Requirements`).where({ code: c });
    allNames.set(c, [base?.name, ...texts.map((t) => t.name)]);
  }
  const resultNames = await names("ReadinessResultTypes", [...new Set(rows.map((r) => r.result_code))], locale);
  const items = await SELECT.from(`${DB}.PurchaseOrderItems`).where({ order_orderNumber: orderNumber });
  const groupNames = await names("ProductGroups", [...new Set(items.map((i) => i.productGroup_code))], locale);
  return { order, supplier, rows, reqNames, allNames, resultNames, groups: [...groupNames.values()].join(", ") };
}

async function store(orderNumber, user, role, message) {
  const entry = {
    ID: cds.utils.uuid(),
    order_orderNumber: orderNumber,
    user: user.id,
    role,
    text: message.text,
    cardType: message.cardType ?? "none",
    source: message.source ?? null,
    time: new Date().toISOString(),
    preparedAction_ID: message.preparedAction ?? null,
  };
  await INSERT.into(`${DB}.AssistantMessages`).entries(entry);
  return entry;
}

async function history(orderNumber, person, event, detail = null) {
  await INSERT.into(`${DB}.HistoryEntries`).entries({
    ID: cds.utils.uuid(), objectType: "PurchaseOrder", objectKey: orderNumber, time: new Date().toISOString(), person, event_code: event, detail,
  });
}

async function explain(ctx, user, locale) {
  const ruleSource = text("ASSISTANT_SOURCE_RULE", locale, [ctx.order.readinessRuleVersion]);
  const prepared = await SELECT.one.from(`${DB}.PreparedTexts`).where({ kind: "explanation", order_orderNumber: ctx.order.orderNumber, language: lang(locale) });
  if (prepared && prepared.writtenFor === signature(ctx.rows)) {
    await history(ctx.order.orderNumber, fullName(user), "EXPLANATION_GIVEN");
    return { text: prepared.text, cardType: "insight", source: text("ASSISTANT_SOURCE_EXPLANATION", locale, [ctx.order.readinessRuleVersion, ctx.groups]) };
  }
  // No prepared text for the current result: the plain result of the check, without AI notice
  const gaps = ctx.rows.filter((r) => r.isGap);
  if (!gaps.length) return { text: text("ASSISTANT_SUMMARY_COMPLETE", locale, [ctx.groups, ctx.rows.length]), source: ruleSource };
  const list = gaps.map((r) => text("ASSISTANT_GAP_ITEM", locale, [ctx.reqNames.get(r.requirement_code), ctx.resultNames.get(r.result_code)])).join("; ");
  return { text: text("ASSISTANT_SUMMARY", locale, [ctx.groups, ctx.rows.length, gaps.length, list]), source: ruleSource };
}

async function prepareRequest(ctx, requirement, user, locale) {
  const ruleSource = text("ASSISTANT_SOURCE_RULE", locale, [ctx.order.readinessRuleVersion]);
  // Requesting an exception needs the role Purchaser (architecture section 7)
  if (!user.is("Purchaser")) return { text: text("ASSISTANT_ONLY_PURCHASER", locale), cardType: "alert" };
  const gaps = ctx.rows.filter((r) => r.isGap);
  if (!gaps.length) return { text: text("ASSISTANT_NO_GAPS", locale), cardType: "alert", source: ruleSource };
  if (!requirement) {
    const list = gaps.map((r) => ctx.reqNames.get(r.requirement_code)).join(", ");
    return { text: text("ASSISTANT_WHICH_REQUIREMENT", locale, [list]), source: ruleSource };
  }
  const row = ctx.rows.find((r) => r.requirement_code === requirement);
  const name = ctx.reqNames.get(requirement) ?? requirement;
  const refusal = refusalFor(row, name, locale);
  if (refusal) return { text: refusal, cardType: "alert", source: ruleSource };

  const req = await SELECT.one.from(`${DB}.Requirements`).where({ code: requirement });
  const prepared = await SELECT.one.from(`${DB}.PreparedTexts`).where({ kind: "justification", order_orderNumber: ctx.order.orderNumber, requirement_code: requirement, language: lang(locale) });
  const functionName = (await names("Functions", [req.owningFunction_code], locale)).get(req.owningFunction_code);
  const action = {
    ID: cds.utils.uuid(),
    actionType: "RequestException",
    order_orderNumber: ctx.order.orderNumber,
    requirement_code: requirement,
    recipientFunction_code: req.owningFunction_code,
    actingPerson: fullName(user),
    askedBy: user.id,
    justification: prepared?.text ?? text("ASSISTANT_JUSTIFICATION_GENERIC", locale, [name, ctx.supplier?.name]),
    effect: text("ASSISTANT_EFFECT", locale, [functionName]),
    state: "prepared",
  };
  await INSERT.into(`${DB}.PreparedActions`).entries(action);
  // The card carries a drafted justification (AI); its source names the gap it was drafted from
  const source = text("ASSISTANT_SOURCE_JUSTIFICATION", locale, [name, ctx.resultNames.get(row.result_code), ctx.order.readinessRuleVersion]);
  return { text: text("ASSISTANT_ACTION_INTRO", locale, [name]), cardType: "action", source, preparedAction: action.ID };
}

/** "Request only for a gap": refused for a met requirement or one with a pending or confirmed request. */
function refusalFor(row, name, locale) {
  if (!row || !row.isGap) return text("ASSISTANT_REFUSE_MET", locale, [name]);
  if (row.exceptionState_code === "REQUESTED") return text("ASSISTANT_REFUSE_PENDING", locale, [name, row.exceptionRequest_requestNumber]);
  if (row.exceptionState_code === "CONFIRMED") return text("ASSISTANT_REFUSE_CONFIRMED", locale, [name, row.exceptionRequest_requestNumber]);
  return null;
}

async function status(ctx, locale) {
  const requests = await SELECT.from(`${DB}.ExceptionRequests`).where({ order_orderNumber: ctx.order.orderNumber }).orderBy("requestedAt");
  const source = text("ASSISTANT_SOURCE_RULE", locale, [ctx.order.readinessRuleVersion]);
  if (!requests.length) return { text: text("ASSISTANT_STATUS_NONE", locale), source };
  const statusNames = await names("ExceptionStatuses", [...new Set(requests.map((r) => r.status_code))], locale);
  const reqNames = await names("Requirements", [...new Set(requests.map((r) => r.requirement_code))], locale);
  const list = requests.map((r) => text("ASSISTANT_STATUS_ITEM", locale, [r.requestNumber, reqNames.get(r.requirement_code), statusNames.get(r.status_code)])).join("; ");
  return { text: text("ASSISTANT_STATUS", locale, [list]), source };
}

/** ask(order, text): stores the user's message and the assistant's answer, returns both. */
export async function ask(orderNumber, input, user, locale) {
  const ctx = await context(orderNumber, locale);
  if (!ctx) return null;
  const mine = await store(orderNumber, user, "user", { text: input });
  const candidates = ctx.rows.map((r) => ({ code: r.requirement_code, names: ctx.allNames.get(r.requirement_code) ?? [] }));
  const { intent, requirement } = matchIntent(input, candidates);
  await think();
  const answer =
    intent === "explain" ? await explain(ctx, user, locale)
    : intent === "request" ? await prepareRequest(ctx, requirement, user, locale)
    : intent === "status" ? await status(ctx, locale)
    : { text: text("ASSISTANT_UNKNOWN", locale) };
  const reply = await store(orderNumber, user, "assistant", answer);
  return [mine, reply];
}

async function nextRequestNumber() {
  const all = await SELECT.from(`${DB}.ExceptionRequests`).columns("requestNumber");
  const max = Math.max(1000, ...all.map((r) => Number(String(r.requestNumber).replace(/\D/g, "")) || 0));
  return `EXC-${max + 1}`;
}

/**
 * confirmAction: creates the exception request from the prepared action with the justification
 * the user confirmed. Only the user who asked may confirm (rule "Confirmed actions only").
 */
export async function confirm(actionId, justification, user, locale, reject) {
  const action = await SELECT.one.from(`${DB}.PreparedActions`).where({ ID: actionId });
  if (!action || action.state !== "prepared") return reject(409, text("CONFIRM_NOT_PREPARED", locale));
  if (action.askedBy !== user.id) return reject(403, text("CONFIRM_OTHER_USER", locale));
  if (!user.is("Purchaser")) return reject(403, text("ASSISTANT_ONLY_PURCHASER", locale));
  const confirmed = String(justification ?? "").trim();
  if (!confirmed) return reject(400, text("CONFIRM_NO_JUSTIFICATION", locale));

  const ctx = await context(action.order_orderNumber, locale);
  const row = ctx.rows.find((r) => r.requirement_code === action.requirement_code);
  const name = ctx.reqNames.get(action.requirement_code);
  const refusal = refusalFor(row, name, locale);
  if (refusal) return reject(409, refusal);

  await think();
  // "Addressed by rule": the function that owns the requirement; "Validity": this order only
  const request = {
    requestNumber: await nextRequestNumber(),
    order_orderNumber: action.order_orderNumber,
    requirement_code: action.requirement_code,
    supplier_supplierNumber: ctx.order.supplier_supplierNumber,
    productGroup_code: row.productGroup_code,
    function_code: action.recipientFunction_code,
    requestedBy: action.actingPerson,
    requestedAt: new Date().toISOString(),
    justification: confirmed,
    validity_code: "THIS_ORDER",
    status_code: "REQUESTED",
  };
  await INSERT.into(`${DB}.ExceptionRequests`).entries(request);
  sendToFunction(request);
  await UPDATE(`${DB}.PreparedActions`).set({ state: "confirmed", justification: confirmed }).where({ ID: actionId });
  await history(action.order_orderNumber, action.actingPerson, "EXCEPTION_REQUESTED", request.requestNumber);
  await determine(action.order_orderNumber);
  const S = cds.entities("ReadinessService");
  if (await SELECT.one.from(S.PurchaseOrders.drafts).where({ orderNumber: action.order_orderNumber })) {
    await determine(action.order_orderNumber, { draft: true });
  }
  const functionName = (await names("Functions", [action.recipientFunction_code], locale)).get(action.recipientFunction_code);
  const reply = await store(action.order_orderNumber, user, "assistant", {
    text: text("ASSISTANT_RESULT", locale, [request.requestNumber, name, functionName]),
    cardType: "result",
    source: text("ASSISTANT_SOURCE_RULE", locale, [ctx.order.readinessRuleVersion]),
    preparedAction: actionId,
  });
  return [reply];
}

/** cancelAction: discards the prepared action; nothing is sent. */
export async function cancel(actionId, user, locale, reject) {
  const action = await SELECT.one.from(`${DB}.PreparedActions`).where({ ID: actionId });
  if (!action || action.state !== "prepared") return reject(409, text("CONFIRM_NOT_PREPARED", locale));
  if (action.askedBy !== user.id) return reject(403, text("CONFIRM_OTHER_USER", locale));
  await UPDATE(`${DB}.PreparedActions`).set({ state: "cancelled" }).where({ ID: actionId });
  const name = (await names("Requirements", [action.requirement_code], locale)).get(action.requirement_code);
  const reply = await store(action.order_orderNumber, user, "assistant", { text: text("ASSISTANT_CANCELLED", locale, [name]) });
  return [reply];
}
