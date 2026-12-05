// Loads the dated seed data of db/seed/data.js into the database, with every date computed from
// the moment the service starts (decision D-013). Called once after the in-memory database has
// been deployed (srv/server.js). The undated seed data comes from db/data/*.csv.
//
// The history entries "check run" carry the result of the readiness check; they are written by
// `loadCheckHistory` after the check has run (srv/server.js), never from seeded values.
import cds from "@sap/cds";
import {
  ANNA,
  BEN,
  MIRIAM,
  directory,
  exceptionRequests,
  explanations,
  preparedJustifications,
  justifications,
  purchasingGroups,
  questionnaires,
  requisitionItems,
  ruleProposals,
  ruleVersions,
  scopes,
  tabReviews,
  undeliveredCards,
} from "./data.js";
import { articleChanges, messages } from "./inquiries.js";

const NS = "ws.procurement";
/** User IDs of the mock users among the requesters (D-049); invented persons have none */
const MOCK_USERS = { [ANNA]: "anna", [BEN]: "ben" };
const DAY = 24 * 60 * 60 * 1000;

/** Hour and minute of a request, varied by its number so that requests do not share one time of day */
function requestTime(requestNumber) {
  const n = Number(requestNumber.slice(4));
  return [8 + (n % 8), (n * 17) % 60];
}

