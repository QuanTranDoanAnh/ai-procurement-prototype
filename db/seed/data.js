// Seed data whose dates depend on the day the service starts (DATA-SPEC.md version 3.1, section 7:
// "Compute them relative to the start date of the service, not as fixed dates"). Every date below
// is an offset in days before the start of the service; a negative offset lies in the future. No
// date is written as a calendar date. Code lists, requirements, suppliers and rules carry no date
// and are in db/data/*.csv (decision D-013). No status of the readiness check is seeded.

export const ANNA = "Anna Becker";
export const BEN = "Ben Krüger";
export const JONAS = "Jonas Weber";
export const KATRIN = "Katrin Vogel";
export const MIRIAM = "Miriam Scholz";

// DATA-SPEC 2.2 and 2.3
export const ruleVersions = [
  { version: "2026-12", importedDaysAgo: 40, state: "ACTIVE", activatedBy: MIRIAM, activatedDaysAgo: 30 },
  { version: "2027-01", importedDaysAgo: 8, state: "IN_REVIEW" },
];

// [version, tab, state, signed off by, days ago]
export const tabReviews = [
  ["2026-12", "GEN", "SIGNED_OFF", "Sabine Hartmann", 34],
  ["2026-12", "QUAL", "SIGNED_OFF", "Thomas Lindner", 33],
  ["2026-12", "HR", "SIGNED_OFF", "Claudia Wendt", 33],
  ["2026-12", "HSE", "SIGNED_OFF", KATRIN, 32],
  ["2026-12", "OT", "SIGNED_OFF", "Ralf Neumann", 31],
  ["2026-12", "CYB", "IN_REVIEW"],
  ["2026-12", "DP", "IN_REVIEW"],
  ["2027-01", "GEN", "SIGNED_OFF", "Sabine Hartmann", 6],
  ["2027-01", "QUAL", "SIGNED_OFF", "Thomas Lindner", 5],
  ["2027-01", "HR", "SIGNED_OFF", "Claudia Wendt", 5],
  ["2027-01", "OT", "SIGNED_OFF", "Ralf Neumann", 4],
  ["2027-01", "HSE", "IN_REVIEW"],
  ["2027-01", "CYB", "NOT_IN_SCOPE"],
  ["2027-01", "DP", "NOT_IN_SCOPE"],
];

// DATA-SPEC 2.4: proposals for the HSE tab of version 2027-01. The comment is stored as written.
export const ruleProposals = [
  {
    row: 118,
    comment: "No*, only if work is carried out on our sites",
    proposed: ["serviceOnSite", null],
    text: ["Applies when the service is performed on a site of the customer.", "Gilt, wenn die Leistung an einem Standort des Kunden erbracht wird."],
    state: "ACCEPTED",
    decidedBy: KATRIN,
    decidedDaysAgo: 3,
    final: ["serviceOnSite", null],
  },
  {
    row: 231,
    comment: "above 50k only",
    proposed: ["valueAtLeast", "50000"],
    text: ["Applies when the purchase value is at least EUR 50,000 per year.", "Gilt ab einem Einkaufswert von 50.000 EUR pro Jahr."],
    state: "CORRECTED",
    decidedBy: KATRIN,
    decidedDaysAgo: 3,
    final: ["valueAtLeast", "50000"],
  },
  {
    row: 245,
    comment: "check with HSE DE",
    proposed: ["none", null],
    text: ["No condition could be derived from the comment.", "Aus dem Kommentar ließ sich keine Bedingung ableiten."],
    state: "OPEN",
  },
  {
    row: 302,
    comment: "Yes for UK (CDM)",
    proposed: ["countryIs", "GB"],
    // Wording of demo step E4 (D-056)
    text: ["Required if the country of the operating company is the United Kingdom.", "Erforderlich, wenn die Gesellschaft ihren Sitz im Vereinigten Königreich hat."],
    state: "OPEN",
  },
  {
    row: 241,
    comment: "nur bei Montage beim Kunden vor Ort",
    proposed: ["serviceOnSite", null],
    text: ["Applies when the service is performed on a site of the customer.", "Gilt, wenn die Leistung an einem Standort des Kunden erbracht wird."],
    state: "ACCEPTED",
    decidedBy: KATRIN,
    decidedDaysAgo: 2,
    final: ["serviceOnSite", null],
  },
  {
    row: 250,
    comment: "only > 100k",
    proposed: ["valueAtLeast", "100000"],
    text: ["Applies when the purchase value is at least EUR 100,000.", "Gilt ab einem Einkaufswert von 100.000 EUR."],
    state: "ACCEPTED",
    decidedBy: KATRIN,
    decidedDaysAgo: 2,
    final: ["valueAtLeast", "100000"],
  },
  {
    row: 256,
    comment: "UK sites only",
    proposed: ["countryIs", "GB"],
    text: ["Applies when the operating company is in the United Kingdom.", "Gilt, wenn die Gesellschaft im Vereinigten Königreich liegt."],
    state: "ACCEPTED",
    decidedBy: KATRIN,
    decidedDaysAgo: 2,
    final: ["countryIs", "GB"],
  },
  {
    row: 262,
    comment: "on-site support >25k p.a.",
    proposed: ["valueAtLeast", "25000"],
    text: ["Applies when the purchase value is at least EUR 25,000 per year.", "Gilt ab einem Einkaufswert von 25.000 EUR pro Jahr."],
    state: "CORRECTED",
    decidedBy: KATRIN,
    decidedDaysAgo: 1,
    final: ["serviceOnSite", null],
  },
];

