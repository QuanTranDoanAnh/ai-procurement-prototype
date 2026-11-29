# Progress log

Claude Code adds one entry per working session and slice, newest at the bottom. The stop hook asks for an entry on any day on which application code changed. An entry lets the next session continue without the conversation history.

Entry format:

```
## YYYY-MM-DD <slice> <short title>

Done:
- ...

In progress:
- ...

Next:
- ...

Gates: verify <pass | fail: which step>, verify:ui <pass | fail | not run>
Open: <IDs of defects and questions raised in this session, or none>
```

Entries start below this line.

