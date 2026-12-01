using ReadinessService as service from '../readiness-service';

// App "Purchase Orders (simulated)": list, order page and requirement detail (slice S1).
// Readiness values are rule results: "Determined by Rule", rule version and time of the data;
// no AI notice. Gaps use the critical state with text, never the error state.

// ---------------------------------------------------------------------------
// Purchase order
// ---------------------------------------------------------------------------

annotate service.PurchaseOrders with {
  orderNumber          @title: '{i18n>OrderNumber}'  @readonly;
  supplier             @title: '{i18n>Supplier}'  @readonly  @Common: {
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
        }
      ]
    }
  };
  purchasingGroup      @title: '{i18n>PurchasingGroup}'  @readonly;
  orderDate            @title: '{i18n>OrderDate}'  @readonly;
  netValue             @title: '{i18n>NetValue}'  @readonly  @Measures.ISOCurrency: currency_code;
  currency             @readonly;
  createdBy            @title: '{i18n>CreatedBy}'  @readonly;
  savedAt              @title: '{i18n>SavedAt}'  @readonly;
  productGroup         @title: '{i18n>ProductGroup}'  @readonly  @Common: {
    Text                    : productGroup.name,
    TextArrangement         : #TextOnly,
    ValueListWithFixedValues: true,
    ValueList               : {
      CollectionPath: 'ProductGroups',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: productGroup_code,
        ValueListProperty: 'code'
      }]
    }
  };
  readinessStatus      @title: '{i18n>QualificationReadiness}'  @readonly  @Common: {
    Text                    : readinessText,
    TextArrangement         : #TextOnly,
    ValueListWithFixedValues: true,
    ValueList               : {
      CollectionPath: 'ReadinessStatuses',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: readinessStatus_code,
        ValueListProperty: 'code'
      }]
    }
  };
  readinessText        @title: '{i18n>QualificationReadiness}'  @Core.Computed;
  warningText          @Core.Computed  @UI.Hidden;
  noRulesText          @title: '{i18n>NoRules}'  @Core.Computed;
  openGapCount         @readonly  @UI.Hidden;
  requirementCount     @readonly  @UI.Hidden;
  readinessCriticality @readonly  @UI.Hidden;
  readinessRuleVersion @title: '{i18n>RuleVersion}'  @readonly;
  readinessDataAt      @title: '{i18n>SlpDataAt}'  @readonly;
};

annotate service.PurchaseOrders with @(
  Common.SemanticKey   : [orderNumber],
  // Changing an item recalculates the readiness in the draft (architecture section 4.1, "Recalculate")
  Common.SideEffects #Items: {
    SourceEntities  : [items],
    TargetProperties: [
      'readinessStatus_code',
      'readinessText',
      'readinessCriticality',
      'openGapCount',
      'requirementCount',
      'warningText',
      'noRulesText',
      'productGroup_code',
      'readinessDataAt'
    ],
    TargetEntities  : [readinessResults]
  },
  UI.HeaderInfo        : {
    TypeName      : '{i18n>PurchaseOrder}',
    TypeNamePlural: '{i18n>PurchaseOrders}',
    Title         : {Value: orderNumber},
    Description   : {Value: supplier.name}
  },
  Capabilities.FilterRestrictions.FilterExpressionRestrictions: [{
    Property          : orderDate,
    AllowedExpressions: 'SingleRange'
  }],
  UI.SelectionFields   : [
    supplier_supplierNumber,
    productGroup_code,
    readinessStatus_code,
    orderDate
  ],
  UI.PresentationVariant: {
    SortOrder     : [{
      Property  : orderDate,
      Descending: true
    }],
    Visualizations: ['@UI.LineItem']
  },
  // All columns have high importance: in a narrow column (tablet, list beside the order) they
  // move under the row instead of being hidden, so readiness and date stay visible (step A1).
  UI.LineItem          : [
    {
      Value              : orderNumber,
      ![@UI.Importance]  : #High,
      ![@HTML5.CssDefaults]: {width: '8rem'}
    },
    {
      Value              : supplier_supplierNumber,
      ![@UI.Importance]  : #High,
      ![@HTML5.CssDefaults]: {width: '17rem'}
    },
    {
      Value                    : readinessStatus_code,
      Criticality              : readinessCriticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '12rem'}
    },
    {
      Value              : productGroup_code,
      ![@UI.Importance]  : #High,
      ![@HTML5.CssDefaults]: {width: '12rem'}
    },
    {
      Value              : netValue,
      ![@UI.Importance]  : #High,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    },
    {
      Value              : orderDate,
      ![@UI.Importance]  : #High,
      ![@HTML5.CssDefaults]: {width: '8rem'}
    }
  ],
  UI.FieldGroup #HeaderReadiness: {Data: [{
    Value                    : readinessStatus_code,
    Criticality              : readinessCriticality,
    CriticalityRepresentation: #WithIcon
  }]},
  UI.DataPoint #NetValue : {
    Value: netValue,
    Title: '{i18n>NetValue}'
  },
  UI.FieldGroup #HeaderSupplier: {Data: [
    {Value: supplier_supplierNumber},
    {
      Value: supplier.qualificationStatus_code,
      Label: '{i18n>ExistingQualificationStatus}'
    }
  ]},
  UI.HeaderFacets      : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderSupplier',
      Target: '@UI.FieldGroup#HeaderSupplier'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderNetValue',
      Target: '@UI.DataPoint#NetValue'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderReadiness',
      Target: '@UI.FieldGroup#HeaderReadiness'
    }
  ],
  UI.Facets            : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'GeneralData',
      Label : '{i18n>GeneralData}',
      Target: '@UI.FieldGroup#GeneralData'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Items',
      Label : '{i18n>Items}',
      Target: 'items/@UI.LineItem'
    },
    {
      $Type : 'UI.CollectionFacet',
      ID    : 'Readiness',
      Label : '{i18n>QualificationReadiness}',
      Facets: [
        {
          $Type : 'UI.ReferenceFacet',
          ID    : 'ReadinessResults',
          Label : '{i18n>Requirements}',
          Target: 'readinessResults/@UI.LineItem'
        },
        {
          $Type : 'UI.ReferenceFacet',
          ID    : 'ReadinessSource',
          Label : '{i18n>DeterminedByRule}',
          Target: '@UI.FieldGroup#ReadinessSource'
        }
      ]
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'History',
      Label : '{i18n>History}',
      Target: 'history/@UI.LineItem'
    }
  ],
  UI.FieldGroup #GeneralData: {Data: [
    {Value: orderNumber},
    {Value: supplier_supplierNumber},
    {Value: purchasingGroup},
    {Value: orderDate},
    {Value: netValue},
    {Value: createdBy},
    {Value: savedAt}
  ]},
  UI.FieldGroup #ReadinessSource: {Data: [
    {Value: readinessRuleVersion},
    {Value: readinessDataAt},
    {
      Value        : noRulesText,
      ![@UI.Hidden]: (noRulesText is null)
    }
  ]}
);

