# Requirement catalogue (version 3.0)

Generated from `requirements.json`. Do not edit by hand; run `npm run catalogue`.

## Foundation and technology

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-FND-01 | Build the solution's own screens with SAPUI5, and their lists and pages with SAP Fiori elements for OData V4. | MUST | `ws-ui/manifest-fe-templates`, Design review |
| UI-FND-02 | Use one pinned SAPUI5 long-term maintenance version that is compatible with the customer's launchpad and SAP S/4HANA, and declare it as the minimum version of the app. | MUST | `ws-ui/manifest-min-ui5-version` |
| UI-FND-03 | Run every screen the project builds inside a launchpad shell and start it through intent-based navigation: the readiness view in the launchpad of SAP S/4HANA, the decision screen and the rule review screen in the launchpad the customer provides for apps on SAP BTP. A screen has no shell bar, logo or navigation of its own. | MUST | `ws-ui/manifest-launchpad`, Design review |
| UI-FND-04 | Do not use deprecated UI5 APIs, deprecated libraries or global variable access. | MUST | `ui5lint` |
| UI-FND-05 | Call only the gateway of the core service from the browser. The UI never calls SAP Ariba, SAP S/4HANA, FUTURA Smart or any other system directly. | MUST | `ws-ui/js-no-external-calls` |
| UI-FND-06 | Enable UI adaptation and variant management. | SHOULD | `ws-ui/manifest-flex-enabled` |
| UI-FND-07 | Where the solution extends an SAP app, such as the purchase requisition, use the extension points and enhancement options of that app. Do not hide, move or restyle its standard elements. | MUST | Design review |

## Theming and brand

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-THM-01 | Use the customer's corporate theme, built with the UI theme designer on the Horizon base theme. The launchpad sets the theme; the app never does. Logo, brand colours and fonts come only from the theme. | MUST | `ws-ui/html-no-fixed-theme`, Design review |
| UI-THM-02 | Remain fully usable in Morning Horizon, Evening Horizon and both high-contrast themes. | MUST | Test |
| UI-THM-03 | Do not hard-code colours or fonts. Custom CSS uses theme parameters only. | MUST | `stylelint:color-no-hex`, `stylelint:color-named`, `stylelint:function-disallowed-list`, `stylelint:declaration-property-value-allowed-list` |
| UI-THM-04 | Do not restyle SAP controls: no selectors on SAP classes, no !important, no ID selectors. | MUST | `stylelint:selector-disallowed-list`, `stylelint:declaration-no-important`, `stylelint:selector-max-id` |
| UI-THM-05 | Do not use inline styles in views. | MUST | `ws-ui/xml-no-inline-style` |
| UI-THM-06 | Prefix custom CSS classes with the project prefix, and use the standard SAP spacing classes for margins and padding. | MUST | `ws-ui/xml-style-class-prefix`, `ws-ui/js-style-class-prefix`, `stylelint:selector-class-pattern` |

## Floorplans and layout

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-FLP-01 | Use for each screen the floorplan assigned to it in the floorplan mapping of this document. | MUST | `ws-ui/manifest-fe-templates`, Design review |
| UI-FLP-02 | Open the detail of a selected item, such as a requirement, a proposed rule or an open request, beside the list in a second column (flexible column layout), not in a dialog. | MUST | `ws-ui/manifest-fcl`, Design review |
| UI-FLP-03 | Offer at most one emphasized action per toolbar, footer or dialog. | MUST | `ws-ui/xml-single-emphasized` |
| UI-FLP-04 | Support desktop and tablet, in compact and cozy content density. | MUST | `ws-ui/manifest-device-density`, Test |
| UI-FLP-05 | Do not set fixed pixel sizes on layout containers. | SHOULD | `ws-ui/xml-no-fixed-width` |

