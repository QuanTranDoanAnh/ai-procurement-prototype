---
paths:
  - "docs/control/**"
---

# Rules for the control documents (docs/control/)

- Append; do not rewrite history. Change only the status of an existing entry, and say in the entry why it changed.
- Use the entry format given at the top of each file. Use the next free ID.
- `status.json` is changed only through `node scripts/status.mjs`. `ACCEPTANCE.md` and `guardrails.json` are changed only by the project owner.
- Write facts: what was done, what was observed, what is open. No assessments such as "works well".
- A defect names the check or the observation that found it and the steps to see it. A question names the options and your recommendation.
