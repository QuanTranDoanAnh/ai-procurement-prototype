using ReadinessService as service from '../readiness-service';

// App "Supplier Qualification Readiness": supplier list, readiness page and requirement detail
// (slice S7). "Product groups covered" is a count with a semantic state (D-037), never a status of
// the supplier as a whole. States and statuses are rule results; they carry no AI notice. The
// explanation of a requirement is the only AI content; its notice is a custom section (manifest).
// Layout of the page: decision D-043; look-up without a supplier: decision D-044.

// ---------------------------------------------------------------------------
// Supplier list and readiness page
// ---------------------------------------------------------------------------

annotate service.SupplierScopes with {
  ID                  @title: '{i18n>Scope}'  @readonly  @UI.Hidden;
  supplier            @title: '{i18n>Supplier}'  @Common: {
    Text           : supplier.name,
    TextArrangement: #TextFirst,
    ValueList      : {
      CollectionPath: 'Suppliers',
      Parameters    : [
        {
          $Type            : 'Common.ValueListParameterInOut',
          LocalDataProperty: supplier_supplierNumber,
          ValueListProperty: 'supplierNumber'
        },
        {
          $Type            : 'Common.ValueListParameterDisplayOnly',
          ValueListProperty: 'name'
        },
        {
          $Type            : 'Common.ValueListParameterDisplayOnly',
          ValueListProperty: 'city'
        }
      ]
    }
  };
  operatingCompany    @title: '{i18n>OperatingCompany}'  @Common: {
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
  country             @title: '{i18n>Country}'  @Common.Text: countryName  @Common.TextArrangement: #TextOnly;
  countryName         @title: '{i18n>Country}'  @Core.Computed;
  createdAt           @title: '{i18n>CreatedOn}';
  coverageText        @title: '{i18n>ProductGroupsCovered}'  @Core.Computed;
  groupStatusText     @title: '{i18n>StatusPerProductGroup}'  @Core.Computed;
  titleText           @title: '{i18n>Supplier}'  @Core.Computed;
  numberText          @title: '{i18n>SupplierNumber}'  @Core.Computed;
  functionsText       @title: '{i18n>FunctionsCovered}'  @Core.Computed;
  hasGroupNotCovered  @title: '{i18n>GroupNotCovered}';
  isLookup            @UI.Hidden;
  isNotLookup         @UI.Hidden;
  coveredCount        @title: '{i18n>ProductGroupsCovered}'  @UI.Hidden;
  groupCount          @UI.Hidden;
  coverageCriticality @UI.Hidden;
  ruleVersion         @title: '{i18n>RuleVersion}';
  checkedAt           @title: '{i18n>CheckedAt}';
};

annotate service.SupplierScopes actions {
  addProductGroup      @(
    Common.SideEffects: {TargetEntities: [
      in,
      in.productGroups,
      in.requirements,
      in.conditionalRequirements,
      in.history
    ]}
  )(productGroup @title: '{i18n>ProductGroup}'  @mandatory  @Common: {
    ValueListWithFixedValues,
    ValueList: {
      CollectionPath: 'ProductGroups',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterOut',
        LocalDataProperty: productGroup,
        ValueListProperty: 'code'
      }]
    }
  });
  checkWithoutSupplier (operatingCompany @title: '{i18n>OperatingCompany}'  @mandatory  @Common: {
    ValueListWithFixedValues,
    ValueList: {
      CollectionPath: 'OperatingCompanies',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterOut',
        LocalDataProperty: operatingCompany,
        ValueListProperty: 'code'
      }]
    }
  },  productGroups @title: '{i18n>ProductGroups}'  @mandatory  @Common: {
    ValueListWithFixedValues,
    ValueList: {
      CollectionPath: 'ProductGroups',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterOut',
        LocalDataProperty: productGroups,
        ValueListProperty: 'code'
      }]
    }
  });
};

