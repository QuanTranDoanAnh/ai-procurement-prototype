namespace ws.procurement;

using {
  Currency,
  sap.common.CodeList
} from '@sap/cds/common';

// Entities of PROTOTYPE-ARCHITECTURE.md sections 2.1 to 2.4 (version 3.1). Code lists carry their
// name in English and German. No status of the readiness check is seeded: the status fields below
// are written only by srv/readiness/store.js from srv/readiness/check.js (decision D-034).

// ---------------------------------------------------------------------------
// Code lists
// ---------------------------------------------------------------------------

/** Product group; also the material group of a requisition item */
entity ProductGroups : CodeList {
  key code       : String(10);
      parent     : Association to ProductGroups;
      /** The product group appears in the workbook; "General, 3" covers every such group (D-040) */
      inWorkbook : Boolean default true;
}

entity Functions : CodeList {
  key code : String(10);
}

/** Central or modular questionnaire */
entity RequirementKinds : CodeList {
  key code : String(10);
}

/** State of a questionnaire in SAP Ariba SLP (simulated) */
entity QuestionnaireStates : CodeList {
  key code : String(20);
}

/** The status display of the customer's IT, shown with its origin and never derived from the check */
entity SupplierStatuses : CodeList {
  key code : String(20);
}

/** Status of a product group or a requisition item: the words of the UI design standards, 6.1 */
entity QualificationStatuses : CodeList {
  key code : String(20);
}

/** State of a requirement: the words of the UI design standards, 6.2 */
entity RequirementStates : CodeList {
  key code : String(20);
}

/** State of an exception request: the words of the UI design standards, 6.3 */
entity ExceptionRequestStates : CodeList {
  key code : String(20);
}

entity RuleVersionStates : CodeList {
  key code : String(20);
}

entity TabReviewStates : CodeList {
  key code : String(20);
}

entity RuleFlags : CodeList {
  key code : String(5);
}

entity ConditionTypes : CodeList {
  key code : String(20);
}

entity ProposalStates : CodeList {
  key code : String(20);
}

entity ItemKinds : CodeList {
  key code : String(10);
}

entity DecisionCardStates : CodeList {
  key code : String(10);
}

/** Kind of an open item (S10, D-055) */
entity OpenItemKinds : CodeList {
  key code : String(20);
}

entity HistoryEvents : CodeList {
  key code : String(30);
}

// ---------------------------------------------------------------------------
// 2.1 Shared
// ---------------------------------------------------------------------------

entity OperatingCompanies : CodeList {
  key code    : String(10);
      country : String(2);
}

entity Suppliers {
  key supplierNumber      : String(6);
      name                : String(80);
      city                : String(40);
      country             : String(2);
      /** Existing qualification status display of the customer's IT */
      qualificationStatus : Association to SupplierStatuses;
      /** State of the questionnaires in SAP Ariba SLP (simulated) */
      questionnaires      : Association to many SupplierQuestionnaires
                              on questionnaires.supplier = $self;
}

/** What happened to a scope, a request, a requisition item, a rule version or a message */
entity HistoryEntries {
  key ID         : UUID;
      objectType : String(20) enum {
        SupplierScope;
        ExceptionRequest;
        RequisitionItem;
        RuleVersion;
        InquiryMessage;
      };
      objectKey  : String(20);
      time       : Timestamp;
      person     : String(80);
      event      : Association to HistoryEvents;
      detail     : String(500);
}

// ---------------------------------------------------------------------------
// 2.2 Rule base
// ---------------------------------------------------------------------------

entity Requirements {
  key code           : String(10);
      name           : localized String(80);
      kind           : Association to RequirementKinds;
      owningFunction : Association to Functions;
}

/** One import of the workbook */
entity RuleVersions {
  key version     : String(7);
      importedAt  : Timestamp;
      state       : Association to RuleVersionStates;
      activatedBy : String(80);
      activatedAt : Timestamp;
}

/** A tab of the workbook, one per function */
entity WorkbookTabs : CodeList {
  key code     : String(10);
      function : Association to Functions;
      owner    : String(80);
}

/** State of a tab in a rule version */
entity TabReviews {
  key ruleVersion  : Association to RuleVersions;
  key tab          : Association to WorkbookTabs;
      state        : Association to TabReviewStates;
      signedOffBy  : String(80);
      signedOffAt  : Timestamp;
}

