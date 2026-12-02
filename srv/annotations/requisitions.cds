using ReadinessService as service from '../readiness-service';

// App "Purchase Requisitions (simulated)": one row and one page per requisition item
// (PO-TO-PR-CONVERSION.md). The status is a rule result: "Determined by rule" with the rule
// version and the time of the check; no AI notice. A gap uses the critical state with its word,
// never the error state. The warning above the content is set by the controller extension (D-023).

annotate service.PurchaseRequisitionItems with {
  requisitionNumber @title: '{i18n>RequisitionNumber}'  @readonly;
  itemNumber        @title: '{i18n>ItemNumber}'  @readonly;
  shortText         @title: '{i18n>ShortText}'  @readonly;
  operatingCompany  @title: '{i18n>OperatingCompany}'  @readonly  @Common: {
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
  supplier          @title: '{i18n>Supplier}'  @Common: {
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
  materialGroup     @title: '{i18n>MaterialGroup}'  @Common: {
    Text           : materialGroup.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'ProductGroups',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: materialGroup_code,
        ValueListProperty: 'code'
      }]
    }
  };
  itemKind          @title: '{i18n>ItemKind}'  @Common: {
    Text           : itemKind.name,
    TextArrangement: #TextOnly,
    ValueListWithFixedValues,
    ValueList      : {
      CollectionPath: 'ItemKinds',
      Parameters    : [{
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: itemKind_code,
        ValueListProperty: 'code'
      }]
    }
  };
  performedOnSite   @title: '{i18n>PerformedOnSite}';
  quantity          @title: '{i18n>Quantity}'  @Measures.Unit: unit;
  unit              @title: '{i18n>Unit}'  @readonly;
  value             @title: '{i18n>Value}'  @Measures.ISOCurrency: currency_code;
  currency          @readonly;
  purchasingGroup   @title: '{i18n>PurchasingGroup}'  @readonly;
  createdBy         @title: '{i18n>CreatedBy}'  @readonly;
  createdOn         @title: '{i18n>CreatedOn}'  @readonly;
  savedAt           @title: '{i18n>SavedAt}'  @readonly;
  historyKey        @readonly  @UI.Hidden;
  status            @title: '{i18n>Qualification}'  @readonly  @Common: {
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
  criticality       @readonly  @UI.Hidden;
  ruleVersion       @title: '{i18n>RuleVersion}'  @readonly;
  checkedAt         @title: '{i18n>CheckedAt}'  @readonly;
  warningText       @Core.Computed  @UI.Hidden;
  reasonText        @title: '{i18n>Reason}'  @Core.Computed;
};

annotate service.PurchaseRequisitionItems with @(
  Common.SemanticKey   : [
    requisitionNumber,
    itemNumber
  ],
  // The check runs when supplier, material group, kind, "performed on site" or value changes (4.3)
  Common.SideEffects #Check: {
    SourceProperties: [
      supplier_supplierNumber,
      materialGroup_code,
      itemKind_code,
      performedOnSite,
      value
    ],
    TargetProperties: [
      'status_code',
      'criticality',
      'ruleVersion',
      'checkedAt',
      'warningText',
      'reasonText'
    ],
    TargetEntities  : [
      status,
      supplier,
      materialGroup
    ]
  },
  UI.HeaderInfo        : {
    TypeName      : '{i18n>RequisitionItem}',
    TypeNamePlural: '{i18n>RequisitionItems}',
    Title         : {Value: requisitionNumber},
    Description   : {Value: shortText}
  },
  Capabilities.FilterRestrictions.FilterExpressionRestrictions: [{
    Property          : createdOn,
    AllowedExpressions: 'SingleRange'
  }],
  UI.SelectionFields   : [
    supplier_supplierNumber,
    materialGroup_code,
    status_code,
    operatingCompany_code,
    createdOn
  ],
  UI.PresentationVariant: {
    SortOrder     : [
      {
        Property  : createdOn,
        Descending: true
      },
      {
        Property  : requisitionNumber,
        Descending: true
      },
      {Property: itemNumber}
    ],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem          : [
    {
      Value                : requisitionNumber,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '7.5rem'}
    },
    {
      Value                : itemNumber,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '4.5rem'}
    },
    {
      Value                : shortText,
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: '12.5rem'}
    },
    {
      Value                : supplier_supplierNumber,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '14rem'}
    },
    {
      Value                : materialGroup_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '11rem'}
    },
    {
      Value                : value,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '10.5rem'}
    },
    {
      Value                    : status_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '10rem'}
    },
    {
      Value                : supplier.qualificationStatus_code,
      Label                : '{i18n>ExistingQualificationStatusShort}',
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: '8rem'}
    }
  ],
  UI.FieldGroup #HeaderSupplier: {Data: [
    {Value: supplier_supplierNumber},
    {Value: materialGroup_code}
  ]},
  UI.DataPoint #Value  : {
    Value: value,
    Title: '{i18n>Value}'
  },
  UI.FieldGroup #HeaderStatus: {Data: [
    {
      Value                    : status_code,
      Criticality              : criticality,
      CriticalityRepresentation: #WithIcon
    },
    {
      Value: supplier.qualificationStatus_code,
      Label: '{i18n>ExistingQualificationStatusShort}'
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
      ID    : 'HeaderValue',
      Target: '@UI.DataPoint#Value'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderStatus',
      Target: '@UI.FieldGroup#HeaderStatus'
    }
  ],
  UI.Facets            : [
    {
      $Type : 'UI.CollectionFacet',
      ID    : 'GeneralData',
      Label : '{i18n>GeneralData}',
      Facets: [
        {
          $Type : 'UI.ReferenceFacet',
          ID    : 'Item',
          Label : '{i18n>Item}',
          Target: '@UI.FieldGroup#Item'
        },
        {
          $Type : 'UI.ReferenceFacet',
          ID    : 'Administration',
          Label : '{i18n>Administration}',
          Target: '@UI.FieldGroup#Administration'
        }
      ]
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'Qualification',
      Label : '{i18n>Qualification}',
      Target: '@UI.FieldGroup#Qualification'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'History',
      Label : '{i18n>History}',
      Target: 'history/@UI.LineItem'
    }
  ],
  UI.FieldGroup #Item  : {Data: [
    {Value: itemNumber},
    {Value: shortText},
    {Value: supplier_supplierNumber},
    {Value: materialGroup_code},
    {Value: itemKind_code},
    {Value: performedOnSite},
    {Value: quantity},
    {Value: value}
  ]},
  UI.FieldGroup #Administration: {Data: [
    {Value: operatingCompany_code},
    {Value: purchasingGroup},
    {Value: createdBy},
    {Value: createdOn},
    {Value: savedAt}
  ]},
  UI.FieldGroup #Qualification: {
    Label: '{i18n>DeterminedByRule}',
    Data : [
      {
        Value                    : status_code,
        Criticality              : criticality,
        CriticalityRepresentation: #WithIcon
      },
      {
        Value        : reasonText,
        ![@UI.Hidden]: (reasonText is null)
      },
      {Value: ruleVersion},
      {Value: checkedAt},
      {
        Value: supplier.qualificationStatus_code,
        Label: '{i18n>ExistingQualificationStatus}'
      }
    ]
  }
);