annotate service.SupplierScopes with @(
  UI.HeaderInfo         : {
    TypeName      : '{i18n>Supplier}',
    TypeNamePlural: '{i18n>Suppliers}',
    Title         : {Value: titleText},
    Description   : {Value: numberText}
  },
  // Computed texts in the language of the request: not sortable, not filterable
  Capabilities.SortRestrictions.NonSortableProperties    : [
    coverageText,
    groupStatusText,
    titleText,
    numberText,
    countryName,
    functionsText
  ],
  Capabilities.FilterRestrictions.NonFilterableProperties: [
    coverageText,
    groupStatusText,
    titleText,
    numberText,
    countryName,
    functionsText
  ],
  UI.SelectionFields    : [
    supplier_supplierNumber,
    operatingCompany_code,
    country,
    hasGroupNotCovered,
    productGroups.productGroup_code,
    productGroups.status_code
  ],
  UI.PresentationVariant: {
    SortOrder     : [{Property: supplier_supplierNumber}],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem           : [
    {
      $Type : 'UI.DataFieldForAction',
      Action: 'ReadinessService.checkWithoutSupplier',
      Label : '{i18n>CheckWithoutSupplier}'
    },
    {
      Value                : supplier_supplierNumber,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '16rem'}
    },
    {
      Value                : operatingCompany_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '11rem'}
    },
    {
      Value                : country,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '5rem'}
    },
    {
      Value                    : coverageText,
      Criticality              : coverageCriticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '11.5rem'}
    },
    {
      Value                : groupStatusText,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '18rem'}
    }
  ],
  // Header action: adds a product group; the result includes it at once (step A7)
  UI.Identification     : [{
    $Type : 'UI.DataFieldForAction',
    Action: 'ReadinessService.addProductGroup',
    Label : '{i18n>AddProductGroup}'
  }],
  UI.FieldGroup #HeaderScope: {Data: [
    {Value: operatingCompany_code},
    {Value: country}
  ]},
  UI.FieldGroup #HeaderCoverage: {Data: [{
    Value                    : coverageText,
    Criticality              : coverageCriticality,
    CriticalityRepresentation: #WithIcon
  }]},
  // Where the result comes from (UI-AI-08): rule, rule version, time of the data, functions
  UI.FieldGroup #Source: {
    Label: '{i18n>DeterminedByRule}',
    Data : [
      {Value: ruleVersion},
      {
        Value: checkedAt,
        Label: '{i18n>SlpDataAt}'
      },
      {Value: functionsText}
    ]
  },
  UI.HeaderFacets       : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderScope',
      Target: '@UI.FieldGroup#HeaderScope'
    },
    {
      $Type        : 'UI.ReferenceFacet',
      ID           : 'HeaderCoverage',
      Target       : '@UI.FieldGroup#HeaderCoverage',
      ![@UI.Hidden]: isLookup
    }
  ],
  // One section per table (D-043): product groups, requirements, those under a condition, where
  // the result comes from, history. A look-up shows its own tables without states (D-044).
  UI.Facets             : [
    {
      $Type        : 'UI.ReferenceFacet',
      ID           : 'ProductGroups',
      Label        : '{i18n>ProductGroups}',
      Target       : 'productGroups/@UI.LineItem',
      ![@UI.Hidden]: isLookup
    },
    {
      $Type        : 'UI.ReferenceFacet',
      ID           : 'LookupProductGroups',
      Label        : '{i18n>ProductGroups}',
      Target       : 'productGroups/@UI.LineItem#LookUp',
      ![@UI.Hidden]: isNotLookup
    },
    {
      $Type        : 'UI.ReferenceFacet',
      ID           : 'Requirements',
      Label        : '{i18n>Requirements}',
      Target       : 'requirements/@UI.PresentationVariant',
      ![@UI.Hidden]: isLookup
    },
    {
      $Type        : 'UI.ReferenceFacet',
      ID           : 'LookupRequirements',
      Label        : '{i18n>Requirements}',
      Target       : 'requirements/@UI.PresentationVariant#LookUp',
      ![@UI.Hidden]: isNotLookup
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Conditional',
      Label : '{i18n>AppliesUnderCondition}',
      Target: 'conditionalRequirements/@UI.LineItem#Conditional'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'DeterminedByRule',
      Label : '{i18n>DeterminedByRule}',
      Target: '@UI.FieldGroup#Source'
    },
    {
      $Type        : 'UI.ReferenceFacet',
      ID           : 'History',
      Label        : '{i18n>History}',
      Target       : 'history/@UI.PresentationVariant',
      ![@UI.Hidden]: isLookup
    }
  ]
);

// ---------------------------------------------------------------------------
// Product groups: one status per product group
// ---------------------------------------------------------------------------