// DATA-SPEC 3.1: 18 scopes with a supplier and one look-up. [ID, supplier, operating company, days ago, product groups]
export const scopes = [
  ["SCP-0001", "100482", "OPCO_A", 84, ["STEEL", "INSTALL"]],
  ["SCP-0002", "100533", "OPCO_A", 88, ["PACK"]],
  ["SCP-0003", "100517", "OPCO_A", 87, ["LOGI"]],
  ["SCP-0004", "100561", "OPCO_A", 86, ["ELEC"]],
  ["SCP-0005", "100574", "OPCO_A", 82, ["PACK"]],
  ["SCP-0006", "100590", "OPCO_B", 79, ["INSTALL"]],
  ["SCP-0007", "100603", "OPCO_A", 21, ["DRONE"]],
  ["SCP-0008", "100611", "OPCO_A", 85, ["LOGI"]],
  ["SCP-0009", "100627", "OPCO_A", 76, ["ELEC"]],
  ["SCP-0010", "100634", "OPCO_A", 74, ["INSTALL"]],
  ["SCP-0011", "100411", "OPCO_A", 85, ["STEEL"]],
  ["SCP-0012", "100411", "OPCO_B", 61, ["STEEL"]],
  ["SCP-0013", "100458", "OPCO_A", 82, ["ITSW"]],
  ["SCP-0014", "100526", "OPCO_A", 71, ["FAC"]],
  ["SCP-0015", "100572", "OPCO_A", 80, ["ENG"]],
  ["SCP-0016", "100572", "OPCO_B", 57, ["ENG"]],
  ["SCP-0017", "100497", "OPCO_A", 78, ["STEEL", "INSTALL"]],
  ["SCP-0018", "100504", "OPCO_A", 69, ["ELEC"]],
  ["LKP-0001", null, "OPCO_A", 1, ["INSTALL"]],
];

