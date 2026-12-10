using {ws.procurement as db} from '../db/schema';

/**
 * Supplier mailbox (simulated): journeys F and G, PROTOTYPE-ARCHITECTURE.md sections 2.5, 4.5 and 6;
 * slice S11. Nothing is sent or routed without the buyer: a send or a routing is prepared for the
 * action confirmation and executed only by approveAndSend or route with the ID of the preparation,
 * by the buyer who prepared it (D-058). The supplier's message and the text read from attachments
 * are data, returned as plain text. Classifications, drafts and summaries are prepared texts that
 * stand in for model output.
 */
@requires: 'authenticated-user'
service InquiryService @(path: '/odata/v4/inquiry') {

  @readonly
  entity InquiryMessages  as projection on db.InquiryMessages {
        *,
        supplier.name                as supplierName,
        // Semantic state of the message state (D-059): draft ready information, needs routing
        // critical, answered and routed positive, not an inquiry neutral
        case state.code
          when 'DRAFT_READY' then 5
          when 'NEEDS_ROUTING' then 2
          when 'ANSWERED' then 3
          when 'ROUTED' then 3
          else 0
        end                          as stateCriticality : Integer,
        // "PDF, 2 pages" or "None", for the list
        virtual null                 as attachmentText   : String(100),
        virtual null                 as attachmentCount  : Integer,
        // "None" for a message without attachments, else empty
        virtual null                 as noAttachmentsText : String(40),
        // "None" for a message without sources used, else empty
        virtual null                 as noSourcesText    : String(40),
        // Agent's note: "Supplier inquiry" or "Not a supplier inquiry"
        virtual null                 as recognisedAs     : String(100),
        // Agent's note: the attachments read, with what was read
        virtual null                 as attachmentsRead  : String(500),
        // Agent's note: why no answer is drafted, or that nothing was prepared
        virtual null                 as noAnswerText     : String(300),
        // Agent's note: the summary of the request in the language of the user
        virtual null                 as summaryText      : String(1000),
        // Where the summary comes from: SAP Business AI (simulated) or the prepared text (S13)
        virtual null                 as summarySourceText : String(200),
        // Agent's note: the proposed recipient and the escalation chain
        virtual null                 as routingText      : String(300),
        virtual null                 as chainText        : String(300),
        // The result of the routing: "Routed (simulated) to … by … on …"
        virtual null                 as routedText       : String(300),
        // The draft the buyer has in front of them: reply, or holding reply; in the reply language
        virtual null                 as draftTitle       : String(100),
        virtual null                 as draftLanguage    : String(40),
        virtual null                 as draftText        : String(3000),
        // Where the draft comes from: SAP Business AI (simulated) or the prepared text (S13)
        virtual null                 as draftSourceText  : String(200),
        // "Draft, not sent", or "Sent (simulated) by … on …"
        virtual null                 as draftStateText   : String(200),
        virtual null                 as draftCriticality : Integer,
        virtual null                 as hasDraft         : Boolean,
        // Which actions apply for the signed-in user
        virtual null                 as editable         : Boolean,
        virtual null                 as sendable         : Boolean,
        virtual null                 as routable         : Boolean,
        attachments                  : redirected to Attachments,
        phrases                      : redirected to ClassificationPhrases,
        sources                      : redirected to MessageSources,
        drafts                       : redirected to Drafts,
        routing                      : redirected to RoutingProposals,
        history                      : redirected to HistoryEntries
      }
      actions {
        /** Shows the draft in the other language; an edit of either language is kept. Buyer */
        action switchLanguage()                                                             returns InquiryMessages;
        /** Stores the buyer's text of the draft in the current language. Buyer; not after sending */
        action editDraft(text : String(3000) @title: '{i18n>DraftText}' @UI.MultiLineText) returns InquiryMessages;
        /** Prepares sending the draft for the action confirmation; sends nothing. Buyer */
        action prepareSend()                                                                returns PreparedMailAction;
        /** Prepares the routing for the action confirmation; routes nothing. Buyer */
        action prepareRoute()                                                               returns PreparedMailAction;
      };

  @readonly
  entity Attachments           as projection on db.Attachments {
        *,
        // "2 pages", "1 sheet", "8 slides"
        virtual null as unitsText : String(40),
        virtual null as readText  : String(40)
      };

  @readonly
  entity ClassificationPhrases as projection on db.ClassificationPhrases {
        *,
        // "Topic" or "Responsible"
        virtual null as leadsToText : String(40)
      };

  @readonly
  entity MessageSources        as projection on db.MessageSources {
        *,
        article.title      as title,
        article.sourceName as sourceName,
        article.location   as location
      };

  @readonly
  entity Drafts                as projection on db.Drafts;

  @readonly
  entity RoutingProposals      as projection on db.RoutingProposals;

  @readonly
  entity KnowledgeArticles     as projection on db.KnowledgeArticles;

  @readonly
  entity HistoryEntries        as projection on db.HistoryEntries {
        *,
        // The detail of an entry in words
        virtual null as detailText : String(500)
      };

  @readonly
  entity MessageStates         as projection on db.MessageStates;

  @readonly
  entity MessageLanguages      as projection on db.MessageLanguages;

  @readonly
  entity Topics                as projection on db.Topics;

  @readonly
  entity Responsibilities      as projection on db.Responsibilities;

  @readonly
  entity AttachmentTypes       as projection on db.AttachmentTypes;

  @readonly
  entity DraftKinds            as projection on db.DraftKinds;

  @readonly
  entity DraftStates           as projection on db.DraftStates;

  @readonly
  entity NoAnswerReasons       as projection on db.NoAnswerReasons;

  @readonly
  entity EscalationLevels      as projection on db.EscalationLevels;

  @readonly
  entity HistoryEvents         as projection on db.HistoryEvents;

  @readonly
  entity Suppliers             as projection on db.Suppliers {
    supplierNumber,
    name
  };

  /** What the action confirmation of a send or a routing shows (UI-CNV-03) */
  type PreparedMailAction {
    id          : UUID;
    name        : String(100);
    system      : String(200);
    object      : String(500);
    actor       : String(80);
    content     : String(3000);
    /** What the content is: the text for the supplier, or the summary */
    contentLabel : String(100);
    aiGenerated : Boolean;
    effect      : String(400);
    /** Where the content comes from: SAP Business AI (simulated) or the prepared text (S13) */
    sourceText  : String(200);
  }

  /**
   * Sends the prepared draft with the text as it is at Confirm (architecture 4.5). The only
   * operation that sends. Buyer who prepared it; refused for a reply of a message without an
   * approved answer and for a sent draft
   */
  action approveAndSend(action : UUID, text : String(3000)) returns String(300);
  /** Routes the prepared message with the summary as it is at Confirm. Buyer who prepared it */
  action route(action : UUID, summary : String(1000))       returns String(300);
  /** Discards a prepared send or routing; nothing is sent or routed */
  action cancelAction(action : UUID);
}
