// Supplier mailbox (simulated); journeys F and G, architecture 4.5, slice S11. The rules live in
// srv/inquiry/mailbox.js; this file adds the texts in the language of the user and the content of
// the action confirmation. The supplier's message is returned as stored, as plain text.
import cds from "@sap/cds";
import { personOf } from "./readiness/register.js";
import * as mailbox from "./inquiry/mailbox.js";
import { names, text, time } from "./texts.js";
import * as ai from "./sim/sap-ai.js";
import { draftMessages, sourceLine, summaryMessages } from "./sim/sap-ai-prompts.js";
import { CONTACT_AGAIN } from "../db/seed/inquiries.js";

const DB = "ws.procurement";
const { SELECT, UPDATE } = cds.ql;

const UNIT_KEYS = { PDF: "MAIL_PAGES", WORD: "MAIL_PAGES", EXCEL: "MAIL_SHEETS", POWERPOINT: "MAIL_SLIDES" };

/** "2 pages", "1 sheet", "8 slides" */
function unitsText(attachment, locale) {
  const key = UNIT_KEYS[attachment.type_code];
  if (!key || !attachment.units) return "";
  return text(attachment.units === 1 ? `${key}_ONE` : key, locale, [attachment.units]);
}

const keyOf = (req) => req.params?.at(-1) ?? {};
const messageIdOf = (req) => {
  const key = keyOf(req);
  return typeof key === "object" ? key.messageId : key;
};

const wanted = (req, name) => {
  const columns = req.query?.SELECT?.columns;
  return !columns || columns.some((c) => c === "*" || c.ref?.[0] === name || c.as === name);
};

/** The language of the user for summaries that exist in English and German */
const lang = (locale) => (String(locale).startsWith("de") ? "de" : "en");

async function nameOf(entity, code, locale) {
  return code ? (await names(entity, [code], locale)).get(code) : null;
}

/**
 * A routing recipient as stored ("Sabine Hartmann, Operating Company A") in the language of the
 * request: the name of an operating company is replaced by its text in that language (S12-02).
 */
async function recipientText(recipient, locale) {
  if (!recipient || lang(locale) === "en") return recipient;
  const companies = await SELECT.from(`${DB}.OperatingCompanies`).columns("code", "name");
  const local = await names("OperatingCompanies", companies.map((c) => c.code), locale);
  return companies.reduce((text, c) => text.replaceAll(c.name, local.get(c.code) ?? c.name), recipient);
}

async function describeAttachment(a, locale) {
  if (!a.message_messageId || !a.fileName) return;
  const stored = await SELECT.one.from(`${DB}.Attachments`).where({ message_messageId: a.message_messageId, fileName: a.fileName });
  if (!stored) return;
  a.unitsText = unitsText(stored, locale);
  a.readText = text(stored.read ? "MAIL_READ" : "MAIL_NOT_READ", locale);
}

async function describePhrase(p, locale) {
  if (!p.message_messageId || p.position == null) return;
  const stored = await SELECT.one.from(`${DB}.ClassificationPhrases`).where({ message_messageId: p.message_messageId, position: p.position });
  if (stored) p.leadsToText = text(stored.leadsTo === "Responsibility" ? "MAIL_LEADS_RESPONSIBILITY" : "MAIL_LEADS_TOPIC", locale);
}

const VIRTUAL = ["attachmentText", "attachmentCount", "noAttachmentsText", "noSourcesText", "recognisedAs", "attachmentsRead", "noAnswerText", "summaryText", "summarySourceText", "routingText", "chainText", "routedText", "draftTitle", "draftLanguage", "draftText", "draftSourceText", "draftStateText", "draftCriticality", "hasDraft", "editable", "sendable", "routable"];

