// Checks that the limits of the project have not been loosened and that suppressed rules are approved.
// Exit code 1 when a guardrail is broken. Used by scripts/verify.mjs and by the Stop hook.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { BRANCH_PATTERN, currentBranch } from "./branch.mjs";
import { ROOT, codeFiles, compareVersions, exists, guardrails, readJson, readText, status, tableRows } from "./lib/common.mjs";

export function checkGuardrails({ alsoRequireScreensOf = null } = {}) {
  const g = guardrails(); const problems = [];
  const fail = (message) => problems.push(message);
  // Slices whose results must be present: handed over, accepted, or the one being verified now.
  const needed = status().slices.filter((s) => ["ready_for_review", "accepted"].includes(s.state) || s.id === alsoRequireScreensOf);

  // 1. Fidelity configuration
  if (!exists("ui-fidelity.config.json")) fail("ui-fidelity.config.json is missing.");
  else {
    const f = readJson(path.join(ROOT, "ui-fidelity.config.json"));
    if ((f.customCssBudget ?? 80) > g.fidelity.customCssBudgetMax) fail(`ui-fidelity.config.json: customCssBudget ${f.customCssBudget} is above the limit ${g.fidelity.customCssBudgetMax}.`);
    if ((f.maxProjectControlTypes ?? 6) > g.fidelity.maxProjectControlTypesMax) fail(`ui-fidelity.config.json: maxProjectControlTypes ${f.maxProjectControlTypes} is above the limit ${g.fidelity.maxProjectControlTypesMax}.`);
    if (f.requireShell === false) fail("ui-fidelity.config.json: requireShell must stay true.");
    for (const theme of f.allowedThemes ?? []) if (!g.fidelity.allowedThemes.includes(theme)) fail(`ui-fidelity.config.json: theme ${theme} is not allowed.`);
    for (const key of ["allowedLibraries", "forbiddenText", "ignoreFailedRequests", "contentRoots", "shellSelector", "iconFonts", "fontPrefix", "allowedAssetHosts", "statusWords"]) {
      if (key in f) fail(`ui-fidelity.config.json: "${key}" overrides a default of the check. Remove it, or ask the project owner to change the default.`);
    }
    const viewports = f.viewports ?? [];
    for (const name of g.fidelity.requiredViewports) if (!viewports.some((v) => v.name === name)) fail(`ui-fidelity.config.json: viewport "${name}" is missing.`);
    const desktop = viewports.find((v) => v.name === "desktop");
    if (desktop && desktop.density !== g.fidelity.desktopDensity) fail(`ui-fidelity.config.json: the desktop viewport must check density ${g.fidelity.desktopDensity}.`);
    const screens = new Set((f.screens ?? []).map((s) => s.name));
    for (const s of f.screens ?? []) if (s.shell === false) fail(`ui-fidelity.config.json: screen "${s.name}" switches the shell check off.`);
    for (const slice of needed) for (const name of g.requiredScreens[slice.id] ?? []) {
      if (!screens.has(name)) fail(`ui-fidelity.config.json: screen "${name}" is required for slice ${slice.id} and is not registered.`);
    }
  }

  // 2. Lint configuration
  if (!exists("ws-ui.config.json")) fail("ws-ui.config.json is missing.");
  else {
    const w = readJson(path.join(ROOT, "ws-ui.config.json"));
    if (compareVersions(w.minUI5Version ?? "0", g.lint.minUI5VersionAtLeast) < 0) fail(`ws-ui.config.json: minUI5Version ${w.minUI5Version} is below ${g.lint.minUI5VersionAtLeast}.`);
    for (const locale of g.lint.locales) if (!(w.locales ?? []).includes(locale)) fail(`ws-ui.config.json: locale "${locale}" is missing.`);
    if (w.requireFlexibleColumnLayout !== g.lint.requireFlexibleColumnLayout) fail("ws-ui.config.json: requireFlexibleColumnLayout must stay true.");
    if (w.classPrefix !== g.lint.classPrefix) fail(`ws-ui.config.json: classPrefix must stay "${g.lint.classPrefix}".`);
    const apps = w.apps ?? {};
    const templateCount = Object.keys(w.feTemplates ?? {}).length + Object.values(apps).reduce((n, a) => n + Object.keys(a.feTemplates ?? {}).length, 0);
    if (templateCount < g.lint.minFeTemplates) fail(`ws-ui.config.json: feTemplates must name at least ${g.lint.minFeTemplates} routing targets.`);
    // Apps of the prototype architecture: each stays registered with its SAP Fiori elements targets.
    // A requirement under "fromSlice" applies once that slice is verified, handed over or accepted,
    // because a screen cannot be registered before the slice that builds it. An app with "requiredFrom"
    // must be registered only from that slice on.
    for (const [id, base] of Object.entries(g.lint.requiredApps ?? {})) {
      if (base.requiredFrom && !needed.some((s) => s.id === base.requiredFrom)) continue;
      const need = { ...base };
      for (const slice of needed) Object.assign(need, base.fromSlice?.[slice.id] ?? {});
      const app = apps[id];
      if (!app) { fail(`ws-ui.config.json: app "${id}" must be registered under "apps".`); continue; }
      const templates = Object.values(app.feTemplates ?? {});
      if (templates.length < need.minFeTemplates) fail(`ws-ui.config.json: app "${id}" must name at least ${need.minFeTemplates} routing targets.`);
      if (templates.some((t) => !String(t).startsWith("sap.fe.templates."))) fail(`ws-ui.config.json: every routing target of app "${id}" must use a SAP Fiori elements template.`);
      if (need.flexibleColumnLayout && app.flexibleColumnLayout === false) fail(`ws-ui.config.json: app "${id}" must keep the flexible column layout.`);
    }
  }

  // 3. npm scripts that the gates rely on
  const pkg = readJson(path.join(ROOT, "package.json"));
  for (const [name, expected] of Object.entries(g.requiredScripts)) {
    if (pkg.scripts?.[name] !== expected) fail(`package.json: script "${name}" must be exactly: ${expected}`);
  }

  // 4. The slice in work is built on its own branch, named by the convention
  const branch = currentBranch();
  const inWork = status().slices.find((s) => ["in_progress", "rework", "ready_for_review"].includes(s.state));
  if (branch !== null && inWork) {
    if (!BRANCH_PATTERN.test(branch)) fail(`The current branch "${branch}" does not follow the convention ${g.git?.branchConvention ?? "<feature|docs>/YYYYMMDD_NN_<summary>"}.`);
    else if (inWork.branch && inWork.branch !== branch) fail(`Slice ${inWork.id} belongs to branch ${inWork.branch}; the current branch is ${branch}.`);
  }

  // 5. Suppressed rules need an approved deviation
  const approved = new Set(tableRows("docs/control/DEVIATIONS.md").filter((r) => (r.status ?? "").toLowerCase() === "approved").map((r) => r.id));
  for (const file of codeFiles([".js", ".mjs", ".ts", ".xml", ".css", ".cds", ".properties", ".html", ".json"])) {
    const lines = fs.readFileSync(path.join(ROOT, file), "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      if (!/(eslint|stylelint)-disable/.test(line)) return;
      const where = `${file}:${i + 1}`;
      if (!/(eslint|stylelint)-disable-(next-)?line/.test(line)) return fail(`${where}: a rule is switched off for a whole file or block. Only single lines may be exempted.`);
      const id = line.match(/DEV-\d{3}/)?.[0];
      if (!id) return fail(`${where}: suppressed rule without a deviation ID (DEV-nnn).`);
      if (!approved.has(id)) fail(`${where}: ${id} is not an approved entry in docs/control/DEVIATIONS.md.`);
    });
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = checkGuardrails();
  if (!problems.length) { console.log("Guardrails: ok"); process.exit(0); }
  console.error(`Guardrails: ${problems.length} problem(s)\n` + problems.map((p) => `  - ${p}`).join("\n"));
  process.exit(1);
}
