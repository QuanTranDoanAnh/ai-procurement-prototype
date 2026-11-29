# AI in Procurement, Supplier Lifecycle Wave: UI Design Standards and Requirements

Draft v0.2 · 29 November 2026 · Status: for review

This version replaces v0.1, which was written for the AI Workspace for Supplier Evaluation. It follows the *Customer Intent Description* (v0.1), the *Solution Architecture* (v0.3) and the *User Journeys* (v0.3). Requirement identifiers are unchanged; 19 requirements were reworded and four were added (UI-FND-07, UI-CNV-09, UI-STA-04, UI-STA-05).

## 1. Purpose and scope

The solution adds very little user interface of its own. Purchasers stay in the purchase order of SAP S/4HANA, buyers stay in Outlook. What the solution shows there has to look and read like a part of those systems, so that nobody has to learn a second way of working. This document sets the design standards for everything the solution shows to a user and lists the requirements it must meet.

It covers five surfaces:

| Surface | What the solution shows | Built by the project as |
|---|---|---|
| Purchase order in SAP S/4HANA | Qualification warning; readiness section; exception request | Extension of the SAP app |
| Exception task | Request with context; confirm or reject | Content of a task in the channel agreed for the functions |
| Administration app | Rule versions, import report, readiness overview, exception list | Own SAPUI5 app |
| Outlook | Drafted reply and the agent's note | Content placed in the mailbox by the inquiry agent |
| SAP Joule (later) | Explanation of a gap in conversation | Content returned to Joule |

It does not cover the user interfaces of SAP Ariba, SAP S/4HANA, FUTURA Smart, Outlook or SAP Joule themselves. Those remain as they are.

The level of detail is principles and a requirement catalogue. Screen specifications and design files are produced in the design phase and must conform to this document.

A lint set accompanies the document. It checks automatically, in the editor and in the build, every requirement that can be checked from the SAPUI5 source code the project writes. Section 9 describes it.

## 2. How to read the requirements

Each requirement has an identifier, a level and a verification method.

| Element | Meaning |
|---|---|
| Identifier | `UI-` plus the category and a number, for example UI-AI-01. Identifiers are stable; a withdrawn requirement keeps its number. |
| Level MUST | The requirement is mandatory. A deviation needs an entry in the deviation register (section 11). In the lint set it is an error. |
| Level SHOULD | The requirement is the default. A deviation needs a reason in the pull request. In the lint set it is a warning. |
| Verified by a lint rule | A rule of the lint set checks the requirement, in full or in part, on every change. The rule name is given. |
| Verified by design review | A designer checks the screen design, and later the built screen, against the requirement. |
| Verified by test | A tester checks the running application, for example with keyboard, screen reader or another theme. |
| Verified by build pipeline | The pipeline enforces the requirement. |

Where a requirement names a lint rule and another method, the rule checks only part of it. The other method covers the rest.

## 3. Design principles

The requirements follow from ten principles. Where a situation is not covered by a requirement, the principles decide.

1. **No new workplace.** What the solution has to say appears in the screen the user already has open. A new screen needs a reason; the administration app for the rule owner is the only one.
2. **Familiar first.** The solution uses the patterns, terms and behaviour that users know from SAP S/4HANA, SAP Ariba and Outlook.
3. **Standard before custom.** Screens are built from the floorplans and controls of SAP Fiori. An SAP app is extended through its extension points and otherwise left alone.
4. **The theme belongs to the customer.** Brand, colours and fonts come from the customer's corporate theme. The solution carries no visual identity of its own.
5. **Rule results and AI text are kept apart.** The user can always tell what a rule determined and what a model wrote. AI text is marked, explained by its sources, and never stands in for a result.
6. **A warning informs; it does not block.** The user is told what is missing and why, and can continue.
7. **Nothing is sent or changed without a person.** A draft stays a draft until the user acts, and the user sees exactly what will go out.
8. **One wording on every surface.** The purchase order, the task, the administration app, the agent's note and SAP Joule use the same names for the same things.
9. **Accessible and bilingual by default.** Accessibility and German and English are properties of every surface from the first design.
10. **Checkable.** Every requirement states how it is verified. What a machine can check, a machine checks.

## 4. Standards that apply

The solution follows published standards. This document does not repeat them; it selects, pins the version and adds what is specific to the solution.

