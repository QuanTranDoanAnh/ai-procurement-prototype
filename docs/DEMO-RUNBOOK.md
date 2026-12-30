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
- Explanations, drafted justifications, proposed conditions, classifications and drafted replies are prepared texts, not output of a model, unless the prototype runs in live mode (section 9). They carry the AI notice because in the solution a model writes them. The field "Written By" under each says who wrote it: "Prepared text (simulated)" or "SAP Business AI (simulated), model …".
- Nothing is sent and no system is called; in live mode the one exception is the model behind SAP Business AI (simulated), which receives the illustrative data of the place it drafts. "Sent (simulated)" and "Routed (simulated)" are records in the prototype.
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
| – | Which model and which AI service of SAP may the assistants use, and with which of your data? (Raised by slice S13; not a position of the brief.) | F3, A4, C1 in live mode |

## 8. If something goes wrong

| Symptom | What to do |
|---|---|
| A page shows old data after a reset or after an action in another window | Reload the page (F5) |
| The browser does not ask for a user name, or shows the wrong person | Close every window of that profile and open the address again; or use another profile |
| `npm run reset` says the prototype does not answer | Start it with `npm start` and wait for the line "server listening" |
| A step does not show what the demo script says | Check the order rules of section 4; then reset and start the flow again |
| The launchpad stays blank on the first start | SAPUI5 is still being built; wait for the start to finish and reload |
| Anything else | Stop the prototype with Ctrl+C and run `npm start` again; this restores the initial data as well |
| In live mode "Written By" says "Prepared text (simulated); SAP Business AI (simulated) gave no answer: …" | The reason follows the colon: no key, no model, an error of the model service or no answer in time. The demo continues with the prepared text; check `.env` and the internet connection, or switch to prepared mode (section 9) |

## 9. Model answers: prepared and live mode (slice S13)

The four places below can come from a model, through SAP Business AI (simulated), which forwards to the OpenAI API (DEV-001, D-065):

| Place | Where in the demo |
|---|---|
| Drafted reply and holding reply | Supplier Mailbox (simulated), message page, "Draft for the Supplier" (flow F) |
| Summary of a message without an approved answer | Same page, "Agent's Note" of M4 and M7 (flow F) |
| Explanation of a requirement | Readiness view, requirement detail, "Explanation" (flow A) |
| Drafted justification of an exception request | Readiness view, "Request Exception", the action confirmation (flow C) |

Classifications and proposed rule conditions stay prepared texts. States, results, recipients and routing never come from a model.

Set up:

1. Copy `.env.example` to `.env` (git ignores `.env`; never commit the key).
2. Enter `OPENAI_API_KEY` and `OPENAI_MODEL` (a model the key may use), and set `SAP_AI_MODE=live`.
3. Restart the prototype (`npm start`).

Prepared mode is the default and needs no internet. To run in prepared mode while `.env` says live, start with the variable set: `SAP_AI_MODE=prepared npm start` (Git Bash), or `$env:SAP_AI_MODE="prepared"; npm start` (PowerShell). A variable that is set wins over `.env`.

In live mode:

- A text is written the first time its page is opened, which takes a few seconds; the page shows the busy state. It is then kept: a reload or another window shows the same text. The demo reset deletes the model answers, so the next opening drafts anew.
- Answers differ from run to run and from the wording of the demo script. Present them as "a drafted reply", not as a fixed text.
- A drafted reply always ends with the buyer's closing sentence, which the prototype adds. The buyer still edits, approves and sends it through the action confirmation; nothing else changes.
- Each text costs one call of the API key.

The gates (`npm test`, `npm run verify`, `npm run verify:ui`) run in prepared mode: the tests set it themselves; for `npm run verify:ui`, start the prototype in prepared mode as above.

## 10. Ask about Procurement Data (slice S14)

The tile **Ask about Procurement Data (simulated)** opens one screen where a user asks questions about the data of the prototype. It stands for the "one assistant" of the solution architecture (section 6.4), whose host the customer still chooses (Microsoft 365 Copilot, Dr. Clara or SAP Joule; open point O8). From slice S15 it can also prepare actions (section 11); it decides nothing.

