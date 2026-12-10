// Slice S12: the demo script runs twice in a row with a reset in between (S12-01, Z2). The run
// follows the order of the demo script, A, C, B, D, E, F, through the services and as the user
// of each step. The first run is in English, the second in German; the outcome is the same.
// The single steps are tested in detail by the tests of slices S6 to S11; this test checks that
// they run one after the other on one set of data, and again after the reset.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cds from "@sap/cds";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { GET, POST, PATCH } = cds.test(root);
const R = "/odata/v4/readiness";
const S = "/odata/v4/slp";
const D = "/odata/v4/decisions";
const RS = "/odata/v4/rules";
const IS = "/odata/v4/inquiry";

const reqKey = (scope, group, requirement) => `ScopeRequirements(scope_ID='${scope}',productGroup_code='${group}',requirement_code='${requirement}')`;
const itemUrl = (r, active = true) => `${R}/PurchaseRequisitionItems(requisitionNumber='${r}',itemNumber=10,IsActiveEntity=${active})`;
const questionnaire = (supplier, requirement) => `${S}/SlpQuestionnaires(supplier_supplierNumber='${supplier}',requirement_code='${requirement}')`;
const proposal = (row) => `${RS}/RuleProposals(ruleVersion_version='2027-01',tab_code='HSE',workbookRow=${row})`;
const inDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

function users(locale) {
  const as = (username) => ({ auth: { username, password: "" }, headers: { "Accept-Language": locale } });
  return { anna: as("anna"), jonas: as("jonas"), katrin: as("katrin"), miriam: as("miriam"), ben: as("ben") };
}

async function groups(scope, user) {
  const { data } = await GET(`${R}/SupplierScopes('${scope}')?$select=ID,coverageText,ruleVersion&$expand=productGroups($select=productGroup_code,status_code)`, user);
  return { ...Object.fromEntries(data.productGroups.map((g) => [g.productGroup_code, g.status_code])), coverage: data.coverageText, version: data.ruleVersion };
}
async function requirement(scope, group, code, user) {
  return (await GET(`${R}/${reqKey(scope, group, code)}?$select=state_code,request_requestNumber`, user)).data;
}
const itemStatus = async (r, user) => (await GET(`${itemUrl(r)}?$select=status_code`, user)).data.status_code;
const refusedStatus = (promise) => promise.then(() => 0, (e) => e.response?.status ?? e.status);

