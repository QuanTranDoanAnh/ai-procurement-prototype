# AI for Supplier Lifecycle Management: UI Design Standards and Requirements

Draft v0.3.1 · 2 December 2026 · Status: for review

This version replaces v0.2, which was written for a warning at the purchase order. It follows the *Customer Intent Description* (v0.3.2), the *Solution Architecture* (v0.5.2) and the *User Journeys* (v0.4.1). Requirement identifiers are unchanged. 17 requirements were reworded, two were withdrawn (UI-CNV-01, UI-CNV-02) and five were added (UI-AI-10, UI-CNV-10, UI-CNV-11, UI-STA-06, UI-STA-07).

Version 0.3.1 changes two things. UI-STA-04 now says precisely that a requisition can always be saved and that saving with a gap asks for a justification. Section 10.5 follows the lint set as it now stands: its checks of the prototype were reworked for these standards.

## 1. Purpose and scope

The solution adds little user interface of its own. Purchasers stay in SAP Ariba SLP and SAP S/4HANA, the functions in Teams or Outlook, buyers in Outlook. What the solution shows there has to look and read like a part of those tools, so that nobody has to learn a second way of working. This document sets the design standards for everything the solution shows to a user and lists the requirements it must meet.

It covers seven surfaces:

| Surface | What the solution shows | Built by the project as |
|---|---|---|
| Readiness view | Required questionnaires with their source, state per product group, explanation, request for an exception | Own SAPUI5 app in the SAP Fiori launchpad of SAP S/4HANA |
| Purchase requisition | Warning, justification, link to the readiness view | Enhancement of the requisition in SAP S/4HANA |
| Decision card | Notice of an exception request with a link; later the decision itself | Card in Teams or actionable message in Outlook |
| Decision screen | One exception request with its facts; confirm, reject or return | Own SAPUI5 screen of the core service |
| Rule review screen | Proposed conditions, sign-off per tab, activation of a rule version, list of open items | Own SAPUI5 app of the core service |
| Outlook | Drafted reply and the agent's note | Content placed in the mailbox by the inquiry agent |
| The customer's assistant (later) | Answers on requirements, readiness and open items | Content returned to the assistant the customer chooses |

It does not cover the user interfaces of SAP Ariba, SAP S/4HANA, FUTURA Smart, Teams, Outlook or the customer's assistant themselves. Those remain as they are.

The level of detail is principles and a requirement catalogue. Screen specifications and design files are produced in the design phase and must conform to this document.

A lint set accompanies the document. It checks automatically, in the editor and in the build, every requirement that can be checked from the SAPUI5 source code the project writes. Section 10 describes it.

| Topic | Version 0.2 | Version 0.3 |
|---|---|---|
| Main surface | Readiness section inside the purchase order | Readiness view as an app in the launchpad of SAP S/4HANA |
| Transaction | Purchase order | Purchase requisition: warning and justification |
| Decision of a function | Task in a channel to be agreed | Card that links to a decision screen; later the decision on the card |
| Rule owner's screen | Administration app with import report | Rule review screen: proposals beside their source, sign-off, activation |
| Status | Words of each screen | One fixed vocabulary with one semantic state per word (section 6) |
| Assistant | Optional pane in the solution's screens; SAP Joule later | No pane of the solution's own. Questions go to the one assistant the customer chooses |

## 2. How to read the requirements

Each requirement has an identifier, a level and a verification method.

| Element | Meaning |
|---|---|
| Identifier | `UI-` plus the category and a number, for example UI-AI-01. Identifiers are stable. A withdrawn requirement keeps its number and is listed with the reason. |
| Level MUST | The requirement is mandatory. A deviation needs an entry in the deviation register (section 12). In the lint set it is an error. |
| Level SHOULD | The requirement is the default. A deviation needs a reason in the pull request. In the lint set it is a warning. |
| Verified by a lint rule | A rule of the lint set checks the requirement, in full or in part, on every change. The rule name is given. |
| Verified by design review | A designer checks the screen design, and later the built screen, against the requirement. |
| Verified by test | A tester checks the running application, for example with keyboard, screen reader or another theme. |
| Verified by build pipeline | The pipeline enforces the requirement. |

Where a requirement names a lint rule and another method, the rule checks only part of it. The other method covers the rest.

## 3. Design principles

The requirements follow from eleven principles. Where a situation is not covered by a requirement, the principles decide.

1. **No new workplace.** What the solution has to say appears in a tool the user already has open, or is reached from it in one step. Three screens are new: the readiness view, the decision screen and the rule review screen.
2. **Familiar first.** The solution uses the patterns, terms and behaviour that users know from SAP S/4HANA, SAP Ariba, Teams and Outlook.
3. **Standard before custom.** Screens are built from the floorplans and controls of SAP Fiori. An SAP app is extended through its extension points and otherwise left alone.
4. **The theme belongs to the customer.** Brand, colours and fonts come from the customer's corporate theme. The solution carries no visual identity of its own.
5. **Rule results and AI text are kept apart.** The user can always tell what a rule determined and what a model wrote. AI text is marked, explained by its sources, and never stands in for a result.
6. **A gap is a warning, not an error.** The user is told what is missing and why, and can continue. Nothing in the interface looks like a stop.
7. **Nothing is sent, decided or activated without a person.** A draft stays a draft and a proposal stays a proposal until a person acts, and that person sees exactly what will happen.
8. **The interface does not take sides.** Where a person chooses between applying a requirement and an exception, or between confirming and rejecting, both ways have equal weight.
9. **One wording on every surface.** The readiness view, the requisition, the card, the decision screen, the rule review, the agent's note and the assistant use the same names and the same status words for the same things.
10. **Accessible and bilingual by default.** Accessibility and German and English are properties of every surface from the first design.
11. **Checkable.** Every requirement states how it is verified. What a machine can check, a machine checks.

## 4. Standards that apply

The solution follows published standards. This document does not repeat them; it selects, pins the version and adds what is specific to the solution.

