# Visual review of a slice

The lint and the runtime check prove how a screen is built. They cannot see whether it looks right. This review closes that gap. Do it after `npm run ui:check` reports 0 errors.

## How

1. Open every new screenshot in `ui-fidelity/shots/` (desktop and tablet).
2. Open the matching reference image in `docs/reference/` and the wireframe of the screen.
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
| V8 | Is exactly one action emphasized, and is it the one the user is most likely to take? |
| V9 | Is the screen filled like a real one: enough rows, no large blank area, no placeholder text? |
| V10 | Would a user of SAP S/4HANA take this screen for an SAP app at first sight? If not, name the first thing that gives it away. |

## Additional questions for AI content

| No. | Question |
|---|---|
| V11 | Is every AI-generated value marked with the AI notice, close to the value? |
| V12 | Are the AI draft and the final value both visible, and can they be told apart without reading a legend? |
| V13 | Does each flagged criterion say in words why it is flagged? |

## Additional questions for the conversation pane

| No. | Question |
|---|---|
| V14 | Is the pane on the right, clearly narrower than the work content, with its own header? |
| V15 | Are the user's messages on the right and the agent's on the left, and are results shown as cards, not as plain text blocks? |
| V16 | Does each agent answer show the AI notice and the source with time? |
| V17 | Is the prompt input at the bottom, fully visible, with quick prompts above it? |
| V18 | Does the confirmation card show action, system, object, acting person, change and effect, with Cancel, Edit and Confirm, and only Confirm emphasized? |
| V19 | Is the pane free of the Joule name, the Joule logo and colours that are not from the theme? |

## Result table

Fill one table per screen.

| Screen | Viewport | Questions answered "no" | What was wrong | Fixed | Screenshot after the fix |
|---|---|---|---|---|---|
| | | | | | |

State also what could not be judged from the screenshots, so that the human reviewer looks at it.
