import cds from "@sap/cds";
import { localizeRows, seedText } from "../db/seed/german.js";
import { conditionText, country, day, money, names, slpStateText, sourceText, text, time } from "./texts.js";
import { State } from "./readiness/check.js";
import * as ai from "./sim/sap-ai.js";
import { explanationMessages, justificationMessages, sourceLine } from "./sim/sap-ai-prompts.js";
import { REQUESTABLE, addressees, directoryEntry, historyEntry, nextRequestNumber, openRequest, personOf, setCards } from "./readiness/register.js";
import { checkItem, determineItem, determineScope, determineScopes, exceptionTargetOf, ruleBase, run } from "./readiness/store.js";

const DB = "ws.procurement";
const { SELECT, INSERT, UPDATE, DELETE } = cds.ql;

/** Why a requirement that needs purchase data applies, for example "the value of the item is at least EUR 50,000". */
function because(req, locale) {
  switch (req.because?.conditionType) {
    case "valueAtLeast":
      return text("BECAUSE_VALUE", locale, [money(req.because.conditionValue, locale)]);
    case "serviceOnSite":
      return text("BECAUSE_ON_SITE", locale);
    default:
      return null;
  }
}

/**
 * The warning above the content of a requisition item (PO-TO-PR-CONVERSION.md, section 7): the
 * material group, the number of requirements that apply and are not covered, and each of them
 * with its state. Null when the status does not warn.
 */
async function warningText(result, locale, existingStatus = null) {
  if (!result || !["GAP", "EXCEPTION_PENDING"].includes(result.status)) return null;
  const open = result.requirements.filter((r) => r.state !== State.Complete && r.state !== State.ExceptionConfirmed);
  const reqNames = await names("Requirements", open.map((r) => r.requirement), locale);
  const stateNames = await names("RequirementStates", open.map((r) => r.state), locale);
  const group = (await names("ProductGroups", [result.productGroup], locale)).get(result.productGroup);
  const requests = open.filter((r) => r.request).map((r) => r.request.requestNumber);
  const functionOf = new Map(
    (requests.length ? await SELECT.from(`${DB}.ExceptionRequests`).columns("requestNumber", "function_code").where({ requestNumber: { in: requests } }) : []).map(
      (r) => [r.requestNumber, r.function_code],
    ),
  );
  const fnNames = await names("Functions", [...functionOf.values()], locale);
  const list = open
    .map((r) => {
      // "Exception pending with OT (EXC-1012)": the state, and for a pending request its function and number
      const state = r.request
        ? text("PENDING_WITH", locale, [stateNames.get(r.state), fnNames.get(functionOf.get(r.request.requestNumber)), r.request.requestNumber])
        : stateNames.get(r.state);
      const details = [state, because(r, locale)].filter(Boolean).join(", ");
      return `${reqNames.get(r.requirement)} (${details})`;
    })
    .join("; ");
  const key = open.length === 1 ? "WARNING_ONE" : "WARNING_MANY";
  // What is needed to continue: a justification, or for pending requests only, the reference to them (C7)
  const next = result.status === "GAP" ? text("WARNING_NEXT_JUSTIFY", locale) : text("WARNING_NEXT_CONFIRM", locale, [requests.join(", ")]);
  // The existing status display covers the central questionnaires only (S9-10)
  const existing = existingStatus ? text("WARNING_EXISTING", locale, [existingStatus]) : null;
  return [text(key, locale, [group, open.length, result.requirements.length, list]), next, existing].filter(Boolean).join(" ");
}

/** The numbers of the pending requests of a result, in the order of the warning */
function pendingRequests(result) {
  return result.requirements.filter((r) => r.request && r.state === State.ExceptionPending).map((r) => r.request.requestNumber);
}

/** "Signed-off rules: Procurement, Quality, … Not covered yet: Cyber, Data Protection" */
async function functionsText(result, locale) {
  if (!result) return null;
  const all = await names("Functions", [...result.functionsCovered, ...result.functionsNotCovered], locale);
  // The order of the workbook's tabs, as in demo step A2
  const ORDER = ["PROC", "QUAL", "HR", "HSE", "OT", "CYB", "DP"];
  const list = (codes) => [...codes].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).map((c) => all.get(c)).join(", ");
  return result.functionsNotCovered.length
    ? text("FUNCTIONS_PARTLY", locale, [list(result.functionsCovered), list(result.functionsNotCovered)])
    : text("FUNCTIONS_ALL", locale, [list(result.functionsCovered)]);
}

async function reasonText(result, locale, checkedAt = null) {
  if (result?.status !== "NOT_CHECKED") return null;
  const group = (await names("ProductGroups", [result.productGroup], locale)).get(result.productGroup);
  // A check that did not answer says so and gives the time of the last result (UI-STA-05)
  if (result.reason === "CHECK_FAILED") return text("NOT_CHECKED_FAILED", locale, [group, time(checkedAt, locale) || "-"]);
  return text("NOT_CHECKED_NO_RULE", locale, [group, result.ruleVersion]);
}

/** The next step, fixed by the state (architecture 3.4). Not AI content. */
function nextStepText(actions, locale, state = null) {
  const list = String(actions ?? "").split(",").filter(Boolean);
  if (state === "EXCEPTION_PENDING" && !list.length) return text("NEXT_PENDING", locale);
  if (list.includes("SEND_QUESTIONNAIRE")) return text("NEXT_SEND", locale);
  if (list.includes("WAIT")) return text("NEXT_WAIT", locale);
  if (list.includes("OPEN_IN_SLP")) return text("NEXT_EXPIRED", locale);
  if (list.includes("ANSWER_QUESTION")) return text("NEXT_ANSWER", locale);
  return text("NEXT_NONE", locale);
}

/** The scope of the rule behind a requirement row: its operating company and country. */
async function ruleScopeText(row, locale) {
  const rule = await SELECT.one
    .from(`${DB}.QualificationRules`)
    .columns("operatingCompany_code", "country")
    .where({ ruleVersion_version: row.ruleVersion, tab_code: row.tab_code, workbookRow: row.workbookRow });
  if (rule?.country) return text("RULE_SCOPE_COUNTRY", locale, [country(rule.country, locale)]);
  if (rule?.operatingCompany_code) return (await names("OperatingCompanies", [rule.operatingCompany_code], locale)).get(rule.operatingCompany_code);
  return text("RULE_SCOPE_ALL", locale);
}

