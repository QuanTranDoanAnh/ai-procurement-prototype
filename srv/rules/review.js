// The rule base after its review (PROTOTYPE-ARCHITECTURE.md, section 4.4): activating a version and
// what follows from it for the exception register (section 4.2, "New rule version"), and the list of
// open items (journeys 14.1). The rule service calls it; the decisions on proposals and the sign-off
// are in srv/rule-service.js.
import cds from "@sap/cds";
import { check } from "../readiness/check.js";
import { REQUEST_CRITICALITY, historyEntry, setCards } from "../readiness/register.js";
import { determineAll, localDate, ruleBase } from "../readiness/store.js";
import { names, text } from "../texts.js";

const DB = "ws.procurement";

/** Requests that a new rule version can supersede: open, and confirmed (also past the review date) */
export const SUPERSEDABLE = ["REQUESTED", "RETURNED", "CONFIRMED", "DUE_FOR_REVIEW"];

/** Requests that wait for someone (architecture 4.4, open items) */
const WAITING = ["REQUESTED", "RETURNED"];

const DAY = 24 * 60 * 60 * 1000;

/** Whole days from `date` (YYYY-MM-DD) to `today` (YYYY-MM-DD) */
function daysBetween(date, today) {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / DAY);
}

/**
 * Whether the rules of `base` can still demand `requirement` for a product group and an operating
 * company. A rule whose condition needs the data of a purchase counts as able to demand it.
 */
export function stillDemanded(base, { productGroup, operatingCompany, requirement }, today) {
  const result = check({
    productGroups: [productGroup],
    workbookGroups: base.workbookGroups,
    operatingCompany,
    rules: base.rules,
    tabs: base.tabs,
    ruleVersion: base.ruleVersion,
    questionnaires: null,
    today,
  });
  const group = result.groups[0];
  // A product group the check cannot evaluate keeps its requests: nobody knows that they are not needed
  if (group.reason === "CHECK_FAILED") return true;
  return group.requirements.some((r) => r.requirement === requirement) || group.conditional.some((r) => r.requirement === requirement);
}

/**
 * Activates a version as a whole (architecture 4.4). The version that was active becomes
 * superseded; requests whose requirement the new version no longer demands become superseded
 * (section 4.2); every scope and requisition item is checked again, so that every result names
 * the new version. The caller has checked who activates and whether the version can be activated.
 */
export async function activate(version, person, now = new Date()) {
  const { SELECT, UPDATE, INSERT } = cds.ql;
  const time = now.toISOString();
  const previous = await SELECT.one.from(`${DB}.RuleVersions`).where({ state_code: "ACTIVE" });
  if (previous) await UPDATE(`${DB}.RuleVersions`).set({ state_code: "SUPERSEDED" }).where({ version: previous.version });
  await UPDATE(`${DB}.RuleVersions`).set({ state_code: "ACTIVE", activatedBy: person, activatedAt: time }).where({ version });
  await INSERT.into(`${DB}.HistoryEntries`).entries({
    ID: cds.utils.uuid(),
    objectType: "RuleVersion",
    objectKey: version,
    time,
    person,
    event_code: "ACTIVATED",
    detail: previous?.version ?? null,
  });
  if (previous) {
    await INSERT.into(`${DB}.HistoryEntries`).entries({
      ID: cds.utils.uuid(),
      objectType: "RuleVersion",
      objectKey: previous.version,
      time,
      person: "System",
      event_code: "SUPERSEDED",
      detail: version,
    });
  }

  const base = await ruleBase(version);
  const today = localDate(now);
  const companies = new Map((await SELECT.from(`${DB}.OperatingCompanies`)).map((o) => [o.code, { code: o.code, country: o.country }]));
  const superseded = [];
  for (const r of await SELECT.from(`${DB}.ExceptionRequests`).where({ state_code: { in: SUPERSEDABLE } })) {
    const demanded = stillDemanded(
      base,
      { productGroup: r.productGroup_code, operatingCompany: companies.get(r.operatingCompany_code), requirement: r.requirement_code },
      today,
    );
    if (demanded) continue;
    await UPDATE(`${DB}.ExceptionRequests`).set({ state_code: "SUPERSEDED" }).where({ requestNumber: r.requestNumber });
    await setCards(r.requestNumber, "DECIDED");
    await INSERT.into(`${DB}.HistoryEntries`).entries(historyEntry(r.requestNumber, time, "System", "SUPERSEDED", version));
    superseded.push(r.requestNumber);
  }
  await determineAll(now);
  return { superseded };
}

/** "EXC-1007 · Supplier, product group, requirement" */
async function requestSubject(r, locale) {
  const supplier = (await cds.ql.SELECT.one.from(`${DB}.Suppliers`).columns("name").where({ supplierNumber: r.supplier_supplierNumber }))?.name;
  const group = (await names("ProductGroups", [r.productGroup_code], locale)).get(r.productGroup_code);
  const requirement = (await names("Requirements", [r.requirement_code], locale)).get(r.requirement_code);
  return text("OPEN_ITEM_REQUEST", locale, [r.requestNumber, supplier ?? r.supplier_supplierNumber, group, requirement]);
}

/**
 * The open items (architecture 4.4), computed from the register, the cards, the directory and the
 * active rules, and stored for the list report (D-055).
 */