// DATA-SPEC 3.1: questionnaire states that differ from the default. Every other requirement that a
// rule of a supplier's product groups can demand is registered (Supplier registration) or approved
// and valid (db/seed/index.js). [supplier, requirement, state, since (days ago), valid to (days ago)]
export const questionnaires = [
  ["100482", "REG", "REGISTERED", 84],
  ["100482", "QUALQ", "APPROVED", 71, -456],
  ["100482", "HRQ", "APPROVED", 66, -456],
  ["100482", "HSEQ", "NOT_SENT", 84],
  ["100482", "OTACC", "NOT_SENT", 84],
  ["100482", "QMEVID", "NOT_SENT", 84],
  ["100533", "HAZMAT", "NOT_SENT", 88],
  ["100517", "HAZMAT", "APPROVED", 89, 30],
  ["100561", "HAZMAT", "NOT_SENT", 86],
  ["100574", "OTACC", "NOT_SENT", 82],
  ["100590", "CDM", "NOT_SENT", 79],
  ["100603", "REG", "REGISTERED", 21],
  ["100611", "HAZMAT", "NOT_SENT", 85],
  ["100627", "HAZMAT", "NOT_SENT", 76],
  ["100634", "OTACC", "NOT_SENT", 74],
  // The two other suppliers with a gap
  ["100497", "HRQ", "SENT", 52],
  ["100497", "HSEQ", "NOT_SENT", 78],
  ["100497", "OTACC", "SENT", 9],
  ["100504", "QUALQ", "IN_APPROVAL", 44],
  ["100504", "HRQ", "SENT", 33],
];

// DATA-SPEC 3.3: one entry per function and operating company, except Human Rights for B.
// [function, operating company, representative, user, deputy, user]
export const directory = [
  ["PROC", "OPCO_A", "Sabine Hartmann", null, "Felix Brandt", null],
  ["PROC", "OPCO_B", "Oliver Grant", null, null, null],
  ["QUAL", "OPCO_A", "Thomas Lindner", null, "Petra Kühn", null],
  ["QUAL", "OPCO_B", "Helen Carter", null, null, null],
  ["HR", "OPCO_A", "Claudia Wendt", null, "Markus Seidel", null],
  ["HSE", "OPCO_A", KATRIN, "katrin", "Stefan Roth", null],
  ["HSE", "OPCO_B", "James Whitfield", null, null, null],
  ["OT", "OPCO_A", JONAS, "jonas", BEN, "ben"],
  ["OT", "OPCO_B", "Daniel Hughes", null, null, null],
  ["CYB", "OPCO_A", "Andreas Pohl", null, null, null],
  ["CYB", "OPCO_B", "Sarah Mitchell", null, null, null],
  ["DP", "OPCO_A", "Julia Engel", null, null, null],
  ["DP", "OPCO_B", "Laura Bennett", null, null, null],
];

