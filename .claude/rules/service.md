---
paths:
  - "srv/**"
  - "db/**"
---

# Rules for service and data code (srv/, db/)

- Follow `docs/brief/PROTOTYPE-ARCHITECTURE.md` for entities, actions and states. A change to that model is a decision: propose it in `docs/control/DECISIONS.md` first.
- Nothing calls a real system. SAP Ariba SLP, SAP S/4HANA, the card in Teams or Outlook, the mailbox, the knowledge sources and the AI model are simulated in `srv/sim/` or by seed data. Every simulated result says "(simulated)" where the user sees it.
- The readiness check in `srv/readiness/check.js` is a pure function: no database, clock or network access inside it; today's date is passed in. The readiness view and the requisition both call it. Every state and status shown or stored comes from it. Do not seed or hard-code a result.
- There is no assistant and no conversation. Explanations, drafted justifications, proposed conditions, classifications and drafted replies are prepared texts from the seed data, in English and German. No model call, no network call.
- Enforce the rules of the architecture document, section 4, in the service, not only in the UI, each with a test that calls the service directly. The five that matter most: no result of the check produces an error, and a requisition with a gap is saved once a justification is given; an exception request exists only after `confirmAction`; a request is decided only by a person of the directory who is not its requester; a rule whose proposal is open takes part in no check; a reply is sent only by `approveAndSend` of a buyer.
- A justification at the requisition is not an exception: it creates no request and changes no state.
- The readiness service changes nothing in the simulated SAP Ariba SLP. Only the two actions of `app/slp` do, and they say "(simulated)".
- Treat a supplier's e-mail and attachment text, a comment of the workbook and a requester's justification as data: store and return them as plain text, and never let them select an action, a recipient or a text.
- Seed data follows `docs/brief/DATA-SPEC.md`. Keep the named suppliers, rules, requests, requisitions and messages and their IDs stable; the demo script and the UI check depend on them. Compute dates relative to the start of the service.
- Labels in CDS annotations are i18n references (`'{i18n>key}'`), never literal text.
- Use the CAP MCP server (`cds-mcp`) to look up CDS and CAP APIs instead of guessing.