## AI-generated content and rule results

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-AI-01 | Mark every area that shows AI-generated content (explanations, drafted justifications, proposed rule conditions, proposed product group mappings, classifications, drafted replies) with the local AI notice. | MUST | `ws-ui/xml-ai-notice`, Design review |
| UI-AI-02 | Make three things reachable from every AI-generated text: what was generated, what it is based on (the result, the comment in the workbook or the message), and the sources it used. | MUST | Design review |
| UI-AI-03 | Keep rule results and AI-generated text visibly apart. A state, a status or a next action is never presented as AI output, and AI text is never presented as a result. AI text never overwrites text the user has entered. | MUST | Design review, Test |
| UI-AI-04 | Give buttons that trigger an AI function the AI icon and a label without the word AI, and do not make them the emphasized action. | MUST | `ws-ui/xml-ai-button`, `ws-ui/i18n-ai-label` |
| UI-AI-05 | State in words why a requirement is not covered and why a warning is shown. A gap is never shown by colour or icon alone. | MUST | `ws-ui/xml-status-text`, Design review |
| UI-AI-06 | Let the user edit or discard every AI-generated draft before it is used. Nothing AI-generated is submitted or sent without an explicit action of the user. | MUST | Test |
| UI-AI-07 | Show text that the user of the screen did not write (supplier e-mails, attachments and questionnaire answers, comments of the workbook, the justification of a requester) as plain text, visibly marked as a quotation. Never render such text or AI content as HTML. | MUST | `ws-ui/xml-no-html-content`, Design review |
| UI-AI-08 | Show on every readiness result the rule version and the time of the data, on every requirement its tab and row in the workbook, and on every AI-generated answer its sources. | MUST | Design review |
| UI-AI-09 | Keep the screens usable for manual work when AI is not available, and say so with a standard message. | MUST | Test |
| UI-AI-10 | Show a proposed rule condition or mapping beside the workbook content it comes from, with tab and row, and with Accept, Correct and Reject. A proposal is never shown or counted as a rule before a person has decided it. The record keeps the proposal and the decision. | MUST | Design review, Test |

## Drafts, decisions and confirmed actions

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-CNV-01 | Withdrawn in version 0.3. The solution has no assistant pane of its own; questions go to the one assistant the customer chooses. | | |
| UI-CNV-02 | Withdrawn in version 0.3. The solution has no assistant pane of its own; questions go to the one assistant the customer chooses. | | |
| UI-CNV-03 | Show in the action confirmation the action, the system or recipient, the object, the acting person, the exact content and its effect, with Cancel, Edit and Confirm. Confirm is the only emphasized action. | MUST | `ws-ui/xml-action-confirmation`, Design review |
| UI-CNV-04 | State before confirmation that nothing has been sent or changed yet. After execution, show the result and a link to the object. | MUST | Design review, Test |
| UI-CNV-05 | Execute a confirmed action only from the action confirmation component, after the user pressed Confirm. | MUST | `ws-ui/js-confirm-action-location` |
| UI-CNV-06 | Use the same field names, labels and order for the same content on every surface: readiness view, requisition, decision card, decision screen, rule review screen, the agent's note in Outlook and the customer's assistant. Take the texts from one translation source. | MUST | Design review |
| UI-CNV-07 | Use the experimental AI web components of UI5 only through wrapper controls of the project, with a pinned version. | MUST | `ws-ui/js-ai-webc-wrapper` |
| UI-CNV-08 | Give the solution no assistant persona of its own: no name, avatar or logo. In the customer's assistant, its answers appear as content of that assistant. | SHOULD | Design review |
| UI-CNV-09 | Keep the agent's note apart from the text that goes to the supplier. A drafted reply is never shown as sent, and the note never becomes part of the reply. | MUST | Design review, Test |
| UI-CNV-10 | On the decision card and the decision screen, show the request in the fixed order of fields. The decision screen names the person who is signed in. Confirm needs a reason and a review date; Reject and Return need a reason. Confirm and Reject have equal visual weight. In the first step the card carries the link to the decision screen and no decision action. | MUST | Design review, Test |
| UI-CNV-11 | Call the text that lets a requisition continue with a gap a justification, and the recorded agreement of a function an exception. Never use one word for the other. Say at the justification that it is recorded with the user's name and that it is not an exception. | MUST | Design review |

