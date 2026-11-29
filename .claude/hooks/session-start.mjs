#!/usr/bin/env node
// Claude Code SessionStart hook. Whatever this script prints is added to Claude's context,
// so that every session (new, resumed or after compaction) starts from the recorded state.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const run = (args) => spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" }).stdout?.trim() ?? "";
const read = (rel) => { try { return fs.readFileSync(path.join(root, rel), "utf8"); } catch { return ""; } };

const current = run(["scripts/status.mjs", "current"]);
const lines = ["PROJECT STATE (from docs/control, printed by the session-start hook)", run(["scripts/status.mjs", "show"])];
if (current) {
  lines.push(`Slice in work: ${current}. Its specification is docs/slices/${current}.md.`);
  // Only real entries count: they follow the marker line, after the format description.
  const entries = read("docs/control/PROGRESS-LOG.md").split("Entries start below this line.")[1] ?? "";
  const log = entries.split(/\n(?=## )/).map((s) => s.trim()).filter((s) => s.startsWith("## "));
  if (log.length) lines.push("Last progress log entry:", log[log.length - 1].trim().split("\n").slice(0, 14).join("\n"));
} else {
  lines.push("No slice is in work. Do not write application code until the project owner starts a slice with /slice-start <id>.");
}
lines.push(
  "Protocol: one slice at a time; plan before code; npm run verify before reporting; never weaken a check;",
  "after three failed attempts at the same problem, log it in docs/control/QUESTIONS.md and stop."
);
console.log(lines.filter(Boolean).join("\n"));
