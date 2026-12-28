# Proposal: more read tools for the MCP adapter

Status: approved by the project owner on 28 December 2026 (Q-017: 1a, 2a, 3a; D-073). Nothing of it is built. It depends on S16, which is ready for review but not yet accepted or merged.

## 1. What the owner asked for

After S16, the owner asked whether other tools should be added to the MCP adapter, and then asked for a proposal with Claude Code's picks: read-only tools only, and no new prepare tool.

## 2. Where this stands

| Source | What it says |
|---|---|
| `docs/slices/S16.md`, S16-01 | The adapter offers exactly seven tools: `findGaps`, `supplierReadiness`, `inquiries`, `openItems` (read) and `requestException`, `sendReply`, `routeMessage` (prepare). No other operation is reachable. Adding a tool therefore needs a new slice. |
| `docs/control/DECISIONS.md`, D-070, D-071 | SDK, API key per demo user, confirmation in the panel "Prepared Actions from the Agent Channel", at most five open MCP actions per user. |
| Architecture, "No agent" row | No service operation decides a request for a caller that is not a person of the directory. |
| CLAUDE.md, rule 6 | Exceptions are decided only by a person of the directory, rule conditions only by the owner of the tab, activations only by the SLM process owner. |

What an agent cannot do through MCP today:
- It cannot tell the user which actions it prepared and that still wait for confirmation.
- It cannot open one record by its key after the person has confirmed, for example "what is the state of request 4711?".
- It cannot reach the purchase requisition warning, the second control of WP1.
- `openItems` covers exception requests and supplier e-mails only. The tab owner (Katrin) and the SLM process owner (Miriam) get nothing about the rule review.
- It cannot see which demo user its API key maps to. This matters when the Copilot Studio connection is set up.

## 3. What would be built

Five read tools, added to the seven of S16. Each tool calls an existing service operation or entity as the user of the key, and writes nothing that the same read in SAP Fiori does not write.

| MCP tool | Calls | Returns | Writes |
|---|---|---|---|
| `preparedActions` | `AssistantService.agentActions()` (S16) | The actions the user of the key prepared through MCP that still wait for confirmation, each with its record, its text and the link to the panel "Prepared Actions from the Agent Channel". | nothing |
| `getRecord` | `AssistantService.record(kind, key)` (S15) | One exception request (`REQUEST`), requirement (`REQUIREMENT`) or supplier e-mail (`MESSAGE`), with its stored status word and the link to its SAP Fiori app. | nothing |
| `requisitionCheck` | read of `ReadinessService.PurchaseRequisitionItems` with `warningText` | The items of one purchase requisition (simulated SAP S/4HANA): supplier, product group, readiness status and the warning text, as the app "Purchase Requisitions (simulated)" shows them, with the link to the item. | nothing. The tool does not call `readinessTarget`, because that operation creates scopes and adds product groups. |
| `ruleOpenItems` | read of `RuleService.OpenItems`, plus `RuleService.RuleProposals` that wait for the tab owner of the key | The open items of the rule review as the app "Open Items" shows them to the same user, and the rule proposals waiting for that user's decision, with links. | The derived table `OpenItems` is rebuilt before every read, as it is when the app "Open Items" opens (D-055). No record of a system or of a decision changes. |
| `whoAmI` | `ReadinessService.currentUser()` | Id, first name and last name of the demo user of the key, and the roles from the mocked users. | nothing |

The rules of S16 stay unchanged: the API key, the result format (`data`, `records`, `origin` with "(simulated)", `systems`, links), no AI notice on results, and no call to another host.

### Left out on purpose

| Candidate | Why it is left out |
|---|---|
| `checkWithoutSupplier` ("what would a new supplier for ELEC at OPCO_A need?") | Every call stores a lookup scope (`LKP-…`). A variant that stores nothing would change the code path of the readiness check, and the readiness check must stay the real rule code (rule 4). It can be a separate proposal. |
| `withdrawRequest`, `answerQuestion`, `addProductGroup` as prepare tools | Each needs its own confirmation in the panel. `answerQuestion` would submit the agent's text as the purchaser's answer, the same concern that removed `text` from `sendReply` (D-071). |
| Decisions, rule work, confirmations, SLP sending and approval, `resetDemoData` | Never through MCP (rule 6, the "No agent" row of the architecture). |

