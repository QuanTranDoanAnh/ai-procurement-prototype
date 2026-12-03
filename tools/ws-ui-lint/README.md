# UI design standards lint set (`eslint-plugin-ws-ui`)

Automated checks for the document *UI Design Standards and Requirements* of the AI for Supplier Lifecycle Management solution. The checks run in the editor (VS Code), in an AI coding agent (Claude Code) and in the build pipeline, and report each finding on the line that causes it.

The catalogue has 67 requirements in force. 35 of them have at least one automated check. The other 32 can only be verified by design review or test; the lint set says nothing about them. Two further requirements are withdrawn and keep their numbers. The rules apply to SAPUI5 code the project writes: the readiness view, the decision screen and the rule review screen. They do not apply to the enhancement of the requisition, to the decision card, or to content shown in Outlook or in the customer's assistant.

| Tool | What it checks | Rules |
|---|---|---|
| ESLint with this plugin | XML views and fragments, `manifest.json`, i18n files, CDS annotations, HTML start pages, JavaScript | 35 custom rules and `no-alert` |
| Stylelint | Custom CSS | 8 built-in rules, configured |
| UI5 linter | Deprecated UI5 APIs, libraries and manifest settings | Standard rule set |

`requirements.json` is the single source for the catalogue. The document tables, `docs/requirements.md` and the self-test all read it.

## Contents

| Path | Purpose |
|---|---|
| `plugin/` | ESLint plugin: text parser, rules for XML, manifest, i18n, CDS, HTML and JavaScript |
| `requirements.json` | The requirements with level, source, verification method and lint rules; a withdrawn requirement carries `withdrawn` with the reason |
| `docs/requirements.md` | Readable catalogue and rule mapping, generated |
| `ws-ui.config.json` | Project values the rules need (UI5 version, theme, floorplans, glossary) |
| `eslint.config.mjs`, `stylelint.config.mjs`, `ui5lint.config.mjs` | Configuration files to copy into the UI project |
| `editor/vscode/` | VS Code settings, recommended extensions, task |
| `editor/claude/` | Claude Code hook, hook settings and project instructions |
| `prototype/` | Rules, runtime check and review checklist for the interactive prototype |
| `test/` | Conforming and non-conforming samples, and the self-tests |

## Install in the UI project

Requires Node.js 20 or later.

1. Copy this folder into the repository, for example to `tools/ws-ui-lint`.
2. Install the tools:

   ```sh
   npm install --save-dev eslint stylelint @ui5/linter ./tools/ws-ui-lint
   ```

3. Copy `eslint.config.mjs`, `stylelint.config.mjs`, `ui5lint.config.mjs` and `ws-ui.config.json` to the project root.
4. Add the scripts to `package.json`:

   ```json
   {
     "scripts": {
       "lint": "eslint .",
       "lint:css": "stylelint \"**/webapp/**/*.css\" --allow-empty-input",
       "lint:ui5": "ui5lint",
       "lint:all": "npm run lint && npm run lint:css && npm run lint:ui5"
     }
   }
   ```

5. Set the project values in `ws-ui.config.json` (next section).
6. Run `npm run lint:all`. The command fails when there is at least one error.

## Project values (`ws-ui.config.json`)

The values delivered here are placeholders. Set them before the first run.

| Key | Meaning | Delivered value |
|---|---|---|
| `minUI5Version` | Pinned SAPUI5 baseline (UI-FND-02) | `1.136.0`, to be confirmed against the customer's SAP Build Work Zone and SAP S/4HANA |
| `customerTheme` | ID of the customer's corporate theme (UI-THM-01) | `customer_horizon`, placeholder |
| `allowedThemes` | Themes allowed in local test pages | The four Horizon themes |
| `feTemplates` | Routing target and the floorplan it must use (UI-FLP-01), for a project with one app | Empty; the delivered values use `apps` |
| `requireFlexibleColumnLayout` | A detail opens in a second column (UI-FLP-02) | `true` |
| `apps` | For a project with several apps: one entry per app, keyed by `sap.app/id`, each with its own `feTemplates` and, where it differs from `requireFlexibleColumnLayout`, `flexibleColumnLayout`. When `apps` is used, a manifest of an app that is not listed is reported | Three apps with the eight routing targets of the floorplan mapping: `slm.readiness`, `slm.decision`, `slm.rules`. The app IDs and target names are placeholders; rename to the real ones |
| `locales`, `i18nBase` | Languages and base translation file (UI-TXT-02) | `en`, `de` |
| `classPrefix` | Prefix of custom CSS classes (UI-THM-06) | `ws`. The Stylelint pattern in `stylelint.config.mjs` must match. |
| `aiActionKeyPrefix`, `aiLabelForbiddenWords` | Labels of AI actions (UI-AI-04) | `aiAction`; `AI`, `KI` |
| `terminology` | Words to avoid and the glossary term to use (UI-CON-01) | Three sample entries; fill from the shared glossary |
| `confirmComponentPattern` | Name of the action confirmation component (UI-CNV-03, UI-CNV-05) | `ActionConfirmation` |
| `aiWebcWrapperPath` | Only place that may import `@ui5/webcomponents-ai` (UI-CNV-07) | `control/ai/` |

