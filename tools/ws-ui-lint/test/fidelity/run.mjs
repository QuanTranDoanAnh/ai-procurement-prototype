// Self-test of the UI fidelity check. Needs network access to npm (SAPUI5 packages) and a Chrome or Chromium.
// Starts a local SAPUI5 server with two sample pages: the conforming one must have no findings,
// the non-conforming one must trigger every check.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../..");
const PORT = 8766;
const server = spawn(process.execPath, [path.join(root, "node_modules/@ui5/cli/bin/ui5.cjs"), "serve", "--port", String(PORT)], { cwd: here, stdio: "ignore" });
const stop = () => { try { server.kill(); } catch { /* already stopped */ } };
process.on("exit", stop);

let up = false;
for (let i = 0; i < 150 && !up; i++) {
  try { up = (await fetch(`http://localhost:${PORT}/manifest.json`)).ok; } catch { /* not yet */ }
  if (!up) await new Promise((r) => setTimeout(r, 2000));
}
if (!up) { console.error("The SAPUI5 test server did not start."); process.exit(2); }

let failed = 0;
const check = (ok, label, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `\n      ${detail}`}`); if (!ok) failed++; };
const run = (name) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), `ws-fid-${name}-`));
  const res = spawnSync(process.execPath, [path.join(root, "prototype/fidelity-check.mjs"), "--config", `${name}.config.json`, "--out", out], { cwd: here, encoding: "utf8" });
  const report = JSON.parse(fs.readFileSync(path.join(out, "report.json"), "utf8"));
  const findings = [...report.screens.flatMap((s) => s.findings), ...report.static];
  const shots = report.screens.every((s) => fs.existsSync(path.resolve(here, s.screenshot)));
  return { status: res.status, findings, shots, output: res.stdout + res.stderr };
};

const good = run("good");
check(good.status === 0 && good.findings.length === 0, "Conforming sample: no findings on desktop and tablet", good.findings.map((f) => `${f.rule} ${f.message}`).join("\n      "));
check(good.shots, "Conforming sample: screenshots written");

const bad = run("bad");
const fired = new Set(bad.findings.filter((f) => f.severity === "error").map((f) => f.rule));
const expected = Array.from({ length: 15 }, (_, i) => `PF-C${String(i + 1).padStart(2, "0")}`);
const silent = expected.filter((r) => !fired.has(r));
check(bad.status === 1 && silent.length === 0, `Non-conforming sample: all ${expected.length} checks report an error`, `not triggered: ${silent.join(", ")}`);

stop();
process.exit(failed ? 1 : 0);