// DATA-SPEC 3.2: the exception register. All for Operating Company A.
export const exceptionRequests = [
  {
    requestNumber: "EXC-1003",
    supplier: "100574",
    productGroup: "PACK",
    requirement: "OTACC",
    function: "OT",
    requestedBy: ANNA,
    requestedDaysAgo: 124,
    justification: "Lechtal delivers packaging material to the goods receipt only. Its staff does not enter the plant and has no access to control systems.",
    state: "CONFIRMED",
    decidedBy: JONAS,
    decidedDaysAgo: 120,
    reason: "Deliveries end at the goods receipt; no access to OT equipment.",
    reviewDaysAgo: -240,
    ruleVersion: "2026-06",
  },
  {
    requestNumber: "EXC-1004",
    supplier: "100497",
    productGroup: "STEEL",
    requirement: "HRQ",
    function: "HR",
    requestedBy: ANNA,
    requestedDaysAgo: 50,
    justification: "The human rights questionnaire is with the supplier. Salzach produces in Austria only and has a published code of conduct.",
    state: "CONFIRMED",
    decidedBy: "Claudia Wendt",
    decidedDaysAgo: 46,
    reason: "Production in Austria only; code of conduct reviewed. Valid until the questionnaire is approved.",
    reviewDaysAgo: -180,
    ruleVersion: "2026-06",
  },
  {
    requestNumber: "EXC-1005",
    supplier: "100561",
    productGroup: "ELEC",
    requirement: "HAZMAT",
    function: "HSE",
    requestedBy: ANNA,
    requestedDaysAgo: 64,
    justification: "Hansekontor supplies assembled boards in sealed packaging. No hazardous materials are handled on our sites.",
    state: "CONFIRMED",
    decidedBy: KATRIN,
    decidedDaysAgo: 60,
    reason: "Sealed goods, no handling of hazardous materials on our sites.",
    reviewDaysAgo: -300,
    ruleVersion: "2026-06",
  },
  {
    requestNumber: "EXC-1006",
    supplier: "100504",
    productGroup: "ELEC",
    requirement: "QUALQ",
    function: "QUAL",
    requestedBy: BEN,
    requestedDaysAgo: 40,
    justification: "The quality questionnaire is in approval. Emmental holds an ISO 9001 certificate that our quality team has checked.",
    state: "CONFIRMED",
    decidedBy: "Thomas Lindner",
    decidedDaysAgo: 37,
    reason: "ISO 9001 certificate checked; questionnaire in approval.",
    reviewDaysAgo: -150,
    ruleVersion: "2026-06",
  },
  {
    requestNumber: "EXC-1007",
    supplier: "100634",
    productGroup: "INSTALL",
    requirement: "OTACC",
    function: "OT",
    requestedBy: ANNA,
    requestedDaysAgo: 3,
    justification: "Weserland mounts mechanical parts only and works accompanied by our site team. It has no access to control systems or networks.",
    state: "REQUESTED",
    ruleVersion: "2026-12",
  },
  {
    requestNumber: "EXC-1008",
    supplier: "100504",
    productGroup: "ELEC",
    requirement: "HRQ",
    function: "HR",
    requestedBy: BEN,
    requestedDaysAgo: 30,
    justification: "The supplier has answered most questions by e-mail. The questionnaire will follow.",
    state: "REJECTED",
    decidedBy: "Claudia Wendt",
    decidedDaysAgo: 27,
    reason: "Answers by e-mail do not replace the questionnaire for a supplier with production outside the EU.",
    ruleVersion: "2026-06",
  },
  {
    requestNumber: "EXC-1009",
    supplier: "100627",
    productGroup: "ELEC",
    requirement: "HAZMAT",
    function: "HSE",
    requestedBy: BEN,
    requestedDaysAgo: 2,
    justification: "Inntal supplies relays and connectors in closed packaging. No hazardous materials are handled on our sites.",
    state: "REQUESTED",
    ruleVersion: "2026-12",
  },
  {
    requestNumber: "EXC-1010",
    supplier: "100611",
    productGroup: "LOGI",
    requirement: "HAZMAT",
    function: "HSE",
    requestedBy: ANNA,
    requestedDaysAgo: 398,
    justification: "Nordsee Spedition carries general cargo for us. Dangerous goods go with another forwarder.",
    state: "DUE_FOR_REVIEW",
    decidedBy: KATRIN,
    decidedDaysAgo: 395,
    reason: "General cargo only; dangerous goods excluded by contract.",
    reviewDaysAgo: 5,
    dueDaysAgo: 4,
    ruleVersion: "2025-09",
  },
  {
    requestNumber: "EXC-1011",
    supplier: "100497",
    productGroup: "INSTALL",
    requirement: "OTACC",
    function: "OT",
    requestedBy: BEN,
    requestedDaysAgo: 1,
    justification: "Salzach extends a filling line it built itself. Control changes are made by our own automation team.",
    state: "REQUESTED",
    ruleVersion: "2026-12",
  },
];

/** Cards that were not delivered (DATA-SPEC 3.3): [request, recipient] */
export const undeliveredCards = [["EXC-1009", "Stefan Roth"]];

