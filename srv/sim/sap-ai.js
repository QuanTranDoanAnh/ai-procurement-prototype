// SAP Business AI (simulated), slice S13 (DEV-001, D-065).
//
// The services ask this module for a text that a model writes. In mode "prepared" (the default)
// no model is asked and the caller's prepared text is used, as up to slice S12. In mode "live",
// with a key and a model set in .env, the text comes from an OpenAI-compatible Chat Completions
// API; that is the only call of the prototype to another host. On a missing key or model, an
// error or a timeout the prepared text is used, with the reason.
//
// A model answer is only ever a text: it fills a draft, a summary, an explanation or a
// justification. It never selects an action, a recipient, a state or a rule. The key is read from
// the environment at each call and never logged, stored or returned.
import cds from "@sap/cds";

const DB = "ws.procurement";
const { SELECT, INSERT } = cds.ql;
const LOG = cds.log("sap-ai");

/** The settings of the moment (read at each call, so that a change of .env needs no code) */
export function settings() {
  const env = process.env;
  const timeout = Number(env.SAP_AI_TIMEOUT_MS);
  const toolsTimeout = Number(env.SAP_AI_TOOLS_TIMEOUT_MS);
  return {
    mode: env.SAP_AI_MODE === "live" ? "live" : "prepared",
    key: env.OPENAI_API_KEY?.trim() || "",
    model: env.OPENAI_MODEL?.trim() || "",
    baseUrl: (env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, ""),
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 20000,
    // A call with tools reads the tool results and may reason first (slice S14): longer by default
    toolsTimeoutMs: Number.isFinite(toolsTimeout) && toolsTimeout > 0 ? toolsTimeout : 60000,
  };
}

/** Why no model answers: null when one may be asked */
function notAsked(s) {
  if (s.mode !== "live") return { reason: "OFF" };
  if (!s.key) return { reason: "NO_KEY" };
  if (!s.model) return { reason: "NO_MODEL" };
  return null;
}

/** A failure of the model call; carries the reason, never the key */
class NoAnswer extends Error {
  constructor(reason, detail) {
    super(reason);
    this.reason = reason;
    this.detail = detail;
  }
}

/** Removes the key from a text before it is logged */
const clean = (textValue, key) => (key ? String(textValue).split(key).join("***") : String(textValue));

/**
 * Asks the model. `messages` are Chat Completions messages. Returns { text, model }, or throws
 * NoAnswer with the reason ERROR or TIMEOUT.
 */
export async function complete(messages, s = settings()) {
  const why = notAsked(s);
  if (why) throw new NoAnswer(why.reason);
  let response;
  try {
    response = await fetch(`${s.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.key}` },
      body: JSON.stringify({ model: s.model, messages }),
      signal: AbortSignal.timeout(s.timeoutMs),
    });
  } catch (e) {
    const timedOut = e?.name === "TimeoutError" || e?.name === "AbortError";
    throw new NoAnswer(timedOut ? "TIMEOUT" : "ERROR", clean(e?.message ?? e, s.key));
  }
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new NoAnswer("ERROR", clean(`HTTP ${response.status} ${body.slice(0, 300)}`, s.key));
  }
  const json = await response.json().catch(() => null);
  const content = json?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new NoAnswer("ERROR", "empty answer");
  return { text: content.trim(), model: typeof json.model === "string" && json.model ? json.model : s.model };
}

/**
 * One round of a conversation with tools (slice S14): returns { message, model }, where message is
 * the model's message with `content` and possibly `tool_calls`. Throws NoAnswer like `complete`.
 */