| Standard | Used for | Version |
|---|---|---|
| SAP Fiori for Web design guidelines | Floorplans, controls, interaction patterns, semantic states, messages, UI text | The long-term support version that matches the pinned SAPUI5 version. Version 1.136 is assumed (assumption U1). |
| SAP Fiori: AI and Joule Design | AI notice, explainable AI, AI button | Same guideline version |
| SAP Horizon theme family | Base of the customer's theme; Morning Horizon, Evening Horizon, High Contrast Black, High Contrast White | As delivered with the pinned SAPUI5 version |
| WCAG 2.2, levels A and AA | Accessibility | W3C Recommendation |
| EN 301 549, chapters 9, 10 and 11 | Accessibility: web, documents, software | Current version at design start |
| Customer's corporate design, as built into the customer's theme | Brand, colours, fonts, logo | Customer's current theme (assumption U2) |
| Extension guidelines of the SAP app that is extended | Where and how the requisition may be enhanced | As valid for the customer's SAP S/4HANA release |
| Adaptive Cards format | Structure of the decision card | The schema version that Teams and Outlook both render in the customer's tenant (check C8) |
| Design of Teams, Outlook and the customer's assistant | How a card, a draft and an answer are displayed | Not set by this document; only the content placed there is governed here |

SAP states that its own design and development guidelines cover WCAG 2.2 levels A and AA and EN 301 549 chapters 9, 10 and 11. The solution takes the same target, so that it does not fall behind the systems around it.

Microsoft describes a common action model with which one card can be sent to Teams and to Outlook. It needs a bot as its back end, and the documentation of the two products names different minimum schema versions (1.4 and 1.5), which is why the version is a check and not a setting here. In the first step the card carries a link only, which does not depend on that model.

If two standards disagree, this order applies: accessibility standards, then SAP Fiori for Web, then AI and Joule Design, then the customer's corporate design outside the theme.

## 5. Surfaces and the standard that governs each

<!-- wireframe:ui-zones -->

**The surfaces in four zones.** The launchpad shell belongs to SAP S/4HANA with the customer's theme. The readiness view is the solution's own app and follows SAP Fiori for Web. In the requisition the project adds content to standard elements. Outside SAP, the card and the draft take the design of their host; the decision screen and the rule review screen are own screens again.

| Surface | Design language | The project controls | The project does not control |
|---|---|---|---|
| Readiness view | SAP Fiori for Web | Everything inside the launchpad shell | The shell and the theme |
| Purchase requisition | That of the app or transaction the purchasers use | Wording of the warning; label and place of the justification; the link to the readiness view | Layout, fields and actions of the standard requisition; how a message is displayed |
| Decision card | That of Teams or Outlook | The fields shown and their order; the texts; the link | Colours, fonts and frame of the card |
| Decision screen | SAP Fiori for Web | Everything on the screen | The theme |
| Rule review screen | SAP Fiori for Web | Everything inside the shell | The shell and the theme |
| Outlook | Outlook's own | Content and structure of the draft and of the agent's note | Layout and controls of Outlook |
| The customer's assistant (later) | The assistant's own | Content and order of what is returned; the status words | How the assistant renders it |

Four boundaries follow:

- On surfaces the project does not build, the catalogue applies to content only: wording, order of fields, status words, marking of AI text, quotation of text from others. Section 9 states which categories apply where.
- What the requisition can hold depends on whether purchasers use an SAP Fiori app or the classic transaction, and on the customer's release. A warning message is assumed in both. The place of the justification and of the link is settled by feasibility checks F2, F6 and F11 of the *Solution Architecture*.
- The solution has no assistant pane and no chat of its own. In its screens, AI functions are offered where the work is done: an explanation beside a requirement, a draft inside the request.
- Every surface stays complete without AI. If a model is unavailable, the result, the requirement list, the request and the supplier's message are still shown.

## 6. Status words and how they are shown

The *Solution Architecture* fixes the status words (section 7.4, decision M7). This section fixes how they are shown. One word has one meaning and one semantic state on every surface.

### 6.1 Status of a result

One status per supplier, product group and operating company.

| Status | Proposed German | Semantic state | Condition | At the requisition |
|---|---|---|---|---|
| Ready | Bereit | Positive | Every requirement is complete | No warning |
| Exception confirmed | Ausnahme bestätigt | Positive | Every requirement is complete or covered by a confirmed exception | No warning |
| Exception pending | Ausnahme offen | Critical | Every requirement that is not covered has a pending request | Warning |
| Gap | Lücke | Critical | At least one requirement is not covered and has no request | Warning |
| Not checked | Nicht geprüft | Neutral | The check could not run, or a requirement could not be determined | No warning; the item is marked as not checked |

### 6.2 State of a requirement

| State | Proposed German | Semantic state | Covered | Who acts |
|---|---|---|---|---|
| Complete | Vollständig | Positive | Yes | Nobody |
| Exception confirmed | Ausnahme bestätigt | Positive | Yes, until the review date | Nobody |
| In progress | In Bearbeitung | Critical | No | The supplier or an approver in SAP Ariba SLP |
| Missing | Fehlt | Critical | No | The purchaser |
| Expired | Abgelaufen | Critical | No | Supplier and purchaser, on the reminder of SAP Ariba SLP |
| Exception pending | Ausnahme offen | Critical | No | The function, or the purchaser if a question was returned |
| Not determined | Nicht ermittelt | Neutral | Unknown | The owner of the rules or of the mapping |

### 6.3 State of an exception request

Shown on the decision screen, in the history of a requirement and in the list of open items.

| State | Proposed German | Semantic state | Requirement shows |
|---|---|---|---|
| Requested | Angefragt | Information | Exception pending |
| Returned | Zurückgegeben | Critical | Exception pending |
| Confirmed | Bestätigt | Positive | Exception confirmed |
| Rejected | Abgelehnt | Negative | The state it had before the request |
| Due for review | Überprüfung fällig | Critical | The state it had before the request |
| Superseded | Abgelöst | Neutral | Whatever the new rule version yields |
| Withdrawn; closed as no longer needed | Zurückgezogen; erledigt | Neutral | The state from SAP Ariba SLP |

The last row is proposed in the *User Journeys* and is not yet part of the lifecycle in the *Solution Architecture*.

### 6.4 Rules

