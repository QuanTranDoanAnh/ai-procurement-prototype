// Tests of the readiness service through OData, without the UI (S1-02, S1-04, S1-07, rules of the
// architecture document, section 4.1, that S1 builds).
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST, PATCH, DELETE } = cds.test(root);
const as = (username, headers = {}) => ({ auth: { username, password: "" }, headers });
const anna = as("anna");
const order = (n, active = true) => `/odata/v4/readiness/PurchaseOrders(orderNumber='${n}',IsActiveEntity=${active})`;
const item = (n, i) => `${order(n, false)}/items(order_orderNumber='${n}',itemNumber=${i},IsActiveEntity=false)`;
const status = (p) => p.then((r) => r.status, (e) => e.response?.status ?? e.status);
const messages = (r) => JSON.parse(r.headers["sap-messages"] ?? "[]");

async function readiness(n, active = true, headers = {}) {
  const { data } = await GET(`${order(n, active)}?$select=readinessStatus_code,openGapCount,readinessCriticality,readinessText,warningText`, as("anna", headers));
  return data;
}

before(async () => {
  // The service determines every result after the seed data is loaded (srv/server.js)
  await new Promise((resolve) => setTimeout(resolve, 100));
});

describe("S1-01 readiness of the named orders (A1, A2, A3, A14, A16)", () => {
  it("shows 4500018731 with 2 gaps in the critical state and the warning of A2", async () => {
    const r = await readiness("4500018731");
    assert.equal(r.readinessStatus_code, "GAPS");
    assert.equal(r.openGapCount, 2);
    assert.equal(r.readinessCriticality, 2);
    assert.equal(r.readinessText, "2 gaps");
    assert.equal(
      r.warningText,
      "Nordwind Metall GmbH is qualified for Steel components. This order is for On-site installation services, which needs 5 qualifications; 2 of them are not complete. You can still save the order.",
    );
  });

  it("lists the five requirements of the demo script with state and result (A3, A16)", async () => {
    const { data } = await GET(
      `${order("4500018731")}/readinessResults?$select=requirement_code,slpState_code,result_code,exceptionState_code,stateText&$orderby=workbookRow`,
      anna,
    );
    const rows = Object.fromEntries(data.value.map((r) => [r.requirement_code, r]));
    assert.deepEqual(Object.keys(rows).sort(), ["HRQ", "HSEQ", "OTACC", "QUALQ", "REG"]);
    assert.equal(rows.REG.result_code, "MET");
    assert.equal(rows.QUALQ.result_code, "MET");
    assert.equal(rows.HRQ.result_code, "MET");
    assert.equal(rows.HSEQ.result_code, "GAP_MISSING");
    assert.equal(rows.HSEQ.slpState_code, "NOT_REQUESTED");
    assert.equal(rows.OTACC.result_code, "GAP_IN_PROGRESS");
    assert.equal(rows.OTACC.stateText, "With the supplier for 12 days");
    assert.equal(rows.OTACC.exceptionState_code, "NONE");
  });

  it("shows 4500018744 as Complete in the positive state, without a warning (A14)", async () => {
    const r = await readiness("4500018744");
    assert.equal(r.readinessStatus_code, "COMPLETE");
    assert.equal(r.readinessCriticality, 3);
    assert.equal(r.readinessText, "Complete");
    assert.equal(r.warningText, null);
  });

  it("shows 4500018727 as Exception confirmed in the information state, without a warning", async () => {
    const r = await readiness("4500018727");
    assert.equal(r.readinessStatus_code, "EXCEPTION_CONFIRMED");
    assert.equal(r.readinessCriticality, 5);
    assert.equal(r.warningText, null);
  });

  it("gives the texts in German", async () => {
    const r = await readiness("4500018731", true, { "Accept-Language": "de" });
    assert.equal(r.readinessText, "2 Lücken");
    assert.match(r.warningText, /^Nordwind Metall GmbH ist für Stahlkomponenten qualifiziert/);
  });

  it("never uses the negative (error) state for a readiness value (S1-04)", async () => {
    const { data } = await GET("/odata/v4/readiness/PurchaseOrders?$filter=IsActiveEntity eq true&$select=readinessCriticality", anna);
    const results = await GET("/odata/v4/readiness/ReadinessResults?$select=criticality", anna);
    for (const c of [...data.value.map((o) => o.readinessCriticality), ...results.data.value.map((r) => r.criticality)]) {
      assert.ok([2, 3, 5].includes(c), `criticality ${c}`);
    }
  });
});

describe("S1-07 filters and search of the list", () => {
  const list = (query) => GET(`/odata/v4/readiness/PurchaseOrders?$filter=IsActiveEntity eq true${query}&$select=orderNumber`, anna);

  it("filters by qualification readiness", async () => {
    const { data } = await list(" and readinessStatus_code eq 'GAPS'");
    assert.ok(data.value.some((o) => o.orderNumber === "4500018731"));
    assert.ok(!data.value.some((o) => o.orderNumber === "4500018744"));
  });

  it("filters by supplier, product group and order date", async () => {
    assert.ok((await list(" and supplier_supplierNumber eq '100482'")).data.value.every((o) => ["4500018702", "4500018731", "4500018732"].includes(o.orderNumber)));
    assert.ok((await list(" and productGroup_code eq 'PACK'")).data.value.some((o) => o.orderNumber === "4500018744"));
    assert.ok((await list(" and orderDate ge 2000-01-01")).data.value.length > 0);
  });

  it("finds an order by its number", async () => {
    const { data } = await GET("/odata/v4/readiness/PurchaseOrders?$filter=IsActiveEntity eq true&$search=4500018744&$select=orderNumber", anna);
    assert.deepEqual(data.value.map((o) => o.orderNumber), ["4500018744"]);
  });
});