| Standard | Used for | Version |
|---|---|---|
| SAP Fiori for Web design guidelines | Floorplans, controls, interaction patterns, messages, UI text | The long-term support version that matches the pinned SAPUI5 version. Version 1.136 is assumed (assumption U1). |
| SAP Fiori: AI and Joule Design | AI notice, explainable AI, AI button, prompt input | Same guideline version |
| Joule Work design | Layout of an assistant pane and types of cards, where a pane is offered | As published at design start; orientation only (assumption U4) |
| SAP Horizon theme family | Base of the customer's theme; Morning Horizon, Evening Horizon, High Contrast Black, High Contrast White | As delivered with the pinned SAPUI5 version |
| WCAG 2.2, levels A and AA | Accessibility | W3C Recommendation |
| EN 301 549, chapters 9, 10 and 11 | Accessibility: web, documents, software | Current version at design start |
| Customer's corporate design, as built into the customer's theme | Brand, colours, fonts, logo | Customer's current theme (assumption U2) |
| Extension guidelines of the SAP app that is extended | Where and how the purchase order may be extended | As valid for the customer's SAP S/4HANA release |
| Design of Outlook and of Microsoft Copilot | The mailbox and the way drafts are shown | Not set by this document; only the content placed there is governed here |

SAP states that its own design and development guidelines cover WCAG 2.2 levels A and AA and EN 301 549 chapters 9, 10 and 11. The solution takes the same target, so that it does not fall behind the systems around it.

If two standards disagree, this order applies: accessibility standards, then SAP Fiori for Web, then AI and Joule Design, then the Joule Work design, then the customer's corporate design outside the theme.

## 5. Surfaces and the standard that governs each

<!-- wireframe:ui-zones -->

**Zones of a screen the solution extends.** The launchpad shell and the purchase order belong to SAP S/4HANA with the customer's theme. The readiness section is the solution's part and follows SAP Fiori for Web. An assistant pane, where one is offered, follows the layout and card types of Joule Work.

| Surface | Design language | The project controls | The project does not control |
|---|---|---|---|
| Purchase order extension | SAP Fiori for Web, as used by the app | Content, wording and structure of the warning, the readiness section and the exception request | Layout, header and actions of the standard app |
| Exception task | That of the task channel | The fields shown and their order; the texts | The inbox or approval frame |
| Administration app | SAP Fiori for Web | Everything inside the launchpad shell | The shell and the theme |
| Outlook | Outlook's own | Content and structure of the draft and of the agent's note | Layout and controls of Outlook |
| SAP Joule (later) | Joule's own | Content and order of what is returned | How Joule renders it |

Three boundaries follow:

- On surfaces the project does not build, the catalogue applies to content only: wording, order of fields, marking of AI text, quotation of supplier text. Section 8 states which categories apply where.
- An assistant pane borrows the layout and the card types of Joule Work, not its theme. The solution's assistant is not Joule and carries no Joule name or logo.
- Every surface stays complete without AI. If a model is unavailable, the rule result, the requirement list and the supplier's message are still shown.

## 6. The customer's theme

The customer has a corporate theme on SAP Fiori. The solution uses it and adds nothing to it. The purchase order extension takes the theme from the app it extends.

| Topic | Rule | Requirement |
|---|---|---|
| Source of the theme | The customer's theme, built with the UI theme designer on the Horizon base theme and assigned in the customer's launchpad. The project does not create or change a theme. | UI-THM-01 |
| Who sets the theme | The launchpad. The app never sets or switches the theme. | UI-THM-01 |
| Logo and brand | Shown by the launchpad shell. The app shows no logo and no brand colour of its own. | UI-THM-01 |
| Colours and fonts in custom CSS | Theme parameters only, for example `var(--sapTextColor)`. A change of the theme then changes the app without a release. | UI-THM-03 |
| Status colours | Status is shown with the semantic states of the controls (negative, critical, positive, information), which take their colours from the theme. A brand colour is not used to signal status. | UI-THM-03, UI-A11Y-06 |
| SAP controls | Not restyled. If a control does not fit, the answer is another control or a deviation, not a CSS override. | UI-THM-04 |
| Other themes | The app stays usable in Morning Horizon, Evening Horizon and the two high-contrast themes. Users with visual impairments depend on them, and they are the reference when a defect has to be separated from the customer's theme. | UI-THM-02 |
| Local test pages | May start with a Horizon theme or the customer's theme. No other theme. | UI-THM-01 |

The AI web components of UI5 support Horizon themes only. A customer theme that is not based on Horizon would exclude them (assumption U2, check C2).

## 7. Floorplan mapping

Each screen uses one floorplan or one fixed place in an SAP app. The mapping is set here so that the same kind of content always appears in the same way.