annotate service.ScopeProductGroups with {
  productGroup @title: '{i18n>ProductGroup}'  @Common: {
    Text           : productGroup.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'ProductGroups',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: productGroup_code,
        ValueListProperty: 'code'
      }]
    }
  };
  status       @title: '{i18n>ProductGroupStatus}'  @Common: {
    Text           : status.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'QualificationStatuses',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: status_code,
        ValueListProperty: 'code'
      }]
    }
  };
  reasonText   @title: '{i18n>Reason}'  @Core.Computed;
  criticality  @UI.Hidden;
};

annotate service.ScopeProductGroups with @(
  Capabilities.SortRestrictions.NonSortableProperties    : [reasonText],
  Capabilities.FilterRestrictions.NonFilterableProperties: [reasonText],
  UI.LineItem                                            : [
    {
      Value                : productGroup_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '16rem'}
    },
    {
      Value                    : status_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '10rem'}
    },
    {
      Value                : reasonText,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '16rem'}
    }
  ],
  // Look-up without a supplier: no status, because there is nothing to compare with (step A8)
  UI.LineItem #LookUp                                    : [
    {
      Value                : productGroup_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '16rem'}
    },
    {
      Value                : reasonText,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '16rem'}
    }
  ]
);

// ---------------------------------------------------------------------------
// Requirements: table per product group on the page, detail in the next column
// ---------------------------------------------------------------------------

annotate service.ScopeRequirements with {
  scope                 @UI.Hidden;
  productGroup          @title: '{i18n>ProductGroup}'  @Common: {
    Text           : productGroup.name,
    TextArrangement: #TextOnly
  };
  requirement           @title: '{i18n>Requirement}'  @Common: {
    Text           : requirement.name,
    TextArrangement: #TextOnly
  };
  kind                  @title: '{i18n>Kind}'  @Common: {
    Text           : kind.name,
    TextArrangement: #TextOnly
  };
  function              @title: '{i18n>Function}'  @Common: {
    Text           : function.name,
    TextArrangement: #TextOnly
  };
  tab                   @title: '{i18n>Tab}'  @Common: {
    Text           : tab.name,
    TextArrangement: #TextOnly
  };
  workbookRow           @title: '{i18n>Row}';
  ruleVersion           @title: '{i18n>RuleVersion}';
  questionnaireState    @title: '{i18n>SlpStateSimulated}'  @Common: {
    Text           : questionnaireState.name,
    TextArrangement: #TextOnly
  };
  stateSince            @title: '{i18n>Since}';
  validTo               @title: '{i18n>ValidTo}';
  state                 @title: '{i18n>RequirementState}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly
  };
  request               @title: '{i18n>ExceptionRequest}';
  sourceText            @title: '{i18n>Source}'  @Core.Computed;
  slpStateText          @title: '{i18n>InSlp}'  @Core.Computed;
  ruleScopeText         @title: '{i18n>RuleScope}'  @Core.Computed;
  conditionText         @title: '{i18n>Condition}'  @Core.Computed;
  nextStepText          @title: '{i18n>NextStep}'  @Core.Computed;
  requestText           @title: '{i18n>RequestOutcome}'  @Core.Computed;
  slpLinkText           @title: '{i18n>SlpLinkLabel}'  @Core.Computed;
  explanationText       @title: '{i18n>Explanation}'  @Core.Computed;
  explanationSourceText @title: '{i18n>ExplanationSource}'  @Core.Computed;
  explanationCreatorText @Core.Computed;
  productGroupName      @title: '{i18n>ProductGroup}';
  supplierNumber        @title: '{i18n>SupplierNumber}';
  conditionType         @UI.Hidden;
  conditionValue        @UI.Hidden;
  conditional           @UI.Hidden;
  isLookup              @UI.Hidden;
  sortOrder             @UI.Hidden;
  criticality           @UI.Hidden;
  nextActions           @UI.Hidden;
  slpActionHidden       @UI.Hidden;
};