export async function openItems(locale, now = new Date()) {
  const { SELECT } = cds.ql;
  const today = localDate(now);
  const items = [];

  // Requests in state requested or returned, with function and age
  const waiting = await SELECT.from(`${DB}.ExceptionRequests`).where({ state_code: { in: WAITING } });
  for (const r of waiting) {
    const since = r.requestedAt ? localDate(new Date(r.requestedAt)) : null;
    items.push({
      ID: `REQ-${r.requestNumber}`,
      kind_code: "REQUEST_WAITING",
      subject: await requestSubject(r, locale),
      function_code: r.function_code,
      operatingCompany_code: r.operatingCompany_code,
      since,
      ageDays: since ? daysBetween(since, today) : null,
      request_requestNumber: r.requestNumber,
      requestState_code: r.state_code,
      criticality: REQUEST_CRITICALITY[r.state_code] ?? 0,
    });
  }

  // Cards of waiting requests that were not delivered
  const numbers = waiting.map((r) => r.requestNumber);
  const cards = numbers.length ? await SELECT.from(`${DB}.DecisionCards`).where({ request_requestNumber: { in: numbers }, delivered: false }) : [];
  for (const c of cards) {
    const r = waiting.find((x) => x.requestNumber === c.request_requestNumber);
    const since = c.sentAt ? localDate(new Date(c.sentAt)) : null;
    items.push({
      ID: `CARD-${c.request_requestNumber}-${c.recipient}`.slice(0, 40),
      kind_code: "CARD_NOT_DELIVERED",
      subject: text("OPEN_ITEM_CARD", locale, [c.recipient, c.request_requestNumber]),
      function_code: r.function_code,
      operatingCompany_code: r.operatingCompany_code,
      since,
      ageDays: since ? daysBetween(since, today) : null,
      request_requestNumber: c.request_requestNumber,
      requestState_code: r.state_code,
      criticality: REQUEST_CRITICALITY[r.state_code] ?? 0,
    });
  }

  // Product groups in use that no rule of the active version covers
  const base = await ruleBase();
  const companies = new Map((await SELECT.from(`${DB}.OperatingCompanies`)).map((o) => [o.code, { code: o.code, country: o.country }]));
  const uses = new Map();
  const use = (group, opco, date) => {
    if (!group || !opco) return;
    const key = `${group}|${opco}`;
    const known = uses.get(key);
    if (!known || (date && date < known)) uses.set(key, date);
  };
  const scopes = await SELECT.from(`${DB}.SupplierScopes`).columns("ID", "operatingCompany_code", "createdAt", "isLookup");
  const scopeGroups = await SELECT.from(`${DB}.ScopeProductGroups`).columns("scope_ID", "productGroup_code");
  for (const g of scopeGroups) {
    const s = scopes.find((x) => x.ID === g.scope_ID);
    if (s && !s.isLookup) use(g.productGroup_code, s.operatingCompany_code, s.createdAt ? localDate(new Date(s.createdAt)) : null);
  }
  for (const i of await SELECT.from(`${DB}.PurchaseRequisitionItems`).columns("materialGroup_code", "operatingCompany_code", "createdOn")) {
    use(i.materialGroup_code, i.operatingCompany_code, i.createdOn ?? null);
  }
  for (const [key, since] of uses) {
    const [group, opco] = key.split("|");
    const result = check({
      productGroups: [group],
      workbookGroups: base.workbookGroups,
      operatingCompany: companies.get(opco),
      rules: base.rules,
      tabs: base.tabs,
      ruleVersion: base.ruleVersion,
      questionnaires: null,
      today,
    });
    if (result.groups[0].reason !== "NO_RULE") continue;
    const groupName = (await names("ProductGroups", [group], locale)).get(group);
    items.push({
      ID: `RULE-${group}-${opco}`,
      kind_code: "NO_RULE",
      subject: text("OPEN_ITEM_NO_RULE", locale, [groupName, base.ruleVersion]),
      function_code: null,
      operatingCompany_code: opco,
      since,
      ageDays: since ? daysBetween(since, today) : null,
      request_requestNumber: null,
      requestState_code: null,
      criticality: null,
    });
  }

  // Functions without a representative for an operating company in the directory
  const directory = await SELECT.from(`${DB}.ApproverDirectory`);
  const functions = (await SELECT.from(`${DB}.Functions`).columns("code")).map((f) => f.code);
  for (const fn of functions) {
    for (const opco of companies.keys()) {
      const entry = directory.find((d) => d.function_code === fn && d.operatingCompany_code === opco);
      if (entry?.representative) continue;
      const [fnName, opcoName] = [(await names("Functions", [fn], locale)).get(fn), (await names("OperatingCompanies", [opco], locale)).get(opco)];
      items.push({
        ID: `DIR-${fn}-${opco}`,
        kind_code: "NO_REPRESENTATIVE",
        subject: text("OPEN_ITEM_NO_REPRESENTATIVE", locale, [fnName, opcoName]),
        function_code: fn,
        operatingCompany_code: opco,
        since: null,
        ageDays: null,
        request_requestNumber: null,
        requestState_code: null,
        criticality: null,
      });
    }
  }
  return items;
}

/** Replaces the stored open items with the current ones (D-055). */
export async function rebuildOpenItems(locale, now = new Date()) {
  const items = await openItems(locale, now);
  await cds.ql.DELETE.from(`${DB}.OpenItems`);
  if (items.length) await cds.ql.INSERT.into(`${DB}.OpenItems`).entries(items);
  return items;
}
