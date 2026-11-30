// Reads the input of the readiness check from the database, calls the check and writes its result
// to ReadinessResults and to the summary fields of the order (decision D-022). This is the only
// place that writes readiness values; the values themselves come from check.js.
import cds from "@sap/cds";
import { check } from "./check.js";

const DB = "ws.procurement";

/** Local calendar date of `time` as YYYY-MM-DD. */
function localDate(time) {
  const d = new Date(time.getTime() - time.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

function tables(draft) {
  const S = cds.entities("ReadinessService");
  return draft
    ? { Orders: S.PurchaseOrders.drafts, Items: S.PurchaseOrderItems.drafts, Results: S.ReadinessResults.drafts }
    : { Orders: `${DB}.PurchaseOrders`, Items: `${DB}.PurchaseOrderItems`, Results: `${DB}.ReadinessResults` };
}

/** The input of the check for one order: active rules, the supplier's states, the order's requests. */
async function inputOf(order, items, now) {
  const { SELECT } = cds.ql;
  const active = await SELECT.one.from(`${DB}.RuleVersions`).where({ active: true });
  const rules = active
    ? await SELECT.from(`${DB}.QualificationRules`).where({ ruleVersion_version: active.version }).orderBy("workbookRow")
    : [];
  const qualifications = await SELECT.from(`${DB}.SupplierQualifications`).where({
    supplier_supplierNumber: order.supplier_supplierNumber,
  });
  const exceptions = await SELECT.from(`${DB}.ExceptionRequests`).where({ order_orderNumber: order.orderNumber });
  return {
    productGroups: items.map((i) => i.productGroup_code),
    rules: rules.map((r) => ({
      productGroup: r.productGroup_code,
      requirement: r.requirement_code,
      ruleVersion: r.ruleVersion_version,
      workbookRow: r.workbookRow,
    })),
    qualifications: qualifications.map((q) => ({
      requirement: q.requirement_code,
      state: q.state_code,
      stateSince: q.stateSince,
      validTo: q.validTo,
    })),
    exceptions: exceptions.map((e) => ({
      requirement: e.requirement_code,
      status: e.status_code,
      requestedAt: e.requestedAt,
      requestNumber: e.requestNumber,
    })),
    asOf: localDate(now),
    ruleVersion: active?.version ?? null,
  };
}

/**
 * Determines the readiness of one order (its draft with `draft: true`) and stores the result.
 * Returns the summary of the check.
 */
export async function determine(orderNumber, { draft = false, now = new Date() } = {}) {
  const { SELECT, INSERT, UPDATE, DELETE } = cds.ql;
  const { Orders, Items, Results } = tables(draft);
  const order = await SELECT.one.from(Orders).where({ orderNumber });
  if (!order) return null;
  const items = await SELECT.from(Items).where({ order_orderNumber: orderNumber }).orderBy("itemNumber");
  const { ruleVersion, ...input } = await inputOf(order, items, now);
  const { results, summary } = check(input);

  const draftColumns = draft
    ? { DraftAdministrativeData_DraftUUID: order.DraftAdministrativeData_DraftUUID, IsActiveEntity: false, HasActiveEntity: false, HasDraftEntity: false }
    : {};
  await DELETE.from(Results).where({ order_orderNumber: orderNumber });
  if (results.length) {
    await INSERT.into(Results).entries(
      results.map((r) => ({
        order_orderNumber: orderNumber,
        requirement_code: r.requirement,
        productGroup_code: r.productGroup,
        ruleVersion: r.ruleVersion,
        workbookRow: r.workbookRow,
        slpState_code: r.state,
        stateSince: r.stateSince,
        validTo: r.validTo,
        daysInState: r.daysInState,
        result_code: r.result,
        isGap: r.isGap,
        criticality: r.criticality,
        exceptionState_code: r.exception,
        exceptionRequest_requestNumber: r.exceptionRequest,
        ...draftColumns,
      })),
    );
  }
  await UPDATE(Orders)
    .set({
      productGroup_code: items[0]?.productGroup_code ?? null,
      readinessStatus_code: summary.status,
      openGapCount: summary.openGaps,
      requirementCount: summary.requirements,
      readinessCriticality: summary.criticality,
      readinessRuleVersion: ruleVersion,
      readinessDataAt: now.toISOString(),
    })
    .where({ orderNumber });
  return summary;
}

/** Determines the readiness of every saved order, for example after the seed data is loaded. */
export async function determineAll(now = new Date()) {
  const orders = await cds.ql.SELECT.from(`${DB}.PurchaseOrders`).columns("orderNumber");
  for (const { orderNumber } of orders) await determine(orderNumber, { now });
}
