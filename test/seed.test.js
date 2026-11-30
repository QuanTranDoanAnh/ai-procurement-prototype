// Tests of slice S0: sign-in of the mock users (S0-03), the seeded purchase orders (S0-02)
// and the seed data of DATA-SPEC sections 1 and 2.2 to 2.5 (S0-06). The readiness at start
// (DATA-SPEC 2.4, column "Readiness at start") is a result of the readiness check and is
// tested in slice S1.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET } = cds.test(root);
const NS = "ws.procurement";
const DAY = 24 * 60 * 60 * 1000;
const as = (username) => ({ auth: { username, password: "" } });
const { SELECT } = cds.ql;

/** Whole days between a date or timestamp and the start of today. */
function daysAgo(value) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const d = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  d.setHours(12, 0, 0, 0);
  return Math.round((today - d) / DAY);
}

async function status(promise) {
  try {
    return (await promise).status;
  } catch (e) {
    return e.response?.status ?? e.status ?? e.code;
  }
}

describe("S0-03 mock users", () => {
  for (const user of ["anna", "jonas", "miriam"]) {
    it(`signs in ${user}`, async () => {
      assert.equal(await status(GET("/odata/v4/readiness/Suppliers?$top=1", as(user))), 200);
    });
  }

  it("refuses an unknown user", async () => {
    assert.equal(await status(GET("/odata/v4/readiness/Suppliers?$top=1", as("mallory"))), 401);
  });

  it("refuses a request without sign-in", async () => {
    assert.equal(await status(GET("/odata/v4/readiness/Suppliers?$top=1")), 401);
  });

  // Names of the demo script, shown in the user menu of the launchpad sandbox
  for (const [user, firstName, lastName] of [
    ["anna", "Anna", "Becker"],
    ["jonas", "Jonas", "Weber"],
    ["miriam", "Miriam", "Scholz"],
  ]) {
    it(`returns the name of ${user} as the current user`, async () => {
      const { data } = await GET("/odata/v4/readiness/currentUser()", as(user));
      assert.deepEqual({ id: data.id, firstName: data.firstName, lastName: data.lastName }, { id: user, firstName, lastName });
    });
  }
});

describe("S0-02 seeded purchase orders", () => {
  it("lists the 26 orders", async () => {
    const { data } = await GET("/odata/v4/readiness/PurchaseOrders?$count=true&$filter=IsActiveEntity eq true", as("anna"));
    assert.equal(data["@odata.count"], 26);
  });

  const named = {
    4500018731: ["100482", "Nordwind Metall GmbH", "INSTALL"],
    4500018732: ["100482", "Nordwind Metall GmbH", "INSTALL"],
    4500018744: ["100533", "Alpenblick Verpackung KG", "PACK"],
    4500018736: ["100517", "Rheintal Logistik AG", "LOGI"],
    4500018727: ["100561", "Hansekontor Elektronik GmbH", "ITSW"],
  };
  for (const [order, [supplier, name, group]] of Object.entries(named)) {
    it(`has order ${order} for ${name}`, async () => {
      const { data } = await GET(
        `/odata/v4/readiness/PurchaseOrders(orderNumber='${order}',IsActiveEntity=true)?$expand=supplier,items`,
        as("anna"),
      );
      assert.equal(data.supplier.supplierNumber, supplier);
      assert.equal(data.supplier.name, name);
      assert.equal(data.createdBy, "Anna Becker");
      assert.ok(data.items.length >= 1);
      assert.ok(data.items.every((i) => i.productGroup_code === group));
    });
  }

  it("orders 4500018731 and 4500018732 carry the same item", async () => {
    const items = await SELECT.from(`${NS}.PurchaseOrderItems`).where({ order_orderNumber: { in: ["4500018731", "4500018732"] } });
    assert.equal(items.length, 2);
    assert.equal(items[0].shortText, "Installation of steel platforms at the plant");
    assert.equal(items[0].shortText, items[1].shortText);
  });
});

