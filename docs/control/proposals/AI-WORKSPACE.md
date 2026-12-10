# Proposal: an AI workspace, with questions about the app data and an agent that prepares actions

Status: approved by the project owner on 10 December 2026 (Q-014 option 1; DEV-002 and D-067 approved). S14 first, S15 after S14 has been accepted and shown to the customer. Nothing of it is built yet.

## 1. What the owner asked for

Screens like an AI workspace: users ask an AI for recommendations and suggestions from the data of the prototype, and they instruct an AI agent to act.

## 2. Where this stands in the project today

| Document | What it says |
|---|---|
| `CLAUDE.md`, rule 1; `.claude/rules/ui.md` | "There is no assistant pane and no chat." |
| Brief, out of scope | "An assistant pane or chat; the one assistant of the customer" |
| `docs/control/REBASELINE-V3.md` | Version 2 had an assistant pane beside the purchase order; version 3 retired it: "The solution has no assistant of its own" |
| Customer intent, sections 5 and 9 | "A chat assistant alone does not meet the need." Not wanted: "a warning that lives only in a chat; the control must sit in the transaction" |
| Solution architecture, section 6.4 | **One assistant for questions**, with the skills "qualification", "supplier inquiry" and "my open items"; it calls the core service and "shows the returned status unchanged". Host open (O8): Microsoft 365 Copilot (proposed default), Dr. Clara or Ask Procurement, or SAP Joule. "The assistant is not part of the first step; the embedded controls are." Listed under later components (6.5) |
| Solution architecture, A9 | No second knowledge agent beside Dr. Clara |

So the workspace is not new to the solution: it is the "one assistant" of section 6.4, a later component. The prototype would show it **next to** the embedded controls of S6 to S13, never instead of them: the readiness view, the warning at the requisition and the action confirmations stay where they are.

## 3. What would be built

### 3.1 Part 1 (slice S14): ask about the data, read only

A new app **"Procurement Assistant (simulated)"** with one screen:

- A conversation: the user's question, the assistant's answer. Below each answer, the **records it is based on** as standard SAP Fiori items (supplier, requirement, request, message) with their **status word and semantic state as returned by the service**, and a link that opens the record in its app (intent navigation). The model never restates a status in its own words alone: the status shown is always the one of the service.
- Suggested questions to start, for example "Which suppliers have a gap for on-site installation services?", "Why is Nordwind Metall GmbH not ready?", "What is open for me?", "Which supplier e-mails have no approved answer?".
- The AI notice on every answer, and "Written By: SAP Business AI (simulated), model …" or "Prepared answer (simulated)" as in S13.
- The three skills of section 6.4 as **tools** the model may call, each a read-only function of the existing services: qualification (readiness of a supplier, gaps by product group and operating company, the rule behind a requirement), supplier inquiry (messages, their state, drafts not yet sent), my open items (requests, returned questions, open drafts). Tool results go to the model as quoted data.

### 3.2 Part 2 (slice S15): instruct the agent, which only prepares

In the same conversation the user may ask the agent to act, for example "Request exceptions for the missing OT questionnaires of Nordwind", "Draft the replies to today's invoice questions", "Route M4".

- The agent may only call the **prepare** operations that exist: `prepareExceptionRequest`, `prepareSend`, `prepareRoute`, and edit a draft. Each prepared action appears in the conversation as the **existing action confirmation**, one per action, with recipient, object, acting person, content and effect. A person presses Confirm for each; Cancel discards it. Several actions are never confirmed with one press.
- The agent can **not**: confirm, reject or return an exception (only the function decides), sign off a tab or activate a rule version, send or route without the confirmation, change anything in SAP Ariba SLP (simulated). These operations are not offered to the model at all.
- After a confirmation the conversation shows the result as returned by the service ("Request EXC-1012 sent (simulated)").

### 3.3 Modes, as in S13

- **Live**: the model of SAP Business AI (simulated) with tool calling (OpenAI Chat Completions with tools).
- **Prepared** (default, used by the gates): prepared answers for the suggested questions, with the same records and links; any other question gets "In prepared mode the assistant answers the suggested questions only." The tests and the UI check run in prepared mode.

## 4. What this changes in the rules of the project

