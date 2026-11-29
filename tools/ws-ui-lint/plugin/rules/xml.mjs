// Rules for UI5 XML views and fragments.
import path from "node:path";
import { textRule, reportAt, parseXml, ancestors, descendants, marker, namespaceOf, hasLetters, readPropertiesFile, projectPath } from "../lib/core.mjs";

const TEXT_ATTRS = ["text", "title", "label", "placeholder", "tooltip", "headerText", "description", "intro", "noDataText", "subtitle", "valueStateText", "footerText", "titleText"];
const ICON_BUTTONS = ["Button", "ToggleButton", "OverflowToolbarButton", "MenuButton"];
const INPUTS = ["Input", "TextArea", "Select", "ComboBox", "MultiComboBox", "MultiInput", "DatePicker", "DateRangeSelection", "DateTimePicker", "TimePicker", "StepInput", "RatingIndicator", "Switch", "Slider"];
const LABEL_CONTEXT = ["FormElement", "SimpleForm", "Form", "ColumnListItem", "FilterGroupItem", "FilterField", "InputListItem"];
const LAYOUTS = ["VBox", "HBox", "FlexBox", "Panel", "Table", "Page", "ScrollContainer", "Grid", "List"];
const BUTTON_GROUPS = ["OverflowToolbar", "Toolbar", "Bar", "HBox", "FlexBox", "Dialog"];
const CONFIRM_IDS = ["actionName", "actionSystem", "actionObject", "actionActor", "actionChange", "actionEffect", "actionCancel", "actionConfirm"];

const isBinding = (v) => v.trim().startsWith("{");
const attrAt = (context, el, name, message) => reportAt(context, el.attrPos[name], name.length, message);
const tagAt = (context, el, message) => reportAt(context, el.start + 1, el.tag.length, message);

