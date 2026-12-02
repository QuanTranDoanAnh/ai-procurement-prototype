# AI for supplier lifecycle management prototype: repository for supplier qualification and supplier inquiries

This repository is the working environment in which Claude Code builds the interactive prototype. It contains the specifications, the rules, the automated checks and the control documents, and the application code that Claude Code creates slice by slice.

The repository was re-baselined to version 3 of the brief on 2 December 2026: slices S0 and S1 are accepted as built, S2 to S5 are superseded, and S6 to S12 are current. `docs/control/REBASELINE-V3.md` describes the change and how to apply it. The set-up section below describes a first installation and still names slice S0 as the first slice.

This file is for the project owner. Claude Code reads `CLAUDE.md`.

## What is in here

| Path | Purpose |
|---|---|
| `CLAUDE.md` | Standing instructions for Claude Code |
| `.claude/settings.json` | Permissions and hooks |
| `.claude/hooks/` | Lint on every edit; guard for protected files and commands; state at session start; checks before Claude Code stops |
| `.claude/skills/` | `/slice-start`, `/slice-verify`, `/slice-handover`, `/status` |
| `.claude/agents/ui-reviewer.md` | Independent reviewer of screenshots |
| `.claude/rules/` | The branch rule, which always applies, and short rules that load when Claude Code works in `app/`, `srv/`, `db/` or `docs/control/` |
| `.mcp.json` | SAP MCP servers for CAP, UI5 and SAP Fiori elements |
| `docs/brief/` | Brief, demo script, prototype architecture, seed data specification |
| `docs/slices/` | The slices with acceptance criteria: S0 and S1 accepted, S2 to S5 superseded, S6 to S12 current |
| `docs/process/WORKFLOW.md` | The loop, the gates, what is not allowed, what happens when something goes wrong |
| `docs/standards/` | Solution architecture, user journeys, UI design standards |
| `docs/control/` | Status, progress log, decisions, defects, questions, deviations, handover reports, acceptance, guardrails |
| `docs/reference/` | Reference images for the visual review (you add them) |
| `scripts/` | `verify`, `status`, `branch`, `review`, `accept`, `rebaseline`, guardrail check |
| `tools/ws-ui-lint/` | Lint set, UI fidelity check and fidelity rules |
| `ui-fidelity.config.json`, `ws-ui.config.json`, lint configurations | Configuration of the checks |

## Set-up, once

Requirements: Node.js 22.9 or later (the SAP MCP servers need it), git, Claude Code, a Chromium browser for the UI check.

1. Create the repository and install the tools:

   ```sh
   git init -b main
   npm ci
   npm run mcp:install
   npm run mcp:check
   npx playwright install chromium
   git add -A && git commit -m "Prototype repository: specifications, checks and control documents"
   ```

   `npm ci` installs exactly the versions recorded in `package-lock.json`, the versions the checks
   were run with. Use `npm install` only to add or update a dependency on purpose, and commit the
   changed `package-lock.json` with it. If an install stops with `E404` for a package file, a new
   version of that package was published minutes before and its file is not yet served; `npm ci`
   avoids this because it does not look for newer versions.

   `npm run mcp:install` installs the three SAP MCP servers into `tools/mcp/node_modules`, from the
   versions recorded in `tools/mcp/package-lock.json` (about 1 GB; allow several minutes and do not
   interrupt it). `npm run mcp:check` starts each server of `.mcp.json` and reports `PASS` when it
   answers. See "MCP servers" below if a server fails.

2. Check that the gates run on the empty repository:

   ```sh
   npm run verify
   ```

   All steps pass; the UI5 linter and the tests are reported as skipped because there is no app yet.

3. Read the four documents in `docs/brief/` and the slice specifications in `docs/slices/`. The brief and the demo script are confirmed. The prototype architecture, the data specification and the slices were written from them and are drafts until you have read them. Change what is not right.
4. Check `docs/control/DECISIONS.md`: the decisions for slice S0 are approved; D-006 stays open until the spike of slice S2.
5. Put the reference images into `docs/reference/` (list in its README).
6. Commit these changes.
7. Start Claude Code in this folder (the paths in `.mcp.json` are relative to it). Approve the three MCP servers of `.mcp.json` when asked, and check with `/mcp` that they are connected. Check with `/hooks` that the four hooks are loaded and with `/status` that the state is printed.

## MCP servers

`.mcp.json` starts the servers with `node` from `tools/mcp/node_modules`. It does not use `npx`:
`npx` downloads a server into a shared cache folder when Claude Code starts it, and an interrupted
or simultaneous download leaves that folder incomplete. The symptom is an error such as
`ERR_MODULE_NOT_FOUND` or `ERR_UNSUPPORTED_DIR_IMPORT` with a path below `npm-cache/_npx`.

