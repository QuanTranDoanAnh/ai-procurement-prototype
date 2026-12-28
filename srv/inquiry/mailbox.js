// Rules of the supplier mailbox (architecture 4.5; slice S11). A reply is sent only by approveAndSend
// of a buyer, with the text as confirmed; a message without an approved answer has no reply; each
// language of a draft keeps its own text; a sent draft is final; routing needs the confirmation;
// a message that is not an inquiry has no action. The supplier's text never selects an action, a
// recipient or a text: every decision here reads only the stored classification and the drafts.
import cds from "@sap/cds";
import { CONTACT_AGAIN } from "../../db/seed/inquiries.js";

const DB = "ws.procurement";
const { SELECT, UPDATE, INSERT, DELETE } = cds.ql;

/** A refusal with its HTTP status and message key */
export class Refusal extends Error {
  constructor(status, key, args = []) {
    super(key);
    this.status = status;
    this.key = key;
    this.args = args;
  }
}

const refuse = (status, key, args) => {
  throw new Refusal(status, key, args);
};

export async function message(messageId) {
  return SELECT.one.from(`${DB}.InquiryMessages`).where({ messageId });
}

/** The drafts of a message, by kind and language */
export async function draftsOf(messageId) {
  return SELECT.from(`${DB}.Drafts`).where({ message_messageId: messageId });
}

/**
 * The draft the buyer works on: the reply if the message has one, else the holding reply, in the
 * reply language of the message. Null for a message without drafts.
 */
export function currentDraft(msg, drafts) {
  const kind = drafts.some((d) => d.kind_code === "REPLY") ? "REPLY" : drafts.some((d) => d.kind_code === "HOLDING") ? "HOLDING" : null;
  if (!kind) return null;
  return drafts.find((d) => d.kind_code === kind && d.language_code === msg.replyLanguage_code) ?? drafts.find((d) => d.kind_code === kind);
}

/** A draft of this kind was sent, in any language: the kind is final (sent is final) */
export const kindSent = (drafts, kind) => drafts.some((d) => d.kind_code === kind && d.state_code === "SENT");

export const isBuyer = (user) => user.is("Buyer");

/** What the signed-in user may do with the message */
export function permissions(msg, drafts, user) {
  const draft = currentDraft(msg, drafts);
  const buyer = isBuyer(user);
  const open = !!draft && !kindSent(drafts, draft.kind_code);
  return {
    editable: buyer && msg.isInquiry && open,
    sendable: buyer && msg.isInquiry && open,
  };
}

function checkBuyer(user) {
  if (!isBuyer(user)) refuse(403, "MAIL_BUYER_ONLY");
}

async function workable(messageId, user) {
  checkBuyer(user);
  const msg = await message(messageId);
  if (!msg) refuse(404, "MAIL_NOT_FOUND");
  if (!msg.isInquiry) refuse(409, "MAIL_NOT_INQUIRY_ACTION");
  return msg;
}

async function openDraft(msg) {
  const drafts = await draftsOf(msg.messageId);
  const draft = currentDraft(msg, drafts);
  if (!draft) refuse(409, "MAIL_NO_DRAFT");
  if (kindSent(drafts, draft.kind_code)) refuse(409, "MAIL_ALREADY_SENT");
  if (draft.kind_code === "REPLY" && !msg.approvedAnswerFound) refuse(409, "MAIL_NO_REPLY");
  return draft;
}

const draftKey = (d) => ({ message_messageId: d.message_messageId, kind_code: d.kind_code, language_code: d.language_code });

function history(messageId, person, event, detail, time = new Date().toISOString()) {
  return INSERT.into(`${DB}.HistoryEntries`).entries({ ID: cds.utils.uuid(), objectType: "InquiryMessage", objectKey: messageId, time, person, event_code: event, detail });
}

/** Shows the draft in the other language. Nothing is discarded: each language keeps its own text */
export async function switchLanguage(messageId, user) {
  const msg = await workable(messageId, user);
  const drafts = await draftsOf(messageId);
  if (!drafts.length) refuse(409, "MAIL_NO_DRAFT");
  const next = msg.replyLanguage_code === "de" ? "en" : "de";
  await UPDATE(`${DB}.InquiryMessages`).set({ replyLanguage_code: next }).where({ messageId });
}

/** Stores the buyer's text of the current draft in its language */
export async function editDraft(messageId, text, user, person) {
  const msg = await workable(messageId, user);
  const draft = await openDraft(msg);
  if (!text || !text.trim()) refuse(400, "MAIL_TEXT_EMPTY");
  if (text === draft.currentText) return;
  const now = new Date().toISOString();
  await UPDATE(`${DB}.Drafts`).set({ currentText: text, editedBy: person, editedAt: now }).where(draftKey(draft));
  await history(messageId, person, "DRAFT_EDITED", `${draft.kind_code} ${draft.language_code}`, now);
}

/** Removes a preparation after Confirm or Cancel, with its row of the MCP adapter if it has one (S16, D-071) */
async function dropPreparation(actionId) {
  await DELETE.from(`${DB}.PreparedMailActions`).where({ ID: actionId });
  await DELETE.from(`${DB}.AgentChannelActions`).where({ ID: actionId });
}