annotate service.ScopeRequirements with @(
  Capabilities.SortRestrictions.NonSortableProperties    : [
    sourceText,
    slpStateText,
    ruleScopeText,
    conditionText,
    nextStepText,
    slpLinkText,
    explanationText,
    explanationSourceText,
    explanationCreatorText,
    requestText
  ],
  Capabilities.FilterRestrictions.NonFilterableProperties: [
    sourceText,
    slpStateText,
    ruleScopeText,
    conditionText,
    nextStepText,
    slpLinkText,
    explanationText,
    explanationSourceText,
    explanationCreatorText,
    requestText
  ],
  UI.HeaderInfo                                          : {
    TypeName      : '{i18n>Requirement}',
    TypeNamePlural: '{i18n>Requirements}',
    Title         : {Value: requirement_code},
    Description   : {Value: sourceText}
  },
  // The requirement, its source and its kind in one cell, so that the table keeps its columns
  // when the detail is open beside it (DEF-004)
  UI.FieldGroup #RequirementCell                         : {Data: [
    {Value: requirement_code},
    {Value: sourceText},
    {Value: kind_code}
  ]},
  UI.LineItem                                            : [
    {
      Value                : productGroupName,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    },
    {
      $Type                : 'UI.DataFieldForAnnotation',
      Target               : '@UI.FieldGroup#RequirementCell',
      Label                : '{i18n>Requirement}',
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '12rem'}
    },
    {
      Value                    : state_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '8rem'}
    },
    {
      Value                : slpStateText,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '12.5rem'}
    },
    {
      Value                : function_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '6.5rem'}
    }
  ],
  UI.PresentationVariant                                 : {
    SortOrder     : [{Property: sortOrder}],
    Visualizations: ['@UI.LineItem']
  },
  // Look-up without a supplier: what will be required, without a comparison (step A8)
  UI.LineItem #LookUp                                    : [
    {
      Value                : productGroupName,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '12rem'}
    },
    {
      $Type                : 'UI.DataFieldForAnnotation',
      Target               : '@UI.FieldGroup#RequirementCell',
      Label                : '{i18n>Requirement}',
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '16rem'}
    },
    {
      Value                : function_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    }
  ],
  UI.PresentationVariant #LookUp                         : {
    SortOrder     : [{Property: sortOrder}],
    Visualizations: ['@UI.LineItem#LookUp']
  },
  // Applies only under a condition that needs the data of a purchase (step A6, position C5)
  UI.LineItem #Conditional                               : [
    {
      Value            : productGroup_code,
      ![@UI.Importance]: #High
    },
    {
      Value            : requirement_code,
      ![@UI.Importance]: #High
    },
    {
      Value            : conditionText,
      ![@UI.Importance]: #High
    },
    {
      Value            : sourceText,
      ![@UI.Importance]: #High
    },
    {
      Value            : function_code,
      ![@UI.Importance]: #Medium
    }
  ],
  UI.HeaderFacets                                        : [{
    $Type        : 'UI.ReferenceFacet',
    ID           : 'HeaderState',
    Target       : '@UI.FieldGroup#HeaderState',
    ![@UI.Hidden]: isLookup
  }],
  UI.FieldGroup #HeaderState                             : {Data: [
    {
      Value                    : state_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon
    },
    {Value: function_code}
  ]},
  // The rule (tab, row, product group, scope, requirement, condition)
  UI.FieldGroup #Rule                                    : {Data: [
    {Value: tab_code},
    {Value: workbookRow},
    {Value: productGroup_code},
    {Value: ruleScopeText},
    {Value: requirement_code},
    {Value: conditionText},
    {Value: ruleVersion}
  ]},
  // What SAP Ariba SLP holds (simulated)
  UI.FieldGroup #Slp                                     : {Data: [
    {Value: supplierNumber},
    {Value: questionnaireState_code},
    {Value: stateSince},
    {
      Value        : validTo,
      ![@UI.Hidden]: (validTo is null)
    },
    {
      Value: slpStateText,
      Label: '{i18n>InSlp}'
    }
  ]},
  // The latest exception request and what it means for the requirement (journey C, step 5).
  // A returned request offers its requester the answer and the withdrawal, with equal weight
  UI.FieldGroup #Request                                 : {Data: [
    {
      Value                    : state_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon
    },
    {
      Value: requestText,
      Label: '{i18n>RequestOutcome}'
    },
    {
      Value                    : lastRequest.state_code,
      Criticality              : lastRequest.criticality,
      CriticalityRepresentation: #WithIcon,
      Label                    : '{i18n>RequestState}'
    },
    {
      $Type        : 'UI.DataFieldForAction',
      Action       : 'ReadinessService.answerQuestion',
      Label        : '{i18n>AnswerQuestion}',
      ![@UI.Hidden]: (lastRequest.state.code != 'RETURNED')
    },
    {
      $Type        : 'UI.DataFieldForAction',
      Action       : 'ReadinessService.withdrawRequest',
      Label        : '{i18n>WithdrawRequest}',
      ![@UI.Hidden]: (lastRequest.state.code != 'RETURNED')
    }
  ]},
  UI.Facets                                              : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Rule',
      Label : '{i18n>Rule}',
      Target: '@UI.FieldGroup#Rule'
    },
    {
      $Type        : 'UI.ReferenceFacet',
      ID           : 'Slp',
      Label        : '{i18n>InSlp}',
      Target       : '@UI.FieldGroup#Slp',
      ![@UI.Hidden]: isLookup
    },
    // One section for the exceptions of the requirement: the latest request and what it means,
    // then every request (the history of its exceptions)
    {
      $Type        : 'UI.CollectionFacet',
      ID           : 'ExceptionRequests',
      Label        : '{i18n>ExceptionRequests}',
      ![@UI.Hidden]: isLookup,
      Facets       : [
        {
          $Type        : 'UI.ReferenceFacet',
          ID           : 'ExceptionRequest',
          Label        : '{i18n>LatestRequest}',
          Target       : '@UI.FieldGroup#Request',
          ![@UI.Hidden]: (lastRequest.requestNumber is null)
        },
        {
          $Type : 'UI.ReferenceFacet',
          ID    : 'RequestList',
          Label : '{i18n>AllRequests}',
          Target: 'requests/@UI.PresentationVariant#Requests'
        }
      ]
    }
  ]
);

