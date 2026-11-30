# Prototype: how the UI must look and how to check it

Add this section to the project's `CLAUDE.md`, after the section on the UI design standards.

## Goal

The prototype must look like a real SAP app: the work screens like SAP S/4HANA (SAP Fiori, Horizon theme), the assistant pane like Joule Work. Read `prototype/UI-FIDELITY-RULES.md` before you write any UI. It has 22 rules (PF-01 to PF-22).

## The five rules that matter most

1. Let SAP's code draw the screen. Generate list reports and object pages with SAP Fiori elements from CDS annotations. Do not imitate them with your own views.
2. Write no HTML and almost no CSS. Standard controls only; at most 80 CSS declarations in the whole app, for the layout of the assistant pane and panel, with theme parameters.
3. Always run and check the app in the launchpad sandbox with the theme `sap_horizon`.
4. Use realistic data and leave no dead buttons.
5. Never judge the look from the code. Look at the screenshots.

## Checks before you report a slice as finished

Run them in this order and fix what they report.

1. The lint hook runs after every edit. Fix its findings at once.
2. `npm run lint:all` must end with 0 errors.
3. Start the app, then run `npm run ui:check`. It must end with 0 errors. It writes screenshots to `ui-fidelity/shots/`.
4. Do the visual review in `prototype/VISUAL-REVIEW.md`: open each screenshot and the reference images in `docs/reference/`, answer every question, fix every "no", repeat steps 2 and 3.
5. Hand over: the screenshots, `ui-fidelity/report.json` and the filled result table. Then stop and wait for the review.

When a new screen or a new state is added, add it to `ui-fidelity.config.json` with the steps to reach it, so that it is checked and photographed from then on.

## Not allowed

- Disabling a lint rule, or removing a screen, viewport or check from `ui-fidelity.config.json`.
- Raising a budget or a limit in a configuration file.
- Hiding an element to silence a finding.
- Replacing a generated SAP Fiori elements screen with a hand-built one.
- Using the Joule name, the Joule logo or the SAP logo in the app's own content, or imitating Outlook in the mailbox.

If a rule or a check seems wrong for a case, stop and report it. Do not work around it.