// ---------------------------------------------------------------------------
// Items: only the product group can be changed
// ---------------------------------------------------------------------------

annotate service.PurchaseOrderItems with {
  itemNumber   @title: '{i18n>ItemNumber}'  @readonly;
  shortText    @title: '{i18n>ShortText}'  @readonly;
  productGroup @title: '{i18n>ProductGroup}'  @Common: {
    Text                    : productGroup.name,
    TextArrangement         : #TextOnly,
    ValueListWithFixedValues: true,
    ValueList               : {
      CollectionPath: 'ProductGroups',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: productGroup_code,
        ValueListProperty: 'code'
      }]
    }
  };
  quantity     @title: '{i18n>Quantity}'  @readonly  @Measures.Unit: unit;
  unit         @title: '{i18n>Unit}'  @readonly;
  netPrice     @title: '{i18n>NetPrice}'  @readonly  @Measures.ISOCurrency: order.currency_code;
};

annotate service.PurchaseOrderItems with @(UI.LineItem: [
  {Value: itemNumber},
  {Value: shortText},
  {
    Value            : productGroup_code,
    ![@UI.Importance]: #High
  },
  {
    Value          : quantity,
    ![@UI.Importance]: #High
  },
  {
    Value          : netPrice,
    ![@UI.Importance]: #High
  }
]);

// ---------------------------------------------------------------------------
// Readiness results: section of the order and requirement detail (third column)
// ---------------------------------------------------------------------------

annotate service.ReadinessResults with {
  requirement      @title: '{i18n>Requirement}'  @Common: {
    Text           : requirement.name,
    TextArrangement: #TextOnly
  };
  productGroup     @title: '{i18n>ProductGroup}'  @Common: {
    Text           : productGroup.name,
    TextArrangement: #TextOnly
  };
  ruleVersion      @title: '{i18n>RuleVersion}';
  workbookRow      @title: '{i18n>WorkbookRow}';
  // Shown with its duration while in progress, for example "With the supplier for 12 days"
  slpState         @title: '{i18n>SlpState}'  @Common: {
    Text           : stateText,
    TextArrangement: #TextOnly
  };
  stateText        @title: '{i18n>SlpState}'  @Core.Computed;
  stateSince       @title: '{i18n>StateSince}';
  validTo          @title: '{i18n>ValidTo}';
  daysInState      @UI.Hidden;
  result           @title: '{i18n>Result}'  @Common: {
    Text           : result.name,
    TextArrangement: #TextOnly
  };
  isGap            @UI.Hidden;
  criticality      @UI.Hidden;
  exceptionState   @title: '{i18n>Exception}'  @Common: {
    Text           : exceptionState.name,
    TextArrangement: #TextOnly
  };
  // In the table: the exception with the time of the request or decision ("Exception requested,
  // 1 Dec 2026, 10:32"), empty while no exception was requested
  exceptionText    @title: '{i18n>Exception}'  @Core.Computed;
  exceptionRequest @title: '{i18n>ExceptionRequest}';
};

