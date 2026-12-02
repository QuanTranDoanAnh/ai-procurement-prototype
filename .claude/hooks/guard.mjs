#!/usr/bin/env node
// Claude Code PreToolUse hook for Edit, Write and Bash.
// Blocks changes to the files that define the task and the checks, and commands that bypass the gates.
// Exit code 2 blocks the tool call and returns the message on stderr to Claude.
// This is a guard against mistakes, not a security boundary: the project owner still reviews
// "npm run review", which lists every change to a protected file.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;
let input;
try { input = JSON.parse(raw); } catch { process.exit(0); }

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let protectedPaths = [], scriptManaged = [];
try {
  const guardrails = JSON.parse(fs.readFileSync(path.join(root, "docs/control/guardrails.json"), "utf8"));
  protectedPaths = guardrails.protectedPaths; scriptManaged = guardrails.scriptManagedFiles ?? [];
} catch { process.exit(0); }
const block = (reason) => {
  process.stderr.write(`Blocked by the project guard: ${reason}\nIf this change is needed, do not work around the guard. Add an entry to docs/control/QUESTIONS.md and stop.\n`);
  process.exit(2);
};
const isProtected = (rel) => protectedPaths.some((p) => (p.endsWith("/") ? rel.startsWith(p) : rel === p));

const tool = input.tool_name;
const args = input.tool_input ?? {};

if (tool === "Edit" || tool === "Write" || tool === "NotebookEdit") {
  const file = args.file_path ?? args.notebook_path ?? "";
  const rel = path.relative(root, path.resolve(root, file)).split(path.sep).join("/");
  if (isProtected(rel)) block(`${rel} is a protected file. Only the project owner changes it.`);
  if (scriptManaged.includes(rel)) block(`${rel} is written by the scripts only. Use "node scripts/status.mjs" or "npm run verify".`);
  // A new suppression must carry a deviation ID. Approval is checked by "npm run verify".
  const text = `${args.content ?? ""}\n${args.new_string ?? ""}`;
  for (const line of text.split(/\r?\n/)) {
    if (!/(eslint|stylelint)-disable/.test(line)) continue;
    if (!/(eslint|stylelint)-disable-(next-)?line/.test(line)) block(`a lint rule is switched off for a whole file or block in ${rel}. Only a single line may be exempted, with an approved deviation ID.`);
    if (!/DEV-\d{3}/.test(line)) {
      block(`a lint rule is switched off without a deviation ID in ${rel}. Fix the finding instead, or propose a deviation in docs/control/DEVIATIONS.md and wait for approval.`);
    }
  }
  process.exit(0);
}

if (tool === "Bash") {
  const command = String(args.command ?? "");
  const rules = [
    [/\bgit\s+push\b/, "git push is done by the project owner."],
    [/--no-verify\b/, "--no-verify skips checks."],
    [/\bgit\s+reset\s+--hard\b|\bgit\s+clean\b/, "this git command discards work."],
    [/\bgit\s+tag\b/, "tags mark acceptance and are set by the project owner."],
    [/scripts\/accept\.mjs|\bnpm\s+run\s+(accept|reject)\b/, "only the project owner accepts or rejects a slice."],
    [/scripts\/rebaseline\.mjs/, "only the project owner re-baselines the slices."],
    [/disableAllHooks|settings\.local\.json/, "the hook configuration must not be changed."],
    [/ESLINT_USE_FLAT_CONFIG|\b(eslint|stylelint)\b.*\s(--rule|--no-config-lookup|--no-eslintrc|--config|-c)(\s|=|$)/, "the lint configuration must not be overridden on the command line."],
  ];
  for (const [pattern, reason] of rules) if (pattern.test(command)) block(reason);
  // Branch convention: <feature|docs>/YYYYMMDD_NN_<summary> (.claude/rules/git-branching.md)
  const branchPattern = /^(feature|docs)\/\d{8}_\d{2}_[a-z0-9]+(-[a-z0-9]+)*$/;
  const hint = 'Open branches with "node scripts/branch.mjs create <feature|docs> <summary>", which sets date and number.';
  if (/\bgit\s+branch\s+(-\w*[mMdD]\w*|--(move|delete))\b/.test(command)) block("branches are not renamed or deleted here.");
  if (/\bgit\s+(merge|rebase)\b/.test(command)) block("merging and rebasing are done by the project owner.");
  const created = command.match(/\bgit\s+(?:checkout\s+-[bB]|switch\s+(?:-[cC]|--create)|branch)\s+(?!-)["']?([^\s"']+)/);
  if (created && !branchPattern.test(created[1])) block(`the branch name "${created[1]}" does not follow the convention <feature|docs>/YYYYMMDD_NN_<summary>. ${hint}`);
  if (/\bgit\s+commit\b/.test(command)) {
    const head = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: root, encoding: "utf8" });
    const branch = head.status === 0 ? head.stdout.trim() : "";
    if (branch && !branchPattern.test(branch)) block(`commits are made on a branch that follows the convention, not on "${branch}". ${hint}`);
  }
  // Writing to, moving or deleting a protected file through the shell.
  const writers = /(>>?|\btee\b|\bsed\s+-i|\bmv\b|\bcp\b|\brm\b|\btruncate\b|\bgit\s+(checkout|restore|rm|mv)\b)/;
  for (const segment of command.split(/&&|\|\||;|\n/)) {
    if (!writers.test(segment)) continue;
    for (const p of [...protectedPaths, ...scriptManaged]) {
      const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // "cp tools/x app/y" reads a protected file; only block when the protected path is a target.
      const asTarget = new RegExp(`(>>?\\s*|\\btee\\s+(-a\\s+)?|\\bsed\\s+-i[^|]*\\s|\\brm\\s+(-\\w+\\s+)*|\\btruncate\\s+[^|]*|\\bgit\\s+(checkout|restore|rm|mv)\\s+[^|]*)(\\./)?${escaped}`);
      const asLastArg = new RegExp(`\\b(mv|cp)\\s+.*\\s(\\./)?${escaped}[^\\s]*\\s*$`);
      if (asTarget.test(segment) || asLastArg.test(segment.trim())) block(`the command changes the protected path ${p}`);
    }
  }
}
process.exit(0);
