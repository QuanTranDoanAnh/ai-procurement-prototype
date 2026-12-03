// S6-03, S6-05 and S6-13: the status at the start of the demo, computed by the check through the
// service and compared with the values of DATA-SPEC.md, sections 3.1 and 4. No status and no
// requirement state is seeded (also checked here, on the seed files).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET } = cds.test(root);
const anna = { auth: { username: "anna", password: "" } };

/** Status per product group of the scope of `supplier`, as {group: status}. */
async function statuses(supplier) {
  const { data } = await GET(
    `/odata/v4/readiness/SupplierScopes?$filter=supplier_supplierNumber eq '${supplier}'&$expand=productGroups($select=productGroup_code,status_code,criticality)`,
    anna,
  );
  assert.equal(data.value.length, 1, `one scope for ${supplier}`);
  return Object.fromEntries(data.value[0].productGroups.map((g) => [g.productGroup_code, g.status_code]));
}

async function item(requisition, itemNumber = 10) {
  const { data } = await GET(
    `/odata/v4/readiness/PurchaseRequisitionItems(requisitionNumber='${requisition}',itemNumber=${itemNumber},IsActiveEntity=true)`,
    anna,
  );
  return data;
}

describe("S6-05 status of the ten named suppliers at start (DATA-SPEC 3.1)", () => {
  const expected = [
    ["100482", { STEEL: "READY", INSTALL: "GAP" }],
    ["100533", { PACK: "READY" }],
    ["100517", { LOGI: "GAP" }],
    ["100561", { ELEC: "EXCEPTION_CONFIRMED" }],
    ["100574", { PACK: "EXCEPTION_CONFIRMED" }],
    ["100590", { INSTALL: "READY" }],
    ["100603", { DRONE: "NOT_CHECKED" }],
    ["100611", { LOGI: "GAP" }],
    ["100627", { ELEC: "EXCEPTION_PENDING" }],
    ["100634", { INSTALL: "EXCEPTION_PENDING" }],
  ];
  for (const [supplier, status] of expected) {
    it(`computes ${JSON.stringify(status)} for ${supplier}`, async () => {
      assert.deepEqual(await statuses(supplier), status);
    });
  }

  it("has four of the six other suppliers ready for all their product groups and two with a gap", async () => {
    const named = new Set(expected.map(([s]) => s));
    const { data } = await GET("/odata/v4/readiness/SupplierScopes?$expand=productGroups($select=status_code)", anna);
    const bySupplier = new Map();
    for (const scope of data.value.filter((s) => !named.has(s.supplier_supplierNumber))) {
      bySupplier.set(scope.supplier_supplierNumber, [...(bySupplier.get(scope.supplier_supplierNumber) ?? []), ...scope.productGroups.map((g) => g.status_code)]);
    }
    assert.equal(bySupplier.size, 6);
    const ready = [...bySupplier.values()].filter((list) => list.every((s) => s === "READY")).length;
    const gap = [...bySupplier.values()].filter((list) => list.includes("GAP")).length;
    assert.deepEqual({ ready, gap }, { ready: 4, gap: 2 });
  });
});

describe("S6-05 status of the seven named requisitions at start (DATA-SPEC 4)", () => {
  const expected = [
    ["10004512", "GAP"],
    ["10004518", "GAP"],
    ["10004521", "READY"],
    ["10004525", "EXCEPTION_CONFIRMED"],
    ["10004530", "NOT_CHECKED"],
    ["10004533", null],
    ["10004536", "EXCEPTION_PENDING"],
  ];
  for (const [requisition, status] of expected) {
    it(`computes ${status ?? "no status"} for ${requisition}, item 10`, async () => {
      assert.equal((await item(requisition)).status_code, status);
    });
  }

  it("has six of the other eleven items ready, one with a confirmed exception and four with a gap", async () => {
    const named = new Set(expected.map(([r]) => r));
    const { data } = await GET("/odata/v4/readiness/PurchaseRequisitionItems?$filter=IsActiveEntity eq true", anna);
    const others = data.value.filter((i) => !named.has(i.requisitionNumber)).map((i) => i.status_code);
    assert.equal(others.length, 11);
    const count = (s) => others.filter((x) => x === s).length;
    assert.deepEqual([count("READY"), count("EXCEPTION_CONFIRMED"), count("GAP")], [6, 1, 4]);
  });

  it("shows two rows with one requisition number and a different status, twice", async () => {
    const { data } = await GET("/odata/v4/readiness/PurchaseRequisitionItems?$filter=IsActiveEntity eq true", anna);
    const by = new Map();
    for (const i of data.value) by.set(i.requisitionNumber, [...(by.get(i.requisitionNumber) ?? []), i]);
    const pairs = [...by.values()].filter((list) => list.length === 2);
    assert.equal(pairs.length, 2);
    for (const [a, b] of pairs) {
      assert.notEqual(a.materialGroup_code, b.materialGroup_code);
      assert.notEqual(a.status_code, b.status_code);
    }
  });
});

