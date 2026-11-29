// Starts every MCP server of .mcp.json the way Claude Code does (stdio), sends the "initialize"
// request and reports whether the server answers. Use it after "npm run mcp:install" and whenever
// Claude Code reports that an MCP server is not connected.
//
//   node scripts/mcp-check.mjs            all servers
//   node scripts/mcp-check.mjs ui5-mcp    one server
//
// Exit code 0: every checked server answered. Exit code 1: at least one did not.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/common.mjs";

const TIMEOUT_MS = Number(process.env.MCP_CHECK_TIMEOUT_MS ?? 60000);
const only = process.argv.slice(2);

// Same expansion as Claude Code applies to .mcp.json: ${VAR} and ${VAR:-default}.
// CLAUDE_PROJECT_DIR is set here to the repository root, as it is for a server started by Claude Code.
const env = { ...process.env, CLAUDE_PROJECT_DIR: ROOT };
const expand = (text) =>
  String(text).replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}/g, (all, name, fallback) =>
    env[name] ?? fallback ?? all);

const config = JSON.parse(fs.readFileSync(path.join(ROOT, ".mcp.json"), "utf8"));
const servers = Object.entries(config.mcpServers ?? {}).filter(([name]) => !only.length || only.includes(name));
if (!servers.length) {
  console.error(only.length ? `No server named ${only.join(", ")} in .mcp.json.` : "No servers in .mcp.json.");
  process.exit(1);
}

const request = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "mcp-check", version: "1.0.0" } },
});

function check(name, def) {
  return new Promise((resolve) => {
    const command = expand(def.command);
    const args = (def.args ?? []).map(expand);
    const started = Date.now();
    let out = "";
    let err = "";
    let done = false;
    const finish = (ok, detail) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      child.kill();
      resolve({ name, ok, detail, ms: Date.now() - started, command: [command, ...args].join(" ") });
    };
    const child = spawn(command, args, { cwd: ROOT, env: { ...env, ...(def.env ?? {}) }, stdio: ["pipe", "pipe", "pipe"] });
    const timer = setTimeout(() => finish(false, `no answer within ${TIMEOUT_MS / 1000} s`), TIMEOUT_MS);
    child.on("error", (e) => finish(false, `could not start: ${e.message}`));
    child.on("exit", (code) => finish(false, `stopped with exit code ${code} before answering\n${lastLines(err)}`));
    child.stderr.on("data", (d) => { err += d; });
    child.stdout.on("data", (d) => {
      out += d;
      for (const line of out.split("\n")) {
        if (!line.trim().startsWith("{")) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.id === 1 && msg.result) {
            const info = msg.result.serverInfo ?? {};
            finish(true, `${info.name ?? "?"} ${info.version ?? ""}`.trim());
          } else if (msg.id === 1 && msg.error) {
            finish(false, `error answer: ${msg.error.message}`);
          }
        } catch { /* line not complete yet */ }
      }
    });
    child.stdin.on("error", () => { /* the exit handler reports the failure */ });
    child.stdin.write(request + "\n");
  });
}

const lastLines = (text) => text.trim().split("\n").slice(-12).map((l) => `      ${l}`).join("\n");

let failed = 0;
for (const [name, def] of servers) {
  if (!def.command) { console.log(`SKIP  ${name}  (not a stdio server)`); continue; }
  const res = await check(name, def);
  if (res.ok) {
    console.log(`PASS  ${name}  answered as "${res.detail}" after ${(res.ms / 1000).toFixed(1)} s`);
  } else {
    failed++;
    console.log(`FAIL  ${name}  ${res.detail}`);
    console.log(`      command: ${res.command}`);
  }
}

if (failed) {
  console.log(`\n${failed} server(s) did not answer. Run "npm run mcp:install" again; if the same file is reported`);
  console.log("missing, see the section on MCP servers in README.md.");
  process.exit(1);
}
console.log("\nAll MCP servers answered.");
