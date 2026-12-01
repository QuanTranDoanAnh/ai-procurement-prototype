using {ws.procurement as db} from '../db/schema';

/** WP1: purchase orders and their qualification readiness */
@requires: 'authenticated-user'
service ReadinessService @(path: '/odata/v4/readiness') {

  // Orders are edited, never created or deleted (review of S0)
  @odata.draft.enabled
  @Capabilities: {
    InsertRestrictions.Insertable: false,
    DeleteRestrictions.Deletable : false
  }
  entity PurchaseOrders         as projection on db.PurchaseOrders {
        *,
        // Texts in the language of the request, computed when read (srv/readiness-service.js)
        virtual null as readinessText : String(40),
        virtual null as warningText   : String(600),
        virtual null as noRulesText   : String(300)
      };

  // Only the product group of an item can be changed; items are not added or removed
  @Capabilities: {
    InsertRestrictions.Insertable: false,
    DeleteRestrictions.Deletable : false
  }
  entity PurchaseOrderItems     as projection on db.PurchaseOrderItems;

  // Written by the service from the readiness check only
  @readonly
  entity ReadinessResults       as projection on db.ReadinessResults {
        *,
        virtual null as stateText     : String(120),
        // "Exception requested, 1 Dec 2026, 10:32": state with the time of the request or decision
        virtual null as exceptionText : String(120)
      } actions {
        /** Says what the real solution would open in SAP Ariba; changes nothing (simulated) */
        action openInAriba();
      };

  @readonly
  entity ReadinessStatuses      as projection on db.ReadinessStatuses;

  @readonly
  entity ReadinessResultTypes   as projection on db.ReadinessResultTypes;

  @readonly
  entity ExceptionStates        as projection on db.ExceptionStates;

  @readonly
  entity SlpStates              as projection on db.SlpStates;

  @readonly
  entity SupplierStatuses       as projection on db.SupplierStatuses;

  @readonly
  entity HistoryEvents          as projection on db.HistoryEvents;

  @readonly
  entity Suppliers              as projection on db.Suppliers;

  @readonly
  entity SupplierQualifications as projection on db.SupplierQualifications;

  @readonly
  entity SupplierProductGroups  as projection on db.SupplierProductGroups;

  @readonly
  entity ExceptionRequests      as projection on db.ExceptionRequests;

  @readonly
  entity HistoryEntries         as projection on db.HistoryEntries {
        *,
        // The detail in the language of the request, for example "2 gaps" for a check run. Based on
        // the stored detail rather than virtual: CAP leaves a virtual element without a value out of
        // the response, and SAP Fiori elements then logs an error for the missing property.
        // srv/readiness-service.js replaces the value when it is read.
        detail as detailText : String(200)
      };

  // Rules are read-only (architecture section 4.1)
  @readonly
  entity Requirements           as projection on db.Requirements;

  @readonly
  entity RuleVersions           as projection on db.RuleVersions;

  @readonly
  entity QualificationRules     as projection on db.QualificationRules;

  @readonly
  entity ProductGroups          as projection on db.ProductGroups;

  @readonly
  entity Functions              as projection on db.Functions;

  /** The signed-in user, for the user menu of the launchpad sandbox */
  type User {
    id        : String(20);
    firstName : String(40);
    lastName  : String(40);
  }

  function currentUser() returns User;

  // Scripted assistant of the purchase order (architecture section 5). Each user sees only the
  // own conversation and the own prepared actions.
  @readonly
  @restrict: [{
    grant: 'READ',
    where: 'user = $user'
  }]
  entity AssistantMessages      as projection on db.AssistantMessages;

  @readonly
  @restrict: [{
    grant: 'READ',
    where: 'askedBy = $user'
  }]
  entity PreparedActions        as projection on db.PreparedActions;

  @readonly
  entity ExceptionValidities    as projection on db.ExceptionValidities;

  /** The user's message and the assistant's answer; nothing is requested or sent */
  action ask(order : String(10), text : String(500))                 returns many AssistantMessages;

  /** Creates the exception request of a prepared action with the justification on the card */
  action confirmAction(action : UUID, justification : String(1000)) returns many AssistantMessages;

  /** Discards a prepared action; nothing is sent */
  action cancelAction(action : UUID)                                  returns many AssistantMessages;
}
