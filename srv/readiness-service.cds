using {ws.procurement as db} from '../db/schema';

/** WP1: purchase orders and their qualification readiness */
@requires: 'authenticated-user'
service ReadinessService @(path: '/odata/v4/readiness') {

  @odata.draft.enabled
  entity PurchaseOrders         as projection on db.PurchaseOrders;

  entity PurchaseOrderItems     as projection on db.PurchaseOrderItems;

  @readonly
  entity Suppliers              as projection on db.Suppliers;

  @readonly
  entity SupplierQualifications as projection on db.SupplierQualifications;

  @readonly
  entity SupplierProductGroups  as projection on db.SupplierProductGroups;

  @readonly
  entity ExceptionRequests      as projection on db.ExceptionRequests;

  @readonly
  entity HistoryEntries         as projection on db.HistoryEntries;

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
}
