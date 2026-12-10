// Rule review (journey E; architecture 4.4). A proposal is decided only by the owner of its tab, a
// tab is signed off only by its owner and only when none of its proposals is open, and a version is
// activated only by the SLM process owner when every tab in scope is signed off. Decided proposals
// and signed-off tabs are final. The comment of the workbook is data: it is returned as written
// and never selects an action, a condition or a text.
import cds from "@sap/cds";
import { localizeRows } from "../db/seed/german.js";
import { personOf } from "./readiness/register.js";
import { determineScopes } from "./readiness/store.js";
import { activate, rebuildOpenItems } from "./rules/review.js";
import { conditionText, country, names, sourceText, text, time } from "./texts.js";

const DB = "ws.procurement";
const { SELECT, UPDATE, INSERT } = cds.ql;

const DECIDED = ["ACCEPTED", "CORRECTED", "REJECTED"];
const CONDITION_TYPES = ["none", "countryIs", "serviceOnSite", "valueAtLeast"];

/** The key values of the bound entity of an action */
function keyOf(req) {
  return req.params?.at(-1) ?? {};
}

const wanted = (req, name) => {
  const columns = req.query?.SELECT?.columns;
  return !columns || columns.some((c) => c === "*" || c.ref?.[0] === name || c.as === name);
};

async function tabOf(code) {
  return SELECT.one.from(`${DB}.WorkbookTabs`).where({ code });
}

/** Number of proposals of a tab in a version, and how many are decided */
async function proposalCounts(version, tab) {
  const rows = await SELECT.from(`${DB}.RuleProposals`).columns("state_code").where({ ruleVersion_version: version, tab_code: tab });
  return { all: rows.length, decided: rows.filter((p) => DECIDED.includes(p.state_code)).length };
}

/** The tabs of a version that are in scope and not signed off */
async function tabsNotSignedOff(version) {
  return SELECT.from(`${DB}.TabReviews`).where({ ruleVersion_version: version, state_code: "IN_REVIEW" });
}

/** "HSE tab, row 302 · On-site installation services · Construction site safety (CDM) · Flag No* · All operating companies" */
async function ruleDescription(rule, locale) {
  if (!rule) return null;
  const group = rule.productGroup_code ? (await names("ProductGroups", [rule.productGroup_code], locale)).get(rule.productGroup_code) : text("RULE_ALL_GROUPS", locale);
  const requirement = (await names("Requirements", [rule.requirement_code], locale)).get(rule.requirement_code);
  const flag = (await names("RuleFlags", [rule.flag_code], locale)).get(rule.flag_code);
  return text("RULE_DESCRIPTION", locale, [await sourceText(rule.tab_code, rule.workbookRow, locale), group, requirement, flag, await scopeText(rule, locale)]);
}

async function scopeText(rule, locale) {
  if (rule.country) return text("RULE_SCOPE_COUNTRY", locale, [country(rule.country, locale)]);
  if (rule.operatingCompany_code) return (await names("OperatingCompanies", [rule.operatingCompany_code], locale)).get(rule.operatingCompany_code);
  return text("RULE_SCOPE_ALL", locale);
}

/** The detail of a history entry of a rule version, in words */
async function historyDetail(row, locale) {
  switch (row.event_code) {
    case "PROPOSAL_DECIDED": {
      const [tab, rowNumber, state] = String(row.detail).split(" ");
      const tabName = (await names("WorkbookTabs", [tab], locale)).get(tab);
      const stateName = (await names("ProposalStates", [state], locale)).get(state);
      return text("HISTORY_PROPOSAL", locale, [tabName, rowNumber, stateName]);
    }
    case "TAB_SIGNED_OFF":
      return text("HISTORY_TAB", locale, [(await names("WorkbookTabs", [row.detail], locale)).get(row.detail)]);
    case "ACTIVATED":
      return row.detail ? text("HISTORY_REPLACES", locale, [row.detail]) : null;
    case "SUPERSEDED":
      return row.detail ? text("HISTORY_SUPERSEDED_BY", locale, [row.detail]) : null;
    default:
      return row.detail;
  }
}

