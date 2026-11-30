// Rules for manifest.json, HTML start pages, i18n properties and CDS annotations.
import fs from "node:fs";
import path from "node:path";
import { textRule, reportAt, parseProperties, readPropertiesFile, compareVersions } from "../lib/core.mjs";

const LEGACY_HINT = "Use a Horizon theme or the customer's theme; the launchpad sets the theme in production.";

// Settings of the app a manifest belongs to. A project with one app sets "feTemplates" and
// "requireFlexibleColumnLayout" at the top level. A project with several apps lists them under
// "apps", keyed by sap.app/id; each app may set "feTemplates" and "flexibleColumnLayout".
// When "apps" is used, every manifest must belong to a registered app.
function appSettings(c, manifest) {
  const id = manifest["sap.app"]?.id ?? "";
  const apps = c.apps ?? {};
  if (!Object.keys(apps).length) return { id, feTemplates: c.feTemplates ?? {}, flexibleColumnLayout: c.requireFlexibleColumnLayout };
  const app = apps[id];
  if (!app) return { id, unregistered: true, feTemplates: {}, flexibleColumnLayout: c.requireFlexibleColumnLayout };
  return { id, feTemplates: app.feTemplates ?? {}, flexibleColumnLayout: app.flexibleColumnLayout ?? c.requireFlexibleColumnLayout };
}

function manifestRule(description, requirements, check) {
  return textRule(description, requirements, (context, text, c) => {
    let manifest;
    try { manifest = JSON.parse(text); } catch { return; }
    const at = (key, message) => { const i = text.indexOf(`"${key}"`); reportAt(context, i < 0 ? 0 : i, i < 0 ? 1 : key.length + 2, message); };
    check({ manifest, at, c, context });
  });
}

const manifestRules = {
  "manifest-min-ui5-version": manifestRule("The app declares the pinned minimum SAPUI5 version.", ["UI-FND-02"], ({ manifest, at, c }) => {
    const v = manifest["sap.ui5"]?.dependencies?.minUI5Version;
    if (!v) at("dependencies", `sap.ui5/dependencies/minUI5Version is missing. Expected ${c.minUI5Version} or higher.`);
    else if (compareVersions(v, c.minUI5Version) < 0) at("minUI5Version", `minUI5Version ${v} is below the project baseline ${c.minUI5Version}.`);
  }),

  "manifest-fe-templates": manifestRule("Screens use the SAP Fiori elements floorplan assigned to them.", ["UI-FND-01", "UI-FLP-01"], ({ manifest, at, c }) => {
    const app = appSettings(c, manifest);
    if (app.unregistered) { at("sap.app", `App "${app.id}" is not registered under "apps" in ws-ui.config.json. Register it with its routing targets.`); return; }
    const targets = manifest["sap.ui5"]?.routing?.targets ?? {};
    for (const [target, template] of Object.entries(app.feTemplates)) {
      const t = targets[target];
      if (!t) at("targets", `Routing target "${target}" is missing. It must use ${template}.`);
      else if (t.name !== template) at(target, `Routing target "${target}" must use ${template}, found ${t.name ?? "no template"}.`);
    }
  }),

  "manifest-fcl": manifestRule("The app uses the flexible column layout where a detail opens beside its parent.", ["UI-FLP-02"], ({ manifest, at, c }) => {
    if (!appSettings(c, manifest).flexibleColumnLayout) return;
    const routing = manifest["sap.ui5"]?.routing?.config ?? {};
    if (!routing.flexibleColumnLayout) at("routing", "sap.ui5/routing/config/flexibleColumnLayout is missing. The detail must open in a second column.");
  }),

  "manifest-launchpad": manifestRule("The app is started from the launchpad through intent-based navigation.", ["UI-FND-03"], ({ manifest, at }) => {
    const inbounds = manifest["sap.app"]?.crossNavigation?.inbounds;
    if (!inbounds || !Object.keys(inbounds).length) at("sap.app", "sap.app/crossNavigation/inbounds is missing. The app must be reachable from SAP Build Work Zone by intent.");
  }),

  "manifest-flex-enabled": manifestRule("UI adaptation and variant management are enabled.", ["UI-FND-06"], ({ manifest, at }) => {
    if (manifest["sap.ui5"]?.flexEnabled !== true) at("sap.ui5", "sap.ui5/flexEnabled must be true.");
  }),

  "manifest-device-density": manifestRule("The app supports desktop and tablet, in compact and cozy density.", ["UI-FLP-04"], ({ manifest, at }) => {
    const devices = manifest["sap.ui"]?.deviceTypes ?? {};
    for (const d of ["desktop", "tablet"]) if (devices[d] !== true) at("deviceTypes", `sap.ui/deviceTypes/${d} must be true.`);
    const density = manifest["sap.ui5"]?.contentDensities ?? {};
    for (const d of ["compact", "cozy"]) if (density[d] !== true) at("contentDensities", `sap.ui5/contentDensities/${d} must be true.`);
  }),

  "manifest-i18n-locales": manifestRule("The i18n model declares the supported languages and a fallback.", ["UI-TXT-02"], ({ manifest, at, c }) => {
    const settings = manifest["sap.ui5"]?.models?.i18n?.settings ?? {};
    const supported = settings.supportedLocales ?? [];
    const missing = c.locales.filter((l) => !supported.includes(l));
    if (missing.length) at("i18n", `i18n model: supportedLocales must include ${missing.join(", ")}.`);
    if (settings.fallbackLocale === undefined) at("i18n", "i18n model: fallbackLocale must be set.");
  }),
};