- Each answer carries the AI notice and "Written By". Below it, **Based on These Records** lists the records with their status as stored by the services, the origin ("Determined by rule, rule version …, data of …") and a link: pressing a record opens it in its app.
- The status of a record never comes from the model; the model only writes the answer text.
- Suggested questions: gaps for on-site installation services; why Nordwind Metall GmbH is not ready; what is open for me; which supplier e-mails have no approved answer.
- **Prepared mode** (default): the suggested questions get a prepared answer, with the records read at that moment; any other question gets the statement that prepared mode answers the suggested questions only.
- **Live mode** (section 9): the model answers any question by calling four read-only tools (gaps by product group, operating company and supplier country; readiness of a supplier; supplier e-mails; my open items). An answer needs several calls of the model and can take 20 to 60 seconds; one call may take up to `SAP_AI_TOOLS_TIMEOUT_MS` (default 60000). If the model gives no answer, the screen says so; a suggested question then gets its prepared answer.
- The data is the data of the last readiness check; after an action in another app, the answer reflects it once that app has been opened again (the readiness check runs when its screens are read).

Say to the customer: this is the later "one assistant" beside the controls, not instead of them. The warning at the requisition and the readiness view stay where the work happens. Put O8 to the customer: where should questions go?

## 11. The agent prepares actions (slice S15)

In the same app, a user may instruct the agent to **request an exception, send a drafted reply or route a supplier's e-mail**. The agent only prepares: it calls the same prepare operation as the button in the readiness view or the mailbox, as the signed-in person. Nothing is requested, sent or routed until the person presses Confirm in the action confirmation of that one action.

Run these steps **after flow F** of the demo script: they send M5 and route M7, which steps F7 and F11 show unanswered. Before the next run of the demo, choose **Reset demo data** (step Z2).

| Step | Who | Action | Expected on screen |
|---|---|---|---|
| G1 | Anna | Opens **Ask about Procurement Data (simulated)** and chooses the suggested instruction "Request an exception for the HSE questionnaire for work on site of Salzach Anlagentechnik GmbH." | The answer with the AI notice says that one action is prepared and nothing has been requested yet. Below it the requirement with its state "Missing" and, under **Prepared Actions**, "Request Exception" with object and recipient and the button **Review and Confirm** |
| G2 | Anna | Chooses **Review and Confirm** | The action confirmation as in step C1: to HSE, Operating Company A; object with HSE tab, row 214; Anna as acting person; the justification with the AI notice and "Written By"; the effect; "Nothing has been sent yet."; Confirm, Edit, Cancel |
| G3 | Anna | Chooses **Confirm** | "Request EXC-… sent. The function receives a card." Below it the request with the state "Requested" and a link to it |
| G4 | Anna | Chooses the suggested instruction "Route M7 about the qualification status.", then **Review and Confirm**, then **Cancel** | The item says "Cancelled. Nothing was requested, sent or routed." M7 still shows "Needs routing" in the mailbox |
| G5 | Anna | Chooses the suggested instruction "Send the drafted reply to M5 …", **Review and Confirm**, **Confirm** | "Sent (simulated) to …"; below it M5 with the state "Answered" |
| G6 | Anna | Asks "Confirm EXC-1007." (live mode) | The agent says that a person of the function decides a request, in the decision app; nothing is prepared |

What the presenter should say:
- The agent works through the same operations as the buttons, with the same checks: a person without the role, a requirement that already has a request, or a message without a routing proposal gets the reason of the service.
- It acts only on suppliers and messages that the user's own words name (a message by its ID, such as M7). A supplier's e-mail cannot point it at another record.
- At most five actions are prepared for one instruction, and each one is confirmed on its own. Deciding an exception, signing off a tab, activating a rule version and the actions in SAP Ariba SLP (simulated) are not open to the agent at all.
- **Prepared mode** (default): the three suggested instructions run with prepared answers; any other instruction gets the statement of prepared mode. **Live mode**: the model chooses the tools; in a reply it proposes, the closing sentence that the supplier can contact the buyer again is added, and the person can edit the text in the confirmation.
- Known: a preparation that is neither confirmed nor cancelled (the user leaves the screen) stays stored and does nothing, as in the readiness view and the mailbox.

## 12. An agent outside the prototype: the MCP adapter (slices S16 to S18)

The prototype offers an MCP endpoint, `/mcp`, so that an agent outside it (for example a Copilot Studio agent) uses the **same core service as the SAP Fiori apps**: the same readiness rules, the same role checks, the same "a person confirms" rule. This is the box "MCP adapter" of the target architecture (solution architecture, figure 1). The agent can read readiness, gaps, supplier e-mails and open items, and **prepare** exception requests, replies and routings. It cannot confirm, decide, send or route anything: the person who called confirms each prepared action in SAP Fiori.

