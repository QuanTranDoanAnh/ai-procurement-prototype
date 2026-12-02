# UI design standards for the Workspace UI

The UI follows the document "UI Design Standards and Requirements". The catalogue is in `requirements.json` of the package `eslint-plugin-ws-ui`; each lint finding names the rule, and each rule maps to a requirement ID (UI-…).

## Before you finish a change to the UI

Run `npm run lint:all` and fix every error. Warnings need a reason in the pull request.

## Conventions the lint rules rely on

- Texts: never write user-facing text in views, code or CDS annotations. Add a key to `webapp/i18n/i18n.properties` with a text-type comment, and to `i18n_en.properties` and `i18n_de.properties`.
- AI content: mark every control that shows AI-generated content with `app:aiGenerated="true"` and place the `AINotice` control or fragment in the same container.
- AI actions: mark the button with `app:aiAction="true"`, use `icon="sap-icon://ai"`, do not make it emphasized, and keep the word "AI" out of its label. Use an i18n key that starts with `aiAction`.
- Text the user of the screen did not write (a supplier's e-mail or attachment, a comment of the workbook, a requester's justification): show it in `Text` or `ExpandableText` with `app:supplierContent="true"`. Never use the HTML control or `htmlText` for it.
- Action confirmation: the fragment `ActionConfirmation` contains elements with the ids `actionName`, `actionSystem`, `actionObject`, `actionActor`, `actionChange`, `actionEffect`, `actionCancel` and `actionConfirm`. Only `actionConfirm` is emphasized. Only this component calls `confirmAction`.
- Styling: no inline styles, no hard-coded colours, no selectors on SAP classes. Custom classes start with `ws`. Use theme parameters such as `var(--sapTextColor)`.
- Calls: the UI calls only the solution's own service. No `fetch` to other systems.
- AI web components (`@ui5/webcomponents-ai`): import them only under `webapp/control/ai/`.

## Deviations

Do not disable a rule on your own. If a requirement cannot be met, stop and report it. A rule is disabled only with a deviation ID from the deviation register, in this form:

`<!-- eslint-disable-next-line ws-ui/xml-no-fixed-width -- DEV-012 reason -->`