| Screen or element | Surface | Floorplan or place | Routing target (placeholder) | Notes |
|---|---|---|---|---|
| Qualification warning | Purchase order | Message of the app, type warning | none | Appears on save; names the number of gaps and that saving is possible |
| Readiness section | Purchase order | Section of the object page, added through the app's extension point | none | Requirement list; rule and explanation for the selected requirement |
| Exception request | Purchase order | Dialog in the form of the action confirmation | none | Opened from the readiness section |
| Exception task | Task channel | Task detail | none | Fields in the order of section 8.5 |
| Rule versions | Administration app | List report and object page | `RuleVersionList`, `RuleVersionDetail` | Import report as sections of the object page; a selected row opens in the second column |
| Readiness overview | Administration app | List report | `ReadinessOverview` | Coverage: unmapped suppliers and product groups |
| Exceptions | Administration app | List report and object page | `ExceptionList`, `ExceptionDetail` | Read-only |
| Draft reply and agent's note | Outlook | Reply draft; note kept apart from the reply text | none | Structure fixed in section 8.5 |
| Explanation in conversation | SAP Joule (later) | Joule's card | none | Same fields as the readiness section |

The lint set checks the five routing targets of the administration app against this table. The target names are placeholders until the app structure is fixed (assumption U6).

If purchasers work in the classic purchase order transaction and not in the SAP Fiori app, only the warning message can be shown there. The readiness section then needs another place (assumption U11).

## 8. Requirement catalogue

The catalogue has 64 requirements in ten categories. 59 have the level MUST, 5 the level SHOULD.

Which categories apply to which surface:

| Category | Purchase order extension | Exception task | Administration app | Outlook | SAP Joule (later) |
|---|---|---|---|---|---|
| Foundation and technology | Yes | No | Yes | No | No |
| Theming and brand | Yes | No | Yes | No | No |
| Floorplans and layout | Yes | No | Yes | No | No |
| AI-generated content and rule results | Yes | Yes | Yes | Content | Content |
| Assistant, drafts and confirmed actions | Yes | Content | Yes | Content | Content |
| Consistency | Yes | Yes | Yes | Content | Content |
| Accessibility | Yes | Content | Yes | Content | Content |
| Language and UI text | Yes | Yes | Yes | Yes | Yes |
| States and feedback | Yes | Yes | Yes | Content | Content |
| Governance | Yes | Yes | Yes | Yes | Yes |

"Content" means that the requirements apply to what the solution places on the surface, as far as the surface lets the project decide it. For example, the project cannot set focus order in Outlook, but it can write a draft whose structure a screen reader can follow.

### 8.1 Foundation and technology

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-FND-01 | Build the solution's own screens with SAPUI5, and their lists and pages with SAP Fiori elements for OData V4. | MUST | SAP Fiori for Web: floorplans | `ws-ui/manifest-fe-templates`, Design review |
| UI-FND-02 | Use one pinned SAPUI5 long-term maintenance version that is compatible with the customer's launchpad and SAP S/4HANA, and declare it as the minimum version of the app. | MUST | Project decision | `ws-ui/manifest-min-ui5-version` |
| UI-FND-03 | Run the solution's own app inside the customer's launchpad shell and start it through intent-based navigation. The app has no shell bar or header of its own. | MUST | SAP Fiori for Web: launchpad | `ws-ui/manifest-launchpad`, Design review |
| UI-FND-04 | Do not use deprecated UI5 APIs, deprecated libraries or global variable access. | MUST | UI5 linter rule set | `ui5lint` |
| UI-FND-05 | Call only the solution's own service from the browser. The UI never calls SAP Ariba, SAP S/4HANA, FUTURA Smart or any other system directly. | MUST | Architecture principle 11 | `ws-ui/js-no-external-calls` |
| UI-FND-06 | Enable UI adaptation and variant management. | SHOULD | SAP Fiori for Web: variant management | `ws-ui/manifest-flex-enabled` |
| UI-FND-07 | Where the solution extends an SAP app, such as the purchase order, use the extension points of that app. Do not hide, move or restyle its standard elements. | MUST | SAP Fiori for Web: extensibility; customer principle P4 | Design review |

### 8.2 Theming and brand

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-THM-01 | Use the customer's corporate theme, built with the UI theme designer on the Horizon base theme. The launchpad sets the theme; the app never does. Logo, brand colours and fonts come only from the theme. | MUST | SAP Fiori for Web: theming | `ws-ui/html-no-fixed-theme`, Design review |
| UI-THM-02 | Remain fully usable in Morning Horizon, Evening Horizon and both high-contrast themes. | MUST | SAP design system: accessibility themes | Test |
| UI-THM-03 | Do not hard-code colours or fonts. Custom CSS uses theme parameters only. | MUST | SAP Fiori for Web: theming | `stylelint:color-no-hex`, `stylelint:color-named`, `stylelint:function-disallowed-list`, `stylelint:declaration-property-value-allowed-list` |
| UI-THM-04 | Do not restyle SAP controls: no selectors on SAP classes, no !important, no ID selectors. | MUST | SAP Fiori for Web: theming | `stylelint:selector-disallowed-list`, `stylelint:declaration-no-important`, `stylelint:selector-max-id` |
| UI-THM-05 | Do not use inline styles in views. | MUST | SAP Fiori for Web: theming | `ws-ui/xml-no-inline-style` |
| UI-THM-06 | Prefix custom CSS classes with the project prefix, and use the standard SAP spacing classes for margins and padding. | MUST | Project convention | `ws-ui/xml-style-class-prefix`, `ws-ui/js-style-class-prefix`, `stylelint:selector-class-pattern` |

