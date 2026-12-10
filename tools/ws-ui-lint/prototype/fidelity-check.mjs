#!/usr/bin/env node
// UI fidelity check for the prototype.
// Opens each screen of the running prototype in a browser, checks that it is rendered the way an
// SAP Fiori app is rendered (theme, font, shell, floorplan, standard controls, theme colours),
// and saves a screenshot per screen for the visual review.
// Usage: node fidelity-check.mjs [--config ui-fidelity.config.json] [--screen name] [--out ui-fidelity]
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (name, fallback) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : fallback; };
const cwd = process.cwd();

const DEFAULTS = {
  baseUrl: "http://localhost:4004",
  allowedThemes: ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"],
  fontPrefix: "72",
  iconFonts: ["SAP-icons", "SAP-icons-TNT", "BusinessSuiteInAppSymbols"],
  requireShell: true,
  shellSelector: "#shell-header, .sapUshellShellHead, ui5-shellbar",
  contentRoots: ["[class*='ShellApplicationContainer' i]", "body"],
  allowedLibraries: ["sap.m", "sap.f", "sap.ui.core", "sap.ui.layout", "sap.uxap", "sap.fe", "sap.ui.mdc", "sap.ui.table", "sap.ui.unified", "sap.ui.fl", "sap.ushell", "sap.suite.ui.microchart", "sap.ui.webc", "sap.ui.comp", "sap.ui.richtexteditor"],
  projectNamespace: "ws",
  maxProjectControlTypes: 6,
  classPrefix: "ws",
  cssGlobRoot: "app",
  customCssBudget: 80,
  allowedAssetHosts: [],
  forbiddenText: ["lorem ipsum", "todo", "tbd", "test123", "asdf", "foo bar", "john doe", "max mustermann", "example.com"],
  viewports: [
    { name: "desktop", width: 1440, height: 900, density: "sapUiSizeCompact" },
    { name: "tablet", width: 1024, height: 768 },
  ],
  ignoreFailedRequests: ["fioriSandboxConfig\\.json", "_[a-z]{2}(_[A-Z]{2})?\\.properties", "favicon\\.ico"],
  settleMs: 800,
  // Loading state of SAP Fiori elements (DEF-012): the placeholders of sap.fe.placeholder and the busy indicator of a
  // control. A screen that still shows one of them after loadingTimeoutMs is reported as not loaded (PF-C05).
  loadingSelectors: ".sapFePlaceholderContainer, .sapUiLocalBusyIndicator",
  loadingTimeoutMs: 30000,
  // Words of the fixed status vocabulary that mean "not covered" or "unknown" (UI design standards, section 6).
  statusWords: ["Gap", "Missing", "In progress", "Expired", "Exception pending", "Not checked", "Not determined", "Lücke", "Fehlt", "In Bearbeitung", "Abgelaufen", "Ausnahme offen", "Nicht geprüft", "Nicht ermittelt"],
  // Mock users of the prototype service: name and password. A screen names its user with "user".
  users: {},
  defaultUser: "",
  screens: [],
};

const configPath = path.resolve(cwd, arg("config", "ui-fidelity.config.json"));
if (!fs.existsSync(configPath)) { console.error(`Config not found: ${configPath}`); process.exit(2); }
const config = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(configPath, "utf8")) };
const outDir = path.resolve(cwd, arg("out", "ui-fidelity"));
const only = arg("screen");
fs.mkdirSync(path.join(outDir, "shots"), { recursive: true });

