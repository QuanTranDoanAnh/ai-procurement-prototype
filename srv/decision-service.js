// Deciding an exception (journey D; architecture 4.2). The decision is entered only here, by a
// signed-in person of the approver directory for the function and the operating company of the
// request who is not its requester. Nothing else decides a request.
import cds from "@sap/cds";
import { localizeRows } from "../db/seed/german.js";
import { directoryEntry, historyEntry, personOf, setCards } from "./readiness/register.js";
import { determineScopes, localDate } from "./readiness/store.js";
import { day, names, slpStateText, sourceText, text } from "./texts.js";

const DB = "ws.procurement";
const { SELECT, UPDATE, INSERT } = cds.ql;

/** How the signed-in user stands to a request: representative, deputy, requester, or not named */
function standing(user, request, entry) {
  if (request.requestedByUser && request.requestedByUser === user.id) return "requester";
  if (entry?.representativeUser && entry.representativeUser === user.id) return "representative";
  if (entry?.deputyUser && entry.deputyUser === user.id) return "deputy";
  return "none";
}

export default class DecisionService extends cds.ApplicationService {
  init() {
    const { ExceptionRequests, SupplierQuestionnaires } = this.entities;

    const wanted = (req, name) => {
      const columns = req.query?.SELECT?.columns;
      return !columns || columns.some((c) => c === "*" || c.ref?.[0] === name || c.as === name);
    };

    // The register follows the date and SAP Ariba SLP (simulated) before each read (D-034)
    this.before("READ", ExceptionRequests, () => determineScopes(new Date()));

    // The notification list: the requests for which the signed-in user has a card. Read by key, the
    // decision screen opens on any request; whether the user can decide is checked on the decision
    this.before("READ", ExceptionRequests, async (req) => {
      const byKey = req.params?.length > 0 || req.query.SELECT.one;
      if (byKey) return;
      const cards = await SELECT.from(`${DB}.DecisionCards`).columns("request_requestNumber").where({ recipientUser: req.user.id });
      const numbers = cards.map((c) => c.request_requestNumber);
      req.query.where({ requestNumber: { in: numbers.length ? numbers : ["-"] } });
    });

    this.after("READ", ExceptionRequests, async (rows, req) => {
      const locale = req.locale;
      const fields = ["signedInText", "openText", "cardStateText", "ruleText", "stateTodayText", "stateTodayCriticality", "slpTodayText"].filter((n) => wanted(req, n));
      if (!fields.length) return;
      for (const r of [rows].flat().filter(Boolean)) {
        const request = await SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber: r.requestNumber });
        if (!request) continue;
        if (fields.includes("openText")) r.openText = text("OPEN_REQUEST", locale);
        if (fields.includes("cardStateText")) {
          const card = await SELECT.one.from(`${DB}.DecisionCards`).where({ request_requestNumber: r.requestNumber, recipientUser: req.user.id });
          r.cardStateText = card ? (await names("DecisionCardStates", [card.state_code], locale)).get(card.state_code) : null;
        }
        if (fields.includes("signedInText")) {
          const entry = await directoryEntry(request.function_code, request.operatingCompany_code);
          const fn = (await names("Functions", [request.function_code], locale)).get(request.function_code);
          const opco = (await names("OperatingCompanies", [request.operatingCompany_code], locale)).get(request.operatingCompany_code);
          const keyOf = { representative: "SIGNED_IN_REPRESENTATIVE", deputy: "SIGNED_IN_DEPUTY", requester: "SIGNED_IN_REQUESTER", none: "SIGNED_IN_NOT_NAMED" };
          r.signedInText = text(keyOf[standing(req.user, request, entry)], locale, [personOf(req.user), fn, opco]);
        }
        if (fields.some((f) => ["ruleText", "stateTodayText", "stateTodayCriticality", "slpTodayText"].includes(f))) {
          const scope = await SELECT.one.from(`${DB}.SupplierScopes`).where({
            supplier_supplierNumber: request.supplier_supplierNumber,
            operatingCompany_code: request.operatingCompany_code,
          });
          const row = scope
            ? await SELECT.one.from(`${DB}.ScopeRequirements`).where({
                scope_ID: scope.ID,
                productGroup_code: request.productGroup_code,
                requirement_code: request.requirement_code,
              })
            : null;
          if (row) {
            r.ruleText = text("RULE_TEXT", locale, [await sourceText(row.tab_code, row.workbookRow, locale), row.ruleVersion]);
            r.stateTodayText = (await names("RequirementStates", [row.state_code], locale)).get(row.state_code);
            r.stateTodayCriticality = row.criticality;
            r.slpTodayText = slpStateText(row, locale);
          } else {
            r.ruleText = text("RULE_TEXT_VERSION", locale, [request.ruleVersion]);
            r.stateTodayText = text("STATE_TODAY_NONE", locale);
            r.stateTodayCriticality = 0;
            r.slpTodayText = null;
          }
        }
      }
    });

    this.after("READ", SupplierQuestionnaires, async (rows, req) => {
      if (!wanted(req, "slpStateText")) return;
      for (const row of [rows].flat().filter(Boolean)) {
        // The dates may not be in the request; the text needs them
        const q = { ...row, ...(await SELECT.one.from(`${DB}.SupplierQuestionnaires`).where({ supplier_supplierNumber: row.supplier_supplierNumber, requirement_code: row.requirement_code })) };
        const expired = q.state_code === "APPROVED" && q.validTo && q.validTo < localDate(new Date());
        row.slpStateText = slpStateText({ ...q, questionnaireState_code: q.state_code, state_code: expired ? "EXPIRED" : null }, req.locale);
      }
    });

    /**
     * The request of a decision, after the checks every decision has: only a person of the
     * directory for its function and operating company, not its requester, and only once
     * (architecture 4.2).
     */
    const decidable = async (req) => {
      const locale = req.locale;
      const requestNumber = req.params?.at(-1)?.requestNumber ?? req.params?.at(-1);
      const request = await SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber });
      if (!request) return req.reject(404, text("DECISION_NO_REQUEST", locale));
      const entry = await directoryEntry(request.function_code, request.operatingCompany_code);
      const who = standing(req.user, request, entry);
      if (who === "requester") return req.reject(403, text("DECISION_OWN_REQUEST", locale, [request.requestNumber]));
      if (who === "none") {
        const fn = (await names("Functions", [request.function_code], locale)).get(request.function_code);
        const opco = (await names("OperatingCompanies", [request.operatingCompany_code], locale)).get(request.operatingCompany_code);
        return req.reject(403, text("DECISION_NOT_NAMED", locale, [fn, opco]));
      }
      if (request.state_code !== "REQUESTED") {
        const state = (await names("ExceptionRequestStates", [request.state_code], locale)).get(request.state_code);
        return req.reject(409, text("DECISION_ALREADY", locale, [request.requestNumber, state]));
      }
      return request;
    };

    const record = async (req, request, set, event, detail = null) => {
      const now = new Date().toISOString();
      const person = personOf(req.user);
      await UPDATE(`${DB}.ExceptionRequests`).set({ ...set, decidedBy: person, decidedAt: now }).where({ requestNumber: request.requestNumber });
      await INSERT.into(`${DB}.HistoryEntries`).entries(historyEntry(request.requestNumber, now, person, event, detail));
      return SELECT.one.from(ExceptionRequests).where({ requestNumber: request.requestNumber });
    };

    // Confirm needs a reason and a review date in the future
    this.on("confirmException", ExceptionRequests, async (req) => {
      const request = await decidable(req);
      if (!request?.requestNumber) return;
      const reason = String(req.data.reason ?? "").trim();
      if (!reason) return req.reject(400, text("DECISION_NO_REASON", req.locale), "reason");
      const reviewDate = req.data.reviewDate;
      if (!reviewDate) return req.reject(400, text("DECISION_NO_REVIEW_DATE", req.locale), "reviewDate");
      if (reviewDate <= localDate(new Date())) return req.reject(400, text("DECISION_REVIEW_DATE_PAST", req.locale, [day(reviewDate, req.locale)]), "reviewDate");
      const result = await record(req, request, { state_code: "CONFIRMED", reason, reviewDate }, "CONFIRMED", reason);
      await setCards(request.requestNumber, "DECIDED");
      req.notify(text("DECISION_CONFIRMED", req.locale, [request.requestNumber]));
      return result;
    });

    // Reject needs a reason. The requirement has its state from SAP Ariba SLP again
    this.on("rejectException", ExceptionRequests, async (req) => {
      const request = await decidable(req);
      if (!request?.requestNumber) return;
      const reason = String(req.data.reason ?? "").trim();
      if (!reason) return req.reject(400, text("DECISION_NO_REASON", req.locale), "reason");
      const result = await record(req, request, { state_code: "REJECTED", reason }, "REJECTED", reason);
      await setCards(request.requestNumber, "DECIDED");
      req.notify(text("DECISION_REJECTED", req.locale, [request.requestNumber]));
      return result;
    });

    // Return needs a question. The request goes back to the requester and stays open
    this.on("returnWithQuestion", ExceptionRequests, async (req) => {
      const request = await decidable(req);
      if (!request?.requestNumber) return;
      const question = String(req.data.question ?? "").trim();
      if (!question) return req.reject(400, text("DECISION_NO_QUESTION", req.locale), "question");
      const result = await record(req, request, { state_code: "RETURNED", question, answer: null }, "RETURNED", question);
      req.notify(text("DECISION_RETURNED", req.locale, [request.requestNumber, request.requestedBy]));
      return result;
    });

    // Seeded texts written by people, in the language of the request (S12-02, D-064)
    this.after("READ", "*", (rows, req) => localizeRows(rows, req.locale));

    return super.init();
  }
}