| Rule | Reason |
|---|---|
| A status is always a word. Colour and icon are added, never used alone | Accessibility; the words carry the meaning in a message, a card and an e-mail, where no semantic colour exists |
| The semantic state follows one question: does the requisition warn? If it does not, positive. If it does, critical. If nobody knows, neutral | The purchaser reads the same signal in the view and in the requisition |
| The negative state is not used for a qualification gap. It is kept for a rejected request and for technical errors | SAP's guidance describes the negative state as one that keeps users from continuing. Nothing in this solution does that |
| "Exception confirmed" is positive, like "Ready", and differs by its word | Both need no action. Whether the customer wants an exception to look different from a complete requirement is a point for the design review |
| One status per product group, with what it covers | "Qualified" for the supplier as a whole is the misunderstanding the customer wants to end (UI-STA-07) |
| The status that SAP Ariba SLP or the customer's IT displays is shown with its origin and is not translated into these words | "Qualified" there refers to the central questionnaires |
| No surface shortens, renames or adds a status | UI-STA-06 |
| The German words are a proposal | They are agreed in the shared glossary (assumption U7) |

## 7. The customer's theme

The customer has a corporate theme on SAP Fiori. The solution uses it and adds nothing to it. In the requisition, the warning and the justification take their appearance from the app or transaction.

| Topic | Rule | Requirement |
|---|---|---|
| Source of the theme | The customer's theme, built with the UI theme designer on the Horizon base theme and assigned in the customer's launchpad. The project does not create or change a theme. | UI-THM-01 |
| Who sets the theme | The launchpad. The app never sets or switches the theme. | UI-THM-01 |
| Screens outside the launchpad of SAP S/4HANA | The decision screen and the rule review screen run on SAP BTP. They receive the same theme from the launchpad the customer provides there (assumption U14). | UI-THM-01, UI-FND-03 |
| Logo and brand | Shown by the launchpad shell. The app shows no logo and no brand colour of its own. | UI-THM-01 |
| Colours and fonts in custom CSS | Theme parameters only, for example `var(--sapTextColor)`. A change of the theme then changes the app without a release. | UI-THM-03 |
| Status colours | Status is shown with the semantic states of the controls, as assigned in section 6. They take their colours from the theme. A brand colour is not used to signal status. | UI-THM-03, UI-STA-06, UI-A11Y-06 |
| SAP controls | Not restyled. If a control does not fit, the answer is another control or a deviation, not a CSS override. | UI-THM-04 |
| Other themes | The app stays usable in Morning Horizon, Evening Horizon and the two high-contrast themes. Users with visual impairments depend on them, and they are the reference when a defect has to be separated from the customer's theme. | UI-THM-02 |
| Card and draft | They take the colours of Teams and Outlook, in light, dark and high-contrast mode. The project sets no colours in them. | UI-A11Y-06 |
| Local test pages | May start with a Horizon theme or the customer's theme. No other theme. | UI-THM-01 |

The AI web components of UI5 support Horizon themes only. A customer theme that is not based on Horizon would exclude them (assumption U2, check C6).

## 8. Floorplan mapping

Each screen uses one floorplan or one fixed place in a host. The mapping is set here so that the same kind of content always appears in the same way.

| Screen or element | Surface | Floorplan or place | Routing target (placeholder) | Notes |
|---|---|---|---|---|
| Find a supplier | Readiness view | List report | `SupplierList` | The supplier is found in SAP Ariba SLP through the core service |
| Readiness of a supplier | Readiness view | Object page | `SupplierReadiness` | Header: supplier, operating company, country. One status per product group. Requirement table per product group. Below it, where the result comes from and what it covers. Before registration the same page is opened without a supplier |
| Requirement | Readiness view | Object page in the second column | `RequirementDetail` | Rule with tab and row, explanation, history of exceptions, the two ways forward with equal weight |
| Exception request | Readiness view | Dialog in the form of the action confirmation | none | Fields in the order of section 9.5 |
| Warning | Requisition | Message of the app, type warning | none | Names the product group and each requirement that is not covered. Where the short text cannot hold the list, it gives the number and the long text gives the list |
| Justification | Requisition | Text or field of the requisition item | none | Labelled as justification; place to be agreed |
| Link to the readiness view | Requisition | Navigation from the message or the item | none | Opens `SupplierReadiness` for the supplier and product group |
| Notice of a request | Decision card | Card with facts and one link | none | No decision action in the first step |
| Decision | Decision screen | Object page for one request | `ExceptionDecision` | Opened directly on the request. Reason, review date; Return with a question, Reject, Confirm exception |
| Rule versions | Rule review screen | List report and object page | `RuleVersionList`, `RuleVersionDetail` | The tabs of the workbook with their review and sign-off state; activation as an action of the version |
| Proposal | Rule review screen | Table in the object page; the selected row in the second column | `RuleProposalDetail` | Comment of the workbook, proposed condition, decision of the tab owner |
| Open items | Rule review screen | List report | `OpenItemList` | Requests that wait, cards that were not delivered, cases that are not determined |
| Draft reply and agent's note | Outlook | Reply draft; note kept apart from the reply text | none | Structure fixed in section 9.5 |
| Answer in conversation | The customer's assistant (later) | The assistant's own text or card | none | Same fields and status words as the readiness view |

The lint set checks the eight routing targets against this table, per app. The app identifiers (`slm.readiness`, `slm.decision`, `slm.rules`) and the target names are placeholders until the app structure is fixed (assumption U6).

## 9. Requirement catalogue

The catalogue has 67 requirements in force, in ten categories. 63 have the level MUST, 4 the level SHOULD. 2 requirements are withdrawn and keep their numbers.

Which categories apply to which surface. "Own screens" are the readiness view, the decision screen and the rule review screen.

| Category | Own screens | Requisition | Decision card | Outlook | Assistant (later) |
|---|---|---|---|---|---|
| Foundation and technology | Yes | UI-FND-07 only | No | No | No |
| Theming and brand | Yes | No | No | No | No |
| Floorplans and layout | Yes | No | No | No | No |
| AI-generated content and rule results | Yes | Content | Content | Content | Content |
| Drafts, decisions and confirmed actions | Yes | Content | Content | Content | Content |
| Consistency | Yes | Content | Content | Content | Content |
| Accessibility | Yes | Content | Content | Content | Content |
| Language and UI text | Yes | Yes | Yes | Yes | Yes |
| States and feedback | Yes | Yes | Content | Content | Content |
| Governance | Yes | Yes | Yes | Yes | Yes |