describe("S6-03 the two lists", () => {
  it("lists the 18 scopes with a supplier, with product groups covered as text and semantic state", async () => {
    const { data } = await GET("/odata/v4/readiness/SupplierScopes?$select=ID,coverageText,coverageCriticality,coveredCount,groupCount", anna);
    assert.equal(data.value.length, 18);
    assert.ok(!data.value.some((s) => s.ID === "LKP-0001"));
    const nordwind = data.value.find((s) => s.ID === "SCP-0001");
    assert.deepEqual([nordwind.coverageText, nordwind.coverageCriticality], ["1 of 2", 2]);
    for (const s of data.value) {
      assert.match(s.coverageText, /^\d of \d$/);
      assert.ok([0, 2, 3].includes(s.coverageCriticality));
    }
  });

  it("filters the list by the status of a product group (PF-08)", async () => {
    const { data } = await GET("/odata/v4/readiness/SupplierScopes?$select=ID&$filter=productGroups/any(d:d/status_code eq 'GAP')&$orderby=ID", anna);
    assert.deepEqual(data.value.map((s) => s.ID), ["SCP-0001", "SCP-0003", "SCP-0008", "SCP-0017", "SCP-0018"]);
  });

  it("names the status of each product group in words, never one status for the supplier", async () => {
    const { data } = await GET("/odata/v4/readiness/SupplierScopes('SCP-0001')?$select=groupStatusText", anna);
    assert.equal(data.groupStatusText, "On-site installation services: Gap, Steel components: Ready");
    const drone = await GET("/odata/v4/readiness/SupplierScopes('SCP-0007')?$select=groupStatusText", anna);
    assert.equal(drone.data.groupStatusText, "Drone inspection services: Not checked");
  });

  it("gives the text in German", async () => {
    const { data } = await GET("/odata/v4/readiness/SupplierScopes('SCP-0001')", { ...anna, headers: { "Accept-Language": "de" } });
    assert.equal(data.coverageText, "1 von 2");
  });

  it("lists the 18 requisition items, each with its status as text and semantic state", async () => {
    const { data } = await GET(
      "/odata/v4/readiness/PurchaseRequisitionItems?$filter=IsActiveEntity eq true&$expand=status($select=name)",
      anna,
    );
    assert.equal(data.value.length, 18);
    for (const i of data.value.filter((x) => x.supplier_supplierNumber)) {
      assert.ok(i.status?.name, `${i.requisitionNumber}/${i.itemNumber} has a status text`);
      assert.ok([0, 2, 3].includes(i.criticality));
    }
  });
});

describe("S6-05 no status is seeded", () => {
  it("no seed file holds a status, a criticality or a requirement state", () => {
    const dir = path.join(root, "db", "data");
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".csv"))) {
      if (/(QualificationStatuses|RequirementStates)(_texts)?\.csv$/.test(file)) continue; // the code lists themselves
      const header = readFileSync(path.join(dir, file), "utf8").split(/\r?\n/)[0];
      assert.doesNotMatch(header, /status_code|criticality|coverage|coveredCount/, file);
    }
    const seed = readFileSync(path.join(root, "db", "seed", "data.js"), "utf8");
    // The prepared explanations name the state they were written for (architecture 2.3,
    // PreparedTexts); that is an input of the text selection, not a result. They are checked
    // separately below (decision D-046); everything else holds no state word.
    const start = seed.indexOf("export const explanations");
    assert.ok(start > 0, "the explanations are the last export of data.js");
    assert.doesNotMatch(seed.slice(0, start), /\b(READY|GAP|EXCEPTION_PENDING|NOT_CHECKED|MISSING|IN_PROGRESS|EXPIRED|COMPLETE|EXCEPTION_CONFIRMED)\b/);
  });

  it("the prepared explanations carry a state only as the state they were written for (D-046)", async () => {
    const { explanations } = await import("../db/seed/data.js");
    const states = new Set(["COMPLETE", "EXCEPTION_CONFIRMED", "IN_PROGRESS", "MISSING", "EXPIRED", "EXCEPTION_PENDING"]);
    for (const e of explanations) {
      assert.equal(e.length, 6);
      assert.ok(states.has(e[3]), `written for a requirement state: ${e[3]}`);
      for (const field of [e[0], e[1], e[2], e[4], e[5]]) assert.ok(!states.has(field), "no other field is a state code");
    }
  });
});
