---
paths:
  - "app/**"
---

# Rules for UI code (app/)

- Generate list reports and object pages with SAP Fiori elements from CDS annotations. Do not hand-build them. Use the Fiori MCP server and the UI5 MCP server for generation and API questions instead of guessing an API.
- No HTML elements in views, no `sap.ui.core.HTML`, no inline styles, no third-party UI code. Custom CSS only for layout that standard controls and the SAP spacing classes cannot give, with theme parameters, at most 80 declarations in total. No assistant pane and no chat.
- Every user-facing text is a key in `i18n.properties`, `i18n_en.properties` and `i18n_de.properties`, with a text-type comment in the base file.
- A result is a result of rules: show it with "Determined by rule", the rule version, the time of the data and the functions it covers, and never with the AI notice. Each requirement names its tab and row.
- Use only the status words of the UI design standards, section 6: positive for Ready, Complete and Exception confirmed; critical for Gap, Exception pending, In progress, Missing and Expired; neutral for Not checked. The negative state only for a rejected request and a technical error. One status per product group, never one for the supplier as a whole.
- Where a person chooses between two ways (send the questionnaire or request an exception; Confirm, Reject, Return; Accept, Correct, Reject), none is emphasized.
- Mark AI content with `app:aiGenerated="true"` and place the AI notice in the same container. Mark AI buttons with `app:aiAction="true"`. Mark text the user of the screen did not write (a supplier's text, a comment of the workbook, a requester's justification) with `app:supplierContent="true"`.
- At the requisition the text field is a justification. The word exception appears there only in the note that says it is none.
- The UI calls only the prototype's own OData service. No `fetch` to other hosts.
- When you add a screen or a state that a user can reach, register it in `ui-fidelity.config.json` with the steps to reach it and, where it is not `anna`, the user. When you add an app, register it under `apps` in `ws-ui.config.json`.
- No screen imitates another product. The simulated pages of SAP Ariba SLP, the simulated card and the simulated mailbox are SAP Fiori screens titled "(simulated)": no logo, colour or layout of SAP Ariba, Teams, Outlook, Copilot, Microsoft or Joule.
- The full rules are in `tools/ws-ui-lint/prototype/UI-FIDELITY-RULES.md` and `docs/standards/procurement-ai-ui-standards.md`.
