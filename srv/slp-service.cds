using {ws.procurement as db} from '../db/schema';

/**
 * SAP Ariba SLP (simulated): a stand-in that lets the demo move on (slice S7). It lists suppliers
 * and their questionnaires and has two simulated actions. It is kept apart from the readiness
 * service, which changes no questionnaire (S7-09, decision D-045).
 */
@requires: 'authenticated-user'
service SlpService @(path: '/odata/v4/slp') {

  @readonly
  entity SlpSuppliers      as projection on db.Suppliers {
        *,
        questionnaires : redirected to SlpQuestionnaires,
        // The country in the language of the request ("Germany")
        virtual null as countryName : String(60)
      };

  @readonly
  entity SlpQuestionnaires as projection on db.SupplierQuestionnaires {
        *,
        requirement.kind           as kind,
        requirement.owningFunction as owningFunction,
        // Which of the two simulated actions applies (shown only where it does something)
        case
          when state.code = 'NOT_SENT'
               then true
          else false
        end                        as canSend    : Boolean,
        case
          when state.code = 'SENT'
               or state.code = 'IN_APPROVAL'
               then true
          else false
        end                        as canApprove : Boolean
      }
      actions {
        /** Sends the questionnaire to the supplier (simulated). Role Purchaser */
        action sendQuestionnaire()    returns SlpQuestionnaires;
        /** Approves the questionnaire (simulated). Role Purchaser */
        action approveQuestionnaire() returns SlpQuestionnaires;
      };

  @readonly
  entity Requirements      as projection on db.Requirements;

  @readonly
  entity QuestionnaireStates as projection on db.QuestionnaireStates;

  @readonly
  entity RequirementKinds  as projection on db.RequirementKinds;

  @readonly
  entity Functions         as projection on db.Functions;

  @readonly
  entity SupplierStatuses  as projection on db.SupplierStatuses;

  /**
   * Restores the seed state of all data while the service runs (slice S12, D-063). For the
   * presenter, so any signed-in user. Also called by `npm run reset`.
   */
  action resetDemoData() returns String;
}