// ---------- checks that run inside the page ----------
async function inspect(cfg, screen, viewport) {
  const out = [];
  const describe = (el) => {
    if (!el) return "";
    const id = el.id ? `#${el.id}` : "";
    const cls = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".") : "";
    return `<${el.tagName.toLowerCase()}${id}${cls}>`.slice(0, 140);
  };
  const add = (rule, severity, message, el) => out.push({ rule, severity, message, where: describe(el) });
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && s.opacity !== "0";
  };
  if (!window.sap?.ui?.require) { add("PF-C01", "error", "The page has no SAPUI5 runtime. The prototype must be a SAPUI5 app."); return out; }
  const req = (m) => new Promise((res, rej) => sap.ui.require([m], res, rej));
  const Theming = await req("sap/ui/core/Theming");
  const UI5Element = await req("sap/ui/core/Element");
  let root = document.body;
  for (const sel of cfg.contentRoots) { const el = document.querySelector(sel); if (el) { root = el; break; } }
  // The control that renders an element. Hand-written HTML is preserved by SAPUI5 under "data-sap-ui-preserve".
  const owner = (el) => {
    const host = el.closest("[data-sap-ui], [data-sap-ui-preserve]"); if (!host) return null;
    const id = host.getAttribute("data-sap-ui") || host.getAttribute("data-sap-ui-preserve");
    return (UI5Element.getElementById ? UI5Element.getElementById(id) : null) ?? UI5Element.closestTo(host) ?? null;
  };
  const firstFamily = (s) => (s.fontFamily.split(",")[0] || "").trim().replace(/^["']|["']$/g, "");

  // PF-C01 theme
  const theme = Theming.getTheme();
  if (!cfg.allowedThemes.includes(theme)) add("PF-C01", "error", `Theme is "${theme}". Allowed: ${cfg.allowedThemes.join(", ")}.`);

  // PF-C03 content density
  if (viewport.density && !document.querySelector("." + viewport.density)) add("PF-C03", "error", `Content density class ${viewport.density} is not set for the ${viewport.name} viewport.`);

  // PF-C04 launchpad shell
  if (cfg.requireShell && screen.shell !== false) {
    const shell = [...document.querySelectorAll(cfg.shellSelector)].find(visible);
    if (!shell) add("PF-C04", "error", "No launchpad shell bar. Start the screen through the launchpad sandbox, not as a standalone page.");
  }

  // PF-C05 floorplan
  for (const sel of screen.expect ?? []) {
    if (![...document.querySelectorAll(sel)].some(visible)) add("PF-C05", "error", `Expected element of the floorplan is missing or hidden: ${sel}`);
  }

  // PF-C06 standard controls only
  const inLib = (name, lib) => name === lib || name.startsWith(lib + ".");
  // Views that SAP libraries bring along (for example SAP Fiori elements templates) are not the project's code.
  const sapView = (ctl) => { const viewName = ctl.getViewName?.() ?? ""; return !!viewName && cfg.allowedLibraries.some((lib) => inLib(viewName, lib)); };
  const projectTypes = new Set(); const foreign = new Map(); const rawInView = new Map();
  for (const el of root.querySelectorAll("[data-sap-ui], [data-sap-ui-preserve]")) {
    if (!visible(el)) continue;
    const ctl = owner(el); if (!ctl) continue;
    const name = ctl.getMetadata().getName();
    if (!el.hasAttribute("data-sap-ui") && ctl.isA("sap.ui.core.mvc.View") && !el.classList.contains("sapUiView")) { if (!sapView(ctl)) rawInView.set(ctl.getId(), el); continue; }
    if (name === "sap.ui.core.HTML") { add("PF-C06", "error", "sap.ui.core.HTML renders hand-written HTML. Use standard controls.", el); continue; }
    if (cfg.allowedLibraries.some((lib) => inLib(name, lib))) continue;
    if (inLib(name, cfg.projectNamespace)) { if (!ctl.isA("sap.ui.core.mvc.View")) projectTypes.add(name); continue; }
    if (!foreign.has(name)) foreign.set(name, el);
  }
  for (const [name, el] of foreign) add("PF-C06", "error", `Control ${name} is from a library outside the allowed set.`, el);
  if (projectTypes.size > cfg.maxProjectControlTypes) add("PF-C06", "error", `${projectTypes.size} project control types on this screen (limit ${cfg.maxProjectControlTypes}): ${[...projectTypes].join(", ")}`);
  for (const el of root.querySelectorAll("*")) {
    if (el.hasAttribute("data-sap-ui") || el.hasAttribute("data-sap-ui-preserve") || el.hasAttribute("data-sap-ui-area") || !visible(el)) continue;
    if (["SCRIPT", "STYLE", "LINK"].includes(el.tagName)) continue;
    const ctl = owner(el);
    if (!ctl) { if (!el.querySelector("[data-sap-ui]") && !el.closest("[data-sap-ui-area]")) add("PF-C06", "error", "Element outside any SAPUI5 control.", el); continue; }
    if (ctl.isA("sap.ui.core.mvc.View") && !sapView(ctl) && !rawInView.has(ctl.getId()) && el.closest("[data-sap-ui]") === ctl.getDomRef()) rawInView.set(ctl.getId(), el);
  }
  for (const [, el] of rawInView) add("PF-C06", "error", "Native HTML inside a view. Use standard controls instead of HTML elements.", el);

  // Theme palette, resolved from the theme's CSS variables
  const probe = document.createElement("span"); probe.style.display = "none"; document.body.appendChild(probe);
  const palette = new Set(["rgba(0, 0, 0, 0)"]); const fontSizes = new Set();
  const rootStyle = getComputedStyle(document.documentElement);
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      if (!rule.style) continue;
      for (const name of rule.style) {
        if (!name.startsWith("--sap")) continue;
        const value = rootStyle.getPropertyValue(name).trim(); if (!value) continue;
        probe.style.color = ""; probe.style.color = value;
        if (probe.style.color) palette.add(getComputedStyle(probe).color);
        if (/FontSize|FontHeader\dSize/i.test(name)) { probe.style.fontSize = ""; probe.style.fontSize = value; if (probe.style.fontSize) fontSizes.add(getComputedStyle(probe).fontSize); }
      }
    }
  }
  probe.remove();
  const havePalette = palette.size > 20;
  if (!havePalette) add("PF-C08", "warning", "Theme CSS variables are not available on the page, so colours of custom classes could not be checked.");

  // PF-C07 inline styles, PF-C08 custom classes use theme values only
  const customClass = new RegExp(`(^|\\s)${cfg.classPrefix}[A-Z]`);
  const seen = new Set();
  for (const el of root.querySelectorAll("[style], [class]")) {
    if (!visible(el)) continue;
    const inline = el.getAttribute("style") || "";
    const ctl = owner(el);
    const name = ctl ? ctl.getMetadata().getName() : "";
    const standard = cfg.allowedLibraries.some((lib) => inLib(name, lib)) && !(ctl && ctl.isA("sap.ui.core.mvc.View"));
    if (!standard && /(^|;)\s*(color|background|background-color|font|font-family|font-size|border-radius|box-shadow)\s*:/i.test(inline)) {
      add("PF-C07", "error", `Inline style sets appearance: "${inline.slice(0, 80)}".`, el);
    }
    if (typeof el.className !== "string" || !customClass.test(el.className)) continue;
    const s = getComputedStyle(el);
    const report = (what, value) => { const key = `${el.className}|${what}`; if (seen.has(key)) return; seen.add(key); add("PF-C08", "error", `${what} ${value} of a custom class is not a value of the theme.`, el); };
    if (havePalette) {
      if (!palette.has(s.color)) report("Text colour", s.color);
      if (!palette.has(s.backgroundColor)) report("Background colour", s.backgroundColor);
      for (const side of ["Top", "Right", "Bottom", "Left"]) {
        if (parseFloat(s[`border${side}Width`]) > 0 && !palette.has(s[`border${side}Color`])) { report("Border colour", s[`border${side}Color`]); break; }
      }
    }
    if (fontSizes.size && el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !fontSizes.has(s.fontSize)) report("Font size", s.fontSize);
  }

  // PF-C02 font, PF-C10 text realism
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const badFonts = new Map(); const textIssues = new Map(); let n = 0;
  const patterns = [
    [/\{[\w>/.@$ ]+\}/, "unresolved binding"],
    [/\bi18n>/, "unresolved translation key"],
    [/\b(undefined|NaN)\b|\[object Object\]/, "technical value shown as text"],
    [/\p{Emoji_Presentation}/u, "emoji (SAP Fiori uses SAP icons)"],
    ...cfg.forbiddenText.map((t) => [new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), `placeholder text "${t}"`]),
  ];
  while (walker.nextNode() && n < 4000) {
    const node = walker.currentNode; const text = node.textContent.trim(); const el = node.parentElement;
    if (!text || !el || !visible(el) || ["SCRIPT", "STYLE"].includes(el.tagName)) continue;
    n++;
    const family = firstFamily(getComputedStyle(el));
    if (!family.startsWith(cfg.fontPrefix) && !cfg.iconFonts.includes(family) && !badFonts.has(family)) badFonts.set(family, el);
    for (const [re, label] of patterns) if (re.test(text) && !textIssues.has(label)) textIssues.set(label, [el, text.slice(0, 60)]);
  }
  for (const [family, el] of badFonts) add("PF-C02", "error", `Text is set in "${family}". All text must use the theme font ("${cfg.fontPrefix}").`, el);
  for (const [label, [el, text]] of textIssues) add("PF-C10", "error", `Visible text contains ${label}: "${text}"`, el);
  if (n === 0) add("PF-C10", "error", "The screen shows no text. It did not render or has no data.");

  // PF-C09 third-party assets
  const own = new Set([location.host, ...cfg.allowedAssetHosts]);
  for (const entry of performance.getEntriesByType("resource")) {
    let host; try { host = new URL(entry.name).host; } catch { continue; }
    if (!own.has(host) && /\.(css|js|woff2?|ttf|otf)(\?|$)/i.test(entry.name)) add("PF-C09", "error", `Style, script or font loaded from another host: ${entry.name.slice(0, 100)}`);
  }
  for (const link of document.querySelectorAll("link[rel='stylesheet'][href]")) {
    let host; try { host = new URL(link.href).host; } catch { continue; }
    if (!own.has(host)) add("PF-C09", "error", `Stylesheet from another host: ${link.href.slice(0, 100)}`);
  }

  // PF-C11 no horizontal overflow
  if (document.documentElement.scrollWidth > window.innerWidth + 1) add("PF-C11", "error", `The page scrolls horizontally at ${viewport.width}px (content is ${document.documentElement.scrollWidth}px wide).`);

  // PF-C15 one emphasized action per bar
  for (const bar of root.querySelectorAll(".sapMTB, .sapMBar, .sapMIBar, .sapMDialog > footer, .sapFDynamicPageFooter")) {
    if (!visible(bar)) continue;
    const count = [...bar.querySelectorAll(".sapMBtnEmphasized")].filter(visible).length;
    if (count > 1) add("PF-C15", "error", `${count} emphasized buttons in one bar. Only one action may be emphasized.`, bar);
  }

  // PF-C16 a qualification status is a warning, never an error
  const statusWords = (cfg.statusWords ?? []).map((w) => w.toLowerCase());
  for (const el of root.querySelectorAll(".sapMObjStatusError")) {
    if (!visible(el)) continue;
    const text = ((el.querySelector(".sapMObjStatusText") ?? el).textContent ?? "").replace(/\s+/g, " ").trim().toLowerCase();
    const word = statusWords.find((w) => text === w || text.startsWith(`${w} `) || text.startsWith(`${w}:`));
    if (word) add("PF-C16", "error", `The status "${text.slice(0, 60)}" is shown with the negative state. A qualification gap is shown with the critical state; the negative state is kept for a rejected request and for technical errors.`, el);
  }

  // PF-C14 conversation zone
  const conv = screen.conversation;
  if (conv) {
    const pane = [...document.querySelectorAll(conv.pane)].find(visible);
    if (!pane) add("PF-C14", "error", `Conversation pane not found: ${conv.pane}`);
    else {
      const r = pane.getBoundingClientRect();
      if (r.left < window.innerWidth * 0.5) add("PF-C14", "error", "The conversation pane must be on the right of the work content.", pane);
      if (r.width > window.innerWidth * 0.45) add("PF-C14", "error", `The conversation pane takes ${Math.round(100 * r.width / window.innerWidth)} % of the width. The work content must stay the larger part.`, pane);
      const input = conv.input && [...pane.querySelectorAll(conv.input)].find(visible);
      if (conv.input && !input) add("PF-C14", "error", `Prompt input not found inside the pane: ${conv.input}`, pane);
      else if (input && input.getBoundingClientRect().top < r.top + r.height * 0.5) add("PF-C14", "error", "The prompt input must be at the bottom of the conversation pane.", input);
      else if (input && input.getBoundingClientRect().bottom > window.innerHeight + 1) add("PF-C14", "error", "The prompt input is cut off at the bottom of the window.", input);
      if (conv.card && ![...pane.querySelectorAll(conv.card)].some(visible)) add("PF-C14", "error", `No card in the conversation: ${conv.card}. Results and confirmations are shown as cards.`, pane);
      if (conv.notice && ![...pane.querySelectorAll(conv.notice)].some(visible)) add("PF-C14", "error", `No AI notice in the conversation: ${conv.notice}`, pane);
    }
  }
  return out;
}

