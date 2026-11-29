---
description: Start work on one slice of the prototype. Run only when the project owner asks for it.
argument-hint: [slice-id, for example S1]
disable-model-invocation: true
allowed-tools: Bash(node scripts/status.mjs *) Bash(node scripts/branch.mjs *)
---

Start slice $0. Follow these steps in order.

1. Open the branch of the slice: `node scripts/branch.mjs create feature <summary>`, where the summary begins with the slice id in lower case and says in a few hyphenated words what the slice builds (rule: `.claude/rules/git-branching.md`). If the script refuses, report the reason and stop.
2. Run `node scripts/status.mjs start $0`. If it refuses, report the reason and stop. Do not change `docs/control/status.json` by hand.
3. Read, in this order:
   - `docs/slices/$0.md` (the specification and acceptance criteria of this slice);
   - `docs/brief/PROTOTYPE-BRIEF.md`, `docs/brief/PROTOTYPE-ARCHITECTURE.md`, `docs/brief/DATA-SPEC.md` and the steps of `docs/brief/DEMO-SCRIPT.md` that the slice names;
   - the sections of `docs/standards/` that the slice names;
   - `tools/ws-ui-lint/prototype/UI-FIDELITY-RULES.md`;
   - the open entries in `docs/control/DEFECTS.md`, `docs/control/QUESTIONS.md` and `docs/control/DECISIONS.md`.
4. Write a plan and present it. The plan lists: the files you will create or change; the CDS entities, annotations and service actions involved; the screens and states you will register in `ui-fidelity.config.json`; how each acceptance criterion will be met; anything in the specification that is unclear or seems wrong.
5. Stop and wait for the project owner to approve the plan. Write no application code before that.
6. After approval, add a progress log entry (format at the top of `docs/control/PROGRESS-LOG.md`) and begin.

During the work, follow `docs/process/WORKFLOW.md`. When the acceptance criteria are met, run `/slice-verify`.
