# Demo runbook

How to start and present the prototype for supplier qualification (WP1) and supplier inquiries (WP2). Written for a presenter who has not seen the project. The steps refer to `docs/brief/DEMO-SCRIPT.md`; keep it open beside this runbook.

## 1. Before the demo

| What | How |
|---|---|
| Computer | Windows, macOS or Linux with Node.js 22.9 or later and Google Chrome or Microsoft Edge |
| Install, once | In the project folder: `npm ci` |
| Clean files | Run `git status`. It must say "nothing to commit". If `app/*/webapp/manifest.json` shows a change with the line `"async": true`, an editor tool wrote it (defect DEF-006); discard it with `git checkout -- app` |
| Start | `npm start`. The first start builds SAPUI5 once and takes a few minutes; later starts take about 20 seconds. Wait for the line `server listening on { url: 'http://localhost:4004' }` |
| Check | Open `http://localhost:4004/launchpad.html` and sign in as `anna` (section 2). Seven tiles appear, each with the subtitle "Prototype with illustrative data" |
| Fresh data | `npm run reset` (section 5), even right after the start |

The prototype keeps its data in memory. Stopping it and starting it again also restores the initial data.

## 2. Signing in as the people of the demo

The prototype has five mock users. The browser asks for a user name and a password; the user name is the sign-in name below, the password stays empty.

| Person | Role in the demo | Sign-in name | Used in |
|---|---|---|---|
| Anna Becker | Purchaser and buyer, Operating Company A | `anna` | Flows A, C, B, F; step D4, D6, E8 |
| Jonas Weber | OT representative for Operating Company A | `jonas` | Flow D |
| Katrin Vogel | Owner of the HSE tab; HSE representative | `katrin` | Steps D8, E1 to E6 |
| Miriam Scholz | SLM process owner | `miriam` | Steps E7, E9 |
| Ben Krüger | Second purchaser; deputy of OT | `ben` | Steps C3, D10; questions from the audience |

A browser keeps one sign-in per window group. To be signed in as several people at the same time, give each person a browser profile of their own:

1. In Chrome, open the profile menu (the round icon at the top right) and choose "Add". Create the profiles "Anna", "Jonas", "Katrin" and "Miriam" (and "Ben" if needed). In Edge the menu is the same.
2. In each profile, open `http://localhost:4004/launchpad.html` and sign in with that person's name.
3. Arrange the windows so that Anna's window is in front; switch with Alt+Tab.

A private window (Ctrl+Shift+N) works for one more person, but all private windows share one sign-in. To change the person in a window, close all its windows and open the address again.

The name of the signed-in person shows in the user menu at the top right of the launchpad.

## 3. Language

English is the default. For German, open `http://localhost:4004/launchpad.html?sap-language=de` (step Z1). Each window has its own language, so the same demo can run in German in one profile and in English in another. The suppliers' e-mails and the comments of the workbook stay as written, in English or German. A reply to an English e-mail is drafted in English; the buyer can switch the draft language (step F5, position C10).

## 4. The runs

### Short run, about 15 minutes

| Order | Steps | Who | Where |
|---|---|---|---|
| 1 | A1 to A5 | Anna, then the presenter in "SAP Ariba SLP (simulated)" | Supplier Qualification Readiness; SAP Ariba SLP (simulated) |
| 2 | C1, C2 | Anna | Readiness view of Nordwind Metall GmbH |
| 3 | B1 to B4 | Anna | Purchase Requisitions (simulated), requisition 10004512 |
| 4 | D1 to D6 | Jonas; Anna; the presenter in SAP Ariba SLP (simulated) | Notifications (simulated); readiness view; requisition 10004512 |
| 5 | F1 to F3, F8 | Anna | Supplier Mailbox (simulated), messages M1 and M4 |

### Full run

All flows in the order of the demo script, A, C, B, D, E, F, with their variants, then the closing steps Z1 and Z2. Plan about 60 minutes.

### Where the order matters

