// Builds SAPUI5 1.136.24 with library preloads into gen/ui5 (DEF-001). Used by `npm run build:ui5`
// and, with --if-missing, by `prestart`. It runs as its own process because the UI5 tooling
// starts worker threads.
import cds from "@sap/cds";
import { existsSync } from "node:fs";
import path from "node:path";
import { buildApp, FRAMEWORK_DIR } from "./ui5-serving.js";

if (process.argv.includes("--if-missing") && existsSync(path.join(FRAMEWORK_DIR, "resources", "sap-ui-version.json"))) {
  process.exit(0);
}
console.log("Building SAPUI5 with library preloads into gen/ui5. This takes about 7 minutes.");
const started = Date.now();
await buildApp(path.join(cds.root, "app", "requisitions"), FRAMEWORK_DIR, { all: true });
console.log(`SAPUI5 built in ${Math.round((Date.now() - started) / 1000)} s.`);
