#!/usr/bin/env node
// Claude Code PostToolUse hook: lints the file that was just edited and reports findings back.
// Reads the hook input as JSON on stdin. Exit code 2 sends the findings (stderr) back to the agent.
import { spawnSync } from "node:child_process";
import path from "node:path";

let input = "";
for await (const chunk of process.stdin) input += chunk;
let file = "";
try { file = JSON.parse(input).tool_input?.file_path ?? ""; } catch { process.exit(0); }
if (!file) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const rel = path.relative(cwd, path.resolve(cwd, file));
if (rel.startsWith("..") || /(^|[\\/])(node_modules|dist|gen)[\\/]/.test(rel)) process.exit(0);

const isCss = /\.css$/i.test(rel);
const isLintable = /\.(view\.xml|fragment\.xml|properties|cds|html|js|mjs)$/i.test(rel) || /manifest\.json$/i.test(rel);
if (!isCss && !isLintable) process.exit(0);

const args = isCss ? ["stylelint", rel] : ["eslint", "--no-warn-ignored", rel];
const run = spawnSync("npx", ["--no-install", ...args], { cwd, encoding: "utf8", shell: process.platform === "win32" });
if (run.status === 0 || run.status === null) process.exit(0);

process.stderr.write(`UI design standards: findings in ${rel}\n${run.stdout}${run.stderr}\nFix the findings. Do not disable a rule without a deviation ID (UI-GOV-02).\n`);
process.exit(2);
