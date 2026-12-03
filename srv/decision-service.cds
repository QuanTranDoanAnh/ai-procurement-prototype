using {ws.procurement as db} from '../db/schema';

/**
 * Deciding an exception (journey D, PROTOTYPE-ARCHITECTURE.md sections 4.2 and 6): the cards of the
 * signed-in user and the decision screen. Only a person of the approver directory for the function
 * and the operating company of a request, who is not its requester, can decide it. There is no
 * technical user for decisions.
 */
@requires: 'authenticated-user'
service DecisionService @(path: '/odata/v4/decisions') {

  // Read as a collection, the requests for which the signed-in user has a card (the notification
  // list); read by key, any request, so that the decision screen opens directly on it
  @readonly
  entity ExceptionRequests as projection on db.ExceptionRequests {
        *,
        supplier.name             as supplierName,
        // Semantic state of the request state (UI standards 6.3); negative only for "Rejected"
        case state.code
          when 'REQUESTED' then 5
          when 'RETURNED' then 2
          when 'CONFIRMED' then 3
          when 'REJECTED' then 1
          when 'DUE_FOR_REVIEW' then 2
          else 0
        end                       as criticality : Integer,
        // A decision is possible only for a request that waits for one
        state.code = 'REQUESTED'  as decidable   : Boolean,
        // What the supplier already holds in SAP Ariba SLP (simulated)
        holdings                  : Association to many db.SupplierQuestionnaires
                                      on holdings.supplier = supplier,
        // Earlier requests for this supplier and requirement
        earlier                   : Association to many ExceptionRequests
                                      on  earlier.supplier      = supplier
                                      and earlier.requirement   = requirement
                                      and earlier.requestNumber <> requestNumber,
        // Who is signed in, and whether this person can decide the request
        virtual null              as signedInText  : String(300),
        // "Open request", the one link of the card
        virtual null              as openText      : String(40),
        // State of the signed-in user's card: open or decided
        virtual null              as cardStateText : String(40),
        // "OT tab, row 57, rule version 2026-12"
        virtual null              as ruleText      : String(200),
        // The state of the requirement today, from the check, and what SAP Ariba SLP holds
        virtual null              as stateTodayText : String(60),
        // Its semantic state (UI standards 6.2)
        virtual null              as stateTodayCriticality : Integer,
        // What SAP Ariba SLP (simulated) holds for the requirement
        virtual null              as slpTodayText : String(300)
      }
      actions {
        /** Confirms the exception. Needs a reason and a review date in the future */
        action confirmException(reason : String(500)  @title: '{i18n>Reason}',
                                reviewDate : Date     @title: '{i18n>ReviewDate}') returns ExceptionRequests;
        /** Rejects the request. Needs a reason */
        action rejectException(reason : String(500)   @title: '{i18n>Reason}') returns ExceptionRequests;
        /** Returns the request to the requester. Needs a question */
        action returnWithQuestion(question : String(500) @title: '{i18n>Question}') returns ExceptionRequests;
      };

  @readonly
  entity SupplierQuestionnaires as projection on db.SupplierQuestionnaires {
        *,
        // "Approved, valid to …" in words
        virtual null as slpStateText : String(300)
      };

  @readonly
  entity HistoryEntries         as projection on db.HistoryEntries;

  @readonly
  entity Requirements           as projection on db.Requirements;

  @readonly
  entity ProductGroups          as projection on db.ProductGroups;

  @readonly
  entity Functions              as projection on db.Functions;

  @readonly
  entity OperatingCompanies     as projection on db.OperatingCompanies;

  @readonly
  entity ExceptionRequestStates as projection on db.ExceptionRequestStates;

  @readonly
  entity QuestionnaireStates    as projection on db.QuestionnaireStates;

  @readonly
  entity HistoryEvents          as projection on db.HistoryEvents;
}
