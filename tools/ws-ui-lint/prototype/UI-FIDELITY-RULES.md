# Prototype UI fidelity rules

These rules apply to the interactive prototype for the Supplier Onboarding and Qualification Assistant (WP1) and the Supplier Inquiry Pre-Filter and Auto-Response Assistant (WP2). Their purpose is one thing: a person who knows SAP S/4HANA must take the prototype for a real SAP app at first sight.

The prototype has six apps: Supplier Qualification Readiness, SAP Ariba SLP (simulated), Notifications (simulated), Purchase Requisitions (simulated), Qualification Rules and Supplier Mailbox (simulated). `docs/brief/PROTOTYPE-BRIEF.md` describes them.

They add to the document *UI Design Standards and Requirements* (requirements `UI-…`) and to the lint set. Where a rule here is stricter, the rule here applies to the prototype.

The rules have the identifiers `PF-01` to `PF-25`. Four of them are withdrawn and keep their numbers. The runtime checks have the identifiers `PF-C01` to `PF-C16` and are run by `prototype/fidelity-check.mjs`.

Version 3 of these rules follows version 3 of the prototype brief. Against version 2: the assistant pane is gone (PF-13, PF-14, PF-15 and PF-17 withdrawn), PF-23 to PF-25 and the check PF-C16 are new, and the rules name the new screens.

## 1. Why a prototype looks real or fake

A prototype looks real when SAP's own code draws the screen. It looks fake when someone imitates SAP's look with their own HTML and CSS. Every rule in section 2 follows from this: generate the screens with SAP Fiori elements, let the theme set every colour and font, and keep hand-written UI to the few places where no standard exists.

The second cause of a fake look is the content: empty tables, placeholder text, buttons that do nothing. Section 5 covers that.

## 2. Build rules

| ID | Rule | Checked by |
|---|---|---|
| PF-01 | Run every screen inside the launchpad sandbox with the theme `sap_horizon`. Never open a screen as a standalone page, in a demo or in a check. | PF-C01, PF-C04 |
| PF-02 | Generate every list and every page with SAP Fiori elements from CDS annotations: the supplier list, the readiness page and the requirement detail; the simulated supplier page of SAP Ariba SLP; the notification list and the decision page; the requisition list and page; the rule version list and page and the proposal detail; the open item list; the message list and page. Do not rebuild a list report or an object page by hand. Use the SAP Fiori MCP server for generation where it is available. | PF-C05, lint `manifest-fe-templates` |
| PF-03 | Write custom UI only for the AI notice, the action confirmation of the exception request and, if annotations cannot place them, the warning in the requisition and the line that says where a result comes from. Add it as a custom section, custom header facet or fragment of SAP Fiori elements. At most six project control types appear on one screen. | PF-C06 |
| PF-04 | Use only controls of the SAPUI5 libraries. No HTML elements in views, no `sap.ui.core.HTML`, no third-party UI library, CSS framework, web font or icon set. | PF-C06, PF-C09 |
| PF-05 | Put no appearance into code. No inline styles. Custom CSS only for layout that standard controls and the SAP spacing classes cannot give, at most 80 declarations in total, with theme parameters only. Use the SAP margin and padding classes (`sapUi…Margin…`) for spacing. | PF-C07, PF-C08, PF-C13, Stylelint |
| PF-06 | Take font, colours and icons from the theme: the font "72", icons from `sap-icon://`, status through the semantic states of the controls. No emoji. | PF-C02, PF-C08, PF-C10 |
| PF-07 | Use compact density on desktop. Each screen works at 1440 × 900 and at 1024 × 768 without horizontal scrolling. | PF-C03, PF-C11 |

## 3. Work area: what makes it look like SAP S/4HANA

