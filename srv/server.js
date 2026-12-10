// Custom server bootstrap: serves SAPUI5 and the apps as built resources (srv/ui5-serving.js),
// and loads the dated seed data once the in-memory database is deployed, so that every date is
// relative to the start of the service. The undated data is copied first, so that the reset of
// slice S12 (srv/demo/reset.js) can restore it while the service runs.
import cds from "@sap/cds";
import { seed, snapshot } from "./demo/reset.js";
import { serveUi5 } from "./ui5-serving.js";

cds.on("bootstrap", (app) => serveUi5(app));

cds.on("served", async () => {
  await snapshot();
  await seed(new Date());
});

export default cds.server;
