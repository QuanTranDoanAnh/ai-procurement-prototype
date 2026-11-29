// eslint-plugin-ws-ui: lint rules for the UI design standards of the AI Workspace for Supplier Evaluation.
import fs from "node:fs";
import path from "node:path";
import { textParser } from "./lib/core.mjs";
import xmlRules from "./rules/xml.mjs";
import otherRules from "./rules/other.mjs";
import jsRules from "./rules/js.mjs";

const rules = { ...xmlRules, ...otherRules, ...jsRules };
const plugin = { meta: { name: "eslint-plugin-ws-ui", version: "1.2.0" }, rules, parsers: { text: textParser } };

// Requirements with level SHOULD are reported as warnings, all others as errors.
const WARN = new Set(["xml-no-fixed-width", "manifest-flex-enabled", "i18n-text-type"]);
const pick = (prefix) => Object.fromEntries(Object.keys(rules).filter((n) => n.startsWith(prefix)).map((n) => [`ws-ui/${n}`, WARN.has(n) ? "warn" : "error"]));

function projectSettings(cwd) {
  try { return JSON.parse(fs.readFileSync(path.join(cwd, "ws-ui.config.json"), "utf8")); } catch { return {}; }
}

/**
 * Flat config for ESLint 9 or later.
 * options.cwd: folder that contains ws-ui.config.json (default: process.cwd()).
 * options.settings: values that override ws-ui.config.json.
 */
export function recommended(options = {}) {
  const settings = { wsUi: { ...projectSettings(options.cwd ?? process.cwd()), ...(options.settings ?? {}) } };
  const base = { plugins: { "ws-ui": plugin }, settings };
  const text = { ...base, languageOptions: { parser: textParser } };
  return [
    { ignores: ["**/node_modules/**", "**/dist/**", "**/gen/**", "**/resources/**"] },
    { ...text, files: ["**/*.view.xml", "**/*.fragment.xml"], rules: pick("xml-") },
    { ...text, files: ["**/webapp/manifest.json"], rules: pick("manifest-") },
    { ...text, files: ["**/webapp/**/*.html"], rules: pick("html-") },
    { ...text, files: ["**/i18n/*.properties"], rules: pick("i18n-") },
    { ...text, files: ["**/*.cds"], rules: pick("cds-") },
    { ...base, files: ["**/webapp/**/*.js", "**/webapp/**/*.mjs"], rules: { ...pick("js-"), "no-alert": "error" } },
  ];
}

plugin.configs = { get recommended() { return recommended(); } };
export { rules };
export default plugin;