/** What the model may read of a message: the e-mail, the passages used, the titles of the sources */
async function material(stored, attachments, locale) {
  const ids = (await SELECT.from(`${DB}.MessageSources`).columns("article_articleId").where({ message_messageId: stored.messageId })).map((r) => r.article_articleId);
  const sources = [];
  for (const id of ids) {
    const article = await SELECT.one.from(`${DB}.KnowledgeArticles`).where({ articleId: id });
    const local = locale ? await SELECT.one.from(`${DB}.KnowledgeArticles.texts`).where({ articleId: id, locale }) : null;
    if (article) sources.push(`${local?.title ?? article.title} (${local?.sourceName ?? article.sourceName})`);
  }
  return { message: stored, sources, passages: attachments.filter((a) => a.read && a.passage).map((a) => a.passage) };
}

/** The summary of a routed message: the model's, once written, else the prepared one (S13, A2) */
async function summaryOf(messageId, routing, locale) {
  const language = lang(locale);
  const prepared = language === "de" ? routing.summaryDe : routing.summaryEn;
  const kept = await ai.stored("SUMMARY", messageId, language);
  return kept ? { text: kept.text, source: "MODEL", model: kept.model } : { text: prepared, source: "PREPARED", reason: "OFF" };
}

/** Where a draft comes from: the model, once it has written the draft in this language (S13, A1) */
async function draftSource(draft) {
  const kept = await ai.stored(draft.kind_code, draft.message_messageId, draft.language_code);
  return kept ? { text: draft.currentText, source: "MODEL", model: kept.model } : { text: draft.currentText, source: "PREPARED", reason: "OFF" };
}

/**
 * The draft of a message page in live mode (S13, A1): the model writes salutation and answer from
 * the e-mail and the approved content; the closing sentence of S11 is added here, so every reply
 * still ends with it. The text replaces the current text only while the buyer has not edited and
 * nothing is sent, so editing, switching the language and sending stay as in S11.
 */
async function liveDraft(stored, draft, attachments, locale) {
  const closing = CONTACT_AGAIN[draft.language_code];
  const approved = draft.preparedText.endsWith(closing) ? draft.preparedText.slice(0, -closing.length).trimEnd() : draft.preparedText;
  const result = await ai.answer({
    kind: draft.kind_code,
    objectKey: stored.messageId,
    language: draft.language_code,
    prepared: draft.currentText,
    messages: async () => draftMessages({ kind: draft.kind_code, language: draft.language_code, approved, ...(await material(stored, attachments, locale)) }),
    shape: (t) => {
      const body = t.trimEnd();
      return body.endsWith(closing) ? body : `${body}\n\n${closing}`;
    },
  });
  if (result.source === "MODEL") {
    const now = await SELECT.one.from(`${DB}.Drafts`).where({ message_messageId: stored.messageId, kind_code: draft.kind_code, language_code: draft.language_code });
    if (now && !now.editedAt && now.state_code !== "SENT" && now.currentText !== result.text) {
      await UPDATE(`${DB}.Drafts`).set({ currentText: result.text }).where({ message_messageId: stored.messageId, kind_code: draft.kind_code, language_code: draft.language_code });
      return { ...result, text: result.text };
    }
    return { ...result, text: now?.editedAt ? now.currentText : result.text };
  }
  return result;
}

