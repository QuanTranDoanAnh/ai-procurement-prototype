import cds from "@sap/cds";
import { determine } from "./readiness/store.js";
import * as assistant from "./assistant/index.js";

const DB = "ws.procurement";
const IN_PROGRESS = new Set(["REQUESTED", "WITH_SUPPLIER", "IN_APPROVAL"]);
const { SELECT, INSERT } = cds.ql;
// Without a language in the request, the default texts (English) are used
const text = (key, locale, args) => cds.i18n.messages.at(key, locale ?? "", args);

/** Names of the product groups `codes` in the language `locale`, separated by commas. */
async function groupNames(codes, locale) {
  if (!codes.length) return "";
  const rows = await SELECT.from(`${DB}.ProductGroups`).where({ code: { in: codes } });
  const texts = await SELECT.from(`${DB}.ProductGroups.texts`).where({ code: { in: codes }, locale });
  const name = (code) => texts.find((t) => t.code === code)?.name ?? rows.find((r) => r.code === code)?.name ?? code;
  return codes.map(name).join(", ");
}

function readinessText(order, locale) {
  if (!order.readinessStatus_code) return null;
  if (order.readinessStatus_code === "GAPS") {
    return order.openGapCount === 1 ? text("READINESS_ONE_GAP", locale) : text("READINESS_GAPS", locale, [order.openGapCount]);
  }
  return null; // Complete and Exception confirmed: the name of the code list, see the annotation Common.Text
}

