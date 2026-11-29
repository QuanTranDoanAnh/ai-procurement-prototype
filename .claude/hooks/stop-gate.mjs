#!/usr/bin/env node
// Claude Code Stop hook. Before Claude ends a turn in which application code changed, it checks
// that the guardrails hold, that ESLint reports no errors and that the progress log has an entry for today.
// Exit code 2 keeps Claude working and returns the message on stderr.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;
let input = {};
try { input = JSON.parse(raw); } catch { /* run the checks anyway */ }
// The hook already sent Claude back once in this turn: let it stop, so that it cannot loop.
if (input.stop_hook_active) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const sh = (command, args) => spawnSync(command, args, { cwd: root, encoding: "utf8", shell: process.platform === "win32" });
const node = (args) => spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });

const current = node(["scripts/status.mjs", "current"]).stdout.trim();
const changed = (sh("git", ["status", "--porcelain", "--", "app", "srv", "db", "test"]).stdout ?? "").trim();
if (!current || !changed) process.exit(0); // nothing in work, or no code change to guard

const problems = [];
const guard = node(["scripts/check-guardrails.mjs"]);
if (guard.status !== 0) problems.push(guard.stderr.trim() || guard.stdout.trim());
const lint = sh("npx", ["--no-install", "eslint", ".", "--quiet"]);
if (lint.status !== 0) problems.push(`ESLint reports errors:\n${(lint.stdout + lint.stderr).trim().split("\n").slice(-25).join("\n")}`);
let log = "";
try { log = fs.readFileSync(path.join(root, "docs/control/PROGRESS-LOG.md"), "utf8"); } catch { /* reported below */ }
const today = new Date().toISOString().slice(0, 10);
if (!new RegExp(`^## ${today}.*${current}`, "m").test(log)) {
  problems.push(`docs/control/PROGRESS-LOG.md has no entry for ${today} and slice ${current}. Add one (format at the top of the file).`);
}
if (!problems.length) process.exit(0);
process.stderr.write(`Before you stop, resolve this:\n\n${problems.join("\n\n")}\n\nIf you cannot resolve it, record it in docs/control/QUESTIONS.md, say so, and stop.\n`);
process.exit(2);