annotate service.ReadinessResults with @(
  UI.HeaderInfo        : {
    TypeName      : '{i18n>Requirement}',
    TypeNamePlural: '{i18n>Requirements}',
    Title         : {Value: requirement.name},
    Description   : {Value: productGroup.name}
  },
  UI.PresentationVariant: {
    SortOrder     : [{Property: workbookRow}],
    Visualizations: ['@UI.LineItem']
  },
  // Requirement, state in SAP Ariba SLP and result have high importance and stay columns when the
  // order has half the width (Q-004, option 2); type and function give way first. The exception
  // has high importance as well, so that "Exception requested" stays visible beside the
  // assistant pane (S2, step A7).
  UI.LineItem          : [
    {
      Value              : requirement_code,
      ![@UI.Importance]  : #High,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    },
    {
      Value              : requirement.type_code,
      Label              : '{i18n>RequirementType}',
      ![@UI.Importance]  : #Medium,
      ![@HTML5.CssDefaults]: {width: '8rem'}
    },
    {
      Value              : requirement.owningFunction_code,
      Label              : '{i18n>OwningFunction}',
      ![@UI.Importance]  : #Medium,
      ![@HTML5.CssDefaults]: {width: '8rem'}
    },
    {
      // The state is the reason of a gap (step A3), so it stays as well
      Value              : slpState_code,
      ![@UI.Importance]  : #High,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    },
    {
      Value                    : result_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '9rem'}
    },
    {
      Value              : exceptionText,
      ![@UI.Importance]  : #High,
      ![@HTML5.CssDefaults]: {width: '7rem'}
    }
  ],
  UI.FieldGroup #HeaderResult: {Data: [{
    Value                    : result_code,
    Criticality              : criticality,
    CriticalityRepresentation: #WithIcon
  }]},
  UI.HeaderFacets      : [{
    $Type : 'UI.ReferenceFacet',
    ID    : 'HeaderResult',
    Target: '@UI.FieldGroup#HeaderResult'
  }],
  UI.Facets            : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Rule',
      Label : '{i18n>Rule}',
      Target: '@UI.FieldGroup#Rule'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'State',
      Label : '{i18n>StateForSupplier}',
      Target: '@UI.FieldGroup#State'
    },
    {
      $Type        : 'UI.ReferenceFacet',
      ID           : 'Exception',
      Label        : '{i18n>Exception}',
      Target       : '@UI.FieldGroup#Exception',
      // Shown when an exception was requested; without one, the state section says so
      ![@UI.Hidden]: {$edmJson: {$Eq: [
        {$Path: 'exceptionState_code'},
        'NONE'
      ]}}
    }
  ],
  UI.FieldGroup #Rule  : {Data: [
    {Value: productGroup_code},
    {Value: requirement_code},
    {Value: workbookRow},
    {Value: ruleVersion}
  ]},
  UI.FieldGroup #State : {Data: [
    {Value: stateText},
    {Value: stateSince},
    {Value: validTo},
    {Value: exceptionState_code},
    {
      // Inside the form, not in a toolbar (Q-004, option 2)
      $Type : 'UI.DataFieldForAction',
      Action: 'ReadinessService.openInAriba',
      Label : '{i18n>OpenInAriba}',
      Inline: true
    }
  ]},
  UI.FieldGroup #Exception: {Data: [
    {Value: exceptionState_code},
    {Value: exceptionRequest_requestNumber},
    {
      Value: exceptionRequest.decidedBy,
      Label: '{i18n>DecidedBy}'
    },
    {
      Value: exceptionRequest.decidedAt,
      Label: '{i18n>DecidedAt}'
    },
    {
      Value: exceptionRequest.condition,
      Label: '{i18n>Condition}'
    }
  ]}
);

// ---------------------------------------------------------------------------
// Code lists and related entities
// ---------------------------------------------------------------------------

annotate service.Requirements with {
  code           @title: '{i18n>Requirement}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  type           @title: '{i18n>RequirementType}'  @Common: {
    Text           : type.name,
    TextArrangement: #TextOnly
  };
  owningFunction @title: '{i18n>OwningFunction}'  @Common: {
    Text           : owningFunction.name,
    TextArrangement: #TextOnly
  };
};

annotate service.Suppliers with {
  supplierNumber      @title: '{i18n>SupplierNumber}'  @Common.Text: name;
  name                @title: '{i18n>SupplierName}';
  qualificationStatus @title: '{i18n>ExistingQualificationStatus}'  @Common: {
    Text           : qualificationStatus.name,
    TextArrangement: #TextOnly
  };
};

annotate service.ProductGroups with {
  code @title: '{i18n>ProductGroup}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  name @title: '{i18n>Name}';
};

annotate service.ReadinessStatuses with {
  code @title: '{i18n>QualificationReadiness}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

// ---------------------------------------------------------------------------
// History of the order: a read-only list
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
  UI.PresentationVariant: {
    SortOrder     : [{
      Property  : time,
      Descending: true
    }],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem           : [
    {Value: time},
    {
      Value            : event_code,
      ![@UI.Importance]: #High
    },
    {
      Value          : person,
      ![@UI.Importance]: #Medium
    },
    {
      Value          : detailText,
      ![@UI.Importance]: #Medium
    }
  ]
);
