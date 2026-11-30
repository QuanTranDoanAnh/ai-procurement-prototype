// Shared helpers: configuration, text parser for non-JavaScript files, XML scanner, properties reader.
import fs from "node:fs";
import path from "node:path";

export const DEFAULTS = {
  minUI5Version: "1.136.0",
  locales: ["en", "de"],
  i18nBase: "webapp/i18n/i18n.properties",
  classPrefix: "ws",
  allowedThemes: ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"],
  customerTheme: "",
  feTemplates: {},
  apps: {},
  requireFlexibleColumnLayout: true,
  aiActionKeyPrefix: "aiAction",
  aiLabelForbiddenWords: ["AI", "KI"],
  terminology: { vendor: "supplier", Kreditor: "Lieferant" },
  confirmComponentPattern: "ActionConfirmation",
  aiWebcWrapperPath: "control/ai/",
};

export function cfg(context) {
  return { ...DEFAULTS, ...(context.settings?.wsUi ?? {}) };
}

// ESLint parser for files that are not JavaScript. It returns an empty program;
// the rules read the raw text and report positions themselves.
// Comment syntaxes per file type, so that "eslint-disable" comments work in these files too.
const COMMENT_PATTERNS = [
  [/\.(xml|html)$/i, /<!--([\s\S]*?)-->/g],
  [/\.properties$/i, /^[ \t]*#(.*)$/gm],
  [/\.cds$/i, /\/\*([\s\S]*?)\*\/|\/\/(.*)$/gm],
];

export const textParser = {
  meta: { name: "ws-ui-text-parser", version: "1.0.0" },
  parseForESLint(text, options = {}) {
    const lineStarts = [0];
    for (let i = 0; i < text.length; i++) if (text[i] === "\n") lineStarts.push(i + 1);
    const locOf = (index) => {
      let lo = 0, hi = lineStarts.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lineStarts[mid] <= index) lo = mid; else hi = mid - 1; }
      return { line: lo + 1, column: index - lineStarts[lo] };
    };
    const comments = [];
    const pattern = COMMENT_PATTERNS.find(([ext]) => ext.test(options.filePath ?? ""))?.[1];
    if (pattern) {
      for (const m of text.matchAll(pattern)) {
        const value = m[1] ?? m[2] ?? "";
        if (!/eslint-/.test(value)) continue;
        const range = [m.index, m.index + m[0].length];
        comments.push({ type: "Block", value, range, loc: { start: locOf(range[0]), end: locOf(range[1]) } });
      }
    }
    const ast = {
      type: "Program", sourceType: "module", body: [], tokens: [], comments,
      range: [0, text.length],
      loc: { start: { line: 1, column: 0 }, end: locOf(text.length) },
    };
    return { ast, visitorKeys: { Program: [] }, scopeManager: null, services: {} };
  },
};

export function reportAt(context, index, length, message) {
  const sc = context.sourceCode;
  const max = sc.text.length;
  const start = sc.getLocFromIndex(Math.max(0, Math.min(index, max)));
  const end = sc.getLocFromIndex(Math.max(0, Math.min(index + Math.max(length, 1), max)));
  context.report({ loc: { start, end }, message });
}

export function textRule(description, requirements, check) {
  return {
    meta: { type: "problem", schema: [], docs: { description, requirements } },
    create(context) {
      return { Program() { check(context, context.sourceCode.text, cfg(context)); } };
    },
  };
}

// Tolerant XML scanner for UI5 views and fragments. Keeps offsets for elements and attributes.
export function parseXml(text) {
  const root = { tag: "#root", local: "#root", attrs: {}, attrPos: {}, children: [], parent: null, start: 0 };
  const all = [];
  let cur = root;
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/([\w:.\-]+)\s*>|<([\w:.\-]+)((?:\s+[\w:.\-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1]) { if (cur.parent) cur = cur.parent; continue; }
    if (!m[2]) continue;
    const el = { tag: m[2], local: m[2].split(":").pop(), attrs: {}, attrPos: {}, children: [], parent: cur, start: m.index };
    const base = m.index + 1 + m[2].length;
    const are = /([\w:.\-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let a;
    while ((a = are.exec(m[3]))) {
      el.attrs[a[1]] = a[2] ?? a[3];
      el.attrPos[a[1]] = base + a.index;
    }
    cur.children.push(el);
    all.push(el);
    if (!m[4]) cur = el;
  }
  return { root, all };
}

export const ancestors = (el) => { const out = []; for (let p = el.parent; p && p.tag !== "#root"; p = p.parent) out.push(p); return out; };
export const descendants = (el) => el.children.flatMap((c) => [c, ...descendants(c)]);
export const marker = (el, name) => Object.entries(el.attrs).some(([k, v]) => k.split(":").pop() === name && v === "true");
export function namespaceOf(el) {
  const prefix = el.tag.includes(":") ? el.tag.split(":")[0] : "";
  const key = prefix ? `xmlns:${prefix}` : "xmlns";
  for (let p = el; p && p.tag !== "#root"; p = p.parent) if (p.attrs[key]) return p.attrs[key];
  return "";
}

// .properties reader that keeps the line number and the preceding comment of each key.
export function parseProperties(text) {
  const entries = [];
  let offset = 0, lastComment = "";
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (t.startsWith("#") || t.startsWith("!")) lastComment = t;
    else if (t === "") lastComment = "";
    else {
      const m = /^\s*([^=:\s]+)\s*[=:]\s*(.*)$/.exec(line);
      if (m) entries.push({ key: m[1], value: m[2], index: offset + line.indexOf(m[1]), comment: lastComment });
      lastComment = "";
    }
    offset += line.length + 1;
  }
  return entries;
}

export function readPropertiesFile(file) {
  try { return parseProperties(fs.readFileSync(file, "utf8")); } catch { return null; }
}

export function compareVersions(a, b) {
  const pa = String(a).split(".").map(Number), pb = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
}

export const hasLetters = (s) => /\p{L}{2,}/u.test(s);
export const projectPath = (context, rel) => path.resolve(context.cwd ?? process.cwd(), rel);
