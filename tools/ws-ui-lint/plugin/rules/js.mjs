// Rules for JavaScript and TypeScript code of the UI (controllers, extensions, custom controls).
import { cfg, hasLetters } from "../lib/core.mjs";

const rule = (description, requirements, create) => ({ meta: { type: "problem", schema: [], docs: { description, requirements } }, create });
const normalise = (file) => file.replace(/\\/g, "/");
const literalText = (node) => {
  if (!node) return null;
  if (node.type === "Literal" && typeof node.value === "string") return node.value;
  if (node.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return null;
};
const propName = (callee) => (callee.type === "MemberExpression" && !callee.computed ? callee.property.name : null);
const objName = (callee) => (callee.type === "MemberExpression" && callee.object.type === "Identifier" ? callee.object.name : null);

const MESSAGE_APIS = { MessageToast: ["show"], MessageBox: ["show", "alert", "confirm", "error", "information", "warning", "success"] };
const TEXT_SETTERS = ["setText", "setTitle", "setTooltip", "setPlaceholder", "setLabel", "setHeaderText", "setNoDataText"];
const TEXT_PROPS = ["text", "title", "label", "placeholder", "tooltip", "headerText", "noDataText"];
const DOM_CALLS = ["getElementById", "querySelector", "querySelectorAll", "createElement", "getElementsByClassName"];
const FORMAT_CALLS = ["toLocaleDateString", "toLocaleTimeString", "toLocaleString"];
const isExternal = (s) => typeof s === "string" && /^(https?:)?\/\//i.test(s);

export default {
  "js-no-hardcoded-ui-text": rule("User-facing texts in code come from the i18n model.", ["UI-TXT-01"], (context) => {
    const check = (node, where) => { const t = literalText(node); if (t !== null && hasLetters(t)) context.report({ node, message: `Hard-coded text in ${where}. Read it from the i18n resource bundle.` }); };
    return {
      CallExpression(node) {
        const o = objName(node.callee), p = propName(node.callee);
        if (o && MESSAGE_APIS[o]?.includes(p)) check(node.arguments[0], `${o}.${p}`);
        else if (p && TEXT_SETTERS.includes(p)) check(node.arguments[0], p);
      },
      NewExpression(node) {
        for (const arg of node.arguments) {
          if (arg.type !== "ObjectExpression") continue;
          for (const prop of arg.properties) {
            if (prop.type === "Property" && !prop.computed && TEXT_PROPS.includes(prop.key.name ?? prop.key.value)) check(prop.value, `control setting "${prop.key.name ?? prop.key.value}"`);
          }
        }
      },
    };
  }),

  "js-style-class-prefix": rule("Custom CSS classes added in code use the project prefix.", ["UI-THM-06"], (context) => ({
    CallExpression(node) {
      if (!["addStyleClass", "toggleStyleClass"].includes(propName(node.callee))) return;
      const t = literalText(node.arguments[0]);
      if (t === null) return;
      const prefix = cfg(context).classPrefix;
      for (const cls of t.split(/\s+/).filter(Boolean)) {
        if (!cls.startsWith("sapUi") && !cls.startsWith(prefix)) context.report({ node: node.arguments[0], message: `CSS class "${cls}" must start with "${prefix}" or be an SAP spacing class (sapUi…).` });
      }
    },
  })),

  "js-no-external-calls": rule("The UI calls only its own service, never another system directly.", ["UI-FND-05"], (context) => ({
    CallExpression(node) {
      const callee = node.callee;
      const name = callee.type === "Identifier" ? callee.name : propName(callee);
      if (!["fetch", "ajax", "get", "post", "getJSON"].includes(name)) return;
      if (name !== "fetch" && !["jQuery", "$", "axios"].includes(objName(callee))) return;
      const first = node.arguments[0];
      let url = literalText(first);
      if (url === null && first?.type === "ObjectExpression") {
        const p = first.properties.find((x) => x.type === "Property" && (x.key.name ?? x.key.value) === "url");
        url = p ? literalText(p.value) : null;
      }
      if (isExternal(url)) context.report({ node: first, message: "The UI must not call other systems directly. Call the Workspace service; integration runs on the server through SAP Integration Suite." });
    },
    NewExpression(node) {
      if (node.callee.type === "Identifier" && node.callee.name === "XMLHttpRequest") context.report({ node, message: "Do not use XMLHttpRequest. Use the OData model of the Workspace service." });
    },
  })),

  "js-no-dom-manipulation": rule("Code does not manipulate the DOM directly.", ["UI-A11Y-09"], (context) => ({
    CallExpression(node) {
      const callee = node.callee;
      if (objName(callee) === "document" && DOM_CALLS.includes(propName(callee))) context.report({ node, message: "Direct DOM access bypasses UI5 controls, theming and accessibility. Use control APIs." });
      if (callee.type === "Identifier" && ["$", "jQuery"].includes(callee.name)) context.report({ node, message: "Do not select DOM elements with jQuery. Use control APIs." });
    },
    AssignmentExpression(node) {
      const left = node.left;
      if (left.type === "MemberExpression" && !left.computed && ["innerHTML", "outerHTML"].includes(left.property.name)) context.report({ node, message: "Do not write HTML into the DOM. Supplier and AI content must be rendered as plain text by controls." });
    },
  })),

  "js-confirm-action-location": rule("A confirmed action is executed only from the action confirmation component.", ["UI-CNV-05"], (context) => {
    const allowed = normalise(context.filename).includes(cfg(context).confirmComponentPattern);
    return {
      CallExpression(node) {
        const name = node.callee.type === "Identifier" ? node.callee.name : propName(node.callee);
        if (name === "confirmAction" && !allowed) context.report({ node, message: `confirmAction may only be called from the ${cfg(context).confirmComponentPattern} component, after the user pressed Confirm.` });
      },
    };
  }),

  "js-ai-webc-wrapper": rule("Experimental AI web components are used only through the project's wrapper controls.", ["UI-CNV-07"], (context) => {
    const allowed = normalise(context.filename).includes(cfg(context).aiWebcWrapperPath);
    const flag = (node, source) => { if (!allowed && typeof source === "string" && source.startsWith("@ui5/webcomponents-ai")) context.report({ node, message: `Import AI web components only inside ${cfg(context).aiWebcWrapperPath}. Other code uses the wrapper controls.` }); };
    return {
      ImportDeclaration(node) { flag(node, node.source.value); },
      ImportExpression(node) { flag(node, literalText(node.source)); },
      CallExpression(node) {
        const full = node.callee.type === "MemberExpression" ? context.sourceCode.getText(node.callee) : "";
        if (!["sap.ui.define", "sap.ui.require"].includes(full)) return;
        const deps = node.arguments.find((a) => a.type === "ArrayExpression");
        for (const d of deps?.elements ?? []) flag(d, literalText(d));
      },
    };
  }),

  "js-no-manual-format": rule("Dates, numbers and amounts are formatted by UI5 formatters for the user's locale.", ["UI-CON-04"], (context) => ({
    CallExpression(node) {
      const p = propName(node.callee);
      if (FORMAT_CALLS.includes(p)) context.report({ node, message: `Do not format values with ${p}. Use sap/ui/core/format (DateFormat, NumberFormat) or model types.` });
    },
  })),
};
