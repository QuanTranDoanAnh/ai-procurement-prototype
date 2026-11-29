// Seed data whose dates depend on the day the service starts (DATA-SPEC section 5:
// "Compute dates relative to the start date of the service, not as fixed dates").
// Every date below is an offset in days before the start of the service. No date is
// written as a fixed calendar date. Code lists, requirements, rules and suppliers are
// in db/data/*.csv because they carry no date.

const ANNA = "Anna Becker";
const JONAS = "Jonas Weber";
const MIRIAM = "Miriam Scholz";

export const ruleVersions = [
  { version: 7, importedDaysAgo: 20, importedBy: MIRIAM, active: true },
];

// State of each requirement for each supplier in SAP Ariba SLP (simulated).
// [supplier, requirement, state, state since (days ago), valid to (days ago, optional)]
export const supplierQualifications = [
  // Nordwind Metall GmbH: qualified for Steel components; two gaps for On-site installation services
  ["100482", "REG", "COMPLETE", 84],
  ["100482", "QUALQ", "APPROVED", 71],
  ["100482", "HRQ", "APPROVED", 66],
  ["100482", "HSEQ", "NOT_REQUESTED", 84],
  ["100482", "OTACC", "WITH_SUPPLIER", 12],
  // Alpenblick Verpackung KG: all requirements of Packaging materials met
  ["100533", "REG", "COMPLETE", 88],
  ["100533", "QUALQ", "APPROVED", 63],
  ["100533", "HRQ", "APPROVED", 59],
  // Rheintal Logistik AG: HSE questionnaire approved but expired 30 days ago
  ["100517", "REG", "COMPLETE", 87],
  ["100517", "QUALQ", "APPROVED", 72],
  ["100517", "HRQ", "APPROVED", 68],
  ["100517", "HSEQ", "APPROVED", 89, 30],
  // Hansekontor Elektronik GmbH: Electronic components met; one gap for IT services and software
  ["100561", "REG", "COMPLETE", 86],
  ["100561", "QUALQ", "APPROVED", 70],
  ["100561", "HRQ", "APPROVED", 64],
  ["100561", "QMEVID", "APPROVED", 61],
  ["100561", "HAZMAT", "APPROVED", 57],
  ["100561", "CYBQ", "APPROVED", 55],
  ["100561", "DPQ", "APPROVED", 52],
  ["100561", "REMOTE", "NOT_REQUESTED", 86],
  ["100561", "PERSDATA", "APPROVED", 50],
  // Bodensee Präzisionsteile GmbH: Steel components met
  ["100411", "REG", "COMPLETE", 85],
  ["100411", "QUALQ", "APPROVED", 69],
  ["100411", "HRQ", "APPROVED", 62],
  // Weserland Industriebau GmbH & Co. KG: installation and steel met; on-site safety in approval
  ["100436", "REG", "COMPLETE", 83],
  ["100436", "QUALQ", "APPROVED", 74],
  ["100436", "HRQ", "APPROVED", 67],
  ["100436", "HSEQ", "APPROVED", 60],
  ["100436", "OTACC", "APPROVED", 48],
  ["100436", "ONSITE", "IN_APPROVAL", 9],
  // Taunus Datentechnik AG: IT services and software met
  ["100458", "REG", "COMPLETE", 82],
  ["100458", "CYBQ", "APPROVED", 65],
  ["100458", "DPQ", "APPROVED", 58],
  ["100458", "REMOTE", "APPROVED", 54],
  ["100458", "PERSDATA", "APPROVED", 49],
  // Salzach Anlagentechnik GmbH: steel met; HSE requested and OT access not requested
  ["100497", "REG", "COMPLETE", 81],
  ["100497", "QUALQ", "APPROVED", 73],
  ["100497", "HRQ", "APPROVED", 65],
  ["100497", "HSEQ", "REQUESTED", 34],
  ["100497", "OTACC", "NOT_REQUESTED", 81],
  // Emmental Feinmechanik AG: electronic components met; on-site safety not requested
  ["100504", "REG", "COMPLETE", 80],
  ["100504", "QUALQ", "APPROVED", 70],
  ["100504", "HRQ", "APPROVED", 63],
  ["100504", "QMEVID", "APPROVED", 56],
  ["100504", "HAZMAT", "APPROVED", 51],
  ["100504", "ONSITE", "NOT_REQUESTED", 80],
  // Spreewald Gebäudeservice GmbH: facility services met
  ["100526", "REG", "COMPLETE", 79],
  ["100526", "HRQ", "APPROVED", 66],
  ["100526", "HSEQ", "APPROVED", 60],
  ["100526", "ONSITE", "APPROVED", 53],
  // Lechtal Kunststoffverpackungen GmbH: quality questionnaire requested
  ["100549", "REG", "COMPLETE", 78],
  ["100549", "QUALQ", "REQUESTED", 21],
  ["100549", "HRQ", "APPROVED", 61],
  // Mainfranken Ingenieurbüro GmbH: engineering met; data protection questionnaire expired
  ["100572", "REG", "COMPLETE", 77],
  ["100572", "QUALQ", "APPROVED", 69],
  ["100572", "HRQ", "APPROVED", 62],
  ["100572", "ONSITE", "APPROVED", 55],
  ["100572", "CYBQ", "APPROVED", 50],
  ["100572", "DPQ", "EXPIRED", 15, 15],
  ["100572", "REMOTE", "APPROVED", 47],
  ["100572", "PERSDATA", "APPROVED", 45],
  // Nordsee Spedition KG: logistics met; on-site safety not requested
  ["100588", "REG", "COMPLETE", 76],
  ["100588", "QUALQ", "APPROVED", 68],
  ["100588", "HRQ", "APPROVED", 63],
  ["100588", "HSEQ", "APPROVED", 57],
  ["100588", "ONSITE", "NOT_REQUESTED", 76],
  // Inntal Elektrotechnik GmbH: hazardous materials with the supplier
  ["100593", "REG", "COMPLETE", 75],
  ["100593", "QUALQ", "APPROVED", 67],
  ["100593", "HRQ", "APPROVED", 60],
  ["100593", "QMEVID", "APPROVED", 52],
  ["100593", "HAZMAT", "WITH_SUPPLIER", 18],
];

