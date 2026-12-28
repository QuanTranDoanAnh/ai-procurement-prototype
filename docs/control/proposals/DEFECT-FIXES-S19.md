# Proposal: fix the three open defects (S19)

Status: proposed by Claude Code on 29 December 2026, after the owner asked to fix the three open defects. Nothing of it is built. A slice is needed because two of the fixes change code in `app/` and the screen list (CLAUDE.md, "How the work runs", step 1).

## 1. The defects and the proposed fix

| Defect | What is wrong | Proposed fix | What it changes |
|---|---|---|---|
| DEF-014 | Sometimes the readiness app requests `sap/cards/ap/common/services/RetrieveCard.js`. The pinned SAPUI5 build does not contain it, so the request fails with 404 (PF-C12, timing-dependent). | Switch off the collaboration manager (`isCollaborationManagerServiceEnabled` returns false), as `app/mailbox` has done since D-062, in the Component.js of every SAP Fiori elements app that does not do so yet: readiness, decisions, openitems, requisitions, rules, slp. | Six Component.js files. Nothing visible: the prototype shares no cards with any channel (PF-16). |
| DEF-016 | Screen `open-items-list`: (a) a focus rectangle on the shell-bar title "Open Items"; (b) on desktop, empty grey space below the six rows. | (a) In `ui-fidelity.config.json`, add a step to `open-items-list` and `open-items-list-de` that clicks into the page after load, as the screens of S14 to S16 already do. The slice first checks in a real browser whether a person sees the rectangle. If they do, it is fixed in the app, not in the check. (b) Keep as it is: the space follows from the six open items in the seed data. A list report with six rows looks like this in SAP Fiori. Adding seed data only to fill the screen would change the demo data. | One config entry per screen, or the app if (a) shows in a real browser. |
| DEF-017 | Screens `assistant-answer` and `assistant-answer-de`, tablet: a 12 px grey strip to the right of the white page header. | Check in Chrome at tablet width (1024 px), as was done for DEF-015 on desktop. The headless browser of the check draws no scrollbar. If the strip does not show in a real browser, set it to deferred with DEF-015 and record the measurements. If it does show, fix it in the app, at most three attempts, then a question. | No code if the check confirms the DEF-015 mechanism. |

## 2. Recommendation

Build all three as one slice, S19. In it:
- DEF-014 is fixed in the code.
- DEF-016 (a) is fixed, in the check or in the app, depending on the real-browser result.
- DEF-016 (b) and DEF-017 end deferred, with the evidence, unless the real-browser check shows them to a person.

No gate is weakened: no screen or step is removed, no limit is raised, and nothing is hidden.

## 3. Out of scope

DEF-015, which stays deferred; changes to seed data; any new function; any change to the MCP adapter.