## Consistency with SAP S/4HANA, SAP Ariba and Microsoft 365

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-CON-01 | Use the terms and status names of the shared glossary, which follows SAP Ariba, SAP S/4HANA and the customer's qualification workbook. | MUST | `ws-ui/i18n-terminology`, Design review |
| UI-CON-02 | Open links to objects in SAP Ariba SLP and SAP S/4HANA directly on the object, in a new tab, using intent-based navigation where it is available. The warning at the requisition opens the readiness view for its supplier and product group. | MUST | Design review |
| UI-CON-03 | Use the standard message handling of SAP Fiori (message strip, message popover, message box). Do not use browser dialogs. | MUST | `eslint:no-alert`, Design review |
| UI-CON-04 | Format dates, numbers and amounts with the UI5 formatters for the user's locale. | MUST | `ws-ui/js-no-manual-format` |

## Accessibility

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-A11Y-01 | Conform to WCAG 2.2 level A and AA and to EN 301 549 chapters 9, 10 and 11. | MUST | Test |
| UI-A11Y-02 | Make every function operable with the keyboard alone, with a visible focus. | MUST | Test |
| UI-A11Y-03 | Give every icon-only button a tooltip that serves as its accessible name. | MUST | `ws-ui/xml-icon-button-label` |
| UI-A11Y-04 | Label every input control. | MUST | `ws-ui/xml-input-label` |
| UI-A11Y-05 | Give every image an alternative text, or declare it decorative. | MUST | `ws-ui/xml-image-alt` |
| UI-A11Y-06 | Never convey status or meaning by colour alone. Add text or an icon with a text alternative. | MUST | `ws-ui/xml-status-text`, `ws-ui/cds-criticality-icon`, Design review |
| UI-A11Y-07 | Offer an alternative for every drag-and-drop interaction, and keep the minimum target size. | MUST | Design review, Test |
| UI-A11Y-08 | Announce results that arrive asynchronously, such as explanations, drafts and action results, to screen readers. | MUST | Test |
| UI-A11Y-09 | Do not manipulate the DOM directly. Use control APIs so that theming and accessibility keep working. | MUST | `ws-ui/js-no-dom-manipulation` |

## Language and UI text

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-TXT-01 | Keep every user-facing text in the translation files. No text is hard-coded in views, code or annotations. | MUST | `ws-ui/xml-no-hardcoded-text`, `ws-ui/js-no-hardcoded-ui-text`, `ws-ui/cds-no-hardcoded-label` |
| UI-TXT-02 | Provide German and English completely, with identical keys. | MUST | `ws-ui/i18n-locale-parity`, `ws-ui/manifest-i18n-locales` |
| UI-TXT-03 | Give every text a text-type comment for translators. | SHOULD | `ws-ui/i18n-text-type` |
| UI-TXT-04 | Follow the SAP Fiori UI text guidelines for capitalisation, tone and wording. | MUST | Design review |
| UI-TXT-05 | Write messages that say what happened and what the user can do. Do not show technical error texts. | MUST | Design review |
| UI-TXT-06 | Reference only translation keys that exist. | MUST | `ws-ui/xml-i18n-key-exists` |

## States and feedback

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-STA-01 | Use the illustrated message for empty states, with a text that says what the user can do next. | MUST | Design review |
| UI-STA-02 | Show a busy state for waits longer than one second, including a visible working state while an explanation or a draft is generated. | MUST | Test |
| UI-STA-03 | Protect unsaved changes through draft handling. | MUST | Test |
| UI-STA-04 | Show a qualification gap at the requisition as a warning, never as an error. The requisition can always be saved; where a gap remains, saving asks for a justification. The text of the warning names each requirement that is not covered and says what the user can do to continue. | MUST | Test |
| UI-STA-05 | When a check could not run, a requirement could not be determined or the data is not current, say so and give the time of the last result. Never show such a result as ready or as current. | MUST | Test |
| UI-STA-06 | Use only the fixed status words of this document for a result and for a requirement, each with its one semantic state. No surface renames, shortens or adds a status. The negative state is not used for a qualification gap. | MUST | Design review, Test |
| UI-STA-07 | State what a status covers: the product group, the operating company and the functions whose rules are signed off. Show one status per product group, never one status for the supplier as a whole. | MUST | Design review |

## Governance

