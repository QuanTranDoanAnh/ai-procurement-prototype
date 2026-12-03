// The readiness check (PROTOTYPE-ARCHITECTURE.md, section 3). A pure function: it reads no clock,
// no database and no network; today's date is passed in, and the same input gives the same output.
// The readiness view and the requisition both call `check`; every state and status the service
// stores or shows comes from it (decision D-034).

/** UI.CriticalityType values. The negative state (1) is never produced by the check. */
export const Criticality = Object.freeze({ Neutral: 0, Critical: 2, Positive: 3 });

/** Status of a product group (UI design standards 6.1). */
export const Status = Object.freeze({
  Ready: "READY",
  ExceptionConfirmed: "EXCEPTION_CONFIRMED",
  ExceptionPending: "EXCEPTION_PENDING",
  Gap: "GAP",
  NotChecked: "NOT_CHECKED",
});

/** State of a requirement (UI design standards 6.2). */
export const State = Object.freeze({
  Complete: "COMPLETE",
  ExceptionConfirmed: "EXCEPTION_CONFIRMED",
  InProgress: "IN_PROGRESS",
  Missing: "MISSING",
  Expired: "EXPIRED",
  ExceptionPending: "EXCEPTION_PENDING",
});

/** Next actions of a requirement (section 3.4). */
export const Action = Object.freeze({
  SendQuestionnaire: "SEND_QUESTIONNAIRE",
  RequestException: "REQUEST_EXCEPTION",
  Wait: "WAIT",
  OpenInSlp: "OPEN_IN_SLP",
  AnswerQuestion: "ANSWER_QUESTION",
});

/** Reason of the status "Not checked". */
export const NotCheckedReason = Object.freeze({ NoRule: "NO_RULE", CheckFailed: "CHECK_FAILED" });

const STATUS_CRITICALITY = {
  [Status.Ready]: Criticality.Positive,
  [Status.ExceptionConfirmed]: Criticality.Positive,
  [Status.ExceptionPending]: Criticality.Critical,
  [Status.Gap]: Criticality.Critical,
  [Status.NotChecked]: Criticality.Neutral,
};

const STATE_CRITICALITY = {
  [State.Complete]: Criticality.Positive,
  [State.ExceptionConfirmed]: Criticality.Positive,
  [State.InProgress]: Criticality.Critical,
  [State.Missing]: Criticality.Critical,
  [State.Expired]: Criticality.Critical,
  [State.ExceptionPending]: Criticality.Critical,
};

const COVERED = new Set([State.Complete, State.ExceptionConfirmed]);
/** Conditions that need the data of a purchase (section 2.2). */
const PURCHASE_CONDITIONS = new Set(["serviceOnSite", "valueAtLeast"]);

/**
 * The rules that take part in the check (section 2.2): the tab is signed off, the flag is Yes or
 * No*, and a row with a proposal takes part only when the proposal is accepted or corrected, with
 * its final condition. A rejected proposal leaves the row to its flag alone (section 4.4).
 */
export function participatingRules(rules, tabs) {
  const signedOff = new Set(tabs.filter((t) => t.state === "SIGNED_OFF").map((t) => t.tab));
  const result = [];
  for (const rule of rules) {
    if (!signedOff.has(rule.tab)) continue;
    if (rule.flag !== "YES" && rule.flag !== "NO_STAR") continue;
    const proposal = rule.proposal;
    if (!proposal) {
      result.push(rule);
    } else if (proposal.state === "ACCEPTED" || proposal.state === "CORRECTED") {
      result.push({ ...rule, conditionType: proposal.finalConditionType, conditionValue: proposal.finalConditionValue });
    } else if (proposal.state === "REJECTED") {
      result.push({ ...rule, conditionType: "none", conditionValue: null });
    }
    // An open proposal: the row takes part in no check
  }
  return result;
}

/** Next actions, fixed by the state (section 3.4). */
export function nextActions(state, request = null) {
  switch (state) {
    case State.Missing:
      return [Action.SendQuestionnaire, Action.RequestException];
    case State.InProgress:
      return [Action.Wait, Action.RequestException];
    case State.Expired:
      return [Action.OpenInSlp, Action.RequestException];
    case State.ExceptionPending:
      return request?.state === "RETURNED" ? [Action.AnswerQuestion] : [];
    default:
      return [];
  }
}