export default {
  "xml-no-hardcoded-text": textRule("User-facing texts in views come from the i18n model.", ["UI-TXT-01"], (context, text) => {
    for (const el of parseXml(text).all) {
      for (const name of TEXT_ATTRS) {
        const v = el.attrs[name];
        if (v !== undefined && !isBinding(v) && hasLetters(v)) attrAt(context, el, name, `Hard-coded text in "${name}". Bind it to the i18n model, for example {i18n>key}.`);
      }
    }
  }),

  "xml-no-inline-style": textRule("Views contain no inline styles.", ["UI-THM-05"], (context, text) => {
    for (const el of parseXml(text).all) {
      if (el.attrs.style !== undefined) attrAt(context, el, "style", "Inline style is not allowed. Use theme parameters in a CSS class with the project prefix.");
      if (el.local === "style" && namespaceOf(el).includes("xhtml")) tagAt(context, el, "Style blocks in views are not allowed.");
    }
  }),

  "xml-style-class-prefix": textRule("Custom CSS classes use the project prefix; SAP spacing classes are allowed.", ["UI-THM-06"], (context, text, c) => {
    for (const el of parseXml(text).all) {
      const v = el.attrs.class;
      if (v === undefined || isBinding(v)) continue;
      for (const cls of v.split(/\s+/).filter(Boolean)) {
        if (!cls.startsWith("sapUi") && !cls.startsWith(c.classPrefix)) attrAt(context, el, "class", `CSS class "${cls}" must start with "${c.classPrefix}" or be an SAP spacing class (sapUi…).`);
      }
    }
  }),

  "xml-icon-button-label": textRule("Icon-only buttons have a tooltip as accessible name.", ["UI-A11Y-03"], (context, text) => {
    for (const el of parseXml(text).all) {
      if (ICON_BUTTONS.includes(el.local) && el.attrs.icon && !el.attrs.text && !el.attrs.tooltip) tagAt(context, el, "Icon-only button needs a tooltip so that it has an accessible name.");
    }
  }),

  "xml-input-label": textRule("Input controls are labelled.", ["UI-A11Y-04"], (context, text) => {
    const { all } = parseXml(text);
    const labelled = new Set(all.filter((e) => e.local === "Label" && e.attrs.labelFor).map((e) => e.attrs.labelFor));
    for (const el of all) {
      if (!INPUTS.includes(el.local)) continue;
      const inContext = ancestors(el).some((a) => LABEL_CONTEXT.includes(a.local));
      if (!el.attrs.ariaLabelledBy && !(el.attrs.id && labelled.has(el.attrs.id)) && !inContext) tagAt(context, el, `${el.local} needs a label: use ariaLabelledBy, a Label with labelFor, or place it in a form element.`);
    }
  }),

  "xml-image-alt": textRule("Images state whether they are decorative or carry an alternative text.", ["UI-A11Y-05"], (context, text) => {
    for (const el of parseXml(text).all) {
      if (el.local === "Image" && !el.attrs.alt && el.attrs.decorative !== "true") tagAt(context, el, "Image needs an alt text, or decorative=\"true\" if it carries no information.");
      if (el.local === "Icon" && el.attrs.press && !el.attrs.alt && !el.attrs.tooltip) tagAt(context, el, "Interactive icon needs an alt text or tooltip.");
    }
  }),

  "xml-status-text": textRule("Status is never conveyed by colour alone.", ["UI-A11Y-06", "UI-AI-05"], (context, text) => {
    for (const el of parseXml(text).all) {
      if (el.local !== "ObjectStatus" || !el.attrs.state || el.attrs.state === "None") continue;
      if (!el.attrs.text && !(el.attrs.icon && el.attrs.tooltip)) tagAt(context, el, "ObjectStatus with a state needs a text, or an icon with a tooltip. Colour alone is not enough.");
    }
  }),

  "xml-single-emphasized": textRule("A toolbar or dialog has at most one emphasized action.", ["UI-FLP-03"], (context, text) => {
    const groups = new Map();
    for (const el of parseXml(text).all) {
      if (el.local !== "Button" || el.attrs.type !== "Emphasized") continue;
      const group = ancestors(el).find((a) => BUTTON_GROUPS.includes(a.local)) ?? el.parent;
      groups.set(group, [...(groups.get(group) ?? []), el]);
    }
    for (const buttons of groups.values()) for (const extra of buttons.slice(1)) attrAt(context, extra, "type", "Only one emphasized button is allowed per toolbar or dialog.");
  }),

  "xml-no-fixed-width": textRule("Layout containers have no fixed pixel sizes.", ["UI-FLP-05"], (context, text) => {
    for (const el of parseXml(text).all) {
      if (!LAYOUTS.includes(el.local)) continue;
      for (const name of ["width", "height"]) if (/^\d+(\.\d+)?px$/.test(el.attrs[name] ?? "")) attrAt(context, el, name, `Fixed pixel ${name} on a layout container breaks responsiveness. Use relative sizes or let the layout decide.`);
    }
  }),

  "xml-ai-notice": textRule("AI-generated content is marked with the AI notice.", ["UI-AI-01"], (context, text) => {
    const isNotice = (e) => /AINotice$/.test(e.local) || (e.local === "Fragment" && /AINotice$/.test(e.attrs.fragmentName ?? ""));
    for (const el of parseXml(text).all) {
      if (!marker(el, "aiGenerated")) continue;
      const scope = el.parent && el.parent.tag !== "#root" ? el.parent : el;
      if (!descendants(scope).some(isNotice)) tagAt(context, el, "AI-generated content needs an AI notice in the same container (control or fragment named …AINotice).");
    }
  }),

  "xml-ai-button": textRule("Buttons that trigger an AI action use the AI icon and are not emphasized.", ["UI-AI-04"], (context, text) => {
    for (const el of parseXml(text).all) {
      if (!marker(el, "aiAction")) continue;
      if (el.attrs.icon !== "sap-icon://ai") tagAt(context, el, "AI action button must use icon=\"sap-icon://ai\".");
      if (el.attrs.type === "Emphasized") attrAt(context, el, "type", "AI action button must not be emphasized.");
    }
  }),

  "xml-no-html-content": textRule("Content is never rendered as HTML; supplier text is plain text.", ["UI-AI-07"], (context, text) => {
    for (const el of parseXml(text).all) {
      if (el.local === "HTML" && namespaceOf(el) === "sap.ui.core") tagAt(context, el, "The HTML control is not allowed. Supplier and AI content must be rendered as plain text.");
      const html = el.attrs.htmlText;
      if (html !== undefined && isBinding(html) && !html.trim().startsWith("{i18n>")) attrAt(context, el, "htmlText", "htmlText may only be bound to i18n texts, never to supplier or AI content.");
      if (marker(el, "supplierContent") && !["Text", "ExpandableText"].includes(el.local)) tagAt(context, el, "Supplier content must be shown in a Text or ExpandableText control.");
    }
  }),

  "xml-action-confirmation": textRule("The action confirmation shows the complete change and has one emphasized Confirm button.", ["UI-CNV-03"], (context, text, c) => {
    if (!path.basename(context.filename).includes(c.confirmComponentPattern)) return;
    const { all } = parseXml(text);
    const byId = new Map(all.filter((e) => e.attrs.id).map((e) => [e.attrs.id, e]));
    const missing = CONFIRM_IDS.filter((id) => !byId.has(id));
    if (missing.length) reportAt(context, 0, 1, `Action confirmation is missing elements with id: ${missing.join(", ")}.`);
    const confirm = byId.get("actionConfirm");
    if (confirm && confirm.attrs.type !== "Emphasized") tagAt(context, confirm, "The Confirm button must be the emphasized action.");
    for (const el of all) if (el.local === "Button" && el.attrs.type === "Emphasized" && el.attrs.id !== "actionConfirm") attrAt(context, el, "type", "Only the Confirm button may be emphasized in the action confirmation.");
  }),

  "xml-i18n-key-exists": textRule("Every i18n key used in a view exists in the base i18n file.", ["UI-TXT-06"], (context, text, c) => {
    const entries = readPropertiesFile(projectPath(context, c.i18nBase));
    if (!entries) return;
    const keys = new Set(entries.map((e) => e.key));
    for (const m of text.matchAll(/\{i18n>([\w.\-]+)\}/g)) {
      if (!keys.has(m[1])) reportAt(context, m.index, m[0].length, `i18n key "${m[1]}" is not defined in ${c.i18nBase}.`);
    }
  }),
};