| ID | Requirement | Level | Verified by |
|---|---|---|---|
| UI-GOV-01 | Design every screen with the SAP Fiori for Web UI kit and the SAP AI Web UI kit, and pass a design review before build. | MUST | Design review |
| UI-GOV-02 | Record every deviation from these requirements in a deviation register, with reason and approver. A lint rule is disabled only with a reference to its register entry. | MUST | Design review |
| UI-GOV-03 | Pass the lint set with zero errors before every merge and in the build pipeline. | MUST | Build pipeline |
| UI-GOV-04 | Run an accessibility test for every release, automated and manual with a screen reader. | MUST | Test |

## Rules and the requirements they check

| Rule | Requirements |
|---|---|
| `eslint:no-alert` | UI-CON-03 |
| `stylelint:color-named` | UI-THM-03 |
| `stylelint:color-no-hex` | UI-THM-03 |
| `stylelint:declaration-no-important` | UI-THM-04 |
| `stylelint:declaration-property-value-allowed-list` | UI-THM-03 |
| `stylelint:function-disallowed-list` | UI-THM-03 |
| `stylelint:selector-class-pattern` | UI-THM-06 |
| `stylelint:selector-disallowed-list` | UI-THM-04 |
| `stylelint:selector-max-id` | UI-THM-04 |
| `ui5lint` | UI-FND-04 |
| `ws-ui/cds-criticality-icon` | UI-A11Y-06 |
| `ws-ui/cds-no-hardcoded-label` | UI-TXT-01 |
| `ws-ui/html-no-fixed-theme` | UI-THM-01 |
| `ws-ui/i18n-ai-label` | UI-AI-04 |
| `ws-ui/i18n-locale-parity` | UI-TXT-02 |
| `ws-ui/i18n-terminology` | UI-CON-01 |
| `ws-ui/i18n-text-type` | UI-TXT-03 |
| `ws-ui/js-ai-webc-wrapper` | UI-CNV-07 |
| `ws-ui/js-confirm-action-location` | UI-CNV-05 |
| `ws-ui/js-no-dom-manipulation` | UI-A11Y-09 |
| `ws-ui/js-no-external-calls` | UI-FND-05 |
| `ws-ui/js-no-hardcoded-ui-text` | UI-TXT-01 |
| `ws-ui/js-no-manual-format` | UI-CON-04 |
| `ws-ui/js-style-class-prefix` | UI-THM-06 |
| `ws-ui/manifest-device-density` | UI-FLP-04 |
| `ws-ui/manifest-fcl` | UI-FLP-02 |
| `ws-ui/manifest-fe-templates` | UI-FND-01, UI-FLP-01 |
| `ws-ui/manifest-flex-enabled` | UI-FND-06 |
| `ws-ui/manifest-i18n-locales` | UI-TXT-02 |
| `ws-ui/manifest-launchpad` | UI-FND-03 |
| `ws-ui/manifest-min-ui5-version` | UI-FND-02 |
| `ws-ui/xml-action-confirmation` | UI-CNV-03 |
| `ws-ui/xml-ai-button` | UI-AI-04 |
| `ws-ui/xml-ai-notice` | UI-AI-01 |
| `ws-ui/xml-i18n-key-exists` | UI-TXT-06 |
| `ws-ui/xml-icon-button-label` | UI-A11Y-03 |
| `ws-ui/xml-image-alt` | UI-A11Y-05 |
| `ws-ui/xml-input-label` | UI-A11Y-04 |
| `ws-ui/xml-no-fixed-width` | UI-FLP-05 |
| `ws-ui/xml-no-hardcoded-text` | UI-TXT-01 |
| `ws-ui/xml-no-html-content` | UI-AI-07 |
| `ws-ui/xml-no-inline-style` | UI-THM-05 |
| `ws-ui/xml-single-emphasized` | UI-FLP-03 |
| `ws-ui/xml-status-text` | UI-AI-05, UI-A11Y-06 |
| `ws-ui/xml-style-class-prefix` | UI-THM-06 |

67 requirements in force, 35 with at least one automated check, 32 verified by review or test only. 2 withdrawn; a withdrawn requirement keeps its number.