/** "This product group needs this requirement" */
entity QualificationRules {
  key ruleVersion      : Association to RuleVersions;
  key tab              : Association to WorkbookTabs;
  key workbookRow      : Integer;
      /** Empty: every product group of the workbook (D-040) */
      productGroup     : Association to ProductGroups;
      /** Empty: all operating companies */
      operatingCompany : Association to OperatingCompanies;
      /** Empty: all countries */
      country          : String(2);
      requirement      : Association to Requirements;
      flag             : Association to RuleFlags;
      conditionType    : Association to ConditionTypes;
      conditionValue   : String(20);
}

/** What stands in for a model's proposal for a row with a comment */
entity RuleProposals {
  key ruleVersion            : Association to RuleVersions;
  key tab                    : Association to WorkbookTabs;
  key workbookRow            : Integer;
      comment                : String(500);
      proposedConditionType  : Association to ConditionTypes;
      proposedConditionValue : String(20);
      proposedText           : localized String(300);
      state                  : Association to ProposalStates;
      decidedBy              : String(80);
      decidedAt              : Timestamp;
      finalConditionType     : Association to ConditionTypes;
      finalConditionValue    : String(20);
}

// ---------------------------------------------------------------------------
// 2.3 Qualification
// ---------------------------------------------------------------------------

/** A supplier for an operating company, or a look-up without a supplier */
entity SupplierScopes {
  key ID                  : String(10);
      supplier            : Association to Suppliers;
      operatingCompany    : Association to OperatingCompanies;
      createdAt           : Timestamp;
      productGroups       : Composition of many ScopeProductGroups
                              on productGroups.scope = $self;
      history             : Association to many HistoryEntries
                              on  history.objectKey  = ID
                              and history.objectType = 'SupplierScope';
      requirements        : Association to many ScopeRequirements
                              on  requirements.scope       = $self
                              and requirements.conditional = false;
      conditionalRequirements : Association to many ScopeRequirements
                              on  conditionalRequirements.scope       = $self
                              and conditionalRequirements.conditional = true;
      /** A look-up without a supplier (D-044) */
      isLookup            : Boolean default false;
      isNotLookup         : Boolean default true;
      // Result of the check (D-034)
      coveredCount        : Integer;
      groupCount          : Integer;
      coverageCriticality : Integer;
      /** At least one product group is not covered (Gap or Exception pending) */
      hasGroupNotCovered  : Boolean;
      ruleVersion         : String(7);
      checkedAt           : Timestamp;
}

entity ScopeProductGroups {
  key scope        : Association to SupplierScopes;
  key productGroup : Association to ProductGroups;
      // Result of the check (D-034)
      status       : Association to QualificationStatuses;
      criticality  : Integer;
      /** Why the status is "Not checked": NO_RULE, or CHECK_FAILED when a rule could not be evaluated (D-053) */
      reason       : String(20);
}

/**
 * Result of the check per scope, product group and requirement (D-043). Written only by
 * srv/readiness/store.js from srv/readiness/check.js and recomputed before every read (D-034).
 * A row with `conditional` applies only under a condition that needs the data of a purchase.
 */
entity ScopeRequirements {
  key scope              : Association to SupplierScopes;
  key productGroup       : Association to ProductGroups;
  key requirement        : Association to Requirements;
      conditional        : Boolean default false;
      isLookup           : Boolean default false;
      sortOrder          : Integer;
      ruleVersion        : String(7);
      tab                : Association to WorkbookTabs;
      workbookRow        : Integer;
      function           : Association to Functions;
      conditionType      : Association to ConditionTypes;
      conditionValue     : String(20);
      /** Empty for a look-up */
      questionnaireState : Association to QuestionnaireStates;
      stateSince         : Date;
      validTo            : Date;
      state              : Association to RequirementStates;
      criticality        : Integer;
      request            : Association to ExceptionRequests;
      /** The latest request for this supplier, product group, operating company and requirement, in any state */
      lastRequest        : Association to ExceptionRequests;
      supplierNumber     : String(6);
      operatingCompany   : Association to OperatingCompanies;
      /** Every request for this supplier, product group, operating company and requirement */
      requests           : Association to many ExceptionRequests
                             on  requests.supplier.supplierNumber = supplierNumber
                             and requests.productGroup            = productGroup
                             and requests.operatingCompany        = operatingCompany
                             and requests.requirement             = requirement;
      /** The next actions of section 3.4, comma-separated codes */
      nextActions        : String(100);
      /** No next action leads to SAP Ariba SLP (S7-07) */
      slpActionHidden    : Boolean default true;
}