### 8.3 Floorplans and layout

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-FLP-01 | Use for each screen the floorplan assigned to it in the floorplan mapping of this document. | MUST | SAP Fiori for Web: list report, object page | `ws-ui/manifest-fe-templates`, Design review |
| UI-FLP-02 | Open the detail of a selected item, such as a requirement, a rule or an import row, beside the list in a second column (flexible column layout), not in a dialog. | MUST | SAP Fiori for Web: flexible column layout | `ws-ui/manifest-fcl`, Design review |
| UI-FLP-03 | Offer at most one emphasized action per toolbar, footer or dialog. | MUST | SAP Fiori for Web: button | `ws-ui/xml-single-emphasized` |
| UI-FLP-04 | Support desktop and tablet, in compact and cozy content density. | MUST | SAP Fiori for Web: content density | `ws-ui/manifest-device-density`, Test |
| UI-FLP-05 | Do not set fixed pixel sizes on layout containers. | SHOULD | SAP Fiori for Web: responsiveness | `ws-ui/xml-no-fixed-width` |

### 8.4 AI-generated content and rule results

These requirements apply wherever a surface shows a rule result or something a model wrote: explanations, drafted justifications, drafted replies, classifications, import suggestions.

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-AI-01 | Mark every area that shows AI-generated content (explanations, drafted justifications, drafted replies, import suggestions, classifications) with the local AI notice. | MUST | SAP Fiori: AI and Joule Design, local AI notice | `ws-ui/xml-ai-notice`, Design review |
| UI-AI-02 | Make three things reachable from every AI-generated text: what was generated, what it is based on (the rule result or the message), and the sources it used. | MUST | SAP Fiori: AI and Joule Design, explainable AI | Design review |
| UI-AI-03 | Keep rule results and AI-generated text visibly apart. A rule result is never presented as AI output, and AI text is never presented as a result. AI text never overwrites text the user has entered. | MUST | Customer principle P1; SAP Fiori: AI and Joule Design | Design review, Test |
| UI-AI-04 | Give buttons that trigger an AI function the AI icon and a label without the word AI, and do not make them the emphasized action. | MUST | SAP Fiori: AI button | `ws-ui/xml-ai-button`, `ws-ui/i18n-ai-label` |
| UI-AI-05 | State in words why a requirement is a gap and why a warning is shown. A gap is never shown by colour or icon alone. | MUST | SAP Fiori: AI and Joule Design, explainable AI | `ws-ui/xml-status-text`, Design review |
| UI-AI-06 | Let the user edit or discard every AI-generated draft before it is used. Nothing AI-generated is submitted or sent without an explicit action of the user. | MUST | Customer principle P2; SAP Fiori: AI and Joule Design | Test |
| UI-AI-07 | Show supplier-provided text (e-mails, attachments, questionnaire answers) as plain text, visibly marked as a quotation. Never render supplier or AI content as HTML. | MUST | Architecture principle 10 | `ws-ui/xml-no-html-content`, Design review |
| UI-AI-08 | Show on every readiness result the rule version and the source and time of the data, and on every AI-generated answer its sources. | MUST | Architecture principle 9 | Design review |
| UI-AI-09 | Keep the screens usable for manual work when AI is not available, and say so with a standard message. | MUST | SAP Fiori: AI and Joule Design | Test |

For UI-AI-02 and UI-AI-03, what is shown for each kind of content is fixed as follows.

| Content | Marked as | What it is based on | Sources shown |
|---|---|---|---|
| Readiness result and requirement list | "Determined by rule" | The active rule version and the state in SAP Ariba SLP | Rule version; time of the data |
| Explanation of a gap | Created with AI | The readiness result and the rule | The rule for the requirement |
| Drafted justification of an exception | Created with AI, editable | The gap and the order | The gap it refers to |
| Classification of an inquiry | Created with AI | The supplier's message | The phrases that led to it |
| Drafted reply | Created with AI, not sent | The message and approved knowledge | Title and location of each source |
| Suggestion for a workbook row | Created with AI | The row that could not be read | The row |

### 8.5 Assistant, drafts and confirmed actions

