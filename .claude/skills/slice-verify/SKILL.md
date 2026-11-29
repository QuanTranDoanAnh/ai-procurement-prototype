---
description: Run all verification gates for the slice in work and fix what they report. Use before reporting a slice as finished and after every larger change.
allowed-tools: Bash(npm run verify) Bash(npm run verify:ui) Bash(node scripts/status.mjs *)
---

Verify the slice in work. Slice: !`node scripts/status.mjs current`

1. Run `npm run verify`. Fix every failure at its cause.
2. Make sure the app is running (`npm start` in the background). Run `npm run verify:ui`. Fix every finding.
3. For each failure, count your attempts. After three failed attempts at the same problem: stop, add a defect to `docs/control/DEFECTS.md` and a question to `docs/control/QUESTIONS.md` with what you tried, and report it. Do not try a fourth variation.
4. Never make a gate pass by weakening it. The list of what is not allowed is in `docs/process/WORKFLOW.md`, section 5.
5. When both commands pass, go through the acceptance criteria in the slice file one by one and check each against the running app or the screenshots in `ui-fidelity/shots/`. Report each criterion as met or not met, with the evidence.

If everything is met, continue with `/slice-handover`.
