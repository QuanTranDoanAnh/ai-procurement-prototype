using ReadinessService as service from '../readiness-service';

// App "Supplier Qualification Readiness": supplier list and readiness page (slice S6: default
// content; slice S7 adds the requirements, the source line and the requirement detail).
// "Product groups covered" is a count with a semantic state (D-037), never a status of the
// supplier as a whole. Statuses are rule results; no AI notice.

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
  country             @title: '{i18n>Country}';
  createdAt           @title: '{i18n>CreatedOn}';
  coverageText        @title: '{i18n>ProductGroupsCovered}'  @Core.Computed;
  coveredCount        @title: '{i18n>ProductGroupsCovered}'  @UI.Hidden;
  groupCount          @UI.Hidden;
  coverageCriticality @UI.Hidden;
  ruleVersion         @title: '{i18n>RuleVersion}';
  checkedAt           @title: '{i18n>CheckedAt}';
};

annotate service.SupplierScopes with @(
  UI.HeaderInfo         : {
    TypeName      : '{i18n>Supplier}',
    TypeNamePlural: '{i18n>Suppliers}',
    Title         : {Value: supplier.name},
    Description   : {Value: supplier_supplierNumber}
  },
  UI.SelectionFields    : [
    supplier_supplierNumber,
    operatingCompany_code,
    country,
    productGroups.productGroup_code,
    productGroups.status_code
  ],
  UI.PresentationVariant: {
    SortOrder     : [{Property: supplier_supplierNumber}],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem           : [
    {
      Value                : supplier_supplierNumber,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '18rem'}
    },
    {
      Value                : supplier.city,
      Label                : '{i18n>City}',
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: '10rem'}
    },
    {
      Value                : operatingCompany_code,
      ![@UI.Importance]    : #High,
      ![@HTML5.CssDefaults]: {width: '12rem'}
    },
    {
      Value                : country,
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: '6rem'}
    },
    {
      Value                    : coverageText,
      Criticality              : coverageCriticality,
      CriticalityRepresentation: #WithIcon,
      ![@UI.Importance]        : #High,
      ![@HTML5.CssDefaults]    : {width: '11rem'}
    },
    {
      Value                : supplier.qualificationStatus_code,
      Label                : '{i18n>ExistingQualificationStatusShort}',
      ![@UI.Importance]    : #Medium,
      ![@HTML5.CssDefaults]: {width: '12rem'}
    }
  ],
  UI.FieldGroup #HeaderScope: {Data: [
    {Value: operatingCompany_code},
    {Value: country}
  ]},
  UI.FieldGroup #HeaderCoverage: {Data: [{
    Value                    : coverageText,
    Criticality              : coverageCriticality,
    CriticalityRepresentation: #WithIcon
  }]},
  UI.FieldGroup #HeaderExisting: {Data: [{
    Value: supplier.qualificationStatus_code,
    Label: '{i18n>ExistingQualificationStatusShort}'
  }]},
  UI.HeaderFacets       : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderScope',
      Target: '@UI.FieldGroup#HeaderScope'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderCoverage',
      Target: '@UI.FieldGroup#HeaderCoverage'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'HeaderExisting',
      Target: '@UI.FieldGroup#HeaderExisting'
    }
  ],
  UI.Facets             : [
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'ProductGroups',
      Label : '{i18n>ProductGroups}',
      Target: 'productGroups/@UI.LineItem'
    },
    {
      $Type : 'UI.ReferenceFacet',
      ID    : 'History',
      Label : '{i18n>History}',
      Target: 'history/@UI.LineItem'
    }
  ]
);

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
  criticality  @UI.Hidden;
};

annotate service.ScopeProductGroups with @(UI.LineItem: [
  {
    Value            : productGroup_code,
    ![@UI.Importance]: #High
  },
  {
    Value                    : status_code,
    Criticality              : criticality,
    CriticalityRepresentation: #WithIcon,
    ![@UI.Importance]        : #High
  }
]);
