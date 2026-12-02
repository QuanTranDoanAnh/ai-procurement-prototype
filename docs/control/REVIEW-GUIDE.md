# Review guide for the project owner

How to review a slice that Claude Code reports as ready. Plan about 20 minutes.

## 1. Run the summary

```sh
npm run review
```

Check in its output:

| Section | What to look for |
|---|---|
| Last verification | Passed, with the UI check included |
| Guardrails now | "ok" |
| Changes to protected files | Empty, unless you changed something yourself. Any other entry means a check or a specification was altered: ask why before going on. |
| Suppressed lint rules | Each line has a deviation ID that you approved |
| Open items | No open defect for this slice; no open question; no decision waiting |

## 2. Read the handover report

`docs/control/handovers/<slice>.md`. Read section 2 (acceptance criteria) against the slice specification, section 9 (changes outside the slice) and section 10 (known gaps).

## 3. Look at the screens

Open `ui-fidelity/shots/`. Compare with the reference images in `docs/reference/`. Ask three questions per screen: would a user of SAP S/4HANA take this for an SAP app? Is every status one of the fixed words, with a gap in orange and not in red? Where a person chooses between two ways, does one look preferred?

## 4. Run the demo steps

Start the app with `npm start`, open the launchpad sandbox, and run the demo steps that the slice covers, exactly as written in `docs/brief/DEMO-SCRIPT.md`. Try one thing the script does not say, for example a button that is not part of the flow.

## 5. Decide

```sh
npm run accept -- S7
npm run reject -- S7 "what has to change"
```

Run both commands on the slice branch. After accepting, merge the branch into `main`:

```sh
git switch main && git merge --no-ff <slice branch>
```

Accept only when the steps run as written. A rejection with a precise reason costs less than an accepted slice with a flaw, because every later slice builds on it.

## Between slices

- Answer open questions in `docs/control/QUESTIONS.md` and set proposed decisions and deviations to `approved` or `rejected`.
- If a specification has to change, change the file in `docs/slices/` or `docs/brief/` yourself and note it in the decision log.
- Start the next slice in Claude Code with `/slice-start <id>`.