// Product groups a supplier is qualified for (supplier, product group, qualified since in days ago).
// A supplier is listed only if it meets every rule of the group (checked by test/seed.test.js).
export const supplierProductGroups = [
  ["100482", "STEEL", 66],
  ["100533", "PACK", 59],
  ["100561", "ELEC", 57],
  ["100411", "STEEL", 62],
  ["100436", "INSTALL", 48],
  ["100436", "STEEL", 67],
  ["100458", "ITSW", 49],
  ["100497", "STEEL", 65],
  ["100504", "ELEC", 51],
  ["100526", "FAC", 53],
  ["100572", "ENG", 55],
  ["100588", "LOGI", 57],
];

// Purchase orders. items: [short text, product group, quantity, unit, net price]
export const purchaseOrders = [
  // Named orders of DATA-SPEC section 2.4
  { orderNumber: "4500018731", supplier: "100482", group: "P10", daysAgo: 3, createdBy: ANNA,
    items: [["Installation of steel platforms at the plant", "INSTALL", 1, "EA", 148500]] },
  { orderNumber: "4500018732", supplier: "100482", group: "P10", daysAgo: 3, createdBy: ANNA,
    items: [["Installation of steel platforms at the plant", "INSTALL", 1, "EA", 62400]] },
  { orderNumber: "4500018744", supplier: "100533", group: "P20", daysAgo: 1, createdBy: ANNA,
    items: [["Corrugated shipping boxes 600 x 400 x 400 mm", "PACK", 12000, "EA", 1.18],
            ["Stretch film 23 µm, 500 mm", "PACK", 240, "EA", 21.5]] },
  { orderNumber: "4500018736", supplier: "100517", group: "P30", daysAgo: 6, createdBy: ANNA,
    items: [["Road freight Rosenheim to Linz, full truckloads, Q1", "LOGI", 36, "EA", 1240]] },
  { orderNumber: "4500018727", supplier: "100561", group: "P40", daysAgo: 41, createdBy: ANNA,
    items: [["Maintenance of test bench software, 12 months", "ITSW", 12, "EA", 2950],
            ["Remote support hours for test bench software", "ITSW", 40, "H", 118]] },

  // Complete
  { orderNumber: "4500018702", supplier: "100482", group: "P10", daysAgo: 58, createdBy: ANNA,
    items: [["Steel brackets S235, hot-dip galvanised", "STEEL", 2400, "EA", 7.85]] },
  { orderNumber: "4500018719", supplier: "100533", group: "P20", daysAgo: 30, createdBy: "Felix Brandt",
    items: [["Pallet covers, recycled PE", "PACK", 3000, "EA", 1.42]] },
  { orderNumber: "4500018712", supplier: "100561", group: "P40", daysAgo: 45, createdBy: ANNA,
    items: [["Control boards for conveyor drives", "ELEC", 320, "EA", 186],
            ["Cable harness for control cabinet", "ELEC", 320, "EA", 42.3]] },
  { orderNumber: "4500018703", supplier: "100411", group: "P10", daysAgo: 57, createdBy: "Felix Brandt",
    items: [["Turned shafts 42CrMo4, ground", "STEEL", 600, "EA", 64.9]] },
  { orderNumber: "4500018706", supplier: "100436", group: "P10", daysAgo: 52, createdBy: ANNA,
    items: [["Assembly of conveyor frame at the plant", "INSTALL", 1, "EA", 87600],
            ["Steel frame parts for conveyor", "STEEL", 1, "EA", 41200]] },
  { orderNumber: "4500018708", supplier: "100458", group: "P40", daysAgo: 50, createdBy: "Sabine Krüger",
    items: [["Licences for quality inspection software, 12 months", "ITSW", 45, "EA", 420]] },
  { orderNumber: "4500018721", supplier: "100458", group: "P40", daysAgo: 27, createdBy: "Sabine Krüger",
    items: [["Interface adaptation for warehouse system", "ITSW", 96, "H", 135]] },
  { orderNumber: "4500018725", supplier: "100497", group: "P10", daysAgo: 22, createdBy: ANNA,
    items: [["Welded base frames for pumps", "STEEL", 40, "EA", 1380]] },
  { orderNumber: "4500018713", supplier: "100504", group: "P40", daysAgo: 44, createdBy: "Felix Brandt",
    items: [["Precision encoders, 2048 pulses", "ELEC", 150, "EA", 238]] },
  { orderNumber: "4500018705", supplier: "100526", group: "P50", daysAgo: 54, createdBy: "Sabine Krüger",
    items: [["Building cleaning, administration building, 6 months", "FAC", 6, "EA", 9850]] },
  { orderNumber: "4500018709", supplier: "100572", group: "P60", daysAgo: 49, createdBy: ANNA,
    items: [["Structural analysis of mezzanine floor", "ENG", 1, "EA", 18400]] },
  { orderNumber: "4500018704", supplier: "100588", group: "P30", daysAgo: 55, createdBy: "Felix Brandt",
    items: [["Container transport Bremerhaven to plant", "LOGI", 24, "EA", 865]] },
  { orderNumber: "4500018718", supplier: "100588", group: "P30", daysAgo: 31, createdBy: ANNA,
    items: [["Groupage freight, weekly tour, Q1", "LOGI", 13, "EA", 1720]] },

  // With gaps
  { orderNumber: "4500018741", supplier: "100517", group: "P30", daysAgo: 4, createdBy: "Felix Brandt",
    items: [["Express freight of spare parts to Graz", "LOGI", 1, "EA", 3860]] },
  { orderNumber: "4500018729", supplier: "100504", group: "P60", daysAgo: 12, createdBy: ANNA,
    items: [["Commissioning support for assembly line at the plant", "ENG", 120, "H", 142]] },
  { orderNumber: "4500018723", supplier: "100436", group: "P60", daysAgo: 25, createdBy: ANNA,
    items: [["Engineering of hall crane foundations", "ENG", 1, "EA", 26900]] },
  { orderNumber: "4500018735", supplier: "100572", group: "P40", daysAgo: 9, createdBy: "Sabine Krüger",
    items: [["Configuration of maintenance planning software", "ITSW", 160, "H", 128]] },
  { orderNumber: "4500018733", supplier: "100549", group: "P20", daysAgo: 8, createdBy: ANNA,
    items: [["Blister trays, PET, customised", "PACK", 25000, "EA", 0.64],
            ["Tooling for blister trays", "PACK", 1, "EA", 7800]] },

  // All gaps covered by confirmed exceptions
  { orderNumber: "4500018710", supplier: "100497", group: "P10", daysAgo: 47, createdBy: ANNA,
    items: [["Installation of pump skids at the plant", "INSTALL", 1, "EA", 412300]] },
  { orderNumber: "4500018720", supplier: "100593", group: "P40", daysAgo: 29, createdBy: "Felix Brandt",
    items: [["Potting compound for sensor modules", "ELEC", 800, "KG", 31.6]] },
  { orderNumber: "4500018714", supplier: "100588", group: "P50", daysAgo: 43, createdBy: "Sabine Krüger",
    items: [["Waste disposal service at the plant, 6 months", "FAC", 6, "EA", 4150]] },
];