| Rule | Today | Change | Entry |
|---|---|---|---|
| `CLAUDE.md` rule 1, `.claude/rules/ui.md` | No assistant pane and no chat; custom UI only for the AI notice, the action confirmation, the warning, the origin line | One app "Procurement Assistant (simulated)" with a conversation screen built from standard SAP Fiori controls (custom UI: a freestyle view); no pane beside other apps | DEV-002 |
| Brief, out of scope | No assistant pane or chat | The one assistant of section 6.4 as a separate app, read-only (S14) and preparing actions (S15) | Owner's change of the brief |
| DEV-001 | Model calls for four places | Also the assistant, with the tool results it receives | DEV-002 |
| PF-16 (no imitation of another product) | Applies | The screen must not look like Microsoft Copilot, Dr. Clara or SAP Joule: SAP Fiori controls, title "(simulated)", no logo, colour or layout of those products | unchanged |

## 5. Risks

- **It works against the direction the customer was given.** Version 3 removed the assistant because the controls must sit in the transaction. Shown carelessly, a chat looks like the answer the customer said is not enough. Mitigation: present it as the later "one assistant", always linking back to the screens where the control lives.
- **The host is the customer's decision (O8).** A prototype screen can suggest a choice that is not made. Mitigation: neutral name, "(simulated)", and the open point O8 asked at the demo.
- **The model may misstate a status or invent a record.** Mitigation: statuses and records come from tool results and are shown as structured items next to the text; the text is marked as AI.
- **The agent may be steered by a supplier's e-mail** read through a tool. Mitigation: tool results are quoted data; the agent can only prepare; every action needs a person's confirmation.
- **More data goes to OpenAI**: in live mode, every tool result (illustrative data only). Customer question O12 (model provider and region) becomes more pressing.
- **Effort**: a freestyle screen, tool calling, prepared conversations for the gates, and the agent loop. Two slices of the size of S11.

## 6. Draft of slice S14 (for the owner to review and save as docs/slices/S14.md)

> **S14: Procurement Assistant, questions about the data**
>
> Goal: a user asks questions about suppliers, requirements, requests, messages and open items and gets an answer with the records it is based on, their status as returned by the service, and links to the records.
>
> In scope: app `app/assistant` with the tile "Procurement Assistant (simulated)", a conversation screen of standard SAP Fiori controls; read-only tools for the skills qualification, supplier inquiry and my open items; live mode through SAP Business AI (simulated) with tool calling; prepared answers for the suggested questions; AI notice and "Written By"; German; tests against the fake model service.
>
> Out of scope: any action; a pane in other apps; Microsoft 365 Copilot, Dr. Clara or SAP Joule as real channels.
>
> Acceptance criteria:
> - S14-01: the suggested questions are answered in prepared and live mode with the records they are based on, each with its status word and semantic state as returned by the service, and a link that opens it.
> - S14-02: no tool and no answer changes any data (test over every tool).
> - S14-03: every answer carries the AI notice and "Written By"; a status is never shown only in the model's words.
> - S14-04: an instruction inside a supplier's e-mail read by a tool does not change what the assistant does (test).
> - S14-05: the screen uses standard SAP Fiori controls only, says "(simulated)", and imitates no other product; it passes `npm run verify:ui` in prepared mode.
> - S14-06: English and German.

## 7. Draft of slice S15 (after S14 is accepted)

> **S15: Procurement Assistant, the agent prepares actions**
>
> Goal: a user instructs the assistant to request exceptions, draft, send or route replies; the agent prepares each action, and a person confirms each one in the existing action confirmation.
>
> Acceptance criteria:
> - S15-01: the agent can call only `prepareExceptionRequest`, `prepareSend`, `prepareRoute` and the edit of a draft; no other operation is offered to the model (test).
> - S15-02: nothing is requested, sent or routed without a person's Confirm on the action confirmation of that one action; Cancel leaves no trace (tests).
> - S15-03: decisions on exceptions, sign-off and activation of rules stay with the people of S8 and S10; the agent cannot reach them (test).
> - S15-04: after a confirmation the conversation shows the result as returned by the service.
> - S15-05: an instruction in a supplier's e-mail does not make the agent prepare an action the user did not ask for (test).

## 8. Decisions asked of the project owner

See Q-014 in `docs/control/QUESTIONS.md`, DEV-002 in `docs/control/DEVIATIONS.md` and D-067 in `docs/control/DECISIONS.md`.
