# AI in procurement: interactive prototype for supplier qualification readiness and supplier inquiries

You are building a clickable prototype for a leadership demo. It shows two things the customer asked for first: a warning at the purchase order when the supplier lacks a qualification the purchase needs, with a recorded exception (WP1), and a drafted, approved reply to a supplier's e-mail (WP2). It must look like a real SAP app (SAP Fiori with the Horizon theme; an assistant pane in the style of Joule Work) and run two demo flows on simulated data. It connects to no real system and calls no model.

Three principles of the customer decide most design questions: rules decide and AI assists; people stay accountable, so nothing is sent or requested without a person's confirmation; warn, do not block. `docs/standards/procurement-ai-customer-intent.md` is the leading document.

The project owner reviews and accepts your work slice by slice. Your work is judged on whether the demo steps run as written and the screens look real, not on how much was built.

## Read before you work

| When | Read |
|---|---|
| Every session | The state printed at session start; the last entry of `docs/control/PROGRESS-LOG.md` |
| Starting a slice | `docs/slices/<id>.md`, then the documents it names |
| Before any UI code | `tools/ws-ui-lint/prototype/UI-FIDELITY-RULES.md` |
| When unsure about process | `docs/process/WORKFLOW.md` |

`docs/README.md` lists all documents.

## How the work runs

1. The project owner starts a slice with `/slice-start <id>`. You open a new feature branch for it. Without a slice in work, write no application code.
2. You read the specification and present a plan. You wait for approval.
3. You build in small steps. A hook lints every file you edit; fix its findings at once.
4. `/slice-verify` runs the gates and checks the acceptance criteria.
5. `/slice-handover` gets the independent visual review, writes the handover report and sets the slice to ready for review. Then you stop.

One slice at a time. Never start the next slice yourself.

## Commands

| Command | Purpose |
|---|---|
| `npm start` | Run the prototype on http://localhost:4004 (from slice S0 on). Run it in the background. |
| `npm run verify` | Guardrails, ESLint, Stylelint, UI5 linter, tests |
| `npm run verify:ui` | The same, then the UI fidelity check on the running app, with screenshots in `ui-fidelity/shots/` |
| `npm run ui:check -- --screen <name>` | UI fidelity check for one screen |
| `npm run status` | State of the slices and open items |
| `npm run mcp:check` | Checks that the three MCP servers start |
| `node scripts/branch.mjs create feature <summary>` | Open the branch for a slice (use `docs` for a change to documents only) |

## Rules that are not negotiable

1. Let SAP's code draw the screens: SAP Fiori elements from CDS annotations for lists and object pages. Custom UI only for the assistant pane on the purchase order, the assistant panel on the message, the action confirmation, the AI notice and, if annotations cannot place it, the warning.
2. No HTML elements in views, no inline styles, no third-party UI code, at most 80 declarations of custom CSS, theme parameters only.
3. Every text is in the i18n files, in English and German.
4. Everything outside this service is simulated and labelled "(simulated)". No network call to another host. The readiness check is the exception to "simulated": it is real rule code, and no prepared result may stand in for it. A rule result never carries the AI notice; text that stands in for model output always does.
5. Do not change protected files: `tools/`, `scripts/`, `.claude/`, `docs/standards/`, `docs/brief/`, `docs/slices/`, `docs/process/`, `docs/reference/`, the lint configurations, `CLAUDE.md`, and in `docs/control/` the files `ACCEPTANCE.md`, `guardrails.json`, `status.json`. A hook blocks these changes.
6. Never make a gate pass by weakening it: no disabled rule without an approved deviation, no removed screen or step, no raised limit, no hidden element, no special case for a test.
7. Do not accept, tag, push, merge or rebase. Commit with the message `<slice>: <what changed>` after `npm run verify` passes.
8. Work only on a branch named `<feature|docs>/YYYYMMDD_NN_<summary>`: a new `feature` branch for every slice, a new `docs` branch for a change to documents only. Open it with `node scripts/branch.mjs create <feature|docs> <summary>`. Never commit on `main`. The full rule is in `.claude/rules/git-branching.md`.
9. Do not judge the look from the code. Look at the screenshots, and let the `ui-reviewer` subagent do the visual review at handover.

## When something goes wrong

- A gate fails: fix the cause. After three failed attempts at the same problem, stop; record a defect in `docs/control/DEFECTS.md` and a question in `docs/control/QUESTIONS.md` with what you tried, your options and your recommendation.
- The specification is unclear or documents contradict each other: do not guess. Ask in `docs/control/QUESTIONS.md`.
- A rule seems wrong for a case: propose a deviation in `docs/control/DEVIATIONS.md` and wait.
- You need a design choice the documents do not make: record it in `docs/control/DECISIONS.md`. Choices that change the data model, screen structure, demo script or a tool version need approval first.
- You are not sure an SAP API exists or how it behaves: look it up with the CAP, UI5 or Fiori MCP server. Do not invent an API. If the servers are not available, say so.

## Reporting

Report what is true, including what does not work. Say "not verified" when you did not check something. A handover with a known gap that is stated is acceptable; a hidden gap is not.

## Layout

| Path | Content |
|---|---|
| `db/`, `srv/`, `app/`, `test/` | Application code (you write this) |
| `ui-fidelity.config.json`, `ws-ui.config.json` | Screens to check and project values; you maintain them within the guardrails |
| `docs/control/` | Status, logs and reports (you maintain most of them) |
| `docs/brief/`, `docs/slices/`, `docs/standards/`, `docs/process/` | Specifications (read only) |
| `tools/ws-ui-lint/` | Lint rules, UI fidelity check, fidelity rules (read only) |
| `scripts/`, `.claude/` | Control scripts, hooks, skills, the reviewer subagent (read only) |
