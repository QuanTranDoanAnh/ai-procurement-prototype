# Prototype UI fidelity rules

These rules apply to the interactive prototype for supplier qualification readiness (WP1) and the supplier inquiry assistant (WP2). Their purpose is one thing: a person who knows SAP S/4HANA and Joule must take the prototype for a real SAP app at first sight.

The prototype has four apps: Purchase Orders (simulated), My Inbox (simulated), Qualification Requirements and Supplier Mailbox (simulated). `docs/brief/PROTOTYPE-BRIEF.md` describes them.

They add to the document *UI Design Standards and Requirements* (requirements `UI-…`) and to the lint set. Where a rule here is stricter, the rule here applies to the prototype.

The rules have the identifiers `PF-01` to `PF-22`. The runtime checks have the identifiers `PF-C01` to `PF-C15` and are run by `prototype/fidelity-check.mjs`.

## 1. Why a prototype looks real or fake

A prototype looks real when SAP's own code draws the screen. It looks fake when someone imitates SAP's look with their own HTML and CSS. Every rule in section 2 follows from this: generate the screens with SAP Fiori elements, let the theme set every colour and font, and keep hand-written UI to the few places where no standard exists.

The second cause of a fake look is the content: empty tables, placeholder text, buttons that do nothing. Section 5 covers that.

## 2. Build rules

| ID | Rule | Checked by |
|---|---|---|
| PF-01 | Run every screen inside the launchpad sandbox with the theme `sap_horizon`. Never open a screen as a standalone page, in a demo or in a check. | PF-C01, PF-C04 |
| PF-02 | Generate every list and every page with SAP Fiori elements from CDS annotations: the purchase order list and page, the requirement detail, the exception task list and page, the qualification rule list and page, the message list and page. Do not rebuild a list report or an object page by hand. Use the SAP Fiori MCP server for generation where it is available. | PF-C05, lint `manifest-fe-templates` |
| PF-03 | Write custom UI only for the assistant pane on the purchase order, the assistant panel on the message, the action confirmation, the AI notice and, if annotations cannot place it, the warning above the purchase order. Add it as a custom section, custom header facet or fragment of SAP Fiori elements. At most six project control types appear on one screen. | PF-C06 |
| PF-04 | Use only controls of the SAPUI5 libraries. No HTML elements in views, no `sap.ui.core.HTML`, no third-party UI library, CSS framework, web font or icon set. | PF-C06, PF-C09 |
| PF-05 | Put no appearance into code. No inline styles. Custom CSS only for the layout of the assistant pane and the assistant panel, at most 80 declarations in total, with theme parameters only. Use the SAP margin and padding classes (`sapUi…Margin…`) for spacing. | PF-C07, PF-C08, PF-C13, Stylelint |
| PF-06 | Take font, colours and icons from the theme: the font "72", icons from `sap-icon://`, status through the semantic states of the controls. No emoji. | PF-C02, PF-C08, PF-C10 |
| PF-07 | Use compact density on desktop. Each screen works at 1440 × 900 and at 1024 × 768 without horizontal scrolling. | PF-C03, PF-C11 |

## 3. Work area: what makes it look like SAP S/4HANA

| ID | Rule | Checked by |
|---|---|---|
| PF-08 | List report: a filter bar with at least four filters, among them the status of the list (qualification readiness, task status, requirement type or message state); variant management visible; a table title with the number of entries; a status column with semantic state and text; row navigation. | Visual review |
| PF-09 | Object page. Purchase order: the order number as title and the supplier as subtitle; header facets with supplier, net value, qualification readiness and the existing status display; sections reachable through the anchor bar; Save in the footer bar while editing; the requirement detail in the next column of the flexible column layout. Exception task: the request in the order of fields that UI-CNV-06 fixes; the two decisions in the footer bar. Message: the message as received on the left, the assistant panel on the right. | PF-C05, visual review |
| PF-10 | One emphasized action per toolbar, footer or dialog. All others are standard or transparent buttons. | PF-C15, lint `xml-single-emphasized` |
| PF-11 | Use the standard feedback of SAP Fiori: message toast after success, message box for decisions, message strip for information, illustrated message for empty states, busy indicator while waiting. | Visual review, lint `no-alert` |
| PF-12 | Keep rule results and AI content apart, as the standards require. The readiness section says "Determined by rule" with the rule version and the time of the data, and carries no AI notice. Explanations, drafted justifications, classifications and drafted replies carry the AI notice with the AI icon. Each gap states its reason in words. | Lint `xml-ai-notice`, `xml-ai-button`, `xml-status-text`; visual review |