"Content" means that the requirements apply to what the solution places on the surface, as far as the surface lets the project decide it. For example, the project cannot set focus order in Outlook, but it can write a draft whose structure a screen reader can follow.

### 9.1 Foundation and technology

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-FND-01 | Build the solution's own screens with SAPUI5, and their lists and pages with SAP Fiori elements for OData V4. | MUST | SAP Fiori for Web: floorplans | `ws-ui/manifest-fe-templates`, Design review |
| UI-FND-02 | Use one pinned SAPUI5 long-term maintenance version that is compatible with the customer's launchpad and SAP S/4HANA, and declare it as the minimum version of the app. | MUST | Project decision | `ws-ui/manifest-min-ui5-version` |
| UI-FND-03 | Run every screen the project builds inside a launchpad shell and start it through intent-based navigation: the readiness view in the launchpad of SAP S/4HANA, the decision screen and the rule review screen in the launchpad the customer provides for apps on SAP BTP. A screen has no shell bar, logo or navigation of its own. | MUST | SAP Fiori for Web: launchpad | `ws-ui/manifest-launchpad`, Design review |
| UI-FND-04 | Do not use deprecated UI5 APIs, deprecated libraries or global variable access. | MUST | UI5 linter rule set | `ui5lint` |
| UI-FND-05 | Call only the gateway of the core service from the browser. The UI never calls SAP Ariba, SAP S/4HANA, FUTURA Smart or any other system directly. | MUST | Architecture principle A6; section 12.1 | `ws-ui/js-no-external-calls` |
| UI-FND-06 | Enable UI adaptation and variant management. | SHOULD | SAP Fiori for Web: variant management | `ws-ui/manifest-flex-enabled` |
| UI-FND-07 | Where the solution extends an SAP app, such as the purchase requisition, use the extension points and enhancement options of that app. Do not hide, move or restyle its standard elements. | MUST | SAP Fiori for Web: extensibility; customer principles P5 and P6 | Design review |

### 9.2 Theming and brand

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-THM-01 | Use the customer's corporate theme, built with the UI theme designer on the Horizon base theme. The launchpad sets the theme; the app never does. Logo, brand colours and fonts come only from the theme. | MUST | SAP Fiori for Web: theming | `ws-ui/html-no-fixed-theme`, Design review |
| UI-THM-02 | Remain fully usable in Morning Horizon, Evening Horizon and both high-contrast themes. | MUST | SAP design system: accessibility themes | Test |
| UI-THM-03 | Do not hard-code colours or fonts. Custom CSS uses theme parameters only. | MUST | SAP Fiori for Web: theming | `stylelint:color-no-hex`, `stylelint:color-named`, `stylelint:function-disallowed-list`, `stylelint:declaration-property-value-allowed-list` |
| UI-THM-04 | Do not restyle SAP controls: no selectors on SAP classes, no !important, no ID selectors. | MUST | SAP Fiori for Web: theming | `stylelint:selector-disallowed-list`, `stylelint:declaration-no-important`, `stylelint:selector-max-id` |
| UI-THM-05 | Do not use inline styles in views. | MUST | SAP Fiori for Web: theming | `ws-ui/xml-no-inline-style` |
| UI-THM-06 | Prefix custom CSS classes with the project prefix, and use the standard SAP spacing classes for margins and padding. | MUST | Project convention | `ws-ui/xml-style-class-prefix`, `ws-ui/js-style-class-prefix`, `stylelint:selector-class-pattern` |

### 9.3 Floorplans and layout

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-FLP-01 | Use for each screen the floorplan assigned to it in the floorplan mapping of this document. | MUST | SAP Fiori for Web: list report, object page | `ws-ui/manifest-fe-templates`, Design review |
| UI-FLP-02 | Open the detail of a selected item, such as a requirement, a proposed rule or an open request, beside the list in a second column (flexible column layout), not in a dialog. | MUST | SAP Fiori for Web: flexible column layout | `ws-ui/manifest-fcl`, Design review |
| UI-FLP-03 | Offer at most one emphasized action per toolbar, footer or dialog. | MUST | SAP Fiori for Web: button | `ws-ui/xml-single-emphasized` |
| UI-FLP-04 | Support desktop and tablet, in compact and cozy content density. | MUST | SAP Fiori for Web: content density | `ws-ui/manifest-device-density`, Test |
| UI-FLP-05 | Do not set fixed pixel sizes on layout containers. | SHOULD | SAP Fiori for Web: responsiveness | `ws-ui/xml-no-fixed-width` |

### 9.4 AI-generated content and rule results

These requirements apply wherever a surface shows a result or something a model wrote: explanations, drafted justifications, proposed rule conditions, proposed mappings, classifications, drafted replies.

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-AI-01 | Mark every area that shows AI-generated content (explanations, drafted justifications, proposed rule conditions, proposed product group mappings, classifications, drafted replies) with the local AI notice. | MUST | SAP Fiori: AI and Joule Design, local AI notice | `ws-ui/xml-ai-notice`, Design review |
| UI-AI-02 | Make three things reachable from every AI-generated text: what was generated, what it is based on (the result, the comment in the workbook or the message), and the sources it used. | MUST | SAP Fiori: AI and Joule Design, explainable AI | Design review |
| UI-AI-03 | Keep rule results and AI-generated text visibly apart. A state, a status or a next action is never presented as AI output, and AI text is never presented as a result. AI text never overwrites text the user has entered. | MUST | Customer principle P2; SAP Fiori: AI and Joule Design | Design review, Test |
| UI-AI-04 | Give buttons that trigger an AI function the AI icon and a label without the word AI, and do not make them the emphasized action. | MUST | SAP Fiori: AI button | `ws-ui/xml-ai-button`, `ws-ui/i18n-ai-label` |
| UI-AI-05 | State in words why a requirement is not covered and why a warning is shown. A gap is never shown by colour or icon alone. | MUST | SAP Fiori: AI and Joule Design, explainable AI | `ws-ui/xml-status-text`, Design review |
| UI-AI-06 | Let the user edit or discard every AI-generated draft before it is used. Nothing AI-generated is submitted or sent without an explicit action of the user. | MUST | Customer principle P3; SAP Fiori: AI and Joule Design | Test |
| UI-AI-07 | Show text that the user of the screen did not write (supplier e-mails, attachments and questionnaire answers, comments of the workbook, the justification of a requester) as plain text, visibly marked as a quotation. Never render such text or AI content as HTML. | MUST | Architecture section 12.2, untrusted content | `ws-ui/xml-no-html-content`, Design review |
| UI-AI-08 | Show on every readiness result the rule version and the time of the data, on every requirement its tab and row in the workbook, and on every AI-generated answer its sources. | MUST | Architecture principle A11 | Design review |
| UI-AI-09 | Keep the screens usable for manual work when AI is not available, and say so with a standard message. | MUST | SAP Fiori: AI and Joule Design | Test |
| UI-AI-10 | Show a proposed rule condition or mapping beside the workbook content it comes from, with tab and row, and with Accept, Correct and Reject. A proposal is never shown or counted as a rule before a person has decided it. The record keeps the proposal and the decision. | MUST | Architecture sections 7.3 and 7.8 | Design review, Test |