| ID | Rule | Checked by |
|---|---|---|
| PF-08 | List report: a filter bar with at least four filters, among them the status of the list; variant management visible; a table title with the number of entries; a status column with semantic state and text; row navigation to the detail page. A read-only list without a detail page has no row navigation; each of its rows then names its object, so that it can be found in its own app. | Visual review |
| PF-09 | Object page. Readiness: the supplier as title and its number as subtitle; header facets with operating company, country and the number of product groups that are ready; one status per product group; the requirement table; below it, where the result comes from; the requirement detail in the next column of the flexible column layout. Requisition: the requisition number as title; header facets with supplier, value, the status and the existing status display; the warning above the content. Decision: the request in the order of fields that the UI design standards fix; the three decisions in the footer bar. Rule version: the tabs of the workbook with their review state; the proposal detail in the next column. Message: the message as received, the agent's note and the draft, each in its own section. | PF-C05, visual review |
| PF-10 | At most one emphasized action per toolbar, footer or dialog. All others are standard or transparent buttons. | PF-C15, lint `xml-single-emphasized` |
| PF-11 | Use the standard feedback of SAP Fiori: message toast after success, message box for decisions, message strip for information, illustrated message for empty states, busy indicator while waiting. | Visual review, lint `no-alert` |
| PF-12 | Keep rule results and AI content apart, as the standards require. A result says "Determined by rule" with the rule version and the time of the data, and carries no AI notice. The next action offered for a requirement carries none either. Explanations, drafted justifications, proposed rule conditions, classifications and drafted replies carry the AI notice with the AI icon. Each requirement that is not covered states its reason in words. | Lint `xml-ai-notice`, `xml-ai-button`, `xml-status-text`; visual review |

## 4. Status, decisions and simulated hosts

The assistant pane of version 2 is withdrawn: the solution has no assistant of its own. The rules PF-13, PF-14, PF-15 and PF-17 are withdrawn with it. The check PF-C14 stays in the script; it runs only for a screen that declares a conversation, and no screen of the prototype does.

| ID | Rule | Checked by |
|---|---|---|
| PF-13 | Withdrawn in version 3 (position of the assistant pane). | |
| PF-14 | Withdrawn in version 3 (parts of the assistant pane). | |
| PF-15 | Withdrawn in version 3 (cards of the assistant pane). | |
| PF-16 | No screen imitates another product. The simulated pages of SAP Ariba SLP, the simulated card of Teams or Outlook and the simulated mailbox are built with SAP Fiori controls and carry "(simulated)" in their title. No logo, colour or layout of SAP Ariba, Teams, Outlook, Copilot, Microsoft or Joule. The products are named in plain words only. | Visual review |
| PF-17 | Withdrawn in version 3 (timing of the assistant pane). See PF-25. | |
| PF-23 | Use only the status words of the UI design standards, section 6, each with its one semantic state: positive for "Ready", "Complete" and "Exception confirmed"; critical for "Gap", "Exception pending", "In progress", "Missing" and "Expired"; neutral for "Not checked" and "Not determined". The negative state is used only for a rejected request and for a technical error. One status per product group; never one status for the supplier as a whole. | PF-C16, visual review |
| PF-24 | Where a person chooses between two ways, both have equal weight and none is emphasized: sending the questionnaire or requesting an exception; Confirm, Reject and Return on the decision page; Accept, Correct and Reject for a proposal. | Visual review |
| PF-25 | Where the user asks for an AI text, such as the draft of a justification, a working state is visible for 0.6 to 1.5 seconds before the prepared text appears. Nothing waits longer than 2 seconds. | Visual review |

## 5. Content and behaviour

| ID | Rule | Checked by |
|---|---|---|
| PF-18 | Use data a German customer would recognise: company names with legal form, six-digit supplier numbers, eight-digit requisition numbers, product groups and questionnaires a purchaser knows, rules with their tab and row, e-mails that read like a supplier wrote them, dates within the last 90 days, a mix of all states. Volumes follow `docs/brief/DATA-SPEC.md`. No placeholder text. | PF-C10, visual review |
| PF-19 | No dead ends. Every visible button, link and tab does something, or it is not shown. State survives navigation. One command resets the data. | Demo run |
| PF-20 | German and English are complete. `sap-language=de` switches every text, including the status words, the prepared explanations and the reply template. An e-mail of a supplier and a comment of the workbook stay in the language they were written in. | Lint `i18n-locale-parity`, demo run |
| PF-21 | The note "Prototype with illustrative data" appears once per app, in the subtitle of the launchpad tile. Simulated systems are named as simulated where a result is shown, for example "Sent (simulated)" or "Open supplier in SAP Ariba SLP (simulated)". | Visual review |
| PF-22 | No failed requests, no console errors caused by the app, no technical values such as `undefined` or an untranslated key on the screen. | PF-C10, PF-C12 |

## 6. Runtime checks

