// `npm run reset`: restores the seed state of the running prototype (slice S12, D-063).
// Calls the action resetDemoData of the service on this machine as the mock user `anna`; the
// service must be running (`npm start`). Base URL: argument --url, default http://localhost:4004.
const i = process.argv.indexOf("--url");
const base = (i > 0 ? process.argv[i + 1] : "http://localhost:4004").replace(/\/$/, "");
const url = new URL(`${base}/odata/v4/slp/resetDemoData`);
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
  console.error(`Reset refused: ${url.hostname} is not this machine.`);
  process.exit(2);
}

try {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": "en",
      Authorization: `Basic ${Buffer.from("anna:").toString("base64")}`,
    },
    body: "{}",
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(`Reset failed: HTTP ${response.status} ${body?.error?.message ?? ""}`.trim());
    process.exit(1);
  }
  console.log(body.value ?? "Demo data reset.");
} catch (e) {
  console.error(`Reset failed: the prototype does not answer on ${base}. Start it with npm start. (${e.cause?.code ?? e.message})`);
  process.exit(1);
}
