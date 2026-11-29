// ESLint configuration of the prototype. The rules come from tools/ws-ui-lint (eslint-plugin-ws-ui).
// This file is protected: Claude Code must not change it. See docs/process/WORKFLOW.md.
import { recommended } from "eslint-plugin-ws-ui";

export default [
  { ignores: ["tools/**", "ui-fidelity/**", "docs/**"] },
  ...recommended(),
];
