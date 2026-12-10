// Slice S12: German (S12-02, Z1, D-064). Every text that a person wrote in the seed data has a
// German version, and a German request shows it; an English request shows the seeded text.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";
import { GERMAN } from "../db/seed/german.js";
import { exceptionRequests, justifications, requisitionItems } from "../db/seed/data.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET } = cds.test(root);
const as = (username, locale) => ({ auth: { username, password: "" }, headers: { "Accept-Language": locale } });
const R = "/odata/v4/readiness";
const D = "/odata/v4/decisions";

describe("S12-02 seeded texts written by people", () => {
  it("each has a German version", () => {
    const texts = [
      ...requisitionItems.map((i) => i[2]),
      ...exceptionRequests.flatMap((r) => [r.justification, r.reason].filter(Boolean)),
      ...justifications.map((j) => j[2]),
    ];
    for (const t of texts) assert.ok(GERMAN[t], `no German version: ${t}`);
  });

  it("a German request shows the short text, the justification and the reason in German", async () => {
    const item = `${R}/PurchaseRequisitionItems(requisitionNumber='10004512',itemNumber=10,IsActiveEntity=true)?$select=shortText`;
    assert.equal((await GET(item, as("anna", "de"))).data.shortText, "Eintägige Montage eines Ersatzteils");
    assert.equal((await GET(item, as("anna", "en"))).data.shortText, "One-day installation of a replacement part");
    const { data } = await GET(`${D}/ExceptionRequests('EXC-1007')?$select=justification`, as("jonas", "de"));
    assert.match(data.justification, /^Weserland montiert nur mechanische Teile/);
    const { data: row } = await GET(`${R}/ScopeRequirements(scope_ID='SCP-0004',productGroup_code='ELEC',requirement_code='HAZMAT')?$select=requestText`, as("anna", "de"));
    assert.match(row.requestText, /Versiegelte Ware, keine Handhabung von Gefahrstoffen/);
  });
});