/** State of one questionnaire for one supplier in SAP Ariba SLP (simulated) */
entity SupplierQuestionnaires {
  key supplier    : Association to Suppliers;
  key requirement : Association to Requirements;
      state       : Association to QuestionnaireStates;
      stateSince  : Date;
      validTo     : Date;
}

/** The exception register */
entity ExceptionRequests {
  key requestNumber    : String(8);
      supplier         : Association to Suppliers;
      productGroup     : Association to ProductGroups;
      operatingCompany : Association to OperatingCompanies;
      requirement      : Association to Requirements;
      function         : Association to Functions;
      requestedBy      : String(80);
      /** User ID of the requester (D-049), so that "not the requester" is checked on the user */
      requestedByUser  : String(20);
      requestedAt      : Timestamp;
      justification    : String(1000);
      state            : Association to ExceptionRequestStates;
      question         : String(500);
      answer           : String(1000);
      decidedBy        : String(80);
      decidedAt        : Timestamp;
      reason           : String(500);
      reviewDate       : Date;
      ruleVersion      : String(7);
      cards            : Composition of many DecisionCards
                           on cards.request = $self;
      history          : Association to many HistoryEntries
                           on  history.objectKey  = requestNumber
                           and history.objectType = 'ExceptionRequest';
}

/**
 * An exception request that a user has prepared and not yet confirmed (D-049). It is not a request:
 * only confirmAction by the user who prepared it creates one; cancelAction deletes it.
 */
entity PreparedActions {
  key ID               : UUID;
      preparedBy       : String(20);
      preparedAt       : Timestamp;
      scope            : Association to SupplierScopes;
      supplier         : Association to Suppliers;
      productGroup     : Association to ProductGroups;
      operatingCompany : Association to OperatingCompanies;
      requirement      : Association to Requirements;
      function         : Association to Functions;
      /** The drafted justification as prepared; the stored one is the text at Confirm */
      draft            : String(2000);
      aiGenerated      : Boolean;
}

/** Who decides for a function and an operating company */
entity ApproverDirectory {
  key function           : Association to Functions;
  key operatingCompany   : Association to OperatingCompanies;
      representative     : String(80);
      /** User ID of the representative, if a mock user */
      representativeUser : String(20);
      deputy             : String(80);
      deputyUser         : String(20);
}

/** The card sent for a request (simulated) */
entity DecisionCards {
  key request       : Association to ExceptionRequests;
  key recipient     : String(80);
      recipientUser : String(20);
      sentAt        : Timestamp;
      delivered     : Boolean;
      state         : Association to DecisionCardStates;
}

/** Stand-ins for model output (seeded from slices S7 and S8) */
entity PreparedTexts {
  key ID           : UUID;
      kind         : String(20) enum {
        explanation;
        justification;
      };
      supplier     : Association to Suppliers;
      productGroup : Association to ProductGroups;
      requirement  : Association to Requirements;
      /** The requirement state the text was written for */
      writtenFor   : Association to RequirementStates;
      text         : localized String(2000);
}

// ---------------------------------------------------------------------------
// 2.4 Requisition
// ---------------------------------------------------------------------------

/** One item of a purchase requisition (simulated). There is no entity for the requisition as a whole */
entity PurchaseRequisitionItems {
  key requisitionNumber : String(8);
  key itemNumber        : Integer;
      shortText         : String(80);
      operatingCompany  : Association to OperatingCompanies;
      supplier          : Association to Suppliers;
      materialGroup     : Association to ProductGroups;
      itemKind          : Association to ItemKinds;
      performedOnSite   : Boolean default false;
      quantity          : Decimal(13, 0);
      unit              : String(3);
      value             : Decimal(15, 2);
      currency          : Currency;
      purchasingGroup   : String(3);
      createdBy         : String(80);
      createdOn         : Date;
      savedAt           : Timestamp;
      history           : Association to many HistoryEntries
                            on  history.objectKey  = historyKey
                            and history.objectType = 'RequisitionItem';
      /** "10004512/10": key of the history entries */
      historyKey        : String(20);
      // Result of the check (D-034); empty for an item without a supplier
      status            : Association to QualificationStatuses;
      criticality       : Integer;
      ruleVersion       : String(7);
      checkedAt         : Timestamp;
      /** Reason of "Not checked" when the check did not answer (S9-08); empty otherwise */
      checkFailed       : Boolean default false;
      // S9 (D-053)
      /** The justification being entered; cleared when it no longer applies */
      justification     : String(1000);
      /** Scope of supplier and operating company, for "Open Readiness View" (D-052) */
      readinessScope    : String(10);
      /** The first requirement of the warning that has no open request, for "Request Exception" (D-052) */
      exceptionTarget   : String(10);
}

