// Reads the input of the readiness check from the database, calls the check and stores its result
// (decision D-034): the status per scope and product group, the coverage of a scope, and the status
// of a requisition item. This is the only place that writes these values; the values themselves
// come from check.js. The service recomputes them before every read, so they always follow the
// rules, the questionnaires, the register and the date.
import cds from "@sap/cds";
import { check, coverage } from "./check.js";
import { REQUESTABLE, closeCompleted, markDueForReview } from "./register.js";

const DB = "ws.procurement";

/** Local calendar date of `time` as YYYY-MM-DD. */
export function localDate(time) {
  const d = new Date(time.getTime() - time.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

/** The rule base of the active version, or of the version named, in the shape the check takes. */
export async function ruleBase(named = null) {
  const { SELECT } = cds.ql;
  const active = named
    ? await SELECT.one.from(`${DB}.RuleVersions`).where({ version: named })
    : await SELECT.one.from(`${DB}.RuleVersions`).where({ state_code: "ACTIVE" });
  const workbookGroups = (await SELECT.from(`${DB}.ProductGroups`).where({ inWorkbook: true })).map((g) => g.code);
  if (!active) return { ruleVersion: null, rules: [], tabs: [], workbookGroups };
  const version = active.version;
  const requirements = new Map((await SELECT.from(`${DB}.Requirements`)).map((r) => [r.code, r.owningFunction_code]));
  const tabFunctions = new Map((await SELECT.from(`${DB}.WorkbookTabs`)).map((t) => [t.code, t.function_code]));
  const proposals = await SELECT.from(`${DB}.RuleProposals`).where({ ruleVersion_version: version });
  const rows = await SELECT.from(`${DB}.QualificationRules`).where({ ruleVersion_version: version });
  const rules = rows.map((r) => {
    const p = proposals.find((x) => x.tab_code === r.tab_code && x.workbookRow === r.workbookRow);
    return {
      tab: r.tab_code,
      row: r.workbookRow,
      productGroup: r.productGroup_code ?? null,
      operatingCompany: r.operatingCompany_code ?? null,
      country: r.country ?? null,
      requirement: r.requirement_code,
      function: requirements.get(r.requirement_code),
      flag: r.flag_code,
      conditionType: r.conditionType_code ?? "none",
      conditionValue: r.conditionValue ?? null,
      proposal: p ? { state: p.state_code, finalConditionType: p.finalConditionType_code, finalConditionValue: p.finalConditionValue } : null,
    };
  });
  const tabs = (await SELECT.from(`${DB}.TabReviews`).where({ ruleVersion_version: version })).map((t) => ({
    tab: t.tab_code,
    function: tabFunctions.get(t.tab_code),
    state: t.state_code,
  }));
  return { ruleVersion: version, rules, tabs, workbookGroups };
}

/** The supplier's data in SAP Ariba SLP (simulated) and in the register, for one operating company. */
async function supplierData(supplierNumber, operatingCompany) {
  const { SELECT } = cds.ql;
  if (!supplierNumber) return { questionnaires: null, requests: [] };
  const questionnaires = (await SELECT.from(`${DB}.SupplierQuestionnaires`).where({ supplier_supplierNumber: supplierNumber })).map((q) => ({
    requirement: q.requirement_code,
    state: q.state_code,
    stateSince: q.stateSince ?? null,
    validTo: q.validTo ?? null,
  }));
  const requests = (
    await SELECT.from(`${DB}.ExceptionRequests`).where({ supplier_supplierNumber: supplierNumber, operatingCompany_code: operatingCompany })
  ).map((r) => ({
    requestNumber: r.requestNumber,
    productGroup: r.productGroup_code,
    requirement: r.requirement_code,
    state: r.state_code,
    reviewDate: r.reviewDate ?? null,
    requestedAt: r.requestedAt,
  }));
  return { questionnaires, requests };
}

async function operatingCompanyOf(code) {
  const oc = await cds.ql.SELECT.one.from(`${DB}.OperatingCompanies`).where({ code });
  return { code, country: oc?.country ?? null };
}

/**
 * Runs the check for a supplier (or a look-up without one), an operating company and product
 * groups, with the data of a requisition item if given. Reads, writes nothing.
 */
export async function run({ supplier, operatingCompany, productGroups, item = null, now = new Date(), base = null }) {
  const rb = base ?? (await ruleBase());
  const data = await supplierData(supplier, operatingCompany);
  return check({
    productGroups,
    workbookGroups: rb.workbookGroups,
    operatingCompany: await operatingCompanyOf(operatingCompany),
    rules: rb.rules,
    tabs: rb.tabs,
    ruleVersion: rb.ruleVersion,
    questionnaires: data.questionnaires,
    requests: data.requests,
    today: localDate(now),
    item,
  });
}

/**
 * The rows of ScopeRequirements for the result of one scope (D-043). `context` gives the supplier,
 * the operating company and the latest request per product group and requirement.
 */
export function requirementRows(ID, result, context = {}) {
  const lookup = result.lookup;
  const latest = context.latest ?? new Map();
  const common = { supplierNumber: context.supplier ?? null, operatingCompany_code: context.operatingCompany ?? null };
  const rows = [];
  let order = 0;
  for (const g of result.groups) {
    for (const r of g.requirements) {
      const actions = r.nextActions ?? [];
      rows.push({
        scope_ID: ID,
        productGroup_code: g.productGroup,
        requirement_code: r.requirement,
        conditional: false,
        isLookup: lookup,
        sortOrder: order++,
        ruleVersion: result.ruleVersion,
        tab_code: r.tab,
        workbookRow: r.row,
        function_code: r.function,
        conditionType_code: r.because?.conditionType ?? "none",
        conditionValue: r.because?.conditionValue ?? null,
        questionnaireState_code: r.questionnaireState,
        stateSince: r.stateSince,
        validTo: r.validTo,
        state_code: r.state,
        criticality: r.criticality,
        request_requestNumber: r.request?.requestNumber ?? null,
        lastRequest_requestNumber: latest.get(`${g.productGroup}/${r.requirement}`) ?? null,
        ...common,
        nextActions: actions.join(","),
        slpActionHidden: lookup || !actions.some((a) => a === "SEND_QUESTIONNAIRE" || a === "OPEN_IN_SLP"),
      });
    }
    for (const r of g.conditional) {
      rows.push({
        scope_ID: ID,
        productGroup_code: g.productGroup,
        requirement_code: r.requirement,
        conditional: true,
        isLookup: lookup,
        sortOrder: order++,
        ruleVersion: result.ruleVersion,
        tab_code: r.tab,
        workbookRow: r.row,
        function_code: r.function,
        conditionType_code: r.conditionType,
        conditionValue: r.conditionValue,
        ...common,
        nextActions: "",
        slpActionHidden: true,
      });
    }
  }
  return rows;
}

function historyEntry(ID, time, detail) {
  return { ID: cds.utils.uuid(), objectType: "SupplierScope", objectKey: ID, time, person: "System", event_code: "CHECK_RUN", detail };
}

/**
 * Checks one scope and stores the status of its product groups, the state of each requirement and
 * the coverage. When the status of a product group differs from the stored one, the history gets
 * an entry "check run" by "System" (architecture 4.1).
 */
export async function determineScope(ID, { now = new Date(), base = null } = {}) {
  const { SELECT, UPDATE, DELETE, INSERT } = cds.ql;
  const scope = await SELECT.one.from(`${DB}.SupplierScopes`).where({ ID });
  if (!scope) return null;
  const groups = await SELECT.from(`${DB}.ScopeProductGroups`).where({ scope_ID: ID });
  const supplier = scope.supplier_supplierNumber;
  if (supplier) await markDueForReview(supplier, scope.operatingCompany_code, localDate(now));
  const result = await run({
    supplier: scope.supplier_supplierNumber,
    operatingCompany: scope.operatingCompany_code,
    productGroups: groups.map((g) => g.productGroup_code),
    now,
    base,
  });
  const lookup = !supplier;
  result.lookup = lookup;
  if (!lookup) await closeCompleted(supplier, scope.operatingCompany_code, result, now);
  const before = new Map(groups.map((g) => [g.productGroup_code, g.status_code]));
  const changed = result.groups.some((g) => before.get(g.productGroup) != null && before.get(g.productGroup) !== g.status);
  for (const g of result.groups) {
    await UPDATE(`${DB}.ScopeProductGroups`)
      .set({ status_code: g.status, criticality: g.criticality, reason: g.status === "NOT_CHECKED" ? g.reason : null })
      .where({ scope_ID: ID, productGroup_code: g.productGroup });
  }
  await DELETE.from(`${DB}.ScopeRequirements`).where({ scope_ID: ID });
  const latest = new Map();
  if (!lookup) {
    const requests = await SELECT.from(`${DB}.ExceptionRequests`)
      .columns("requestNumber", "productGroup_code", "requirement_code", "requestedAt")
      .where({ supplier_supplierNumber: supplier, operatingCompany_code: scope.operatingCompany_code })
      .orderBy("requestedAt");
    for (const r of requests) latest.set(`${r.productGroup_code}/${r.requirement_code}`, r.requestNumber);
  }
  const rows = requirementRows(ID, result, { supplier, operatingCompany: scope.operatingCompany_code, latest });
  if (rows.length) await INSERT.into(`${DB}.ScopeRequirements`).entries(rows);
  const c = coverage(result.groups);
  await UPDATE(`${DB}.SupplierScopes`)
    .set({
      isLookup: lookup,
      isNotLookup: !lookup,
      coveredCount: c.covered,
      groupCount: c.total,
      coverageCriticality: lookup ? null : c.criticality,
      hasGroupNotCovered: lookup ? null : result.groups.some((g) => g.status === "GAP" || g.status === "EXCEPTION_PENDING"),
      ruleVersion: result.ruleVersion,
      checkedAt: now.toISOString(),
    })
    .where({ ID });
  if (changed && !lookup) {
    const detail = `${[...result.groups].sort((a, b) => (a.productGroup < b.productGroup ? -1 : 1)).map((g) => `${g.productGroup}:${g.status}`).join(",")}|${result.ruleVersion}`;
    await INSERT.into(`${DB}.HistoryEntries`).entries(historyEntry(ID, now.toISOString(), detail));
  }
  return result;
}

function itemTable(draft) {
  return draft ? cds.entities("ReadinessService").PurchaseRequisitionItems.drafts : `${DB}.PurchaseRequisitionItems`;
}

/** Time limit of the check of a requisition item, in milliseconds (architecture 4.3; setting `readinessCheck.timeLimitMs`) */
export function timeLimitMs() {
  return Number(cds.env.readinessCheck?.timeLimitMs ?? 2000);
}

/**
 * The check of one requisition item, from its own data. Null for an item without a supplier.
 * When the check throws or exceeds its time limit, the result is "Not checked" with the reason
 * CHECK_FAILED: the requisition is never held up by the check (architecture 4.3).
 */
export async function checkItem(row, { now = new Date(), base = null, timeLimit = timeLimitMs() } = {}) {
  if (!row?.supplier_supplierNumber || !row.materialGroup_code) return null;
  const started = performance.now();
  let timer;
  try {
    const checking = run({
      supplier: row.supplier_supplierNumber,
      operatingCompany: row.operatingCompany_code,
      productGroups: [row.materialGroup_code],
      item: { kind: row.itemKind_code, performedOnSite: !!row.performedOnSite, value: Number(row.value ?? 0) },
      now,
      base,
    });
    const limit = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error(`the check exceeded its time limit of ${timeLimit} ms`)), timeLimit);
    });
    const result = await Promise.race([checking, limit]);
    if (performance.now() - started > timeLimit) throw new Error(`the check exceeded its time limit of ${timeLimit} ms`);
    return { ruleVersion: result.ruleVersion, functionsCovered: result.functionsCovered, functionsNotCovered: result.functionsNotCovered, ...result.groups[0] };
  } catch (error) {
    return {
      ruleVersion: base?.ruleVersion ?? null,
      functionsCovered: [],
      functionsNotCovered: [],
      productGroup: row.materialGroup_code,
      status: "NOT_CHECKED",
      criticality: 0,
      reason: "CHECK_FAILED",
      failure: error.message,
      requirements: [],
      conditional: [],
    };
  } finally {
    clearTimeout(timer);
  }
}

