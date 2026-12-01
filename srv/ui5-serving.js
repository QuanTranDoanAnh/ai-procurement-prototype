// Serves SAPUI5 and the UI5 apps of this project as built resources (DEF-001, spike of S1).
//
// - SAPUI5 1.136.24 (the version pinned in app/*/ui5.yaml) is built once into gen/ui5 with the
//   UI5 tooling, with a preload bundle per library and sap-ui-version.json (`npm run build:ui5`,
//   run by `prestart` when gen/ui5 does not exist). It is served under /ui5/.
// - Each app or library in app/<name> with a ui5.yaml is built without its dependencies into
//   gen/apps/<name> (about one second) and served under /apps/<name>/. It is built again on the
//   next request when a file in its source folder (webapp, or src for a library) is newer than
//   the build, so what is served is never older than its source. A library has no styles of its
//   own, so its theme tasks are left out (they would build the SAP libraries, about a minute).
// Everything is served by this service; nothing is loaded from another host (decision D-012).
import cds from "@sap/cds";
import express from "express";
import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const LOG = cds.log("ui5");
export const FRAMEWORK_DIR = path.join(cds.root, "gen", "ui5");
const APPS_DIR = path.join(cds.root, "gen", "apps");

/** Newest modification time of the files below `dir` (milliseconds). */
function newest(dir) {
  let max = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    max = Math.max(max, entry.isDirectory() ? newest(p) : statSync(p).mtimeMs);
  }
  return max;
}

/** Builds one app with the UI5 tooling. With `all`, SAPUI5 is built and included as well. */
export async function buildApp(appDir, destPath, { all = false, library = false } = {}) {
  const { graphFromPackageDependencies } = await import("@ui5/project/graph");
  const graph = await graphFromPackageDependencies({ cwd: appDir });
  await graph.build({
    destPath,
    cleanDest: true,
    ...(all ? { includedDependencies: ["*"], includedTasks: ["generateVersionInfo"] } : {}),
    ...(library ? { excludedTasks: ["buildThemes", "generateThemeDesignerResources"] } : {}),
  });
}

function appServer(name) {
  const dir = path.join(cds.root, "app", name);
  const library = existsSync(path.join(dir, "src"));
  const source = path.join(dir, library ? "src" : "webapp");
  const target = path.join(APPS_DIR, name);
  const stamp = path.join(target, ".built");
  const serve = express.static(target);
  let building = null;
  const build = async () => {
    await buildApp(dir, target, { library });
    writeFileSync(stamp, new Date().toISOString());
  };
  return async (req, res, next) => {
    try {
      if (!existsSync(stamp) || newest(source) > statSync(stamp).mtimeMs) {
        building ??= build().finally(() => (building = null));
        await building;
      }
      serve(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}

export function serveUi5(app) {
  if (!existsSync(path.join(FRAMEWORK_DIR, "resources", "sap-ui-version.json"))) {
    LOG.error("SAPUI5 is not built. Run `npm run build:ui5` (about 7 minutes), then start again.");
    return;
  }
  app.use("/ui5", express.static(FRAMEWORK_DIR));
  for (const name of readdirSync(path.join(cds.root, "app"))) {
    if (existsSync(path.join(cds.root, "app", name, "ui5.yaml"))) app.use(`/apps/${name}`, appServer(name));
  }
}
