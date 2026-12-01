namespace ws.procurement;

using {
  Currency,
  sap.common.CodeList
} from '@sap/cds/common';

// ---------------------------------------------------------------------------
// Code lists (name in English and German)
// ---------------------------------------------------------------------------

entity ProductGroups : CodeList {
  key code : String(10);
}

entity Functions : CodeList {
  key code : String(10);
}

entity RequirementTypes : CodeList {
  key code : String(10);
}

/** State of a requirement in SAP Ariba SLP (simulated) */
entity SlpStates : CodeList {
  key code : String(20);
}

/** The customer's own qualification status display, shown for contrast */
entity SupplierStatuses : CodeList {
  key code : String(20);
}

entity ExceptionStatuses : CodeList {
  key code : String(20);
}

entity ExceptionValidities : CodeList {
  key code : String(20);
}

entity HistoryEvents : CodeList {
  key code : String(30);
}

/** Summary of the readiness of an order: Complete, Gaps, Exception confirmed */
entity ReadinessStatuses : CodeList {
  key code : String(20);
}

/** Result of one requirement: Met, Gap: missing, Gap: in progress, Gap: expired */
entity ReadinessResultTypes : CodeList {
  key code : String(20);
}

/** Exception state of one requirement: none, requested, confirmed, rejected */
entity ExceptionStates : CodeList {
  key code : String(20);
}

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

entity Suppliers {
  key supplierNumber      : String(6);
      name                : String(80);
      city                : String(40);
      country             : String(2);
      qualificationStatus : Association to SupplierStatuses;
      qualifications      : Composition of many SupplierQualifications
                              on qualifications.supplier = $self;
      productGroups       : Composition of many SupplierProductGroups
                              on productGroups.supplier = $self;
}

/** What happened to a purchase order or a message */
entity HistoryEntries {
  key ID         : UUID;
      objectType : String(20) enum {
        PurchaseOrder;
        InquiryMessage;
      };
      objectKey  : String(20);
      time       : Timestamp;
      person     : String(80);
      event      : Association to HistoryEvents;
      detail     : String(200);
}

// ---------------------------------------------------------------------------
// WP1: qualification readiness
// ---------------------------------------------------------------------------

entity Requirements {
  key code            : String(10);
      name            : localized String(80);
      type            : Association to RequirementTypes;
      owningFunction  : Association to Functions;
}

/** One import of the rule workbook */
entity RuleVersions {
  key version    : Integer;
      importedAt : Timestamp;
      importedBy : String(80);
      active     : Boolean;
}

/** "This product group requires this requirement" */
entity QualificationRules {
  key ruleVersion  : Association to RuleVersions;
  key productGroup : Association to ProductGroups;
  key requirement  : Association to Requirements;
      workbookRow  : Integer;
}

/** State of one requirement for one supplier in SAP Ariba SLP (simulated) */
entity SupplierQualifications {
  key supplier    : Association to Suppliers;
  key requirement : Association to Requirements;
      state       : Association to SlpStates;
      stateSince  : Date;
      validTo     : Date;
}

/** Product groups a supplier is qualified for in SAP Ariba SLP (simulated) */
entity SupplierProductGroups {
  key supplier       : Association to Suppliers;
  key productGroup   : Association to ProductGroups;
      qualifiedSince : Date;
}

entity PurchaseOrders {
  key orderNumber     : String(10);
      supplier        : Association to Suppliers;
      purchasingGroup : String(3);
      orderDate       : Date;
      netValue        : Decimal(15, 2);
      currency        : Currency;
      createdBy       : String(80);
      savedAt         : Timestamp;
      /** Product group of the first item, for the list and its filter */
      productGroup    : Association to ProductGroups;
      items           : Composition of many PurchaseOrderItems
                          on items.order = $self;
      exceptions      : Association to many ExceptionRequests
                          on exceptions.order = $self;
      history         : Association to many HistoryEntries
                          on  history.objectKey  = orderNumber
                          and history.objectType = 'PurchaseOrder';
      // Readiness: written only from the result of srv/readiness/check.js (D-022)
      readinessResults     : Composition of many ReadinessResults
                               on readinessResults.order = $self;
      readinessStatus      : Association to ReadinessStatuses;
      openGapCount         : Integer;
      requirementCount     : Integer;
      readinessCriticality : Integer;
      readinessRuleVersion : Integer;
      /** Time of the SAP Ariba SLP data the result was determined from (simulated) */
      readinessDataAt      : Timestamp;
}

entity PurchaseOrderItems {
  key order        : Association to PurchaseOrders;
  key itemNumber   : Integer;
      shortText    : String(80);
      productGroup : Association to ProductGroups;
      quantity     : Decimal(13, 0);
      unit         : String(3);
      netPrice     : Decimal(15, 2);
}

/** Result of the readiness check for one order and one requirement (D-022) */
entity ReadinessResults {
  key order            : Association to PurchaseOrders;
  key requirement      : Association to Requirements;
      productGroup     : Association to ProductGroups;
      ruleVersion      : Integer;
      workbookRow      : Integer;
      slpState         : Association to SlpStates;
      stateSince       : Date;
      validTo          : Date;
      daysInState      : Integer;
      result           : Association to ReadinessResultTypes;
      isGap            : Boolean;
      criticality      : Integer;
      exceptionState   : Association to ExceptionStates;
      exceptionRequest : Association to ExceptionRequests;
}

/** Exception register */
entity ExceptionRequests {
  key requestNumber      : String(8);
      order              : Association to PurchaseOrders;
      requirement        : Association to Requirements;
      supplier           : Association to Suppliers;
      productGroup       : Association to ProductGroups;
      function           : Association to Functions;
      requestedBy        : String(80);
      requestedAt        : Timestamp;
      justification      : String(1000);
      validity           : Association to ExceptionValidities;
      status             : Association to ExceptionStatuses;
      decidedBy          : String(80);
      decidedAt          : Timestamp;
      condition          : String(500);
      reasonOfRejection  : String(500);
}

/** Conversation in the assistant pane of an order (filled from slice S2) */
entity AssistantMessages {
  key ID       : UUID;
      order    : Association to PurchaseOrders;
      user     : String(20);
      role     : String(10) enum {
        user;
        assistant;
      };
      text     : String(2000);
      cardType : String(10) enum {
        none;
        insight;
        action;
        result;
        alert;
      };
      source   : String(200);
      time     : Timestamp;
      /** The prepared action an action card shows (D-026) */
      preparedAction : Association to PreparedActions;
}

/** An action the assistant prepared and the user has not confirmed yet (filled from slice S2) */
entity PreparedActions {
  key ID                : UUID;
      actionType        : String(30) enum {
        RequestException;
      };
      order             : Association to PurchaseOrders;
      requirement       : Association to Requirements;
      recipientFunction : Association to Functions;
      actingPerson      : String(80);
      /** User ID of the person who asked; only this user may confirm (D-026) */
      askedBy           : String(20);
      justification     : String(1000);
      effect            : String(500);
      state             : String(10) enum {
        prepared;
        confirmed;
        cancelled;
      };
}

/** Texts that stand in for model output (filled from slice S2) */
entity PreparedTexts {
  key ID          : UUID;
      kind        : String(20) enum {
        explanation;
        justification;
      };
      order       : Association to PurchaseOrders;
      requirement : Association to Requirements;
      language    : String(2);
      text        : String(2000);
      writtenFor  : String(200);
}