## Conventions the rules rely on

Some requirements cannot be recognised from code alone. The developer declares intent with a marker, and the rules check what follows from it. The markers use the UI5 custom data namespace:

```xml
xmlns:app="http://schemas.sap.com/sapui5/extension/sap.ui.core.CustomData/1"
```

| Marker or name | Put it on | The rules then require |
|---|---|---|
| `app:aiGenerated="true"` | A control that shows AI-generated content | An `AINotice` control or fragment in the same container |
| `app:aiAction="true"` | A button that triggers an AI function | `icon="sap-icon://ai"`, not emphasized |
| `app:supplierContent="true"` | A control that shows text written by a supplier | The control is `Text` or `ExpandableText` |
| File name contains `ActionConfirmation` | The action confirmation fragment or view | Elements with the ids `actionName`, `actionSystem`, `actionObject`, `actionActor`, `actionChange`, `actionEffect`, `actionCancel`, `actionConfirm`; only Confirm is emphasized |
| i18n key starts with `aiAction` | Labels of AI actions | The label does not contain "AI" or "KI" |

A marker that is left out is not detected. The design review checks that the markers are complete (UI-AI-01, UI-AI-04, UI-AI-07).

## VS Code

1. Install the recommended extensions from `editor/vscode/extensions.json` (ESLint, Stylelint, SAP CDS Language Support, UI5 Language Assistant).
2. Merge `editor/vscode/settings.json` into `.vscode/settings.json`. The setting `eslint.validate` makes the ESLint extension check XML, JSON, properties, HTML and CDS files as well as JavaScript.
3. Optional: copy `editor/vscode/tasks.json` to run all three tools from *Run Task*.

Findings appear as underlines in the file and in the *Problems* view, with the rule name. The UI5 linter has no editor integration of its own; run it with the task or in the pipeline.

## Claude Code

1. Copy `editor/claude/hooks/ws-ui-lint.mjs` to `.claude/hooks/`.
2. Merge `editor/claude/settings.json` into `.claude/settings.json`.
3. Add the content of `editor/claude/CLAUDE.md` to the project's `CLAUDE.md`.

After each `Edit` or `Write`, the hook lints the changed file. If there are findings, it exits with code 2 and returns them to the agent, which then corrects the file. The instructions tell the agent the marker conventions and forbid disabling a rule without a deviation ID.

## Build pipeline

Run `npm run lint:all` as a required step before merge and in the build (UI-GOV-03). ESLint and Stylelint exit with a non-zero code on errors; warnings do not fail the step.

## Deviations

A rule is disabled only for one line, with the ID of the entry in the deviation register (UI-GOV-02). The comment forms work in every checked file type:

```xml
<!-- eslint-disable-next-line ws-ui/xml-no-fixed-width -- DEV-012 chart needs a fixed canvas -->
```

```properties
# eslint-disable-next-line ws-ui/i18n-terminology -- DEV-013 legal term
```

```js
// eslint-disable-next-line ws-ui/js-no-manual-format -- DEV-014 export file format
```

```css
/* stylelint-disable-next-line color-no-hex -- DEV-015 chart palette */
```

JSON has no comments, so a deviation for `manifest.json` is set in `eslint.config.mjs` with the deviation ID in a comment there.

## Severity

Requirements with the level MUST are reported as errors, requirements with the level SHOULD as warnings (`xml-no-fixed-width`, `manifest-flex-enabled`, `i18n-text-type`).

## Limits

