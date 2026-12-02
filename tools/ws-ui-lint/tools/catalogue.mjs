// Writes docs/requirements.md from requirements.json: the catalogue and the rule mapping.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const { version, categories, requirements } = JSON.parse(fs.readFileSync(path.join(root, "requirements.json"), "utf8"));
const METHOD = { review: "Design review", test: "Test", ci: "Build pipeline" };
const active = requirements.filter((r) => !r.withdrawn);
const verifiedBy = (r) => [...r.lint.map((l) => `\`${l}\``), ...r.verify.filter((v) => v !== "lint").map((v) => METHOD[v])].join(", ");

let md = `# Requirement catalogue (version ${version})\n\nGenerated from \`requirements.json\`. Do not edit by hand; run \`npm run catalogue\`.\n`;
for (const [key, title] of Object.entries(categories)) {
  md += `\n## ${title}\n\n| ID | Requirement | Level | Verified by |\n|---|---|---|---|\n`;
  for (const r of requirements.filter((x) => x.id.startsWith(`UI-${key}-`))) md += r.withdrawn ? `| ${r.id} | ${r.withdrawn} | | |\n` : `| ${r.id} | ${r.text} | ${r.level} | ${verifiedBy(r)} |\n`;
}
const byRule = new Map();
for (const r of requirements) for (const l of r.lint) byRule.set(l, [...(byRule.get(l) ?? []), r.id]);
md += `\n## Rules and the requirements they check\n\n| Rule | Requirements |\n|---|---|\n`;
for (const [rule, ids] of [...byRule].sort(([a], [b]) => a.localeCompare(b))) md += `| \`${rule}\` | ${ids.join(", ")} |\n`;
const withLint = active.filter((r) => r.lint.length).length;
md += `\n${active.length} requirements in force, ${withLint} with at least one automated check, ${active.length - withLint} verified by review or test only. ${requirements.length - active.length} withdrawn; a withdrawn requirement keeps its number.\n`;
fs.writeFileSync(path.join(root, "docs/requirements.md"), md);
console.log(`docs/requirements.md written (${active.length} requirements in force, ${requirements.length - active.length} withdrawn).`);