/** The texts of the page of a message: the agent's note, the draft and the routing */
async function describe(row, req) {
  const locale = req.locale;
  const id = row.messageId;
  const stored = await mailbox.message(id);
  if (!stored) return;
  const attachments = await SELECT.from(`${DB}.Attachments`).where({ message_messageId: id });
  const drafts = await mailbox.draftsOf(id);
  const routing = await SELECT.one.from(`${DB}.RoutingProposals`).where({ message_messageId: id });
  // The model is asked only for the page of one message, never for the list (S13)
  const onePage = !!req.params?.length;
  // Every text is in the response, empty where it does not apply
  for (const name of VIRTUAL) row[name] = null;

  if (wanted(req, "attachmentText")) {
    const parts = [];
    for (const a of attachments) parts.push(text("MAIL_ATTACHMENT", locale, [await nameOf("AttachmentTypes", a.type_code, locale), unitsText(a, locale)]));
    row.attachmentText = parts.length ? parts.join("; ") : text("MAIL_ATTACHMENTS_NONE", locale);
  }
  row.attachmentCount = attachments.length;
  row.noAttachmentsText = attachments.length ? null : text("MAIL_ATTACHMENTS_NONE", locale);
  row.recognisedAs = text(stored.isInquiry ? "MAIL_RECOGNISED_INQUIRY" : "MAIL_RECOGNISED_NOT", locale);
  // As in the message section: "file · type · size · read or not read"
  const lines = [];
  for (const a of attachments) {
    lines.push([a.fileName, await nameOf("AttachmentTypes", a.type_code, locale), unitsText(a, locale), text(a.read ? "MAIL_READ" : "MAIL_NOT_READ", locale)].join(" · "));
    // The passage that was used, quoted as the supplier wrote it
    if (a.read && a.passage) lines.push(text("MAIL_PASSAGE_USED", locale, [a.passage]));
  }
  row.attachmentsRead = lines.length ? lines.join("\n") : text("MAIL_ATTACHMENTS_NONE", locale);
  const sourceCount = (await SELECT.from(`${DB}.MessageSources`).columns("article_articleId").where({ message_messageId: id })).length;
  row.noSourcesText = sourceCount ? null : text("MAIL_ATTACHMENTS_NONE", locale);
  row.noAnswerText = !stored.isInquiry
    ? text("MAIL_NOTHING_PREPARED", locale)
    : stored.noAnswerReason_code
      ? text(`MAIL_NO_ANSWER_${stored.noAnswerReason_code}`, locale)
      : null;
  if (routing) {
    const prepared = lang(locale) === "de" ? routing.summaryDe : routing.summaryEn;
    const summary =
      onePage && !routing.routedAt && wanted(req, "summaryText")
        ? await ai.answer({ kind: "SUMMARY", objectKey: id, language: lang(locale), prepared, limit: 1000, messages: async () => summaryMessages({ language: lang(locale), ...(await material(stored, attachments, locale)) }) })
        : await summaryOf(id, routing, locale);
    row.summaryText = summary.text;
    row.summarySourceText = sourceLine(summary, locale);
    row.routingText = text("MAIL_ROUTING_PROPOSAL", locale, [await recipientText(routing.recipient, locale), await nameOf("EscalationLevels", routing.level_code, locale)]);
    const levels = await SELECT.from(`${DB}.EscalationLevels`).orderBy("sequence");
    const levelNames = await names("EscalationLevels", levels.map((l) => l.code), locale);
    row.chainText = levels.map((l) => levelNames.get(l.code)).join(" → ");
    row.routedText = routing.routedAt ? text("MAIL_ROUTED", locale, [await recipientText(routing.recipient, locale), routing.routedBy, time(routing.routedAt, locale)]) : null;
  }

  const draft = mailbox.currentDraft(stored, drafts);
  row.hasDraft = !!draft;
  if (draft) {
    row.draftTitle = await nameOf("DraftKinds", draft.kind_code, locale);
    row.draftLanguage = await nameOf("MessageLanguages", draft.language_code, locale);
    const sent = drafts.find((d) => d.kind_code === draft.kind_code && d.state_code === "SENT");
    if (sent) {
      row.draftText = sent.sentText;
      row.draftLanguage = await nameOf("MessageLanguages", sent.language_code, locale);
      row.draftStateText = text("MAIL_DRAFT_SENT", locale, [sent.approvedBy, time(sent.sentAt, locale)]);
      row.draftCriticality = 3;
      row.draftSourceText = sourceLine(await draftSource(sent), locale);
    } else {
      const live = onePage && wanted(req, "draftText") && !draft.editedAt ? await liveDraft(stored, draft, attachments, locale) : await draftSource(draft);
      row.draftText = live.text;
      row.draftSourceText = sourceLine(live, locale);
      row.draftStateText = draft.editedAt ? text("MAIL_DRAFT_EDITED", locale, [draft.editedBy, time(draft.editedAt, locale)]) : text("MAIL_DRAFT_NOT_SENT", locale);
      row.draftCriticality = 5;
    }
  }
  const can = mailbox.permissions(stored, drafts, req.user);
  row.editable = can.editable;
  row.sendable = can.sendable;
  row.routable = mailbox.isBuyer(req.user) && !!routing && !routing.routedAt;
}

