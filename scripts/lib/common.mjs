// Shared helpers for the control scripts of the prototype repository.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const CONTROL = path.join(ROOT, "docs/control");
// "superseded": closed by a re-baseline of the brief without acceptance (scripts/rebaseline.mjs, project owner only).
export const STATES = ["not_started", "in_progress", "ready_for_review", "rework", "accepted", "superseded"];

export const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
export const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
export const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
export const readText = (rel) => (exists(rel) ? fs.readFileSync(path.join(ROOT, rel), "utf8") : "");
export const guardrails = () => readJson(path.join(CONTROL, "guardrails.json"));
export const status = () => readJson(path.join(CONTROL, "status.json"));
export const saveStatus = (data) => writeJson(path.join(CONTROL, "status.json"), data);
export const today = () => new Date().toISOString().slice(0, 10);

/** Runs a command in the repository root and returns { status, output }. */
export function run(command, args, options = {}) {
  const res = spawnSync(command, args, { cwd: ROOT, encoding: "utf8", shell: process.platform === "win32", ...options });
  return { status: res.status ?? 1, output: `${res.stdout ?? ""}${res.stderr ?? ""}` };
}

export function git(args) {
  const res = run("git", args);
  return res.status === 0 ? res.output.trim() : null;
}

/** Slices that the project owner has accepted, read from docs/control/ACCEPTANCE.md. */
export function acceptedSlices() {
  const text = readText("docs/control/ACCEPTANCE.md");
  return new Set([...text.matchAll(/^\|\s*(S\d+)\s*\|\s*accepted\s*\|/gim)].map((m) => m[1]));
}

/** Rows of all Markdown tables in a control document, as objects keyed by lower-case header. */
export function tableRows(rel) {
  const lines = readText(rel).split(/\r?\n/);
  const cellsOf = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const isRow = (line) => line.trim().startsWith("|");
  const isSeparator = (line) => isRow(line) && cellsOf(line).every((c) => /^:?-{3,}:?$/.test(c));
  const rows = []; let header = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!isRow(line)) { header = null; continue; }
    if (isSeparator(line)) continue;
    if (!header) { if (isSeparator(lines[i + 1] ?? "")) header = cellsOf(line).map((c) => c.toLowerCase()); continue; }
    const cells = cellsOf(line);
    if (cells.length === header.length && cells[0]) rows.push(Object.fromEntries(header.map((h, k) => [h, cells[k]])));
  }
  return rows;
}

/** All files below the code roots, as paths relative to the repository root. */
export function codeFiles(extensions) {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", "gen", "dist", "resources"].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (!extensions || extensions.some((e) => entry.name.endsWith(e))) out.push(path.relative(ROOT, full).split(path.sep).join("/"));
    }
  };
  for (const rootDir of guardrails().codeRoots) if (exists(rootDir)) walk(path.join(ROOT, rootDir));
  return out;
}

export const compareVersions = (a, b) => {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
};
