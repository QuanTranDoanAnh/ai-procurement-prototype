# Screen sketches

The five screen sketches of the user journeys document, as HTML fragments. In the Markdown version of that document a line `<!-- wireframe:name -->` stands where a sketch belongs; the file `name.html` in this folder is that sketch. `../procurement-ai-user-journeys.html` shows them rendered.

A sketch fixes the content of a screen and its order: which fields, which words, which actions. It does not fix the layout; SAP Fiori elements decides that. The data are illustrative and agree with `docs/brief/DATA-SPEC.md` where that document fixes a value, with one exception: the sketch of the rule review shows the volume of a real tab (212 rows, 38 comments), while the prototype seeds eight comments. Dates and times in the sketches are examples.

| File | Screen | Slice |
|---|---|---|
| `readiness-view.html` | Readiness of a supplier, with one requirement selected | S7 |
| `exception-decision.html` | Exception request on the decision screen | S8 |
| `pr-warning.html` | Requisition item with warning and justification | S9 |
| `rule-review.html` | Proposals of a tab in the rule review | S10 |
| `inquiry-draft.html` | Supplier inquiry with agent's note and draft | S11 |
