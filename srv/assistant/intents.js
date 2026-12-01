// Intent matching of the scripted assistant (architecture section 5): keywords per intent, in
// English and German. No model call. A pure function of the text and the names it may mention.

const has = (text, words) => words.some((w) => text.includes(w));

const STATUS = ["status", "state of", "stand der", "stand meiner", "wie steht"];
const REQUEST = ["exception", "ausnahme"];
const PREPARE = ["prepare", "request", "draft", "create", "vorbereit", "beantrag", "erstell", "antrag"];
const EXPLAIN = ["why", "explain", "gap", "reason", "warum", "erklär", "lücke", "grund", "wieso"];

/**
 * @param {string} input what the user typed
 * @param {{code: string, names: string[]}[]} requirements requirements of the order, with their names in all languages
 * @returns {{intent: "status"|"request"|"explain"|"unknown", requirement?: string}}
 */
export function matchIntent(input, requirements) {
  const text = String(input ?? "").toLowerCase();
  // A name counts with or without a suffix in parentheses: "Zugang zu Betriebstechnik (OT)"
  const forms = (name) => [name, name.replace(/\s*\([^)]*\)\s*$/, "")].map((n) => n.toLowerCase().trim()).filter(Boolean);
  const named = requirements.find((r) => r.names.some((n) => n && forms(n).some((f) => text.includes(f))) || new RegExp(`\\b${r.code.toLowerCase()}\\b`).test(text));
  if (has(text, STATUS) && has(text, REQUEST)) return { intent: "status" };
  if (has(text, REQUEST) && has(text, PREPARE)) return { intent: "request", requirement: named?.code };
  if (has(text, EXPLAIN)) return { intent: "explain" };
  return { intent: "unknown" };
}

/** Signature of a check result: the gaps and their results, sorted ("HSEQ=GAP_MISSING,OTACC=…"). */
export function signature(results) {
  return results
    .filter((r) => r.isGap)
    .map((r) => `${r.requirement_code ?? r.requirement}=${r.result_code ?? r.result}`)
    .sort()
    .join(",");
}
