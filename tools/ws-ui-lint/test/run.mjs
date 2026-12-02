// Self-test: the good fixture must be clean, the bad fixture must trigger every rule,
// and every lint rule must be mapped to a requirement and the other way round.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { ESLint } from "eslint";
import stylelint from "stylelint";
import plugin, { recommended } from "../plugin/index.mjs";
import stylelintConfig from "../stylelint.config.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name) => path.join(here, "fixtures", name);
const settings = { feTemplates: { Worklist: "sap.fe.templates.ListReport", CaseReview: "sap.fe.templates.ObjectPage" } };
let failed = 0;
const check = (ok, label, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `\n      ${detail}`}`); if (!ok) failed++; };

async function eslintRun(name) {
  const cwd = fixture(name);
  const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: recommended({ cwd, settings }) });
  const results = await eslint.lintFiles(["."]);
  return results.flatMap((r) => r.messages.map((m) => ({ file: path.relative(cwd, r.filePath), ...m })));
}
async function stylelintRun(name) {
  const res = await stylelint.lint({ files: path.join(fixture(name), "webapp/css/*.css"), config: stylelintConfig });
  return res.results.flatMap((r) => r.warnings);
}

const good = await eslintRun("good");
check(good.length === 0, "ESLint: good fixture has no findings", good.map((m) => `${m.file}:${m.line} ${m.ruleId} ${m.message}`).join("\n      "));

const bad = await eslintRun("bad");
const fired = new Set(bad.map((m) => m.ruleId));
const expected = [...Object.keys(plugin.rules).map((r) => `ws-ui/${r}`), "no-alert"];
const silent = expected.filter((r) => !fired.has(r));
check(silent.length === 0, `ESLint: bad fixture triggers all ${expected.length} rules`, `not triggered: ${silent.join(", ")}`);
check(!bad.some((m) => m.fatal), "ESLint: no parsing errors", bad.filter((m) => m.fatal).map((m) => `${m.file}: ${m.message}`).join("; "));

// A project with several apps: targets and the flexible column layout are checked per app.
async function manifestFindings(wsUi) {
  const cwd = fixture("good");
  const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: recommended({ cwd, settings: wsUi }) });
  const results = await eslint.lintFiles(["webapp/manifest.json"]);
  return results.flatMap((r) => r.messages.map((m) => `${m.ruleId}: ${m.message}`));
}
const goodAppId = JSON.parse(fs.readFileSync(path.join(fixture("good"), "webapp/manifest.json"), "utf8"))["sap.app"].id;
const ownApp = { [goodAppId]: { feTemplates: settings.feTemplates, flexibleColumnLayout: true } };
const otherApp = { "ws.other": { feTemplates: { OtherList: "sap.fe.templates.ListReport" }, flexibleColumnLayout: true } };
const perApp = await manifestFindings({ apps: { ...ownApp, ...otherApp } });
check(perApp.length === 0, "Several apps: a manifest is checked against its own targets only", perApp.join("\n      "));
const unregistered = await manifestFindings({ apps: otherApp });
check(unregistered.some((m) => m.includes("is not registered")), "Several apps: a manifest of an unregistered app is reported", unregistered.join("\n      "));
const wrongTarget = await manifestFindings({ apps: { [goodAppId]: { feTemplates: { Missing: "sap.fe.templates.ListReport" } } } });
check(wrongTarget.some((m) => m.includes('"Missing" is missing')), "Several apps: a missing target of the own app is reported", wrongTarget.join("\n      "));

const goodCss = await stylelintRun("good");
check(goodCss.length === 0, "Stylelint: good fixture has no findings", goodCss.map((w) => w.text).join("; "));
const badCss = new Set((await stylelintRun("bad")).map((w) => w.rule));
const cssRules = Object.keys(stylelintConfig.rules);
const cssSilent = cssRules.filter((r) => !badCss.has(r));
check(cssSilent.length === 0, `Stylelint: bad fixture triggers all ${cssRules.length} rules`, `not triggered: ${cssSilent.join(", ")}`);

const ui5 = (name) => spawnSync(process.execPath, [path.join(here, "../node_modules/@ui5/linter/bin/ui5lint.js"), "--config", path.relative(fixture(name), path.join(here, "../ui5lint.config.mjs"))], { cwd: fixture(name), encoding: "utf8" });
const ui5Good = ui5("good");
check(ui5Good.status === 0, "UI5 linter: good fixture has no findings", (ui5Good.stdout + ui5Good.stderr).trim().split("\n").slice(0, 12).join("\n      "));
const ui5Bad = ui5("bad");
check(ui5Bad.status === 1 && (ui5Bad.stdout + ui5Bad.stderr).includes("UI5 linter report"), "UI5 linter: bad fixture has findings", (ui5Bad.stdout + ui5Bad.stderr).trim().slice(0, 300));

const allRequirements = JSON.parse(fs.readFileSync(path.join(here, "../requirements.json"), "utf8")).requirements;
const catalogue = allRequirements.filter((r) => !r.withdrawn);
const withdrawnWithRule = allRequirements.filter((r) => r.withdrawn && r.lint.length);
check(withdrawnWithRule.length === 0, "Catalogue: a withdrawn requirement has no lint rule", withdrawnWithRule.map((r) => r.id).join(", "));
const mapped = new Set(catalogue.flatMap((r) => r.lint));
const known = new Set([...expected.map((r) => (r === "no-alert" ? "eslint:no-alert" : r)), ...cssRules.map((r) => `stylelint:${r}`), "ui5lint"]);
const unmapped = [...known].filter((r) => !mapped.has(r));
const unknown = [...mapped].filter((r) => !known.has(r));
check(unmapped.length === 0, "Mapping: every lint rule belongs to a requirement", unmapped.join(", "));
check(unknown.length === 0, "Mapping: every rule named in the catalogue exists", unknown.join(", "));
const ids = new Set(catalogue.map((r) => r.id));
const metaIds = Object.entries(plugin.rules).flatMap(([n, r]) => r.meta.docs.requirements.map((id) => [n, id]));
const wrong = metaIds.filter(([n, id]) => !ids.has(id) || !catalogue.find((r) => r.id === id).lint.includes(`ws-ui/${n}`));
check(wrong.length === 0, "Mapping: rule metadata and catalogue agree", wrong.map(([n, id]) => `${n} -> ${id}`).join(", "));
const severities = Object.assign({}, ...recommended({ cwd: fixture("good") }).map((c) => c.rules ?? {}));
const levelOf = (n) => plugin.rules[n].meta.docs.requirements.every((id) => catalogue.find((r) => r.id === id).level === "SHOULD") ? "warn" : "error";
const badSeverity = Object.keys(plugin.rules).filter((n) => severities[`ws-ui/${n}`] !== levelOf(n));
check(badSeverity.length === 0, "Severity: MUST is an error, SHOULD is a warning", badSeverity.join(", "));
const lintOnly = catalogue.filter((r) => r.verify.includes("lint") !== r.lint.length > 0);
check(lintOnly.length === 0, "Catalogue: 'lint' verification matches listed rules", lintOnly.map((r) => r.id).join(", "));

console.log(`\n${catalogue.length} requirements in force, ${catalogue.filter((r) => r.lint.length).length} with automated checks, ${expected.length} ESLint rules, ${cssRules.length} Stylelint rules.`);
console.log(`Findings in bad fixture: ${bad.length} (ESLint).`);
process.exit(failed ? 1 : 0);