/** The detail of a history entry of a message, in words */
async function historyDetail(row, locale) {
  const detail = row.detail;
  switch (row.event_code) {
    case "CLASSIFIED":
      return detail ? text("HISTORY_MAIL_CLASSIFIED", locale, [await nameOf("Topics", detail, locale)]) : text("MAIL_RECOGNISED_NOT", locale);
    case "SOURCES_USED": {
      const ids = String(detail).split(", ");
      const articles = await SELECT.from(`${DB}.KnowledgeArticles`).columns("articleId", "title").where({ articleId: { in: ids } });
      const titles = locale && lang(locale) === "de" ? await SELECT.from(`${DB}.KnowledgeArticles.texts`).columns("articleId", "title").where({ articleId: { in: ids }, locale: "de" }) : articles;
      return ids.map((i) => titles.find((a) => a.articleId === i)?.title ?? i).join("; ");
    }
    case "DRAFT_CREATED":
      return nameOf("DraftKinds", detail, locale);
    case "DRAFT_EDITED": {
      const [kind, language] = String(detail).split(" ");
      return text("HISTORY_MAIL_DRAFT", locale, [await nameOf("DraftKinds", kind, locale), await nameOf("MessageLanguages", language, locale)]);
    }
    case "SENT": {
      const [kind, language, changed] = String(detail).split(" ");
      return text("HISTORY_MAIL_SENT", locale, [await nameOf("DraftKinds", kind, locale), await nameOf("MessageLanguages", language, locale), text(changed === "CHANGED" ? "MAIL_CHANGED" : "MAIL_UNCHANGED", locale)]);
    }
    case "ROUTED":
      return text("HISTORY_MAIL_ROUTED", locale, [await recipientText(detail, locale)]);
    default:
      return detail;
  }
}

/** What the action confirmation shows of a prepared send, in the language of the request */
async function describeSend(id, msg, draft, user, locale) {
  const kind = await nameOf("DraftKinds", draft.kind_code, locale);
  const language = await nameOf("MessageLanguages", draft.language_code, locale);
  return {
    id,
    name: text("MAIL_SEND_NAME", locale, [kind]),
    system: text("MAIL_SEND_SYSTEM", locale, [msg.senderAddress]),
    object: text("MAIL_OBJECT", locale, [msg.messageId, msg.subject]),
    actor: personOf(user),
    content: draft.currentText,
    contentLabel: text("MAIL_CONTENT_TEXT", locale),
    aiGenerated: true,
    sourceText: sourceLine(await draftSource(draft), locale),
    effect: text(draft.kind_code === "REPLY" ? "MAIL_SEND_EFFECT_REPLY" : "MAIL_SEND_EFFECT_HOLDING", locale, [language]),
  };
}

/** What the action confirmation shows of a prepared routing, in the language of the request */
async function describeRoute(id, msg, routing, user, locale) {
  const summary = await summaryOf(msg.messageId, routing, locale);
  return {
    id,
    name: text("MAIL_ROUTE_NAME", locale),
    system: text("MAIL_ROUTE_SYSTEM", locale, [await recipientText(routing.recipient, locale)]),
    object: text("MAIL_OBJECT", locale, [msg.messageId, msg.subject]),
    actor: personOf(user),
    content: summary.text,
    contentLabel: text("MAIL_CONTENT_SUMMARY", locale),
    aiGenerated: true,
    sourceText: sourceLine(summary, locale),
    effect: text("MAIL_ROUTE_EFFECT", locale),
  };
}

/**
 * Slice S16 (D-071): a stored preparation of PreparedMailActions described again for the action
 * confirmation, in the language of the request; null if its message, draft or routing is gone
 */