/**
 * The prepared explanation of a requirement, only if it was written for the current state
 * (architecture 4.1). Null otherwise: the detail then shows the rule and the state without AI text.
 */
const langOf = (locale) => (String(locale ?? "").startsWith("de") ? "de" : "en");

/** What the model may read about a requirement: names, rule, condition and states, no free text */
async function requirementFacts(row, locale, supplierNumber) {
  const supplier = await SELECT.one.from(`${DB}.Suppliers`).columns("name").where({ supplierNumber });
  const group = (await names("ProductGroups", [row.productGroup_code], locale)).get(row.productGroup_code);
  const requirement = (await names("Requirements", [row.requirement_code], locale)).get(row.requirement_code);
  const state = (await names("RequirementStates", [row.state_code], locale)).get(row.state_code);
  const fn = (await names("Functions", [row.function_code], locale)).get(row.function_code);
  return [
    `Supplier: ${supplier?.name ?? supplierNumber}`,
    `Product group: ${group}`,
    `Requirement: ${requirement}`,
    `Rule: ${await sourceText(row.tab_code, row.workbookRow, locale)}, rule version ${row.ruleVersion ?? ""}`,
    `Applies to: ${await ruleScopeText(row, locale)}`,
    `Condition: ${conditionText(row.conditionType_code, row.conditionValue, locale)}`,
    `State of the requirement, as determined by the rule check: ${state}`,
    `In SAP Ariba SLP: ${slpStateText(row, locale)}`,
    `Function that owns the requirement: ${fn}`,
  ];
}

/**
 * The explanation of a requirement, only where one was written for its current state
 * (architecture 4.1). In live mode, for the page of one requirement, the model writes it from the
 * facts of the rule check (S13, A3); the state stays the result of the check.
 */
async function explanation(row, locale, live = false) {
  if (row.isLookup || !row.state_code) return null;
  const scope = await SELECT.one.from(`${DB}.SupplierScopes`).columns("supplier_supplierNumber").where({ ID: row.scope_ID });
  const prepared = await SELECT.one.from(`${DB}.PreparedTexts`).where({
    kind: "explanation",
    supplier_supplierNumber: scope?.supplier_supplierNumber,
    productGroup_code: row.productGroup_code,
    requirement_code: row.requirement_code,
    writtenFor_code: row.state_code,
  });
  if (!prepared) return null;
  const local = locale ? await SELECT.one.from(`${DB}.PreparedTexts.texts`).where({ ID: prepared.ID, locale }) : null;
  const preparedText = local?.text ?? prepared.text;
  const objectKey = `${row.scope_ID}|${row.productGroup_code}|${row.requirement_code}|${row.state_code}`;
  const language = langOf(locale);
  if (!live) {
    const kept = await ai.stored("EXPLANATION", objectKey, language);
    return kept ? { text: kept.text, source: "MODEL", model: kept.model } : { text: preparedText, source: "PREPARED", reason: "OFF" };
  }
  return ai.answer({
    kind: "EXPLANATION",
    objectKey,
    language,
    prepared: preparedText,
    limit: 2000,
    messages: async () => explanationMessages({ language, facts: await requirementFacts(row, locale, scope?.supplier_supplierNumber), reference: preparedText }),
  });
}

/** Reason of a product group status: the requirements covered, or that no rule covers the group. */
async function groupTexts(r, locale) {
  const g = await SELECT.one.from(`${DB}.ScopeProductGroups`).where({ scope_ID: r.scope_ID, productGroup_code: r.productGroup_code });
  const scope = await SELECT.one.from(`${DB}.SupplierScopes`).columns("isLookup", "ruleVersion").where({ ID: r.scope_ID });
  const reqs = await SELECT.from(`${DB}.ScopeRequirements`).columns("state_code").where({
    scope_ID: r.scope_ID,
    productGroup_code: r.productGroup_code,
    conditional: false,
  });
  if (!g) return r;
  if (g.reason === "CHECK_FAILED") {
    const group = (await names("ProductGroups", [r.productGroup_code], locale)).get(r.productGroup_code);
    r.reasonText = text("NOT_CHECKED_RULE_FAILED", locale, [group, scope?.ruleVersion]);
  } else if (reqs.length === 0) {
    const group = (await names("ProductGroups", [r.productGroup_code], locale)).get(r.productGroup_code);
    r.reasonText = text("NOT_CHECKED_NO_RULE", locale, [group, scope?.ruleVersion]);
  } else if (scope?.isLookup) {
    r.reasonText = text("REASON_LOOKUP", locale, [reqs.length]);
  } else {
    const covered = reqs.filter((x) => x.state_code === State.Complete || x.state_code === State.ExceptionConfirmed).length;
    r.reasonText = text("REASON_COVERED", locale, [covered, reqs.length]);
  }
  return r;
}

const REQUIREMENT_TEXTS = [
  "sourceText",
  "slpStateText",
  "ruleScopeText",
  "conditionText",
  "nextStepText",
  "slpLinkText",
  "explanationText",
  "explanationSourceText",
  "explanationCreatorText",
  "requestText",
];

/** The latest request of a requirement and what it means, in words (journey C, step 5) */
async function requestText(row, locale) {
  if (!row.lastRequest_requestNumber) return null;
  const r = await SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber: row.lastRequest_requestNumber });
  if (!r) return null;
  const fn = (await names("Functions", [r.function_code], locale)).get(r.function_code);
  switch (r.state_code) {
    case "REQUESTED":
      return text("REQUEST_PENDING", locale, [r.requestNumber, r.requestedBy, time(r.requestedAt, locale), fn]);
    case "RETURNED":
      return text("REQUEST_RETURNED", locale, [r.requestNumber, r.decidedBy, fn, r.question]);
    case "CONFIRMED":
      return text("REQUEST_CONFIRMED", locale, [r.requestNumber, fn, r.decidedBy, day(r.decidedAt?.slice(0, 10), locale), seedText(r.reason, locale), day(r.reviewDate, locale)]);
    case "REJECTED":
      return text("REQUEST_REJECTED", locale, [r.requestNumber, fn, r.decidedBy, day(r.decidedAt?.slice(0, 10), locale), seedText(r.reason, locale)]);
    case "DUE_FOR_REVIEW":
      return text("REQUEST_DUE", locale, [r.requestNumber, fn, day(r.reviewDate, locale)]);
    case "WITHDRAWN":
      return text("REQUEST_WITHDRAWN", locale, [r.requestNumber]);
    case "CLOSED":
      return text("REQUEST_CLOSED", locale, [r.requestNumber]);
    default:
      return text("REQUEST_SUPERSEDED", locale, [r.requestNumber]);
  }
}

