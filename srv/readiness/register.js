// The exception register (PROTOTYPE-ARCHITECTURE.md, section 4.2): who a request goes to, who may
// decide it, its history, and the changes of state that follow from the date and from SAP Ariba SLP
// (simulated). The readiness service and the decision service both use it; no other code writes
// ExceptionRequests or DecisionCards.
import cds from "@sap/cds";

const DB = "ws.procurement";

/** States in which a request is open: at most one per supplier, product group, operating company and requirement */
export const OPEN = ["REQUESTED", "RETURNED"];

/** Requirement states for which a request can be created (architecture 4.2) */
export const REQUESTABLE = ["MISSING", "IN_PROGRESS", "EXPIRED"];

/** Semantic state of a request state (UI standards 6.3); the negative state only for "Rejected" */
export const REQUEST_CRITICALITY = { REQUESTED: 5, RETURNED: 2, CONFIRMED: 3, REJECTED: 1, DUE_FOR_REVIEW: 2, SUPERSEDED: 0, WITHDRAWN: 0, CLOSED: 0 };

/** Display name of the signed-in user, from the mock users in package.json */
export function personOf(user) {
  return [user.attr?.firstName, user.attr?.lastName].filter(Boolean).join(" ") || user.id;
}

/** The entry of the approver directory for a function and an operating company, or null */
export async function directoryEntry(fn, operatingCompany) {
  return (await cds.ql.SELECT.one.from(`${DB}.ApproverDirectory`).where({ function_code: fn, operatingCompany_code: operatingCompany })) ?? null;
}

/** The addressees of a request: representative and deputy of the directory entry */
export function addressees(entry) {
  return [
    [entry?.representative, entry?.representativeUser],
    [entry?.deputy, entry?.deputyUser],
  ]
    .filter(([name]) => name)
    .map(([name, user]) => ({ name, user: user ?? null }));
}

/** The open request for a combination, or null */
export async function openRequest({ supplier, productGroup, operatingCompany, requirement }) {
  return (
    (await cds.ql.SELECT.one.from(`${DB}.ExceptionRequests`).where({
      supplier_supplierNumber: supplier,
      productGroup_code: productGroup,
      operatingCompany_code: operatingCompany,
      requirement_code: requirement,
      state_code: { in: OPEN },
    })) ?? null
  );
}

/** The next request number, EXC-1nnn */
export async function nextRequestNumber() {
  const numbers = (await cds.ql.SELECT.from(`${DB}.ExceptionRequests`).columns("requestNumber")).map((r) => Number(r.requestNumber.slice(4)));
  return `EXC-${Math.max(1000, ...numbers) + 1}`;
}

export function historyEntry(requestNumber, time, person, event, detail = null) {
  return { ID: cds.utils.uuid(), objectType: "ExceptionRequest", objectKey: requestNumber, time, person, event_code: event, detail };
}

/** Sets every card of a request to the given state */
export async function setCards(requestNumber, state) {
  await cds.ql.UPDATE(`${DB}.DecisionCards`).set({ state_code: state }).where({ request_requestNumber: requestNumber });
}

/** Time `minutes` after midnight of the day after `date` (YYYY-MM-DD), local time of the service */
function dayAfter(date, minutes = 5) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d + 1, 0, minutes).toISOString();
}

/**
 * A confirmed exception whose review date has passed is due for review (journey D). The check
 * already treats it as not covering the requirement; this records the change of state with
 * "System" and the day after the review date.
 */
export async function markDueForReview(supplier, operatingCompany, today) {
  const { SELECT, UPDATE, INSERT } = cds.ql;
  const due = await SELECT.from(`${DB}.ExceptionRequests`).where({
    supplier_supplierNumber: supplier,
    operatingCompany_code: operatingCompany,
    state_code: "CONFIRMED",
    reviewDate: { "<": today },
  });
  for (const r of due) {
    await UPDATE(`${DB}.ExceptionRequests`).set({ state_code: "DUE_FOR_REVIEW" }).where({ requestNumber: r.requestNumber });
    await INSERT.into(`${DB}.HistoryEntries`).entries(historyEntry(r.requestNumber, dayAfter(r.reviewDate), "System", "DUE_FOR_REVIEW"));
  }
}

/**
 * When the questionnaire becomes complete while its request is open, the request is closed as no
 * longer needed (architecture 4.2) and its cards are no longer open (D-049).
 */
export async function closeCompleted(supplier, operatingCompany, result, now) {
  const { SELECT, UPDATE, INSERT } = cds.ql;
  for (const g of result.groups) {
    for (const r of g.requirements.filter((x) => x.state === "COMPLETE")) {
      const open = await SELECT.from(`${DB}.ExceptionRequests`).where({
        supplier_supplierNumber: supplier,
        productGroup_code: g.productGroup,
        operatingCompany_code: operatingCompany,
        requirement_code: r.requirement,
        state_code: { in: OPEN },
      });
      for (const o of open) {
        await UPDATE(`${DB}.ExceptionRequests`).set({ state_code: "CLOSED" }).where({ requestNumber: o.requestNumber });
        await setCards(o.requestNumber, "DECIDED");
        await INSERT.into(`${DB}.HistoryEntries`).entries(historyEntry(o.requestNumber, now.toISOString(), "System", "CLOSED"));
      }
    }
  }
}
