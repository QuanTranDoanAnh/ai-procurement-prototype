# AI Workspace for Supplier Evaluation: prototype repository

This repository is the working environment in which Claude Code builds the interactive prototype. It contains the specifications, the rules, the automated checks and the control documents. It does not yet contain application code: Claude Code creates it slice by slice, starting with S0.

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
| `docs/slices/` | Six slices with acceptance criteria |
| `docs/process/WORKFLOW.md` | The loop, the gates, what is not allowed, what happens when something goes wrong |
| `docs/standards/` | Solution architecture, user journeys, UI design standards |
| `docs/control/` | Status, progress log, decisions, defects, questions, deviations, handover reports, acceptance, guardrails |
| `docs/reference/` | Reference images for the visual review (you add them) |
| `scripts/` | `verify`, `status`, `branch`, `review`, `accept`, guardrail check |
| `tools/ws-ui-lint/` | Lint set, UI fidelity check and fidelity rules |
| `ui-fidelity.config.json`, `ws-ui.config.json`, lint configurations | Configuration of the checks |

## Set-up, once

Requirements: Node.js 20 or later, git, Claude Code, a Chromium browser for the UI check.

1. Create the repository and install the tools:

   ```sh
   git init -b main
   npm install
   npx playwright install chromium
   git add -A && git commit -m "Prototype repository: specifications, checks and control documents"
   ```

2. Check that the gates run on the empty repository:

   ```sh
   npm run verify
   ```

   All steps pass; the UI5 linter and the tests are reported as skipped because there is no app yet.

3. Read and confirm the four documents in `docs/brief/`. They are drafts. Change what is not right.
4. Set the decisions D-001 to D-005 in `docs/control/DECISIONS.md` to `approved` (or change them).
5. Put the reference images into `docs/reference/` (list in its README).
6. Commit these changes.
7. Start Claude Code in this folder. Approve the three MCP servers of `.mcp.json` when asked. Check with `/hooks` that the four hooks are loaded and with `/status` that the state is printed.

## Daily use

| You want to | Do this |
|---|---|
| Start a slice | In Claude Code: `/slice-start S0` |
| See where things stand | `npm run status`, or `/status` in Claude Code |
| Review a slice that is ready | `npm run review`, then follow `docs/control/REVIEW-GUIDE.md` |
| Accept or reject | On the slice branch: `npm run accept -- S0` or `npm run reject -- S0 "what to change"` |
| Merge an accepted slice | `git switch main && git merge --no-ff <slice branch>`. The next slice branch is opened from `main`. |
| Answer a question or approve a decision or deviation | Edit the entry in `docs/control/` and set its status |
| Change a specification or a limit | Edit the file yourself, note it in `docs/control/DECISIONS.md`, commit |

## How errors are kept under control

| Risk | Control |
|---|---|
| Code that breaks the UI standards | Lint hook after every edit; full lint in `npm run verify` |
| Screens that do not look like SAP Fiori | UI fidelity check on the rendered screens; independent visual review; your review of the screenshots |
| Checks being weakened to pass | Protected files and blocked commands (guard hook and permission rules); guardrail check on limits, required screens and suppressed rules; `npm run review` lists every change to a protected file |
| Mixed or untraceable changes | One branch per slice, named `<feature|docs>/YYYYMMDD_NN_<summary>` by a script; commits on `main` and badly named branches are blocked |
| Work drifting from the specification | One slice at a time; plan approval before code; acceptance criteria checked one by one in the handover report |
| A slice built on a flawed slice | A slice starts only after the previous one is accepted; acceptance is a command only you run |
| Lost context between sessions | State printed at every session start; progress log required before Claude Code stops |
| Endless retries | Three attempts per problem, then a logged defect and a question |
| Silent assumptions | Decision log, question log, deviation register |

## Limits of these controls

- The guard hook and the permission rules prevent mistakes. They are not a security boundary: a shell command can be written in a form the patterns do not catch. `npm run review` shows changes to protected files after the fact, which is why step 1 of the review matters.
- The hooks, skills and the subagent were written against the Claude Code documentation and tested by feeding them the documented inputs. They have not been run inside a Claude Code session in this repository. Check them once during set-up (step 7).
- Tested outside Claude Code with simulated inputs: the guard hook (22 cases), the lint hook, the stop hook, the session-start hook, the guardrail check, `verify`, `status` and `review`, and the start, ready, reject and accept flow. After that test, `accept` and `reject` were changed to record the decision in its own commit and to refuse an uncommitted working tree; that last change was syntax-checked but not run again. Run `npm run accept` once on slice S0 and check that the commit and the tag `accepted-S0` exist.
- The branch rule was tested with simulated inputs: the branch script (naming, numbering per day, refusals) and the guard hook (11 cases). The step in which `status start` records the branch of a slice was not run end to end, because it needs approved decisions; check on slice S0 that `docs/control/status.json` shows the branch.
- The specifications in `docs/brief/PROTOTYPE-ARCHITECTURE.md`, `docs/brief/DATA-SPEC.md` and `docs/slices/` still describe version 1 of the prototype and are being rewritten (decision D-007). Do not start a slice before that.
- The three MCP servers in `.mcp.json` were not started in the environment where this repository was prepared. Package names and versions were checked on npm.
- The UI fidelity check has been run on SAPUI5 freestyle pages, not yet on screens generated by SAP Fiori elements. Expect to adjust selectors in `ui-fidelity.config.json` in slice S0.
- The versions of the SAP MCP servers are early releases. If one fails to start, Claude Code is told to continue without it and to say so.
- Do not run Claude Code with permission checks bypassed in this repository; that mode skips the prompts the controls rely on.