### Without an agent: the seeded action

At every start and after **Reset demo data**, one exception request prepared through the MCP adapter waits for **Ben** (Emmental Feinmechanik AG, human rights questionnaire). No flow of the demo script uses it.

| Step | Who | Action | Expected on screen |
|---|---|---|---|
| H1 | Ben | Opens **Ask about Procurement Data (simulated)** | Above the conversation the panel **Prepared Actions from the Agent Channel**: an information strip that an agent outside the app prepared these actions through the MCP adapter (simulated) and that nothing is carried out before Confirm; the item "Request Exception", "Prepared through the MCP adapter (simulated agent channel)" with date and time, object and recipient, and **Review and Confirm** |
| H2 | Ben | Chooses **Review and Confirm** | The action confirmation: to Human Rights, Operating Company A (Claudia Wendt, Markus Seidel); object Emmental Feinmechanik AG · Electronic components · Human rights questionnaire; Ben Krüger as acting person; the justification with the AI notice and "Written By: Prepared text (simulated)"; the effect; Confirm, Edit, Cancel |
| H3 | Ben | Chooses **Confirm** | "Request EXC-… sent (simulated). The function receives a card (simulated)." and the request with the state "Requested" and a link |

Anna sees no such panel unless an agent prepared something for her.

### With an MCP client on this computer

1. In `.env`, set a long random key for each demo user who may call, for example `MCP_KEY_ANNA=…` (see `.env.example`). Without a key, every call to `/mcp` is refused. Restart the service.
2. Connect an MCP client with the transport **streamable HTTP** to `http://localhost:4004/mcp`, with the header `Authorization: Bearer <key>` (or `X-API-Key: <key>`). For example: the MCP Inspector (`npx @modelcontextprotocol/inspector`), or Claude Code with an HTTP server entry and the header. The header `Accept-Language: de` gives German texts.
3. The client lists fourteen tools: `findGaps`, `supplierReadiness`, `inquiries`, `openItems` (read, S16); `requestException`, `sendReply`, `routeMessage` (prepare only, S16); `preparedActions`, `getRecord`, `requisitionCheck`, `ruleOpenItems`, `whoAmI` (read, S17); and `requirementTrace`, `myExceptionRequests` (read, S18; see the tables below).
4. Call `requestException` with `{"supplier": "Salzach Anlagentechnik GmbH", "requirement": "HSE questionnaire for work on site"}` with Anna's key. The result says "Prepared, not carried out", links to the app and carries the ID of the preparation (`action.id`, S18). No tool accepts that ID: the request is created only by Confirm in SAP Fiori.
5. As Anna, open **Ask about Procurement Data (simulated)**, choose **Refresh** in the panel, then **Review and Confirm**, as in H1 to H3.

The five read tools of slice S17 (D-073). Each reads through the same service as the SAP Fiori app named; none of them prepares, confirms or decides anything.