// DATA-SPEC 4: 18 requisition items in 16 requisitions.
// [requisition, item, short text, supplier, material group, kind, on site, quantity, unit, value, days ago, opco, created by]
export const requisitionItems = [
  ["10004512", 10, "One-day installation of a replacement part", "100482", "INSTALL", "SERVICE", true, 1, "DAY", 8400, 6],
  ["10004518", 10, "Welded steel brackets, batch of 1,200", "100482", "STEEL", "MATERIAL", false, 1200, "PC", 62400, 12],
  ["10004521", 10, "Corrugated shipping boxes, 600 x 400 mm", "100533", "PACK", "MATERIAL", false, 8000, "PC", 11920, 9],
  ["10004525", 10, "Sensor control boards", "100561", "ELEC", "MATERIAL", false, 400, "PC", 27640, 15],
  ["10004530", 10, "Drone inspection of the flare stack", "100603", "DRONE", "SERVICE", true, 1, "DAY", 7500, 5],
  ["10004533", 10, "Installation of conveyor guard rails", null, "INSTALL", "SERVICE", true, 2, "DAY", 5600, 2],
  ["10004536", 10, "Mounting of a pump skid", "100634", "INSTALL", "SERVICE", true, 3, "DAY", 19800, 4],
  ["10004503", 10, "Turned steel shafts, 40 mm", "100411", "STEEL", "MATERIAL", false, 320, "PC", 24800, 41],
  ["10004503", 20, "Fitting of the shafts at the plant", "100411", "INSTALL", "SERVICE", true, 1, "DAY", 6200, 41],
  ["10004507", 10, "Annual licence, scheduling software", "100458", "ITSW", "SERVICE", false, 1, "YR", 36500, 33],
  ["10004509", 10, "Window cleaning, administration building", "100526", "FAC", "SERVICE", true, 4, "MON", 18900, 28],
  ["10004514", 10, "Structural calculation for a mezzanine floor", "100572", "ENG", "SERVICE", false, 1, "AU", 74000, 22],
  ["10004516", 10, "Installation of a filling line extension", "100497", "INSTALL", "SERVICE", true, 12, "DAY", 46200, 19],
  ["10004520", 10, "Freight forwarding of chemical drums, first quarter", "100517", "LOGI", "SERVICE", false, 1, "AU", 312000, 17],
  ["10004539", 10, "Stretch film, 23 µm", "100533", "PACK", "MATERIAL", false, 350, "RL", 14350, 25],
  ["10004539", 20, "Return transport of reusable crates", "100533", "LOGI", "SERVICE", false, 1, "AU", 3900, 25],
  ["10004541", 10, "Thermoformed plastic trays", "100574", "PACK", "MATERIAL", false, 6000, "PC", 9780, 11],
  ["10004544", 10, "Installation of safety barriers at the Leeds site", "100590", "INSTALL", "SERVICE", true, 8, "DAY", 96000, 14, "OPCO_B", "Emma Walsh"],
];

/** Purchasing group per requisition */
export const purchasingGroups = { A11: ["10004512", "10004518", "10004503", "10004516"], A14: ["10004521", "10004539", "10004541"], A17: ["10004525", "10004530", "10004507"], A20: ["10004533", "10004536", "10004509", "10004514", "10004520", "10004544"] };

// DATA-SPEC 4: justifications of the four items saved with a gap before the demo. [requisition, item, text]
export const justifications = [
  ["10004503", 20, "Bodensee fits the shafts in half a day, supervised by our maintenance team. The line needs them before the shutdown ends."],
  ["10004516", 10, "The extension must be installed during the planned shutdown. Salzach built the original line and works under our permit-to-work system."],
  ["10004520", 10, "Rheintal is the only forwarder with capacity for the volumes of the first quarter. The renewal of the questionnaire is under way with the supplier."],
  ["10004539", 20, "Return transport of empty crates only, no hazardous goods. Our regular forwarder cannot take this load this month."],
];