/**
 * Source, state in SAP Ariba SLP, rule and next step in words; the explanation only if one was
 * written for the current state (architecture 4.1).
 */
async function requirementTexts(r, locale, live = false) {
  const row = await SELECT.one.from(`${DB}.ScopeRequirements`).where({
    scope_ID: r.scope_ID,
    productGroup_code: r.productGroup_code,
    requirement_code: r.requirement_code,
  });
  if (!row) return r;
  const source = await sourceText(row.tab_code, row.workbookRow, locale);
  r.sourceText = source;
  r.slpStateText = row.conditional ? null : slpStateText(row, locale);
  r.ruleScopeText = await ruleScopeText(row, locale);
  r.conditionText = conditionText(row.conditionType_code, row.conditionValue, locale);
  r.nextStepText = row.conditional || row.isLookup ? null : nextStepText(row.nextActions, locale, row.state_code);
  r.slpLinkText = row.slpActionHidden ? null : text("SLP_LINK", locale);
  const explained = await explanation(row, locale, live);
  r.explanationText = explained?.text ?? null;
  r.explanationSourceText = r.explanationText ? text("EXPLANATION_SOURCE", locale, [source, row.ruleVersion]) : null;
  r.explanationCreatorText = sourceLine(explained, locale);
  r.requestText = await requestText(row, locale);
  return r;
}

/** Detail of a history entry in the language of the request. */
async function historyDetail(row, locale) {
  if (row.detail == null) return null;
  if (row.event_code === "CHECK_RUN") {
    const [statuses, version, reason] = String(row.detail).split("|");
    const pairs = statuses.split(",").map((p) => p.split(":"));
    if (pairs.length === 1 && pairs[0].length === 1) {
      const status = (await names("QualificationStatuses", [pairs[0][0]], locale)).get(pairs[0][0]);
      const why = reason ? text(`HISTORY_REASON_${reason}`, locale) : "";
      return [text("HISTORY_CHECK_ITEM", locale, [status, version || "-"]), why].filter(Boolean).join(". ");
    }
    const groups = await names("ProductGroups", pairs.map((p) => p[0]), locale);
    const statusNames = await names("QualificationStatuses", pairs.map((p) => p[1]), locale);
    const list = pairs.map(([g, s]) => `${groups.get(g)}: ${statusNames.get(s) ?? "-"}`).join(", ");
    return text("HISTORY_CHECK_SCOPE", locale, [list, version]);
  }
  // The reference to pending requests, recorded instead of a text (D-051)
  if (row.event_code === "JUSTIFICATION_RECORDED" && /^EXC-\d+(, EXC-\d+)*$/.test(row.detail)) return text("REFERENCE_TO", locale, [row.detail]);
  if (row.event_code === "WARNING_SHOWN") return (await names("QualificationStatuses", [row.detail], locale)).get(row.detail);
  if (row.event_code === "PRODUCT_GROUP_ADDED") return (await names("ProductGroups", [row.detail], locale)).get(row.detail);
  if (row.event_code === "TAB_SIGNED_OFF") return (await names("WorkbookTabs", [row.detail], locale)).get(row.detail);
  if (row.event_code === "PROPOSAL_DECIDED") {
    const [tab, rowNumber, state] = String(row.detail).split(" ");
    const stateName = (await names("ProposalStates", [state], locale)).get(state);
    return text("HISTORY_PROPOSAL", locale, [tab, rowNumber, stateName]);
  }
  return row.detail;
}

/** The prepared justification of a requirement of a supplier in the language of the request, or "" */
async function preparedJustification(supplier, productGroup, requirement, locale) {
  const prepared = await SELECT.one.from(`${DB}.PreparedTexts`).where({ kind: "justification", supplier_supplierNumber: supplier, productGroup_code: productGroup, requirement_code: requirement });
  const local = prepared && locale ? await SELECT.one.from(`${DB}.PreparedTexts.texts`).where({ ID: prepared.ID, locale }) : null;
  return prepared ? (local?.text ?? prepared.text) : "";
}

/**
 * What the action confirmation shows of a prepared exception request (a row of PreparedActions), in
 * the language of the request. `drafted` is where the draft came from, as the preparation drafted
 * it; without it (S16, D-071: a preparation described again later) a draft the model wrote is found
 * among the kept answers, and a prepared draft is shown in the language of the request.
 */
export async function describeExceptionPreparation(prep, user, locale, drafted = null) {
  const objectKey = `${prep.scope_ID}|${prep.productGroup_code}|${prep.requirement_code}`;
  let source = drafted;
  if (!source) {
    const kept = [await ai.stored("JUSTIFICATION", objectKey, "en"), await ai.stored("JUSTIFICATION", objectKey, "de")].find((k) => k && k.text === prep.draft);
    source = kept
      ? { text: prep.draft, source: "MODEL", model: kept.model }
      : { text: (await preparedJustification(prep.supplier_supplierNumber, prep.productGroup_code, prep.requirement_code, locale)) || prep.draft || "", source: "PREPARED", reason: "OFF" };
  }
  const draft = source.text ?? "";
  const row = await SELECT.one.from(`${DB}.ScopeRequirements`).columns("tab_code", "workbookRow").where({ scope_ID: prep.scope_ID, productGroup_code: prep.productGroup_code, requirement_code: prep.requirement_code });
  const entry = await directoryEntry(prep.function_code, prep.operatingCompany_code);
  const fn = (await names("Functions", [prep.function_code], locale)).get(prep.function_code);
  const opco = (await names("OperatingCompanies", [prep.operatingCompany_code], locale)).get(prep.operatingCompany_code);
  const supplier = await SELECT.one.from(`${DB}.Suppliers`).columns("name").where({ supplierNumber: prep.supplier_supplierNumber });
  const group = (await names("ProductGroups", [prep.productGroup_code], locale)).get(prep.productGroup_code);
  const requirement = (await names("Requirements", [prep.requirement_code], locale)).get(prep.requirement_code);
  return {
    id: prep.ID,
    name: text("REQUEST_ACTION", locale),
    system: text("REQUEST_RECIPIENT", locale, [fn, opco, addressees(entry).map((a) => a.name).join(", ")]),
    object: text("REQUEST_OBJECT", locale, [supplier?.name, group, requirement, await sourceText(row?.tab_code, row?.workbookRow, locale)]),
    actor: personOf(user),
    content: draft,
    aiGenerated: !!draft,
    effect: text("REQUEST_EFFECT", locale, [fn]),
    sourceText: sourceLine(source, locale),
  };
}