/** The scope of the item's supplier for its operating company, if there is one (D-052) */
async function scopeOfItem(row) {
  if (!row?.supplier_supplierNumber) return null;
  return cds.ql.SELECT.one
    .from(`${DB}.SupplierScopes`)
    .columns("ID")
    .where({ supplier_supplierNumber: row.supplier_supplierNumber, operatingCompany_code: row.operatingCompany_code });
}

/** The first requirement in the order of the warning that has no open request (D-052) */
export function exceptionTargetOf(result) {
  return result?.requirements?.find((r) => REQUESTABLE.includes(r.state))?.requirement ?? null;
}

/** Checks one requisition item (its draft with `draft: true`) and stores the status. */
export async function determineItem({ requisitionNumber, itemNumber }, { draft = false, now = new Date(), base = null } = {}) {
  const { SELECT, UPDATE } = cds.ql;
  const table = itemTable(draft);
  const row = await SELECT.one.from(table).where({ requisitionNumber, itemNumber });
  if (!row) return null;
  const result = await checkItem(row, { now, base });
  // Scope and the target of "Request Exception" follow every check (D-052)
  const scope = await scopeOfItem(row);
  await UPDATE(table)
    .set({
      status_code: result?.status ?? null,
      criticality: result?.criticality ?? null,
      ruleVersion: result?.ruleVersion ?? null,
      checkedAt: result ? now.toISOString() : null,
      checkFailed: result?.reason === "CHECK_FAILED",
      readinessScope: scope?.ID ?? null,
      exceptionTarget: exceptionTargetOf(result),
    })
    .where({ requisitionNumber, itemNumber });
  return result;
}

/** Checks every scope. */
export async function determineScopes(now = new Date()) {
  const base = await ruleBase();
  for (const { ID } of await cds.ql.SELECT.from(`${DB}.SupplierScopes`).columns("ID")) await determineScope(ID, { now, base });
}

/** Checks every saved requisition item. */
export async function determineItems(now = new Date()) {
  const base = await ruleBase();
  for (const key of await cds.ql.SELECT.from(`${DB}.PurchaseRequisitionItems`).columns("requisitionNumber", "itemNumber")) {
    await determineItem(key, { now, base });
  }
}

/** Checks everything, for example after the seed data is loaded. */
export async function determineAll(now = new Date()) {
  await determineScopes(now);
  await determineItems(now);
}
