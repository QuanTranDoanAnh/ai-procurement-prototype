using {ws.procurement as db} from '../db/schema';

/** WP1: suppliers and their readiness, requisitions (PROTOTYPE-ARCHITECTURE.md, section 1) */
@requires: 'authenticated-user'
service ReadinessService @(path: '/odata/v4/readiness') {

  // The readiness view lists the scopes with a supplier. How a look-up without a supplier opens the
  // same page is decided in slice S7. Every result field is written by srv/readiness/store.js (D-034).
  @readonly
  entity SupplierScopes            as projection on db.SupplierScopes {
        *,
        operatingCompany.country as country,
        // "1 of 2" in the language of the request, computed when read (srv/readiness-service.js)
        virtual null             as coverageText    : String(40),
        // "On-site installation services: Gap, Steel components: Ready": one status per product group
        virtual null             as groupStatusText : String(500)
      }
      where
        supplier.supplierNumber is not null;

  @readonly
  entity ScopeProductGroups        as projection on db.ScopeProductGroups;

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
        virtual null as functionsText : String(500)
      };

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
  entity ExceptionRequests         as projection on db.ExceptionRequests;

  @readonly
  entity Requirements              as projection on db.Requirements;

  @readonly
  entity RuleVersions              as projection on db.RuleVersions;

  @readonly
  entity QualificationRules        as projection on db.QualificationRules;

  @readonly
  entity ProductGroups             as projection on db.ProductGroups;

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