For UI-AI-02 and UI-AI-03, what is shown for each kind of content is fixed as follows.

| Content | Marked as | What it is based on | Sources shown |
|---|---|---|---|
| States, status and requirement list | "Determined by rule" | The active rule version, the state in SAP Ariba SLP and the exception register | Rule version; time of the data; tab and row for each requirement |
| Next action for a requirement | Not marked. It is fixed by rule from the state | The state | None |
| Explanation of a requirement or a gap | Created with AI | The result and the rule | The rule with its tab and row |
| Drafted justification of an exception request | Created with AI, editable | The gap and what the purchaser entered | The requirement it refers to |
| Justification after the requester has confirmed it | The requester's text, shown as a quotation | The requester's confirmation | Requester and time |
| Justification at the requisition | The purchaser's own text. No draft is offered there | | User and time |
| Proposed rule condition | Created with AI, not active | The comment in the workbook | Tab, row and the comment itself |
| Proposed parent for a product group that is not in the rules | Created with AI, not used | The product group hierarchy | The product group and the proposed parent |
| Classification of an inquiry | Created with AI | The supplier's message | The phrases that led to it |
| Drafted reply | Created with AI, not sent | The message and approved knowledge | Title and location of each source |

### 9.5 Drafts, decisions and confirmed actions

For UI-CNV-06 and UI-CNV-10, the order of fields is the same on every surface.

| Content | Order of fields |
|---|---|
| Readiness result | Supplier, operating company, country; then per product group: status, requirements (requirement and source, kind, function, state in SAP Ariba SLP, state); then where the result comes from: determined by rule, rule version, time of the data, functions covered |
| Warning at the requisition | Product group; number of requirements not covered; each of them with its state; that the requisition can be saved; what is needed to continue |
| Exception request, card and decision screen | Requirement; requester, time, function, operating company; supplier; product group; rule and source; state today; what the supplier already holds; earlier exceptions; justification; reason; review date; decision |
| Agent's note | Recognised as, topic, responsible, language, attachments read, sources used |

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-CNV-01 | Withdrawn in version 0.3. The solution has no assistant pane of its own; questions go to the one assistant the customer chooses. | | | |
| UI-CNV-02 | Withdrawn in version 0.3. The solution has no assistant pane of its own; questions go to the one assistant the customer chooses. | | | |
| UI-CNV-03 | Show in the action confirmation the action, the system or recipient, the object, the acting person, the exact content and its effect, with Cancel, Edit and Confirm. Confirm is the only emphasized action. | MUST | Architecture principle A3; user journey C | `ws-ui/xml-action-confirmation`, Design review |
| UI-CNV-04 | State before confirmation that nothing has been sent or changed yet. After execution, show the result and a link to the object. | MUST | Architecture principle A3; user journey C | Design review, Test |
| UI-CNV-05 | Execute a confirmed action only from the action confirmation component, after the user pressed Confirm. | MUST | Architecture principle A3; user journey C | `ws-ui/js-confirm-action-location` |
| UI-CNV-06 | Use the same field names, labels and order for the same content on every surface: readiness view, requisition, decision card, decision screen, rule review screen, the agent's note in Outlook and the customer's assistant. Take the texts from one translation source. | MUST | Architecture principle A6 | Design review |
| UI-CNV-07 | Use the experimental AI web components of UI5 only through wrapper controls of the project, with a pinned version. | MUST | UI5 Web Components AI: experimental status | `ws-ui/js-ai-webc-wrapper` |
| UI-CNV-08 | Give the solution no assistant persona of its own: no name, avatar or logo. In the customer's assistant, its answers appear as content of that assistant. | SHOULD | Architecture principle A8 | Design review |
| UI-CNV-09 | Keep the agent's note apart from the text that goes to the supplier. A drafted reply is never shown as sent, and the note never becomes part of the reply. | MUST | Architecture sections 6.3 and 8.1 | Design review, Test |
| UI-CNV-10 | On the decision card and the decision screen, show the request in the fixed order of fields. The decision screen names the person who is signed in. Confirm needs a reason and a review date; Reject and Return need a reason. Confirm and Reject have equal visual weight. In the first step the card carries the link to the decision screen and no decision action. | MUST | Architecture sections 7.5 and 12.3; user journey D | Design review, Test |
| UI-CNV-11 | Call the text that lets a requisition continue with a gap a justification, and the recorded agreement of a function an exception. Never use one word for the other. Say at the justification that it is recorded with the user's name and that it is not an exception. | MUST | User journey B | Design review |

### 9.6 Consistency with SAP S/4HANA, SAP Ariba and Microsoft 365

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-CON-01 | Use the terms and status names of the shared glossary, which follows SAP Ariba, SAP S/4HANA and the customer's qualification workbook. | MUST | Project glossary | `ws-ui/i18n-terminology`, Design review |
| UI-CON-02 | Open links to objects in SAP Ariba SLP and SAP S/4HANA directly on the object, in a new tab, using intent-based navigation where it is available. The warning at the requisition opens the readiness view for its supplier and product group. | MUST | SAP Fiori for Web: navigation | Design review |
| UI-CON-03 | Use the standard message handling of SAP Fiori (message strip, message popover, message box). Do not use browser dialogs. | MUST | SAP Fiori for Web: message handling | `eslint:no-alert`, Design review |
| UI-CON-04 | Format dates, numbers and amounts with the UI5 formatters for the user's locale. | MUST | SAP Fiori for Web: formatting | `ws-ui/js-no-manual-format` |

