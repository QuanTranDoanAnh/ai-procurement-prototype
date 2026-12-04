// Texts in the language of the request, shared by the services: names of codes, dates, countries,
// the source of a rule and what SAP Ariba SLP (simulated) holds for a requirement.
import cds from "@sap/cds";

const DB = "ws.procurement";
const { SELECT } = cds.ql;
// Without a language in the request, the default texts (English) are used
export const text = (key, locale, args) => cds.i18n.messages.at(key, locale ?? "", args);
/** Names of the codes `codes` of a code list (or of Requirements) in the language `locale`. */
export async function names(entity, codes, locale) {
  const wanted = [...new Set(codes.filter(Boolean))];
  if (!wanted.length) return new Map();
  const base = await SELECT.from(`${DB}.${entity}`).columns("code", "name").where({ code: { in: wanted } });
  const local = locale ? await SELECT.from(`${DB}.${entity}.texts`).columns("code", "name").where({ code: { in: wanted }, locale }) : [];
  return new Map(wanted.map((c) => [c, local.find((t) => t.code === c)?.name ?? base.find((b) => b.code === c)?.name ?? c]));
}

/** A date (YYYY-MM-DD) in the medium format of the language of the request. */
export function day(value, locale) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale || "en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

/** A country code in the language of the request ("Germany", "Deutschland"). */
export function country(code, locale) {
  return code ? new Intl.DisplayNames([locale || "en"], { type: "region" }).of(code) : "";
}

/** "HSE tab, row 214" */
export async function sourceText(tab, row, locale) {
  const tabName = (await names("WorkbookTabs", [tab], locale)).get(tab);
  return text("SOURCE", locale, [tabName, row]);
}

/** What SAP Ariba SLP holds for a requirement, in words (architecture 3.2). */
export function slpStateText(row, locale) {
  if (row.isLookup) return text("SLP_NONE", locale);
  switch (row.questionnaireState_code) {
    case "SENT":
      return text("SLP_SENT", locale, [day(row.stateSince, locale)]);
    case "IN_APPROVAL":
      return text("SLP_IN_APPROVAL", locale, [day(row.stateSince, locale)]);
    case "REGISTERED":
      return text("SLP_REGISTERED", locale, [day(row.stateSince, locale)]);
    case "APPROVED":
      return row.state_code === "EXPIRED"
        ? text("SLP_EXPIRED", locale, [day(row.validTo, locale)])
        : text("SLP_APPROVED", locale, [day(row.validTo, locale)]);
    default:
      return text("SLP_NOT_SENT", locale);
  }
}


/** A time in the medium format of the language of the request, in the time zone of the service */
export function time(value, locale) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale || "en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

/** "EUR 50,000" in the language of the request. */
export function money(value, locale) {
  return new Intl.NumberFormat(locale || "en", { style: "currency", currency: "EUR", currencyDisplay: "code", maximumFractionDigits: 0 })
    .format(Number(value))
    .replace(/ /g, " ");
}

/** The condition of a rule in words. */
export function conditionText(type, value, locale) {
  switch (type) {
    case "valueAtLeast":
      return text("COND_VALUE", locale, [money(value, locale)]);
    case "serviceOnSite":
      return text("COND_ON_SITE", locale);
    case "countryIs":
      return text("COND_COUNTRY", locale, [country(value, locale)]);
    default:
      return text("COND_NONE", locale);
  }
}
