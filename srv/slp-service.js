// SAP Ariba SLP (simulated). The two actions change the state of one questionnaire through
// srv/sim/slp.js and say "(simulated)" in their message (S7-09). Role Purchaser (architecture 7).
import cds from "@sap/cds";
import { Outcome, approveQuestionnaire, sendQuestionnaire } from "./sim/slp.js";
import { localDate } from "./readiness/store.js";
import { reset } from "./demo/reset.js";
import { time } from "./texts.js";

const text = (key, locale, args) => cds.i18n.messages.at(key, locale ?? "", args);

async function requirementName(code, locale) {
  const { SELECT } = cds.ql;
  const local = locale ? await SELECT.one.from("ws.procurement.Requirements.texts").where({ code, locale }) : null;
  return local?.name ?? (await SELECT.one.from("ws.procurement.Requirements").where({ code }))?.name ?? code;
}

export default class SlpService extends cds.ApplicationService {
  init() {
    const { SlpSuppliers, SlpQuestionnaires } = this.entities;

    this.after("READ", SlpSuppliers, async (rows, req) => {
      for (const r of [rows].flat().filter(Boolean)) {
        const code = r.country ?? (await cds.ql.SELECT.one.from(SlpSuppliers).columns("country").where({ supplierNumber: r.supplierNumber }))?.country;
        r.countryName = code ? new Intl.DisplayNames([req.locale || "en"], { type: "region" }).of(code) : null;
      }
    });

    const keyOf = (req) => {
      const p = req.params.at(-1) ?? {};
      return { supplier: p.supplier_supplierNumber, requirement: p.requirement_code };
    };

    const simulated = (fn, doneKey, refusedKey) => async (req) => {
      if (!req.user.is("Purchaser")) return req.reject(403, text("SLP_ONLY_PURCHASER", req.locale));
      const { supplier, requirement } = keyOf(req);
      const outcome = await fn(supplier, requirement, localDate(new Date()));
      if (outcome === Outcome.NotFound) return req.reject(404);
      if (outcome === Outcome.NotAllowed) return req.reject(409, text(refusedKey, req.locale));
      req.info({ message: text(doneKey, req.locale, [await requirementName(requirement, req.locale)]), numericSeverity: 1 });
      return cds.ql.SELECT.one.from(SlpQuestionnaires).where({ supplier_supplierNumber: supplier, requirement_code: requirement });
    };

    this.on("sendQuestionnaire", SlpQuestionnaires, simulated(sendQuestionnaire, "SLP_SENT_DONE", "SLP_CANNOT_SEND"));
    this.on("approveQuestionnaire", SlpQuestionnaires, simulated(approveQuestionnaire, "SLP_APPROVED_DONE", "SLP_CANNOT_APPROVE"));

    this.on("resetDemoData", async (req) => {
      const done = await reset(new Date());
      const message = text("DEMO_RESET_DONE", req.locale, [time(done, req.locale)]);
      req.info({ message, numericSeverity: 1 });
      return message;
    });

    return super.init();
  }
}
