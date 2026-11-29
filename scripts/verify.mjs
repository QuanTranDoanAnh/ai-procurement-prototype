// Runs the verification gates of the prototype in a fixed order and records the result.
//   node scripts/verify.mjs             guardrails, ESLint, Stylelint, UI5 linter, tests
//   node scripts/verify.mjs --ui        the same, then the UI fidelity check (the app must be running)
//   node scripts/verify.mjs --only a,b  only the named steps: guardrails, eslint, stylelint, ui5lint, tests, ui
// Exit code 1 when a step fails. The result is written to docs/control/last-verify.json.
import fs from "node:fs";
import path from "node:path";
import { CONTROL, ROOT, exists, git, readJson, run, writeJson } from "./lib/common.mjs";
import { checkGuardrails } from "./check-guardrails.mjs";

const argv = process.argv.slice(2);
const withUi = argv.includes("--ui");
const only = argv.includes("--only") ? argv[argv.indexOf("--only") + 1].split(",") : null;
const wanted = (name) => (only ? only.includes(name) : name !== "ui" || withUi);
const tail = (text, lines = 40) => text.trim().split(/\r?\n/).slice(-lines).join("\n");
const npx = (args) => run("npx", ["--no-install", ...args]);

/** Folders below app/ that hold a UI5 app (a webapp folder with a manifest). */
function ui5Apps() {
  const apps = [];
  if (!exists("app")) return apps;
  for (const entry of fs.readdirSync(path.join(ROOT, "app"), { withFileTypes: true })) {
    if (entry.isDirectory() && exists(`app/${entry.name}/webapp/manifest.json`)) apps.push(`app/${entry.name}`);
  }
  return apps;
}

const steps = [
  { name: "guardrails", run: () => { const p = checkGuardrails(); return { ok: !p.length, output: p.map((x) => `- ${x}`).join("\n") }; } },
  { name: "eslint", run: () => { const r = npx(["eslint", "."]); return { ok: r.status === 0, output: r.output }; } },
  { name: "stylelint", run: () => { const r = npx(["stylelint", "app/**/*.css", "--allow-empty-input"]); return { ok: r.status === 0, output: r.output }; } },
  { name: "ui5lint", run: () => {
      const apps = ui5Apps();
      if (!apps.length) return { ok: true, skipped: "no UI5 app yet" };
      let ok = true, output = "";
      for (const app of apps) {
        const r = run("npx", ["--no-install", "ui5lint", "--config", path.relative(path.join(ROOT, app), path.join(ROOT, "ui5lint.config.mjs"))], { cwd: path.join(ROOT, app) });
        ok = ok && r.status === 0; output += `${app}\n${r.output}\n`;
      }
      return { ok, output };
    } },
  { name: "tests", run: () => {
      const pkg = readJson(path.join(ROOT, "package.json"));
      if (!pkg.scripts?.test) return { ok: true, skipped: "no test script yet" };
      const r = run("npm", ["test", "--silent"]); return { ok: r.status === 0, output: r.output };
    } },
  { name: "ui", run: async () => {
      const { baseUrl } = readJson(path.join(ROOT, "ui-fidelity.config.json"));
      try { await fetch(baseUrl, { signal: AbortSignal.timeout(5000) }); }
      catch { return { ok: false, output: `The app does not answer at ${baseUrl}. Start it (npm start) in the background, then run the check again.` }; }
      const r = run("node", ["tools/ws-ui-lint/prototype/fidelity-check.mjs"]); return { ok: r.status === 0, output: r.output };
    } },
];

const results = [];
for (const step of steps) {
  if (!wanted(step.name)) continue;
  const res = await step.run();
  results.push({ name: step.name, ok: res.ok, skipped: res.skipped ?? null });
  console.log(`${res.ok ? "PASS" : "FAIL"}  ${step.name}${res.skipped ? `  (skipped: ${res.skipped})` : ""}`);
  if (!res.ok && res.output) console.log(tail(res.output).split("\n").map((l) => `      ${l}`).join("\n"));
}
const ok = results.every((r) => r.ok);
if (!only) {
  writeJson(path.join(CONTROL, "last-verify.json"), { ok, ui: withUi, time: new Date().toISOString(), commit: git(["rev-parse", "--short", "HEAD"]), dirty: !!git(["status", "--porcelain"]), steps: results });
}
console.log(ok ? "\nAll gates passed." : "\nA gate failed. Fix the cause. Do not weaken the check (docs/process/WORKFLOW.md, section 5).");
process.exit(ok ? 0 : 1);