/** What was recorded when a requisition item continued with a gap */
entity RequisitionJustifications {
  key ID                : UUID;
      requisitionNumber : String(8);
      itemNumber        : Integer;
      user              : String(80);
      time              : Timestamp;
      text              : String(1000);
      request           : Association to ExceptionRequests;
      status            : Association to QualificationStatuses;
      ruleVersion       : String(7);
      stillApplies      : Boolean default true;
}

// ---------------------------------------------------------------------------
// Open items (architecture 4.4, journeys 14.1; S10, D-055)
// ---------------------------------------------------------------------------

/**
 * What waits for someone: requests in state requested or returned, cards not delivered, product
 * groups in use that no rule covers, functions without a representative for an operating company.
 * Rebuilt by the rule service from the register, the cards, the directory and the rules before
 * each read; nothing else writes it.
 */
entity OpenItems {
  key ID               : String(40);
      kind             : Association to OpenItemKinds;
      subject          : String(300);
      function         : Association to Functions;
      operatingCompany : Association to OperatingCompanies;
      /** Since when the item waits; empty where no date applies */
      since            : Date;
      ageDays          : Integer;
      request          : Association to ExceptionRequests;
      requestState     : Association to ExceptionRequestStates;
      /** Semantic state of the request state (UI standards 6.3); empty for other kinds */
      criticality      : Integer;
}

// ---------------------------------------------------------------------------
// 2.5 Supplier inquiry (architecture 2.5 and 4.5; S11)
// ---------------------------------------------------------------------------

/** State of a message (D-059): Draft ready → Answered; Needs routing → Routed; Not an inquiry stays */
entity MessageStates : CodeList {
  key code : String(20);
}

/** Language of a message and of a draft */
entity MessageLanguages : CodeList {
  key code : String(2);
}

/** Topics of supplier inquiries */
entity Topics : CodeList {
  key code : String(30);
}

/** Who can answer an inquiry: the customer, SAP Business Network, or the supplier's own organisation */
entity Responsibilities : CodeList {
  key code : String(20);
}

entity AttachmentTypes : CodeList {
  key code : String(20);
}

/** Reply or holding reply */
entity DraftKinds : CodeList {
  key code : String(10);
}

entity DraftStates : CodeList {
  key code : String(10);
}

/** Why a message of a supplier inquiry has no drafted answer */
entity NoAnswerReasons : CodeList {
  key code : String(20);
}

/** The customer's chain: buyer, key user of the operating company, central administration, ticket */
entity EscalationLevels : CodeList {
  key code     : String(20);
      sequence : Integer;
}

/** An e-mail in the mailbox (simulated). Body and attachment text are data, stored as plain text */
entity InquiryMessages {
  key messageId           : String(4);
      receivedAt          : Timestamp;
      senderName          : String(120);
      senderAddress       : String(120);
      subject             : String(200);
      body                : String(3000);
      language            : Association to MessageLanguages;
      /** The supplier recognised from the sender or the content; empty if none */
      supplier            : Association to Suppliers;
      isInquiry           : Boolean;
      topic               : Association to Topics;
      responsibility      : Association to Responsibilities;
      approvedAnswerFound : Boolean;
      /** Why no answer is drafted, for an inquiry without an approved answer */
      noAnswerReason      : Association to NoAnswerReasons;
      state               : Association to MessageStates;
      /** The language of the draft the buyer has in front of them (position C10) */
      replyLanguage       : Association to MessageLanguages;
      attachments         : Composition of many Attachments
                              on attachments.message = $self;
      phrases             : Composition of many ClassificationPhrases
                              on phrases.message = $self;
      sources             : Composition of many MessageSources
                              on sources.message = $self;
      drafts              : Composition of many Drafts
                              on drafts.message = $self;
      routing             : Composition of one RoutingProposals
                              on routing.message = $self;
      history             : Association to many HistoryEntries
                              on  history.objectKey  = messageId
                              and history.objectType = 'InquiryMessage';
}

