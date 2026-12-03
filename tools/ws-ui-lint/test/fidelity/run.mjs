// Self-test of the UI fidelity check. Needs network access to npm (SAPUI5 packages) and a Chrome or Chromium.
// Starts a local SAPUI5 server with two sample pages: the conforming one must have no findings,
// the non-conforming one must trigger every check.
import { spawn, spawnSync } from "node:child_process";
import http from "node:http";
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

// A second server in front of the first: it passes every GET on and records each DELETE, as a service with drafts would see it.
const deletes = [];
const pageRequestsAtDelete = [];
let gets = 0;
const front = http.createServer(async (req, res) => {
  if (req.method === "DELETE") {
    deletes.push(decodeURI(req.url)); pageRequestsAtDelete.push(gets);
    res.writeHead(deletes.length % 2 ? 204 : 404).end(); return;
  }
  gets++;
  try {
    const upstream = await fetch(`http://localhost:${PORT}${req.url}`);
    res.writeHead(upstream.status, { "content-type": upstream.headers.get("content-type") ?? "application/octet-stream" });
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch { res.writeHead(502).end(); }
}).listen(PORT + 1);

let failed = 0;
const check = (ok, label, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `\n      ${detail}`}`); if (!ok) failed++; };
const runAsync = (name) => new Promise((resolve) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), `ws-fid-${name}-`));
  const child = spawn(process.execPath, [path.join(root, "prototype/fidelity-check.mjs"), "--config", `${name}.config.json`, "--out", out], { cwd: here });
  let output = ""; child.stdout.on("data", (d) => { output += d; }); child.stderr.on("data", (d) => { output += d; });
  child.on("close", (status) => {
    const file = path.join(out, "report.json");
    const report = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
    resolve({ status, output, findings: report ? [...report.screens.flatMap((s) => s.findings), ...report.static] : [] });
  });
});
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
const expected = Array.from({ length: 16 }, (_, i) => `PF-C${String(i + 1).padStart(2, "0")}`);
const silent = expected.filter((r) => !fired.has(r));
check(bad.status === 1 && silent.length === 0, `Non-conforming sample: all ${expected.length} checks report an error`, `not triggered: ${silent.join(", ")}`);

// Drafts that a screen leaves open are discarded before the screen opens and after its screenshot, for each viewport.
const drafts = await runAsync("drafts");
const draftPath = "/odata/v4/sample/Items(ID='1',IsActiveEntity=false)";
check(drafts.status === 0 && drafts.findings.length === 0, "Screen with a draft: no findings when the service answers 204 or 404", drafts.output.slice(-400));
check(deletes.length === 4 && deletes.every((d) => d === draftPath), "Screen with a draft: one DELETE before and one after, on desktop and on tablet", `received: ${JSON.stringify(deletes)}`);
check(pageRequestsAtDelete[0] === 0 && pageRequestsAtDelete[1] > 0 && pageRequestsAtDelete[2] === pageRequestsAtDelete[1], "Screen with a draft: the first DELETE comes before the page is requested", JSON.stringify(pageRequestsAtDelete));
const before = deletes.length;
const draftsBad = await runAsync("drafts-bad");
check(draftsBad.status === 2 && deletes.length === before && /IsActiveEntity=false/.test(draftsBad.output), "A path that does not address a draft is refused and nothing is deleted", draftsBad.output.slice(-300));

front.close();
stop();
process.exit(failed ? 1 : 0);