### 9.7 Accessibility

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-A11Y-01 | Conform to WCAG 2.2 level A and AA and to EN 301 549 chapters 9, 10 and 11. | MUST | WCAG 2.2; EN 301 549 | Test |
| UI-A11Y-02 | Make every function operable with the keyboard alone, with a visible focus. | MUST | WCAG 2.2: 2.1.1, 2.4.7 | Test |
| UI-A11Y-03 | Give every icon-only button a tooltip that serves as its accessible name. | MUST | WCAG 2.2: 4.1.2 | `ws-ui/xml-icon-button-label` |
| UI-A11Y-04 | Label every input control. | MUST | WCAG 2.2: 1.3.1, 3.3.2 | `ws-ui/xml-input-label` |
| UI-A11Y-05 | Give every image an alternative text, or declare it decorative. | MUST | WCAG 2.2: 1.1.1 | `ws-ui/xml-image-alt` |
| UI-A11Y-06 | Never convey status or meaning by colour alone. Add text or an icon with a text alternative. | MUST | WCAG 2.2: 1.4.1 | `ws-ui/xml-status-text`, `ws-ui/cds-criticality-icon`, Design review |
| UI-A11Y-07 | Offer an alternative for every drag-and-drop interaction, and keep the minimum target size. | MUST | WCAG 2.2: 2.5.7, 2.5.8 | Design review, Test |
| UI-A11Y-08 | Announce results that arrive asynchronously, such as explanations, drafts and action results, to screen readers. | MUST | WCAG 2.2: 4.1.3 | Test |
| UI-A11Y-09 | Do not manipulate the DOM directly. Use control APIs so that theming and accessibility keep working. | MUST | SAPUI5 accessibility guidance | `ws-ui/js-no-dom-manipulation` |

### 9.8 Language and UI text

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-TXT-01 | Keep every user-facing text in the translation files. No text is hard-coded in views, code or annotations. | MUST | SAP Fiori for Web: UI text guidelines | `ws-ui/xml-no-hardcoded-text`, `ws-ui/js-no-hardcoded-ui-text`, `ws-ui/cds-no-hardcoded-label` |
| UI-TXT-02 | Provide German and English completely, with identical keys. | MUST | Project decision | `ws-ui/i18n-locale-parity`, `ws-ui/manifest-i18n-locales` |
| UI-TXT-03 | Give every text a text-type comment for translators. | SHOULD | SAPUI5 translation conventions | `ws-ui/i18n-text-type` |
| UI-TXT-04 | Follow the SAP Fiori UI text guidelines for capitalisation, tone and wording. | MUST | SAP Fiori for Web: UI text guidelines | Design review |
| UI-TXT-05 | Write messages that say what happened and what the user can do. Do not show technical error texts. | MUST | SAP Fiori for Web: message handling | Design review |
| UI-TXT-06 | Reference only translation keys that exist. | MUST | Project convention | `ws-ui/xml-i18n-key-exists` |

### 9.9 States and feedback

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-STA-01 | Use the illustrated message for empty states, with a text that says what the user can do next. | MUST | SAP Fiori for Web: illustrated message | Design review |
| UI-STA-02 | Show a busy state for waits longer than one second, including a visible working state while an explanation or a draft is generated. | MUST | SAP Fiori for Web: busy handling | Test |
| UI-STA-03 | Protect unsaved changes through draft handling. | MUST | SAP Fiori for Web: draft handling | Test |
| UI-STA-04 | Show a qualification gap at the requisition as a warning, never as an error. The requisition can always be saved; where a gap remains, saving asks for a justification. The text of the warning names each requirement that is not covered and says what the user can do to continue. | MUST | Customer principle P4 | Test |
| UI-STA-05 | When a check could not run, a requirement could not be determined or the data is not current, say so and give the time of the last result. Never show such a result as ready or as current. | MUST | Architecture sections 7.4 and 7.6 | Test |
| UI-STA-06 | Use only the fixed status words of this document for a result and for a requirement, each with its one semantic state. No surface renames, shortens or adds a status. The negative state is not used for a qualification gap. | MUST | Architecture section 7.4, decision M7 | Design review, Test |
| UI-STA-07 | State what a status covers: the product group, the operating company and the functions whose rules are signed off. Show one status per product group, never one status for the supplier as a whole. | MUST | Customer requirement WP1-12; user journeys, question J2 | Design review |

### 9.10 Governance

| ID | Requirement | Level | Source | Verified by |
|---|---|---|---|---|
| UI-GOV-01 | Design every screen with the SAP Fiori for Web UI kit and the SAP AI Web UI kit, and pass a design review before build. | MUST | SAP design system: UI kits | Design review |
| UI-GOV-02 | Record every deviation from these requirements in a deviation register, with reason and approver. A lint rule is disabled only with a reference to its register entry. | MUST | Project governance | Design review |
| UI-GOV-03 | Pass the lint set with zero errors before every merge and in the build pipeline. | MUST | Project governance | Build pipeline |
| UI-GOV-04 | Run an accessibility test for every release, automated and manual with a screen reader. | MUST | Project governance | Test |

## 10. Automated checks: the lint set

### 10.1 What it is

The lint set is a package for the UI code the project writes: the readiness view, the decision screen and the rule review screen. It does not see the enhancement of the requisition, the decision card, or content placed in Outlook or returned to an assistant. It reports violations in the editor while the developer or the AI coding agent writes, and it blocks a merge that contains errors. Each finding names the rule; each rule maps to requirements of this catalogue. The catalogue and the rules share one source file (`requirements.json`), and a self-test fails if a rule has no requirement or a named rule does not exist.

| Tool | Files it checks | Rules |
|---|---|---|
| ESLint with the project plugin `eslint-plugin-ws-ui` | XML views and fragments, `manifest.json`, translation files, CDS annotations, HTML start pages, JavaScript | 35 project rules and one standard rule |
| Stylelint | Custom CSS | 8 standard rules, configured for this catalogue |
| UI5 linter | The whole UI5 project | Standard rule set for deprecated APIs and settings |

### 10.2 Coverage

