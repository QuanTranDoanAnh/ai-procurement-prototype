// For the project owner. Prints what to look at before accepting a slice:
// status, last verification, changes to protected files, suppressed rules, open items.
import path from "node:path";
import { CONTROL, codeFiles, exists, git, guardrails, readJson, readText, status, tableRows } from "./lib/common.mjs";
import { checkGuardrails } from "./check-guardrails.mjs";
import fs from "node:fs";
import { ROOT } from "./lib/common.mjs";

const g = guardrails(); const data = status();
const section = (title) => console.log(`\n== ${title}`);

section("Slices");
for (const s of data.slices) console.log(`  ${s.id}  ${s.state.padEnd(17)} ${s.title}`);

section("Last verification");
if (!exists("docs/control/last-verify.json")) console.log("  none");
else {
  const v = readJson(path.join(CONTROL, "last-verify.json"));
  console.log(`  ${v.ok ? "passed" : "FAILED"} at ${v.time}, UI check ${v.ui ? "included" : "NOT included"}, commit ${v.commit ?? "-"}${v.dirty ? " (uncommitted changes at that time)" : ""}`);
  for (const step of v.steps) console.log(`    ${step.ok ? "pass" : "FAIL"}  ${step.name}${step.skipped ? `  (skipped: ${step.skipped})` : ""}`);
}

section("Guardrails now");
const problems = checkGuardrails();
console.log(problems.length ? problems.map((p) => `  - ${p}`).join("\n") : "  ok");

section("Changes to protected files (should be empty unless you made them)");
const tags = (git(["tag", "--list", "accepted-*", "--sort=-creatordate"]) ?? "").split("\n").filter(Boolean);
const base = tags[0] ?? git(["rev-list", "--max-parents=0", "HEAD"])?.split("\n")[0];
if (!base) console.log("  no git history yet");
else {
  const diff = git(["diff", "--stat", base, "--", ...g.protectedPaths]) || "";
  const untracked = git(["status", "--porcelain", "--", ...g.protectedPaths]) || "";
  console.log(`  compared with ${tags[0] ?? "the first commit"}`);
  console.log(diff || untracked ? [diff, untracked].filter(Boolean).join("\n").split("\n").map((l) => `  ${l}`).join("\n") : "  none");
}

section("Suppressed lint rules in the code");
let count = 0;
for (const file of codeFiles()) {
  fs.readFileSync(path.join(ROOT, file), "utf8").split(/\r?\n/).forEach((line, i) => {
    if (/(eslint|stylelint)-disable/.test(line)) { count++; console.log(`  ${file}:${i + 1}  ${line.trim().slice(0, 110)}`); }
  });
}
if (!count) console.log("  none");

section("Open items");
for (const [label, rel] of [["Defects", "docs/control/DEFECTS.md"], ["Questions", "docs/control/QUESTIONS.md"], ["Decisions", "docs/control/DECISIONS.md"], ["Deviations", "docs/control/DEVIATIONS.md"]]) {
  const rows = tableRows(rel).filter((r) => ["open", "proposed"].includes((r.status ?? "").toLowerCase()));
  console.log(`  ${label}: ${rows.length}`);
  for (const r of rows) console.log(`    ${r.id}  ${(r.title ?? r.question ?? r.decision ?? r.rule ?? "").slice(0, 90)}`);
}

section("Next");
const ready = data.slices.find((s) => s.state === "ready_for_review");
console.log(ready
  ? `  Read docs/control/handovers/${ready.id}.md, look at ui-fidelity/shots/, run the demo steps of the slice.\n  Then: npm run accept -- ${ready.id}   or   npm run reject -- ${ready.id} "what to change"`
  : "  No slice is waiting for review.");
if (!readText("docs/control/ACCEPTANCE.md")) console.log("  docs/control/ACCEPTANCE.md is missing.");
