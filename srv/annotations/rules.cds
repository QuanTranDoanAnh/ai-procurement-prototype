using RuleService as service from '../rule-service';

// Rule review (journey E; architecture 6, app ws.rules) and open items (app ws.openitems). The
// proposal is shown beside its comment; the proposed condition carries the AI notice (custom
// section of the proposal page, D-056); results and rules carry none. Labels are i18n references.

// ---------------------------------------------------------------------------
// Code lists
// ---------------------------------------------------------------------------

annotate service.ProductGroups with {
  code @title: '{i18n>ProductGroup}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  name @title: '{i18n>Name}';
};

annotate service.OperatingCompanies with {
  code @title: '{i18n>OperatingCompany}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  name @title: '{i18n>Name}';
};

annotate service.Requirements with {
  code @title: '{i18n>Requirement}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.Functions with {
  code @title: '{i18n>Function}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.WorkbookTabs with {
  code @title: '{i18n>Tab}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.RuleVersionStates with {
  code @title: '{i18n>State}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.TabReviewStates with {
  code @title: '{i18n>State}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.ProposalStates with {
  code @title: '{i18n>Decision}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.RuleFlags with {
  code @title: '{i18n>Flag}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.ConditionTypes with {
  code @title: '{i18n>ConditionType}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  name @title: '{i18n>ConditionType}';
};

annotate service.OpenItemKinds with {
  code @title: '{i18n>OpenItemKind}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.ExceptionRequestStates with {
  code @title: '{i18n>RequestState}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.HistoryEvents with {
  code @title: '{i18n>Event}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

// ---------------------------------------------------------------------------
// Rule versions: list report and object page
// ---------------------------------------------------------------------------

annotate service.RuleVersions with {
  version        @title: '{i18n>RuleVersion}';
  importedAt     @title: '{i18n>ImportedAt}';
  state          @title: '{i18n>State}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'RuleVersionStates',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: state_code,
        ValueListProperty: 'code'
      }]
    }
  };
  activatedBy    @title: '{i18n>ActivatedBy}';
  activatedAt    @title: '{i18n>ActivatedAt}';
  ruleCount      @title: '{i18n>RuleCount}'  @Core.Computed;
  proposalsText  @title: '{i18n>Comments}'  @Core.Computed;
  activationNote @title: '{i18n>Activation}'  @Core.Computed;
  criticality    @UI.Hidden;
  activatable    @UI.Hidden;
};

annotate service.RuleVersions actions {
  activate @(
    Core.OperationAvailable: in.activatable,
    Common.SideEffects     : {TargetEntities: [
      in,
      in.tabs,
      in.history
    ]}
  );
};

annotate service.RuleVersions with @(
  Capabilities.SortRestrictions.NonSortableProperties    : [
    ruleCount,
    proposalsText,
    activationNote
  ],
  Capabilities.FilterRestrictions.NonFilterableProperties: [
    ruleCount,
    proposalsText,
    activationNote
  ],
  UI.HeaderInfo                                          : {
    TypeName      : '{i18n>RuleVersion}',
    TypeNamePlural: '{i18n>RuleVersions}',
    Title         : {Value: version},
    Description   : {Value: '{i18n>WorkbookImport}'}
  },
  UI.SelectionFields                                     : [
    version,
    state_code,
    importedAt,
    activatedBy
  ],
  UI.PresentationVariant                                 : {
    SortOrder     : [{
      Property  : version,
      Descending: true
    }],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem                                            : [
    {
      Value: version,
      ![@UI.Importance]: #High,
      ![@HTML5.CssDefaults]: {width: '8.5rem'}
    },
    {
      Value                    : state_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '9rem'}
    },
    {
      Value: importedAt,
      ![@UI.Importance]: #High,
      ![@HTML5.CssDefaults]: {width: '13rem'}
    },
    {
      Value: ruleCount,
      ![@UI.Importance]: #High,
      ![@HTML5.CssDefaults]: {width: '5rem'}
    },
    {
      Value: proposalsText,
      ![@UI.Importance]: #High,
      ![@HTML5.CssDefaults]: {width: '14rem'}
    },
    {
      Value: activatedBy,
      ![@UI.Importance]: #Medium,
      ![@HTML5.CssDefaults]: {width: '9rem'}
    },
    {
      Value: activatedAt,
      ![@UI.Importance]: #Medium,
      ![@HTML5.CssDefaults]: {width: '13rem'}
    }
  ],
  // Activate is an action of the version (UI standards 8)
  UI.Identification                                      : [{
    $Type : 'UI.DataFieldForAction',
    Action: 'RuleService.activate',
    Label : '{i18n>Activate}'
  }],
  UI.HeaderFacets                                        : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderState',
      Target: '@UI.FieldGroup#State'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderImport',
      Target: '@UI.FieldGroup#Import'
    }
  ],
  UI.FieldGroup #State                                   : {Data: [
    {
      Value                    : state_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon
    },
    {Value: proposalsText},
    // What activating does, or why it is not possible yet; a short label, so that it does not break on tablet
    {
      Value: activationNote,
      Label: '{i18n>Note}'
    }
  ]},
  UI.FieldGroup #Import                                  : {Data: [
    {Value: importedAt},
    {Value: ruleCount}
  ]},

  UI.Facets                                              : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Tabs',
      Label : '{i18n>Tabs}',
      Target: 'tabs/@UI.PresentationVariant#Tabs'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Proposals',
      Label : '{i18n>Proposals}',
      Target: 'proposals/@UI.PresentationVariant#Proposals'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Rules',
      Label : '{i18n>Rules}',
      Target: 'rules/@UI.PresentationVariant#Rules'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'History',
      Label : '{i18n>History}',
      Target: 'history/@UI.PresentationVariant#History'
    }
  ]
);