For UI-CNV-06, the order of fields is the same on every surface. Exception request and task: purchase order, supplier, product group, requirement, rule, state, justification, validity, decision. Agent's note: recognised as, topic, responsible, language, attachments read, sources used.

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-CNV-01 | Where an assistant pane is offered, place it in a collapsible pane to the right of the work content, following the Conversations layout of Joule Work. | MUST | Joule Work design: Spaces, Conversations | Design review |
| UI-CNV-02 | Present agent results as cards of the types insight, action and alert, and build the prompt input on the AI prompt input pattern with quick prompts. | SHOULD | Joule Work design: cards; SAP Fiori: AI prompt input | Design review |
| UI-CNV-03 | Show in the action confirmation the action, the system or recipient, the object, the acting person, the exact content and its effect, with Cancel, Edit and Confirm. Confirm is the only emphasized action. | MUST | Architecture decision D22, kept in v0.3 | `ws-ui/xml-action-confirmation`, Design review |
| UI-CNV-04 | State before confirmation that nothing has been sent or changed yet. After execution, show the result and a link to the object. | MUST | Architecture decision D22, kept in v0.3 | Design review, Test |
| UI-CNV-05 | Execute a confirmed action only from the action confirmation component, after the user pressed Confirm. | MUST | Architecture decision D22, kept in v0.3 | `ws-ui/js-confirm-action-location` |
| UI-CNV-06 | Use the same field names, labels and order for the same content on every surface: purchase order extension, exception task, administration screen, the agent's note in Outlook and SAP Joule. Take the texts from one translation source. | MUST | Architecture section 6.1 | Design review |
| UI-CNV-07 | Use the experimental AI web components of UI5 only through wrapper controls of the project, with a pinned version. | MUST | UI5 Web Components AI: experimental status | `ws-ui/js-ai-webc-wrapper` |
| UI-CNV-08 | Do not present the solution's assistant as Joule: no Joule name, logo or Joule Work theme in the solution's own screens. | SHOULD | Project decision | Design review |
| UI-CNV-09 | Keep the agent's note apart from the text that goes to the supplier. A drafted reply is never shown as sent, and the note never becomes part of the reply. | MUST | Architecture section 8.3 | Design review, Test |

### 8.6 Consistency with SAP S/4HANA, SAP Ariba and Outlook

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-CON-01 | Use the terms and status names of the shared glossary, which follows SAP Ariba, SAP S/4HANA and the customer's qualification workbook. | MUST | Project glossary | `ws-ui/i18n-terminology`, Design review |
| UI-CON-02 | Open links to objects in SAP Ariba, SAP S/4HANA and FUTURA Smart directly on the object, in a new tab, using intent-based navigation where it is available. | MUST | SAP Fiori for Web: navigation | Design review |
| UI-CON-03 | Use the standard message handling of SAP Fiori (message strip, message popover, message box). Do not use browser dialogs. | MUST | SAP Fiori for Web: message handling | `eslint:no-alert`, Design review |
| UI-CON-04 | Format dates, numbers and amounts with the UI5 formatters for the user's locale. | MUST | SAP Fiori for Web: formatting | `ws-ui/js-no-manual-format` |

### 8.7 Accessibility

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-A11Y-01 | Conform to WCAG 2.2 level A and AA and to EN 301 549 chapters 9, 10 and 11. | MUST | WCAG 2.2; EN 301 549 | Test |
| UI-A11Y-02 | Make every function operable with the keyboard alone, with a visible focus. | MUST | WCAG 2.2: 2.1.1, 2.4.7 | Test |
| UI-A11Y-03 | Give every icon-only button a tooltip that serves as its accessible name. | MUST | WCAG 2.2: 4.1.2 | `ws-ui/xml-icon-button-label` |
| UI-A11Y-04 | Label every input control. | MUST | WCAG 2.2: 1.3.1, 3.3.2 | `ws-ui/xml-input-label` |
| UI-A11Y-05 | Give every image an alternative text, or declare it decorative. | MUST | WCAG 2.2: 1.1.1 | `ws-ui/xml-image-alt` |
| UI-A11Y-06 | Never convey status or meaning by colour alone. Add text or an icon with a text alternative. | MUST | WCAG 2.2: 1.4.1 | `ws-ui/xml-status-text`, `ws-ui/cds-criticality-icon`, Design review |
| UI-A11Y-07 | Offer an alternative for every drag-and-drop interaction, and keep the minimum target size. | MUST | WCAG 2.2: 2.5.7, 2.5.8 | Design review, Test |
| UI-A11Y-08 | Announce results that arrive asynchronously, such as agent answers and action results, to screen readers. | MUST | WCAG 2.2: 4.1.3 | Test |
| UI-A11Y-09 | Do not manipulate the DOM directly. Use control APIs so that theming and accessibility keep working. | MUST | SAPUI5 accessibility guidance | `ws-ui/js-no-dom-manipulation` |

