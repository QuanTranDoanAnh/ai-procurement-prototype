// Slice S10: the open items (architecture 4.4, journeys 14.1), tested through the service.
// Demo step E9; acceptance criterion S10-08.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST } = cds.test(root);
const as = (username, locale) => ({ auth: { username, password: "" }, ...(locale ? { headers: { "Accept-Language": locale } } : {}) });
const miriam = as("miriam");
const RS = "/odata/v4/rules";

async function items(user = miriam) {
  const { data } = await GET(`${RS}/OpenItems?$select=ID,kind_code,subject,function_code,operatingCompany_code,ageDays,requestState_code,criticality&$orderby=ID`, user);
  return data.value;
}

describe("E9: the open items of the seed data (S10-08)", () => {
  it("the requests that wait, with function and age", async () => {
    const waiting = (await items()).filter((i) => i.kind_code === "REQUEST_WAITING");
    const byNumber = Object.fromEntries(waiting.map((i) => [i.ID.slice(4), i]));
    for (const n of ["EXC-1007", "EXC-1009", "EXC-1011"]) assert.ok(byNumber[n], `${n} is listed`);
    assert.equal(byNumber["EXC-1007"].function_code, "OT");
    assert.equal(byNumber["EXC-1007"].ageDays, 3);
    assert.equal(byNumber["EXC-1009"].function_code, "HSE");
    assert.equal(byNumber["EXC-1009"].ageDays, 2);
    assert.equal(byNumber["EXC-1007"].requestState_code, "REQUESTED");
    assert.equal(byNumber["EXC-1007"].criticality, 5);
    assert.ok(waiting.every((i) => ["REQUESTED", "RETURNED"].includes(i.requestState_code)));
    assert.ok(!byNumber["EXC-1005"] && !byNumber["EXC-1003"], "decided requests are not listed");
  });

  it("each row names its object, as no row can be opened (Q-007)", async () => {
    for (const i of await items()) {
      if (i.kind_code === "REQUEST_WAITING") {
        // request number · supplier, product group, requirement
        assert.match(i.subject, /^EXC-\d{4} · [^,]+, [^,]+, .+$/, i.ID);
        assert.ok(i.subject.startsWith(i.ID.slice(4)), i.ID);
      } else if (i.kind_code === "CARD_NOT_DELIVERED") {
        assert.match(i.subject, /^EXC-\d{4} · The card for .+ was not delivered \(simulated\): .+$/, i.ID);
      } else if (i.kind_code === "NO_RULE") {
        assert.match(i.subject, /^[^:]+: no signed-off rule/, i.ID);
      } else {
        assert.match(i.subject, /^[^,]+, [^:]+: nobody is named/, i.ID);
        assert.ok(i.function_code && i.operatingCompany_code, i.ID);
      }
    }
  });

  it("the card that was not delivered", async () => {
    const cards = (await items()).filter((i) => i.kind_code === "CARD_NOT_DELIVERED");
    assert.equal(cards.length, 1);
    assert.equal(cards[0].subject, "EXC-1009 · The card for Stefan Roth was not delivered (simulated): the channel did not confirm the delivery");
    assert.equal(cards[0].function_code, "HSE");
  });

  it("the product group in use that no rule covers", async () => {
    const groups = (await items()).filter((i) => i.kind_code === "NO_RULE");
    assert.deepEqual(groups.map((g) => g.ID), ["RULE-DRONE-OPCO_A"]);
    assert.match(groups[0].subject, /^Drone inspection services: no signed-off rule of the active rule version covers this product group$/);
  });

  it("the missing directory entry: Human Rights for Operating Company B", async () => {
    const missing = (await items()).filter((i) => i.kind_code === "NO_REPRESENTATIVE");
    assert.deepEqual(missing.map((m) => [m.function_code, m.operatingCompany_code]), [["HR", "OPCO_B"]]);
    assert.equal(missing[0].subject, "Human Rights, Operating Company B: nobody is named as representative in the approver directory");
  });

  it("the list filters and sorts with the standard query", async () => {
    const { data } = await GET(`${RS}/OpenItems?$filter=kind_code eq 'REQUEST_WAITING' and function_code eq 'OT'&$orderby=ageDays desc`, miriam);
    assert.ok(data.value.length >= 2);
    assert.ok(data.value.every((i) => i.kind_code === "REQUEST_WAITING" && i.function_code === "OT"));
    assert.deepEqual([...data.value].map((i) => i.ageDays), [...data.value].map((i) => i.ageDays).sort((a, b) => b - a));
  });

  it("texts in German", async () => {
    const card = (await items(as("miriam", "de"))).find((i) => i.kind_code === "CARD_NOT_DELIVERED");
    assert.equal(card.subject, "EXC-1009 · Die Karte für Stefan Roth wurde nicht zugestellt (simuliert): der Kanal hat die Zustellung nicht bestätigt");
  });

  it("the list offers no action: it cannot be changed through the service", async () => {
    const meta = cds.model.definitions["RuleService.OpenItems"];
    assert.equal(meta["@readonly"], true);
    assert.equal(Object.keys(meta.actions ?? {}).length, 0);
    await assert.rejects(POST(`${RS}/OpenItems`, { ID: "X", subject: "x" }, miriam), (e) => (e.response?.status ?? e.status) === 405);
  });
});
