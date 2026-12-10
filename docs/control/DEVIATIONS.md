# Deviation register

Approved exceptions from a requirement (`UI-…`), a fidelity rule (`PF-…`) or a lint rule. A lint rule may be switched off for one line only, and only with the ID of an approved entry of this register (requirement UI-GOV-02). `npm run verify` fails for any suppression without one.

Status values: `proposed` (waiting for the project owner), `approved`, `rejected`.

To propose a deviation, append a row and, below the table, a section with the same ID: the screen or file, what cannot be met and why, what was tried, and the effect on the user. Do not add the suppression to the code before the status is `approved`.

| ID | Rule | Where | Reason | Status | Date |
|---|---|---|---|---|---|
| DEV-001 | CLAUDE.md rule 4 ("No network call to another host"); brief section 7 ("No model call") | `srv/sim/sap-ai.js` (planned, slice S13) | Server-side calls to `api.openai.com` behind a simulated SAP Business AI API, only with `SAP_AI_MODE=live` and a key in `.env`, so that the drafted reply, the agent's note, the explanation and the drafted justification come from a model | approved | 2026-12-10 |

## DEV-001

Where: `srv/sim/sap-ai.js` and a route "SAP Business AI (simulated)" in `srv/server.js` (both planned in slice S13; nothing is built).

What cannot be met: CLAUDE.md rule 4 allows no network call to another host, and brief section 7 allows no model call. The project owner asked on 10 December 2026 for real model answers through a mock SAP Business AI API that forwards to the OpenAI API.

Limits proposed: one host (`api.openai.com`, or `OPENAI_BASE_URL`), called only from the server, only in `live` mode with a key; `prepared` mode is the default and the fallback, and tests and the gates run in it. The browser calls only the prototype's own service. Prepared texts stay for every place.

Effect on the user: answers in the mailbox, the explanation and the drafted justification come from a model, with the AI notice and a source line naming the simulated SAP Business AI and the model. Details: `docs/control/proposals/AI-MOCK-API.md`.

Status change of 10 December 2026 (DEV-001): approved by the project owner, answer of 10 December 2026 (project owner, in the working session): Q-012 option 1. Entered by Claude Code on the owner's instruction.