| Category | Requirements | With a lint rule | Design review or test only |
|---|---|---|---|
| Foundation and technology | 7 | 6 | 1 |
| Theming and brand | 6 | 5 | 1 |
| Floorplans and layout | 5 | 5 | 0 |
| AI-generated content and rule results | 10 | 4 | 6 |
| Drafts, decisions and confirmed actions | 9 | 3 | 6 |
| Consistency with SAP S/4HANA, SAP Ariba and Microsoft 365 | 4 | 3 | 1 |
| Accessibility | 9 | 5 | 4 |
| Language and UI text | 6 | 4 | 2 |
| States and feedback | 7 | 0 | 7 |
| Governance | 4 | 0 | 4 |
| **Total** | **67** | **35** | **32** |

A clean lint run says nothing about the requirements that have no rule. For a requirement that names a rule and another method, it settles only the part the rule can see. The design review and the tests of section 11 remain necessary. The five requirements added in this version are verified by review and test only.

### 10.3 Conventions that make intent checkable

A rule cannot know that a text was written by AI or by another person. The developer declares it with a marker, and the rules check what follows.

| Convention | Declares | The rules then require |
|---|---|---|
| `app:aiGenerated="true"` on a control | The control shows AI-generated content | An AI notice in the same container (UI-AI-01) |
| `app:aiAction="true"` on a button | The button triggers an AI function | The AI icon, not emphasized (UI-AI-04) |
| `app:supplierContent="true"` on a control | The control shows text the user of the screen did not write: a supplier's text, a comment of the workbook, a requester's justification | A plain-text control (UI-AI-07) |
| File name contains `ActionConfirmation` | The action confirmation, for example the exception request | All six content elements, Cancel and Confirm; only Confirm emphasized (UI-CNV-03) |
| Translation key starts with `aiAction` | Label of an AI action | No "AI" or "KI" in the label (UI-AI-04) |

A marker that is missing is not detected. The design review therefore checks that the markers are complete.

### 10.4 Where it runs

| Place | How | Effect |
|---|---|---|
| VS Code | ESLint and Stylelint extensions with the delivered settings | Findings are underlined in the file and listed in the Problems view while typing |
| Claude Code and similar coding agents | A hook runs the lint on each file the agent edits and returns the findings to the agent; project instructions explain the conventions | The agent corrects its own change before it hands over |
| Build pipeline | `npm run lint:all` as a required step | A change with errors cannot be merged (UI-GOV-03) |

A rule is switched off only for a single line and only with the identifier of a deviation, for example `eslint-disable-next-line ws-ui/xml-no-fixed-width -- DEV-012`. The instructions for the coding agent forbid it to switch off a rule on its own.

### 10.5 Limits

- The rules read source files, not the rendered screen. Contrast, focus order, screen reader output and behaviour on a tablet are verified by test.
- Screens of SAP Fiori elements are generated at run time from annotations. The rules check the manifest and the annotations, not the generated controls.
- Rules for texts and patterns find the typical cases. They do not prove absence.
- No lint rule checks the status words of section 6. They are verified by design review and by the surface comparison of section 11. For the prototype, a check of the rendered screens reports a status word that is shown with the negative state.
- The project values in `ws-ui.config.json` (SAPUI5 version, theme identifier, app identifiers, routing targets, glossary) are placeholders until the customer's values are known.
- Version 1.4.0 of the package carries this catalogue. It was run on the command line and in its self-tests. The VS Code settings follow the documentation of the extensions and still need a first run in the project's editor set-up.

## 11. Verification beyond lint

| Method | When | Who | What is checked |
|---|---|---|---|
| Design review | Before a screen or a content template is built, and again before release | UX designer; product owner for wording | Floorplan, separation of results and AI text, status words and their semantic states, equal weight of the two ways at a decision, content and order of fields, UI text in both languages, completeness of the markers |
| Accessibility test | Every release (UI-GOV-04) | Tester with accessibility training | Automated scan of each own screen; manual pass with keyboard only and with a screen reader; zoom to 200 %; high-contrast themes; the warning in the requisition, a card and a drafted reply read with a screen reader |
| Theme and device test | Every release | Tester | Customer theme, Morning Horizon, Evening Horizon, both high-contrast themes; desktop and tablet; compact and cozy; the card in Teams and Outlook in light, dark and high-contrast mode |
| Behaviour test | Every release | Tester | A gap warns and does not block; a check that did not run is stated and never shown as ready; a justification is not shown as an exception; a proposal is not active before it is decided; a decision needs a reason, and a confirmation a review date; nothing is sent without the user; the surfaces stay usable with AI switched off |
| Surface comparison | Every release that changes fields, texts or status | Tester | The same case shows the same status, the same requirements, the same rule version and the same field names in the readiness view, the requisition, the card, the decision screen and, later, the assistant |
| Standard app regression | Every release and every upgrade of SAP S/4HANA | Tester | The requisition works as before with the enhancement active and with it switched off |

A screen or content template is done when the lint set reports no errors for the code behind it, the design review has signed it off, and the tests of the release have passed.

## 12. Governance

| Topic | Rule |
|---|---|
| Owner of this document | The UX lead of the project. Changes are agreed with the person at the customer who owns the corporate theme and the SAP Fiori standards (to be named). |
| Design tools | Screens are designed with the SAP Fiori for Web UI kit and the SAP AI Web UI kit, with the customer's theme applied (UI-GOV-01). |
| Design review gate | No screen and no content template goes into build without a reviewed design. |
| Status words | Owned by the *Solution Architecture*. A new or changed word is changed there first, then in section 6 and in the translation source. |
| Deviation register | One list for the project. Each entry has an identifier, the requirement, the screen, the reason, the approver and a date for re-examination. A deviation from a MUST requirement needs approval by the UX lead and by that person at the customer. |
| Change of the catalogue | A change is made in `requirements.json` first. The document tables, the rules and the self-test follow from it. A new rule comes with a conforming and a non-conforming example. |
| Upgrade of SAPUI5 or of the guideline version | Re-run the lint set and the tests on the new version; review the experimental AI web components, whose interfaces can change between versions. |

## 13. Assumptions and checks

### 13.1 Assumptions

