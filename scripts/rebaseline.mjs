// For the project owner only. Applies a re-baseline of the brief to the control documents:
// closes slices that are no longer built as "superseded", adds the new slices, and records the decisions.
//   node scripts/rebaseline.mjs                       shows what would change; changes nothing
//   node scripts/rebaseline.mjs --apply               applies it; the new decisions get the status "proposed"
//   node scripts/rebaseline.mjs --apply --approve     applies it; the new decisions get the status "approved"
// The plan is read from docs/control/rebaseline.json. Claude Code must not run this script; the guard hook blocks it.
import fs from "node:fs";
import path from "node:path";
import { CONTROL, ROOT, git, readJson, saveStatus, status, today } from "./lib/common.mjs";

const argv = process.argv.slice(2);
const apply = argv.includes("--apply");
const approve = argv.includes("--approve");
const die = (message) => { console.error(message); process.exit(1); };

const planFile = path.join(CONTROL, "rebaseline.json");
if (!fs.existsSync(planFile)) die("docs/control/rebaseline.json is missing.");
const plan = readJson(planFile);
const data = status();
if ((data.rebaselines ?? []).some((r) => r.id === plan.id)) die(`Re-baseline "${plan.id}" is already applied (docs/control/status.json).`);

const changes = [];
// 1. Slices that are no longer built
for (const [id, reason] of Object.entries(plan.supersede ?? {})) {
  const slice = data.slices.find((s) => s.id === id);
  if (!slice) { changes.push(`Slice ${id}: not in status.json, nothing to close.`); continue; }
  if (slice.state === "accepted") die(`Slice ${id} is accepted. An accepted slice is not superseded; remove it from "supersede" in docs/control/rebaseline.json.`);
  changes.push(`Slice ${id}: ${slice.state} -> superseded (${reason})`);
  if (apply) { slice.stateBefore = slice.state; slice.state = "superseded"; slice.supersededAt = new Date().toISOString(); slice.supersededBy = plan.id; slice.reason = reason; }
}
// 2. New slices
for (const add of plan.add ?? []) {
  if (data.slices.some((s) => s.id === add.id)) { changes.push(`Slice ${add.id}: already present.`); continue; }
  if (!fs.existsSync(path.join(ROOT, `docs/slices/${add.id}.md`))) die(`docs/slices/${add.id}.md is missing. Copy the specifications of the re-baseline first.`);
  changes.push(`Slice ${add.id}: added as not_started (${add.title})`);
  if (apply) data.slices.push({ id: add.id, title: add.title, state: "not_started" });
}
// 3. Decisions
const decisionsFile = path.join(CONTROL, "DECISIONS.md");
const lines = fs.readFileSync(decisionsFile, "utf8").split(/\r?\n/);
const rowIndex = (id) => lines.findIndex((l) => new RegExp(`^\\|\\s*${id}\\s*\\|`).test(l));
const numbers = lines.map((l) => l.match(/^\|\s*D-(\d{3})\s*\|/)?.[1]).filter(Boolean).map(Number);
let next = Math.max(0, ...numbers) + 1;
const lastRow = lines.reduce((last, l, i) => (/^\|\s*D-\d{3}\s*\|/.test(l) ? i : last), -1);
if (lastRow < 0) die("docs/control/DECISIONS.md has no decision table.");
const newRows = []; const ids = {};
for (const d of plan.decisions ?? []) {
  const id = `D-${String(next++).padStart(3, "0")}`; ids[d.key] = id;
  const text = d.decision.replace(/\|/g, "/");
  newRows.push(`| ${id} | ${text} | ${d.slice} | ${approve ? "approved" : "proposed"} | ${today()} |`);
  changes.push(`Decision ${id} (${approve ? "approved" : "proposed"}): ${text.slice(0, 90)}${text.length > 90 ? "…" : ""}`);
}
for (const [oldId, key] of Object.entries(plan.replaces ?? {})) {
  const i = rowIndex(oldId);
  if (i < 0) { changes.push(`Decision ${oldId}: not found, left alone.`); continue; }
  const cells = lines[i].split("|");
  if (cells.length < 6) { changes.push(`Decision ${oldId}: row has an unexpected form, left alone.`); continue; }
  const current = cells[4].trim().toLowerCase();
  if (current === "superseded" || current === "rejected") { changes.push(`Decision ${oldId}: already ${current}.`); continue; }
  changes.push(`Decision ${oldId}: ${current} -> superseded, replaced by ${ids[key]}`);
  if (apply) { cells[2] = ` ${cells[2].trim().replace(/\.$/, "")}. Replaced by ${ids[key]} with the re-baseline of ${today()} `; cells[4] = " superseded "; lines[i] = cells.join("|"); }
}

console.log(`Re-baseline "${plan.id}": ${plan.title}`);
for (const c of changes) console.log(`  - ${c}`);
if (!apply) {
  console.log('\nNothing was changed. Run "node scripts/rebaseline.mjs --apply --approve" to apply it and approve the decisions,');
  console.log('or with "--apply" alone to record the decisions as proposed. A slice starts only when its decisions are approved.');
  process.exit(0);
}

lines.splice(lastRow + 1, 0, ...newRows);
const note = [
  "", `## Re-baseline ${plan.id} (${today()})`, "",
  `${plan.note} The rows ${Object.values(ids).join(", ")} were written by \`scripts/rebaseline.mjs\`, run by the project owner${approve ? ", who approved them with the option `--approve`" : "; they wait for approval"}.`,
];
fs.writeFileSync(decisionsFile, lines.join("\n").replace(/\n*$/, "\n") + note.join("\n") + "\n");
const commit = git(["rev-parse", "--short", "HEAD"]) ?? "no git";
const closed = Object.keys(plan.supersede ?? {}).filter((id) => data.slices.find((s) => s.id === id)?.state === "superseded");
fs.appendFileSync(path.join(CONTROL, "ACCEPTANCE.md"), closed.map((id) => `| ${id} | superseded | ${today()} | ${commit} | Closed by re-baseline ${plan.id}; not accepted |\n`).join(""));
data.rebaselines = [...(data.rebaselines ?? []), { id: plan.id, title: plan.title, appliedAt: new Date().toISOString(), decisionsApproved: approve }];
saveStatus(data);
console.log(`\nApplied. Changed: docs/control/status.json, docs/control/DECISIONS.md, docs/control/ACCEPTANCE.md.`);
console.log("Next: run \"npm run verify\", commit on a docs branch, merge it into main, then start the first new slice in Claude Code.");