export default class ReadinessService extends cds.ApplicationService {
  init() {
    const { PurchaseOrders, PurchaseOrderItems, ReadinessResults, HistoryEntries } = this.entities;

    // Name of the signed-in user, from the mock users in package.json (cds.requires.auth.users)
    this.on("currentUser", (req) => ({
      id: req.user.id,
      firstName: req.user.attr.firstName ?? null,
      lastName: req.user.attr.lastName ?? null,
    }));

    // Orders are changed, never created or deleted (review of S0)
    this.before(["CREATE", "NEW", "DELETE", "CANCEL"], PurchaseOrders, (req) => {
      if (req.event === "CANCEL" && req.target.isDraft) return; // discarding a draft is allowed
      req.reject(405, text("ORDER_NOT_CREATED_OR_DELETED", req.locale));
    });

    // Texts in the language of the request. They need stored columns the request may not select,
    // so these are read here when they are missing.
    const wanted = (req, name) => {
      const columns = req.query?.SELECT?.columns;
      return !columns || columns.some((c) => c === "*" || c.ref?.[0] === name || c.as === name);
    };
    // A row is a draft when it says so, or when the request reads drafts and the row has no flag
    const isDraft = (row, req) => row.IsActiveEntity === false || (row.IsActiveEntity === undefined && !!req.target?.isDraft);
    const stored = async (row, entity, key, names, req) => {
      if (names.every((n) => n in row)) return row;
      const source = isDraft(row, req) ? entity.drafts : entity;
      return { ...row, ...(await SELECT.one.from(source).columns(names).where(key)) };
    };
    const addTexts = async (orders, req) => {
      for (const order of [orders].flat().filter(Boolean)) {
        if (wanted(req, "readinessText")) {
          const o = await stored(order, PurchaseOrders, { orderNumber: order.orderNumber }, ["readinessStatus_code", "openGapCount"], req);
          order.readinessText = readinessText(o, req.locale) ?? (await statusName(o, req.locale));
        }
        const wants = (name) => wanted(req, name);
        if (wants("warningText")) order.warningText = await warningText(order, req);
        if (wants("noRulesText")) order.noRulesText = await noRulesText(order, req);
      }
    };
    this.after("READ", PurchaseOrders, addTexts);
    this.after("READ", PurchaseOrders.drafts, addTexts);

    const statusName = async (order, locale) => {
      if (!order.readinessStatus_code) return null;
      const t = await SELECT.one.from(`${DB}.ReadinessStatuses.texts`).where({ code: order.readinessStatus_code, locale });
      const base = await SELECT.one.from(`${DB}.ReadinessStatuses`).where({ code: order.readinessStatus_code });
      return t?.name ?? base?.name ?? null;
    };

    // The facts behind the warning are read again here, so that the text matches the stored result
    const facts = async (order, req) => {
      const draft = isDraft(order, req);
      const S = this.entities;
      const key = order.orderNumber;
      const head = await SELECT.one.from(draft ? S.PurchaseOrders.drafts : `${DB}.PurchaseOrders`).where({ orderNumber: key });
      if (!head) return null;
      const items = await SELECT.from(draft ? S.PurchaseOrderItems.drafts : `${DB}.PurchaseOrderItems`)
        .where({ order_orderNumber: key })
        .orderBy("itemNumber");
      const supplier = await SELECT.one.from(`${DB}.Suppliers`).where({ supplierNumber: head.supplier_supplierNumber });
      const qualified = await SELECT.from(`${DB}.SupplierProductGroups`).where({ supplier_supplierNumber: head.supplier_supplierNumber });
      const orderGroups = [...new Set(items.map((i) => i.productGroup_code))];
      return { head, supplier, qualifiedGroups: qualified.map((q) => q.productGroup_code), orderGroups, locale: req.locale };
    };

    const warningText = async (order, req) => {
      const f = await facts(order, req);
      if (!f || f.head.readinessStatus_code !== "GAPS") return null;
      const own = await groupNames(f.orderGroups, f.locale);
      return f.qualifiedGroups.length
        ? text("READINESS_WARNING", f.locale, [f.supplier?.name, await groupNames(f.qualifiedGroups, f.locale), own, f.head.requirementCount, f.head.openGapCount])
        : text("READINESS_WARNING_NO_GROUPS", f.locale, [f.supplier?.name, own, f.head.requirementCount, f.head.openGapCount]);
    };

    const noRulesText = async (order, req) => {
      const f = await facts(order, req);
      if (!f) return null;
      const rules = await SELECT.from(`${DB}.QualificationRules`)
        .columns("productGroup_code")
        .where({ ruleVersion_version: f.head.readinessRuleVersion });
      const without = f.orderGroups.filter((g) => !rules.some((r) => r.productGroup_code === g));
      return without.length ? text("READINESS_NO_RULES", f.locale, [await groupNames(without, f.locale), f.head.readinessRuleVersion]) : null;
    };

    // "With the supplier for 12 days"
    const addStateText = async (rows, req) => {
      if (!wanted(req, "stateText")) return;
      for (const r of [rows].flat().filter(Boolean)) {
        const key = { order_orderNumber: r.order_orderNumber, requirement_code: r.requirement_code };
        const row = await stored(r, ReadinessResults, key, ["slpState_code", "daysInState"], req);
        const state = await SELECT.one.from(`${DB}.SlpStates`).where({ code: row.slpState_code });
        const local = await SELECT.one.from(`${DB}.SlpStates.texts`).where({ code: row.slpState_code, locale: req.locale });
        const name = local?.name ?? state?.name;
        if (!name) continue;
        // The duration matters while a requirement is in progress (journey 1, variant "in progress")
        if (row.daysInState == null || !IN_PROGRESS.has(row.slpState_code)) {
          r.stateText = name;
          continue;
        }
        r.stateText = row.daysInState === 1 ? text("STATE_FOR_ONE_DAY", req.locale, [name]) : text("STATE_FOR_DAYS", req.locale, [name, row.daysInState]);
      }
    };
    this.after("READ", ReadinessResults, addStateText);
    this.after("READ", ReadinessResults.drafts, addStateText);

    // "Exception requested, 1 Dec 2026, 10:32": the exception state with the time of the request
    // or of the decision (step A7)
    const addExceptionText = async (rows, req) => {
      if (!wanted(req, "exceptionText")) return;
      const format = new Intl.DateTimeFormat(req.locale || "en", { dateStyle: "medium", timeStyle: "short" });
      for (const r of [rows].flat().filter(Boolean)) {
        const key = { order_orderNumber: r.order_orderNumber, requirement_code: r.requirement_code };
        const row = await stored(r, ReadinessResults, key, ["exceptionState_code", "exceptionRequest_requestNumber"], req);
        const base = await SELECT.one.from(`${DB}.ExceptionStates`).where({ code: row.exceptionState_code });
        const local = await SELECT.one.from(`${DB}.ExceptionStates.texts`).where({ code: row.exceptionState_code, locale: req.locale });
        const name = local?.name ?? base?.name ?? "";
        const request = row.exceptionRequest_requestNumber
          ? await SELECT.one.from(`${DB}.ExceptionRequests`).where({ requestNumber: row.exceptionRequest_requestNumber })
          : null;
        const time = request?.decidedAt ?? request?.requestedAt;
        // Without a request the table shows the short "None"; the detail shows "No exception requested"
        r.exceptionText = row.exceptionState_code === "NONE" ? text("EXCEPTION_NONE_SHORT", req.locale) : time ? text("EXCEPTION_WITH_TIME", req.locale, [name, format.format(new Date(time))]) : name;
      }
    };
    this.after("READ", ReadinessResults, addExceptionText);
    this.after("READ", ReadinessResults.drafts, addExceptionText);

    // Scripted assistant (architecture section 5): ask, confirmAction, cancelAction
    this.on("ask", (req) => assistant.ask(req.data.order, req.data.text, req.user, req.locale));
    this.on("confirmAction", (req) =>
      assistant.confirm(req.data.action, req.data.justification, req.user, req.locale, (code, message) => req.reject(code, message)),
    );
    this.on("cancelAction", (req) => assistant.cancel(req.data.action, req.user, req.locale, (code, message) => req.reject(code, message)));

    // History detail: check runs store "<status> <open gaps>", warnings and saves the open gaps
    this.after("READ", HistoryEntries, async (rows, req) => {
      if (!wanted(req, "detailText")) return;

      for (const r of [rows].flat().filter(Boolean)) {
        const row = await stored(r, HistoryEntries, { ID: r.ID }, ["event_code", "detail"], req);
        if (row.detail == null) continue;
        const [first, second] = String(row.detail).split(" ");
        if (row.event_code === "CHECK_RUN" && second !== undefined) {
          const o = { readinessStatus_code: first, openGapCount: Number(second) };
          r.detailText = readinessText(o, req.locale) ?? (await statusName(o, req.locale));
        } else if (["WARNING_ISSUED", "ORDER_SAVED"].includes(row.event_code) && /^\d+$/.test(row.detail)) {
          r.detailText = readinessText({ readinessStatus_code: "GAPS", openGapCount: Number(row.detail) }, req.locale);
        } else {
          r.detailText = row.detail;
        }
      }
    });

    // Changing and saving an order needs the role Purchaser (architecture section 7)
    this.before(["EDIT", "SAVE"], PurchaseOrders, (req) => {
      if (!req.user.is("Purchaser")) req.reject(403, text("ORDER_ONLY_PURCHASER", req.locale));
    });

    // Recalculate in the draft: when editing starts and when an item changes (rule "Recalculate")
    this.after("EDIT", PurchaseOrders, async (result) => {
      if (result?.orderNumber) await determine(result.orderNumber, { draft: true });
    });
    this.after("UPDATE", PurchaseOrderItems.drafts, async (_, req) => {
      const orderNumber = req.data.order_orderNumber ?? req.params?.[0]?.orderNumber ?? req.params?.[0];
      const key = typeof orderNumber === "object" ? orderNumber.orderNumber : orderNumber;
      if (key) await determine(key, { draft: true });
    });

    // Save: never blocked (rule "Never block"); history and a warning with the open gaps
    this.before("SAVE", PurchaseOrders, async (req) => {
      const orderNumber = req.data.orderNumber;
      const before = await SELECT.one.from(`${DB}.PurchaseOrders`).where({ orderNumber });
      const summary = await determine(orderNumber, { draft: true });
      req._readiness = { before, summary };
    });
    this.after("SAVE", PurchaseOrders, async (result, req) => {
      const { before, summary } = req._readiness ?? {};
      const orderNumber = req.data.orderNumber;
      const now = new Date();
      const person = [req.user.attr.firstName, req.user.attr.lastName].filter(Boolean).join(" ") || req.user.id;
      const history = [];
      const changed = !before || before.readinessStatus_code !== summary.status || before.openGapCount !== summary.openGaps;
      const entry = (event, detail = null, time = now) => ({
        ID: cds.utils.uuid(), objectType: "PurchaseOrder", objectKey: orderNumber, time: time.toISOString(), person, event_code: event, detail,
      });
      if (changed) {
        history.push({ ...entry("CHECK_RUN", `${summary.status} ${summary.openGaps}`), person: "System" });
        if (summary.warning) history.push({ ...entry("WARNING_ISSUED", `${summary.openGaps}`), person: "System" });
      }
      history.push(entry("ORDER_SAVED", summary.warning ? `${summary.openGaps}` : null));
      await INSERT.into(`${DB}.HistoryEntries`).entries(history);
      await cds.ql.UPDATE(`${DB}.PurchaseOrders`).set({ savedAt: now.toISOString() }).where({ orderNumber });
      // With open gaps, pending requests or rejected exceptions the save names their numbers
      const parts = [];
      const count = (n, one, many) => (n === 1 ? text(one, req.locale) : text(many, req.locale, [n]));
      if (summary.openGaps) parts.push(count(summary.openGaps, "SAVED_ONE_GAP_PART", "SAVED_GAPS_PART"));
      if (summary.pendingRequests) parts.push(count(summary.pendingRequests, "SAVED_ONE_PENDING", "SAVED_PENDING"));
      if (summary.rejectedExceptions) parts.push(count(summary.rejectedExceptions, "SAVED_ONE_REJECTED", "SAVED_REJECTED"));
      if (parts.length) {
        req.warn({
          message: [text("SAVED", req.locale), ...parts, text("SAVED_NOT_BLOCKED", req.locale)].join(" "),
          numericSeverity: 3,
        });
      }
      return result;
    });

    // Open in SAP Ariba (simulated): says what would open; changes nothing
    this.on("openInAriba", ReadinessResults, async (req) => {
      const key = req.params.at(-1);
      const orderNumber = key.order_orderNumber ?? key.order?.orderNumber;
      const order = await SELECT.one.from(`${DB}.PurchaseOrders`).where({ orderNumber });
      const supplier = await SELECT.one.from(`${DB}.Suppliers`).where({ supplierNumber: order?.supplier_supplierNumber });
      req.info(text("OPEN_IN_ARIBA", req.locale, [supplier?.supplierNumber, supplier?.name]));
    });

    return super.init();
  }
}