// ---------------------------------------------------------------------------
// Tabs of a version
// ---------------------------------------------------------------------------

annotate service.TabReviews with {
  tab         @title: '{i18n>Tab}'  @Common: {
    Text           : tab.name,
    TextArrangement: #TextOnly
  };
  tabName     @title: '{i18n>Tab}';
  owner       @title: '{i18n>TabOwner}';
  function    @title: '{i18n>Function}'  @Common: {
    Text           : function.name,
    TextArrangement: #TextOnly
  };
  state       @title: '{i18n>State}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly
  };
  stateText   @title: '{i18n>State}'  @Core.Computed;
  signOffNote @title: '{i18n>SignOff}'  @Core.Computed;
  signedOffBy @title: '{i18n>SignedOffBy}';
  signedOffAt @title: '{i18n>SignedOffAt}';
  criticality @UI.Hidden;
  signable    @UI.Hidden;
};

annotate service.TabReviews actions {
  signOffTab @(
    Core.OperationAvailable: in.signable,
    Common.SideEffects     : {TargetEntities: [
      in,
      in.ruleVersion
    ]}
  );
};

annotate service.TabReviews with @(
  UI.PresentationVariant #Tabs: {
    SortOrder     : [{Property: tab_code}],
    Visualizations: ['@UI.LineItem#Tabs']
  },
  UI.LineItem #Tabs           : [
    {
      Value: tabName,
      ![@UI.Importance]: #High,
      ![@HTML5.CssDefaults]: {width: '9rem'}
    },
    {
      Value                    : stateText,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '11rem'}
    },
    {
      Value: owner,
      ![@UI.Importance]: #Low,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    },
    {
      Value: signOffNote,
      ![@UI.Importance]: #High
    },
    // An action of the selected tab (D-056); available when its owner can sign it off
    {
      $Type : 'UI.DataFieldForAction',
      Action: 'RuleService.signOffTab',
      Label : '{i18n>SignOffTab}'
    }
  ]
);

// ---------------------------------------------------------------------------
// Proposals: table in the version page, the selected row in the next column
// ---------------------------------------------------------------------------

annotate service.RuleProposals with {
  tab                    @title: '{i18n>Tab}'  @Common: {
    Text           : tab.name,
    TextArrangement: #TextOnly
  };
  tabName                @title: '{i18n>Tab}';
  owner                  @title: '{i18n>TabOwner}';
  workbookRow            @title: '{i18n>Row}';
  comment                @title: '{i18n>CommentInWorkbook}';
  proposedText           @title: '{i18n>ProposedConditionAi}';
  proposedConditionType  @title: '{i18n>ProposedConditionType}'  @Common: {
    Text           : proposedConditionType.name,
    TextArrangement: #TextOnly
  };
  proposedConditionValue @title: '{i18n>ProposedConditionValue}';
  state                  @title: '{i18n>Decision}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly
  };
  decidedBy              @title: '{i18n>DecidedBy}';
  decidedAt              @title: '{i18n>DecidedAt}';
  finalConditionType     @title: '{i18n>FinalConditionType}'  @Common: {
    Text           : finalConditionType.name,
    TextArrangement: #TextOnly
  };
  finalConditionValue    @title: '{i18n>FinalConditionValue}';
  titleText              @title: '{i18n>Source}'  @Core.Computed;
  productGroupName       @title: '{i18n>ProductGroup}'  @Core.Computed;
  requirementName        @title: '{i18n>Requirement}'  @Core.Computed;
  flagName               @title: '{i18n>Flag}'  @Core.Computed;
  ruleText               @title: '{i18n>RuleOfProposal}'  @Core.Computed;
  decisionText           @title: '{i18n>Decision}'  @Core.Computed;
  finalConditionText     @title: '{i18n>ConditionThatApplies}'  @Core.Computed;
  decideNote             @title: '{i18n>WhoDecides}'  @Core.Computed;
  criticality            @UI.Hidden;
  decidable              @UI.Hidden;
};

