using SlpService as service from '../slp-service';

// App "SAP Ariba SLP (simulated)": a stand-in that lets the demo move on (slice S7, D-045). A list
// report and an object page with SAP Fiori controls; it does not imitate SAP Ariba (PF-16). Every
// title says "(simulated)".

annotate service.SlpSuppliers with {
  supplierNumber      @title: '{i18n>SupplierNumber}';
  name                @title: '{i18n>SupplierName}';
  city                @title: '{i18n>City}';
  country             @title: '{i18n>Country}';
  qualificationStatus @title: '{i18n>ExistingStatus}'  @Common: {
    Text           : qualificationStatus.name,
    TextArrangement: #TextOnly
  };
};

annotate service.SlpSuppliers with @(
  UI.HeaderInfo         : {
    TypeName      : '{i18n>SlpSupplier}',
    TypeNamePlural: '{i18n>SlpSuppliers}',
    Title         : {Value: name},
    Description   : {Value: supplierNumber}
  },
  UI.SelectionFields    : [
    supplierNumber,
    name,
    city,
    country
  ],
  UI.PresentationVariant: {
    SortOrder     : [{Property: supplierNumber}],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem           : [
    {
      Value            : supplierNumber,
      ![@UI.Importance]: #High
    },
    {
      Value            : name,
      ![@UI.Importance]: #High
    },
    {
      Value            : city,
      ![@UI.Importance]: #High
    },
    {
      Value            : country,
      ![@UI.Importance]: #High
    }
  ],
  UI.FieldGroup #HeaderAddress: {Data: [
    {Value: city},
    {Value: country}
  ]},
  UI.HeaderFacets       : [{
    $Type : 'UI.ReferenceFacet',
    ID    : 'HeaderAddress',
    Target: '@UI.FieldGroup#HeaderAddress'
  }],
  UI.Facets             : [{
    $Type : 'UI.ReferenceFacet',
    ID    : 'Questionnaires',
    Label : '{i18n>Questionnaires}',
    Target: 'questionnaires/@UI.LineItem'
  }]
);

annotate service.SlpQuestionnaires with {
  supplier       @UI.Hidden;
  requirement    @title: '{i18n>Questionnaire}'  @Common: {
    Text           : requirement.name,
    TextArrangement: #TextOnly
  };
  kind           @title: '{i18n>Kind}'  @Common: {
    Text           : kind.name,
    TextArrangement: #TextOnly
  };
  owningFunction @title: '{i18n>Function}'  @Common: {
    Text           : owningFunction.name,
    TextArrangement: #TextOnly
  };
  state          @title: '{i18n>SlpStateSimulated}'  @Common: {
    Text           : state.name,
    TextArrangement: #TextOnly
  };
  stateSince     @title: '{i18n>Since}';
  validTo        @title: '{i18n>ValidTo}';
  canSend        @UI.Hidden;
  canApprove     @UI.Hidden;
};

// Each simulated action changes one questionnaire and is offered only where it does something
annotate service.SlpQuestionnaires actions {
  sendQuestionnaire    @(
    Core.OperationAvailable: in.canSend,
    Common.SideEffects     : {TargetEntities: [in]}
  );
  approveQuestionnaire @(
    Core.OperationAvailable: in.canApprove,
    Common.SideEffects     : {TargetEntities: [in]}
  );
};

annotate service.SlpQuestionnaires with @(
  UI.PresentationVariant: {
    SortOrder     : [{Property: requirement_code}],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem           : [
    {
      $Type : 'UI.DataFieldForAction',
      Action: 'SlpService.sendQuestionnaire',
      Label : '{i18n>SendQuestionnaire}'
    },
    {
      $Type : 'UI.DataFieldForAction',
      Action: 'SlpService.approveQuestionnaire',
      Label : '{i18n>ApproveQuestionnaire}'
    },
    {
      Value            : requirement_code,
      ![@UI.Importance]: #High
    },
    {
      Value            : kind_code,
      ![@UI.Importance]: #Medium
    },
    {
      Value            : owningFunction_code,
      ![@UI.Importance]: #Medium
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
  ]
);

annotate service.Requirements with {
  code @title: '{i18n>Questionnaire}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.QuestionnaireStates with {
  code @title: '{i18n>SlpStateSimulated}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.RequirementKinds with {
  code @title: '{i18n>Kind}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.Functions with {
  code @title: '{i18n>Function}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.SupplierStatuses with {
  code @title: '{i18n>ExistingStatus}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};