describe("Orders are edited, not created or deleted (review of S0)", () => {
  it("refuses to create an order", async () => {
    assert.equal(await status(POST("/odata/v4/readiness/PurchaseOrders", { orderNumber: "4500019999" }, anna)), 405);
  });

  it("refuses to delete an order", async () => {
    assert.equal(await status(DELETE(order("4500018744"), anna)), 405);
  });
});

describe("S1-04 and A13: edit, recalculate, save", () => {
  it("recalculates the draft when the product group of an item changes, and discarding keeps the order (A13)", async () => {
    await POST(`${order("4500018732")}/ReadinessService.draftEdit`, { PreserveChanges: true }, anna);
    assert.equal((await readiness("4500018732", false)).readinessText, "2 gaps");
    await PATCH(item("4500018732", 10), { productGroup_code: "STEEL" }, anna);
    const draft = await readiness("4500018732", false);
    assert.equal(draft.readinessStatus_code, "COMPLETE");
    assert.equal(draft.warningText, null);
    await DELETE(order("4500018732", false), anna);
    assert.equal((await readiness("4500018732")).readinessStatus_code, "GAPS");
  });

  it("saves an order with gaps and returns a warning with their number (S1-04)", async () => {
    await POST(`${order("4500018731")}/ReadinessService.draftEdit`, { PreserveChanges: true }, anna);
    const saved = await POST(`${order("4500018731", false)}/ReadinessService.draftActivate`, {}, anna);
    assert.equal(saved.status, 200);
    const warning = messages(saved).find((m) => m.numericSeverity === 3);
    assert.equal(warning?.message, "The order was saved. 2 required qualifications are not complete. Nothing is blocked.");
    const { data } = await GET(`${order("4500018731")}/history?$orderby=time desc&$select=event_code,person`, anna);
    assert.equal(data.value[0].event_code, "ORDER_SAVED");
    assert.equal(data.value[0].person, "Anna Becker");
  });

  it("records check run and warning issued when the result changes on save", async () => {
    await POST(`${order("4500018744")}/ReadinessService.draftEdit`, { PreserveChanges: true }, anna);
    await PATCH(item("4500018744", 10), { productGroup_code: "INSTALL" }, anna);
    const saved = await POST(`${order("4500018744", false)}/ReadinessService.draftActivate`, {}, anna);
    assert.equal(saved.status, 200);
    const { data } = await GET(`${order("4500018744")}/history?$orderby=time desc&$top=3&$select=event_code`, anna);
    assert.deepEqual(data.value.map((h) => h.event_code).sort(), ["CHECK_RUN", "ORDER_SAVED", "WARNING_ISSUED"]);
  });
});

describe("S1-02 every value comes from the check", () => {
  it("follows a changed state in SAP Ariba SLP when the order is edited", async () => {
    await cds.ql.UPDATE("ws.procurement.SupplierQualifications")
      .set({ state_code: "APPROVED" })
      .where({ supplier_supplierNumber: "100482", requirement_code: "HSEQ" });
    await POST(`${order("4500018702")}/ReadinessService.draftEdit`, { PreserveChanges: true }, anna);
    await PATCH(item("4500018702", 10), { productGroup_code: "INSTALL" }, anna);
    const draft = await readiness("4500018702", false);
    assert.equal(draft.openGapCount, 1); // only OT access is open now
    await DELETE(order("4500018702", false), anna);
  });

  it("follows a changed rule", async () => {
    await cds.ql.DELETE.from("ws.procurement.QualificationRules").where({ productGroup_code: "STEEL", requirement_code: "HRQ" });
    await cds.ql.INSERT.into("ws.procurement.QualificationRules").entries({
      ruleVersion_version: 7, productGroup_code: "STEEL", requirement_code: "CYBQ", workbookRow: 99,
    });
    await POST(`${order("4500018703")}/ReadinessService.draftEdit`, { PreserveChanges: true }, anna);
    const draft = await readiness("4500018703", false);
    assert.equal(draft.readinessStatus_code, "GAPS");
    await DELETE(order("4500018703", false), anna);
  });

  it("no seed file holds a readiness result", () => {
    const files = [
      ...readdirSync(path.join(root, "db", "data")).map((f) => path.join(root, "db", "data", f)),
      ...readdirSync(path.join(root, "db", "seed")).map((f) => path.join(root, "db", "seed", f)),
    ];
    assert.ok(!files.some((f) => /ReadinessResults/.test(path.basename(f))));
    // The code lists name the possible values (Met, Gap: missing, …), and a prepared text records
    // the result it was written for (writtenFor, architecture section 2.2) so that an outdated
    // text is not shown. Neither is a result of an order.
    const codeLists = /ReadinessResultTypes|ReadinessStatuses|PreparedTexts/;
    for (const f of files.filter((file) => !codeLists.test(path.basename(file)))) {
      const content = readFileSync(f, "utf8");
      assert.doesNotMatch(content, /GAP_MISSING|GAP_IN_PROGRESS|GAP_EXPIRED|readinessStatus|openGapCount/, f);
    }
  });
});

describe("Open in SAP Ariba (simulated)", () => {
  it("says what it would open and changes nothing", async () => {
    const r = await POST(
      `${order("4500018731")}/readinessResults(order_orderNumber='4500018731',requirement_code='OTACC',IsActiveEntity=true)/ReadinessService.openInAriba`,
      {},
      anna,
    );
    assert.equal(r.status, 204);
    assert.match(messages(r)[0].message, /opens supplier 100482 \(Nordwind Metall GmbH\) in SAP Ariba.*\(simulated\)/);
  });
});