export default class ReadinessService extends cds.ApplicationService {
  init() {
    const { SupplierScopes, ScopeProductGroups, ScopeRequirements, PurchaseRequisitionItems, HistoryEntries } = this.entities;
    const Items = PurchaseRequisitionItems;

    // Name of the signed-in user, from the mock users in package.json (cds.requires.auth.users)
    this.on("currentUser", (req) => ({
      id: req.user.id,
      firstName: req.user.attr.firstName ?? null,
      lastName: req.user.attr.lastName ?? null,
    }));

    // Whether the request asks for a column (or for all of them)
    const wanted = (req, name) => {
      const columns = req.query?.SELECT?.columns;
      return !columns || columns.some((c) => c === "*" || c.ref?.[0] === name || c.as === name);
    };
    // A row is a draft when it says so, or when the request reads drafts and the row has no flag
    const isDraft = (row, req) => row.IsActiveEntity === false || (row.IsActiveEntity === undefined && !!req.target?.isDraft);

    // One source (architecture 4.1): the stored results are computed again before each read (D-034)
    this.before("READ", [SupplierScopes, ScopeProductGroups, ScopeRequirements], () => determineScopes(new Date()));

    // The list shows the scopes with a supplier; a look-up is read by its key only (D-044)
    this.before("READ", SupplierScopes, (req) => {
      const byKey = req.params?.length > 0 || req.query.SELECT.one;
      if (!byKey) req.query.where("supplier_supplierNumber is not null");
    });
    this.before("READ", Items, async () => {
      const now = new Date();
      const base = await ruleBase();
      for (const key of await SELECT.from(`${DB}.PurchaseRequisitionItems`).columns("requisitionNumber", "itemNumber")) {
        await determineItem(key, { now, base });
      }
    });
    this.before("READ", Items.drafts, async () => {
      const now = new Date();
      const base = await ruleBase();
      for (const key of await SELECT.from(Items.drafts).columns("requisitionNumber", "itemNumber")) {
        await determineItem(key, { draft: true, now, base });
      }
    });

    // "1 of 2", the status of each product group in words, title, data time and functions covered
    this.after("READ", SupplierScopes, async (rows, req) => {
      const wantsCoverage = wanted(req, "coverageText");
      const wantsGroups = wanted(req, "groupStatusText");
      const wantsHeader = ["titleText", "numberText", "functionsText"].some((n) => wanted(req, n));
      const wantsCountry = wanted(req, "countryName");
      if (!wantsCoverage && !wantsGroups && !wantsHeader && !wantsCountry) return;
      for (const r of [rows].flat().filter(Boolean)) {
        if (wantsCountry) {
          const s = "country" in r ? r : await SELECT.one.from(SupplierScopes).columns("country").where({ ID: r.ID });
          r.countryName = country(s?.country, req.locale);
        }
        if (wantsHeader) {
          const s = await SELECT.one.from(`${DB}.SupplierScopes`).where({ ID: r.ID });
          const supplier = s?.supplier_supplierNumber
            ? await SELECT.one.from(`${DB}.Suppliers`).columns("name").where({ supplierNumber: s.supplier_supplierNumber })
            : null;
          r.titleText = supplier?.name ?? text("LOOKUP_TITLE", req.locale);
          r.numberText = s?.supplier_supplierNumber ?? r.ID;
          // Functions covered and not covered, as the check gives them
          const result = await run({ supplier: s?.supplier_supplierNumber, operatingCompany: s?.operatingCompany_code, productGroups: [] });
          r.functionsText = await functionsText(result, req.locale);
        }
        if (wantsCoverage) {
          const s = "coveredCount" in r && "groupCount" in r ? r : await SELECT.one.from(`${DB}.SupplierScopes`).columns("coveredCount", "groupCount").where({ ID: r.ID });
          r.coverageText = text("COVERAGE", req.locale, [s?.coveredCount ?? 0, s?.groupCount ?? 0]);
        }
        if (wantsGroups) {
          const groups = await SELECT.from(`${DB}.ScopeProductGroups`).where({ scope_ID: r.ID });
          const groupNames = await names("ProductGroups", groups.map((g) => g.productGroup_code), req.locale);
          const statusNames = await names("QualificationStatuses", groups.map((g) => g.status_code), req.locale);
          r.groupStatusText = groups
            .map((g) => `${groupNames.get(g.productGroup_code)}: ${statusNames.get(g.status_code) ?? "-"}`)
            .sort()
            .join(", ");
        }
      }
    });

    // Reason of a product group status, and the texts of a requirement row; also when they are
    // read through $expand of the scope, where CAP calls no handler of the expanded entity
    this.after("READ", ScopeProductGroups, async (rows, req) => {
      if (!wanted(req, "reasonText")) return;
      for (const r of [rows].flat().filter(Boolean)) await groupTexts(r, req.locale);
    });
    this.after("READ", ScopeRequirements, async (rows, req) => {
      if (!REQUIREMENT_TEXTS.some((n) => wanted(req, n))) return;
      // The model is asked only for the page of one requirement, never for a table (S13)
      const live = !!req.query?.SELECT?.one && wanted(req, "explanationText");
      for (const r of [rows].flat().filter(Boolean)) await requirementTexts(r, req.locale, live);
    });
    this.after("READ", SupplierScopes, async (rows, req) => {
      for (const r of [rows].flat().filter(Boolean)) {
        for (const g of Array.isArray(r.productGroups) ? r.productGroups : []) {
          g.reasonText = (await groupTexts({ ...g, scope_ID: r.ID }, req.locale)).reasonText;
        }
        for (const nav of ["requirements", "conditionalRequirements"]) {
          for (const x of Array.isArray(r[nav]) ? r[nav] : []) {
            const filled = await requirementTexts({ ...x, scope_ID: r.ID }, req.locale);
            for (const n of REQUIREMENT_TEXTS) if (n in x || filled[n] !== undefined) x[n] = filled[n];
          }
        }
      }
    });

    const person = (req) => [req.user.attr.firstName, req.user.attr.lastName].filter(Boolean).join(" ") || req.user.id;

    // Add a product group (architecture 4.1): the result includes it at once; nothing is written
    // to SAP Ariba SLP
    this.on("addProductGroup", SupplierScopes, async (req) => {
      if (!req.user.is("Purchaser")) return req.reject(403, text("GROUP_ONLY_PURCHASER", req.locale));
      const ID = req.params.at(-1)?.ID ?? req.params.at(-1);
      const code = req.data.productGroup;
      const group = code && (await SELECT.one.from(`${DB}.ProductGroups`).where({ code }));
      if (!group) return req.reject(400, text("GROUP_UNKNOWN", req.locale), "productGroup");
      const known = await SELECT.one.from(`${DB}.ScopeProductGroups`).where({ scope_ID: ID, productGroup_code: code });
      if (known) {
        const name = (await names("ProductGroups", [code], req.locale)).get(code);
        return req.reject(409, text("GROUP_ALREADY", req.locale, [name]), "productGroup");
      }
      await addGroup(ID, code, person(req));
      return SELECT.one.from(SupplierScopes).where({ ID });
    });

    /** Adds a product group to a scope (architecture 4.1) and checks the scope at once */
    const addGroup = async (ID, code, who, now = new Date()) => {
      await INSERT.into(`${DB}.ScopeProductGroups`).entries({ scope_ID: ID, productGroup_code: code });
      await INSERT.into(`${DB}.HistoryEntries`).entries({
        ID: cds.utils.uuid(),
        objectType: "SupplierScope",
        objectKey: ID,
        time: now.toISOString(),
        person: who,
        event_code: "PRODUCT_GROUP_ADDED",
        detail: code,
      });
      await determineScope(ID, { now });
    };

    // Where the requisition item leads in the readiness view (D-052). No dead link: a missing scope
    // is created, a missing product group is added under the rule "add a product group"
    this.on("readinessTarget", Items, async (req) => {
      const p = req.params?.at(-1) ?? {};
      const key = { requisitionNumber: p.requisitionNumber, itemNumber: Number(p.itemNumber) };
      const item = await SELECT.one.from(`${DB}.PurchaseRequisitionItems`).where(key);
      if (!item?.supplier_supplierNumber || !item.materialGroup_code) return req.reject(409, text("TARGET_NO_SUPPLIER", req.locale));
      const group = item.materialGroup_code;
      const now = new Date();
      let scope = await SELECT.one
        .from(`${DB}.SupplierScopes`)
        .where({ supplier_supplierNumber: item.supplier_supplierNumber, operatingCompany_code: item.operatingCompany_code });
      const known = scope && (await SELECT.one.from(`${DB}.ScopeProductGroups`).where({ scope_ID: scope.ID, productGroup_code: group }));
      if ((!scope || !known) && !req.user.is("Purchaser")) return req.reject(403, text("GROUP_ONLY_PURCHASER", req.locale));
      if (!scope) {
        const ids = (await SELECT.from(`${DB}.SupplierScopes`).columns("ID").where({ ID: { like: "SCP-%" } })).map((s) => Number(s.ID.slice(4)));
        const ID = `SCP-${String(Math.max(0, ...ids) + 1).padStart(4, "0")}`;
        await INSERT.into(`${DB}.SupplierScopes`).entries({
          ID,
          supplier_supplierNumber: item.supplier_supplierNumber,
          operatingCompany_code: item.operatingCompany_code,
          createdAt: now.toISOString(),
        });
        scope = { ID };
      }
      if (!known) await addGroup(scope.ID, group, personOf(req.user), now);
      else await determineScope(scope.ID, { now });
      const result = await determineItem(key, { now });
      return {
        scope: scope.ID,
        productGroup: group,
        requirement: req.data.forException ? exceptionTargetOf(result) : null,
      };
    });

    // A look-up without a supplier (architecture 4.1, D-044): the requirements without states
    this.on("checkWithoutSupplier", SupplierScopes, async (req) => {
      const { operatingCompany } = req.data;
      const groups = [...new Set((req.data.productGroups ?? []).filter(Boolean))];
      const opco = operatingCompany && (await SELECT.one.from(`${DB}.OperatingCompanies`).where({ code: operatingCompany }));
      const known = groups.length ? await SELECT.from(`${DB}.ProductGroups`).columns("code").where({ code: { in: groups } }) : [];
      if (!opco || !groups.length || known.length !== groups.length) return req.reject(400, text("LOOKUP_INCOMPLETE", req.locale));
      const ids = (await SELECT.from(`${DB}.SupplierScopes`).columns("ID").where({ ID: { like: "LKP-%" } })).map((s) => Number(s.ID.slice(4)));
      const ID = `LKP-${String(Math.max(0, ...ids) + 1).padStart(4, "0")}`;
      const now = new Date();
      await INSERT.into(`${DB}.SupplierScopes`).entries({ ID, supplier_supplierNumber: null, operatingCompany_code: operatingCompany, createdAt: now.toISOString() });
      await INSERT.into(`${DB}.ScopeProductGroups`).entries(groups.map((g) => ({ scope_ID: ID, productGroup_code: g })));
      await determineScope(ID, { now });
      return SELECT.one.from(SupplierScopes).where({ ID });
    });

    // ---- Exception register (architecture 4.2) ----------------------------------------------

    /** The stored requirement row addressed by a bound action */
    const requirementOf = async (req) => {
      const first = req.params?.[0] ?? {};
      const last = req.params?.at(-1) ?? {};
      const key = {
        scope_ID: last.scope_ID ?? first.ID ?? first,
        productGroup_code: last.productGroup_code,
        requirement_code: last.requirement_code,
      };
      const scope = await SELECT.one.from(`${DB}.SupplierScopes`).where({ ID: key.scope_ID });
      if (scope) await determineScope(scope.ID);
      const row = await SELECT.one.from(`${DB}.ScopeRequirements`).where(key);
      return { key, scope, row };
    };

    /** Refuses a request for this requirement unless one can be created (architecture 4.2) */
    const requestable = async (req, scope, row) => {
      const locale = req.locale;
      if (!scope?.supplier_supplierNumber || !row || row.conditional || row.isLookup) return req.reject(400, text("REQUEST_NO_SUPPLIER", locale));
      const combination = {
        supplier: scope.supplier_supplierNumber,
        productGroup: row.productGroup_code,
        operatingCompany: scope.operatingCompany_code,
        requirement: row.requirement_code,
      };
      const open = await openRequest(combination);
      if (open) return req.reject(409, text("REQUEST_ALREADY_OPEN", locale, [open.requestNumber, open.requestedBy, time(open.requestedAt, locale)]));
      if (!REQUESTABLE.includes(row.state_code)) {
        const state = (await names("RequirementStates", [row.state_code], locale)).get(row.state_code);
        return req.reject(409, text("REQUEST_COVERED", locale, [state]));
      }
      const entry = await directoryEntry(row.function_code, scope.operatingCompany_code);
      if (!addressees(entry).length) {
        const fn = (await names("Functions", [row.function_code], locale)).get(row.function_code);
        const opco = (await names("OperatingCompanies", [scope.operatingCompany_code], locale)).get(scope.operatingCompany_code);
        return req.reject(409, text("REQUEST_NO_DIRECTORY", locale, [fn, opco]));
      }
      return { combination, entry };
    };

    // Prepare: what the action confirmation shows. Creates no request. The drafted justification
    // is a prepared text, returned after a wait so that the working state is visible (PF-25)
    this.on("prepareExceptionRequest", ScopeRequirements, async (req) => {
      if (!req.user.is("Purchaser")) return req.reject(403, text("REQUEST_ONLY_PURCHASER", req.locale));
      const { scope, row } = await requirementOf(req);
      const ok = await requestable(req, scope, row);
      if (!ok?.combination) return;
      const locale = req.locale;
      const preparedDraft = await preparedJustification(scope.supplier_supplierNumber, row.productGroup_code, row.requirement_code, locale);
      // In live mode the model drafts the justification from the facts of the requirement (S13, A4);
      // the purchaser still edits and confirms it in the action confirmation
      const language = langOf(locale);
      const drafted = await ai.answer({
        kind: "JUSTIFICATION",
        objectKey: `${scope.ID}|${row.productGroup_code}|${row.requirement_code}`,
        language,
        prepared: preparedDraft,
        limit: 2000,
        messages: async () => justificationMessages({ language, facts: await requirementFacts(row, locale, scope.supplier_supplierNumber), reference: preparedDraft }),
      });
      const draft = drafted.text ?? "";
      await new Promise((resolve) => setTimeout(resolve, 800));

      const prep = {
        ID: cds.utils.uuid(),
        preparedBy: req.user.id,
        preparedAt: new Date().toISOString(),
        scope_ID: scope.ID,
        supplier_supplierNumber: scope.supplier_supplierNumber,
        productGroup_code: row.productGroup_code,
        operatingCompany_code: scope.operatingCompany_code,
        requirement_code: row.requirement_code,
        function_code: row.function_code,
        draft,
        aiGenerated: !!draft,
      };
      // A new preparation replaces the user's earlier one for the same requirement, also one made
      // through MCP, as in the mailbox (S20, D-076)
      const same = {
        preparedBy: prep.preparedBy,
        supplier_supplierNumber: prep.supplier_supplierNumber,
        productGroup_code: prep.productGroup_code,
        operatingCompany_code: prep.operatingCompany_code,
        requirement_code: prep.requirement_code,
      };
      const earlier = (await SELECT.from(`${DB}.PreparedActions`).columns("ID").where(same)).map((e) => e.ID);
      if (earlier.length) {
        await DELETE.from(`${DB}.AgentChannelActions`).where({ ID: { in: earlier } });
        await DELETE.from(`${DB}.PreparedActions`).where({ ID: { in: earlier } });
      }
      await INSERT.into(`${DB}.PreparedActions`).entries(prep);
      return describeExceptionPreparation(prep, req.user, locale, { ...drafted, text: draft });
    });

    // Confirm: the only operation that creates a request, called by the user who prepared it, with
    // the justification as it is at Confirm (architecture 4.2, UI-CNV-05)
    this.on("confirmAction", async (req) => {
      const locale = req.locale;
      const action = req.data.action && (await SELECT.one.from(`${DB}.PreparedActions`).where({ ID: req.data.action }));
      if (!action) return req.reject(404, text("REQUEST_NOT_PREPARED", locale));
      if (action.preparedBy !== req.user.id) return req.reject(403, text("REQUEST_OTHER_USER", locale));
      const justification = String(req.data.justification ?? "").trim();
      if (!justification) return req.reject(400, text("REQUEST_NO_JUSTIFICATION", locale), "justification");
      const key = { scope_ID: action.scope_ID, productGroup_code: action.productGroup_code, requirement_code: action.requirement_code };
      await determineScope(action.scope_ID);
      const scope = await SELECT.one.from(`${DB}.SupplierScopes`).where({ ID: action.scope_ID });
      const row = await SELECT.one.from(`${DB}.ScopeRequirements`).where(key);
      const ok = await requestable(req, scope, row);
      if (!ok?.combination) return;

      const now = new Date().toISOString();
      const requestNumber = await nextRequestNumber();
      await INSERT.into(`${DB}.ExceptionRequests`).entries({
        requestNumber,
        supplier_supplierNumber: scope.supplier_supplierNumber,
        productGroup_code: row.productGroup_code,
        operatingCompany_code: scope.operatingCompany_code,
        requirement_code: row.requirement_code,
        function_code: row.function_code,
        requestedBy: personOf(req.user),
        requestedByUser: req.user.id,
        requestedAt: now,
        justification,
        state_code: "REQUESTED",
        ruleVersion: row.ruleVersion,
      });
      // One card per addressee of the directory; the requester cannot choose (architecture 4.2)
      await INSERT.into(`${DB}.DecisionCards`).entries(
        addressees(ok.entry).map((a) => ({
          request_requestNumber: requestNumber,
          recipient: a.name,
          recipientUser: a.user,
          sentAt: now,
          delivered: true,
          state_code: "OPEN",
        })),
      );
      await INSERT.into(`${DB}.HistoryEntries`).entries(historyEntry(requestNumber, now, personOf(req.user), "REQUESTED"));
      await DELETE.from(`${DB}.PreparedActions`).where({ ID: action.ID });
      await DELETE.from(`${DB}.AgentChannelActions`).where({ ID: action.ID });
      await determineScope(action.scope_ID);
      return requestNumber;
    });

    // Cancel discards the preparation; nothing was created or sent
    this.on("cancelAction", async (req) => {
      const action = req.data.action && (await SELECT.one.from(`${DB}.PreparedActions`).where({ ID: req.data.action }));
      if (!action) return;
      if (action.preparedBy !== req.user.id) return req.reject(403, text("REQUEST_OTHER_USER", req.locale));
      await DELETE.from(`${DB}.PreparedActions`).where({ ID: action.ID });
      await DELETE.from(`${DB}.AgentChannelActions`).where({ ID: action.ID });
    });

    /** The returned request of the requirement, for its requester only */
    const returnedRequest = async (req) => {
      const { scope, row } = await requirementOf(req);
      const r = row?.lastRequest_requestNumber && (await SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber: row.lastRequest_requestNumber }));
      if (!r || r.state_code !== "RETURNED") return req.reject(409, text("REQUEST_NOT_RETURNED", req.locale));
      if (r.requestedByUser !== req.user.id) return req.reject(403, text("REQUEST_ONLY_REQUESTER", req.locale, [r.requestedBy]));
      return { scope, row, request: r };
    };

    // Returned (architecture 4.2): the requester answers and sends the request again, or withdraws it
    this.on("answerQuestion", ScopeRequirements, async (req) => {
      const found = await returnedRequest(req);
      if (!found?.request) return;
      const answer = String(req.data.answer ?? "").trim();
      if (!answer) return req.reject(400, text("REQUEST_NO_ANSWER", req.locale), "answer");
      const now = new Date().toISOString();
      await UPDATE(`${DB}.ExceptionRequests`).set({ answer, state_code: "REQUESTED", decidedBy: null, decidedAt: null }).where({ requestNumber: found.request.requestNumber });
      await setCards(found.request.requestNumber, "OPEN");
      await INSERT.into(`${DB}.HistoryEntries`).entries(historyEntry(found.request.requestNumber, now, personOf(req.user), "ANSWERED", answer));
      await determineScope(found.scope.ID);
      return SELECT.one.from(ScopeRequirements).where({ scope_ID: found.row.scope_ID, productGroup_code: found.row.productGroup_code, requirement_code: found.row.requirement_code });
    });

    this.on("withdrawRequest", ScopeRequirements, async (req) => {
      const found = await returnedRequest(req);
      if (!found?.request) return;
      const now = new Date().toISOString();
      await UPDATE(`${DB}.ExceptionRequests`).set({ state_code: "WITHDRAWN" }).where({ requestNumber: found.request.requestNumber });
      await setCards(found.request.requestNumber, "DECIDED");
      await INSERT.into(`${DB}.HistoryEntries`).entries(historyEntry(found.request.requestNumber, now, personOf(req.user), "WITHDRAWN"));
      await determineScope(found.scope.ID);
      return SELECT.one.from(ScopeRequirements).where({ scope_ID: found.row.scope_ID, productGroup_code: found.row.productGroup_code, requirement_code: found.row.requirement_code });
    });

    // Warning and reason of a requisition item, from a check of its current data
    const addItemTexts = async (rows, req) => {
      const wantsWarning = wanted(req, "warningText");
      const wantsReason = wanted(req, "reasonText");
      const wantsFunctions = wanted(req, "functionsText");
      const wantsNote = wanted(req, "justificationNote");
      if (!wantsWarning && !wantsReason && !wantsFunctions && !wantsNote) return;
      const base = await ruleBase();
      for (const r of [rows].flat().filter(Boolean)) {
        const source = isDraft(r, req) ? Items.drafts : `${DB}.PurchaseRequisitionItems`;
        const row = await SELECT.one.from(source).where({ requisitionNumber: r.requisitionNumber, itemNumber: r.itemNumber });
        // The stored result of the last check; a check that failed is not repeated for the texts
        const result = row?.checkFailed ? { status: "NOT_CHECKED", reason: "CHECK_FAILED", productGroup: row.materialGroup_code, requirements: [] } : await checkItem(row, { base });
        const supplier = row?.supplier_supplierNumber
          ? await SELECT.one.from(`${DB}.Suppliers`).columns("qualificationStatus_code").where({ supplierNumber: row.supplier_supplierNumber })
          : null;
        const existing = supplier?.qualificationStatus_code
          ? (await names("SupplierStatuses", [supplier.qualificationStatus_code], req.locale)).get(supplier.qualificationStatus_code)
          : null;
        if (wantsWarning) r.warningText = await warningText(result, req.locale, existing);
        if (wantsReason) r.reasonText = await reasonText(result, req.locale, row?.checkedAt);
        if (wantsFunctions) r.functionsText = result?.functionsCovered ? await functionsText(result, req.locale) : null;
        // The note at the justification (UI-CNV-11)
        if (wantsNote) r.justificationNote = text("JUSTIFICATION_NOTE", req.locale);
      }
    };
    this.after("READ", Items, addItemTexts);
    this.after("READ", Items.drafts, addItemTexts);

    // The commercial unit of the quantity in the language of the request (S12-02): "1 TAG", "1 DAY"
    const addUnitText = async (rows, req) => {
      if (!wanted(req, "unitText")) return;
      for (const r of [rows].flat().filter(Boolean)) {
        const unit = r.unit ?? (await SELECT.one.from(`${DB}.PurchaseRequisitionItems`).columns("unit").where({ requisitionNumber: r.requisitionNumber, itemNumber: r.itemNumber }))?.unit;
        r.unitText = unit ? text(`UNIT_${unit}`, req.locale) : null;
      }
    };
    this.after("READ", Items, addUnitText);
    this.after("READ", Items.drafts, addUnitText);

    this.after("READ", HistoryEntries, async (rows, req) => {
      if (!wanted(req, "detailText")) return;
      for (const r of [rows].flat().filter(Boolean)) {
        const row = "event_code" in r && "detail" in r ? r : await SELECT.one.from(`${DB}.HistoryEntries`).columns("event_code", "detail").where({ ID: r.ID });
        r.detailText = seedText(await historyDetail(row, req.locale), req.locale);
      }
    });

    // Requisition items are changed, never created or deleted (D-041)
    this.before(["CREATE", "NEW", "DELETE", "CANCEL"], Items, (req) => {
      if (req.event === "CANCEL" && req.target.isDraft) return; // discarding a draft is allowed
      req.reject(405, text("ITEM_NOT_CREATED_OR_DELETED", req.locale));
    });

    // Changing and saving a requisition needs the role Purchaser (architecture section 7)
    this.before(["EDIT", "SAVE"], Items, (req) => {
      if (!req.user.is("Purchaser")) req.reject(403, text("ITEM_ONLY_PURCHASER", req.locale));
    });

    // The check runs when the item is opened for editing and when one of its inputs changes (4.3)
    const keyOf = (req) => {
      const p = req.params?.at(-1) ?? {};
      return { requisitionNumber: p.requisitionNumber ?? req.data.requisitionNumber, itemNumber: Number(p.itemNumber ?? req.data.itemNumber) };
    };
    // The draft that Edit and draftPrepare return is shown without a further read: it carries the
    // warning and the other texts of the item, or the warning above the content would be emptied
    // (S9 visual review)
    const fillDraft = async (result, req) => {
      if (!result?.requisitionNumber) return;
      const draft = await SELECT.one.from(Items.drafts).where({ requisitionNumber: result.requisitionNumber, itemNumber: result.itemNumber });
      if (!draft) return;
      Object.assign(result, { status_code: draft.status_code, criticality: draft.criticality, checkedAt: draft.checkedAt, exceptionTarget: draft.exceptionTarget, readinessScope: draft.readinessScope });
      await addItemTexts(result, req);
    };
    this.after("EDIT", Items, async (result, req) => {
      if (!result?.requisitionNumber) return;
      await determineItem(result, { draft: true });
      await fillDraft(result, req);
    });
    this.after("draftPrepare", Items.drafts, fillDraft);
    this.after("UPDATE", Items.drafts, async (_, req) => {
      const key = keyOf(req);
      if (key.requisitionNumber) await determineItem(key, { draft: true });
    });

    // Supplier or material group changed in the draft: the justification entered for the earlier
    // result no longer applies and is cleared (S9-09, D-053)
    this.before("UPDATE", Items.drafts, (req) => {
      if ("supplier_supplierNumber" in req.data || "materialGroup_code" in req.data) req.data.justification = null;
    });

    // Save (architecture 4.3, D-050, D-051). A check result never produces a message of type error.
    this.before("SAVE", Items, async (req) => {
      const key = keyOf(req);
      const before = await SELECT.one.from(`${DB}.PurchaseRequisitionItems`).where(key);
      const result = await determineItem(key, { draft: true });
      const draft = await SELECT.one.from(Items.drafts).where(key);
      req._check = { key, before, result, draft };
      // Gap without justification: refused with warning severity at the field; the draft is kept (D-050)
      if (result?.status === "GAP" && !String(draft?.justification ?? "").trim()) {
        // The target names the binding parameter of the action, so that the field shows the warning
        return req.reject({ status: 400, message: text("JUSTIFICATION_NEEDED", req.locale), target: "in/justification", numericSeverity: 3 });
      }
      // Pending requests only: the strict save asks to continue with reference to them (D-051, C7);
      // the repeated save without strict handling is the confirmation
      if (result?.status === "EXCEPTION_PENDING" && /handling=strict/.test(req.headers?.prefer ?? "")) {
        const requests = pendingRequests(result).join(", ");
        const message = text("CONFIRM_PENDING", req.locale, [requests]);
        // In a $batch, the request's own response is the one of the change set; req.http is the envelope
        const res = req._?.res ?? req.http?.res;
        if (res && !res.headersSent) res.setHeader("Preference-Applied", "handling=strict");
        return req.reject({ status: 412, message, numericSeverity: 3, details: [{ message, numericSeverity: 3 }] });
      }
    });
    this.after("SAVE", Items, async (saved, req) => {
      const { key, before, result, draft } = req._check ?? {};
      if (!key) return saved;
      const now = new Date();
      const objectKey = `${key.requisitionNumber}/${key.itemNumber}`;
      const person = personOf(req.user);
      const entry = (event, detail = null, who = person) => ({
        ID: cds.utils.uuid(),
        objectType: "RequisitionItem",
        objectKey,
        time: now.toISOString(),
        person: who,
        event_code: event,
        detail,
      });
      const history = [];
      if (result && (before?.status_code !== result.status || before?.ruleVersion !== result.ruleVersion || result.status === "NOT_CHECKED")) {
        history.push(entry("CHECK_RUN", [result.status, result.ruleVersion ?? "", result.reason ?? ""].join("|"), "System"));
      }
      if (result?.reason === "CHECK_FAILED") history.push(entry("CHECK_FAILED", result.failure ?? null, "System"));
      if (["GAP", "EXCEPTION_PENDING"].includes(result?.status)) history.push(entry("WARNING_SHOWN", result.status, "System"));

      // A changed supplier or material group: earlier justifications no longer apply (S9-09)
      const changed = before && (before.supplier_supplierNumber !== draft?.supplier_supplierNumber || before.materialGroup_code !== draft?.materialGroup_code);
      if (changed) {
        const applying = await SELECT.from(`${DB}.RequisitionJustifications`).where({ ...key, stillApplies: true });
        if (applying.length) {
          await UPDATE(`${DB}.RequisitionJustifications`).set({ stillApplies: false }).where({ ...key, stillApplies: true });
          history.push(entry("JUSTIFICATION_NO_LONGER_APPLIES", applying.map((j) => j.text ?? j.request_requestNumber).join(" | "), "System"));
        }
      }

      // The justification, or the reference to the pending request: recorded, never an exception (4.3)
      const record = (fields) => ({
        ID: cds.utils.uuid(),
        ...key,
        user: person,
        time: now.toISOString(),
        status_code: result.status,
        ruleVersion: result.ruleVersion,
        stillApplies: true,
        ...fields,
      });
      let notice = null;
      if (result?.status === "GAP") {
        const textNow = String(draft.justification).trim();
        const same = await SELECT.one.from(`${DB}.RequisitionJustifications`).where({ ...key, stillApplies: true, text: textNow });
        if (!same) {
          await INSERT.into(`${DB}.RequisitionJustifications`).entries(record({ text: textNow }));
          history.push(entry("JUSTIFICATION_RECORDED", textNow));
        }
        notice = text("SAVED_JUSTIFIED", req.locale);
      } else if (result?.status === "EXCEPTION_PENDING") {
        const requests = pendingRequests(result);
        const same = await SELECT.one.from(`${DB}.RequisitionJustifications`).where({ ...key, stillApplies: true, request_requestNumber: requests[0] });
        if (!same) {
          await INSERT.into(`${DB}.RequisitionJustifications`).entries(record({ request_requestNumber: requests[0], text: null }));
          history.push(entry("JUSTIFICATION_RECORDED", requests.join(", ")));
        }
        notice = text("SAVED_REFERENCE", req.locale, [requests.join(", ")]);
      }
      history.push(entry("SAVED"));
      await INSERT.into(`${DB}.HistoryEntries`).entries(history);
      await UPDATE(`${DB}.PurchaseRequisitionItems`).set({ savedAt: now.toISOString() }).where(key);
      req.notify(notice ?? text("SAVED", req.locale));
      return saved;
    });

    // Seeded texts written by people, in the language of the request (S12-02, D-064)
    this.after("READ", "*", (rows, req) => localizeRows(rows, req.locale));

    return super.init();
  }
}
