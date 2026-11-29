// For the project owner only. Records the decision on a slice that is ready for review.
//   npm run accept -- S1                    accept the slice, tag the commit
//   npm run reject -- S1 "what to change"   send the slice back for rework
// Claude Code must not run this script; the guard hook blocks it.
import fs from "node:fs";
import path from "node:path";
import { CONTROL, git, saveStatus, status, today } from "./lib/common.mjs";

const argv = process.argv.slice(2);
const reject = argv.includes("--reject");
const [id, ...rest] = argv.filter((a) => a !== "--reject");
const reason = rest.join(" ").replace(/\|/g, "/");
const data = status();
const slice = data.slices.find((s) => s.id === id);
if (!slice) { console.error(`Unknown slice "${id ?? ""}".`); process.exit(1); }
if (slice.state !== "ready_for_review") { console.error(`Slice ${id} is ${slice.state}. Only a slice that is ready for review can be accepted or rejected.`); process.exit(1); }
if (reject && !reason) { console.error('Give the reason: npm run reject -- S1 "what to change"'); process.exit(1); }
const commit = git(["rev-parse", "--short", "HEAD"]) ?? "no git";
if (!reject && commit !== "no git" && git(["status", "--porcelain"])) {
  console.error("There are uncommitted changes. Commit or discard them first, so that the acceptance refers to a defined state.");
  process.exit(1);
}

const decision = reject ? "rework" : "accepted";
fs.appendFileSync(path.join(CONTROL, "ACCEPTANCE.md"), `| ${id} | ${decision} | ${today()} | ${commit} | ${reason || "-"} |\n`);
slice.state = decision; saveStatus(data);
if (commit !== "no git") {
  // Record the decision in its own commit, so that the tag and the review summary refer to it.
  const files = ["docs/control/ACCEPTANCE.md", "docs/control/status.json"];
  git(["add", ...files]);
  git(["commit", "-m", `${id}: ${reject ? "sent back for rework" : "accepted"} by the project owner`, "--", ...files]);
  if (!reject) git(["tag", "-f", `accepted-${id}`]);
}
console.log(reject ? `Slice ${id} is sent back for rework: ${reason}` : `Slice ${id} is accepted${commit !== "no git" ? ` and tagged accepted-${id}` : ""}.`);
const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
if (!reject && branch && !["main", "master"].includes(branch)) console.log(`Merge the slice into the default branch before the next slice starts:\n  git switch main && git merge --no-ff ${branch}`);
