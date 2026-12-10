// Loaded before every test file (package.json, script "test"). The tests never call a model: CAP
// loads .env in the development profile but never overwrites a variable that is already set, so
// these values win over a live setting and a key in .env (slice S13, S13-01). test/sap-ai.test.js
// switches to live mode itself, against a fake model service on this machine.
process.env.SAP_AI_MODE = "prepared";
process.env.OPENAI_API_KEY = "";
process.env.OPENAI_MODEL = "";
process.env.OPENAI_BASE_URL = "http://127.0.0.1:9/v1";