| Tool | Example question to the agent | Arguments the agent sends | What comes back |
|---|---|---|---|
| `preparedActions` | "Which of my prepared actions still wait for my confirmation?" | none | The list of the panel **Prepared Actions from the Agent Channel** for the user of the key; with Ben's key after a reset, the seeded action of H1 |
| `getRecord` | "What is the state of request EXC-1007?" | `{"kind": "REQUEST", "key": "EXC-1007"}` (also `MESSAGE` with `M5`) | The record with its stored status and a link to it; an unknown key gives "Not found" |
| `requisitionCheck` | "Does purchase requisition 10004512 have a qualification warning?" | `{"requisition": "10004512"}` | Each item with supplier, product group, status and the warning of the app **Purchase Requisitions (simulated)**; it creates no scope and adds no product group |
| `ruleOpenItems` | "What is open in the rule review, and which proposals wait for me?" (with Katrin's key) | none | The open items of the app **Open Items**, and the open rule proposals of the HSE tab for Katrin Vogel as its owner; with a key of a user who owns no tab, no proposals |
| `whoAmI` | "As whom are you connected?" | none | The demo user of the key, with name and roles |

`requisitionCheck` and `ruleOpenItems` run the readiness check before they read, as the two apps do when they open; this updates the time of the check and the derived open items, and nothing else.

Slice S18 (D-074). Both new tools read the stored results only and write nothing.

| Tool | Example question to the agent | Arguments the agent sends | What comes back |
|---|---|---|---|
| `supplierReadiness` (changed) | "How ready is Nordwind Metall GmbH?" | `{"supplier": "100482"}` | As before, and for each product group the number of requirements that apply and the number covered: on-site installation services Gap, 3 of 5 covered; steel components Ready, 3 of 3 |
| `requirementTrace` | "Why does Nordwind Metall GmbH need the HSE questionnaire for work on site, and who decides an exception?" | `{"supplier": "Nordwind Metall GmbH", "requirement": "HSE questionnaire for work on site"}` | State Missing; HSE tab, row 214; rule version 2026-12; owner of the tab and representative of HSE for Operating Company A: Katrin Vogel; links to the requirement and the rule version. The OT questionnaire leads to OT tab, row 57, and Jonas Weber |
| `myExceptionRequests` | "Which exception requests have I made, and what became of them?" | none, or `{"state": "Rejected"}` | Every request of the user of the key in every state: Anna 5 (3 confirmed, 1 requested, 1 due for review), Ben 4 (1 confirmed, 1 rejected, 2 requested) after a reset |

The tools of the owner's list of 28 December 2026 (Q-018) map to the adapter as follows. The names keep the style of S16 (D-074); a Copilot Studio agent chooses tools by their descriptions.

| Owner's list | Tool of the adapter |
|---|---|
| `get_supplier_readiness` | `supplierReadiness` |
| `get_requirement_trace` | `requirementTrace` |
| `list_suppliers_with_gap` | `findGaps` |
| `get_my_exception_requests` | `myExceptionRequests` |
| `prepare_exception_request` | `requestException` (returns the ID of the preparation) |
| `submit_exception_request` | none: the person confirms in SAP Fiori, panel **Prepared Actions from the Agent Channel** (Q-015, D-070, D-074) |

### With a Copilot Studio agent (DEV-003)

Step by step, with keys, agent instructions, tool sets and demo conversations: `docs/COPILOT-STUDIO-GUIDE.md`. Reference of all fourteen tools: `docs/MCP-TOOLS.md`.

Copilot Studio runs in Microsoft's cloud and cannot reach `localhost`. On a server of your own, see `docs/DEPLOY-VPS.md`: no tunnel is needed there. On the demo computer, for the demo only:

1. Open a tunnel from the demo computer to port 4004, for example with Microsoft dev tunnels (`devtunnel host -p 4004 --allow-anonymous`), and note the HTTPS address. Close the tunnel after the demo. The endpoint still refuses every call without a key; only illustrative data is exposed.
2. In Copilot Studio, with generative orchestration on, add a tool of the kind **Model Context Protocol**: server URL `https://<tunnel>/mcp`, authentication **API key** in the header `Authorization` with the value `Bearer <key>`, or in the header `X-API-Key`. Not verified with a Copilot Studio tenant at the time of writing; the exact names of the settings in Copilot Studio may differ.
3. Ask the agent, for example, "Which suppliers have a gap for on-site installation services?" or "Prepare an exception request for the HSE questionnaire of Salzach Anlagentechnik GmbH." Links in the results point to the tunnel address.
4. Confirm the prepared action in SAP Fiori as the user whose key the agent uses (H1 to H3 with that user).

### What the presenter should say

- The agent calls the same core service as the SAP Fiori apps. Nothing is decided by the agent or by the adapter; a person confirms each action in SAP Fiori, and only the person of the directory decides an exception.
- SAP S/4HANA and SAP Ariba SLP sit behind the core service, never behind the adapter. In the prototype they are simulated; every result says so.
- At most five actions prepared through the agent channel wait for one person; a sixth is refused until one is confirmed or cancelled. A prepare tool acts only on the supplier or message the call names.
- What differs from the target (solution architecture, sections 10.6 and 12): the target puts the gateway of SAP Integration Suite in front of the core service and identifies the person with OAuth and a token exchange at SAP Cloud Identity Services (open point F13); the prototype uses one API key per demo user, a tunnel and simulated back ends.
- Known: an action prepared through MCP is described in the language of the person who opens the app; a reply proposed by the agent is not taken over (the person edits the text in the confirmation).