export async function describeMailPreparation(prep, user, locale) {
  const msg = await SELECT.one.from(`${DB}.InquiryMessages`).where({ messageId: prep.message_messageId });
  if (!msg) return null;
  if (prep.kind === "Route") {
    const routing = await SELECT.one.from(`${DB}.RoutingProposals`).where({ message_messageId: msg.messageId });
    return routing && !routing.routedAt ? describeRoute(prep.ID, msg, routing, user, locale) : null;
  }
  const draft = await SELECT.one.from(`${DB}.Drafts`).where({ message_messageId: msg.messageId, kind_code: prep.draftKind_code, language_code: prep.language_code });
  return draft ? describeSend(prep.ID, msg, draft, user, locale) : null;
}

export default class InquiryService extends cds.ApplicationService {
  init() {
    const { InquiryMessages, Attachments, ClassificationPhrases, HistoryEntries } = this.entities;

    // A refusal of the rules becomes a message in the language of the user
    const guard = (fn) => async (req) => {
      try {
        return await fn(req);
      } catch (e) {
        if (e instanceof mailbox.Refusal) return req.reject(e.status, text(e.key, req.locale, e.args));
        throw e;
      }
    };

    this.after("READ", InquiryMessages, async (rows, req) => {
      const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
      for (const row of list) {
        if (!row?.messageId) continue;
        await describe(row, req);
        for (const a of row.attachments ?? []) await describeAttachment(a, req.locale);
        for (const p of row.phrases ?? []) await describePhrase(p, req.locale);
      }
    });

    // The texts of the rows are computed from the stored row, as a request may select only them
    this.after("READ", Attachments, async (rows, req) => {
      for (const a of Array.isArray(rows) ? rows : [rows]) if (a) await describeAttachment(a, req.locale);
    });

    this.after("READ", ClassificationPhrases, async (rows, req) => {
      for (const p of Array.isArray(rows) ? rows : [rows]) if (p) await describePhrase(p, req.locale);
    });

    this.after("READ", HistoryEntries, async (rows, req) => {
      for (const h of Array.isArray(rows) ? rows : [rows]) {
        if (!h?.ID) continue;
        const stored = await SELECT.one.from(`${DB}.HistoryEntries`).where({ ID: h.ID });
        if (stored?.objectType === "InquiryMessage") h.detailText = await historyDetail(stored, req.locale);
      }
    });

    this.on("switchLanguage", InquiryMessages, guard(async (req) => {
      const id = messageIdOf(req);
      await mailbox.switchLanguage(id, req.user);
      return SELECT.one.from(InquiryMessages).where({ messageId: id });
    }));

    this.on("editDraft", InquiryMessages, guard(async (req) => {
      const id = messageIdOf(req);
      await mailbox.editDraft(id, req.data.text, req.user, personOf(req.user));
      return SELECT.one.from(InquiryMessages).where({ messageId: id });
    }));

    this.on("prepareSend", InquiryMessages, guard(async (req) => {
      const { msg, draft, id } = await mailbox.prepareSend(messageIdOf(req), req.user);
      return describeSend(id, msg, draft, req.user, req.locale);
    }));

    this.on("prepareRoute", InquiryMessages, guard(async (req) => {
      const { msg, routing, id } = await mailbox.prepareRoute(messageIdOf(req), req.user);
      return describeRoute(id, msg, routing, req.user, req.locale);
    }));

    this.on("approveAndSend", guard(async (req) => {
      const { msg } = await mailbox.approveAndSend(req.data.action, req.data.text, req.user, personOf(req.user));
      return text("MAIL_SENT_RESULT", req.locale, [msg.senderAddress]);
    }));

    this.on("route", guard(async (req) => {
      const { routing } = await mailbox.route(req.data.action, req.data.summary, req.user, personOf(req.user));
      return text("MAIL_ROUTED_RESULT", req.locale, [await recipientText(routing.recipient, req.locale)]);
    }));

    this.on("cancelAction", guard(async (req) => {
      await mailbox.cancel(req.data.action, req.user);
    }));

    return super.init();
  }
}
