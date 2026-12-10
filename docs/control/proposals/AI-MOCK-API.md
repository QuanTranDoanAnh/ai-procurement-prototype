# Proposal: answers of a real model through a simulated SAP Business AI API

Status: approved by the project owner on 10 December 2026 (Q-012 option 1; DEV-001 and D-065 approved). Written 10 December 2026 on the owner's request. Nothing of it is built yet; it waits for the change of the brief and for `docs/slices/S13.md`.

## 1. What the owner asked for

The prototype calls no model: explanations, drafts, proposals and classifications are prepared texts (brief, section 7). The owner wants the AI parts to give real answers. The prototype keeps the shape of the customer's landscape: the services call a simulated **SAP Business AI** API, and that simulation gets its answers from the OpenAI API. The API key is entered in a local `.env` file.

## 2. Where the AI is today, and what a real model would change

| # | Place | Today (prepared text from the seed) | With the model | Fit |
|---|---|---|---|---|
| A1 | Mailbox: drafted reply to the supplier (WP2, flow F) | `Drafts`, per message and language | Reply drafted from the e-mail and the approved knowledge sources of the agent's note, in the reply language; the buyer edits, approves and sends as today | Best. Free text; a person approves every word before it is sent |
| A2 | Mailbox: agent's note (summary, sources) | Seeded note | Summary of the e-mail and of how the sources answer it | Good, together with A1 |
| A3 | Readiness: explanation of a requirement (flow A) | `PreparedTexts`, kind `explanation` | Explanation from the rule row (tab, row, condition) and the state of the requirement | Good. The state itself stays the result of the rule check; the model only explains it |
| A4 | Readiness: drafted justification of an exception request (flow C) | `PreparedTexts`, kind `justification` | Draft from the requirement, the supplier and the holdings in SAP Ariba SLP (simulated); the purchaser edits it in the action confirmation | Good. The confirmation by a person stays |
| A5 | Mailbox: classification (topic, responsibility, phrases) | `ClassificationPhrases`, stored topic | Topic chosen from the fixed list, with the phrases it is based on | Risky. The classification decides whether a draft or routing is proposed; the rules say a supplier's text must never select an action or a recipient |
| A6 | Rules: proposed condition from a workbook comment (flow E) | Seeded proposal | Condition type from the fixed list and a value | Risky. Structured output that a person accepts into a rule; a wrong value looks plausible |

Recommendation: build A1 to A4 first. Keep A5 and A6 prepared until A1 to A4 have been shown to the customer.

## 3. How it would work

```
service (srv/*.js)
  -> srv/sim/sap-ai.js          client of the simulated SAP Business AI API
       mode "prepared": returns the prepared text (today's behaviour)
       mode "live":     POST http://localhost:4004/sap-ai/simulated/v2/completion
                         -> route in srv/server.js: "SAP Business AI (simulated)"
                              -> OpenAI Chat Completions API (api.openai.com, key from .env)
                         <- text
       on missing key, error or timeout: the prepared text, and a line saying so
```

- **Two modes.** `SAP_AI_MODE=prepared` (default) keeps every answer as today. `live` asks the model. Without a key the mode is always `prepared`. Tests, `npm run verify` and the UI check run in `prepared` mode, so they stay offline and repeatable; nothing in `tools/` or `scripts/` changes.
- **Only the server calls out.** The browser still talks only to the prototype's own OData service (UI rule; PF-C09 unaffected). The one outside host is `api.openai.com`, called from `srv/sim/sap-ai.js` only.
- **Inputs are the prototype's own seed data**: invented suppliers, e-mails and rules. No other data is sent. The prompt treats a supplier's e-mail as quoted data; the model's answer only fills a text field. It never selects an action, a recipient, a state or a rule.
- **People stay accountable.** Every model answer arrives as a draft or an explanation with the AI notice, exactly where the prepared text is now. Send, request, decide and activate stay with a person, through the same confirmations.
- **What the user sees.** The AI notice stays. The line that says where a result comes from names the source: "Drafted by SAP Business AI (simulated), model <name>", or "Prepared text (simulated)" in `prepared` mode or after an error. Rule results never carry the AI notice and never come from the model.
- **Language.** The request language goes into the prompt, so German screens get German answers.
- **Waiting.** A model answer takes seconds. The screen shows the standard busy state of SAP Fiori elements while it waits; after `SAP_AI_TIMEOUT_MS` (default 20 s) the prepared text is shown.
- **Answers are kept** per object and language once drafted, so a reload or a second viewer sees the same text. The demo reset clears them.