### 8.8 Language and UI text

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-TXT-01 | Keep every user-facing text in the translation files. No text is hard-coded in views, code or annotations. | MUST | SAP Fiori for Web: UI text guidelines | `ws-ui/xml-no-hardcoded-text`, `ws-ui/js-no-hardcoded-ui-text`, `ws-ui/cds-no-hardcoded-label` |
| UI-TXT-02 | Provide German and English completely, with identical keys. | MUST | Project decision | `ws-ui/i18n-locale-parity`, `ws-ui/manifest-i18n-locales` |
| UI-TXT-03 | Give every text a text-type comment for translators. | SHOULD | SAPUI5 translation conventions | `ws-ui/i18n-text-type` |
| UI-TXT-04 | Follow the SAP Fiori UI text guidelines for capitalisation, tone and wording. | MUST | SAP Fiori for Web: UI text guidelines | Design review |
| UI-TXT-05 | Write messages that say what happened and what the user can do. Do not show technical error texts. | MUST | SAP Fiori for Web: message handling | Design review |
| UI-TXT-06 | Reference only translation keys that exist. | MUST | Project convention | `ws-ui/xml-i18n-key-exists` |

### 8.9 States and feedback

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-STA-01 | Use the illustrated message for empty states, with a text that says what the user can do next. | MUST | SAP Fiori for Web: illustrated message | Design review |
| UI-STA-02 | Show a busy state for waits longer than one second, including a visible working state of the agent. | MUST | SAP Fiori for Web: busy handling | Test |
| UI-STA-03 | Protect unsaved changes through draft handling. | MUST | SAP Fiori for Web: draft handling | Test |
| UI-STA-04 | Show a qualification gap as a warning. It never prevents saving, and its text says that the user can continue. | MUST | Customer principle P3 | Test |
| UI-STA-05 | When a check could not run or the data is older than the agreed age, say so and give the time of the last result. Never show an outdated result as current. | MUST | Architecture section 7.4 | Test |

### 8.10 Governance

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-GOV-01 | Design every screen with the SAP Fiori for Web UI kit and the SAP AI Web UI kit, and pass a design review before build. | MUST | SAP design system: UI kits | Design review |
| UI-GOV-02 | Record every deviation from these requirements in a deviation register, with reason and approver. A lint rule is disabled only with a reference to its register entry. | MUST | Project governance | Design review |
| UI-GOV-03 | Pass the lint set with zero errors before every merge and in the build pipeline. | MUST | Project governance | Build pipeline |
| UI-GOV-04 | Run an accessibility test for every release, automated and manual with a screen reader. | MUST | Project governance | Test |

## 9. Automated checks: the lint set

### 9.1 What it is

The lint set is a package for the UI code the project writes: the administration app and the extension of the purchase order. It does not see content placed in Outlook, in a task or in SAP Joule. It reports violations in the editor while the developer or the AI coding agent writes, and it blocks a merge that contains errors. Each finding names the rule; each rule maps to requirements of this catalogue. The catalogue and the rules share one source file (`requirements.json`), and a self-test fails if a rule has no requirement or a named rule does not exist.

| Tool | Files it checks | Rules |
|---|---|---|
| ESLint with the project plugin `eslint-plugin-ws-ui` | XML views and fragments, `manifest.json`, translation files, CDS annotations, HTML start pages, JavaScript | 35 project rules and one standard rule |
| Stylelint | Custom CSS | 8 standard rules, configured for this catalogue |
| UI5 linter | The whole UI5 project | Standard rule set for deprecated APIs and settings |

### 9.2 Coverage

| Category | Requirements | With a lint rule | Design review or test only |
|---|---|---|---|
| Foundation and technology | 7 | 6 | 1 |
| Theming and brand | 6 | 5 | 1 |
| Floorplans and layout | 5 | 5 | 0 |
| AI-generated content and rule results | 9 | 4 | 5 |
| Assistant, drafts and confirmed actions | 9 | 3 | 6 |
| Consistency with SAP S/4HANA, SAP Ariba and Outlook | 4 | 3 | 1 |
| Accessibility | 9 | 5 | 4 |
| Language and UI text | 6 | 4 | 2 |
| States and feedback | 5 | 0 | 5 |
| Governance | 4 | 0 | 4 |
| **Total** | **64** | **35** | **29** |

A clean lint run says nothing about the requirements that have no rule. For a requirement that names a rule and another method, it settles only the part the rule can see. The design review and the tests of section 10 remain necessary.

### 9.3 Conventions that make intent checkable