export async function chat(messages, tools, s = settings()) {
  const why = notAsked(s);
  if (why) throw new NoAnswer(why.reason);
  const send = async (extra) => {
    try {
      return await fetch(`${s.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.key}` },
        body: JSON.stringify({ model: s.model, messages, tools, ...extra }),
        signal: AbortSignal.timeout(s.toolsTimeoutMs),
      });
    } catch (e) {
      const timedOut = e?.name === "TimeoutError" || e?.name === "AbortError";
      throw new NoAnswer(timedOut ? "TIMEOUT" : "ERROR", clean(e?.message ?? e, s.key));
    }
  };
  let response = await send({});
  let body = response.ok ? null : await response.text().catch(() => "");
  // Some reasoning models accept function tools in Chat Completions only without reasoning; they
  // say so in a 400 that names reasoning_effort. Other models may not know the parameter, so it is
  // sent only on that answer, once.
  if (response.status === 400 && /reasoning_effort/.test(body)) {
    response = await send({ reasoning_effort: "none" });
    body = response.ok ? null : await response.text().catch(() => "");
  }
  if (!response.ok) throw new NoAnswer("ERROR", clean(`HTTP ${response.status} ${String(body).slice(0, 300)}`, s.key));
  const json = await response.json().catch(() => null);
  const message = json?.choices?.[0]?.message;
  if (!message) throw new NoAnswer("ERROR", "empty answer");
  return { message, model: typeof json.model === "string" && json.model ? json.model : s.model };
}

/** Whether a model may be asked now, and if not why: { reason } or null */
export const unavailable = (s = settings()) => notAsked(s);

/** A failure of the model call, for callers outside this module */
export const isNoAnswer = (e) => e instanceof NoAnswer;

/** Answers being written, so that two requests for the same text share one call */
const pending = new Map();

/** The stored model answer of a place, object and language, or null */
export async function stored(kind, objectKey, language) {
  return (await SELECT.one.from(`${DB}.AiAnswers`).where({ kind, objectKey, language })) ?? null;
}

/**
 * The text of a place: the stored model answer, a new model answer in live mode, or the prepared
 * text. `messages` builds the prompt; `shape` may finish the model's text (for example add the
 * closing sentence of a reply); `limit` is the length of the column the text goes into.
 *
 * Returns { text, source: "MODEL" | "PREPARED", model, reason, fresh }. `reason` says why the
 * prepared text is used (OFF, NO_KEY, NO_MODEL, ERROR, TIMEOUT); `fresh` is true when the model
 * has just written the text.
 */
export async function answer({ kind, objectKey, language, prepared, messages, shape = (t) => t, limit = 3000 }) {
  const kept = await stored(kind, objectKey, language);
  if (kept) return { text: kept.text, source: "MODEL", model: kept.model, reason: null, fresh: false };
  const s = settings();
  const why = notAsked(s);
  if (why) return { text: prepared, source: "PREPARED", model: null, reason: why.reason, fresh: false };

  const id = `${kind}|${objectKey}|${language}`;
  if (!pending.has(id)) {
    pending.set(id, (async () => {
      try {
        const result = await complete(await messages(), s);
        const textValue = shape(result.text).slice(0, limit);
        await INSERT.into(`${DB}.AiAnswers`).entries({ kind, objectKey, language, text: textValue, model: result.model, createdAt: new Date().toISOString() });
        return { text: textValue, source: "MODEL", model: result.model, reason: null, fresh: true };
      } catch (e) {
        if (!(e instanceof NoAnswer)) throw e;
        LOG.warn(`No answer for ${kind} ${objectKey} (${language}): ${e.reason}${e.detail ? ` – ${e.detail}` : ""}`);
        return { text: prepared, source: "PREPARED", model: null, reason: e.reason, fresh: false };
      } finally {
        pending.delete(id);
      }
    })());
  }
  return pending.get(id);
}

/**
 * The route "SAP Business AI (simulated)": POST /sap-ai/simulated/v2/completion with
 * { messages: [...] }; answers { model, text } or 503 with the reason. Only for calls from this
 * machine. The services call `complete` directly; the route shows the simulated API itself.
 */
export function serveApi(app, express) {
  const local = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
  app.post("/sap-ai/simulated/v2/completion", express.json({ limit: "100kb" }), async (req, res) => {
    if (!local.has(req.socket.remoteAddress)) return res.status(403).json({ error: "Only from this machine" });
    const messages = req.body?.messages;
    if (!Array.isArray(messages) || !messages.every((m) => typeof m?.role === "string" && typeof m?.content === "string")) {
      return res.status(400).json({ error: "messages: an array of { role, content }" });
    }
    try {
      const result = await complete(messages);
      res.json({ service: "SAP Business AI (simulated)", model: result.model, text: result.text });
    } catch (e) {
      if (!(e instanceof NoAnswer)) return res.status(500).json({ error: "internal error" });
      res.status(503).json({ service: "SAP Business AI (simulated)", reason: e.reason });
    }
  });
}