const htmlRules = {
  "html-no-fixed-theme": textRule("Start pages do not force a legacy or unknown theme.", ["UI-THM-01"], (context, text, c) => {
    const allowed = [...c.allowedThemes, c.customerTheme].filter(Boolean);
    for (const m of text.matchAll(/data-sap-ui-theme\s*=\s*["']([^"']+)["']/g)) {
      if (!allowed.includes(m[1])) reportAt(context, m.index, m[0].length, `Theme "${m[1]}" is not allowed. ${LEGACY_HINT}`);
    }
  }),
};

const isBase = (file) => /^i18n\.properties$/.test(path.basename(file));
const wholeWord = (word, flags = "") => new RegExp(`(^|[^\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, `u${flags}`);

const i18nRules = {
  "i18n-locale-parity": textRule("Every language file has the same keys as the base file.", ["UI-TXT-02"], (context, text, c) => {
    const file = context.filename, dir = path.dirname(file);
    const own = parseProperties(text);
    if (isBase(file)) {
      for (const locale of c.locales) {
        const other = path.join(dir, `i18n_${locale}.properties`);
        const entries = readPropertiesFile(other);
        if (!entries) { reportAt(context, 0, 1, `Language file i18n_${locale}.properties is missing.`); continue; }
        const keys = new Set(entries.map((e) => e.key));
        for (const e of own) if (!keys.has(e.key)) reportAt(context, e.index, e.key.length, `Key "${e.key}" is missing in i18n_${locale}.properties.`);
      }
    } else if (fs.existsSync(path.join(dir, "i18n.properties"))) {
      const base = new Set(readPropertiesFile(path.join(dir, "i18n.properties")).map((e) => e.key));
      for (const e of own) if (!base.has(e.key)) reportAt(context, e.index, e.key.length, `Key "${e.key}" does not exist in the base file i18n.properties.`);
    }
  }),

  "i18n-text-type": textRule("Every text in the base file carries a text-type comment for translators.", ["UI-TXT-03"], (context, text) => {
    if (!isBase(context.filename)) return;
    for (const e of parseProperties(text)) {
      if (!/^#[XY][A-Z]{3}(,\s*\d+)?(\s*:.*)?$/.test(e.comment)) reportAt(context, e.index, e.key.length, `Key "${e.key}" needs a text-type comment on the line above, for example "#XBUT: Button in case review".`);
    }
  }),

  "i18n-ai-label": textRule("Labels of AI actions do not contain the word AI.", ["UI-AI-04"], (context, text, c) => {
    for (const e of parseProperties(text)) {
      if (!e.key.startsWith(c.aiActionKeyPrefix)) continue;
      const hit = c.aiLabelForbiddenWords.find((w) => wholeWord(w).test(e.value));
      if (hit) reportAt(context, e.index, e.key.length, `AI action label must not contain "${hit}". The AI icon already marks the action.`);
    }
  }),

  "i18n-terminology": textRule("Texts use the agreed terms of the shared glossary.", ["UI-CON-01"], (context, text, c) => {
    for (const e of parseProperties(text)) {
      for (const [banned, preferred] of Object.entries(c.terminology)) {
        if (wholeWord(banned, "i").test(e.value)) reportAt(context, e.index, e.key.length, `Use "${preferred}" instead of "${banned}" (shared glossary).`);
      }
    }
  }),
};

const cdsRules = {
  "cds-no-hardcoded-label": textRule("Labels in CDS annotations come from i18n.", ["UI-TXT-01"], (context, text) => {
    const re = /(@title|@Common\.Label|@description|\b(?:Label|TypeName|TypeNamePlural)\b)\s*:\s*'([^']*)'/g;
    for (const m of text.matchAll(re)) {
      if (!m[2].startsWith("{i18n>") && /\p{L}/u.test(m[2])) reportAt(context, m.index, m[0].length, `Hard-coded label "${m[2]}". Use an i18n reference such as '{i18n>key}'.`);
    }
  }),

  "cds-criticality-icon": textRule("Criticality is shown with an icon, not by colour alone.", ["UI-A11Y-06"], (context, text) => {
    for (const m of text.matchAll(/CriticalityRepresentation\s*:\s*#WithoutIcon/g)) reportAt(context, m.index, m[0].length, "Criticality must keep its icon. Colour alone is not enough.");
  }),
};

export default { ...manifestRules, ...htmlRules, ...i18nRules, ...cdsRules };
