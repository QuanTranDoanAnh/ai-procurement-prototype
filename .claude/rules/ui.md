---
paths:
  - "app/**"
---

# Rules for UI code (app/)

- Generate list reports and object pages with SAP Fiori elements from CDS annotations. Do not hand-build them. Use the Fiori MCP server and the UI5 MCP server for generation and API questions instead of guessing an API.
- No HTML elements in views, no `sap.ui.core.HTML`, no inline styles, no third-party UI code. Custom CSS only for the layout of the assistant pane and the assistant panel, with theme parameters, at most 80 declarations in total.
- Every user-facing text is a key in `i18n.properties`, `i18n_en.properties` and `i18n_de.properties`, with a text-type comment in the base file.
- A readiness result is a rule result: show it with "Determined by rule", the rule version and the time of the data, and never with the AI notice. Show a gap in words and with the critical state, never with the error state.
- Mark AI content with `app:aiGenerated="true"` and place the AI notice in the same container. Mark AI buttons with `app:aiAction="true"`. Mark supplier text with `app:supplierContent="true"`.
- The UI calls only the prototype's own OData service. No `fetch` to other hosts.
- When you add a screen or a state that a user can reach, register it in `ui-fidelity.config.json` with the steps to reach it and, where it is not `anna`, the user. When you add an app, register it under `apps` in `ws-ui.config.json`.
- The mailbox does not imitate Outlook. No Outlook, Copilot, Microsoft or Joule name, logo or colour anywhere.
- The full rules are in `tools/ws-ui-lint/prototype/UI-FIDELITY-RULES.md` and `docs/standards/procurement-ai-ui-standards.md`.
