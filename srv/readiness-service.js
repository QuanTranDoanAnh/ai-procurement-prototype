import cds from "@sap/cds";
import { State } from "./readiness/check.js";
import { checkItem, determineItem, determineScope, determineScopes, ruleBase, run } from "./readiness/store.js";

const DB = "ws.procurement";
const { SELECT, INSERT, UPDATE } = cds.ql;
// Without a language in the request, the default texts (English) are used
const text = (key, locale, args) => cds.i18n.messages.at(key, locale ?? "", args);

/** Names of the codes `codes` of a code list (or of Requirements) in the language `locale`. */
async function names(entity, codes, locale) {
  const wanted = [...new Set(codes.filter(Boolean))];
  if (!wanted.length) return new Map();
  const base = await SELECT.from(`${DB}.${entity}`).columns("code", "name").where({ code: { in: wanted } });
  const local = locale ? await SELECT.from(`${DB}.${entity}.texts`).columns("code", "name").where({ code: { in: wanted }, locale }) : [];
  return new Map(wanted.map((c) => [c, local.find((t) => t.code === c)?.name ?? base.find((b) => b.code === c)?.name ?? c]));
}

/** "EUR 50,000" in the language of the request. */
function money(value, locale) {
  return new Intl.NumberFormat(locale || "en", { style: "currency", currency: "EUR", currencyDisplay: "code", maximumFractionDigits: 0 })
    .format(Number(value))
    .replace(/ /g, " ");
}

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
async function warningText(result, locale) {
  if (!result || !["GAP", "EXCEPTION_PENDING"].includes(result.status)) return null;
  const open = result.requirements.filter((r) => r.state !== State.Complete && r.state !== State.ExceptionConfirmed);
  const reqNames = await names("Requirements", open.map((r) => r.requirement), locale);
  const stateNames = await names("RequirementStates", open.map((r) => r.state), locale);
  const group = (await names("ProductGroups", [result.productGroup], locale)).get(result.productGroup);
  const list = open
    .map((r) => {
      const details = [stateNames.get(r.state), r.request?.requestNumber, because(r, locale)].filter(Boolean).join(", ");
      return `${reqNames.get(r.requirement)} (${details})`;
    })
    .join("; ");
  const key = open.length === 1 ? "WARNING_ONE" : "WARNING_MANY";
  return text(key, locale, [group, open.length, result.requirements.length, list]);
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

async function reasonText(result, locale) {
  if (result?.status !== "NOT_CHECKED") return null;
  const group = (await names("ProductGroups", [result.productGroup], locale)).get(result.productGroup);
  return text("NOT_CHECKED_NO_RULE", locale, [group, result.ruleVersion]);
}

/** A date (YYYY-MM-DD) in the medium format of the language of the request. */
function day(value, locale) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale || "en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

/** A country code in the language of the request ("Germany", "Deutschland"). */
function country(code, locale) {
  return code ? new Intl.DisplayNames([locale || "en"], { type: "region" }).of(code) : "";
}

/** "HSE tab, row 214" */
async function sourceText(tab, row, locale) {
  const tabName = (await names("WorkbookTabs", [tab], locale)).get(tab);
  return text("SOURCE", locale, [tabName, row]);
}

/** What SAP Ariba SLP holds for a requirement, in words (architecture 3.2). */
function slpStateText(row, locale) {
  if (row.isLookup) return text("SLP_NONE", locale);
  switch (row.questionnaireState_code) {
    case "SENT":
      return text("SLP_SENT", locale, [day(row.stateSince, locale)]);
    case "IN_APPROVAL":
      return text("SLP_IN_APPROVAL", locale, [day(row.stateSince, locale)]);
    case "REGISTERED":
      return text("SLP_REGISTERED", locale, [day(row.stateSince, locale)]);
    case "APPROVED":
      return row.state_code === "EXPIRED"
        ? text("SLP_EXPIRED", locale, [day(row.validTo, locale)])
        : text("SLP_APPROVED", locale, [day(row.validTo, locale)]);
    default:
      return text("SLP_NOT_SENT", locale);
  }
}

/** The condition of a rule in words. */
function conditionText(type, value, locale) {
  switch (type) {
    case "valueAtLeast":
      return text("COND_VALUE", locale, [money(value, locale)]);
    case "serviceOnSite":
      return text("COND_ON_SITE", locale);
    case "countryIs":
      return text("COND_COUNTRY", locale, [country(value, locale)]);
    default:
      return text("COND_NONE", locale);
  }
}

/** The next step, fixed by the state (architecture 3.4). Not AI content. */
function nextStepText(actions, locale) {
  const list = String(actions ?? "").split(",").filter(Boolean);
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
async function explanation(row, locale) {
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
  return local?.text ?? prepared.text;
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
  if (reqs.length === 0) {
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
];

/**
 * Source, state in SAP Ariba SLP, rule and next step in words; the explanation only if one was
 * written for the current state (architecture 4.1).
 */
async function requirementTexts(r, locale) {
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
  r.nextStepText = row.conditional || row.isLookup ? null : nextStepText(row.nextActions, locale);
  r.slpLinkText = row.slpActionHidden ? null : text("SLP_LINK", locale);
  r.explanationText = await explanation(row, locale);
  r.explanationSourceText = r.explanationText ? text("EXPLANATION_SOURCE", locale, [source, row.ruleVersion]) : null;
  return r;
}

/** Detail of a history entry in the language of the request. */
async function historyDetail(row, locale) {
  if (row.detail == null) return null;
  if (row.event_code === "CHECK_RUN") {
    const [statuses, version] = String(row.detail).split("|");
    const pairs = statuses.split(",").map((p) => p.split(":"));
    if (pairs.length === 1 && pairs[0].length === 1) {
      const status = (await names("QualificationStatuses", [pairs[0][0]], locale)).get(pairs[0][0]);
      return text("HISTORY_CHECK_ITEM", locale, [status, version]);
    }
    const groups = await names("ProductGroups", pairs.map((p) => p[0]), locale);
    const statusNames = await names("QualificationStatuses", pairs.map((p) => p[1]), locale);
    const list = pairs.map(([g, s]) => `${groups.get(g)}: ${statusNames.get(s) ?? "-"}`).join(", ");
    return text("HISTORY_CHECK_SCOPE", locale, [list, version]);
  }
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
      for (const r of [rows].flat().filter(Boolean)) await requirementTexts(r, req.locale);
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
      const now = new Date();
      await INSERT.into(`${DB}.ScopeProductGroups`).entries({ scope_ID: ID, productGroup_code: code });
      await INSERT.into(`${DB}.HistoryEntries`).entries({
        ID: cds.utils.uuid(),
        objectType: "SupplierScope",
        objectKey: ID,
        time: now.toISOString(),
        person: person(req),
        event_code: "PRODUCT_GROUP_ADDED",
        detail: code,
      });
      await determineScope(ID, { now });
      return SELECT.one.from(SupplierScopes).where({ ID });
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

    // Warning and reason of a requisition item, from a check of its current data
    const addItemTexts = async (rows, req) => {
      const wantsWarning = wanted(req, "warningText");
      const wantsReason = wanted(req, "reasonText");
      const wantsFunctions = wanted(req, "functionsText");
      if (!wantsWarning && !wantsReason && !wantsFunctions) return;
      const base = await ruleBase();
      for (const r of [rows].flat().filter(Boolean)) {
        const source = isDraft(r, req) ? Items.drafts : `${DB}.PurchaseRequisitionItems`;
        const row = await SELECT.one.from(source).where({ requisitionNumber: r.requisitionNumber, itemNumber: r.itemNumber });
        const result = await checkItem(row, { base });
        if (wantsWarning) r.warningText = await warningText(result, req.locale);
        if (wantsReason) r.reasonText = await reasonText(result, req.locale);
        if (wantsFunctions) r.functionsText = await functionsText(result, req.locale);
      }
    };
    this.after("READ", Items, addItemTexts);
    this.after("READ", Items.drafts, addItemTexts);

    this.after("READ", HistoryEntries, async (rows, req) => {
      if (!wanted(req, "detailText")) return;
      for (const r of [rows].flat().filter(Boolean)) {
        const row = "event_code" in r && "detail" in r ? r : await SELECT.one.from(`${DB}.HistoryEntries`).columns("event_code", "detail").where({ ID: r.ID });
        r.detailText = await historyDetail(row, req.locale);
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
    this.after("EDIT", Items, async (result) => {
      if (result?.requisitionNumber) await determineItem(result, { draft: true });
    });
    this.after("UPDATE", Items.drafts, async (_, req) => {
      const key = keyOf(req);
      if (key.requisitionNumber) await determineItem(key, { draft: true });
    });

    // Save: never refused; with a gap the save returns a warning (D-041). History of the check.
    this.before("SAVE", Items, async (req) => {
      const key = keyOf(req);
      const before = await SELECT.one.from(`${DB}.PurchaseRequisitionItems`).where(key);
      const result = await determineItem(key, { draft: true });
      req._check = { key, before, result };
    });
    this.after("SAVE", Items, async (saved, req) => {
      const { key, before, result } = req._check ?? {};
      if (!key) return saved;
      const now = new Date();
      const objectKey = `${key.requisitionNumber}/${key.itemNumber}`;
      const person = [req.user.attr.firstName, req.user.attr.lastName].filter(Boolean).join(" ") || req.user.id;
      const entry = (event, detail = null, who = person) => ({
        ID: cds.utils.uuid(),
        objectType: "RequisitionItem",
        objectKey,
        time: now.toISOString(),
        person: who,
        event_code: event,
        detail,
      });
      const warns = ["GAP", "EXCEPTION_PENDING"].includes(result?.status);
      const history = [];
      if (result && (before?.status_code !== result.status || before?.ruleVersion !== result.ruleVersion)) {
        history.push(entry("CHECK_RUN", `${result.status}|${result.ruleVersion}`, "System"));
      }
      if (warns) history.push(entry("WARNING_SHOWN", result.status, "System"));
      history.push(entry("SAVED"));
      await INSERT.into(`${DB}.HistoryEntries`).entries(history);
      await UPDATE(`${DB}.PurchaseRequisitionItems`).set({ savedAt: now.toISOString() }).where(key);
      if (warns) {
        req.warn({ message: `${text("SAVED", req.locale)} ${await warningText(result, req.locale)}`, numericSeverity: 3 });
      }
      return saved;
    });

    return super.init();
  }
}