/** The demo script from A1 to F12, the steps that change data and what they must show. */
function demo(locale) {
  const { anna, jonas, katrin, miriam, ben } = users(locale);
  let requestNumber;

  it(`A1 to A5 (${locale}): readiness of Nordwind Metall GmbH, the HSE questionnaire sent in SAP Ariba SLP (simulated)`, async () => {
    const { data } = await GET(`${R}/SupplierScopes?$select=ID&$filter=supplier_supplierNumber ne null`, anna);
    assert.ok(data.value.length >= 18);
    const start = await groups("SCP-0001", anna);
    assert.deepEqual([start.STEEL, start.INSTALL, start.version], ["READY", "GAP", "2026-12"]);
    await POST(`${questionnaire("100482", "HSEQ")}/SlpService.sendQuestionnaire`, {}, anna);
    assert.equal((await requirement("SCP-0001", "INSTALL", "HSEQ", anna)).state_code, "IN_PROGRESS");
    assert.equal((await groups("SCP-0001", anna)).INSTALL, "GAP");
  });

  it(`A7 (${locale}): a product group added to Alpenblick Verpackung KG is determined at once`, async () => {
    await POST(`${R}/SupplierScopes('SCP-0002')/ReadinessService.addProductGroup`, { productGroup: "LOGI" }, anna);
    const g = await groups("SCP-0002", anna);
    assert.deepEqual([g.PACK, g.LOGI], ["READY", "GAP"]);
  });

  it(`C1 to C3 (${locale}): Anna requests the exception for the OT access questionnaire; Ben cannot request a second`, async () => {
    const { data: card } = await POST(`${R}/${reqKey("SCP-0001", "INSTALL", "OTACC")}/ReadinessService.prepareExceptionRequest`, {}, anna);
    assert.equal(card.aiGenerated, true);
    await POST(`${R}/confirmAction`, { action: card.id, justification: `${card.content} Edited by Anna.` }, anna);
    const r = await requirement("SCP-0001", "INSTALL", "OTACC", anna);
    assert.equal(r.state_code, "EXCEPTION_PENDING");
    requestNumber = r.request_requestNumber;
    assert.match(requestNumber, /^EXC-\d{4}$/);
    assert.notEqual(await refusedStatus(POST(`${R}/${reqKey("SCP-0001", "INSTALL", "OTACC")}/ReadinessService.prepareExceptionRequest`, {}, ben)), 0);
  });

  it(`B1 to B4 (${locale}): requisition 10004512 warns, asks for a justification and saves with it`, async () => {
    assert.equal(await itemStatus("10004512", anna), "GAP");
    await POST(`${itemUrl("10004512")}/ReadinessService.draftEdit`, { PreserveChanges: true }, anna);
    const first = await refusedStatus(POST(`${itemUrl("10004512", false)}/ReadinessService.draftActivate`, {}, anna));
    assert.ok(first >= 400 && first < 500, `the first save is refused with a warning (${first})`);
    await PATCH(itemUrl("10004512", false), { justification: "Line restart on Monday; the HSE questionnaire was sent today." }, anna);
    const saved = await POST(`${itemUrl("10004512", false)}/ReadinessService.draftActivate`, {}, anna);
    assert.equal(saved.status, 200);
    const { data: target } = await POST(`${itemUrl("10004512")}/ReadinessService.readinessTarget`, { forException: false }, anna);
    assert.ok(target);
  });

  it(`D1 to D6 (${locale}): Jonas confirms the exception; after the approval in SAP Ariba SLP (simulated) both groups are covered`, async () => {
    const { data: list } = await GET(`${D}/ExceptionRequests?$select=requestNumber`, jonas);
    assert.ok(list.value.some((r) => r.requestNumber === requestNumber), "the new card is addressed to Jonas");
    await POST(`${D}/ExceptionRequests('${requestNumber}')/DecisionService.confirmException`, { reason: "Mechanical work only, accompanied on site.", reviewDate: inDays(365) }, jonas);
    assert.equal((await requirement("SCP-0001", "INSTALL", "OTACC", anna)).state_code, "EXCEPTION_CONFIRMED");
    assert.equal((await groups("SCP-0001", anna)).INSTALL, "GAP");
    await POST(`${questionnaire("100482", "HSEQ")}/SlpService.approveQuestionnaire`, {}, anna);
    assert.equal((await groups("SCP-0001", anna)).INSTALL, "EXCEPTION_CONFIRMED");
    assert.equal(await itemStatus("10004512", anna), "EXCEPTION_CONFIRMED");
  });

  it(`D7 to D10 (${locale}): return and answer, rejection, missing review date, own request`, async () => {
    await POST(`${D}/ExceptionRequests('EXC-1007')/DecisionService.returnWithQuestion`, { question: "Does the supplier connect any device to the plant network?" }, jonas);
    await POST(`${R}/${reqKey("SCP-0010", "INSTALL", "OTACC")}/ReadinessService.answerQuestion`, { answer: "No, mechanical parts only." }, anna);
    assert.equal((await requirement("SCP-0010", "INSTALL", "OTACC", anna)).state_code, "EXCEPTION_PENDING");
    await POST(`${D}/ExceptionRequests('EXC-1009')/DecisionService.rejectException`, { reason: "The questionnaire is needed." }, katrin);
    assert.equal(await refusedStatus(POST(`${D}/ExceptionRequests('EXC-1007')/DecisionService.confirmException`, { reason: "x", reviewDate: null }, jonas)), 400);
  });

  it(`E1 to E9 (${locale}): Katrin decides the HSE proposals and signs off, Miriam activates 2027-01`, async () => {
    assert.notEqual(await refusedStatus(POST(`${RS}/TabReviews(ruleVersion_version='2027-01',tab_code='HSE')/RuleService.signOffTab`, {}, katrin)), 0, "E10");
    await POST(`${proposal(302)}/RuleService.acceptProposal`, {}, katrin);
    await POST(`${proposal(245)}/RuleService.correctProposal`, { conditionType: "serviceOnSite", conditionValue: "" }, katrin);
    await POST(`${RS}/TabReviews(ruleVersion_version='2027-01',tab_code='HSE')/RuleService.signOffTab`, {}, katrin);
    await POST(`${RS}/RuleVersions('2027-01')/RuleService.activate`, {}, miriam);
    const g = await groups("SCP-0006", anna);
    assert.deepEqual([g.INSTALL, g.version], ["GAP", "2027-01"]);
    assert.equal((await requirement("SCP-0006", "INSTALL", "CDM", anna)).state_code, "MISSING");
    const { data: open } = await GET(`${RS}/OpenItems?$select=kind_code`, miriam);
    assert.ok(open.value.some((o) => o.kind_code === "REQUEST_WAITING"), "E9");
  });

  it(`F1 to F12 (${locale}): M1 answered, M4 routed with its holding reply`, async () => {
    const { data: card } = await POST(`${IS}/InquiryMessages('M1')/InquiryService.prepareSend`, {}, anna);
    await POST(`${IS}/approveAndSend`, { action: card.id, text: card.content.replace("Kind regards", "Best regards") }, anna);
    const { data: route } = await POST(`${IS}/InquiryMessages('M4')/InquiryService.prepareRoute`, {}, anna);
    await POST(`${IS}/route`, { action: route.id, summary: route.content }, anna);
    const { data: hold } = await POST(`${IS}/InquiryMessages('M4')/InquiryService.prepareSend`, {}, anna);
    await POST(`${IS}/approveAndSend`, { action: hold.id, text: hold.content }, anna);
    const { data } = await GET(`${IS}/InquiryMessages?$select=messageId,state_code&$filter=messageId eq 'M1' or messageId eq 'M4'&$orderby=messageId`, anna);
    assert.deepEqual(data.value.map((m) => m.state_code), ["ANSWERED", "ROUTED"]);
  });
}

describe("S12-01: the demo script, reset, and the demo script again", () => {
  describe("first run, English", () => demo("en"));

  describe("Z2: reset", () => {
    it("restores the initial state through the action of the presenter", async () => {
      await POST(`${S}/resetDemoData`, {}, users("en").miriam);
      const { anna } = users("en");
      assert.deepEqual([(await groups("SCP-0001", anna)).INSTALL, (await groups("SCP-0001", anna)).version], ["GAP", "2026-12"]);
      assert.equal(await itemStatus("10004512", anna), "GAP");
    });
  });

  describe("second run, German", () => demo("de"));
});