| Situation | What to do |
|---|---|
| `npm run mcp:check` reports `FAIL` with a missing file below `tools/mcp/node_modules` | The install is incomplete. Close Claude Code and the editor, delete `tools/mcp/node_modules`, run `npm run mcp:install` again and let it finish. |
| The same file is missing again after a complete install | Something removes or blocks files during the install, often the virus scanner. Check its log for the file name, or install with the scanner's exclusion for this folder if your organisation allows that. |
| `npm run mcp:install` fails on Linux x64 in the step `onnxruntime-node` | That step downloads GPU files from `api.nuget.org`, which the servers do not need. Run `npm ci --prefix tools/mcp --onnxruntime-node-install=skip`. Windows and macOS download nothing in that step. |
| `npm run mcp:check` passes but `/mcp` in Claude Code shows a server as failed | Check that Claude Code was started in the repository folder. Run `claude --debug` and read the lines of that server. |
| A server is to be updated | Change its version in `tools/mcp/package.json`, run `npm install --prefix tools/mcp`, then `npm run mcp:check`, and commit both files of `tools/mcp/`. |

## Daily use

| You want to | Do this |
|---|---|
| Start a slice | In Claude Code: `/slice-start S6` |
| See where things stand | `npm run status`, or `/status` in Claude Code |
| Review a slice that is ready | `npm run review`, then follow `docs/control/REVIEW-GUIDE.md` |
| Accept or reject | On the slice branch: `npm run accept -- S6` or `npm run reject -- S6 "what to change"` |
| Merge an accepted slice | `git switch main && git merge --no-ff <slice branch>`. The next slice branch is opened from `main`. |
| Answer a question or approve a decision or deviation | Edit the entry in `docs/control/` and set its status |
| Change a specification or a limit | Edit the file yourself, note it in `docs/control/DECISIONS.md`, commit |

## How errors are kept under control

| Risk | Control |
|---|---|
| Code that breaks the UI standards | Lint hook after every edit; full lint in `npm run verify` |
| Screens that do not look like SAP Fiori | UI fidelity check on the rendered screens; independent visual review; your review of the screenshots |
| Checks being weakened to pass | Protected files and blocked commands (guard hook and permission rules); guardrail check on limits, required screens and suppressed rules; `npm run review` lists every change to a protected file |
| Mixed or untraceable changes | One branch per slice, named `<feature\|docs>/YYYYMMDD_NN_<summary>` by a script; commits on `main` and badly named branches are blocked |
| Work drifting from the specification | One slice at a time; plan approval before code; acceptance criteria checked one by one in the handover report |
| A slice built on a flawed slice | A slice starts only after the previous one is accepted; acceptance is a command only you run |
| Lost context between sessions | State printed at every session start; progress log required before Claude Code stops |
| Endless retries | Three attempts per problem, then a logged defect and a question |
| Silent assumptions | Decision log, question log, deviation register |

## Limits of these controls

- The guard hook and the permission rules prevent mistakes. They are not a security boundary: a shell command can be written in a form the patterns do not catch. `npm run review` shows changes to protected files after the fact, which is why step 1 of the review matters.
- The hooks, skills and the subagent were written against the Claude Code documentation and tested by feeding them the documented inputs. They have not been run inside a Claude Code session in this repository. Check them once during set-up (step 7).
- Tested outside Claude Code with simulated inputs: the guard hook (22 cases), the lint hook, the stop hook, the session-start hook, the guardrail check, `verify`, `status` and `review`, and the start, ready, reject and accept flow. After that test, `accept` and `reject` were changed to record the decision in its own commit and to refuse an uncommitted working tree; that last change was syntax-checked but not run again. Run `npm run accept` once on slice S0 and check that the commit and the tag `accepted-S0` exist.
- The branch rule was tested with simulated inputs: the branch script (naming, numbering per day, refusals) and the guard hook (11 cases). With the decisions for slice S0 approved, `status start S0` was run in a test copy of the repository: it refused on `main`, started on a conforming `feature` branch and recorded the branch in `docs/control/status.json`.
- The prototype architecture, the data specification and the six slices were rewritten for version 2 of the brief. They have not been tried by building: expect slice S0 and S1 to show where a specification needs a correction, and expect Claude Code to raise it in `docs/control/QUESTIONS.md`.
- The lint rules for `manifest.json` now check each app against its own routing targets (`apps` in `ws-ui.config.json`). This was tested with the lint self-test, not yet on a generated SAP Fiori elements app.
- The UI check signs in as a mock user (`users` in `ui-fidelity.config.json`). This was tested against a small server with basic authentication, not yet against the CAP service.
- The three MCP servers were installed from `tools/mcp/package-lock.json` and answered `npm run mcp:check` on Linux with Node.js 22. They were not run on Windows, and not connected from inside a Claude Code session. On Linux the GPU download of `onnxruntime-node` was skipped (see "MCP servers").
- The UI fidelity check has been run on SAPUI5 freestyle pages, not yet on screens generated by SAP Fiori elements. Expect to adjust selectors in `ui-fidelity.config.json` in slice S0.
- The versions of the SAP MCP servers are early releases. If one fails to start, Claude Code is told to continue without it and to say so.
- The changes of the re-baseline to the control scripts (the state `superseded`, apps required from a slice on, `scripts/rebaseline.mjs`) were tested in a scratch repository that imitates the state after slice S2: see `docs/control/REBASELINE-V3.md`, section 6. They were not run in this repository before delivery.
- The specifications of version 3 (brief, demo script, prototype architecture, data specification, slices S6 to S12) have not been tried by building. Slice S6 changes existing code that the author of the specifications has not seen; its first step is therefore an inventory that the project owner approves.
- Do not run Claude Code with permission checks bypassed in this repository; that mode skips the prompts the controls rely on.
