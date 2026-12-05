// Seed data of the supplier inquiry (DATA-SPEC.md section 5; demo script flow F; slice S11).
// The e-mails and the text read from attachments stay in the language they were written in. The
// reply template, the prepared drafts and the routing summaries exist in English and German; they
// stand in for model output (architecture section 5). Times are hours before the start of the
// service; the loader computes them (D-013).

/** The buyer who answers the mailbox, and the stand-in domain of the customer */
export const BUYER = { name: "Anna Becker", address: "anna.becker@customer-procurement.example" };

/** The last sentence of every reply and holding reply: the supplier can contact the buyer again */
export const CONTACT_AGAIN = {
  en: `If you have any further questions, you are welcome to contact me again: ${BUYER.name}, Buyer, Operating Company A, ${BUYER.address}`,
  de: `Bei weiteren Fragen können Sie sich gern wieder an mich wenden: ${BUYER.name}, Einkäuferin, Operating Company A, ${BUYER.address}`,
};

/** A reply on the standard template: salutation, the answer, the sentence that the supplier can contact the buyer again */
const reply = (language, salutation, answer) => `${salutation}\n\n${answer}\n\n${CONTACT_AGAIN[language]}`;

/** Days before the start of the service on which each article was last changed */
export const articleChanges = { "KA-01": 40, "KA-02": 65, "KA-03": 28, "KA-04": 55, "KA-05": 33, "KA-06": 80, "KA-07": 47, "KA-08": 71, "KA-09": 88 };

/**
 * The first day of the month after next, as the date the supplier in M4 asks for
 * @param {Date} start start of the service
 */
export function requestedDate(start) {
  return new Date(Date.UTC(start.getFullYear(), start.getMonth() + 2, 1));
}

const formatDate = (value, locale) => new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(value);

/**
 * The seven messages of the demo script, with what the agent recognised and prepared
 * @param {Date} start start of the service
 */
