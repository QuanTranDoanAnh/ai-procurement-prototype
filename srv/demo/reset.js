// Reset of the demo data while the service runs (slice S12, decision D-063).
//
// At start, after the in-memory database has been deployed with the undated data of
// db/data/*.csv and before the dated seed is loaded, `snapshot()` copies every table. `reset()`
// empties every table, draft tables included, writes that copy back and loads the dated seed as at
// start: seed data, readiness check, history of the first check. The active rule version, the
// questionnaires, the requests, the requisitions and the messages are then as at start.
import cds from "@sap/cds";
import { loadCheckHistory, loadSeed } from "../../db/seed/index.js";
import { seedAgentAction } from "../mcp/adapter.js";
import { determineAll } from "../readiness/store.js";

/** Rows of each table as deployed from db/data, keyed by table name */
let initial = null;

async function tables(tx) {
  const rows = await tx.run("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'");
  return rows.map((r) => r.name);
}

const quoted = (name) => `"${name.replaceAll('"', '""')}"`;

/** Copies every table as deployed. Called once, before the dated seed is loaded. */
export async function snapshot() {
  const copy = new Map();
  await cds.db.tx(async (tx) => {
    for (const name of await tables(tx)) copy.set(name, await tx.run(`SELECT * FROM ${quoted(name)}`));
  });
  initial = copy;
}

/** Loads the dated seed and runs the first check, as at the start of the service. */
export async function seed(start = new Date()) {
  await loadSeed(start);
  // Every status comes from the check; none is seeded (S6-05). The history of the first check
  // records what the check gave.
  await determineAll(start);
  await loadCheckHistory();
  // S16 (D-072): one exception request prepared through the MCP adapter, waiting for Ben
  await seedAgentAction(start);
}

/** Restores the seed state of all data. Returns the time of the reset. */
export async function reset(now = new Date()) {
  if (!initial) throw new Error("reset: no snapshot of the deployed data");
  await cds.db.tx(async (tx) => {
    for (const name of await tables(tx)) await tx.run(`DELETE FROM ${quoted(name)}`);
    for (const [name, rows] of initial) {
      if (!rows.length) continue;
      const columns = Object.keys(rows[0]);
      const sql = `INSERT INTO ${quoted(name)} (${columns.map(quoted).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
      for (const r of rows) await tx.run(sql, columns.map((c) => r[c]));
    }
  });
  await seed(now);
  return now;
}
