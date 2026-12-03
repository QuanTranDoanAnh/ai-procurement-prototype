// SAP Ariba SLP (simulated): the two actions of the stand-in app `app/slp`. They change the state
// of one questionnaire and nothing else (S7-09); the readiness view reads the new state when it
// is opened again. Nothing is sent to a real system.
import cds from "@sap/cds";

const DB = "ws.procurement";
/** Validity of an approved questionnaire in the simulation, in months */
export const VALIDITY_MONTHS = 24;

export const Outcome = Object.freeze({ Done: "DONE", NotFound: "NOT_FOUND", NotAllowed: "NOT_ALLOWED" });

function addMonths(date, months) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

async function questionnaire(supplier, requirement) {
  return cds.ql.SELECT.one.from(`${DB}.SupplierQuestionnaires`).where({ supplier_supplierNumber: supplier, requirement_code: requirement });
}

/** "Send questionnaire (simulated)": only a questionnaire that was not sent; state since today. */
export async function sendQuestionnaire(supplier, requirement, today) {
  const q = await questionnaire(supplier, requirement);
  if (!q) return Outcome.NotFound;
  if (q.state_code !== "NOT_SENT") return Outcome.NotAllowed;
  await cds.ql
    .UPDATE(`${DB}.SupplierQuestionnaires`)
    .set({ state_code: "SENT", stateSince: today, validTo: null })
    .where({ supplier_supplierNumber: supplier, requirement_code: requirement });
  return Outcome.Done;
}

/** "Approve questionnaire (simulated)": only one with the supplier or in approval; valid for 24 months. */
export async function approveQuestionnaire(supplier, requirement, today) {
  const q = await questionnaire(supplier, requirement);
  if (!q) return Outcome.NotFound;
  if (q.state_code !== "SENT" && q.state_code !== "IN_APPROVAL") return Outcome.NotAllowed;
  await cds.ql
    .UPDATE(`${DB}.SupplierQuestionnaires`)
    .set({ state_code: "APPROVED", stateSince: today, validTo: addMonths(today, VALIDITY_MONTHS) })
    .where({ supplier_supplierNumber: supplier, requirement_code: requirement });
  return Outcome.Done;
}