## 4. The configuration file

`.env.example` (committed) lists the settings; the owner copies it to `.env` (ignored by git, never committed) and enters the key:

| Setting | Meaning |
|---|---|
| `SAP_AI_MODE` | `prepared` (default) or `live` |
| `OPENAI_API_KEY` | The OpenAI API key. Empty: always `prepared` |
| `OPENAI_MODEL` | The model the key may use |
| `OPENAI_BASE_URL` | Default `https://api.openai.com/v1` |
| `SAP_AI_TIMEOUT_MS` | Wait for an answer before the prepared text is used; default 20000 |

## 5. What this changes in the rules of the project

| Rule | Today | Change needed | Entry |
|---|---|---|---|
| CLAUDE.md, rule 4 | No network call to another host | One host, `api.openai.com`, from `srv/sim/sap-ai.js`, only in `live` mode with a key | DEV-001 |
| Brief, section 7, "AI" | No model call; prepared texts | Model call allowed for A1 to A4 in `live` mode; prepared texts stay the default and the fallback | Owner's change of the brief (protected) |
| Brief, "(simulated)" | Text that stands in for model output carries the AI notice | Unchanged; model output carries it as well | none |
| Process | No code without a slice | A new slice S13; specification drafted in section 7 for the owner to save as `docs/slices/S13.md` (protected) | Q-012 |

## 6. Risks

- **Demo depends on the internet and on OpenAI.** Mitigated by `prepared` mode and the fallback; the runbook gets a line on when to use which.
- **Answers differ from run to run** and from the demo script's wording. The demo script describes the prepared texts; in `live` mode the presenter shows "a drafted reply", not a fixed text.
- **Cost and the key.** Each draft is one API call. The key stays in `.env`, which git ignores.
- **Wrong or invented content.** A model may state something the sources do not say. The person approves every text before it is sent; the agent's note keeps listing the sources so the buyer can check.
- **Customer's position.** Using OpenAI in the demo may raise the question of which model the customer's SAP landscape would use. Positions C1 to C12 get one more question: "Which model and which AI service of SAP may the assistants use?"

## 7. Draft of slice S13 (for the owner to review and save as docs/slices/S13.md)

> **S13: Model answers through a simulated SAP Business AI API**
>
> Goal: in `live` mode the drafted reply and agent's note of the mailbox, the explanation of a requirement and the drafted justification of an exception request come from a model through a simulated SAP Business AI API; in `prepared` mode the prototype behaves as after S12.
>
> In scope: `srv/sim/sap-ai.js` and the route "SAP Business AI (simulated)"; `.env.example`; places A1 to A4; storage of drafted answers and their reset; the source line; busy state and fallback; German; tests of both modes with the model call replaced by a stub; runbook section.
>
> Out of scope: A5 classification and A6 rule proposals; any change to the readiness check; any call from the browser.
>
> Acceptance criteria:
> - S13-01: with `SAP_AI_MODE=prepared` or without a key, all tests, `npm run verify` and `npm run verify:ui` pass unchanged and no request leaves the machine.
> - S13-02: in `live` mode, A1 to A4 show a model answer with the AI notice and the source line naming SAP Business AI (simulated) and the model, in the language of the request.
> - S13-03: on a missing key, an error or a timeout, the prepared text is shown with a source line that says so; no error message of type error appears.
> - S13-04: a model answer never sets an action, a recipient, a state or a rule; tests show that a supplier's e-mail containing instructions does not change routing or recipients.
> - S13-05: nothing is sent, requested, decided or activated without the same confirmations as after S12.
> - S13-06: the key appears in no committed file, log or screen.
> - S13-07: the demo reset clears all stored model answers.

## 8. Decisions asked of the project owner

See Q-012 in `docs/control/QUESTIONS.md`, DEV-001 in `docs/control/DEVIATIONS.md` and D-065 in `docs/control/DECISIONS.md`.