// DATA-SPEC 1 and 3.4: prepared explanations, stand-ins for model output, for every requirement of
// a named supplier that is not complete, each written for one state. An explanation says only what
// the rule and the state contain; it does not assess the supplier or recommend a decision.
// [supplier, product group, requirement, state written for, English, German]
export const explanations = [
  [
    "100482", "INSTALL", "HSEQ", "MISSING",
    "Nordwind Metall GmbH was qualified for delivering steel components. Installation work on our sites adds the health and safety requirements of HSE tab, row 214, which apply to operating companies in Germany. This questionnaire was never requested from the supplier.",
    "Nordwind Metall GmbH wurde für die Lieferung von Stahlkomponenten qualifiziert. Montagearbeiten an unseren Standorten bringen die Arbeitsschutzanforderungen aus Registerblatt HSE, Zeile 214, hinzu, die für Gesellschaften in Deutschland gelten. Dieser Fragebogen wurde beim Lieferanten nie angefordert.",
  ],
  [
    "100482", "INSTALL", "HSEQ", "IN_PROGRESS",
    "The HSE questionnaire for work on site has been sent to Nordwind Metall GmbH in SAP Ariba SLP and is not approved yet. Until it is approved, the requirement of HSE tab, row 214 is not covered for on-site installation services.",
    "Der HSE-Fragebogen für Arbeiten vor Ort wurde in SAP Ariba SLP an Nordwind Metall GmbH gesendet und ist noch nicht genehmigt. Bis zur Genehmigung ist die Anforderung aus Registerblatt HSE, Zeile 214, für Montageleistungen vor Ort nicht abgedeckt.",
  ],
  [
    "100482", "INSTALL", "OTACC", "MISSING",
    "Installation on site can touch plant equipment, which is why the OT function asks for this questionnaire (OT tab, row 57) for on-site installation services. It was never sent to Nordwind Metall GmbH.",
    "Montage vor Ort kann Anlagentechnik berühren; deshalb verlangt die OT-Funktion diesen Fragebogen (Registerblatt OT, Zeile 57) für Montageleistungen vor Ort. Er wurde nie an Nordwind Metall GmbH gesendet.",
  ],
  [
    "100533", "LOGI", "HAZMAT", "MISSING",
    "Logistics services require the questionnaire on handling of hazardous materials (HSE tab, row 226). Alpenblick Verpackung KG was qualified for packaging materials only, so this questionnaire was never sent to the supplier.",
    "Logistikleistungen erfordern den Fragebogen zum Umgang mit Gefahrstoffen (Registerblatt HSE, Zeile 226). Alpenblick Verpackung KG wurde nur für Verpackungsmaterial qualifiziert; dieser Fragebogen wurde daher nie an den Lieferanten gesendet.",
  ],
  [
    "100517", "LOGI", "HAZMAT", "EXPIRED",
    "The questionnaire on handling of hazardous materials of Rheintal Logistik AG was approved, and its validity has ended. HSE tab, row 226 requires a valid questionnaire for logistics services. SAP Ariba SLP has reminded supplier and purchaser.",
    "Der Fragebogen zum Umgang mit Gefahrstoffen von Rheintal Logistik AG war genehmigt; seine Gültigkeit ist abgelaufen. Registerblatt HSE, Zeile 226, verlangt für Logistikleistungen einen gültigen Fragebogen. SAP Ariba SLP hat Lieferant und Einkauf erinnert.",
  ],
  [
    "100561", "ELEC", "HAZMAT", "EXCEPTION_CONFIRMED",
    "HSE tab, row 233 requires the questionnaire on handling of hazardous materials for electronic components. It has not been sent to Hansekontor Elektronik GmbH; the HSE function has confirmed an exception until its review date.",
    "Registerblatt HSE, Zeile 233, verlangt für elektronische Bauteile den Fragebogen zum Umgang mit Gefahrstoffen. Er wurde nicht an Hansekontor Elektronik GmbH gesendet; die HSE-Funktion hat bis zum Überprüfungsdatum eine Ausnahme bestätigt.",
  ],
  [
    "100574", "PACK", "OTACC", "EXCEPTION_CONFIRMED",
    "OT tab, row 61 requires the OT access questionnaire for packaging materials. It has not been sent to this supplier; the OT function has confirmed an exception until its review date.",
    "Registerblatt OT, Zeile 61, verlangt für Verpackungsmaterial den Fragebogen zum OT-Zugang. Er wurde nicht an diesen Lieferanten gesendet; die OT-Funktion hat bis zum Überprüfungsdatum eine Ausnahme bestätigt.",
  ],
  [
    "100611", "LOGI", "HAZMAT", "MISSING",
    "HSE tab, row 226 requires the questionnaire on handling of hazardous materials for logistics services. It was never sent to this supplier. The exception of the HSE function has passed its review date and no longer covers the requirement.",
    "Registerblatt HSE, Zeile 226, verlangt für Logistikleistungen den Fragebogen zum Umgang mit Gefahrstoffen. Er wurde nie an diesen Lieferanten gesendet. Die Ausnahme der HSE-Funktion hat ihr Überprüfungsdatum überschritten und deckt die Anforderung nicht mehr ab.",
  ],
  [
    "100627", "ELEC", "HAZMAT", "EXCEPTION_PENDING",
    "HSE tab, row 233 requires the questionnaire on handling of hazardous materials for electronic components. It has not been sent to this supplier; a request for an exception is waiting for the HSE function.",
    "Registerblatt HSE, Zeile 233, verlangt für elektronische Bauteile den Fragebogen zum Umgang mit Gefahrstoffen. Er wurde nicht an diesen Lieferanten gesendet; eine Anfrage auf Ausnahme liegt bei der HSE-Funktion.",
  ],
  [
    "100634", "INSTALL", "OTACC", "EXCEPTION_PENDING",
    "OT tab, row 57 requires the OT access questionnaire for on-site installation services. It has not been sent to this supplier; a request for an exception is waiting for the OT function.",
    "Registerblatt OT, Zeile 57, verlangt für Montageleistungen vor Ort den Fragebogen zum OT-Zugang. Er wurde nicht an diesen Lieferanten gesendet; eine Anfrage auf Ausnahme liegt bei der OT-Funktion.",
  ],
];

