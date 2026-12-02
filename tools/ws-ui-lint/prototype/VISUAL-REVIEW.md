# Visual review of a slice

The lint and the runtime check prove how a screen is built. They cannot see whether it looks right. This review closes that gap. Do it after `npm run ui:check` reports 0 errors.

Version 3 follows version 3 of the prototype brief. The questions V14 to V17 and V19 concerned the assistant pane and are withdrawn; they keep their numbers. V23 to V28 are new.

## How

1. Open every new screenshot in `ui-fidelity/shots/` (desktop and tablet).
2. Open the matching reference image in `docs/reference/` and the sketch of the screen.
3. Answer every question below with yes or no. For each "no", say what is wrong and where.
4. Fix every "no". Run `npm run lint:all` and `npm run ui:check` again and look at the new screenshot.
5. Write the result table into the hand-over message of the slice.

Judge only what is visible in the screenshot. If something cannot be seen there, take another screenshot of that state (add a screen with steps to `ui-fidelity.config.json`) instead of assuming.

## Questions for every screen

| No. | Question |
|---|---|
| V1 | Is the launchpad shell bar at the top, with the app title and the user avatar? |
| V2 | Does the page have the same parts in the same order as the reference of its floorplan (title, filter bar or header, content, footer)? |
| V3 | Is there a clear order of sizes: page title largest, section and table titles next, body text smallest? |
| V4 | Is the spacing even? No element touches an edge, no two margins add up to a visible gap, columns line up. |
| V5 | Is nothing cut off, overlapping or wrapped where the reference keeps one line? Check table headers, buttons, the last row and the bottom of the window. |
| V6 | Are numbers and amounts right-aligned, with their unit, and dates in the format of the language? |
| V7 | Does every status have a text, and a semantic colour that fits its meaning? |
| V8 | Is at most one action emphasized, and is it the one the user is most likely to take? |
| V9 | Is the screen filled like a real one: enough rows, no large blank area, no placeholder text? |
| V10 | Would a user of SAP S/4HANA take this screen for an SAP app at first sight? If not, name the first thing that gives it away. |

## Additional questions for results, status and AI content

| No. | Question |
|---|---|
| V11 | Is every text written by AI (explanation, drafted justification, proposed rule condition, classification, drafted reply) marked with the AI notice, close to the text? |
| V12 | Does every result say "Determined by rule", with the rule version and the time of the data, and is it free of the AI notice? |
| V13 | Does each requirement that is not covered say in words why, and does the warning in the requisition say that the requisition can be saved and what is needed to continue? |
| V23 | Are only the fixed status words used, and is no gap shown in red? Positive for covered, critical for not covered, neutral for unknown. |
| V24 | Is there one status per product group, never one for the supplier as a whole, and does the result say which functions it covers? |

## Withdrawn questions

| No. | Question |
|---|---|
| V14 | Withdrawn in version 3 (assistant pane on the right). |
| V15 | Withdrawn in version 3 (messages and cards of the pane). |
| V16 | Withdrawn in version 3 (AI notice in the pane). |
| V17 | Withdrawn in version 3 (prompt input). |
| V19 | Withdrawn in version 3 (Joule name in the pane). |

## Additional questions for requests and decisions

| No. | Question |
|---|---|
| V18 | Does the exception request show the action, the function it goes to, the object, the acting person, the justification and its effect, and the note that nothing has been sent yet, with Cancel, Edit and Confirm, and only Confirm emphasized? |
| V25 | Where a person chooses between two ways, do both have equal weight: sending the questionnaire or requesting an exception; Confirm, Reject and Return; Accept, Correct and Reject? |
| V26 | Does the decision page show the request in the fixed order of fields, name the person who is signed in, and offer a reason and a review date? Is the requester's justification shown as a quotation? |
| V27 | In the requisition: is the text field called a justification, does a note say that it is recorded with the user's name and is not an exception, and is the existing status display shown with its origin? |
| V28 | In the rule review: does each proposal stand beside the comment it comes from, with tab and row, with the AI notice and with the decision of the tab owner? Does nothing make an undecided proposal look like an active rule? |

## Additional questions for the mailbox

| No. | Question |
|---|---|
| V20 | Is the supplier's message shown as plain text, as received, in its own section? |
| V21 | Is the drafted reply visibly a draft that has not been sent, apart from the agent's note (classification, sources), with the knowledge sources named by title and location? |
| V22 | Are the simulated screens (mailbox, card, SAP Ariba SLP) free of the logos, colours and layouts of Outlook, Teams, Copilot, Microsoft and SAP Ariba, and do they look like SAP Fiori apps? |

## Result table

Fill one table per screen.

| Screen | Viewport | Questions answered "no" | What was wrong | Fixed | Screenshot after the fix |
|---|---|---|---|---|---|
| | | | | | |

State also what could not be judged from the screenshots, so that the human reviewer looks at it.
