// Custom server bootstrap: loads the dated seed data once the in-memory database is
// deployed, so that every date is relative to the start of the service.
import cds from "@sap/cds";
import { loadSeed } from "../db/seed/index.js";

cds.on("served", async () => {
  await loadSeed(new Date());
});

export default cds.server;