| No. | Assumption | If it does not hold |
|---|---|---|
| U1 | SAPUI5 1.136 or a later long-term maintenance version is available in the launchpad of the customer's SAP S/4HANA. | Pin the version the customer can run; re-check the AI patterns available in that version. |
| U2 | The customer's theme is built with the UI theme designer on the Horizon base theme. Its identifier will be provided. | A theme on an older base excludes the AI web components and needs its own contrast check. |
| U3 | The customer's theme meets the contrast requirements of WCAG 2.2 AA. | Contrast defects are raised with the owner of the theme; the solution cannot correct them. |
| U4 | Withdrawn with UI-CNV-01 and UI-CNV-02. It concerned the layout of an assistant pane. | |
| U5 | The requisition, Teams, Outlook and the customer's assistant render content with their own components. The project controls content and order, not appearance. | None; the catalogue is written for this case. |
| U6 | The app identifiers and routing target names in section 8 are placeholders. | Set the real names in `ws-ui.config.json`. |
| U7 | A shared glossary in German and English will be agreed with the customer, following the terms of their SAP Ariba, SAP S/4HANA and qualification workbook. It includes the German status words of section 6. | UI-CON-01 and UI-STA-06 are checked against the proposal of this document until the glossary exists. |
| U8 | Users work on desktop and tablet. Phones are not in scope. Cards will be read on phones as well, so the decision screen is the first candidate if phones are added. | Add phone to UI-FLP-04 and to the tests. |
| U9 | German and English are the only languages. | Add the language to UI-TXT-02 and to the lint configuration. |
| U10 | The UI code is written in JavaScript. | For TypeScript, add the TypeScript parser to the lint configuration and test the JavaScript rules on it. |
| U11 | Purchasers work on requisitions in an SAP Fiori app or in the classic transaction. In both, a warning message can be shown. | Without a reliable message, the second control needs another form; see check C2. |
| U12 | The enhancement of the requisition is not SAPUI5 code that the lint set can read. | None; its requirements are verified by review and test. |
| U13 | The channel in which the functions receive the card is decided before design. | The card is designed for the fields of section 9.5 and adapted to the channel later. |
| U14 | The customer provides a launchpad for apps on SAP BTP, for example SAP Build Work Zone, in which the decision screen and the rule review screen run and receive the customer's theme. | The two screens run as single pages and load the customer's theme by configuration. UI-FND-03 is then recorded as a deviation for them. |

### 13.2 Checks before design is final

The references are to the feasibility checks of the *Solution Architecture*.

| No. | Check | Affects | Architecture check |
|---|---|---|---|
| C1 | Which SAPUI5 version the launchpad of the customer's SAP S/4HANA runs, and which long-term maintenance version can be pinned | UI-FND-02 | |
| C2 | A warning from the requisition enhancement is displayed reliably, in the app and in the transaction, and does not prevent saving | UI-STA-04 | F2 |
| C3 | The requisition the purchasers use can take the justification and offer the link to the readiness view | UI-FND-07, UI-CNV-11 | F6 |
| C4 | The local AI notice is available as a control in the pinned version, or is built once as a project control | UI-AI-01 | |
| C5 | A draft can be placed in the mailbox as a reply, with the agent's note kept apart from the reply text | UI-CNV-09 | F9 |
| C6 | The AI web components render correctly with the customer's theme, if they are used | UI-CNV-07 | |
| C7 | The lint set runs in the customer's or the project's pipeline and editor set-up | UI-GOV-03 | |
| C8 | The card renders in Teams and in Outlook, on desktop and phone, in light, dark and high-contrast mode, and its link opens the decision screen on the request | UI-CNV-10 | F12 |
| C9 | The readiness view runs inside the launchpad of SAP S/4HANA and takes the customer's theme from it | UI-FND-03, UI-THM-01 | F11 |
| C10 | The decision screen and the rule review screen run in a launchpad on SAP BTP with the same theme and sign-on | UI-FND-03, UI-THM-01 | F15, for the sign-on |

## 14. References

- SAP: [SAP Fiori for Web design guidelines](https://www.sap.com/design-system/fiori-design-web/)
- SAP: [SAP Fiori for Web, guideline versions](https://www.sap.com/design-system/fiori-design-web/v1-145/discover/versioning)
- SAP: [Using semantic and industry-specific colours](https://www.sap.com/design-system/fiori-design-web/v1-136/foundations/best-practices/ui-elements/how-to-use-semantic-colors)
- SAP: [Value states](https://www.sap.com/design-system/fiori-design-web/v1-136/foundations/interaction/states/interaction-foundations-value-states)
- SAP: [AI notice base concept](https://www.sap.com/design-system/fiori-design-web/v1-136/foundations/best-practices/global-patterns/ai-notice-base-concept)
- SAP: [Explainable AI, building explanations](https://www.sap.com/design-system/fiori-design-web/v1-145/foundations/ai-and-joule-design/guidelines/explainable-ai-building-explanations)
- SAP: [Accessibility in SAP Fiori](https://www.sap.com/design-system/fiori-design-web/v1-139/discover/sap-design-system/product-standards/accessibility-in-sap-fiori)
- SAP: [Design standard for accessibility](https://www.sap.com/design-system/btp/foundations/design-standards/accessibility/usage)
- SAP: [SAPUI5 versions and maintenance status](https://ui5.sap.com/versionoverview.html)
- UI5: [UI5 Web Components for AI](https://www.npmjs.com/package/@ui5/webcomponents-ai)
- UI5: [UI5 linter](https://www.npmjs.com/package/@ui5/linter)
- Microsoft Learn: [Universal Action Model for Adaptive Cards](https://learn.microsoft.com/en-us/adaptive-cards/authoring-cards/universal-action-model)
- Microsoft Learn: [Work with Universal Actions for Adaptive Cards in Teams](https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/cards/universal-actions-for-adaptive-cards/work-with-universal-actions-for-adaptive-cards)
- Microsoft Learn: [Designing Outlook actionable message cards with the Adaptive Card format](https://learn.microsoft.com/en-gb/outlook/actionable-messages/adaptive-card)
- W3C: [Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)
- ETSI: EN 301 549, Accessibility requirements for ICT products and services
- ESLint: [Configuration files](https://eslint.org/docs/latest/use/configure/configuration-files)
- Stylelint: [Rules](https://stylelint.io/user-guide/rules)
- Anthropic: [Claude Code hooks guide](https://code.claude.com/docs/en/hooks-guide)
