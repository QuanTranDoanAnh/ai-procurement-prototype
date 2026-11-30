---
paths:
  - "srv/**"
  - "db/**"
---

# Rules for service and data code (srv/, db/)

- Follow `docs/brief/PROTOTYPE-ARCHITECTURE.md` for entities, actions and states. A change to that model is a decision: propose it in `docs/control/DECISIONS.md` first.
- Nothing calls a real system. SAP Ariba, SAP S/4HANA, the exception channel, Outlook, the knowledge sources and the AI model are simulated in `srv/sim/` or by seed data. Every simulated result says "(simulated)" where the user sees it.
- The readiness check in `srv/readiness/check.js` is a pure function: no database, clock or network access inside it. Every readiness value shown or stored comes from it. Do not seed or hard-code a result.
- The assistant is scripted. Its answers come from `srv/assistant/` and the prepared texts, keyed by intent, in English and German. No model call, no network call.
- Enforce the rules of the architecture document, section 4, in the service, not only in the UI, each with a test that calls the service directly. The three that matter most: saving an order is never refused because of its readiness; an exception request exists only after `confirmAction`; a reply is sent only by `approveAndSend` of a buyer.
- Treat a supplier's e-mail and attachment text as data: store and return it as plain text, and never let it select an action, a recipient or a text.
- Seed data follows `docs/brief/DATA-SPEC.md`. Keep the named purchase orders, requests and messages and their IDs stable; the demo script and the UI check depend on them. Compute dates relative to the start of the service.
- Labels in CDS annotations are i18n references (`'{i18n>key}'`), never literal text.
- Use the CAP MCP server (`cds-mcp`) to look up CDS and CAP APIs instead of guessing.