// ---------- static check ----------
function cssBudget() {
  const files = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", "dist", "gen", "resources", "test-resources"].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full); else if (entry.name.endsWith(".css")) files.push(full);
    }
  };
  walk(path.resolve(cwd, config.cssGlobRoot));
  let declarations = 0;
  for (const file of files) {
    const css = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    declarations += (css.match(/(?:^|[;{])\s*[\w-]+\s*:[^;{}]+/g) ?? []).length;
  }
  return { files: files.map((f) => path.relative(cwd, f)), declarations };
}

// ---------- runner ----------
async function loadBrowser() {
  for (const name of ["playwright", "playwright-core"]) {
    try { return (await import(name)).chromium; } catch { /* try next */ }
  }
  console.error("Playwright is not installed. Run: npm install --save-dev playwright && npx playwright install chromium");
  process.exit(2);
}

const chromium = await loadBrowser();
const browser = await chromium.launch({
  executablePath: process.env.WS_UI_CHROME || undefined,
  args: process.env.WS_UI_NO_SANDBOX ? ["--no-sandbox"] : [],
});
const report = { generated: new Date().toISOString(), baseUrl: config.baseUrl, screens: [], static: [] };
const screens = config.screens.filter((s) => !only || s.name === only);
if (!screens.length) { console.error(only ? `No screen named "${only}" in the config.` : "The config lists no screens."); await browser.close(); process.exit(2); }

