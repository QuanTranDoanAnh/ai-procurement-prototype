using InquiryService as service from '../inquiry-service';

// Supplier mailbox (simulated); journeys F and G, architecture 6, app ws.mailbox, slice S11. The
// message, the agent's note and the draft are custom sections of the message page (D-057); the
// history is a standard section. Sending and routing open the action confirmation (D-058).
// Labels are i18n references.

// ---------------------------------------------------------------------------
// Code lists
// ---------------------------------------------------------------------------

annotate service.MessageStates with {
  code @title: '{i18n>MessageState}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.MessageLanguages with {
  code @title: '{i18n>Language}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.Topics with {
  code @title: '{i18n>Topic}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.Responsibilities with {
  code @title: '{i18n>Responsible}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.AttachmentTypes with {
  code @title: '{i18n>AttachmentType}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.HistoryEvents with {
  code @title: '{i18n>Event}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

annotate service.InquiryMessages with {
  messageId           @title: '{i18n>MessageId}';
  receivedAt          @title: '{i18n>Received}';
  senderName          @title: '{i18n>Sender}';
  senderAddress       @title: '{i18n>SenderAddress}';
  subject             @title: '{i18n>Subject}';
  body                @title: '{i18n>MessageText}';
  supplierName        @title: '{i18n>RecognisedSupplier}';
  supplier            @title: '{i18n>RecognisedSupplier}';
  language            @title: '{i18n>Language}'  @Common: {
    Text           : language.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'MessageLanguages',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: language_code,
        ValueListProperty: 'code'
      }]
    }
  };
  topic               @title: '{i18n>Topic}'  @Common: {
    Text           : topic.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'Topics',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: topic_code,
        ValueListProperty: 'code'
      }]
    }
  };
  responsibility      @title: '{i18n>Responsible}'  @Common: {
    Text           : responsibility.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'Responsibilities',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: responsibility_code,
        ValueListProperty: 'code'
      }]
    }
  };
  state               @title: '{i18n>MessageState}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'MessageStates',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: state_code,
        ValueListProperty: 'code'
      }]
    }
  };
  replyLanguage       @title: '{i18n>ReplyLanguage}'  @Common: {
    Text           : replyLanguage.name,
    TextArrangement: #TextOnly
  };
  noAnswerReason      @title: '{i18n>NoAnswerReason}';
  isInquiry           @title: '{i18n>IsInquiry}';
  approvedAnswerFound @title: '{i18n>ApprovedAnswerFound}';
  stateCriticality    @UI.Hidden;
  attachmentText      @title: '{i18n>Attachment}'  @Core.Computed;
  attachmentCount     @UI.Hidden;
  noAttachmentsText   @Core.Computed;
  noSourcesText       @Core.Computed;
  recognisedAs        @title: '{i18n>RecognisedAs}'  @Core.Computed;
  attachmentsRead     @title: '{i18n>AttachmentsRead}'  @Core.Computed;
  noAnswerText        @Core.Computed;
  summaryText         @title: '{i18n>Summary}'  @Core.Computed;
  summarySourceText   @Core.Computed;
  routingText         @title: '{i18n>ProposedRecipient}'  @Core.Computed;
  chainText           @title: '{i18n>EscalationChain}'  @Core.Computed;
  routedText          @Core.Computed;
  draftTitle          @Core.Computed;
  draftLanguage       @title: '{i18n>Language}'  @Core.Computed;
  draftText           @Core.Computed;
  draftSourceText     @Core.Computed;
  draftStateText      @title: '{i18n>DraftState}'  @Core.Computed;
  draftCriticality    @UI.Hidden;
  hasDraft            @UI.Hidden;
  editable            @UI.Hidden;
  sendable            @UI.Hidden;
  routable            @UI.Hidden;
};

annotate service.InquiryMessages actions {
  switchLanguage @(
    Core.OperationAvailable            : in.editable,
    Common.SideEffects.TargetProperties: ['in/draftText', 'in/draftSourceText', 'in/draftLanguage', 'in/draftStateText', 'in/replyLanguage_code']
  );
  editDraft      @(
    Core.OperationAvailable            : in.editable,
    Common.SideEffects.TargetProperties: ['in/draftText', 'in/draftSourceText', 'in/draftStateText'],
    Common.SideEffects.TargetEntities  : ['in/history']
  )  (text @UI.ParameterDefaultValue: in.draftText);
};