// DATA-SPEC 3.4: prepared justifications, stand-ins for a model's draft of an exception request.
// A draft says only what a purchaser would write; it does not assess the supplier or recommend a
// decision. [supplier, product group, requirement, English, German]
export const preparedJustifications = [
  [
    "100482", "INSTALL", "OTACC",
    "Nordwind Metall GmbH installs mechanical replacement parts on our sites. The supplier has no access to control systems or networks, and its staff always works accompanied by our site team.",
    "Nordwind Metall GmbH montiert an unseren Standorten mechanische Ersatzteile. Der Lieferant hat keinen Zugang zu Steuerungssystemen oder Netzwerken, und seine Mitarbeiter arbeiten immer in Begleitung unseres Standortteams.",
  ],
  // S15 (D-069): the suggested instruction of "Ask about Procurement Data (simulated)" requests this
  // exception; no step of the demo script uses Salzach
  [
    "100497", "INSTALL", "HSEQ",
    "Salzach Anlagentechnik GmbH built the original line and extends it during the planned shutdown. Its staff works under our permit-to-work system and is briefed by our HSE team before each assignment.",
    "Die Salzach Anlagentechnik GmbH hat die ursprüngliche Linie gebaut und erweitert sie während des geplanten Stillstands. Ihre Mitarbeiter arbeiten nach unserem Erlaubnisscheinverfahren und werden vor jedem Einsatz von unserem HSE-Team unterwiesen.",
  ],
  // S16 (D-071, D-072): the action prepared through the MCP adapter at the start of the service
  // requests this exception; no step of the demo script uses Emmental Feinmechanik AG
  [
    "100504", "ELEC", "HRQ",
    "Emmental Feinmechanik AG has answered most of the human rights questionnaire and has announced the remaining answers for the end of the month. Until then we order only catalogue components for our test benches, in small quantities.",
    "Die Emmental Feinmechanik AG hat den Menschenrechtsfragebogen größtenteils beantwortet und die übrigen Antworten zum Monatsende angekündigt. Bis dahin bestellen wir nur Katalogkomponenten für unsere Prüfstände, in kleinen Mengen.",
  ],
];