/** Records a prepared send or routing (D-058); it sends or routes nothing */
async function prepare(msg, kind, user, draft = null) {
  const ID = cds.utils.uuid();
  // A new preparation replaces the user's earlier one of the same kind, also one made through MCP (S16)
  const earlier = await SELECT.from(`${DB}.PreparedMailActions`).columns("ID").where({ message_messageId: msg.messageId, preparedBy: user.id, kind });
  if (earlier.length) await DELETE.from(`${DB}.AgentChannelActions`).where({ ID: { in: earlier.map((e) => e.ID) } });
  await DELETE.from(`${DB}.PreparedMailActions`).where({ message_messageId: msg.messageId, preparedBy: user.id, kind });
  await INSERT.into(`${DB}.PreparedMailActions`).entries({
    ID,
    preparedBy: user.id,
    preparedAt: new Date().toISOString(),
    message_messageId: msg.messageId,
    kind,
    draftKind_code: draft?.kind_code ?? null,
    language_code: draft?.language_code ?? null,
  });
  return ID;
}

export async function prepareSend(messageId, user) {
  const msg = await workable(messageId, user);
  const draft = await openDraft(msg);
  return { msg, draft, id: await prepare(msg, "Send", user, draft) };
}

export async function prepareRoute(messageId, user) {
  const msg = await workable(messageId, user);
  const routing = await SELECT.one.from(`${DB}.RoutingProposals`).where({ message_messageId: messageId });
  if (!routing) refuse(409, "MAIL_NOT_ROUTABLE");
  if (routing.routedAt) refuse(409, "MAIL_ALREADY_ROUTED");
  return { msg, routing, id: await prepare(msg, "Route", user) };
}

async function prepared(actionId, kind, user) {
  checkBuyer(user);
  const action = actionId && (await SELECT.one.from(`${DB}.PreparedMailActions`).where({ ID: actionId, kind }));
  if (!action) refuse(404, "MAIL_NOT_PREPARED");
  if (action.preparedBy !== user.id) refuse(403, "MAIL_OTHER_USER");
  return action;
}

/**
 * Sends the prepared draft with the text as it is at Confirm. The text sent is stored as it is;
 * it must end with the sentence that the supplier can contact the buyer again.
 */
export async function approveAndSend(actionId, text, user, person) {
  const action = await prepared(actionId, "Send", user);
  const msg = await workable(action.message_messageId, user);
  const drafts = await draftsOf(msg.messageId);
  const draft = drafts.find((d) => d.kind_code === action.draftKind_code && d.language_code === action.language_code);
  if (!draft) refuse(409, "MAIL_NO_DRAFT");
  if (kindSent(drafts, draft.kind_code)) refuse(409, "MAIL_ALREADY_SENT");
  if (draft.kind_code === "REPLY" && !msg.approvedAnswerFound) refuse(409, "MAIL_NO_REPLY");
  if (!text || !text.trim()) refuse(400, "MAIL_TEXT_EMPTY");
  if (!text.trimEnd().endsWith(CONTACT_AGAIN[draft.language_code])) refuse(400, "MAIL_CONTACT_MISSING");

  const now = new Date().toISOString();
  const changed = text !== draft.preparedText;
  if (text !== draft.currentText) {
    await UPDATE(`${DB}.Drafts`).set({ currentText: text, editedBy: person, editedAt: now }).where(draftKey(draft));
    await history(msg.messageId, person, "DRAFT_EDITED", `${draft.kind_code} ${draft.language_code}`, now);
  }
  await UPDATE(`${DB}.Drafts`).set({ state_code: "SENT", sentText: text, approvedBy: person, sentAt: now }).where(draftKey(draft));
  if (draft.kind_code === "REPLY") await UPDATE(`${DB}.InquiryMessages`).set({ state_code: "ANSWERED" }).where({ messageId: msg.messageId });
  // The send follows the edit it confirms; one millisecond later keeps the order of the history
  const sentTime = new Date(new Date(now).getTime() + 1).toISOString();
  await history(msg.messageId, person, "SENT", `${draft.kind_code} ${draft.language_code} ${changed ? "CHANGED" : "UNCHANGED"}`, sentTime);
  await dropPreparation(actionId);
  return { msg, draft };
}

/** Routes the prepared message with the summary as it is at Confirm; records "routed (simulated)" */
export async function route(actionId, summary, user, person) {
  const action = await prepared(actionId, "Route", user);
  const msg = await workable(action.message_messageId, user);
  const routing = await SELECT.one.from(`${DB}.RoutingProposals`).where({ message_messageId: msg.messageId });
  if (!routing) refuse(409, "MAIL_NOT_ROUTABLE");
  if (routing.routedAt) refuse(409, "MAIL_ALREADY_ROUTED");
  if (!summary || !summary.trim()) refuse(400, "MAIL_SUMMARY_EMPTY");
  const now = new Date().toISOString();
  await UPDATE(`${DB}.RoutingProposals`).set({ routedBy: person, routedAt: now, routedSummary: summary }).where({ message_messageId: msg.messageId });
  await UPDATE(`${DB}.InquiryMessages`).set({ state_code: "ROUTED" }).where({ messageId: msg.messageId });
  await history(msg.messageId, person, "ROUTED", routing.recipient, now);
  await dropPreparation(actionId);
  return { msg, routing };
}

/** Discards a prepared send or routing of the signed-in user */
export async function cancel(actionId, user) {
  const action = actionId && (await SELECT.one.from(`${DB}.PreparedMailActions`).where({ ID: actionId }));
  if (!action) return;
  if (action.preparedBy !== user.id) refuse(403, "MAIL_OTHER_USER");
  await dropPreparation(actionId);
}
