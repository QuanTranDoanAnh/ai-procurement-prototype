// Custom server bootstrap: serves SAPUI5 and the apps as built resources (srv/ui5-serving.js),
// and loads the dated seed data once the in-memory database is deployed, so that every date is
// relative to the start of the service. The undated data is copied first, so that the reset of
// slice S12 (srv/demo/reset.js) can restore it while the service runs.
// It also serves the route "SAP Business AI (simulated)" of slice S13 (srv/sim/sap-ai.js) and the MCP
// adapter of slice S16 (srv/mcp/adapter.js, DEV-003).
import cds from "@sap/cds";
import express from "express";
import { seed, snapshot } from "./demo/reset.js";
import { serveMcp } from "./mcp/adapter.js";
import { serveApi } from "./sim/sap-ai.js";
import { serveUi5 } from "./ui5-serving.js";

cds.on("bootstrap", (app) => {
  serveApi(app, express);
  serveMcp(app, express);
  serveUi5(app);
});

cds.on("served", async () => {
  await snapshot();
  await seed(new Date());
});

export default cds.server;