## 4. Assistant pane and assistant panel

The assistant pane on the purchase order follows the Conversations layout of Joule Work: the work content in the focus area, the conversation in a pane on the right. It does not use the Joule Work theme, the Joule name or the Joule logo.

The assistant panel on a message is not a conversation. It shows what the assistant prepared for this message and has no prompt input. It sits on the right like the pane and uses the same cards and the same AI notice.

| ID | Rule | Checked by |
|---|---|---|
| PF-13 | The pane and the panel are on the right. The work content stays the larger part. The pane can be collapsed and reopened from the page header. | PF-C14 |
| PF-14 | From top to bottom the pane has: a header with the title of the conversation and the collapse action; the messages; quick prompts; the prompt input at the bottom, fully visible. From top to bottom the panel has: what the message was recognised as, with the phrases that led to it; the attachment that was read; the knowledge sources; the drafted reply with the language switch; the actions. | PF-C14, visual review |
| PF-15 | In the pane, the user's messages are aligned right, the assistant's left. Results, confirmations and warnings are cards (`sap.f.Card`) of the types insight, action and alert. Each answer of the assistant carries the AI notice and one line with source and time. | PF-C14, visual review |
| PF-16 | The assistant is called "Assistant" until a name is agreed. No Joule name, logo or colours of the Joule Work theme. The mailbox is built with SAP Fiori controls and does not imitate Outlook: no Outlook, Copilot or Microsoft name, logo, colour or layout. | Visual review |
| PF-17 | The pane behaves like a live assistant: after a prompt, a working state is visible for 0.6 to 1.5 seconds before the prepared answer appears. Nothing appears instantly and nothing waits longer than 2 seconds. | Visual review |

## 5. Content and behaviour

| ID | Rule | Checked by |
|---|---|---|
| PF-18 | Use data a German customer would recognise: company names with legal form, six-digit supplier numbers, ten-digit purchase order numbers, product groups and questionnaires a purchaser knows, e-mails that read like a supplier wrote them, dates within the last 90 days, a mix of all states. Volumes follow `docs/brief/DATA-SPEC.md`. No placeholder text. | PF-C10, visual review |
| PF-19 | No dead ends. Every visible button, link and tab does something, or it is not shown. State survives navigation. One command resets the data. | Demo run |
| PF-20 | German and English are complete. `sap-language=de` switches every text, including the prepared explanations and the reply template. An e-mail of a supplier stays in the language it was written in. | Lint `i18n-locale-parity`, demo run |
| PF-21 | The note "Prototype with illustrative data" appears once per app, in the subtitle of the launchpad tile. Simulated systems are named as simulated where a result is shown, for example "Sent (simulated)" or "Open in SAP Ariba (simulated)". | Visual review |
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
| PF-C14 | Assistant pane on the right, not wider than 45 % of the window; prompt input at the bottom and fully visible; a card and an AI notice present |
| PF-C15 | At most one emphasized button per bar |

The check also saves one screenshot per screen and viewport in `ui-fidelity/shots/`. They are the input for the visual review.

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
- Do not raise a budget or a limit in the configuration.
- Do not hide an element to silence a finding. Fix the cause.
- Do not replace a generated SAP Fiori elements screen with a hand-built one because an annotation is hard to get right. Report the difficulty.

## 9. Reference images

The visual review compares against images in `docs/reference/`. The project owner provides them before the first slice:

| File | Content | Source |
|---|---|---|
| `fiori-list-report.png` | A list report of an SAP S/4HANA app in Horizon | The customer's or a demo system, or the SAP Fiori design guidelines |
| `fiori-object-page.png` | An object page with header facets and flexible column layout | Same |
| `joule-work-conversation.png` | The Conversations view of Joule Work | SAP design system, Engagement Layer pages |
| `joule-work-cards.png` | Insight and action cards of Joule Work | Same |
| `wireframe-*.png` | The three screen sketches of the document *User Journeys*: purchase order with readiness, exception task, inquiry with draft | Project documents |

The references show structure, density and proportions. They are not to be copied pixel by pixel, and no SAP logo or Joule artwork is taken from them.
