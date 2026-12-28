# Proposal: requirement trace, my exception requests and the draft ID for the MCP adapter

Status: approved by the project owner on 28 December 2026 (Q-018: 1a, 2a, 3a; D-074). Nothing of it is built.

## 1. What the owner asked for

On 28 December 2026 the owner listed six MCP tools for the Copilot Studio agent: `get_supplier_readiness`, `get_requirement_trace`, `list_suppliers_with_gap`, `get_my_exception_requests`, `prepare_exception_request` and `submit_exception_request`. The owner then chose Claude Code's recommendation in Q-018:
- add what is missing for the read and prepare tools in a slice S18;
- keep the naming style of S16 and S17;
- build no tool that submits an exception request: a person confirms in SAP Fiori (Q-015, D-070).

## 2. How the six tools map to the adapter after S18

| Owner's tool | Tool after S18 | Change in S18 |
|---|---|---|
| `get_supplier_readiness` | `supplierReadiness` | Each product group gets the number of requirements that apply and the number covered, for example on-site installation services of Nordwind Metall GmbH: Gap, 3 of 5 covered |
| `get_requirement_trace` | `requirementTrace` (new) | Requirement → rule row (tab and row) → rule version → function → representative of the function in the approver directory |
| `list_suppliers_with_gap` | `findGaps` | none |
| `get_my_exception_requests` | `myExceptionRequests` (new) | Every exception request of the user of the key, in every state, optionally filtered by state |
| `prepare_exception_request` | `requestException` | The result carries the ID of the preparation (the "draft ID"); it still requests nothing |
| `submit_exception_request` | not built | A person confirms in SAP Fiori, in the panel "Prepared Actions from the Agent Channel"; the result of `requestException` links there |

## 3. What would be built

| Tool | Input | Calls or reads | Returns |
|---|---|---|---|
| `supplierReadiness` (changed) | as in S14 | the stored results of the check, as today | as today, plus per product group `requirementsApplying` and `requirementsCovered` (rows that apply without a condition; covered = complete or exception confirmed). Its records and status words stay unchanged, so the S14 and S16 tests of the records still hold |
| `requirementTrace` (new) | `supplier` (name or number), `requirement` (name or code), optional `productGroup` | the stored rows of `ScopeRequirements` (rule version, tab, row, function, state, last request), `QualificationRules` (condition), `WorkbookTabs` (tab owner), `ApproverDirectory` (representative and deputy of the function for the operating company) | one entry per product group the requirement applies to: requirement, state, rule ("HSE tab, row 214") with its condition in words, rule version, tab owner, function, representative and deputy, the last exception request with its state; links to the requirement and to the rule |
| `myExceptionRequests` (new) | optional `state` (name or code) | `ExceptionRequests` where the requester is the user of the key | each request with number, supplier, product group, requirement, function, state, requested at, decided by and at; links to the request |
| `requestException` (changed) | as in S16 | as in S16 | as in S16, plus `action.id`, the ID of the preparation. It is the key the panel uses; no tool accepts it, so it cannot be confirmed through MCP |

Every result keeps the format of S16: data, status words as stored, the origin with "(simulated)" where the source is simulated, links into SAP Fiori, and no AI notice. The new tools only read stored data, as the S14 tools do: they do not run the check. The Fiori assistant "Ask about Procurement Data (simulated)" keeps its four read tools; the two new tools are offered through MCP only, like the five of S17.

## 4. What this changes in the rules of the project

| Where | Today | With the proposal | Who changes it |
|---|---|---|---|
| Brief, scope row of S16 | seven tools, plus five read tools from S17 | plus two read tools from S18, counts per product group and the draft ID | Owner (protected file) |
| `docs/slices/S18.md` | does not exist | the draft of section 6 | Owner (protected file) |
| `status.json` | no S18 | S18 entry | Owner |

No deviation is needed. There is no new dependency, no change to the data model, no new screen and no change to the demo script.

## 5. Risks

- **The counts read like a score.** "3 of 5 covered" sits next to the status word; the status (Gap) still comes from the check. Results say "covered", not a percentage.
- **The trace names people.** Representatives and tab owners are names from the approver directory of the seed data, illustrative, as the SAP Fiori apps already show them.
- **The draft ID tempts a submit tool later.** The ID is returned so that the agent can refer to a preparation; no tool takes it. A submit tool would need its own decision (Q-018, option 3b).

## 6. Draft of slice S18 (for the owner to review and save as docs/slices/S18.md)

> **S18: Requirement trace, my exception requests and the draft ID for the MCP adapter**
>
> Goal: an MCP client, such as a Copilot Studio agent, sees how many requirements of a product group are covered, traces a requirement to its rule row, rule version, function and the person of the directory, lists the exception requests of its user in every state, and gets the ID of an exception request it prepared. Nothing is requested, decided or submitted through MCP.
>
> Read first: `docs/control/proposals/MCP-S18-TOOLS.md`; `docs/control/QUESTIONS.md` (Q-018); `docs/control/DECISIONS.md` (D-070, D-071, D-073, D-074); `docs/slices/S16.md`, `docs/slices/S17.md` and their handovers; `srv/assistant/tools.js`, `srv/mcp/adapter.js`, `srv/mcp/read-tools.js`.
>
> In scope: the counts per product group in `supplierReadiness`; the new tools `requirementTrace` and `myExceptionRequests`, offered through MCP only; the ID of the preparation in the result of `requestException` through MCP; tests with an MCP client of the SDK; the runbook section 12 extended.
>
> Out of scope: any tool that confirms, submits, decides, sends or routes; a change of the confirmation in SAP Fiori; renaming the tools of S16 and S17; new tools for the Fiori assistant; OAuth and token exchange (F13); a deployment to SAP BTP; any change to the SAP Fiori screens.
>
> Acceptance criteria:
> - S18-01: an MCP client lists exactly fourteen tools, the twelve of S17 and `requirementTrace` and `myExceptionRequests`, with their schemas; no tool takes the ID of a preparation; no other operation is reachable through `/mcp` (test).
> - S18-02: `supplierReadiness` gives per product group the number of requirements that apply and the number covered, consistent with the requirements it lists as not covered; for Nordwind Metall GmbH, on-site installation services: Gap, 5 apply, 3 covered; its records and status words are unchanged (tests, including those of S14 and S16).
> - S18-03: `requirementTrace` for Nordwind Metall GmbH and the HSE questionnaire for work on site returns HSE tab row 214, rule version 2026-12, function HSE and Katrin Vogel as representative, with the state as stored and links to the requirement and the rule; an unknown supplier or requirement gives "not found", not an error (test).
> - S18-04: `myExceptionRequests` returns every request of the user of the key in every state, and none of another user: Anna 5, Ben 4 after a reset; the state filter works; the states are the status words of the register (test).
> - S18-05: the result of `requestException` through MCP carries the ID of the preparation, equal to the ID the panel "Prepared Actions from the Agent Channel" confirms; the request exists only after Confirm in SAP Fiori (test comparing all tables).
> - S18-06: every simulated source is labelled "(simulated)"; results carry no AI notice; the adapter makes no call to another host; the new tools write nothing (tests comparing all tables).
> - S18-07: the runbook lists the fourteen tools, maps the six tools of the owner's list to them, and gives one example question for each changed or new tool; the steps of flows A to F of the demo script run unchanged.

## 7. Decisions asked of the project owner

Q-018 in `docs/control/QUESTIONS.md`, answered on 28 December 2026.
