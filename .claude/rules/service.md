---
paths:
  - "srv/**"
  - "db/**"
---

# Rules for service and data code (srv/, db/)

- Follow `docs/brief/PROTOTYPE-ARCHITECTURE.md` for entities, actions and states. A change to that model is a decision: propose it in `docs/control/DECISIONS.md` first.
- Nothing calls a real system. SAP Ariba, SAP S/4HANA, FUTURA Smart, the AI model, SAP Joule and Copilot are simulated in `srv/sim/`. Every simulated result says "(simulated)" where the user sees it.
- The agent is scripted. Its answers come from `srv/agent/`, keyed by intent, in English and German. No model call, no network call.
- Enforce the business rules in the service, not only in the UI: a reason is mandatory for a score change; the second reviewer must be a different user than the first; an action executes only after `confirmAction`.
- Seed data follows `docs/brief/DATA-SPEC.md`. Keep the named demo cases and their IDs stable; the demo script and the UI check depend on them.
- Labels in CDS annotations are i18n references (`'{i18n>key}'`), never literal text.
- Use the CAP MCP server (`cds-mcp`) to look up CDS and CAP APIs instead of guessing.