annotate service.ScopeRequirements actions {
  answerQuestion  @(Common.SideEffects: {
    TargetProperties: [
      'in/requestText',
      'in/state_code',
      'in/criticality'
    ],
    TargetEntities  : [
      in.lastRequest,
      in.requests
    ]
  })(answer @UI.MultiLineText);
  withdrawRequest @(Common.SideEffects: {
    TargetProperties: [
      'in/requestText',
      'in/state_code',
      'in/criticality'
    ],
    TargetEntities  : [
      in.lastRequest,
      in.requests
    ]
  });
};

// The requests of a requirement, newest first: the history of its exceptions (S8)
annotate service.ExceptionRequests with {
  requestNumber @title: '{i18n>ExceptionRequest}';
  state         @title: '{i18n>RequestState}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly
  };
  function      @title: '{i18n>Function}'  @Common: {
    Text           : function.name,
    TextArrangement: #TextOnly
  };
  requestedBy   @title: '{i18n>RequestedBy}';
  requestedAt   @title: '{i18n>RequestedAt}';
  decidedBy     @title: '{i18n>DecidedBy}';
  decidedAt     @title: '{i18n>DecidedAt}';
  reason        @title: '{i18n>Reason}';
  reviewDate    @title: '{i18n>ReviewDate}';
  question      @title: '{i18n>Question}';
  answer        @title: '{i18n>Answer}';
  criticality   @UI.Hidden;
};

annotate service.ExceptionRequests with @(
  UI.LineItem #Requests: [
    {
      Value                : requestNumber,
      Label                : '{i18n>Request}',
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '6rem'}
    },
    {
      Value                    : state_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '9rem'}
    },
    {
      Value            : requestedBy,
      ![@UI.Importance]: #High
    },
    {
      Value            : requestedAt,
      ![@UI.Importance]: #High
    },
    {
      Value            : decidedBy,
      ![@UI.Importance]: #High
    },
    {
      Value            : decidedAt,
      ![@UI.Importance]: #High
    },
    {
      Value            : reason,
      ![@UI.Importance]: #Medium
    },
    {
      Value            : reviewDate,
      ![@UI.Importance]: #Medium
    },
    {
      Value            : question,
      ![@UI.Importance]: #Low
    },
    {
      Value            : answer,
      ![@UI.Importance]: #Low
    }
  ],
  UI.PresentationVariant #Requests: {
    SortOrder     : [{
      Property  : requestedAt,
      Descending: true
    }],
    Visualizations: ['@UI.LineItem#Requests']
  }
);

annotate service.ExceptionRequestStates with {
  code @title: '{i18n>RequestState}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.Functions with {
  code @title: '{i18n>Function}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.RequirementKinds with {
  code @title: '{i18n>Kind}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.WorkbookTabs with {
  code @title: '{i18n>Tab}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.QuestionnaireStates with {
  code @title: '{i18n>SlpStateSimulated}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.RequirementStates with {
  code @title: '{i18n>RequirementState}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};
