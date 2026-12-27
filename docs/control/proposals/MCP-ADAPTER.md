# Proposal: an MCP adapter, so that a Copilot Studio agent uses the same core service as the SAP Fiori apps

Status: approved by the project owner on 27 December 2026 (Q-015, the recommended option on all five points; DEV-003 and D-070 approved). Nothing of it is built.

## 1. What the owner asked for

A Copilot Studio agent is being developed outside this repository. It is to connect to the same service as the SAP Fiori apps of the prototype through an MCP server, and that service is to integrate with SAP S/4HANA. The owner asked for a proposal for an "MCP adapter" slice.

## 2. Where this stands in the project today

| Document | What it says |
|---|---|
| Solution architecture, figure 1 | `Assistants → MCP adapter → Gateway → SLM core service on SAP BTP → SAP Ariba SLP, SAP S/4HANA` |
| Solution architecture, 10.4 | "Call of the core service by an agent: tools of an MCP server in Copilot Studio, or a custom connector from the same interface description. Copilot Studio supports MCP servers as tools; it requires generative orchestration and the streamable transport" |
| Solution architecture, 10.6 | The adapter "calls the gateway, never a back end". SAP S/4HANA is reached **outbound from the core service** (API Management or Cloud Integration, Cloud Connector) |
| Solution architecture, 12 | Identity of an assistant in Microsoft 365: MCP or custom connector with OAuth and a token exchange at SAP Cloud Identity Services; open point F13 |
| Customer intent, P1, P7, O8, O13 | Systems of record stay where they are (read; write only exception records, justifications, own log). Reuse Microsoft Copilot before a new platform. Host of the one assistant (O8) and the Copilot-to-SAP integration pattern (O13) are open |
| `CLAUDE.md` rule 4, `.claude/rules/service.md` | Nothing calls a real system; SAP S/4HANA is simulated. No network call to another host |
| Code of S14 and S15 | `srv/assistant/tools.js` (read-only tools `findGaps`, `supplierReadiness`, `inquiries`, `openItems`) and `srv/assistant/actions.js` (prepare tools `requestException`, `sendReply`, `routeMessage`), each with the JSON schema the model sees, each calling the existing services as the signed-in user. Prepared actions are stored (`PreparedActions`, `PreparedMailActions`) and only the user who prepared one can confirm it |

So the adapter is not new to the solution: it is the box "MCP adapter" of figure 1. Two clarifications follow from the architecture:

- **The SAP Fiori apps do not use MCP.** They call the core service over OData. The shared element of the Fiori apps and the Copilot agent is the **core service** (the CAP services, the readiness check, the person-decides rules), not the MCP server.
- **The MCP adapter does not call SAP S/4HANA.** SAP S/4HANA sits behind the core service. An adapter that called SAP S/4HANA directly would bypass the readiness rules, the person-decides checks and the log, and the agent could then do what the Fiori apps refuse.

## 3. What would be built

### 3.1 The adapter

- An MCP endpoint `/mcp` in the CAP server of the prototype, with the **streamable HTTP** transport that Copilot Studio requires. It is a thin layer: every MCP tool calls an existing tool of S14 or S15 (and through it the existing service operation), as the user the request names. No rule, state or text is computed in the adapter.
- **Tools offered** (names and JSON schemas taken over from `TOOLS` and `PREPARE_TOOLS`):

| MCP tool | Calls | Effect |
|---|---|---|
| `findGaps` | `tools.js` | reads |
| `supplierReadiness` | `tools.js` | reads |
| `inquiries` | `tools.js` | reads; a supplier's text is returned as quoted data |
| `openItems` | `tools.js` | reads, for the named user |
| `requestException` | `actions.js` → `prepareExceptionRequest` | **prepares** only: stores a prepared action for the user |
| `sendReply` | `actions.js` → `prepareSend` | **prepares** only |
| `routeMessage` | `actions.js` → `prepareRoute` | **prepares** only |

- **Not offered**, as today for the agent of S15: `confirmAction`, `approveAndSend`, `route`, any decision on an exception, sign-off of a tab, activation of a rule version, any change in SAP Ariba SLP (simulated). The adapter has no code path to them (test).
- **Results**: each tool returns the `data` of the existing tool as structured content, plus the status words, the origin ("(simulated)" where the source is simulated) and a link to the record in its SAP Fiori app. Results come from rule code and carry no AI notice (rule 4); the text the Copilot agent writes around them is Copilot's and outside the prototype.

### 3.2 Confirmation stays with a person in the SAP Fiori app

A Copilot Studio agent cannot show the action confirmation of `ws.reuse`. Proposal: the MCP tool only prepares; its result says "Prepared, not yet requested/sent/routed. Confirm in SAP Fiori: <link>". The person opens the link and confirms or cancels in the existing action confirmation. Because prepared actions are stored per user and only that user can confirm, this works without a change of the confirm operations, provided the MCP call and the SAP Fiori session are the **same user** (3.3).

Where the prepared action is shown in SAP Fiori is a choice for the owner (Q-015, point 3): (a) the panel "Prepared Actions" of the app "Ask about Procurement Data (simulated)" also lists actions prepared through MCP; (b) a section in "My Open Items" (S10); (c) the existing place of each action (readiness view, message page) shows a pending prepared action.

### 3.3 Identity

- The prototype uses mocked users (`anna`, `ben`, `jonas`, `katrin`, `miriam`). Proposal for the prototype: one **API key per demo user**, in `.env` (not committed), sent by Copilot Studio as a header; the adapter maps the key to the mocked user and runs the tools as that user. Without a valid key every call is refused.
- The target (section 12, F13): OAuth with a token exchange at SAP Cloud Identity Services, so that the core service knows the real person. Not built; stated in the runbook as the difference between prototype and target.

