// Loads the dated seed data of db/seed/data.js into the database, with every date
// computed from the moment the service starts. Called once after the in-memory database
// has been deployed (srv/server.js). The undated seed data comes from db/data/*.csv.
import cds from "@sap/cds";
import {
  exceptionRequests,
  ordersWithWarningAtCreation,
  purchaseOrders,
  ruleVersions,
  supplierProductGroups,
  supplierQualifications,
} from "./data.js";

const NS = "ws.procurement";
const DAY = 24 * 60 * 60 * 1000;

/** Time `days` days before `start`, at the given hour and minute (local time of the service). */
function at(start, days, hour = 9, minute = 0) {
  const d = new Date(start.getTime() - days * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Calendar date `days` days before `start`, as YYYY-MM-DD. */
function date(start, days) {
  return at(start, days, 12).slice(0, 10);
}

export async function loadSeed(start = new Date()) {
  const { INSERT } = cds.ql;

  await INSERT.into(`${NS}.RuleVersions`).entries(
    ruleVersions.map((v) => ({
      version: v.version,
      importedAt: at(start, v.importedDaysAgo, 10, 15),
      importedBy: v.importedBy,
      active: v.active,
    })),
  );

  await INSERT.into(`${NS}.SupplierQualifications`).entries(
    supplierQualifications.map(([supplier, requirement, state, sinceDaysAgo, validToDaysAgo]) => ({
      supplier_supplierNumber: supplier,
      requirement_code: requirement,
      state_code: state,
      stateSince: date(start, sinceDaysAgo),
      validTo: validToDaysAgo === undefined ? null : date(start, validToDaysAgo),
    })),
  );

  await INSERT.into(`${NS}.SupplierProductGroups`).entries(
    supplierProductGroups.map(([supplier, group, sinceDaysAgo]) => ({
      supplier_supplierNumber: supplier,
      productGroup_code: group,
      qualifiedSince: date(start, sinceDaysAgo),
    })),
  );

  const history = [];
  const addHistory = (order, time, person, event, detail = null) =>
    history.push({
      ID: cds.utils.uuid(),
      objectType: "PurchaseOrder",
      objectKey: order,
      time,
      person,
      event_code: event,
      detail,
    });

  const warned = new Set(ordersWithWarningAtCreation);
  const orders = [];
  const items = [];
  for (const po of purchaseOrders) {
    const created = at(start, po.daysAgo, 8 + (Number(po.orderNumber.slice(-2)) % 8), 10 + (Number(po.orderNumber.slice(-1)) * 4));
    let netValue = 0;
    po.items.forEach(([shortText, group, quantity, unit, netPrice], i) => {
      netValue += quantity * netPrice;
      items.push({
        order_orderNumber: po.orderNumber,
        itemNumber: (i + 1) * 10,
        shortText,
        productGroup_code: group,
        quantity,
        unit,
        netPrice,
      });
    });
    orders.push({
      orderNumber: po.orderNumber,
      supplier_supplierNumber: po.supplier,
      purchasingGroup: po.group,
      orderDate: date(start, po.daysAgo),
      netValue: Math.round(netValue * 100) / 100,
      currency_code: "EUR",
      createdBy: po.createdBy,
      savedAt: created,
    });
    addHistory(po.orderNumber, created, "System", "CHECK_RUN");
    if (warned.has(po.orderNumber)) addHistory(po.orderNumber, created, "System", "WARNING_ISSUED");
  }

  const order = Object.fromEntries(purchaseOrders.map((po) => [po.orderNumber, po]));
  const requests = exceptionRequests.map((r) => {
    const po = order[r.order];
    const requestedAt = at(start, r.requestedDaysAgo, 10, 30);
    const decidedAt = r.decidedDaysAgo === undefined ? null : at(start, r.decidedDaysAgo, 14, 45);
    addHistory(r.order, requestedAt, r.requestedBy, "EXCEPTION_REQUESTED", r.requestNumber);
    if (r.status === "CONFIRMED") addHistory(r.order, decidedAt, r.decidedBy, "EXCEPTION_CONFIRMED", r.requestNumber);
    if (r.status === "REJECTED") addHistory(r.order, decidedAt, r.decidedBy, "EXCEPTION_REJECTED", r.requestNumber);
    return {
      requestNumber: r.requestNumber,
      order_orderNumber: r.order,
      requirement_code: r.requirement,
      supplier_supplierNumber: po.supplier,
      productGroup_code: po.items[0][1],
      function_code: r.function,
      requestedBy: r.requestedBy,
      requestedAt,
      justification: r.justification,
      validity_code: "THIS_ORDER",
      status_code: r.status,
      decidedBy: r.decidedBy ?? null,
      decidedAt,
      condition: r.condition ?? null,
      reasonOfRejection: r.reasonOfRejection ?? null,
    };
  });

  // 4500018727 carries the full sequence (DATA-SPEC section 4): check, warning, explanation,
  // request, save, confirmation, check. Check, warning, request and confirmation are added above.
  const full = requests.find((r) => r.order_orderNumber === "4500018727");
  const explainedAt = new Date(new Date(full.requestedAt).getTime() - 10 * 60 * 1000).toISOString();
  const savedAt = new Date(new Date(full.requestedAt).getTime() + 5 * 60 * 1000).toISOString();
  const recheckAt = new Date(new Date(full.decidedAt).getTime() + 60 * 1000).toISOString();
  addHistory("4500018727", explainedAt, "Anna Becker", "EXPLANATION_GIVEN");
  addHistory("4500018727", savedAt, "Anna Becker", "ORDER_SAVED");
  addHistory("4500018727", recheckAt, "System", "CHECK_RUN");
  orders.find((o) => o.orderNumber === "4500018727").savedAt = savedAt;

  await INSERT.into(`${NS}.PurchaseOrders`).entries(orders);
  await INSERT.into(`${NS}.PurchaseOrderItems`).entries(items);
  await INSERT.into(`${NS}.ExceptionRequests`).entries(requests);
  await INSERT.into(`${NS}.HistoryEntries`).entries(history);
}