// Exception register (DATA-SPEC section 2.5). Days ago for requested and decided.
export const exceptionRequests = [
  { requestNumber: "EXC-1001", order: "4500018710", requirement: "HSEQ", function: "HSE",
    requestedBy: ANNA, requestedDaysAgo: 46, status: "CONFIRMED", decidedBy: JONAS, decidedDaysAgo: 45,
    justification: "The pump skids must be installed during the planned shutdown. The HSE questionnaire has been sent to the supplier and is being answered in parallel.",
    condition: "The supplier's site manager attends the safety briefing before work starts." },
  { requestNumber: "EXC-1002", order: "4500018710", requirement: "OTACC", function: "OT",
    requestedBy: ANNA, requestedDaysAgo: 46, status: "CONFIRMED", decidedBy: "Daniel Seidel", decidedDaysAgo: 44,
    justification: "The installation touches the pump control only through the existing local panel. The OT questionnaire will be requested after the shutdown.",
    condition: "Access to the plant network only with an escort from the OT team." },
  { requestNumber: "EXC-1003", order: "4500018727", requirement: "REMOTE", function: "CYB",
    requestedBy: ANNA, requestedDaysAgo: 40, status: "CONFIRMED", decidedBy: "Tobias Krämer", decidedDaysAgo: 38,
    justification: "Remote support is needed for the test bench software from the start of the maintenance contract. The questionnaire on remote access has been requested in parallel.",
    condition: "Remote sessions only through the customer's jump host, each session logged." },
  { requestNumber: "EXC-1004", order: "4500018723", requirement: "ONSITE", function: "HSE",
    requestedBy: ANNA, requestedDaysAgo: 24, status: "REJECTED", decidedBy: JONAS, decidedDaysAgo: 22,
    justification: "The engineers need two site visits to measure the hall. The questionnaire on on-site work safety is in approval.",
    reasonOfRejection: "Site visits in the crane hall are not possible without an approved on-site work safety questionnaire. Approval is expected within two weeks." },
  { requestNumber: "EXC-1005", order: "4500018735", requirement: "DPQ", function: "DP",
    requestedBy: "Sabine Krüger", requestedDaysAgo: 8, status: "REJECTED", decidedBy: "Katharina Vogt", decidedDaysAgo: 7,
    justification: "The configuration work uses no personal data. The renewal of the data protection questionnaire has been requested.",
    reasonOfRejection: "The maintenance planning software holds names of technicians. The questionnaire must be renewed before work starts." },
  { requestNumber: "EXC-1006", order: "4500018720", requirement: "HAZMAT", function: "HSE",
    requestedBy: "Felix Brandt", requestedDaysAgo: 28, status: "CONFIRMED", decidedBy: JONAS, decidedDaysAgo: 27,
    justification: "The potting compound is needed for the series start of the sensor modules. The supplier is completing the questionnaire on hazardous materials.",
    condition: "Delivery only with the current safety data sheet, checked by goods receipt." },
  { requestNumber: "EXC-1007", order: "4500018736", requirement: "HSEQ", function: "HSE",
    requestedBy: ANNA, requestedDaysAgo: 2, status: "REQUESTED",
    justification: "The road freight contract starts next week and the carrier's drivers load at our ramps. The renewal of the HSE questionnaire has been requested in parallel." },
  { requestNumber: "EXC-1008", order: "4500018733", requirement: "QUALQ", function: "QUAL",
    requestedBy: ANNA, requestedDaysAgo: 5, status: "REQUESTED",
    justification: "The blister trays are needed for a customer sample run. The supplier is answering the quality questionnaire." },
  { requestNumber: "EXC-1009", order: "4500018714", requirement: "ONSITE", function: "HSE",
    requestedBy: "Sabine Krüger", requestedDaysAgo: 42, status: "CONFIRMED", decidedBy: JONAS, decidedDaysAgo: 41,
    justification: "The waste disposal contract must continue without interruption. The supplier's drivers only use the marked collection points." },
];

// Orders for which the check found gaps when the order was created, so that the history
// records "warning issued" at that time (DATA-SPEC section 4). This is a record of the past,
// not the current readiness: the current readiness is computed by the check from slice S1 on.
export const ordersWithWarningAtCreation = [
  "4500018731", "4500018732", "4500018736", "4500018727",
  "4500018741", "4500018729", "4500018723", "4500018735", "4500018733",
  "4500018710", "4500018720", "4500018714",
];
