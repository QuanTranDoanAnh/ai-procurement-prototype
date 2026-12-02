// Slice status of the prototype.
//   node scripts/status.mjs show            prints the status of all slices
//   node scripts/status.mjs start <slice>   in_progress; needs the previous slice accepted (superseded slices are skipped), no other slice open,
//                                           and a feature branch that follows the naming convention
//   node scripts/status.mjs ready <slice>   ready_for_review; needs a handover report and a passed "verify --ui"
//   node scripts/status.mjs current         prints the id of the slice in work, or nothing
// Acceptance is not set here. The project owner runs "npm run accept -- <slice>".
import path from "node:path";
import { CONTROL, acceptedSlices, exists, readJson, saveStatus, status, tableRows } from "./lib/common.mjs";
import { checkGuardrails } from "./check-guardrails.mjs";
import { branchProblem, currentBranch } from "./branch.mjs";

const [command = "show", id] = process.argv.slice(2);
const data = status();
const accepted = acceptedSlices();
const find = (sliceId) => data.slices.find((s) => s.id === sliceId);
const die = (message) => { console.error(message); process.exit(1); };
const open = (rel) => tableRows(rel).filter((r) => ["open", "proposed"].includes((r.status ?? "").toLowerCase())).length;

if (command === "current") {
  const s = data.slices.find((x) => ["in_progress", "rework"].includes(x.state));
  if (s) console.log(s.id);
} else if (command === "show") {
  console.log("Slice status");
  for (const s of data.slices) console.log(`  ${s.id}  ${s.state.padEnd(17)} ${s.title}`);
  console.log(`Open defects: ${open("docs/control/DEFECTS.md")}   Open questions: ${open("docs/control/QUESTIONS.md")}   Decisions waiting for approval: ${open("docs/control/DECISIONS.md")}`);
} else if (command === "start") {
  const slice = find(id) ?? die(`Unknown slice "${id}".`);
  const index = data.slices.indexOf(slice);
  const other = data.slices.find((s) => s !== slice && ["in_progress", "ready_for_review", "rework"].includes(s.state));
  if (other) die(`Slice ${other.id} is ${other.state}. Finish it and get it accepted before starting ${id}.`);
  // The slice before this one must be accepted. Slices closed by a re-baseline do not count.
  const previous = data.slices.slice(0, index).reverse().find((s) => s.state !== "superseded");
  if (previous && !accepted.has(previous.id)) die(`Slice ${previous.id} is not accepted yet. The project owner accepts a slice with "npm run accept -- ${previous.id}".`);
  if (slice.state === "accepted") die(`Slice ${id} is already accepted.`);
  if (slice.state === "superseded") die(`Slice ${id} was superseded by a re-baseline of the brief and is not built. See docs/control/REBASELINE-V3.md.`);
  if (!exists(`docs/slices/${id}.md`)) die(`docs/slices/${id}.md is missing.`);
  const waiting = tableRows("docs/control/DECISIONS.md").filter((r) => (r.status ?? "").toLowerCase() === "proposed" && r.slice === id);
  if (waiting.length) die(`Decisions for ${id} are waiting for approval in docs/control/DECISIONS.md: ${waiting.map((r) => r.id).join(", ")}. The project owner sets them to approved or rejected first.`);
  // A slice is built on its own feature branch (.claude/rules/git-branching.md).
  const problem = branchProblem({ type: "feature" });
  if (problem) die(`${problem}\nOpen the branch for this slice first: node scripts/branch.mjs create feature ${id.toLowerCase()}-<summary>\nThen run this command again.`);
  slice.state = "in_progress"; slice.started ??= new Date().toISOString(); slice.branch = currentBranch() ?? undefined; saveStatus(data);
  console.log(`Slice ${id} is in progress${slice.branch ? ` on branch ${slice.branch}` : ""}. Read docs/slices/${id}.md and present a plan before writing code.`);
} else if (command === "ready") {
  const slice = find(id) ?? die(`Unknown slice "${id}".`);
  if (!["in_progress", "rework"].includes(slice.state)) die(`Slice ${id} is ${slice.state}, not in work.`);
  if (slice.branch && currentBranch() !== null && currentBranch() !== slice.branch) die(`Slice ${id} belongs to branch ${slice.branch}; the current branch is ${currentBranch()}.`);
  if (!exists(`docs/control/handovers/${id}.md`)) die(`docs/control/handovers/${id}.md is missing. Write the handover report from the template first.`);
  if (!exists("docs/control/last-verify.json")) die('No verification result. Run "npm run verify:ui" with the app running.');
  const last = readJson(path.join(CONTROL, "last-verify.json"));
  const age = (Date.now() - new Date(last.time).getTime()) / 60000;
  if (!last.ok || !last.ui) die('The last verification did not pass with the UI check. Run "npm run verify:ui" with the app running.');
  if (age > 60) die(`The last verification is ${Math.round(age)} minutes old. Run "npm run verify:ui" again.`);
  const problems = checkGuardrails({ alsoRequireScreensOf: id });
  if (problems.length) die("Guardrails:\n" + problems.map((p) => `  - ${p}`).join("\n"));
  const blocking = tableRows("docs/control/DEFECTS.md").filter((r) => (r.status ?? "").toLowerCase() === "open" && (r.slice ?? "") === id);
  if (blocking.length) die(`Slice ${id} has ${blocking.length} open defect(s) in docs/control/DEFECTS.md. Fix them or ask the project owner to defer them.`);
  slice.state = "ready_for_review"; slice.readyAt = new Date().toISOString(); saveStatus(data);
  console.log(`Slice ${id} is ready for review. Stop here and wait for the project owner.`);
} else die(`Unknown command "${command}". Use show, current, start <slice> or ready <slice>.`);
