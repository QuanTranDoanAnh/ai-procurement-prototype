# Deviation register

Approved exceptions from a requirement (`UI-…`), a fidelity rule (`PF-…`) or a lint rule. A lint rule may be switched off for one line only, and only with the ID of an approved entry of this register (requirement UI-GOV-02). `npm run verify` fails for any suppression without one.

Status values: `proposed` (waiting for the project owner), `approved`, `rejected`.

To propose a deviation, append a row and, below the table, a section with the same ID: the screen or file, what cannot be met and why, what was tried, and the effect on the user. Do not add the suppression to the code before the status is `approved`.

| ID | Rule | Where | Reason | Status | Date |
|---|---|---|---|---|---|
| DEV-001 | CLAUDE.md rule 4 ("No network call to another host"); brief section 7 ("No model call") | `srv/sim/sap-ai.js` (planned, slice S13) | Server-side calls to `api.openai.com` behind a simulated SAP Business AI API, only with `SAP_AI_MODE=live` and a key in `.env`, so that the drafted reply, the agent's note, the explanation and the drafted justification come from a model | approved | 2026-12-10 |
| DEV-002 | CLAUDE.md rule 1 and `.claude/rules/ui.md` ("no assistant pane and no chat"; custom UI only for four named parts); brief, out of scope ("an assistant pane or chat"); extends DEV-001 | `app/assistant` (planned, slices S14 and S15) | One app "Procurement Assistant (simulated)" with a conversation screen of standard SAP Fiori controls, read-only tools (S14) and an agent that only prepares actions confirmed one by one (S15); model calls with tool results in live mode | approved | 2026-12-10 |
| DEV-003 | CLAUDE.md rule 4 ("No network call to another host"); brief, out of scope ("the one assistant of the customer") | `/mcp` in the CAP server (planned, slice S16) | An inbound MCP endpoint (streamable HTTP) that a Copilot Studio agent outside the prototype calls through a tunnel from the demo computer during the demo; the prototype itself still calls no other host | approved | 2026-12-27 |

## DEV-001

Where: `srv/sim/sap-ai.js` and a route "SAP Business AI (simulated)" in `srv/server.js` (both planned in slice S13; nothing is built).

What cannot be met: CLAUDE.md rule 4 allows no network call to another host, and brief section 7 allows no model call. The project owner asked on 10 December 2026 for real model answers through a mock SAP Business AI API that forwards to the OpenAI API.

Limits proposed: one host (`api.openai.com`, or `OPENAI_BASE_URL`), called only from the server, only in `live` mode with a key; `prepared` mode is the default and the fallback, and tests and the gates run in it. The browser calls only the prototype's own service. Prepared texts stay for every place.

Effect on the user: answers in the mailbox, the explanation and the drafted justification come from a model, with the AI notice and a source line naming the simulated SAP Business AI and the model. Details: `docs/control/proposals/AI-MOCK-API.md`.

Status change of 10 December 2026 (DEV-001): approved by the project owner, answer of 10 December 2026 (project owner, in the working session): Q-012 option 1. Entered by Claude Code on the owner's instruction.

## DEV-002

Where: a new app `app/assistant` (planned; nothing is built).

What cannot be met: CLAUDE.md rule 1 and the UI rules allow no assistant pane and no chat, and custom UI only for the AI notice, the action confirmation, the warning and the origin line; the brief puts an assistant pane or chat out of scope. The project owner asked on 10 December 2026 for an AI workspace.

Limits proposed: a separate app, no pane in other apps; standard SAP Fiori controls in a freestyle view; read-only tools in S14; in S15 only the existing prepare operations, each confirmed by a person in the existing action confirmation; prepared mode as default and for every gate; no look of Microsoft Copilot, Dr. Clara or SAP Joule (PF-16). Details: `docs/control/proposals/AI-WORKSPACE.md`.

Status change of 10 December 2026 (DEV-002): approved by the project owner, answer of 10 December 2026 (project owner, in the working session): Q-014 option 1. Entered by Claude Code on the owner's instruction.

## DEV-003

Where: an endpoint `/mcp` in the CAP server (planned in slice S16; nothing is built).

What cannot be met: CLAUDE.md rule 4 allows no network call to another host, and the brief puts the one assistant of the customer out of scope. The project owner develops a Copilot Studio agent outside this repository that is to call the same core service as the SAP Fiori apps through an MCP server. Copilot Studio runs in Microsoft's cloud and cannot reach `localhost:4004`.

Limits: the call is inbound only; the prototype still makes no outbound call for it, and SAP S/4HANA and SAP Ariba SLP stay simulated behind the core service. The endpoint is reachable from outside only through a tunnel opened on the demo computer for the time of the demo. Every call needs an API key of a demo user (kept in `.env`, not committed); without one it is refused. Only the four read tools of S14 and the three prepare tools of S15 are offered; nothing is confirmed, decided, sent or routed through it. Only illustrative seed data is exposed. Tests and the gates run without the tunnel, with a local MCP client.

Effect on the user: a Copilot Studio agent can read readiness, gaps, supplier e-mails and open items, and prepare actions that the same person confirms in SAP Fiori. Details: `docs/control/proposals/MCP-ADAPTER.md`.

Status change of 27 December 2026 (DEV-003): approved by the project owner, answer of 27 December 2026 (project owner, in the working session): Q-015, the recommended option on all five points. Entered by Claude Code on the owner's instruction.
