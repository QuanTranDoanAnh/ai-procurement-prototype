# Proposal: fix DEF-018, DEF-019 and DEF-020 (S20)

Status: proposed by Claude Code on 30 December 2026, after the owner asked to fix the three defects found while writing `docs/MCP-TOOLS.md`. Nothing of it is built. A slice is needed because the fixes change code in `srv/` (CLAUDE.md, "How the work runs", step 1).

## 1. The defects and the proposed fix

| Defect | What is wrong | Proposed fix | Files |
|---|---|---|---|
| DEF-018 | `findGaps` ignores an operating company it does not know and returns the suppliers of all companies | Return `found: 0` with a note that no operating company matches, as it does for an unknown product group | `srv/assistant/tools.js` |
| DEF-019 | `inquiries` ignores a state it does not know and returns all e-mails | Return `found: 0` with a note that no message state matches | `srv/assistant/tools.js` |
| DEF-020 | `requestException` stores a second preparation when it is called again for the same requirement; five repeats use up the limit | A new preparation replaces the same user's earlier one for the same supplier, product group, operating company and requirement, together with its row in `AgentChannelActions`, as `prepare` in the mailbox does | `srv/readiness-service.js` |

## 2. What else changes

- The code is shared with the app Ask about Procurement Data (simulated), so its conversation gets the same three corrections.
- DEF-020 changes `prepareExceptionRequest`, which the readiness app also calls. If a person has a confirmation open and the same user prepares the same requirement again, the older confirmation can no longer be confirmed: it answers "This request was not prepared or has been cancelled. Nothing has been sent." The mailbox behaves like this today.
- The limit of five is checked before the preparation, so at five open actions a repeated call is still refused. This stays as it is.
- No screen, data model, seed data or demo step changes. The notes of the two read tools are in English only, like the existing notes of these tools.

## 3. Draft of `docs/slices/S20.md`

```markdown
# S20: Fix the MCP tool defects DEF-018, DEF-019 and DEF-020

## Goal

A filter value that a tool does not know never gives an unfiltered list, and preparing the same exception request again replaces the earlier preparation.

## Read first

`docs/control/proposals/MCP-DEFECT-FIXES-S20.md`; `docs/control/DEFECTS.md` (DEF-018 to DEF-020); `docs/control/DECISIONS.md` (D-069 to D-074); `docs/MCP-TOOLS.md`; `srv/assistant/tools.js`; `srv/readiness-service.js`.

## In scope

The three fixes, their tests, the notes and known limits in `docs/MCP-TOOLS.md`, and the status changes in `DEFECTS.md`.

## Out of scope

New tools; changes to screens, data model, seed data or demo script; the limit of five open actions.

## Acceptance criteria

| ID | Criterion |
|---|---|
| S20-01 | `findGaps` with an unknown operating company returns `found: 0`, no records and a note that names the value. A known company, by name or code, and a call without the filter give the same result as before. |
| S20-02 | `inquiries` with an unknown state returns `found: 0`, no records and a note that names the value. A known state, by name or code, and a call without the filter give the same result as before. |
| S20-03 | `requestException` called twice through MCP for the same requirement leaves one open preparation, the newer one, in `preparedActions` and in the panel; it can be confirmed, and the older ID is refused. Preparations of other requirements and of other users stay. |
| S20-04 | Each fix has a test that fails without it. `npm run verify` and `npm run verify:ui` pass. Flows A to F of the demo script run unchanged. |
```

## 4. Entry for `docs/control/status.json`

After the entry of S19, in `slices`:

```json
    {
      "id": "S20",
      "title": "Fix the MCP tool defects DEF-018, DEF-019 and DEF-020",
      "state": "not_started"
    }
```