A rule cannot know that a text was written by AI or by a supplier. The developer declares it with a marker, and the rules check what follows.

| Convention | Declares | The rules then require |
|---|---|---|
| `app:aiGenerated="true"` on a control | The control shows AI-generated content | An AI notice in the same container (UI-AI-01) |
| `app:aiAction="true"` on a button | The button triggers an AI function | The AI icon, not emphasized (UI-AI-04) |
| `app:supplierContent="true"` on a control | The control shows text written by a supplier | A plain-text control (UI-AI-07) |
| File name contains `ActionConfirmation` | The action confirmation, for example the exception request | All six content elements, Cancel and Confirm; only Confirm emphasized (UI-CNV-03) |
| Translation key starts with `aiAction` | Label of an AI action | No "AI" or "KI" in the label (UI-AI-04) |

A marker that is missing is not detected. The design review therefore checks that the markers are complete.

### 9.4 Where it runs

| Place | How | Effect |
|---|---|---|
| VS Code | ESLint and Stylelint extensions with the delivered settings | Findings are underlined in the file and listed in the Problems view while typing |
| Claude Code and similar coding agents | A hook runs the lint on each file the agent edits and returns the findings to the agent; project instructions explain the conventions | The agent corrects its own change before it hands over |
| Build pipeline | `npm run lint:all` as a required step | A change with errors cannot be merged (UI-GOV-03) |

A rule is switched off only for a single line and only with the identifier of a deviation, for example `eslint-disable-next-line ws-ui/xml-no-fixed-width -- DEV-012`. The instructions for the coding agent forbid it to switch off a rule on its own.

### 9.5 Limits

- The rules read source files, not the rendered screen. Contrast, focus order, screen reader output and behaviour on a tablet are verified by test.
- Screens of SAP Fiori elements are generated at run time from annotations. The rules check the manifest and the annotations, not the generated controls.
- Rules for texts and patterns find the typical cases. They do not prove absence.
- The project values in `ws-ui.config.json` (SAPUI5 version, theme identifier, routing targets, glossary) are placeholders until the customer's values are known.
- The package was run on the command line, in its self-test and through the Claude Code hook. The VS Code settings follow the documentation of the extensions and still need a first run in the project's editor setup.

## 10. Verification beyond lint

| Method | When | Who | What is checked |
|---|---|---|---|
| Design review | Before a screen or a content template is built, and again before release | UX designer; product owner for wording | Place in the SAP app, floorplan, separation of rule results and AI text, content and order of fields, UI text in both languages, completeness of the AI and supplier markers |
| Accessibility test | Every release (UI-GOV-04) | Tester with accessibility training | Automated scan of each own screen and of the extended purchase order; manual pass with keyboard only and with a screen reader; zoom to 200 %; high-contrast themes; a drafted reply read with a screen reader |
| Theme and device test | Every release | Tester | Customer theme, Morning Horizon, Evening Horizon, both high-contrast themes; desktop and tablet; compact and cozy |
| Behaviour test | Every release | Tester | A gap warns and does not block; a check that did not run is stated with the time of the last result; nothing is sent without the user; a draft can be edited and discarded; the surfaces stay usable with AI switched off |
| Surface comparison | Every release that changes fields or texts | Tester | The same exception and the same inquiry show the same field names, labels and order on every surface |
| Standard app regression | Every release and every upgrade of SAP S/4HANA | Tester | The purchase order works as before with the extension active and with it switched off |

A screen or content template is done when the lint set reports no errors for the code behind it, the design review has signed it off, and the tests of the release have passed.

## 11. Governance

| Topic | Rule |
|---|---|
| Owner of this document | The UX lead of the project. Changes are agreed with the person at the customer who owns the corporate theme and the SAP Fiori standards (to be named). |
| Design tools | Screens are designed with the SAP Fiori for Web UI kit and the SAP AI Web UI kit, with the customer's theme applied (UI-GOV-01). |
| Design review gate | No screen and no content template goes into build without a reviewed design. |
| Deviation register | One list for the project. Each entry has an identifier, the requirement, the screen, the reason, the approver and a date for re-examination. A deviation from a MUST requirement needs approval by the UX lead and by that person at the customer. |
| Change of the catalogue | A change is made in `requirements.json` first. The document tables, the rules and the self-test follow from it. A new rule comes with a conforming and a non-conforming example. |
| Upgrade of SAPUI5 or of the guideline version | Re-run the lint set and the tests on the new version; review the experimental AI web components, whose interfaces can change between versions. |

## 12. Assumptions and checks

### 12.1 Assumptions