// "discardDrafts" of a screen: OData paths of drafts that the screen's own steps leave open. Each is deleted through the
// service before the screen opens and again after its screenshot, so that every viewport and every later screen starts
// from the same data. Only a draft can be named: the path must address IsActiveEntity=false. Nothing else is deleted.
for (const s of config.screens) {
  for (const draft of s.discardDrafts ?? []) {
    if (typeof draft !== "string" || !draft.startsWith("/") || !/IsActiveEntity=false/.test(draft)) {
      console.error(`Screen "${s.name}": "discardDrafts" accepts only service paths that address a draft (IsActiveEntity=false). Got: ${JSON.stringify(draft)}`);
      await browser.close(); process.exit(2);
    }
  }
}
async function discardDrafts(context, screen, findings, when) {
  for (const draft of screen.discardDrafts ?? []) {
    try {
      const res = await context.request.delete(config.baseUrl + encodeURI(draft), { timeout: 20000 });
      // 200 or 204: the draft is discarded. 404: there was none.
      if (![200, 204, 404].includes(res.status())) findings.push({ rule: "PF-C05", severity: "error", message: `The draft ${draft} could not be discarded ${when} the screen: the service answered ${res.status()}.`, where: "" });
    } catch (error) {
      findings.push({ rule: "PF-C05", severity: "error", message: `The draft ${draft} could not be discarded ${when} the screen: ${String(error.message).split("\n")[0]}`, where: "" });
    }
  }
}

