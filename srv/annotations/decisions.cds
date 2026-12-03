using DecisionService as service from '../decision-service';

// App "Notifications (simulated)" (slice S8): the cards of the signed-in user and the decision
// screen. The fields follow the order of the UI design standards, section 9.5: requirement;
// requester, time, function, operating company; supplier; product group; rule and source; state
// today; what the supplier already holds; earlier exceptions; justification; reason; review date;
// decision. The list stands in for a card in Teams or Outlook and does not imitate either (PF-16).

annotate service.ExceptionRequests with {
  requestNumber    @title: '{i18n>ExceptionRequest}';
  requirement      @title: '{i18n>Requirement}'  @Common: {
    Text           : requirement.name,
    TextArrangement: #TextOnly
  };
  requestedBy      @title: '{i18n>RequestedBy}';
  requestedAt      @title: '{i18n>RequestedAt}';
  function         @title: '{i18n>Function}'  @Common: {
    Text           : function.name,
    TextArrangement: #TextOnly
  };
  operatingCompany @title: '{i18n>OperatingCompany}'  @Common: {
    Text           : operatingCompany.name,
    TextArrangement: #TextOnly
  };
  supplier         @title: '{i18n>SupplierNumber}';
  supplierName     @title: '{i18n>SupplierOfRequest}';
  productGroup     @title: '{i18n>ProductGroup}'  @Common: {
    Text           : productGroup.name,
    TextArrangement: #TextOnly
  };
  state            @title: '{i18n>RequestState}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly
  };
  justification    @title: '{i18n>Justification}';
  decidedBy        @title: '{i18n>DecidedBy}';
  decidedAt        @title: '{i18n>DecidedAt}';
  reason           @title: '{i18n>Reason}';
  reviewDate       @title: '{i18n>ReviewDate}';
  question         @title: '{i18n>Question}';
  answer           @title: '{i18n>Answer}';
  ruleVersion      @title: '{i18n>RuleVersion}';
  signedInText     @title: '{i18n>SignedIn}'  @Core.Computed;
  openText         @title: '{i18n>OpenRequest}'  @Core.Computed;
  cardStateText    @title: '{i18n>CardState}'  @Core.Computed;
  ruleText         @title: '{i18n>RuleAndSource}'  @Core.Computed;
  stateTodayText   @title: '{i18n>StateToday}'  @Core.Computed;
  slpTodayText     @title: '{i18n>InSlp}'  @Core.Computed;
  stateTodayCriticality @UI.Hidden;
  criticality      @UI.Hidden;
  decidable        @UI.Hidden;
  requestedByUser  @UI.Hidden;
};

annotate service.ExceptionRequests actions {
  confirmException   @(
    Core.OperationAvailable: in.decidable,
    Common.SideEffects     : {TargetEntities: [
      in,
      in.history
    ]}
  )(reason @UI.MultiLineText);
  rejectException    @(
    Core.OperationAvailable: in.decidable,
    Common.SideEffects     : {TargetEntities: [
      in,
      in.history
    ]}
  )(reason @UI.MultiLineText);
  returnWithQuestion @(
    Core.OperationAvailable: in.decidable,
    Common.SideEffects     : {TargetEntities: [
      in,
      in.history
    ]}
  )(question @UI.MultiLineText);
};