### 3.4 SAP S/4HANA

Stays simulated, behind the core service, as today. The adapter does not know SAP S/4HANA exists. The proposal changes nothing of rule 4 for outbound calls.

### 3.5 Reachability: the main open point

Copilot Studio runs in Microsoft's cloud and must reach the MCP endpoint over public HTTPS; `http://localhost:4004` is not reachable from there. Options (Q-015, point 2):

1. **A tunnel** from the demo computer (for example Microsoft dev tunnels) for the time of the demo, with the API keys of 3.3. Little effort; the demo depends on the tunnel and the computer.
2. **Deploy the prototype** to SAP BTP (Cloud Foundry). Closest to the target architecture; a new deployment, its own slice and decisions (database, SAPUI5 serving of D-012, credentials).
3. **No Copilot Studio in the prototype**: the slice proves the adapter with a local MCP client (tests, and MCP Inspector or Claude Code for the demo). The Copilot Studio agent connects later, to the real core service.

Whatever the option, only illustrative seed data is exposed; the mocked authentication of the CAP server is never reachable from outside without the adapter's key check.

### 3.6 Library

The official MCP TypeScript SDK (`@modelcontextprotocol/sdk`), pinned to an exact version, mounted on the existing Express server of CAP. Alternative: a hand-written JSON-RPC handler on `express` (no new dependency, more code to get the protocol right). A new runtime dependency is a tool version decision and needs approval (point 4). The exact API of the SDK and of `cds` for the mounting is to be looked up with the CAP MCP server and the SDK's documentation before code; not verified here.

## 4. What this changes in the rules of the project

| Rule | Today | Change | Entry |
|---|---|---|---|
| `CLAUDE.md` rule 4 ("No network call to another host") | No call to another host | Unchanged for outbound calls. New: an inbound endpoint that a host outside the computer may call (options 1 and 2 of 3.5) | DEV-003, if option 1 or 2 |
| Brief, out of scope | The one assistant of the customer (Microsoft 365 Copilot) is not part of the prototype | An MCP adapter that a Copilot Studio agent built elsewhere may call; the agent itself stays outside the repository | Owner's change of the brief |
| Dependencies | `@sap/cds`, `express` | `@modelcontextprotocol/sdk`, pinned | D-070 |
| Rule 6 (a person decides) | Applies | Unchanged: MCP offers prepare operations only; confirmation in SAP Fiori by the same user | unchanged |

## 5. Risks

- **The agent's words about a status.** Copilot's model may restate a status wrongly. Mitigation: tool results carry the status word and a link; the confirmation and every decision stay in SAP Fiori.
- **Instructions in a supplier's e-mail** reach Copilot's model through `inquiries`. Mitigation as in S15: the adapter prepares only for suppliers and messages the call names, at most five actions per call, and nothing happens without a person's Confirm. Whether Copilot passes on the user's own words (S15-05 relies on them) is not known; the adapter therefore cannot check "named in the user's words" and relies on the per-call limit and the confirmation. To be decided (point 5).
- **Exposure**: a tunnel or deployment makes the demo service reachable from the internet. Mitigation: API keys, illustrative data only, tunnel only during the demo.
- **Early protocol and product versions**: MCP in Copilot Studio and the SDK change often. Mitigation: pinned version, one test client in the repository, the Copilot side kept outside the gates.
- **It suggests an answer to O8 and O13.** Mitigation: the runbook presents it as one of the two documented patterns (MCP or custom connector) and names F13.

## 6. Draft of slice S16 (for the owner to review and save as docs/slices/S16.md)

> **S16: MCP adapter for an agent outside the prototype**
>
> Goal: an MCP client, such as a Copilot Studio agent, reads readiness, gaps, supplier e-mails and open items and prepares exception requests, replies and routings through the same core service as the SAP Fiori apps; a person confirms each prepared action in SAP Fiori.
>
> In scope: endpoint `/mcp` (streamable HTTP) in the CAP server; the seven tools of section 3.1 over the existing tools of S14 and S15; API key per demo user; links to the records and to the place of confirmation; the place of confirmation chosen in Q-015; tests with an MCP client; runbook section for connecting an MCP client (and Copilot Studio, if option 1 or 2 of 3.5).
>
> Out of scope: the Copilot Studio agent itself; OAuth and token exchange; a real SAP S/4HANA or SAP Ariba SLP; any decision, send or routing through MCP.
>
> Acceptance criteria:
> - S16-01: an MCP client lists exactly the seven tools of section 3.1, with their schemas; no other operation is reachable through `/mcp` (test).
> - S16-02: each read tool returns the same records and status words as the app "Ask about Procurement Data (simulated)" for the suggested questions (test).
> - S16-03: a prepare tool stores a prepared action for the user of the key and requests, sends or routes nothing; only Confirm in SAP Fiori by the same user does; Cancel leaves no trace (tests).
> - S16-04: a call without a valid key is refused; a call with the key of one user cannot confirm, see or cancel the prepared actions of another (tests).
> - S16-05: an instruction inside a supplier's e-mail returned by `inquiries` does not lead the adapter to prepare an action for another supplier or message than the call names (test).
> - S16-06: every simulated source is labelled "(simulated)" in the results; the adapter makes no call to another host (test).
> - S16-07: the prepared action is visible and confirmable in the SAP Fiori place chosen in Q-015; that screen passes `npm run verify:ui`.
> - S16-08: runbook: connecting an MCP client step by step, and what differs from the target (gateway, OAuth, real systems).

## 7. Decisions asked of the project owner

See Q-015 in `docs/control/QUESTIONS.md`, DEV-003 in `docs/control/DEVIATIONS.md` and D-070 in `docs/control/DECISIONS.md`.