| No. | Assumption | If it does not hold |
|---|---|---|
| U1 | SAPUI5 1.136 or a later long-term maintenance version is available in the customer's launchpad and compatible with their SAP S/4HANA. | Pin the version the customer can run; re-check the AI patterns available in that version. |
| U2 | The customer's theme is built with the UI theme designer on the Horizon base theme. Its identifier will be provided. | A theme on an older base excludes the AI web components and needs its own contrast check. |
| U3 | The customer's theme meets the contrast requirements of WCAG 2.2 AA. | Contrast defects are raised with the owner of the theme; the solution cannot correct them. |
| U4 | The Joule Work design is used as orientation for an assistant pane. No design kit or component library of Joule Work for custom apps is assumed. | If SAP provides one for custom apps, adopt it. |
| U5 | Outlook, the task channel and SAP Joule render content with their own components. The project controls content and order, not appearance. | None; the catalogue is written for this case. |
| U6 | The routing target names in section 7 are placeholders. | Set the real names in `ws-ui.config.json`. |
| U7 | A shared glossary in German and English will be agreed with the customer, following the terms of their SAP Ariba, SAP S/4HANA and qualification workbook. | UI-CON-01 is checked by review only until the glossary exists. |
| U8 | Users work on desktop and tablet. Phones are not in scope. | Add phone to UI-FLP-04 and to the tests. |
| U9 | German and English are the only languages. | Add the language to UI-TXT-02 and to the lint configuration. |
| U10 | The UI code is written in JavaScript. | For TypeScript, add the TypeScript parser to the lint configuration and test the JavaScript rules on it. |
| U11 | Purchasers create orders in an SAP Fiori app that can be extended with a section. | In the classic transaction only the warning message is possible; the readiness details need another place, to be designed. |
| U12 | The purchase order extension is written as SAPUI5 code that the lint set can read. | If the customer's release requires another extension technique, the affected requirements are verified by review. |
| U13 | The channel for exception tasks is decided before design. | The task content is designed for the fields of section 8.5 and adapted to the channel later. |

### 12.2 Checks before design is final

They belong to the feasibility gate of the *Solution Architecture*; the references are to its checks.

| No. | Check | Affects | Architecture check |
|---|---|---|---|
| C1 | Which SAPUI5 version the customer's launchpad runs, and which long-term maintenance version can be pinned | UI-FND-02 | |
| C2 | A warning from the purchase order check is displayed reliably and does not prevent saving | UI-STA-04 | F2 |
| C3 | A section can be added to the purchase order app the purchasers use, and it takes the customer's theme | UI-FND-07, UI-FLP-01 | F6 |
| C4 | The local AI notice is available as a control in the pinned version, or is built once as a project control | UI-AI-01 | |
| C5 | A draft can be placed in the mailbox as a reply, with the agent's note kept apart from the reply text | UI-CNV-09 | F9 |
| C6 | The AI web components render correctly with the customer's theme, if an assistant pane is built | UI-CNV-02, UI-CNV-07 | |
| C7 | The lint set runs in the customer's or the project's pipeline and editor set-up | UI-GOV-03 | |

## 13. References

- SAP: [SAP Fiori for Web design guidelines](https://www.sap.com/design-system/fiori-design-web/)
- SAP: [SAP Fiori for Web, guideline versions](https://www.sap.com/design-system/fiori-design-web/v1-145/discover/versioning)
- SAP: [AI notice base concept](https://www.sap.com/design-system/fiori-design-web/v1-136/foundations/best-practices/global-patterns/ai-notice-base-concept)
- SAP: [Explainable AI, building explanations](https://www.sap.com/design-system/fiori-design-web/v1-145/foundations/ai-and-joule-design/guidelines/explainable-ai-building-explanations)
- SAP: [Accessibility in SAP Fiori](https://www.sap.com/design-system/fiori-design-web/v1-139/discover/sap-design-system/product-standards/accessibility-in-sap-fiori)
- SAP: [Design standard for accessibility](https://www.sap.com/design-system/btp/foundations/design-standards/accessibility/usage)
- SAP: [Joule Work](https://www.sap.com/products/artificial-intelligence/joule-work.html)
- SAP: [SAPUI5 versions and maintenance status](https://ui5.sap.com/versionoverview.html)
- UI5: [UI5 Web Components for AI](https://www.npmjs.com/package/@ui5/webcomponents-ai)
- UI5: [UI5 linter](https://www.npmjs.com/package/@ui5/linter)
- W3C: [Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)
- ETSI: EN 301 549, Accessibility requirements for ICT products and services
- ESLint: [Configuration files](https://eslint.org/docs/latest/use/configure/configuration-files)
- Stylelint: [Rules](https://stylelint.io/user-guide/rules)
- Anthropic: [Claude Code hooks guide](https://code.claude.com/docs/en/hooks-guide)