export function messages(start) {
  const from = requestedDate(start);
  const fromDe = formatDate(from, "de");
  const fromEn = formatDate(from, "en");
  return [
    {
      messageId: "M1",
      hoursAgo: 3,
      minute: 42,
      senderName: "Jana Petersen, Accounts Receivable, Hansekontor Elektronik GmbH",
      senderAddress: "j.petersen@hansekontor-elektronik.example",
      subject: "Where to send invoices for purchase orders",
      language: "en",
      supplier: "100561",
      isInquiry: true,
      topic: "INVOICE_SUBMISSION",
      responsibility: "CUSTOMER",
      approvedAnswerFound: true,
      state: "DRAFT_READY",
      body:
        "Dear Sir or Madam,\n\nwe have received your purchase order 4500018702 for electronic components and delivered the goods last week. " +
        "Our first invoice, which we sent by e-mail to the address on the order, was returned to us without comment. " +
        "Could you please tell us where and in which format invoices for your purchase orders have to be submitted? " +
        "We would also like to know whether the purchase order number has to appear in a particular field.\n\n" +
        "Thank you in advance for your help.\n\nKind regards\nJana Petersen\nAccounts Receivable\nHansekontor Elektronik GmbH",
      attachments: [],
      phrases: [
        ["where and in which format invoices for your purchase orders have to be submitted", "Topic"],
        ["Our first invoice … was returned to us", "Topic"],
        ["your purchase order 4500018702", "Responsibility"],
      ],
      sources: ["KA-01", "KA-02"],
      drafts: {
        REPLY: {
          en: reply(
            "en",
            "Dear Ms Petersen,",
            "thank you for your message. Invoices for our purchase orders are submitted through SAP Business Network, with the purchase order number in the field for the order reference. " +
              "Invoices sent by e-mail or by post cannot be processed and are returned. The supplier guide on invoicing describes the steps in SAP Business Network.",
          ),
          de: reply(
            "de",
            "Sehr geehrte Frau Petersen,",
            "vielen Dank für Ihre Nachricht. Rechnungen zu unseren Bestellungen reichen Sie bitte über SAP Business Network ein, mit der Bestellnummer im Feld für die Bestellreferenz. " +
              "Rechnungen per E-Mail oder Post können wir nicht verarbeiten und senden sie zurück. Der Lieferantenleitfaden zur Rechnungsstellung beschreibt die Schritte in SAP Business Network.",
          ),
        },
      },
    },
    {
      messageId: "M2",
      hoursAgo: 5,
      minute: 17,
      senderName: "Henrik Jansen, Vertriebsinnendienst, Nordwind Metall GmbH",
      senderAddress: "h.jansen@nordwind-metall.example",
      subject: "Qualifizierungsfragebogen lässt sich nicht absenden",
      language: "de",
      supplier: "100482",
      isInquiry: true,
      topic: "SUPPLIER_QUESTIONNAIRE",
      responsibility: "CUSTOMER",
      approvedAnswerFound: true,
      state: "DRAFT_READY",
      body:
        "Sehr geehrte Damen und Herren,\n\nwir möchten den Qualifizierungsfragebogen beantworten, den Sie uns über SAP Business Network geschickt haben. " +
        "Beim Absenden erscheint jedoch jedes Mal eine Fehlermeldung, und der Fragebogen bleibt im Status „Entwurf“. " +
        "Im Anhang finden Sie einen Bildschirmausdruck mit der Meldung. Wir haben es mit zwei verschiedenen Browsern versucht. " +
        "Können Sie uns sagen, was wir tun müssen, damit der Fragebogen übermittelt wird? Die Frist läuft in zwei Wochen ab.\n\n" +
        "Mit freundlichen Grüßen\nHenrik Jansen\nVertriebsinnendienst\nNordwind Metall GmbH",
      attachments: [
        {
          fileName: "Fehlermeldung_Fragebogen.pdf",
          type: "PDF",
          sizeKb: 184,
          units: 2,
          read: true,
          passage: "Fehler: Pflichtfeld „Zertifikat ISO 9001 – gültig bis“ ist leer. Der Fragebogen kann erst gesendet werden, wenn alle Pflichtfelder ausgefüllt sind.",
        },
      ],
      phrases: [
        ["den Qualifizierungsfragebogen beantworten", "Topic"],
        ["Beim Absenden erscheint jedoch jedes Mal eine Fehlermeldung", "Topic"],
        ["den Sie uns über SAP Business Network geschickt haben", "Responsibility"],
      ],
      sources: ["KA-03"],
      drafts: {
        REPLY: {
          de: reply(
            "de",
            "Sehr geehrter Herr Jansen,",
            "vielen Dank für Ihre Nachricht und den Bildschirmausdruck. Die Fehlermeldung zeigt, dass im Fragebogen das Pflichtfeld „Zertifikat ISO 9001 – gültig bis“ leer ist. " +
              "Ein Fragebogen lässt sich erst absenden, wenn alle Pflichtfelder ausgefüllt sind. Bitte tragen Sie das Ablaufdatum Ihres Zertifikats ein, laden Sie das Zertifikat hoch und senden Sie den Fragebogen erneut ab.",
          ),
          en: reply(
            "en",
            "Dear Mr Jansen,",
            "thank you for your message and the screenshot. The error message shows that the mandatory field “ISO 9001 certificate – valid until” in the questionnaire is empty. " +
              "A questionnaire can only be submitted when all mandatory fields are filled. Please enter the expiry date of your certificate, upload the certificate and submit the questionnaire again.",
          ),
        },
      },
    },
    {
      messageId: "M3",
      hoursAgo: 7,
      minute: 5,
      senderName: "Martin Gasser, Dispatch, Rheintal Logistik AG",
      senderAddress: "m.gasser@rheintal-logistik.example",
      subject: "Account on SAP Business Network is locked",
      language: "en",
      supplier: "100517",
      isInquiry: true,
      topic: "NETWORK_ACCESS",
      responsibility: "NETWORK",
      approvedAnswerFound: true,
      state: "DRAFT_READY",
      body:
        "Hello,\n\nsince this morning I can no longer log on to our account on SAP Business Network. " +
        "After three attempts the system showed the message that the account is locked. " +
        "I need to confirm two of your purchase orders today and upload the advance shipping notices. " +
        "Can you unlock the account for us, or tell me who can? Our account ID is AN01427736591.\n\n" +
        "Best regards\nMartin Gasser\nDispatch\nRheintal Logistik AG",
      attachments: [],
      phrases: [
        ["I can no longer log on to our account on SAP Business Network", "Topic"],
        ["the account is locked", "Topic"],
        ["Can you unlock the account for us, or tell me who can?", "Responsibility"],
      ],
      sources: ["KA-04"],
      drafts: {
        REPLY: {
          en: reply(
            "en",
            "Dear Mr Gasser,",
            "thank you for your message. Accounts on SAP Business Network are managed by SAP Business Network, not by us, so we cannot unlock your account. " +
              "On the logon page of SAP Business Network, choose “Forgot password” to unlock the account with a new password. " +
              "If that does not help, the administrator of your account can unlock it, or you can contact the support of SAP Business Network through the Help Center on the logon page. " +
              "Your purchase orders stay open until you can confirm them.",
          ),
          de: reply(
            "de",
            "Sehr geehrter Herr Gasser,",
            "vielen Dank für Ihre Nachricht. Konten in SAP Business Network werden von SAP Business Network verwaltet, nicht von uns; wir können Ihr Konto daher nicht entsperren. " +
              "Wählen Sie auf der Anmeldeseite von SAP Business Network „Passwort vergessen“, um das Konto mit einem neuen Passwort zu entsperren. " +
              "Hilft das nicht, kann der Administrator Ihres Kontos es entsperren, oder Sie wenden sich über das Help Center auf der Anmeldeseite an den Support von SAP Business Network. " +
              "Ihre Bestellungen bleiben offen, bis Sie sie bestätigen können.",
          ),
        },
      },
    },
    {
      messageId: "M4",
      hoursAgo: 9,
      minute: 48,
      senderName: "Thomas Rieder, Vertrieb, Alpenblick Verpackung KG",
      senderAddress: "t.rieder@alpenblick-verpackung.example",
      subject: "Anpassung der Preise im Rahmenvertrag",
      language: "de",
      supplier: "100533",
      isInquiry: true,
      topic: "COMMERCIAL_TERMS",
      responsibility: "CUSTOMER",
      approvedAnswerFound: false,
      noAnswerReason: "NO_SOURCE",
      state: "NEEDS_ROUTING",
      body:
        "Sehr geehrte Damen und Herren,\n\naufgrund der gestiegenen Kosten für Karton und Energie müssen wir die Preise in unserem Rahmenvertrag für Verpackungsmaterial anpassen. " +
        "Die betroffenen Positionen und die neuen Preise finden Sie in der beigefügten Excel-Datei. " +
        "Wir bitten Sie, die Anpassung zum gewünschten Termin zu bestätigen. " +
        "Für Rückfragen stehe ich Ihnen gern zur Verfügung, auch für ein Gespräch über die Mengen im kommenden Jahr.\n\n" +
        "Mit freundlichen Grüßen\nThomas Rieder\nVertrieb\nAlpenblick Verpackung KG",
      attachments: [
        {
          fileName: "Preisanpassung_Rahmenvertrag.xlsx",
          type: "EXCEL",
          sizeKb: 46,
          units: 1,
          read: true,
          passage: `Blatt „Preise“: 14 Positionen; Erhöhung je Position zwischen 6 % und 11 %, im Mittel 8,5 %; gültig ab ${fromDe}`,
        },
      ],
      phrases: [
        ["die Preise in unserem Rahmenvertrag für Verpackungsmaterial anpassen", "Topic"],
        ["die Anpassung zum gewünschten Termin zu bestätigen", "Topic"],
        ["14 Positionen; Erhöhung je Position zwischen 6 % und 11 %", "Topic"],
        ["unserem Rahmenvertrag", "Responsibility"],
      ],
      sources: [],
      drafts: {
        HOLDING: {
          de: reply(
            "de",
            "Sehr geehrter Herr Rieder,",
            "vielen Dank für Ihre Nachricht zur Anpassung der Preise in unserem Rahmenvertrag. Wir haben Ihre Anfrage mit der beigefügten Aufstellung an die zuständige Stelle weitergegeben, die sich bei Ihnen meldet.",
          ),
          en: reply(
            "en",
            "Dear Mr Rieder,",
            "thank you for your message about adjusting the prices of our framework agreement. We have passed your request, with the attached list, to the responsible person, who will contact you.",
          ),
        },
      },
      routing: {
        level: "KEY_USER",
        recipient: "Sabine Hartmann, key user, Operating Company A",
        summaryEn:
          `Alpenblick Verpackung KG (100533) asks to raise the prices of its framework agreement for packaging material and to confirm the change. ` +
          `From the Excel attachment: 14 items, increases between 6 % and 11 % per item, 8.5 % on average, from ${fromEn}. ` +
          "The supplier gives higher costs of cardboard and energy as the reason and offers to talk about next year's quantities.",
        summaryDe:
          `Die Alpenblick Verpackung KG (100533) bittet, die Preise ihres Rahmenvertrags für Verpackungsmaterial zu erhöhen und die Änderung zu bestätigen. ` +
          `Aus dem Excel-Anhang: 14 Positionen, Erhöhung je Position zwischen 6 % und 11 %, im Mittel 8,5 %, gültig ab ${fromDe}. ` +
          "Als Grund nennt der Lieferant gestiegene Kosten für Karton und Energie; er bietet ein Gespräch über die Mengen im kommenden Jahr an.",
      },
    },
    {
      messageId: "M5",
      hoursAgo: 20,
      minute: 26,
      senderName: "Katja Lehmann",
      senderAddress: "katja.lehmann@postfach-mail.example",
      subject: "Who in our company administers our network account",
      language: "en",
      supplier: "100526",
      isInquiry: true,
      topic: "ACCOUNT_ROLES",
      responsibility: "SUPPLIER",
      approvedAnswerFound: true,
      state: "DRAFT_READY",
      body:
        "Good afternoon,\n\nI have just started at Spreewald Gebäudeservice GmbH and I am supposed to send our invoices to you through SAP Business Network. " +
        "When I log on, I cannot see the invoicing area, and the message in the attached document says that my user has no role for invoicing. " +
        "Could you assign the role to me, or tell me who in our company can do that? " +
        "I am writing from my private address because my company account is not set up yet.\n\n" +
        "Many thanks\nKatja Lehmann\nOffice Assistant\nSpreewald Gebäudeservice GmbH",
      attachments: [
        {
          fileName: "Screenshot_Rolle.docx",
          type: "WORD",
          sizeKb: 92,
          units: 1,
          read: true,
          passage: "You do not have permission to access this area. Contact the administrator of your account to request the role “Invoicing”.",
        },
      ],
      phrases: [
        ["my user has no role for invoicing", "Topic"],
        ["tell me who in our company can do that", "Responsibility"],
        ["I have just started at Spreewald Gebäudeservice GmbH", "Responsibility"],
      ],
      sources: ["KA-05"],
      drafts: {
        REPLY: {
          en: reply(
            "en",
            "Dear Ms Lehmann,",
            "thank you for your message. Roles in your company's account on SAP Business Network are assigned inside your own organisation, by the administrator of your account; we as the customer cannot assign them. " +
              "In SAP Business Network every user finds the administrator in the user menu under “My account”. Please ask that person to give you the role “Invoicing”.",
          ),
          de: reply(
            "de",
            "Sehr geehrte Frau Lehmann,",
            "vielen Dank für Ihre Nachricht. Rollen im Konto Ihres Unternehmens in SAP Business Network vergibt Ihre eigene Organisation, und zwar der Administrator Ihres Kontos; wir als Kunde können sie nicht vergeben. " +
              "In SAP Business Network findet jeder Benutzer den Administrator im Benutzermenü unter „Mein Konto“. Bitten Sie diese Person, Ihnen die Rolle „Rechnungsstellung“ zu geben.",
          ),
        },
      },
    },
    {
      messageId: "M6",
      hoursAgo: 26,
      minute: 53,
      senderName: "Clara Neumann, Visitor Services, Messebüro Nordhafen GmbH",
      senderAddress: "c.neumann@messebuero-nordhafen.example",
      subject: "Invitation to a trade fair",
      language: "en",
      supplier: null,
      isInquiry: false,
      topic: null,
      responsibility: null,
      approvedAnswerFound: false,
      state: "NOT_INQUIRY",
      body:
        "Dear Sir or Madam,\n\nwe would like to invite you to the trade fair for industrial purchasing, which takes place in Hamburg in the spring. " +
        "More than 300 suppliers of components, services and logistics present their offers, and the programme includes talks on supplier management and digital purchasing. " +
        "Visitors from purchasing departments receive free tickets. The attached presentation gives the programme and the exhibitors so far. We would be pleased to welcome you.\n\n" +
        "Kind regards\nClara Neumann\nVisitor Services\nMessebüro Nordhafen GmbH",
      attachments: [{ fileName: "Programm_Fachmesse.pptx", type: "POWERPOINT", sizeKb: 3150, units: 8, read: false, passage: null }],
      phrases: [],
      sources: [],
      drafts: {},
    },
    {
      messageId: "M7",
      hoursAgo: 30,
      minute: 11,
      senderName: "Peter Moser, Quality Manager, Inntal Elektrotechnik GmbH",
      senderAddress: "p.moser@inntal-elektrotechnik.example",
      subject: "Where does our qualification stand",
      language: "en",
      supplier: "100627",
      isInquiry: true,
      topic: "QUALIFICATION_STATUS",
      responsibility: "CUSTOMER",
      approvedAnswerFound: false,
      noAnswerReason: "NEEDS_DATA",
      state: "NEEDS_ROUTING",
      body:
        "Dear Sir or Madam,\n\nour sales colleagues tell us that an order of yours for electronic components is waiting because of our qualification with you. " +
        "Could you please tell us where our qualification stands and whether you need anything else from us, for example a questionnaire? " +
        "We would like to avoid a delay of the order and can send documents at short notice.\n\n" +
        "Kind regards\nPeter Moser\nQuality Manager\nInntal Elektrotechnik GmbH",
      attachments: [],
      phrases: [
        ["where our qualification stands", "Topic"],
        ["whether you need anything else from us", "Topic"],
        ["our qualification with you", "Responsibility"],
      ],
      sources: [],
      drafts: {
        HOLDING: {
          en: reply(
            "en",
            "Dear Mr Moser,",
            "thank you for your message about your qualification. We have passed your question to the buyer responsible for your company, who will contact you.",
          ),
          de: reply(
            "de",
            "Sehr geehrter Herr Moser,",
            "vielen Dank für Ihre Nachricht zu Ihrer Qualifizierung. Wir haben Ihre Frage an den für Ihr Unternehmen zuständigen Einkäufer weitergegeben, der sich bei Ihnen meldet.",
          ),
        },
      },
      routing: {
        level: "BUYER",
        recipient: "Lukas Brandt, buyer for Inntal Elektrotechnik GmbH",
        summaryEn:
          "Inntal Elektrotechnik GmbH (100627) asks where its qualification stands and whether anything else is needed, for example a questionnaire, because an order for electronic components is said to be waiting. " +
          "The answer needs the supplier's qualification data, which the agent does not read in this step.",
        summaryDe:
          "Die Inntal Elektrotechnik GmbH (100627) fragt, wie der Stand ihrer Qualifizierung ist und ob noch etwas gebraucht wird, etwa ein Fragebogen, weil eine Bestellung über elektronische Bauteile warten soll. " +
          "Die Antwort braucht die Qualifizierungsdaten des Lieferanten, die der Agent in diesem Schritt nicht liest.",
      },
    },
  ];
}