/** State from SAP Ariba SLP (section 3.2, first table). */
function slpState(questionnaire, today) {
  switch (questionnaire?.state) {
    case "REGISTERED":
      return State.Complete;
    case "APPROVED":
      return questionnaire.validTo && questionnaire.validTo < today ? State.Expired : State.Complete;
    case "SENT":
    case "IN_APPROVAL":
      return State.InProgress;
    default:
      return State.Missing; // not sent, or no questionnaire at all
  }
}

/** State from the register for a requirement that is not complete (section 3.2, second table). */
function registerState(requests, today) {
  const confirmed = requests.find((r) => r.state === "CONFIRMED" && r.reviewDate && r.reviewDate >= today);
  if (confirmed) return { state: State.ExceptionConfirmed, request: confirmed };
  const pending = requests.find((r) => r.state === "REQUESTED" || r.state === "RETURNED");
  if (pending) return { state: State.ExceptionPending, request: pending };
  return null; // rejected, due for review, superseded, withdrawn, closed, or confirmed past its review date
}

/**
 * Whether a rule applies (section 3.1). Returns `{applies: true, because}`, `{conditional: true}`
 * for a condition that needs purchase data when no item is given, or `{applies: false}`.
 */
function applies(rule, operatingCompany, item) {
  if (rule.flag === "YES") return { applies: true, because: null };
  const type = rule.conditionType ?? "none";
  const because = { conditionType: type, conditionValue: rule.conditionValue ?? null };
  switch (type) {
    case "countryIs":
      return { applies: operatingCompany.country === rule.conditionValue, because };
    case "serviceOnSite":
      if (!item) return { conditional: true };
      return { applies: item.kind === "SERVICE" && !!item.performedOnSite, because };
    case "valueAtLeast":
      if (!item) return { conditional: true };
      if (rule.conditionValue == null || Number.isNaN(Number(rule.conditionValue))) {
        throw new Error(`${rule.tab} ${rule.row}: the value "${rule.conditionValue}" of the condition cannot be evaluated`);
      }
      return { applies: Number(item.value) >= Number(rule.conditionValue), because };
    case "none":
      return { applies: false }; // No* without a condition never applies (D-040)
    default:
      // A condition the check cannot evaluate is not taken as "does not apply" (S9, D-053)
      throw new Error(`${rule.tab} ${rule.row}: the condition type "${type}" cannot be evaluated`);
  }
}

function inScope(rule, operatingCompany) {
  return (!rule.operatingCompany || rule.operatingCompany === operatingCompany.code) && (!rule.country || rule.country === operatingCompany.country);
}

function byTabAndRow(a, b) {
  return a.tab === b.tab ? a.row - b.row : a.tab < b.tab ? -1 : 1;
}

/**
 * @param {object} input
 * @param {string[]} input.productGroups the product groups to check
 * @param {string[]} input.workbookGroups the product groups of the workbook (a rule without a product group covers these)
 * @param {{code: string, country: string}} input.operatingCompany
 * @param {object[]} input.rules the rules of the active version: tab, row, productGroup (or null), operatingCompany
 *   (or null), country (or null), requirement, function (owning function of the requirement), flag (YES, NO, NO_STAR, NA),
 *   conditionType, conditionValue, and an optional proposal {state, finalConditionType, finalConditionValue}
 * @param {{tab: string, function: string, state: string}[]} input.tabs the reviews of the tabs in the active version
 * @param {string|null} input.ruleVersion
 * @param {{requirement: string, state: string, stateSince?: string|null, validTo?: string|null}[]|null} input.questionnaires the supplier's
 *   questionnaire states, or null for a look-up without a supplier
 * @param {{requestNumber: string, productGroup: string, requirement: string, state: string, reviewDate?: string|null}[]} input.requests
 *   the supplier's exception requests for the operating company
 * @param {string} input.today today's date, YYYY-MM-DD
 * @param {{kind: string, performedOnSite: boolean, value: number}} [input.item] the data of a requisition item
 */
