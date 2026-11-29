# Deviation register

Approved exceptions from a requirement (`UI-…`), a fidelity rule (`PF-…`) or a lint rule. A lint rule may be switched off for one line only, and only with the ID of an approved entry of this register (requirement UI-GOV-02). `npm run verify` fails for any suppression without one.

Status values: `proposed` (waiting for the project owner), `approved`, `rejected`.

To propose a deviation, append a row and, below the table, a section with the same ID: the screen or file, what cannot be met and why, what was tried, and the effect on the user. Do not add the suppression to the code before the status is `approved`.

| ID | Rule | Where | Reason | Status | Date |
|---|---|---|---|---|---|