annotate service.RuleProposals actions {
  acceptProposal  @(
    Core.OperationAvailable: in.decidable,
    Common.SideEffects     : {TargetEntities: [
      in,
      in.ruleVersion
    ]}
  );
  correctProposal @(
    Core.OperationAvailable: in.decidable,
    Common.SideEffects     : {TargetEntities: [
      in,
      in.ruleVersion
    ]}
  )(
    conditionType @(Common: {
      ValueListWithFixedValues,
      ValueList: {
        CollectionPath: 'ConditionTypes',
        Parameters    : [{
          $Type            : 'Common.ValueListParameterInOut',
          LocalDataProperty: conditionType,
          ValueListProperty: 'code'
        }]
      }
    }),
    conditionValue
  );
  rejectProposal  @(
    Core.OperationAvailable: in.decidable,
    Common.SideEffects     : {TargetEntities: [
      in,
      in.ruleVersion
    ]}
  );
};

annotate service.RuleProposals with @(
  UI.HeaderInfo                 : {
    TypeName      : '{i18n>Proposal}',
    TypeNamePlural: '{i18n>Proposals}',
    Title         : {Value: titleText},
    Description   : {Value: productGroupName}
  },
  UI.PresentationVariant #Proposals: {
    SortOrder     : [{Property: workbookRow}],
    Visualizations: ['@UI.LineItem#Proposals']
  },
  // One row per comment: row, product group, the comment as written, the proposed condition, the decision (E3)
  UI.LineItem #Proposals        : [
    {
      Value                : tabName,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '5rem'}
    },
    {
      Value                : workbookRow,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '5.5rem'}
    },
    {
      Value                : productGroupName,
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: '11rem'}
    },
    // The proposed condition follows in a column with the AI notice (manifest, ProposedCondition)
    {
      Value                : comment,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '12rem'}
    },
    {
      Value                    : decisionText,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '13rem'}
    }
  ],
  // Accept, Correct and Reject in the footer bar with equal weight (PF-24): none is emphasized
  UI.Identification             : [
    {
      $Type      : 'UI.DataFieldForAction',
      Action     : 'RuleService.acceptProposal',
      Determining: true,
      Label      : '{i18n>Accept}'
    },
    {
      $Type      : 'UI.DataFieldForAction',
      Action     : 'RuleService.correctProposal',
      Determining: true,
      Label      : '{i18n>Correct}'
    },
    {
      $Type      : 'UI.DataFieldForAction',
      Action     : 'RuleService.rejectProposal',
      Determining: true,
      Label      : '{i18n>Reject}'
    }
  ],
  UI.HeaderFacets               : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderDecision',
      Target: '@UI.FieldGroup#DecisionState'
    }
  ],
  UI.FieldGroup #DecisionState  : {Data: [{
    Value                    : decisionText,
    Criticality              : criticality,
    CriticalityRepresentation: #WithIcon
  }]},
  // The rule the proposal belongs to
  UI.FieldGroup #Rule           : {Data: [
    {Value: ruleText},
    {Value: requirementName},
    {Value: flagName}
  ]},
  UI.FieldGroup #Decision       : {Data: [
    {
      Value                    : decisionText,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon
    },
    {Value: finalConditionText},
    {Value: decidedBy},
    {Value: decidedAt},
    {Value: decideNote}
  ]},
  UI.Facets                     : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Rule',
      Label : '{i18n>RuleOfProposal}',
      Target: '@UI.FieldGroup#Rule'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Decision',
      Label : '{i18n>Decision}',
      Target: '@UI.FieldGroup#Decision'
    }
  ]
);