export function check({ productGroups, workbookGroups = [], operatingCompany, rules, tabs, ruleVersion = null, questionnaires, requests = [], today, item = null }) {
  const lookup = questionnaires == null;
  const taking = participatingRules(rules, tabs).sort(byTabAndRow);
  const workbook = new Set(workbookGroups);
  const mentions = (rule, group) => (rule.productGroup ? rule.productGroup === group : workbook.has(group));
  const states = new Map((questionnaires ?? []).map((q) => [q.requirement, q]));
  const signedOffTabs = tabs.filter((t) => t.state === "SIGNED_OFF");
  const functionsCovered = [...new Set(signedOffTabs.map((t) => t.function))];
  const functionsNotCovered = [...new Set(tabs.filter((t) => t.state !== "SIGNED_OFF").map((t) => t.function))].filter(
    (f) => !functionsCovered.includes(f),
  );

  const checkGroup = (group) => {
    const mentioning = taking.filter((r) => mentions(r, group));
    if (mentioning.length === 0) {
      return {
        productGroup: group,
        status: lookup ? null : Status.NotChecked,
        criticality: lookup ? null : Criticality.Neutral,
        reason: NotCheckedReason.NoRule,
        requirements: [],
        conditional: [],
      };
    }

    const required = new Map();
    const conditional = new Map();
    for (const rule of mentioning.filter((r) => inScope(r, operatingCompany))) {
      const result = applies(rule, operatingCompany, item);
      const source = { tab: rule.tab, row: rule.row };
      if (result.conditional) {
        if (!conditional.has(rule.requirement)) {
          conditional.set(rule.requirement, {
            requirement: rule.requirement,
            function: rule.function,
            ...source,
            conditionType: rule.conditionType,
            conditionValue: rule.conditionValue ?? null,
          });
        }
      } else if (result.applies) {
        const known = required.get(rule.requirement);
        if (known) known.rules.push(source); // a requirement that several rules demand appears once
        else required.set(rule.requirement, { requirement: rule.requirement, function: rule.function, ...source, because: result.because, rules: [source] });
      }
    }
    for (const requirement of required.keys()) conditional.delete(requirement);

    const requirements = [...required.values()].map((req) => {
      if (lookup) return { ...req, state: null, criticality: null, questionnaireState: null, stateSince: null, validTo: null, request: null, nextActions: [] };
      const questionnaire = states.get(req.requirement) ?? null;
      let state = slpState(questionnaire, today);
      let request = null;
      if (state !== State.Complete) {
        const own = requests.filter((r) => r.productGroup === group && r.requirement === req.requirement);
        const register = registerState(own, today);
        if (register) ({ state, request } = register);
      }
      return {
        ...req,
        state,
        criticality: STATE_CRITICALITY[state],
        questionnaireState: questionnaire?.state ?? "NOT_SENT",
        stateSince: questionnaire?.stateSince ?? null,
        validTo: questionnaire?.validTo ?? null,
        request: request ? { requestNumber: request.requestNumber, state: request.state } : null,
        nextActions: nextActions(state, request),
      };
    });

    let status = null;
    if (!lookup) {
      const open = requirements.filter((r) => !COVERED.has(r.state));
      if (open.length === 0) {
        status = requirements.some((r) => r.state === State.ExceptionConfirmed) ? Status.ExceptionConfirmed : Status.Ready;
      } else {
        status = open.every((r) => r.state === State.ExceptionPending) ? Status.ExceptionPending : Status.Gap;
      }
    }
    return {
      productGroup: group,
      status,
      criticality: status ? STATUS_CRITICALITY[status] : null,
      reason: null,
      requirements,
      conditional: [...conditional.values()],
    };
  };

  // A product group whose rules cannot be evaluated is "Not checked" with that reason; the other
  // product groups are checked as usual (D-053)
  const groups = [...new Set(productGroups)].map((group) => {
    try {
      return checkGroup(group);
    } catch (error) {
      return {
        productGroup: group,
        status: lookup ? null : Status.NotChecked,
        criticality: lookup ? null : Criticality.Neutral,
        reason: NotCheckedReason.CheckFailed,
        failure: error.message,
        requirements: [],
        conditional: [],
      };
    }
  });

  return { ruleVersion, today, functionsCovered, functionsNotCovered, groups };
}

/** "Product groups covered" of a scope (decision D-037). */
export function coverage(groups) {
  const statuses = groups.map((g) => g.status);
  const covered = statuses.filter((s) => s === Status.Ready || s === Status.ExceptionConfirmed).length;
  let criticality = Criticality.Neutral;
  if (statuses.some((s) => s === Status.Gap || s === Status.ExceptionPending)) criticality = Criticality.Critical;
  else if (statuses.length > 0 && covered === statuses.length) criticality = Criticality.Positive;
  return { covered, total: statuses.length, criticality };
}