## 4. What this changes in the rules of the project

| Where | Today | With the proposal | Who changes it |
|---|---|---|---|
| Brief, scope row "Agent channel" | Seven tools | Twelve tools: the seven, plus five read tools | Owner (protected file) |
| `docs/slices/S17.md` | does not exist | The draft of section 6 | Owner (protected file) |
| `status.json` | no S17 | S17 entry | Owner (`scripts/status.mjs`) |

No deviation is needed. There is no new dependency, no change to the data model, no new screen and no change to the demo script. The tool names and what each tool returns are recorded as D-073 once Q-017 is answered.

## 5. Risks

- **The agent restates a warning or status wrongly.** As in S16, results carry the status word as stored and a link, and every decision stays in SAP Fiori.
- **`ruleOpenItems` shows items the user of the key may not act on.** It returns what the app "Open Items" shows to that same user. That is a read the user can already do in SAP Fiori.
- **More tools make the Copilot agent's tool choice harder.** Twelve tools with clear descriptions are well within what Copilot Studio handles. Not verified with Copilot Studio.

## 6. Draft of slice S17 (for the owner to review and save as docs/slices/S17.md)

> **S17: More read tools for the MCP adapter**
>
> Goal: an MCP client, such as a Copilot Studio agent, also sees the actions it prepared that wait for confirmation, one record by its key, the warning of a purchase requisition, the open items of the rule review, and the demo user of its key. Everything is read through the same core service as the SAP Fiori apps.
>
> Read first: `docs/control/proposals/MCP-READ-TOOLS.md`; `docs/control/QUESTIONS.md` (Q-017); `docs/control/DECISIONS.md` (D-070, D-071, D-073); `docs/slices/S16.md` and its handover; `srv/mcp/adapter.js`.
>
> In scope: the five read tools of section 3 (`preparedActions`, `getRecord`, `requisitionCheck`, `ruleOpenItems`, `whoAmI`), added to the seven of S16, each calling the existing operation or entity as the user of the key; the result format of S16; tests with an MCP client of the SDK; the runbook section of S16 extended.
>
> Out of scope: new prepare tools; `checkWithoutSupplier`; any decision, confirmation, send or routing through MCP; `readinessTarget`; OAuth and token exchange (F13); a deployment to SAP BTP; any change to the SAP Fiori screens.
>
> Acceptance criteria:
> - S17-01: an MCP client lists exactly twelve tools, the seven of S16 and the five of this slice, with their schemas; no other operation is reachable through `/mcp` (test).
> - S17-02: `preparedActions` returns exactly the open MCP actions of the user of the key, the same as the panel "Prepared Actions from the Agent Channel" shows that user, and none of another user (test).
> - S17-03: `getRecord` returns the same status word and link as `record()` for a request, a requirement and a message; an unknown key returns a clear "not found" and no error of the server (test).
> - S17-04: `requisitionCheck` returns the readiness status and warning text of each item as the app "Purchase Requisitions (simulated)" shows them; it creates no scope and adds no product group (test comparing all tables before and after).
> - S17-05: `ruleOpenItems` returns the same open items as `RuleService.OpenItems` and the rule proposals that wait for the tab owner of the key; for a user who owns no tab it returns no proposals (test).
> - S17-06: `whoAmI` returns the demo user and roles of the key; a call without a valid key is refused (test).
> - S17-07: every simulated source is labelled "(simulated)"; results carry no AI notice; the adapter makes no call to another host; the tests of S16 pass unchanged except the count of tools in S16-01 (test).
> - S17-08: the runbook lists the twelve tools and gives one example question for each new tool; the steps of flows A to F of the demo script run unchanged.

## 7. Decisions asked of the project owner

Q-017 in `docs/control/QUESTIONS.md`.