// ---------------------------------------------------------------------------
// Rules of a version, read-only
// ---------------------------------------------------------------------------

annotate service.QualificationRules with {
  tab                 @title: '{i18n>Tab}'  @Common: {
    Text           : tab.name,
    TextArrangement: #TextOnly
  };
  tabName             @title: '{i18n>Tab}';
  workbookRow         @title: '{i18n>Row}';
  productGroup        @title: '{i18n>ProductGroup}'  @Common: {
    Text           : productGroup.name,
    TextArrangement: #TextOnly
  };
  requirement         @title: '{i18n>Requirement}'  @Common: {
    Text           : requirement.name,
    TextArrangement: #TextOnly
  };
  flag                @title: '{i18n>Flag}'  @Common: {
    Text           : flag.name,
    TextArrangement: #TextOnly
  };
  scopeText           @title: '{i18n>RuleScope}'  @Core.Computed;
  conditionText       @title: '{i18n>Condition}'  @Core.Computed;
  proposalText        @title: '{i18n>InTheCheck}'  @Core.Computed;
  proposalCriticality @UI.Hidden;
};

annotate service.QualificationRules with @(
  UI.PresentationVariant #Rules: {
    SortOrder     : [
      {Property: tab_code},
      {Property: workbookRow}
    ],
    Visualizations: ['@UI.LineItem#Rules']
  },
  // Whether a rule takes part comes right after its row, so that it stays in view in the narrow column (S10-07)
  UI.LineItem #Rules           : [
    {
      Value                : tabName,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '6rem'}
    },
    {
      Value                : workbookRow,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '4rem'}
    },
    {
      Value                    : proposalText,
      Criticality              : proposalCriticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '15rem'}
    },
    {
      Value                : productGroup_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '11rem'}
    },
    {
      Value                : requirement_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '12rem'}
    },
    {
      Value                : flag_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '4rem'}
    },
    {
      Value                : conditionText,
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: '14rem'}
    },
    {
      Value                : scopeText,
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: '11rem'}
    }
  ]
);

// ---------------------------------------------------------------------------
// History of a version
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
      Descending: true
    }],
    Visualizations: ['@UI.LineItem#History']
  },
  UI.LineItem #History           : [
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
      Value            : detailText,
      ![@UI.Importance]: #Medium
    }
  ]
);

// ---------------------------------------------------------------------------
// Open items: a read-only list report (architecture 4.4; D-054, D-055)
// ---------------------------------------------------------------------------

annotate service.OpenItems with {
  ID               @UI.Hidden;
  kind             @title: '{i18n>OpenItemKind}'  @Common: {
    Text           : kind.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'OpenItemKinds',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: kind_code,
        ValueListProperty: 'code'
      }]
    }
  };
  subject          @title: '{i18n>Subject}';
  function         @title: '{i18n>Function}'  @Common: {
    Text           : function.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'Functions',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: function_code,
        ValueListProperty: 'code'
      }]
    }
  };
  operatingCompany @title: '{i18n>OperatingCompany}'  @Common: {
    Text           : operatingCompany.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'OperatingCompanies',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: operatingCompany_code,
        ValueListProperty: 'code'
      }]
    }
  };
  since            @title: '{i18n>Since}';
  ageDays          @title: '{i18n>AgeDays}';
  request          @title: '{i18n>RequestNumber}';
  requestState     @title: '{i18n>RequestState}'  @Common: {
    Text           : requestState.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'ExceptionRequestStates',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: requestState_code,
        ValueListProperty: 'code'
      }]
    }
  };
  criticality      @UI.Hidden;
};

annotate service.OpenItems with @(
  UI.HeaderInfo         : {
    TypeName      : '{i18n>OpenItem}',
    TypeNamePlural: '{i18n>OpenItems}',
    Title         : {Value: subject}
  },
  UI.SelectionFields    : [
    kind_code,
    function_code,
    operatingCompany_code,
    requestState_code
  ],
  // Oldest first: what waits longest comes first
  UI.PresentationVariant: {
    SortOrder     : [
      {Property: kind_code},
      {
        Property  : ageDays,
        Descending: true
      }
    ],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem           : [
    {
      Value                : kind_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '15rem'}
    },
    {
      Value                : subject,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '25rem'}
    },
    {
      Value                : function_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '8rem'}
    },
    {
      Value                : operatingCompany_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '11rem'}
    },
    {
      Value                : ageDays,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '7.5rem'}
    },
    {
      Value                    : requestState_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '9rem'}
    }
  ]
);