/** Time `days` days before `start`, at the given hour and minute (local time of the service). */
export function at(start, days, hour = 9, minute = 0) {
  const d = new Date(start.getTime() - days * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Calendar date `days` days before `start`, as YYYY-MM-DD (local time of the service). */
export function date(start, days) {
  const d = new Date(start.getTime() - days * DAY);
  d.setHours(12, 0, 0, 0);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

/** Deterministic small number from a text, for composed offsets. */
function spread(text, range) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return h % range;
}

function entry(objectType, objectKey, time, person, event, detail = null) {
  return { ID: cds.utils.uuid(), objectType, objectKey, time, person, event_code: event, detail };
}

/** Requirements that a rule of one of `groups` can demand (flag Yes or No*, any version). */
async function demandable(groups) {
  const { SELECT } = cds.ql;
  const workbook = (await SELECT.from(`${NS}.ProductGroups`).where({ inWorkbook: true })).map((g) => g.code);
  const rules = await SELECT.from(`${NS}.QualificationRules`).where({ flag_code: { in: ["YES", "NO_STAR"] } });
  return new Set(
    rules
      .filter((r) => (r.productGroup_code ? groups.includes(r.productGroup_code) : groups.some((g) => workbook.includes(g))))
      .map((r) => r.requirement_code),
  );
}

export async function loadSeed(start = new Date()) {
  const { INSERT } = cds.ql;
  const history = [];

  // Rule base (DATA-SPEC 2.2 to 2.4)
  await INSERT.into(`${NS}.RuleVersions`).entries(
    ruleVersions.map((v) => ({
      version: v.version,
      importedAt: at(start, v.importedDaysAgo, 10, 15),
      state_code: v.state,
      activatedBy: v.activatedBy ?? null,
      activatedAt: v.activatedDaysAgo === undefined ? null : at(start, v.activatedDaysAgo, 16, 0),
    })),
  );
  for (const v of ruleVersions) {
    history.push(entry("RuleVersion", v.version, at(start, v.importedDaysAgo, 10, 15), MIRIAM, "IMPORTED"));
    if (v.activatedDaysAgo !== undefined) history.push(entry("RuleVersion", v.version, at(start, v.activatedDaysAgo, 16, 0), v.activatedBy, "ACTIVATED"));
  }
  await INSERT.into(`${NS}.TabReviews`).entries(
    tabReviews.map(([version, tab, state, by, daysAgo]) => ({
      ruleVersion_version: version,
      tab_code: tab,
      state_code: state,
      signedOffBy: by ?? null,
      signedOffAt: daysAgo === undefined ? null : at(start, daysAgo, 11, 30),
    })),
  );
  for (const [version, tab, state, by, daysAgo] of tabReviews) {
    if (state === "SIGNED_OFF") history.push(entry("RuleVersion", version, at(start, daysAgo, 11, 30), by, "TAB_SIGNED_OFF", tab));
  }
  const proposals = ruleProposals.map((p) => ({
    ruleVersion_version: "2027-01",
    tab_code: "HSE",
    workbookRow: p.row,
    comment: p.comment,
    proposedConditionType_code: p.proposed[0],
    proposedConditionValue: p.proposed[1],
    proposedText: p.text[0],
    state_code: p.state,
    decidedBy: p.decidedBy ?? null,
    decidedAt: p.decidedDaysAgo === undefined ? null : at(start, p.decidedDaysAgo, 14, 10 + (p.row % 40)),
    finalConditionType_code: p.final?.[0] ?? null,
    finalConditionValue: p.final?.[1] ?? null,
  }));
  await INSERT.into(`${NS}.RuleProposals`).entries(proposals);
  await INSERT.into(`${NS}.RuleProposals.texts`).entries(
    ruleProposals.map((p) => ({ locale: "de", ruleVersion_version: "2027-01", tab_code: "HSE", workbookRow: p.row, proposedText: p.text[1] })),
  );
  for (const p of proposals.filter((x) => x.decidedAt)) {
    history.push(entry("RuleVersion", "2027-01", p.decidedAt, p.decidedBy, "PROPOSAL_DECIDED", `HSE ${p.workbookRow} ${p.state_code}`));
  }

  // Scopes and questionnaires (DATA-SPEC 3.1)
  await INSERT.into(`${NS}.SupplierScopes`).entries(
    scopes.map(([ID, supplier, opco, daysAgo]) => ({
      ID,
      supplier_supplierNumber: supplier,
      operatingCompany_code: opco,
      createdAt: at(start, daysAgo, 9, 5 + spread(ID, 50)),
    })),
  );
  await INSERT.into(`${NS}.ScopeProductGroups`).entries(
    scopes.flatMap(([ID, , , , groups]) => groups.map((g) => ({ scope_ID: ID, productGroup_code: g }))),
  );

  const explicit = new Map(questionnaires.map((q) => [`${q[0]}/${q[1]}`, q]));
  const bySupplier = new Map();
  for (const [, supplier, , , groups] of scopes.filter((s) => s[1])) {
    bySupplier.set(supplier, [...(bySupplier.get(supplier) ?? []), ...groups]);
  }
  const rows = [];
  for (const [supplier, groups] of bySupplier) {
    const wanted = await demandable(groups);
    for (const q of questionnaires.filter((x) => x[0] === supplier)) wanted.add(q[1]);
    for (const requirement of wanted) {
      const key = `${supplier}/${requirement}`;
      const since = 45 + spread(key, 40);
      const [, , state, sinceDaysAgo, validToDaysAgo] = explicit.get(key) ?? [
        supplier,
        requirement,
        requirement === "REG" ? "REGISTERED" : "APPROVED",
        since,
        requirement === "REG" ? undefined : -(365 + spread(key, 300)),
      ];
      rows.push({
        supplier_supplierNumber: supplier,
        requirement_code: requirement,
        state_code: state,
        stateSince: date(start, sinceDaysAgo),
        validTo: validToDaysAgo === undefined ? null : date(start, validToDaysAgo),
      });
    }
  }
  await INSERT.into(`${NS}.SupplierQuestionnaires`).entries(rows);

  // Exception register, directory and cards (DATA-SPEC 3.2, 3.3)
  await INSERT.into(`${NS}.ExceptionRequests`).entries(
    exceptionRequests.map((r) => ({
      requestNumber: r.requestNumber,
      supplier_supplierNumber: r.supplier,
      productGroup_code: r.productGroup,
      operatingCompany_code: "OPCO_A",
      requirement_code: r.requirement,
      function_code: r.function,
      requestedBy: r.requestedBy,
      requestedByUser: MOCK_USERS[r.requestedBy] ?? null,
      requestedAt: at(start, r.requestedDaysAgo, ...requestTime(r.requestNumber)),
      justification: r.justification,
      state_code: r.state,
      decidedBy: r.decidedBy ?? null,
      decidedAt: r.decidedDaysAgo === undefined ? null : at(start, r.decidedDaysAgo, 14, 45),
      reason: r.reason ?? null,
      reviewDate: r.reviewDaysAgo === undefined ? null : date(start, r.reviewDaysAgo),
      ruleVersion: r.ruleVersion,
    })),
  );
  const decisionEvent = { CONFIRMED: "CONFIRMED", REJECTED: "REJECTED", DUE_FOR_REVIEW: "CONFIRMED" };
  for (const r of exceptionRequests) {
    history.push(entry("ExceptionRequest", r.requestNumber, at(start, r.requestedDaysAgo, ...requestTime(r.requestNumber)), r.requestedBy, "REQUESTED"));
    if (decisionEvent[r.state]) history.push(entry("ExceptionRequest", r.requestNumber, at(start, r.decidedDaysAgo, 14, 45), r.decidedBy, decisionEvent[r.state]));
    if (r.state === "DUE_FOR_REVIEW") history.push(entry("ExceptionRequest", r.requestNumber, at(start, r.dueDaysAgo, 0, 5), "System", "DUE_FOR_REVIEW"));
  }

  await INSERT.into(`${NS}.ApproverDirectory`).entries(
    directory.map(([fn, opco, rep, repUser, deputy, deputyUser]) => ({
      function_code: fn,
      operatingCompany_code: opco,
      representative: rep,
      representativeUser: repUser,
      deputy,
      deputyUser,
    })),
  );
  const undelivered = new Set(undeliveredCards.map(([req, who]) => `${req}/${who}`));
  const cards = [];
  for (const r of exceptionRequests) {
    const [, , rep, repUser, deputy, deputyUser] = directory.find(([fn, opco]) => fn === r.function && opco === "OPCO_A");
    for (const [recipient, user] of [[rep, repUser], [deputy, deputyUser]].filter(([name]) => name)) {
      cards.push({
        request_requestNumber: r.requestNumber,
        recipient,
        recipientUser: user,
        sentAt: at(start, r.requestedDaysAgo, ...requestTime(r.requestNumber)),
        delivered: !undelivered.has(`${r.requestNumber}/${recipient}`),
        state_code: ["REQUESTED", "RETURNED"].includes(r.state) ? "OPEN" : "DECIDED",
      });
    }
  }
  await INSERT.into(`${NS}.DecisionCards`).entries(cards);

  // Requisition items and justifications (DATA-SPEC 4)
  const groupOf = (req) => Object.keys(purchasingGroups).find((g) => purchasingGroups[g].includes(req));
  const items = requisitionItems.map(([req, item, shortText, supplier, group, kind, onSite, quantity, unit, value, daysAgo, opco, createdBy]) => ({
    requisitionNumber: req,
    itemNumber: item,
    historyKey: `${req}/${item}`,
    shortText,
    operatingCompany_code: opco ?? "OPCO_A",
    supplier_supplierNumber: supplier,
    materialGroup_code: group,
    itemKind_code: kind,
    performedOnSite: onSite,
    quantity,
    unit,
    value,
    currency_code: "EUR",
    purchasingGroup: groupOf(req),
    createdBy: createdBy ?? ANNA,
    createdOn: date(start, daysAgo),
    savedAt: at(start, daysAgo, 8 + spread(req, 8), 5 + spread(`${req}${item}`, 50)),
  }));
  await INSERT.into(`${NS}.PurchaseRequisitionItems`).entries(items);

  const recorded = justifications.map(([req, item, text]) => {
    const saved = items.find((i) => i.requisitionNumber === req && i.itemNumber === item).savedAt;
    return {
      ID: cds.utils.uuid(),
      requisitionNumber: req,
      itemNumber: item,
      user: ANNA,
      time: saved,
      text,
      status_code: "GAP",
      ruleVersion: "2026-12",
      stillApplies: true,
    };
  });
  await INSERT.into(`${NS}.RequisitionJustifications`).entries(recorded);

  // Prepared explanations (DATA-SPEC 3.4)
  const texts = explanations.map(([supplier, group, requirement, state, en, de]) => ({
    ID: cds.utils.uuid(),
    kind: "explanation",
    supplier_supplierNumber: supplier,
    productGroup_code: group,
    requirement_code: requirement,
    writtenFor_code: state,
    text: en,
    de,
  }));
  // Prepared justifications (DATA-SPEC 3.4)
  for (const [supplier, group, requirement, en, de] of preparedJustifications) {
    texts.push({ ID: cds.utils.uuid(), kind: "justification", supplier_supplierNumber: supplier, productGroup_code: group, requirement_code: requirement, writtenFor_code: null, text: en, de });
  }
  await INSERT.into(`${NS}.PreparedTexts`).entries(texts.map(({ de, ...t }) => t));
  await INSERT.into(`${NS}.PreparedTexts.texts`).entries(texts.map((t) => ({ ID: t.ID, locale: "de", text: t.de })));

  await loadInquiries(start, history);

  await INSERT.into(`${NS}.HistoryEntries`).entries(history);
}

/**
 * The messages of the mailbox (DATA-SPEC section 5) with their history at the start (section 6):
 * received, classified, and what applies of attachment read, sources used, draft created.
 */
async function loadInquiries(start, history) {
  const { INSERT, UPDATE } = cds.ql;
  for (const [articleId, days] of Object.entries(articleChanges)) {
    await UPDATE(`${NS}.KnowledgeArticles`).set({ lastChanged: date(start, days) }).where({ articleId });
  }
  const HOUR = 60 * 60 * 1000;
  const minutes = (time, n) => new Date(new Date(time).getTime() + n * 60000).toISOString();
  for (const m of messages(start)) {
    // A received time with its own minute, before the start of the service
    const received = new Date(start.getTime() - m.hoursAgo * HOUR);
    received.setMinutes(m.minute, 0, 0);
    if (received > start) received.setTime(received.getTime() - HOUR);
    const receivedAt = received.toISOString();
    const message = m.messageId;
    await INSERT.into(`${NS}.InquiryMessages`).entries({
      messageId: message,
      receivedAt,
      senderName: m.senderName,
      senderAddress: m.senderAddress,
      subject: m.subject,
      body: m.body,
      language_code: m.language,
      supplier_supplierNumber: m.supplier,
      isInquiry: m.isInquiry,
      topic_code: m.topic,
      responsibility_code: m.responsibility,
      approvedAnswerFound: m.approvedAnswerFound,
      noAnswerReason_code: m.noAnswerReason ?? null,
      state_code: m.state,
      replyLanguage_code: m.language,
    });
    if (m.attachments.length) {
      await INSERT.into(`${NS}.Attachments`).entries(m.attachments.map((a) => ({ message_messageId: message, fileName: a.fileName, type_code: a.type, sizeKb: a.sizeKb, units: a.units, read: a.read, passage: a.passage })));
    }
    if (m.phrases.length) {
      await INSERT.into(`${NS}.ClassificationPhrases`).entries(m.phrases.map(([phrase, leadsTo], i) => ({ message_messageId: message, position: i + 1, phrase, leadsTo })));
    }
    if (m.sources.length) {
      await INSERT.into(`${NS}.MessageSources`).entries(m.sources.map((article) => ({ message_messageId: message, article_articleId: article })));
    }
    const drafts = Object.entries(m.drafts).flatMap(([kind, texts]) =>
      Object.entries(texts).map(([language, text]) => ({ message_messageId: message, kind_code: kind, language_code: language, preparedText: text, currentText: text, state_code: "DRAFT" })),
    );
    if (drafts.length) await INSERT.into(`${NS}.Drafts`).entries(drafts);
    if (m.routing) await INSERT.into(`${NS}.RoutingProposals`).entries({ message_messageId: message, level_code: m.routing.level, recipient: m.routing.recipient, summaryEn: m.routing.summaryEn, summaryDe: m.routing.summaryDe });

    // The steps of the mailbox are done by the system; a person appears where a person acted
    const SYSTEM = "System";
    history.push(entry("InquiryMessage", message, receivedAt, SYSTEM, "RECEIVED", m.senderAddress));
    history.push(entry("InquiryMessage", message, minutes(receivedAt, 1), SYSTEM, "CLASSIFIED", m.isInquiry ? m.topic : null));
    for (const a of m.attachments.filter((x) => x.read)) history.push(entry("InquiryMessage", message, minutes(receivedAt, 2), SYSTEM, "ATTACHMENT_READ", a.fileName));
    if (m.sources.length) history.push(entry("InquiryMessage", message, minutes(receivedAt, 3), SYSTEM, "SOURCES_USED", m.sources.join(", ")));
    for (const kind of Object.keys(m.drafts)) history.push(entry("InquiryMessage", message, minutes(receivedAt, 4), SYSTEM, "DRAFT_CREATED", kind));
  }
}

/**
 * History of the first check of each scope and requisition item (DATA-SPEC section 6), written
 * after the check has run at start: "check run" at the time of creation with the status the check
 * gives, and for the items saved with a gap the warning, the justification and the save.
 */
export async function loadCheckHistory() {
  const { SELECT, INSERT } = cds.ql;
  const history = [];
  const scopeRows = await SELECT.from(`${NS}.SupplierScopes`).where({ supplier_supplierNumber: { "!=": null } });
  for (const s of scopeRows) {
    const groups = await SELECT.from(`${NS}.ScopeProductGroups`).where({ scope_ID: s.ID }).orderBy("productGroup_code");
    const detail = `${groups.map((g) => `${g.productGroup_code}:${g.status_code}`).join(",")}|${s.ruleVersion}`;
    history.push(entry("SupplierScope", s.ID, s.createdAt, "System", "CHECK_RUN", detail));
  }
  const justified = await SELECT.from(`${NS}.RequisitionJustifications`);
  for (const i of await SELECT.from(`${NS}.PurchaseRequisitionItems`)) {
    const key = i.historyKey;
    if (!i.supplier_supplierNumber) {
      history.push(entry("RequisitionItem", key, i.savedAt, i.createdBy, "SAVED"));
      continue;
    }
    const created = new Date(new Date(i.savedAt).getTime() - 4 * 60 * 1000).toISOString();
    history.push(entry("RequisitionItem", key, created, "System", "CHECK_RUN", `${i.status_code}|${i.ruleVersion}`));
    const j = justified.find((x) => x.requisitionNumber === i.requisitionNumber && x.itemNumber === i.itemNumber);
    const withWarning = ["GAP", "EXCEPTION_PENDING"].includes(i.status_code);
    if (j) {
      // Saved with a gap before the demo: warning, justification, save
      history.push(entry("RequisitionItem", key, new Date(new Date(created).getTime() + 1000).toISOString(), "System", "WARNING_SHOWN", i.status_code));
      history.push(entry("RequisitionItem", key, new Date(new Date(i.savedAt).getTime() - 1000).toISOString(), j.user, "JUSTIFICATION_RECORDED", j.text));
    }
    // An item with a warning and no justification was checked but not saved since (steps B2, B5, B9)
    if (j || !withWarning) history.push(entry("RequisitionItem", key, i.savedAt, i.createdBy, "SAVED"));
  }
  await INSERT.into(`${NS}.HistoryEntries`).entries(history);
}