annotate service.ExceptionRequests with @(
  Capabilities.SortRestrictions.NonSortableProperties    : [
    signedInText,
    openText,
    cardStateText,
    ruleText,
    stateTodayText,
    slpTodayText
  ],
  Capabilities.FilterRestrictions.NonFilterableProperties: [
    signedInText,
    openText,
    cardStateText,
    ruleText,
    stateTodayText,
    slpTodayText
  ],
  UI.HeaderInfo                                          : {
    TypeName      : '{i18n>ExceptionRequest}',
    TypeNamePlural: '{i18n>Notifications}',
    Title         : {Value: requirement_code},
    Description   : {Value: requestNumber}
  },
  UI.SelectionFields                                     : [
    state_code,
    requirement_code,
    supplierName,
    productGroup_code,
    function_code
  ],
  // Newest first (D1)
  UI.PresentationVariant                                 : {
    SortOrder     : [{
      Property  : requestedAt,
      Descending: true
    }],
    Visualizations: ['@UI.LineItem']
  },
  // A card: the request in the fixed order, one link and no decision (UI-CNV-10). The function is
  // a filter; the card names supplier, product group, operating company, requirement and requester (D1)
  UI.LineItem                                            : [
    {
      Value                : requirement_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '11rem'}
    },
    {
      Value                : requestedBy,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '7.5rem'}
    },
    {
      Value                : requestedAt,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '10.5rem'}
    },
    {
      Value                : operatingCompany_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '10.5rem'}
    },
    {
      Value                : supplierName,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    },
    {
      Value                : productGroup_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '9rem'}
    },
    {
      $Type                : 'UI.DataFieldWithIntentBasedNavigation',
      Value                : openText,
      SemanticObject       : 'ExceptionRequest',
      Action               : 'decide',
      Mapping              : [{
        LocalProperty         : requestNumber,
        SemanticObjectProperty: 'requestNumber'
      }],
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '7rem'}
    },
    {
      Value                : cardStateText,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '5rem'}
    },
    {
      Value                    : state_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '9rem'}
    }
  ],
  // The three decisions in the footer bar (PF-09) with equal weight (PF-24): none is emphasized
  UI.Identification                                      : [
    {
      $Type      : 'UI.DataFieldForAction',
      Action     : 'DecisionService.returnWithQuestion',
      Determining: true,
      Label      : '{i18n>ReturnWithQuestion}'
    },
    {
      $Type      : 'UI.DataFieldForAction',
      Action     : 'DecisionService.rejectException',
      Determining: true,
      Label      : '{i18n>RejectException}'
    },
    {
      $Type      : 'UI.DataFieldForAction',
      Action     : 'DecisionService.confirmException',
      Determining: true,
      Label      : '{i18n>ConfirmException}'
    }
  ],
  UI.HeaderFacets                                        : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderSignedIn',
      Target: '@UI.FieldGroup#SignedIn'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderState',
      Target: '@UI.FieldGroup#State'
    }
  ],
  // The person who is signed in, and whether this person can decide (UI-CNV-10)
  UI.FieldGroup #SignedIn                                : {Data: [{Value: signedInText}]},
  UI.FieldGroup #State                                   : {Data: [{
    Value                    : state_code,
    Criticality              : criticality,
    CriticalityRepresentation: #WithIcon
  }]},
  UI.FieldGroup #Request                                 : {Data: [
    {Value: requestedBy},
    {Value: requestedAt},
    {Value: function_code},
    {Value: operatingCompany_code},
    {Value: supplierName},
    {Value: supplier_supplierNumber},
    {Value: productGroup_code},
    {Value: ruleText},
    {
      Value                    : stateTodayText,
      Criticality              : stateTodayCriticality,
      CriticalityRepresentation: #WithIcon
    },
    {Value: slpTodayText}
  ]},
  UI.FieldGroup #Decision                                : {Data: [
    {Value: reason},
    {Value: reviewDate},
    {Value: decidedBy},
    {Value: decidedAt},
    {
      Value        : question,
      ![@UI.Hidden]: (question is null)
    },
    {
      Value        : answer,
      ![@UI.Hidden]: (answer is null)
    }
  ]},
  UI.Facets                                              : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Request',
      Label : '{i18n>Request}',
      Target: '@UI.FieldGroup#Request'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Holdings',
      Label : '{i18n>SupplierHoldings}',
      Target: 'holdings/@UI.LineItem#Holdings'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Earlier',
      Label : '{i18n>EarlierExceptions}',
      Target: 'earlier/@UI.LineItem#Earlier'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Decision',
      Label : '{i18n>Decision}',
      Target: '@UI.FieldGroup#Decision'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'History',
      Label : '{i18n>History}',
      Target: 'history/@UI.PresentationVariant#History'
    }
  ],
  // Earlier requests for this supplier and requirement
  UI.LineItem #Earlier                                   : [
    {
      Value            : requestNumber,
      ![@UI.Importance]: #High
    },
    {
      Value            : productGroup_code,
      ![@UI.Importance]: #High
    },
    {
      Value                    : state_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High
    },
    {
      Value            : decidedBy,
      ![@UI.Importance]: #Medium
    },
    {
      Value            : decidedAt,
      ![@UI.Importance]: #Medium
    },
    {
      Value            : reason,
      ![@UI.Importance]: #Medium
    },
    {
      Value            : reviewDate,
      ![@UI.Importance]: #Medium
    }
  ]
);

annotate service.SupplierQuestionnaires with {
  requirement  @title: '{i18n>Questionnaire}'  @Common: {
    Text           : requirement.name,
    TextArrangement: #TextOnly
  };
  state        @title: '{i18n>SlpStateSimulated}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly
  };
  stateSince   @title: '{i18n>Since}';
  validTo      @title: '{i18n>ValidTo}';
  slpStateText @title: '{i18n>InSlp}'  @Core.Computed;
};

annotate service.SupplierQuestionnaires with @(UI.LineItem #Holdings: [
  {
    Value            : requirement_code,
    ![@UI.Importance]: #High
  },
  {
    Value            : state_code,
    ![@UI.Importance]: #High
  },
  {
    Value            : stateSince,
    ![@UI.Importance]: #High
  },
  {
    Value            : validTo,
    ![@UI.Importance]: #High
  }
]);

annotate service.HistoryEntries with {
  time   @title: '{i18n>Time}';
  person @title: '{i18n>Person}';
  event  @title: '{i18n>Event}'  @Common: {
    Text           : event.name,
    TextArrangement: #TextOnly
  };
  detail @title: '{i18n>Detail}';
};

annotate service.HistoryEntries with @(UI.PresentationVariant #History: {
  SortOrder     : [{
    Property  : time,
    Descending: true
  }],
  Visualizations: ['@UI.LineItem#History']
}, UI.LineItem #History: [
  {
    Value            : time,
    ![@UI.Importance]: #High
  },
  {
    Value            : person,
    ![@UI.Importance]: #High
  },
  {
    Value            : event_code,
    ![@UI.Importance]: #High
  },
  {
    Value            : detail,
    ![@UI.Importance]: #High
  }
]);

annotate service.ExceptionRequestStates with {
  code @title: '{i18n>RequestState}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.Requirements with {
  code @title: '{i18n>Requirement}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.ProductGroups with {
  code @title: '{i18n>ProductGroup}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.Functions with {
  code @title: '{i18n>Function}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.OperatingCompanies with {
  code @title: '{i18n>OperatingCompany}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.QuestionnaireStates with {
  code @title: '{i18n>SlpStateSimulated}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.HistoryEvents with {
  code @title: '{i18n>Event}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};
