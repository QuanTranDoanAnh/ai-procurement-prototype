// German versions of the texts that people wrote in the seed data (S12-02, decision D-064): short
// texts of requisition items, justifications and reasons of exception requests, justifications of
// saved requisition items. The seed stores the English text; the services show the German text
// below in a German session as long as the stored text is the seeded one. A text a user types in
// the demo is shown as typed. Suppliers' e-mails and comments of the workbook are not translated.
export const GERMAN = {
  // Short texts of the requisition items (DATA-SPEC 4)
  "One-day installation of a replacement part": "Eintägige Montage eines Ersatzteils",
  "Welded steel brackets, batch of 1,200": "Geschweißte Stahlkonsolen, Los von 1.200",
  "Corrugated shipping boxes, 600 x 400 mm": "Versandkartons aus Wellpappe, 600 x 400 mm",
  "Sensor control boards": "Sensorsteuerplatinen",
  "Drone inspection of the flare stack": "Drohneninspektion der Fackelanlage",
  "Installation of conveyor guard rails": "Montage von Schutzgeländern an der Förderanlage",
  "Mounting of a pump skid": "Montage eines Pumpenskids",
  "Turned steel shafts, 40 mm": "Gedrehte Stahlwellen, 40 mm",
  "Fitting of the shafts at the plant": "Einbau der Wellen im Werk",
  "Annual licence, scheduling software": "Jahreslizenz, Planungssoftware",
  "Window cleaning, administration building": "Fensterreinigung, Verwaltungsgebäude",
  "Structural calculation for a mezzanine floor": "Statische Berechnung für eine Zwischenbühne",
  "Installation of a filling line extension": "Montage einer Erweiterung der Abfüllanlage",
  "Freight forwarding of chemical drums, first quarter": "Spedition von Chemiefässern, erstes Quartal",
  "Stretch film, 23 µm": "Stretchfolie, 23 µm",
  "Return transport of reusable crates": "Rücktransport von Mehrwegkisten",
  "Thermoformed plastic trays": "Tiefgezogene Kunststoffschalen",
  "Installation of safety barriers at the Leeds site": "Montage von Schutzbarrieren am Standort Leeds",

  // Justifications of the requesters (DATA-SPEC 3.2)
  "Lechtal delivers packaging material to the goods receipt only. Its staff does not enter the plant and has no access to control systems.":
    "Lechtal liefert Verpackungsmaterial nur bis zum Wareneingang. Seine Mitarbeitenden betreten das Werk nicht und haben keinen Zugang zu Steuerungssystemen.",
  "The human rights questionnaire is with the supplier. Salzach produces in Austria only and has a published code of conduct.":
    "Der Menschenrechtsfragebogen liegt beim Lieferanten. Salzach produziert nur in Österreich und hat einen veröffentlichten Verhaltenskodex.",
  "Hansekontor supplies assembled boards in sealed packaging. No hazardous materials are handled on our sites.":
    "Hansekontor liefert bestückte Platinen in versiegelter Verpackung. An unseren Standorten werden keine Gefahrstoffe gehandhabt.",
  "The quality questionnaire is in approval. Emmental holds an ISO 9001 certificate that our quality team has checked.":
    "Der Qualitätsfragebogen ist in Genehmigung. Emmental hat ein ISO-9001-Zertifikat, das unser Qualitätsteam geprüft hat.",
  "Weserland mounts mechanical parts only and works accompanied by our site team. It has no access to control systems or networks.":
    "Weserland montiert nur mechanische Teile und arbeitet in Begleitung unseres Standortteams. Es hat keinen Zugang zu Steuerungssystemen oder Netzwerken.",
  "The supplier has answered most questions by e-mail. The questionnaire will follow.":
    "Der Lieferant hat die meisten Fragen per E-Mail beantwortet. Der Fragebogen folgt.",
  "Inntal supplies relays and connectors in closed packaging. No hazardous materials are handled on our sites.":
    "Inntal liefert Relais und Steckverbinder in geschlossener Verpackung. An unseren Standorten werden keine Gefahrstoffe gehandhabt.",
  "Nordsee Spedition carries general cargo for us. Dangerous goods go with another forwarder.":
    "Nordsee Spedition befördert für uns Stückgut. Gefahrgut geht mit einem anderen Spediteur.",
  "Salzach extends a filling line it built itself. Control changes are made by our own automation team.":
    "Salzach erweitert eine Abfüllanlage, die es selbst gebaut hat. Änderungen an der Steuerung nimmt unser eigenes Automatisierungsteam vor.",

  // Reasons of the deciders (DATA-SPEC 3.2)
  "Deliveries end at the goods receipt; no access to OT equipment.": "Lieferungen enden am Wareneingang; kein Zugang zu OT-Anlagen.",
  "Production in Austria only; code of conduct reviewed. Valid until the questionnaire is approved.":
    "Produktion nur in Österreich; Verhaltenskodex geprüft. Gültig, bis der Fragebogen genehmigt ist.",
  "Sealed goods, no handling of hazardous materials on our sites.": "Versiegelte Ware, keine Handhabung von Gefahrstoffen an unseren Standorten.",
  "ISO 9001 certificate checked; questionnaire in approval.": "ISO-9001-Zertifikat geprüft; Fragebogen in Genehmigung.",
  "Answers by e-mail do not replace the questionnaire for a supplier with production outside the EU.":
    "Antworten per E-Mail ersetzen den Fragebogen bei einem Lieferanten mit Produktion außerhalb der EU nicht.",
  "General cargo only; dangerous goods excluded by contract.": "Nur Stückgut; Gefahrgut vertraglich ausgeschlossen.",

  // Justifications of the items saved with a gap (DATA-SPEC 4)
  "Bodensee fits the shafts in half a day, supervised by our maintenance team. The line needs them before the shutdown ends.":
    "Bodensee baut die Wellen in einem halben Tag ein, beaufsichtigt von unserer Instandhaltung. Die Linie braucht sie vor dem Ende des Stillstands.",
  "The extension must be installed during the planned shutdown. Salzach built the original line and works under our permit-to-work system.":
    "Die Erweiterung muss während des geplanten Stillstands montiert werden. Salzach hat die ursprüngliche Linie gebaut und arbeitet nach unserem Arbeitsfreigabeverfahren.",
  "Rheintal is the only forwarder with capacity for the volumes of the first quarter. The renewal of the questionnaire is under way with the supplier.":
    "Rheintal ist der einzige Spediteur mit Kapazität für die Mengen des ersten Quartals. Die Erneuerung des Fragebogens läuft beim Lieferanten.",
  "Return transport of empty crates only, no hazardous goods. Our regular forwarder cannot take this load this month.":
    "Nur Rücktransport leerer Kisten, keine Gefahrgüter. Unser regulärer Spediteur kann diese Ladung in diesem Monat nicht übernehmen.",
};

const german = new Map(Object.entries(GERMAN));

/**
 * The text in the language of the request: in a German request, every seeded text in it is replaced
 * by its German version, also inside a longer text (a history detail or a composed sentence).
 */
export function seedText(value, locale) {
  if (typeof value !== "string" || !String(locale ?? "").startsWith("de")) return value;
  const exact = german.get(value);
  if (exact) return exact;
  let out = value;
  for (const [en, de] of german) if (out.length >= en.length && out.includes(en)) out = out.replaceAll(en, de);
  return out;
}

/** Applies seedText to every string property of rows read for a request, also in expanded rows. */
export function localizeRows(rows, locale) {
  if (!String(locale ?? "").startsWith("de") || !rows) return;
  const visit = (row) => {
    if (!row || typeof row !== "object") return;
    for (const [key, value] of Object.entries(row)) {
      if (typeof value === "string") row[key] = seedText(value, locale);
      else if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === "object") visit(value);
    }
  };
  [rows].flat().forEach(visit);
}
