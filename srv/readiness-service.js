import cds from "@sap/cds";
import { State } from "./readiness/check.js";
import { checkItem, determineItem, determineScopes, ruleBase } from "./readiness/store.js";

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
  return new Intl.NumberFormat(locale || "en", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Number(value));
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
    const { SupplierScopes, ScopeProductGroups, PurchaseRequisitionItems, HistoryEntries } = this.entities;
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
    this.before("READ", [SupplierScopes, ScopeProductGroups], () => determineScopes(new Date()));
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

    // "1 of 2" and the status of each product group in words
    this.after("READ", SupplierScopes, async (rows, req) => {
      const wantsCoverage = wanted(req, "coverageText");
      const wantsGroups = wanted(req, "groupStatusText");
      if (!wantsCoverage && !wantsGroups) return;
      for (const r of [rows].flat().filter(Boolean)) {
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