`fidelity-check.mjs` opens each screen listed in `ui-fidelity.config.json` in a browser, at each viewport, and reports findings with the check identifier.

| Check | What it verifies on the rendered screen |
|---|---|
| PF-C01 | The active theme is a Horizon theme |
| PF-C02 | Every visible text uses the theme font |
| PF-C03 | The content density class is set |
| PF-C04 | The launchpad shell bar is visible |
| PF-C05 | The elements of the expected floorplan are present; the screen opens and the steps to reach it work |
| PF-C06 | Only controls of allowed libraries; no hand-written HTML; number of project control types |
| PF-C07 | No inline style that sets colour, font, radius or shadow outside SAP controls |
| PF-C08 | Colours and font sizes of custom classes are values of the theme |
| PF-C09 | No style, script or font from another host |
| PF-C10 | No placeholder text, emoji, unresolved binding or technical value in visible text; the screen is not empty |
| PF-C11 | No horizontal scrolling |
| PF-C12 | No failed requests (error); console errors (warning) |
| PF-C13 | Custom CSS within the budget |
| PF-C14 | Not used in version 3. For a screen that declares a conversation: pane on the right, prompt input at the bottom, a card and an AI notice present |
| PF-C15 | At most one emphasized button per bar |
| PF-C16 | No status word that means "not covered" or "unknown" is shown in an object status with the negative state. The words are checked in English and German |

PF-C16 finds the typical case: an object status. It does not see a status written into a plain text, and it cannot tell whether the right word is used. The visual review covers that.

The check also saves one screenshot per screen and viewport in `ui-fidelity/shots/`. They are the input for the visual review.

Each screen runs once per viewport against the same running service. A screen whose steps leave a draft open, for example a save that is answered with a warning, names that draft under `discardDrafts`:

```json
{ "name": "requisition-justification", "discardDrafts": ["/odata/v4/<service>/<Entity>(<key>,IsActiveEntity=false)"], "steps": [] }
```

The check deletes each named draft through the service, with the user of the screen, before the screen opens and again after its screenshot. A draft that does not exist is not a finding. The path is written unencoded and must address `IsActiveEntity=false`; any other path stops the check. The steps of such a screen always start from the saved object.

## 7. Check sequence

Run the checks in this order. A later step starts only when the earlier one is clean.

| Step | When | Command or action | Passed when |
|---|---|---|---|
| 1. Lint on edit | After every file change | Automatic through the hook | No finding is returned |
| 2. Full lint | Before a slice is reported as finished | `npm run lint:all` | 0 errors |
| 3. Runtime check | With the prototype running, after step 2 | `npm run ui:check` | 0 errors in every screen and viewport |
| 4. Visual review | After step 3 | Follow `prototype/VISUAL-REVIEW.md` with the new screenshots and the reference images | Every line of the checklist is answered; every "no" is fixed and steps 2 and 3 are run again |
| 5. Human review | After step 4 | Hand over the screenshots, `ui-fidelity/report.json` and the filled checklist | The reviewer accepts the slice |

A slice is finished only after step 5. "It looks fine" without the filled checklist of step 4 is not a result.

## 8. What is not allowed to make a check pass

- Do not disable a lint rule or remove a screen, viewport or check from `ui-fidelity.config.json`. If a check is wrong for a case, stop and report it.
- Do not raise a budget or a limit in the configuration, and do not change the list of status words.
- Do not hide an element to silence a finding. Fix the cause.
- Do not use `discardDrafts` for anything but a draft that the steps of that same screen leave open, and do not change the behaviour of the app so that a check finds the data it expects.
- Do not replace a generated SAP Fiori elements screen with a hand-built one because an annotation is hard to get right. Report the difficulty.

## 9. Reference images

The visual review compares against images in `docs/reference/`. The project owner provides them:

| File | Content | Source |
|---|---|---|
| `fiori-list-report.png` | A list report of an SAP S/4HANA app in Horizon | The customer's or a demo system, or the SAP Fiori design guidelines |
| `fiori-object-page.png` | An object page with header facets and flexible column layout | Same |
| `wireframe-*.png` | The screen sketches of the document *User Journeys*: readiness view, requisition with warning, exception request on the decision screen, rule review, inquiry with draft | Screenshots from the HTML version of that document |

The references show structure, density and proportions. They are not to be copied pixel by pixel, and no SAP logo is taken from them.