for (const screen of screens) {
  for (const viewport of config.viewports) {
    // Mock sign-in: "user" of the screen, or "defaultUser" of the config, with the password from "users".
    const user = screen.user ?? config.defaultUser;
    const httpCredentials = user ? { username: user, password: config.users?.[user] ?? "" } : undefined;
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, locale: screen.locale ?? "en-US", httpCredentials });
    const page = await context.newPage();
    const findings = []; const consoleErrors = []; const failed = [];
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 160)); });
    page.on("response", (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url().slice(0, 120)}`); });
    page.on("requestfailed", (r) => failed.push(`failed ${r.url().slice(0, 120)}`));
    const shot = path.join(outDir, "shots", `${screen.name}-${viewport.name}.png`);
    await discardDrafts(context, screen, findings, "before");
    try {
      await page.goto(config.baseUrl + screen.url, { waitUntil: "load", timeout: 60000 });
      if (screen.waitFor) await page.waitForSelector(screen.waitFor, { state: "visible", timeout: 60000 });
      for (const step of screen.steps ?? []) {
        if (step.click) await page.click(step.click, { timeout: 20000 });
        if (step.fill) await page.fill(step.fill[0], step.fill[1], { timeout: 20000 });
        if (step.press) await page.keyboard.press(step.press);
        if (step.wait) await page.waitForSelector(step.wait, { state: "visible", timeout: 30000 });
        if (step.pause) await page.waitForTimeout(step.pause);
      }
      await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
      await page.evaluate(() => document.fonts.ready);
      // A screen counts as loaded only when SAP Fiori elements shows no loading placeholder and no control is busy
      // (DEF-012): a screenshot taken earlier shows grey bars or empty tables under busy dots, not the screen.
      const loading = await page.waitForFunction((selectors) => {
        const visible = (el) => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el); return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none" && Number(st.opacity) > 0; };
        return ![...document.querySelectorAll(selectors)].some(visible);
      }, config.loadingSelectors, { timeout: config.loadingTimeoutMs, polling: 250 }).then(() => null, () => "still loading");
      if (loading) findings.push({ rule: "PF-C05", severity: "error", message: `The screen was still loading after ${config.loadingTimeoutMs / 1000} s: SAP Fiori elements showed loading placeholders or a busy indicator (${config.loadingSelectors}). The screenshot does not show the screen.`, where: "" });
      await page.waitForTimeout(config.settleMs);
      findings.push(...await page.evaluate(([c, s, v, fn]) => new Function(`return (${fn})`)()(c, s, v), [config, screen, viewport, inspect.toString()]));
    } catch (error) {
      findings.push({ rule: "PF-C05", severity: "error", message: `The screen could not be opened or a step failed: ${String(error.message).split("\n")[0]}`, where: "" });
    }
    const ignored = config.ignoreFailedRequests.map((r) => new RegExp(r));
    const realFailures = [...new Set(failed)].filter((f) => !ignored.some((re) => re.test(f)));
    for (const f of realFailures) findings.push({ rule: "PF-C12", severity: "error", message: `Request failed: ${f}`, where: "" });
    const relevantConsole = [...new Set(consoleErrors)].filter((c) => realFailures.length || !/Failed to load resource/.test(c));
    for (const c of relevantConsole.slice(0, 5)) findings.push({ rule: "PF-C12", severity: "warning", message: `Console error: ${c}`, where: "" });
    await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
    await discardDrafts(context, screen, findings, "after");
    report.screens.push({ screen: screen.name, viewport: viewport.name, screenshot: path.relative(cwd, shot), findings });
    await context.close();
  }
}
await browser.close();

const budget = cssBudget();
if (budget.declarations > config.customCssBudget) {
  report.static.push({ rule: "PF-C13", severity: "error", message: `Custom CSS has ${budget.declarations} declarations (budget ${config.customCssBudget}) in ${budget.files.join(", ")}. A prototype that needs this much CSS is not using standard controls.`, where: "" });
}

fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
let errors = 0, warnings = 0;
const print = (title, findings) => {
  console.log(`\n${title}`);
  if (!findings.length) { console.log("  ok"); return; }
  for (const f of findings) {
    f.severity === "error" ? errors++ : warnings++;
    console.log(`  ${f.severity.padEnd(7)} ${f.rule}  ${f.message}${f.where ? `  ${f.where}` : ""}`);
  }
};
for (const s of report.screens) print(`${s.screen} · ${s.viewport}  (${s.screenshot})`, s.findings);
print("Static checks", report.static);
console.log(`\n${errors} errors, ${warnings} warnings. Report: ${path.relative(cwd, path.join(outDir, "report.json"))}`);
console.log("Screenshots are ready for the visual review (prototype/VISUAL-REVIEW.md).");
process.exit(errors ? 1 : 0);
