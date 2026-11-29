---
description: Prepare the handover of the slice in work for review by the project owner. Use after /slice-verify has passed.
allowed-tools: Bash(npm run verify:ui) Bash(node scripts/status.mjs *) Bash(git status *) Bash(git add *) Bash(git commit *)
---

Hand over the slice in work. Slice: !`node scripts/status.mjs current`

1. Run `npm run verify:ui` once more with the app running. It must pass. The handover is refused without a passed run from the last 60 minutes.
2. Ask the `ui-reviewer` subagent to do the visual review of the screenshots of this slice. Give it the slice id and the screen names. Do not do the visual review yourself.
3. Fix every "no" the reviewer reports, then repeat steps 1 and 2. Record what you fixed.
4. Write `docs/control/handovers/<slice>.md` from `docs/control/handovers/TEMPLATE.md`. Fill every section. Write "none" where there is nothing; do not leave a section out.
5. Add the final progress log entry for the slice.
6. Commit the work on the slice branch with the message `<slice>: <what was built>`. Do not push, tag or merge.
7. Run `node scripts/status.mjs ready <slice>`. If it refuses, fix the reason it gives.
8. Report in five lines or fewer: the branch name, what was built, what is simulated, what the reviewer should look at first, open questions. Then stop. Do not start the next slice.