describe("S0-06 seed data", () => {
  it("has the volumes of DATA-SPEC section 1", async () => {
    const count = async (e) => (await SELECT.one`count(*) as n`.from(`${NS}.${e}`)).n;
    assert.equal(await count("Suppliers"), 14);
    assert.equal(await count("ProductGroups"), 8);
    assert.equal(await count("Functions"), 7);
    assert.equal(await count("Requirements"), 12);
    assert.equal(await count("RuleVersions"), 1);
    assert.ok((await count("QualificationRules")) >= 30);
    assert.equal(await count("PurchaseOrders"), 26);
    assert.equal(await count("ExceptionRequests"), 9);
    const items = await SELECT.from(`${NS}.PurchaseOrderItems`);
    const perOrder = Object.groupBy(items, (i) => i.order_orderNumber);
    assert.equal(Object.keys(perOrder).length, 26);
    assert.ok(Object.values(perOrder).every((list) => list.length === 1 || list.length === 2));
  });

  it("has rule version 7, active, imported 20 days ago by Miriam Scholz (2.2)", async () => {
    const [v] = await SELECT.from(`${NS}.RuleVersions`);
    assert.equal(v.version, 7);
    assert.equal(v.active, true);
    assert.equal(v.importedBy, "Miriam Scholz");
    assert.equal(daysAgo(v.importedAt), 20);
  });

  it("has the rules of DATA-SPEC 2.2", async () => {
    const rules = await SELECT.from(`${NS}.QualificationRules`).where({ ruleVersion_version: 7 });
    const byGroup = {};
    for (const r of rules) (byGroup[r.productGroup_code] ??= []).push(r.requirement_code);
    const same = (group, expected) => assert.deepEqual([...byGroup[group]].sort(), [...expected].sort(), group);
    same("STEEL", ["REG", "QUALQ", "HRQ"]);
    same("INSTALL", ["REG", "QUALQ", "HRQ", "HSEQ", "OTACC"]);
    same("PACK", ["REG", "QUALQ", "HRQ"]);
    same("LOGI", ["REG", "QUALQ", "HRQ", "HSEQ"]);
    assert.equal(Object.keys(byGroup).length, 8);
    for (const [group, reqs] of Object.entries(byGroup)) {
      assert.ok(reqs.length >= 3 && reqs.length <= 6, `${group} has ${reqs.length} rules`);
    }
    const used = new Set(rules.map((r) => r.requirement_code));
    const all = await SELECT.from(`${NS}.Requirements`).columns("code");
    assert.ok(all.every((r) => used.has(r.code)), "every requirement is used by a rule");
    assert.ok(rules.every((r) => Number.isInteger(r.workbookRow)), "every rule carries its workbook row");
  });

  it("has the requirements and owning functions of DATA-SPEC 2.1", async () => {
    const reqs = await SELECT.from(`${NS}.Requirements`);
    const owner = Object.fromEntries(reqs.map((r) => [r.name, [r.type_code, r.owningFunction_code]]));
    assert.deepEqual(owner["HSE questionnaire"], ["QUEST", "HSE"]);
    assert.deepEqual(owner["Access to operational technology"], ["MODQ", "OT"]);
    assert.deepEqual(owner["Supplier registration"], ["REG", "PROC"]);
  });

  it("lists a supplier as qualified for a product group only if it meets every rule of that group (2.3)", async () => {
    const rules = await SELECT.from(`${NS}.QualificationRules`).where({ ruleVersion_version: 7 });
    const states = await SELECT.from(`${NS}.SupplierQualifications`);
    const state = Object.fromEntries(states.map((s) => [`${s.supplier_supplierNumber}/${s.requirement_code}`, s]));
    const met = (s) => s && (s.state_code === "COMPLETE" || (s.state_code === "APPROVED" && (!s.validTo || daysAgo(s.validTo) <= 0)));
    const qualified = await SELECT.from(`${NS}.SupplierProductGroups`);
    assert.ok(qualified.length > 0);
    for (const q of qualified) {
      for (const r of rules.filter((x) => x.productGroup_code === q.productGroup_code)) {
        const s = state[`${q.supplier_supplierNumber}/${r.requirement_code}`];
        assert.ok(met(s), `${q.supplier_supplierNumber} is qualified for ${q.productGroup_code} but ${r.requirement_code} is not met`);
      }
    }
  });

  it("has a qualification state for every requirement that an order of the supplier needs", async () => {
    const rules = await SELECT.from(`${NS}.QualificationRules`).where({ ruleVersion_version: 7 });
    const states = new Set((await SELECT.from(`${NS}.SupplierQualifications`)).map((s) => `${s.supplier_supplierNumber}/${s.requirement_code}`));
    const orders = await SELECT.from(`${NS}.PurchaseOrders`);
    const supplierOf = Object.fromEntries(orders.map((o) => [o.orderNumber, o.supplier_supplierNumber]));
    for (const item of await SELECT.from(`${NS}.PurchaseOrderItems`)) {
      const supplier = supplierOf[item.order_orderNumber];
      for (const r of rules.filter((x) => x.productGroup_code === item.productGroup_code)) {
        assert.ok(states.has(`${supplier}/${r.requirement_code}`), `${supplier} has no state for ${r.requirement_code}`);
      }
    }
  });

  it("has the named suppliers and their states in SAP Ariba SLP (2.3)", async () => {
    const s = async (supplier, requirement) =>
      SELECT.one.from(`${NS}.SupplierQualifications`).where({ supplier_supplierNumber: supplier, requirement_code: requirement });
    const qualifiedFor = async (supplier) =>
      (await SELECT.from(`${NS}.SupplierProductGroups`).where({ supplier_supplierNumber: supplier })).map((q) => q.productGroup_code);

    assert.equal((await s("100482", "REG")).state_code, "COMPLETE");
    assert.equal((await s("100482", "QUALQ")).state_code, "APPROVED");
    assert.equal((await s("100482", "HRQ")).state_code, "APPROVED");
    assert.equal((await s("100482", "HSEQ")).state_code, "NOT_REQUESTED");
    const ot = await s("100482", "OTACC");
    assert.equal(ot.state_code, "WITH_SUPPLIER");
    assert.equal(daysAgo(ot.stateSince), 12);
    assert.deepEqual(await qualifiedFor("100482"), ["STEEL"]);

    assert.deepEqual(await qualifiedFor("100533"), ["PACK"]);

    const hse = await s("100517", "HSEQ");
    assert.equal(hse.state_code, "APPROVED");
    assert.equal(daysAgo(hse.validTo), 30);
    assert.deepEqual(await qualifiedFor("100517"), []);

    assert.deepEqual(await qualifiedFor("100561"), ["ELEC"]);

    const suppliers = await SELECT.from(`${NS}.Suppliers`).where({ supplierNumber: { in: ["100482", "100533", "100517", "100561"] } });
    assert.equal(suppliers.length, 4);
    assert.ok(suppliers.every((x) => x.qualificationStatus_code === "APPROVED"));
  });

  it("has the exception requests of DATA-SPEC 2.5", async () => {
    const reqs = await SELECT.from(`${NS}.ExceptionRequests`);
    const by = (status) => reqs.filter((r) => r.status_code === status);
    assert.equal(by("REQUESTED").length, 2);
    assert.equal(by("CONFIRMED").length, 5);
    assert.equal(by("REJECTED").length, 2);

    const exc1007 = reqs.find((r) => r.requestNumber === "EXC-1007");
    assert.equal(exc1007.order_orderNumber, "4500018736");
    assert.equal(exc1007.function_code, "HSE");
    assert.equal(exc1007.status_code, "REQUESTED");
    assert.equal(daysAgo(exc1007.requestedAt), 2);
    assert.equal(by("REQUESTED").filter((r) => r.function_code !== "HSE").length, 1);

    const confirmedHse = by("CONFIRMED").filter((r) => r.function_code === "HSE");
    assert.equal(confirmedHse.length, 3);
    assert.ok(confirmedHse.every((r) => r.decidedBy === "Jonas Weber"));
    assert.ok(by("CONFIRMED").filter((r) => r.condition).length >= 2);

    const rejectedHse = by("REJECTED").filter((r) => r.function_code === "HSE");
    assert.equal(rejectedHse.length, 1);
    assert.equal(rejectedHse[0].decidedBy, "Jonas Weber");
    assert.ok(by("REJECTED").every((r) => r.reasonOfRejection));

    for (const r of reqs.filter((x) => x.function_code !== "HSE" && x.decidedBy)) {
      assert.notEqual(r.decidedBy, "Jonas Weber");
    }
    assert.ok(reqs.every((r) => /^EXC-1\d{3}$/.test(r.requestNumber)));
    assert.ok(reqs.every((r) => r.validity_code === "THIS_ORDER"));

    // Jonas's inbox at the start: one open task and four completed ones
    const hse = reqs.filter((r) => r.function_code === "HSE");
    assert.equal(hse.filter((r) => r.status_code === "REQUESTED").length, 1);
    assert.equal(hse.filter((r) => r.status_code !== "REQUESTED").length, 4);
  });

  it("follows the content rules for numbers and values (section 5)", async () => {
    const suppliers = await SELECT.from(`${NS}.Suppliers`);
    assert.ok(suppliers.every((s) => /^100\d{3}$/.test(s.supplierNumber)));
    assert.ok(suppliers.every((s) => / (GmbH|AG|KG|SE|GmbH & Co\. KG)$/.test(s.name)));
    const orders = await SELECT.from(`${NS}.PurchaseOrders`);
    assert.ok(orders.every((o) => /^45000187\d{2}$/.test(o.orderNumber)));
    assert.ok(orders.every((o) => Number(o.netValue) >= 2000 && Number(o.netValue) <= 480000), "net values between 2,000 and 480,000 EUR");
  });

  it("has the history of DATA-SPEC section 4", async () => {
    const history = await SELECT.from(`${NS}.HistoryEntries`).orderBy("time");
    const of = (order) => history.filter((h) => h.objectKey === order).map((h) => h.event_code);
    const orders = await SELECT.from(`${NS}.PurchaseOrders`);
    for (const o of orders) assert.ok(of(o.orderNumber).includes("CHECK_RUN"), `${o.orderNumber} has a check run`);
    for (const r of await SELECT.from(`${NS}.ExceptionRequests`)) {
      const events = history.filter((h) => h.detail === r.requestNumber).map((h) => h.event_code);
      assert.ok(events.includes("EXCEPTION_REQUESTED"), r.requestNumber);
      if (r.status_code === "CONFIRMED") assert.ok(events.includes("EXCEPTION_CONFIRMED"), r.requestNumber);
      if (r.status_code === "REJECTED") assert.ok(events.includes("EXCEPTION_REJECTED"), r.requestNumber);
    }
    assert.deepEqual(of("4500018727"), [
      "CHECK_RUN", "WARNING_ISSUED", "EXPLANATION_GIVEN", "EXCEPTION_REQUESTED", "ORDER_SAVED", "EXCEPTION_CONFIRMED", "CHECK_RUN",
    ]);
  });

  it("fixes no date: every date lies within the 90 days before today", async () => {
    const values = [];
    const collect = async (entity, fields) => {
      for (const row of await SELECT.from(`${NS}.${entity}`)) for (const f of fields) if (row[f]) values.push([entity, f, row[f]]);
    };
    await collect("RuleVersions", ["importedAt"]);
    await collect("SupplierQualifications", ["stateSince", "validTo"]);
    await collect("SupplierProductGroups", ["qualifiedSince"]);
    await collect("PurchaseOrders", ["orderDate", "savedAt"]);
    await collect("ExceptionRequests", ["requestedAt", "decidedAt"]);
    await collect("HistoryEntries", ["time"]);
    assert.ok(values.length > 100);
    for (const [entity, field, value] of values) {
      const d = daysAgo(value);
      assert.ok(d >= 0 && d <= 90, `${entity}.${field} = ${value} is ${d} days ago`);
    }
  });

  it("writes no calendar date into the seed files", () => {
    const files = [
      ...readdirSync(path.join(root, "db/data")).map((f) => path.join(root, "db/data", f)),
      ...readdirSync(path.join(root, "db/seed")).map((f) => path.join(root, "db/seed", f)),
    ];
    for (const file of files) {
      assert.doesNotMatch(readFileSync(file, "utf8"), /\b20\d{2}-\d{2}-\d{2}\b/, path.basename(file));
    }
  });
});