- The rules read source files. They do not see the rendered screen, so they cannot judge contrast, focus order, screen reader output or layout on a tablet. Those requirements are verified by test (UI-A11Y-01, UI-A11Y-02, UI-THM-02 and others).
- Screens built with SAP Fiori elements are generated from annotations at run time. The rules check the manifest and the CDS annotations, not the generated controls.
- The XML rules use a tolerant parser of their own and do not validate XML. A file that is not well-formed can produce missing or misplaced findings.
- The text rules look for typical patterns. A hard-coded text that is built at run time from variables is not found.
- TypeScript: the JavaScript rules work on TypeScript once the project adds the `typescript-eslint` parser for `**/webapp/**/*.ts` and applies the `ws-ui/js-*` rules to that pattern. This combination has not been tested in this package.

## Self-test

```sh
npm install
npm test
```

The test lints two sample apps in `test/fixtures`. The conforming app must have no findings in ESLint, Stylelint and the UI5 linter. The non-conforming app must trigger every ESLint rule and every Stylelint rule. The test also checks that every rule belongs to a requirement and every rule named in `requirements.json` exists.

Tested with Node.js 22, ESLint 10.16, Stylelint 18.1 and UI5 linter 1.23. For version 1.4.1 the command line and the two self-tests were run; the Claude Code hook was last run with version 1.3.0 and is unchanged. The VS Code settings follow the documentation of the extensions and were not run in an editor.

## Prototype UI fidelity kit (`prototype/`)

The lint set checks source code. For the interactive prototype, a second layer checks the rendered screens, so that the prototype looks like a real SAP Fiori app.

| File | Purpose |
|---|---|
| `prototype/UI-FIDELITY-RULES.md` | 25 rules (PF-01 to PF-25, four of them withdrawn), the 16 runtime checks, the check sequence and what is not allowed |
| `prototype/fidelity-check.mjs` | Opens each screen of the running prototype in a browser, runs the checks PF-C01 to PF-C16, discards the drafts a screen declares under `discardDrafts` before and after it, saves screenshots |
| `prototype/ui-fidelity.config.json` | Screens, steps to reach them, viewports, limits. Starting values; adjust URLs and selectors to the real app |
| `prototype/VISUAL-REVIEW.md` | Checklist for the review of the screenshots against reference images |
| `prototype/CLAUDE-prototype.md` | Section for the project's `CLAUDE.md` |

Set-up in the prototype project:

```sh
npm install --save-dev playwright
npx playwright install chromium
```

1. Copy `prototype/ui-fidelity.config.json` to the project root and set `baseUrl`, the screen URLs and the selectors. If the service asks for a sign-in, list the mock users with their passwords under `users`, set `defaultUser`, and name the user of a screen with `user` where it differs.
2. Add the scripts:

   ```json
   {
     "scripts": {
       "ui:check": "node tools/ws-ui-lint/prototype/fidelity-check.mjs",
       "verify": "npm run lint:all && npm run ui:check"
     }
   }
   ```

3. Add `prototype/CLAUDE-prototype.md` to the project's `CLAUDE.md` and keep `prototype/UI-FIDELITY-RULES.md` and `prototype/VISUAL-REVIEW.md` in the repository.
4. Put the reference images into `docs/reference/` (list in section 9 of the rules).
5. Start the app, then run `npm run ui:check`. Use `--screen <name>` to check one screen.

The check exits with code 1 when there is at least one error. To use an installed Chrome instead of the Playwright browser, set `WS_UI_CHROME` to its path; in a container, set `WS_UI_NO_SANDBOX=1`.

The self-test `npm run test:fidelity` starts a local SAPUI5 server (packages from npm) with a conforming and a non-conforming sample. It was run with SAPUI5 1.136: the conforming sample, a freestyle page inside the launchpad sandbox, has no findings; the non-conforming sample triggers all 16 checks. The self-test uses freestyle pages; it does not contain screens generated by SAP Fiori elements. PF-C16 was tested with a plain object status. `discardDrafts` was tested against a stand-in that records the calls, not against a CAP service with drafts. The selectors in the delivered configuration and the list of allowed libraries are starting values for that case.

## Changing the catalogue

1. Change `requirements.json`.
2. Add or change the rule in `plugin/rules/`, and name the requirement IDs in the rule.
3. Add a conforming and a non-conforming case to `test/fixtures`.
4. Run `npm test` and `npm run catalogue`.