| Rule | Why |
|---|---|
| A4 before C1, C2 before B2, B3 before D1 | Each step continues the state the previous one left: the HSE questionnaire is in progress, the OT request is pending, the justification is recorded |
| D5 needs A4 | "Approve questionnaire (simulated)" is offered only for a questionnaire that was sent |
| B10 only after D6, or after a reset | B10 changes the supplier of requisition 10004512; D6 expects the original supplier |
| D8 before E7 | Flow E activates rule version 2027-01. Every result after that uses the new version; steps A to D expect version 2026-12 |
| E1 to E6 before E7 | 2027-01 can be activated only when the HSE tab is signed off |
| E8 only after E7 | It shows the effect of the new version |
| Flow F is independent | The mailbox does not depend on flows A to E and can be shown at any point |

After Flow E, reset before showing flows A to D again.

## 5. Reset

The reset restores the initial data of everything: suppliers, questionnaires, requests, requisitions, rule versions (2026-12 active again), messages and history. It takes about two seconds.

| Way | How |
|---|---|
| Command | In a second terminal in the project folder: `npm run reset`. It answers "Demo data reset to the initial state at …" |
| In the prototype | Tile "SAP Ariba SLP (simulated)", toolbar of the supplier list: "Reset Demo Data", then confirm. A message confirms the reset |

After a reset, reload every other open window (F5), or it shows the data it had loaded before.

## 6. What to say is simulated

- SAP Ariba SLP, the purchase requisition, the card in Teams or Outlook and the mailbox are stand-ins for the real systems. Their titles say "(simulated)". The readiness view and the decision screen stand for apps that would run in the launchpad of SAP S/4HANA and on SAP BTP.
- The rule engine and the readiness check are real code, running on illustrative rules. Adding a product group, changing the value of a requisition or activating a rule version changes the result live.
- Explanations, drafted justifications, proposed conditions, classifications and drafted replies are prepared texts, not output of a model. They carry the AI notice because in the solution a model writes them.
- Nothing is sent and no system is called. "Sent (simulated)" and "Routed (simulated)" are records in the prototype.
- Operating companies, product groups, questionnaires, rules, comments, suppliers and e-mails are illustrative. They are replaced when the customer provides a test extract of the workbook and sample e-mails.
- The positions in section 7 are questions to the customer, not agreed behaviour.

## 7. Positions to confirm with the customer

The prototype takes these positions (brief, section 8). Put each to the customer as a question, ideally at the step that shows it.

| No. | Question | Shown at |
|---|---|---|
| C1 | Should the purchaser see readiness in SAP S/4HANA and qualify the supplier in SAP Ariba SLP, two systems for one task? | A2 to A5 |
| C2 | Does an exception belong to supplier, product group, operating company and requirement and hold until its review date, or do you also need exceptions per contract or order? | C1, D3 |
| C3 | Is the purchase requisition the right place for the second control? Does every purchase pass a requisition? Is a required justification acceptable under "no hard block"? | B2, B3 |
| C4 | Should the function be informed by a card in Teams or Outlook and decide on a decision screen under its own sign-on? Which channel do you prefer? | D1, D2 |
| C5 | Should a requirement whose condition needs purchase data be listed apart in the readiness view and evaluated only at the requisition? | A6, B5 |
| C6 | Should a result name the functions whose rules are signed off and say nothing about the others? | A2 |
| C7 | With a pending exception as the only gap, may the purchaser continue by referring to the request, without writing a second text? | B9 |
| C8 | Should an exception stop covering the requirement after its review date? | A12 |
| C9 | Should "Exception confirmed" look positive like "Ready" and differ only by its word, or look different? | A11, D4 |
| C10 | Should the reply language follow the language of the inquiry, with the buyer able to switch? | F2, F4, F5 |
| C11 | Should an inquiry without an approved answer get no drafted answer, only a holding reply and a routing proposal? | F8, F11 |
| C12 | Can you provide a test extract of the workbook and sample e-mails to replace the illustrative data? | Any |

## 8. If something goes wrong

| Symptom | What to do |
|---|---|
| A page shows old data after a reset or after an action in another window | Reload the page (F5) |
| The browser does not ask for a user name, or shows the wrong person | Close every window of that profile and open the address again; or use another profile |
| `npm run reset` says the prototype does not answer | Start it with `npm start` and wait for the line "server listening" |
| A step does not show what the demo script says | Check the order rules of section 4; then reset and start the flow again |
| The launchpad stays blank on the first start | SAPUI5 is still being built; wait for the start to finish and reload |
| Anything else | Stop the prototype with Ctrl+C and run `npm start` again; this restores the initial data as well |