export default class RuleService extends cds.ApplicationService {
  init() {
    const { RuleVersions, TabReviews, RuleProposals, QualificationRules, OpenItems, HistoryEntries } = this.entities;

    // ---------------------------------------------------------------- reads

    this.after("READ", RuleVersions, async (rows, req) => {
      const locale = req.locale;
      for (const r of [rows].flat().filter(Boolean)) {
        if (!r.version) continue;
        const version = await SELECT.one.from(`${DB}.RuleVersions`).where({ version: r.version });
        if (wanted(req, "ruleCount")) {
          r.ruleCount = (await SELECT.one.from(`${DB}.QualificationRules`).columns("count(*) as n").where({ ruleVersion_version: r.version })).n;
        }
        if (wanted(req, "proposalsText")) {
          const all = await SELECT.from(`${DB}.RuleProposals`).columns("state_code").where({ ruleVersion_version: r.version });
          r.proposalsText = all.length ? text("PROPOSALS_DECIDED", locale, [all.filter((p) => DECIDED.includes(p.state_code)).length, all.length]) : text("PROPOSALS_NONE", locale);
        }
        if (wanted(req, "activationNote") || wanted(req, "activatable")) {
          const open = await tabsNotSignedOff(r.version);
          const isOwner = req.user.is("SlmProcessOwner");
          r.activatable = version.state_code === "IN_REVIEW" && open.length === 0 && isOwner;
          const active = await SELECT.one.from(`${DB}.RuleVersions`).where({ state_code: "ACTIVE" });
          if (version.state_code === "ACTIVE") {
            r.activationNote = text("ACTIVATION_ACTIVE", locale, [time(version.activatedAt, locale), version.activatedBy]);
          } else if (version.state_code === "SUPERSEDED") {
            r.activationNote = text("ACTIVATION_SUPERSEDED", locale);
          } else if (open.length) {
            const tabNames = await names("WorkbookTabs", open.map((t) => t.tab_code), locale);
            r.activationNote = text("ACTIVATION_WAITING", locale, [open.map((t) => tabNames.get(t.tab_code)).join(", ")]);
          } else {
            r.activationNote = text(isOwner ? "ACTIVATION_READY" : "ACTIVATION_READY_OTHER", locale, [r.version, active?.version ?? "-"]);
          }
        }
      }
    });

    this.after("READ", TabReviews, async (rows, req) => {
      const locale = req.locale;
      const me = personOf(req.user);
      for (const r of [rows].flat().filter(Boolean)) {
        const version = r.ruleVersion_version;
        const code = r.tab_code;
        if (!version || !code) continue;
        const review = await SELECT.one.from(`${DB}.TabReviews`).where({ ruleVersion_version: version, tab_code: code });
        const tab = await tabOf(code);
        const counts = await proposalCounts(version, code);
        const open = counts.all - counts.decided;
        const owns = tab?.owner === me;
        r.signable = review.state_code === "IN_REVIEW" && open === 0 && owns;
        switch (review.state_code) {
          case "SIGNED_OFF":
            // The state is the word; who signed off and when stand in the column Sign-Off (E6)
            r.stateText = (await names("TabReviewStates", ["SIGNED_OFF"], locale)).get("SIGNED_OFF");
            r.signOffNote = text("SIGN_OFF_BY", locale, [review.signedOffBy, time(review.signedOffAt, locale)]);
            break;
          case "NOT_IN_SCOPE":
            r.stateText = (await names("TabReviewStates", ["NOT_IN_SCOPE"], locale)).get("NOT_IN_SCOPE");
            r.signOffNote = text("SIGN_OFF_NOT_IN_SCOPE", locale);
            break;
          default: {
            const stateName = (await names("TabReviewStates", ["IN_REVIEW"], locale)).get("IN_REVIEW");
            r.stateText = counts.all ? text("TAB_STATE_IN_REVIEW", locale, [stateName, counts.decided, counts.all]) : stateName;
            if (open > 0) r.signOffNote = text("SIGN_OFF_OPEN", locale, [open, counts.all]);
            else if (!owns) r.signOffNote = text("SIGN_OFF_OWNER_ONLY", locale, [tab?.owner, tab?.name]);
            else r.signOffNote = text("SIGN_OFF_POSSIBLE", locale);
          }
        }
      }
    });

    this.after("READ", RuleProposals, async (rows, req) => {
      const locale = req.locale;
      const me = personOf(req.user);
      for (const r of [rows].flat().filter(Boolean)) {
        const key = { ruleVersion_version: r.ruleVersion_version, tab_code: r.tab_code, workbookRow: r.workbookRow };
        if (!key.ruleVersion_version || !key.tab_code || key.workbookRow == null) continue;
        const p = await SELECT.one.from(`${DB}.RuleProposals`).where(key);
        const rule = await SELECT.one.from(`${DB}.QualificationRules`).where(key);
        const tab = await tabOf(p.tab_code);
        const open = p.state_code === "OPEN";
        r.decidable = open && tab?.owner === me;
        r.titleText = await sourceText(p.tab_code, p.workbookRow, locale);
        r.productGroupName = rule?.productGroup_code ? (await names("ProductGroups", [rule.productGroup_code], locale)).get(rule.productGroup_code) : null;
        r.requirementName = rule ? (await names("Requirements", [rule.requirement_code], locale)).get(rule.requirement_code) : null;
        r.flagName = rule ? (await names("RuleFlags", [rule.flag_code], locale)).get(rule.flag_code) : null;
        if (wanted(req, "ruleText")) r.ruleText = await ruleDescription(rule, locale);
        if (open) {
          r.decisionText = text(p.proposedConditionType_code === "none" ? "PROPOSAL_OPEN_MANUAL" : "PROPOSAL_OPEN", locale);
          r.finalConditionText = null;
        } else {
          const stateName = (await names("ProposalStates", [p.state_code], locale)).get(p.state_code);
          r.decisionText = text("PROPOSAL_DECISION", locale, [stateName, p.decidedBy, time(p.decidedAt, locale)]);
          r.finalConditionText = p.state_code === "REJECTED" ? text("PROPOSAL_REJECTED_FLAG", locale) : conditionText(p.finalConditionType_code, p.finalConditionValue, locale);
        }
        if (!open) r.decideNote = text("DECIDE_NOTE_DONE", locale);
        else if (r.decidable) r.decideNote = text("DECIDE_NOTE_OWNER", locale, [tab?.name]);
        else r.decideNote = text("DECIDE_NOTE_OTHER", locale, [tab?.owner, tab?.name]);
      }
    });

    this.after("READ", QualificationRules, async (rows, req) => {
      const locale = req.locale;
      for (const r of [rows].flat().filter(Boolean)) {
        const key = { ruleVersion_version: r.ruleVersion_version, tab_code: r.tab_code, workbookRow: r.workbookRow };
        if (!key.ruleVersion_version || !key.tab_code || key.workbookRow == null) continue;
        const rule = await SELECT.one.from(`${DB}.QualificationRules`).where(key);
        const p = await SELECT.one.from(`${DB}.RuleProposals`).where(key);
        r.scopeText = await scopeText(rule, locale);
        const review = await SELECT.one.from(`${DB}.TabReviews`).where({ ruleVersion_version: key.ruleVersion_version, tab_code: key.tab_code });
        const version = await SELECT.one.from(`${DB}.RuleVersions`).columns("state_code").where({ version: key.ruleVersion_version });
        // A rule of a tab that is not in scope, or not signed off in a version that is no longer in review, takes part in no check
        const tabOutside =
          review?.state_code === "NOT_IN_SCOPE" ? "RULE_TAB_NOT_IN_SCOPE" : review?.state_code === "IN_REVIEW" && version?.state_code !== "IN_REVIEW" ? "RULE_TAB_NOT_SIGNED_OFF" : null;
        if (p?.state_code !== "OPEN" && tabOutside) {
          r.proposalText = text(tabOutside, locale);
          r.proposalCriticality = 0;
          r.conditionText = p ? conditionText(p.finalConditionType_code, p.finalConditionValue, locale) : conditionText(rule.conditionType_code, rule.conditionValue, locale);
        } else if (p?.state_code === "OPEN") {
          r.proposalText = text("PROPOSAL_NOT_DECIDED", locale);
          r.proposalCriticality = 5;
          r.conditionText = text("CONDITION_NOT_DECIDED", locale);
        } else if (p) {
          r.proposalText = (await names("ProposalStates", [p.state_code], locale)).get(p.state_code);
          r.proposalCriticality = 0;
          r.conditionText =
            p.state_code === "REJECTED" ? conditionText("none", null, locale) : conditionText(p.finalConditionType_code, p.finalConditionValue, locale);
        } else {
          r.proposalText = null;
          r.proposalCriticality = 0;
          r.conditionText = conditionText(rule.conditionType_code, rule.conditionValue, locale);
        }
      }
    });

    this.after("READ", HistoryEntries, async (rows, req) => {
      if (!wanted(req, "detailText")) return;
      for (const r of [rows].flat().filter(Boolean)) {
        const row = r.event_code !== undefined && r.detail !== undefined ? r : await SELECT.one.from(`${DB}.HistoryEntries`).where({ ID: r.ID });
        if (row) r.detailText = await historyDetail(row, req.locale);
      }
    });

    // The open items follow the register, the cards, the directory and the rules (D-055)
    this.before("READ", OpenItems, async (req) => {
      await determineScopes(new Date());
      await rebuildOpenItems(req.locale);
    });

    // ---------------------------------------------------------------- proposals

    /** The proposal of an action, after the checks every decision has (architecture 4.4) */
    const decidableProposal = async (req) => {
      const locale = req.locale;
      const k = keyOf(req);
      const key = { ruleVersion_version: k.ruleVersion_version, tab_code: k.tab_code, workbookRow: Number(k.workbookRow) };
      const p = await SELECT.one.from(`${DB}.RuleProposals`).where(key);
      if (!p) return req.reject(404, text("PROPOSAL_NONE", locale));
      const tab = await tabOf(p.tab_code);
      if (tab?.owner !== personOf(req.user)) return req.reject(403, text("RULE_ONLY_OWNER", locale, [tab?.owner, tab?.name]));
      if (p.state_code !== "OPEN") {
        const stateName = (await names("ProposalStates", [p.state_code], locale)).get(p.state_code);
        return req.reject(409, text("PROPOSAL_ALREADY", locale, [tab.name, p.workbookRow, stateName]));
      }
      const review = await SELECT.one.from(`${DB}.TabReviews`).where({ ruleVersion_version: p.ruleVersion_version, tab_code: p.tab_code });
      if (review?.state_code !== "IN_REVIEW") return req.reject(409, text("TAB_NOT_IN_REVIEW", locale, [tab.name]));
      const rule = await SELECT.one.from(`${DB}.QualificationRules`).where(key);
      return { p, key, tab, rule };
    };

    const decide = async (req, found, state, conditionType, conditionValue, message) => {
      const now = new Date().toISOString();
      const person = personOf(req.user);
      const { p, key, tab } = found;
      await UPDATE(`${DB}.RuleProposals`)
        .set({ state_code: state, decidedBy: person, decidedAt: now, finalConditionType_code: conditionType, finalConditionValue: conditionValue })
        .where(key);
      await INSERT.into(`${DB}.HistoryEntries`).entries({
        ID: cds.utils.uuid(),
        objectType: "RuleVersion",
        objectKey: p.ruleVersion_version,
        time: now,
        person,
        event_code: "PROPOSAL_DECIDED",
        detail: `${p.tab_code} ${p.workbookRow} ${state}`,
      });
      req.notify(text(message, req.locale, [tab.name, p.workbookRow]));
      return SELECT.one.from(RuleProposals).where(key);
    };

    // Accept takes the proposed condition
    this.on("acceptProposal", RuleProposals, async (req) => {
      const found = await decidableProposal(req);
      if (!found?.p) return;
      const { p, rule } = found;
      // A proposal without a condition cannot be accepted for a row with the flag No*: it would have no meaning
      if (rule?.flag_code === "NO_STAR" && (p.proposedConditionType_code ?? "none") === "none") {
        return req.reject(400, text("PROPOSAL_ACCEPT_NO_CONDITION", req.locale, [p.workbookRow]));
      }
      return decide(req, found, "ACCEPTED", p.proposedConditionType_code, p.proposedConditionValue, "PROPOSAL_ACCEPTED");
    });

    // Correct takes the owner's condition
    this.on("correctProposal", RuleProposals, async (req) => {
      const found = await decidableProposal(req);
      if (!found?.p) return;
      const locale = req.locale;
      const type = String(req.data.conditionType ?? "").trim();
      let value = String(req.data.conditionValue ?? "").trim() || null;
      if (!CONDITION_TYPES.includes(type)) return req.reject(400, text("CORRECT_NO_TYPE", locale), "conditionType");
      if (type === "none" && found.rule?.flag_code === "NO_STAR") return req.reject(400, text("CORRECT_NONE_NO_STAR", locale, [found.p.workbookRow]), "conditionType");
      if (type === "valueAtLeast") {
        const amount = Number(String(value ?? "").replace(/[\s,.]/g, ""));
        if (!value || !Number.isFinite(amount) || amount <= 0) return req.reject(400, text("CORRECT_VALUE", locale), "conditionValue");
        value = String(amount);
      } else if (type === "countryIs") {
        value = String(value ?? "").toUpperCase();
        if (!/^[A-Z]{2}$/.test(value)) return req.reject(400, text("CORRECT_COUNTRY", locale), "conditionValue");
      } else {
        value = null;
      }
      return decide(req, found, "CORRECTED", type, value, "PROPOSAL_CORRECTED");
    });

    // Reject discards the proposal; the row then applies by its flag alone. Not for No*
    this.on("rejectProposal", RuleProposals, async (req) => {
      const found = await decidableProposal(req);
      if (!found?.p) return;
      if (found.rule?.flag_code === "NO_STAR") return req.reject(400, text("REJECT_NO_STAR", req.locale, [found.p.workbookRow]));
      return decide(req, found, "REJECTED", null, null, "PROPOSAL_REJECTED");
    });

    // ---------------------------------------------------------------- sign-off

    this.on("signOffTab", TabReviews, async (req) => {
      const locale = req.locale;
      const k = keyOf(req);
      const key = { ruleVersion_version: k.ruleVersion_version, tab_code: k.tab_code };
      const review = await SELECT.one.from(`${DB}.TabReviews`).where(key);
      if (!review) return req.reject(404, text("TAB_NONE", locale));
      const tab = await tabOf(review.tab_code);
      if (tab?.owner !== personOf(req.user)) return req.reject(403, text("SIGN_OFF_OWNER_ONLY", locale, [tab?.owner, tab?.name]));
      if (review.state_code !== "IN_REVIEW") {
        const stateName = (await names("TabReviewStates", [review.state_code], locale)).get(review.state_code);
        return req.reject(409, text("TAB_ALREADY", locale, [tab.name, stateName]));
      }
      const counts = await proposalCounts(review.ruleVersion_version, review.tab_code);
      if (counts.decided < counts.all) return req.reject(409, text("SIGN_OFF_REFUSED_OPEN", locale, [tab.name, counts.all - counts.decided]));
      const now = new Date().toISOString();
      const person = personOf(req.user);
      await UPDATE(`${DB}.TabReviews`).set({ state_code: "SIGNED_OFF", signedOffBy: person, signedOffAt: now }).where(key);
      await INSERT.into(`${DB}.HistoryEntries`).entries({
        ID: cds.utils.uuid(),
        objectType: "RuleVersion",
        objectKey: review.ruleVersion_version,
        time: now,
        person,
        event_code: "TAB_SIGNED_OFF",
        detail: review.tab_code,
      });
      req.notify(text("TAB_SIGNED", locale, [tab.name]));
      return SELECT.one.from(TabReviews).where(key);
    });

    // ---------------------------------------------------------------- activation

    this.on("activate", RuleVersions, async (req) => {
      const locale = req.locale;
      const k = keyOf(req);
      const versionKey = k.version ?? k;
      const version = await SELECT.one.from(`${DB}.RuleVersions`).where({ version: versionKey });
      if (!version) return req.reject(404, text("VERSION_NONE", locale));
      if (!req.user.is("SlmProcessOwner")) return req.reject(403, text("ACTIVATE_ONLY_OWNER", locale));
      if (version.state_code !== "IN_REVIEW") {
        const stateName = (await names("RuleVersionStates", [version.state_code], locale)).get(version.state_code);
        return req.reject(409, text("ACTIVATE_STATE", locale, [version.version, stateName]));
      }
      const open = await tabsNotSignedOff(version.version);
      if (open.length) {
        const tabNames = await names("WorkbookTabs", open.map((t) => t.tab_code), locale);
        return req.reject(409, text("ACTIVATE_NOT_SIGNED_OFF", locale, [version.version, open.map((t) => tabNames.get(t.tab_code)).join(", ")]));
      }
      const previous = await SELECT.one.from(`${DB}.RuleVersions`).where({ state_code: "ACTIVE" });
      const { superseded } = await activate(version.version, personOf(req.user));
      req.notify(
        superseded.length
          ? text("ACTIVATED_SUPERSEDED", locale, [version.version, previous?.version ?? "-", superseded.join(", ")])
          : text("ACTIVATED", locale, [version.version, previous?.version ?? "-"]),
      );
      return SELECT.one.from(RuleVersions).where({ version: version.version });
    });

    // Seeded texts written by people, in the language of the request (S12-02, D-064)
    this.after("READ", "*", (rows, req) => localizeRows(rows, req.locale));

    return super.init();
  }
}
