// Custom server bootstrap: serves SAPUI5 and the apps as built resources (srv/ui5-serving.js),
// and loads the dated seed data once the in-memory database is deployed, so that every date is
// relative to the start of the service.
import cds from "@sap/cds";
import { loadCheckHistory, loadSeed } from "../db/seed/index.js";
import { determineAll } from "./readiness/store.js";
import { serveUi5 } from "./ui5-serving.js";

cds.on("bootstrap", (app) => serveUi5(app));

cds.on("served", async () => {
  const start = new Date();
  await loadSeed(start);
  // Every status comes from the check; none is seeded (S6-05). The history of the first check
  // records what the check gave.
  await determineAll(start);
  await loadCheckHistory();
});

export default cds.server;
