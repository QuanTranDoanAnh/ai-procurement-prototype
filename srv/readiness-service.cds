using {ws.procurement as db} from '../db/schema';

/** WP1: suppliers and their readiness, requisitions (PROTOTYPE-ARCHITECTURE.md, section 1) */
@requires: 'authenticated-user'
service ReadinessService @(path: '/odata/v4/readiness') {

  // The readiness view lists the scopes with a supplier; a look-up without a supplier is read by its
  // key only and opens the same page (D-044). Every result field is written by
  // srv/readiness/store.js (D-034, D-043).
  @readonly
  entity SupplierScopes            as projection on db.SupplierScopes {
        *,
        operatingCompany.country as country,
        // The country in the language of the request ("Germany")
        virtual null             as countryName     : String(60),
        // "1 of 2" in the language of the request, computed when read (srv/readiness-service.js)
        virtual null             as coverageText    : String(60),
        // "On-site installation services: Gap, Steel components: Ready": one status per product group
        virtual null             as groupStatusText : String(500),
        // Supplier name, or "Requirements without a supplier" for a look-up
        virtual null             as titleText       : String(80),
        // Supplier number, or the ID of the look-up
        virtual null             as numberText      : String(20),
        // Functions whose rules are signed off, and those not covered yet (position C6)
        virtual null             as functionsText   : String(500)
      }
      actions {
        /** Adds a product group to the scope; the result includes it at once. Role Purchaser */
        action addProductGroup(productGroup : String(10)) returns SupplierScopes;
        /** Opens the requirements for product groups and an operating company without a supplier */
        @cds.odata.bindingparameter.collection
        action checkWithoutSupplier(operatingCompany : String(10), productGroups : many String(10)) returns SupplierScopes;
      };

  @readonly
  entity ScopeProductGroups        as projection on db.ScopeProductGroups {
        *,
        // Why the status is what it is, for example that no signed-off rule covers the group
        virtual null as reasonText : String(300)
      };

  @readonly
  entity ScopeRequirements         as projection on db.ScopeRequirements {
        *,
        requirement.kind as kind,
        // Name of the product group, the first column of the requirement table (D-043)
        productGroup.name as productGroupName,
        // "HSE tab, row 214"
        virtual null as sourceText     : String(60),
        // "Not sent to this supplier", "Sent to supplier on …", "Approved, valid to …"
        virtual null as slpStateText   : String(300),
        // "Operating companies in Germany" or "All operating companies"
        virtual null as ruleScopeText  : String(100),
        // The condition in words, for example "for a purchase of EUR 50,000 or more"
        virtual null as conditionText  : String(200),
        // The next step, fixed by the state (architecture 3.4); not AI content
        virtual null as nextStepText   : String(300),
        // Text of the link to SAP Ariba SLP (simulated)
        virtual null as slpLinkText    : String(100),
        // Prepared explanation, only if written for the current state (architecture 4.1)
        virtual null as explanationText : String(2000),
        // The rule that the explanation is based on, "HSE tab, row 214, rule version 2026-12"
        virtual null as explanationSourceText : String(200),
        // Where the explanation comes from: SAP Business AI (simulated) or the prepared text (S13)
        virtual null as explanationCreatorText : String(200),
        // The latest request and what it means for the requirement, in words (S8)
        virtual null as requestText : String(1000)
      }
      actions {
        /**
         * Prepares an exception request for the action confirmation: recipient, object, acting
         * person, the drafted justification and the effect. Creates no request (architecture 4.2).
         * Role Purchaser
         */
        action prepareExceptionRequest() returns PreparedRequest;
        /** Answers the question of a returned request and sends it to the function again. Requester only */
        action answerQuestion(answer : String(1000) @title: '{i18n>Answer}') returns ScopeRequirements;
        /** Withdraws a returned request. Requester only */
        action withdrawRequest() returns ScopeRequirements;
      };

  /** What the action confirmation of an exception request shows (UI-CNV-03) */
  type PreparedRequest {
    id          : UUID;
    name        : String(100);
    system      : String(200);
    object      : String(500);
    actor       : String(80);
    content     : String(2000);
    aiGenerated : Boolean;
    effect      : String(300);
    // Where the drafted justification comes from (S13)
    sourceText  : String(200);
  }

  /** Creates the prepared exception request with the justification as confirmed. Only the user who prepared it */
  action confirmAction(action : UUID, justification : String(2000)) returns String(8);
  /** Discards a prepared exception request; nothing is created or sent */
  action cancelAction(action : UUID);

  // Requisition items are changed, never created or deleted (D-041)
  @odata.draft.enabled
  @Capabilities: {
    InsertRestrictions.Insertable: false,
    DeleteRestrictions.Deletable : false
  }
  entity PurchaseRequisitionItems  as projection on db.PurchaseRequisitionItems {
        *,
        // The warning above the content, in the language of the request (srv/readiness-service.js)
        virtual null as warningText : String(1000),
        // Reason of the status "Not checked"
        virtual null as reasonText    : String(300),
        // Functions whose rules are signed off, and those not covered yet (position C6)
        virtual null as functionsText : String(500),
        // The note at the justification: recorded with the user's name, not an exception (UI-CNV-11)
        virtual null as justificationNote : String(300),
        // The unit of the quantity in the language of the request (S12-02, D-064)
        virtual null as unitText : String(20)
      }
      actions {
        /**
         * Where "Open Readiness View" and "Request Exception" lead (D-052): the scope of the item's
         * supplier and operating company, its product group, and for an exception the first
         * requirement of the warning without an open request. Creates the scope or adds the product
         * group under the rule "add a product group" if they do not exist yet. Role Purchaser
         */
        action readinessTarget(forException : Boolean) returns ReadinessTarget;
      };

  type ReadinessTarget {
    scope        : String(10);
    productGroup : String(10);
    requirement  : String(10);
  }

  @readonly
  entity RequisitionJustifications as projection on db.RequisitionJustifications;

  @readonly
  entity HistoryEntries            as projection on db.HistoryEntries {
        *,
        // The detail in the language of the request. Based on the stored detail rather than
        // virtual: CAP leaves a virtual element without a value out of the response.
        detail as detailText : String(500)
      };

  // Master data, SAP Ariba SLP (simulated) and the register: read only (architecture section 4.1)
  @readonly
  entity Suppliers                 as projection on db.Suppliers;

  @readonly
  entity SupplierQuestionnaires    as projection on db.SupplierQuestionnaires;

  @readonly
  entity ExceptionRequests         as projection on db.ExceptionRequests {
        *,
        // Semantic state of the request state (UI standards 6.3); negative only for "Rejected"
        case state.code
          when 'REQUESTED' then 5
          when 'RETURNED' then 2
          when 'CONFIRMED' then 3
          when 'REJECTED' then 1
          when 'DUE_FOR_REVIEW' then 2
          else 0
        end as criticality : Integer
      };

  @readonly
  entity Requirements              as projection on db.Requirements;

  @readonly
  entity RuleVersions              as projection on db.RuleVersions;

  @readonly
  entity QualificationRules        as projection on db.QualificationRules;

  @readonly
  entity ProductGroups             as projection on db.ProductGroups;

  @readonly
  entity WorkbookTabs              as projection on db.WorkbookTabs;

  @readonly
  entity ConditionTypes            as projection on db.ConditionTypes;

  @readonly
  entity RequirementKinds          as projection on db.RequirementKinds;

  @readonly
  entity Functions                 as projection on db.Functions;

  @readonly
  entity OperatingCompanies        as projection on db.OperatingCompanies;

  @readonly
  entity QualificationStatuses     as projection on db.QualificationStatuses;

  @readonly
  entity RequirementStates         as projection on db.RequirementStates;

  @readonly
  entity QuestionnaireStates       as projection on db.QuestionnaireStates;

  @readonly
  entity SupplierStatuses          as projection on db.SupplierStatuses;

  @readonly
  entity ExceptionRequestStates    as projection on db.ExceptionRequestStates;

  @readonly
  entity ItemKinds                 as projection on db.ItemKinds;

  @readonly
  entity HistoryEvents             as projection on db.HistoryEvents;

  /** The signed-in user, for the user menu of the launchpad sandbox */
  type User {
    id        : String(20);
    firstName : String(40);
    lastName  : String(40);
  }

  function currentUser() returns User;
}