/** Files of a message; read or not, with the passage that was used */
entity Attachments {
  key message  : Association to InquiryMessages;
  key fileName : String(120);
      type     : Association to AttachmentTypes;
      sizeKb   : Integer;
      /** Pages, sheets or slides, by type */
      units    : Integer;
      read     : Boolean;
      passage  : String(1000);
}

/** The phrases of the message that led to topic and responsibility */
entity ClassificationPhrases {
  key message  : Association to InquiryMessages;
  key position : Integer;
      phrase   : String(300);
      leadsTo  : String(20) enum {
        Topic;
        Responsibility;
      };
}

/** Approved knowledge (simulated sources) */
entity KnowledgeArticles {
  key articleId   : String(10);
      title       : localized String(200);
      sourceName  : localized String(80);
      location    : localized String(200);
      topic       : Association to Topics;
      lastChanged : Date;
}

/** The articles used for a message */
entity MessageSources {
  key message : Association to InquiryMessages;
  key article : Association to KnowledgeArticles;
}

/** Drafted reply or holding reply, one per message, kind and language; each language keeps its own text */
entity Drafts {
  key message      : Association to InquiryMessages;
  key kind         : Association to DraftKinds;
  key language     : Association to MessageLanguages;
      preparedText : String(3000);
      currentText  : String(3000);
      editedBy     : String(80);
      editedAt     : Timestamp;
      state        : Association to DraftStates;
      approvedBy   : String(80);
      sentAt       : Timestamp;
      /** The text as sent: the text the buyer confirmed */
      sentText     : String(3000);
}

/** Where a message without a drafted answer should go, with a summary in English and German */
entity RoutingProposals {
  key message   : Association to InquiryMessages;
      level     : Association to EscalationLevels;
      recipient : String(120);
      summaryEn : String(1000);
      summaryDe : String(1000);
      routedBy      : String(80);
      routedAt      : Timestamp;
      /** The summary as it was confirmed and forwarded */
      routedSummary : String(1000);
}

/**
 * A send or a routing that a buyer has prepared and not yet confirmed (D-058). Only approveAndSend
 * or route with its ID, by the user who prepared it, executes it; cancelAction deletes it.
 */
entity PreparedMailActions {
  key ID         : UUID;
      preparedBy : String(20);
      preparedAt : Timestamp;
      message    : Association to InquiryMessages;
      kind       : String(10) enum {
        Send;
        Route;
      };
      draftKind  : Association to DraftKinds;
      language   : Association to MessageLanguages;
}

/**
 * Slice S16 (D-071): a preparation in PreparedActions or PreparedMailActions that an agent outside
 * the prototype made through the MCP adapter. It is listed in "Ask about Procurement Data
 * (simulated)", where the person who prepared it confirms or cancels it. A row whose preparation no
 * longer exists (confirmed, cancelled, replaced, reset) is not listed and is removed.
 */
entity AgentChannelActions {
      /** The ID of the preparation in PreparedActions or PreparedMailActions */
  key ID         : UUID;
      /** readiness or inquiry: the service whose confirm operation executes it */
      service    : String(20);
      /** EXCEPTION, SEND, ROUTE */
      kind       : String(20);
      preparedBy : String(20);
      preparedAt : Timestamp;
      /** The object it acts on: scope|product group|requirement, or the message ID */
      recordKey  : String(200);
}

// ---------------------------------------------------------------------------
// Slice S13: answers of SAP Business AI (simulated) (D-065)
// ---------------------------------------------------------------------------

/**
 * A text that the model behind SAP Business AI (simulated) wrote in live mode, kept per place,
 * object and language, so that a reload or another viewer sees the same text. The prepared texts
 * stay where they are and are the fallback. The demo reset empties this table.
 */
entity AiAnswers {
      /** REPLY, HOLDING (drafts), SUMMARY (agent's note), EXPLANATION, JUSTIFICATION */
  key kind      : String(20);
      /** The object the text belongs to, for example the message ID */
  key objectKey : String(120);
  key language  : String(2);
      text      : String(3000);
      /** The model that wrote the text */
      model     : String(80);
      createdAt : Timestamp;
}