annotate service.InquiryMessages with @(
  UI.HeaderInfo         : {
    TypeName      : '{i18n>Message}',
    TypeNamePlural: '{i18n>Messages}',
    Title         : {Value: subject},
    Description   : {Value: senderName}
  },
  UI.SelectionFields    : [
    topic_code,
    responsibility_code,
    language_code,
    state_code
  ],
  UI.PresentationVariant: {
    SortOrder     : [{
      Property  : receivedAt,
      Descending: true
    }],
    Visualizations: ['@UI.LineItem']
  },
  // Fixed widths for short values, the rest share the width; the list fits on a tablet without pop-ins
  UI.LineItem           : [
    {
      Value                : receivedAt,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '11.5rem'}
    },
    {
      Value                : senderName,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '14%'}
    },
    {
      Value                : subject,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: 'auto'}
    },
    {
      Value                    : state_code,
      Criticality              : stateCriticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '9.5rem'}
    },
    {
      Value                : topic_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '10%'}
    },
    {
      Value                : responsibility_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '9%'}
    },
    {
      Value                : language_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '6rem'}
    },
    {
      Value                : attachmentText,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '9rem'}
    }
  ],
  // Header: who wrote, when, and the state of the message
  UI.HeaderFacets       : [{
    $Type : 'UI.ReferenceFacet',
    ID    : 'Received',
    Target: '@UI.FieldGroup#Received'
  }, {
    $Type : 'UI.ReferenceFacet',
    ID    : 'State',
    Target: '@UI.FieldGroup#State'
  }],
  UI.FieldGroup #Received: {Data: [
    {Value: senderAddress},
    {Value: receivedAt},
    {Value: supplierName}
  ]},
  // The state as a status with its word, not as a key figure
  UI.FieldGroup #State   : {Data: [{
    Value                    : state_code,
    Criticality              : stateCriticality,
    CriticalityRepresentation: #WithIcon
  }]},
  // The message, the agent's note and the draft are custom sections (D-057); the history follows
  UI.Facets             : [{
    $Type : 'UI.ReferenceFacet',
    ID    : 'History',
    Label : '{i18n>History}',
    Target: 'history/@UI.PresentationVariant#History'
  }],
  // Header: edit and switch the draft. Sending and routing are buttons inside their sections, with the
  // action confirmation (D-058, Q-009 option 1)
  UI.Identification     : [
    {
      $Type : 'UI.DataFieldForAction',
      Action: 'InquiryService.editDraft',
      ![@UI.Hidden]: {$edmJson: {$Not: {$Path: 'editable'}}},
      Label : '{i18n>EditDraft}',
      ![@UI.Importance]: #High
    },
    {
      $Type : 'UI.DataFieldForAction',
      Action: 'InquiryService.switchLanguage',
      ![@UI.Hidden]: {$edmJson: {$Not: {$Path: 'editable'}}},
      Label : '{i18n>SwitchLanguage}',
      ![@UI.Importance]: #High
    }
  ]
);

// ---------------------------------------------------------------------------
// History of a message
// ---------------------------------------------------------------------------

annotate service.HistoryEntries with {
  time       @title: '{i18n>Time}';
  person     @title: '{i18n>Person}';
  event      @title: '{i18n>Event}'  @Common: {
    Text           : event.name,
    TextArrangement: #TextOnly
  };
  detailText @title: '{i18n>Detail}'  @Core.Computed;
};

annotate service.HistoryEntries with @(
  UI.PresentationVariant #History: {
    SortOrder     : [{
      Property  : time,
      Descending: false
    }],
    Visualizations: ['@UI.LineItem#History']
  },
  UI.LineItem #History           : [
    {
      Value                : time,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '11rem'}
    },
    {
      Value                : event_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '16rem'}
    },
    {
      Value                : person,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    },
    {
      Value                : detailText,
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: 'auto'}
    }
  ]
);
