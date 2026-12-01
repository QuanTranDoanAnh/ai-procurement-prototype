// The readiness check (architecture section 3). A pure function: it reads no clock, no database
// and no network; the same input gives the same output. Every readiness value the service
// stores or shows comes from `check`.

/** UI.CriticalityType values used for readiness. The negative (error) state is never used. */
export const Criticality = Object.freeze({ Critical: 2, Positive: 3, Information: 5 });

/** Result of one requirement, from its state in SAP Ariba SLP. */
export const Result = Object.freeze({
  Met: "MET",
  Missing: "GAP_MISSING",
  InProgress: "GAP_IN_PROGRESS",
  Expired: "GAP_EXPIRED",
});

/** Summary of an order. */
export const Summary = Object.freeze({
  Complete: "COMPLETE",
  Gaps: "GAPS",
  ExceptionConfirmed: "EXCEPTION_CONFIRMED",
});

const IN_PROGRESS = new Set(["REQUESTED", "WITH_SUPPLIER", "IN_APPROVAL"]);
const MET = new Set(["COMPLETE", "APPROVED"]);
const DAY = 24 * 60 * 60 * 1000;

/** Whole days from date `from` to date `to` (both YYYY-MM-DD). */
function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY);
}

function resultOf(qualification, asOf) {
  if (!qualification) return Result.Missing;
  const { state, validTo } = qualification;
  if (MET.has(state)) return validTo && validTo < asOf ? Result.Expired : Result.Met;
  if (state === "EXPIRED") return Result.Expired;
  if (IN_PROGRESS.has(state)) return Result.InProgress;
  return Result.Missing;
}

/** The last request of the order for each requirement counts (by time of the request). */
function lastRequests(exceptions) {
  const last = new Map();
  for (const request of exceptions) {
    const current = last.get(request.requirement);
    if (!current || request.requestedAt > current.requestedAt) last.set(request.requirement, request);
  }
  return last;
}

/**
 * @param {object} input
 * @param {string[]} input.productGroups product groups of the order's items
 * @param {{productGroup: string, requirement: string, ruleVersion: number, workbookRow: number}[]} input.rules
 *   the rules of the active rule version
 * @param {{requirement: string, state: string, stateSince: string, validTo?: string|null}[]} input.qualifications
 *   the supplier's states in SAP Ariba SLP
 * @param {{requirement: string, status: string, requestedAt: string, requestNumber: string}[]} input.exceptions
 *   the exception requests of the order
 * @param {string} input.asOf the date the result is determined for (YYYY-MM-DD)
 */
export function check({ productGroups, rules, qualifications, exceptions, asOf }) {
  const groups = [...new Set(productGroups)];
  const states = new Map(qualifications.map((q) => [q.requirement, q]));
  const requests = lastRequests(exceptions);

  // A requirement that several items need appears once, with the first rule that requires it.
  const required = new Map();
  for (const group of groups) {
    for (const rule of rules.filter((r) => r.productGroup === group)) {
      if (!required.has(rule.requirement)) required.set(rule.requirement, rule);
    }
  }

  const results = [...required.values()].map((rule) => {
    const qualification = states.get(rule.requirement);
    const result = resultOf(qualification, asOf);
    const isGap = result !== Result.Met;
    const request = requests.get(rule.requirement) ?? null;
    const exception = request?.status ?? "NONE";
    return {
      requirement: rule.requirement,
      productGroup: rule.productGroup,
      ruleVersion: rule.ruleVersion,
      workbookRow: rule.workbookRow,
      state: qualification?.state ?? "NOT_REQUESTED",
      stateSince: qualification?.stateSince ?? null,
      validTo: qualification?.validTo ?? null,
      daysInState: qualification?.stateSince ? daysBetween(qualification.stateSince, asOf) : null,
      result,
      isGap,
      exception,
      exceptionRequest: request?.requestNumber ?? null,
      criticality: !isGap ? Criticality.Positive : exception === "CONFIRMED" ? Criticality.Information : Criticality.Critical,
    };
  });

  const gaps = results.filter((r) => r.isGap);
  const openGaps = gaps.filter((r) => r.exception !== "CONFIRMED").length;
  const status = gaps.length === 0 ? Summary.Complete : openGaps > 0 ? Summary.Gaps : Summary.ExceptionConfirmed;
  return {
    results,
    summary: {
      status,
      requirements: results.length,
      gaps: gaps.length,
      openGaps,
      pendingRequests: results.filter((r) => r.exception === "REQUESTED").length,
      rejectedExceptions: results.filter((r) => r.isGap && r.exception === "REJECTED").length,
      criticality: { COMPLETE: Criticality.Positive, GAPS: Criticality.Critical, EXCEPTION_CONFIRMED: Criticality.Information }[status],
      warning: status === Summary.Gaps,
      productGroupsWithoutRules: groups.filter((g) => !rules.some((r) => r.productGroup === g)),
    },
  };
}
