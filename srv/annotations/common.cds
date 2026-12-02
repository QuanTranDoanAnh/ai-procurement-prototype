using ReadinessService as service from '../readiness-service';

// Labels and texts that the apps share: master data, code lists and the history.

annotate service.Suppliers with {
  supplierNumber      @title: '{i18n>SupplierNumber}'  @Common.Text: name;
  name                @title: '{i18n>SupplierName}';
  city                @title: '{i18n>City}';
  country             @title: '{i18n>Country}';
  qualificationStatus @title: '{i18n>ExistingQualificationStatus}'  @Common: {
    Text           : qualificationStatus.name,
    TextArrangement: #TextOnly
  };
};

annotate service.ProductGroups with {
  code @title: '{i18n>ProductGroup}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  name @title: '{i18n>Name}';
};

annotate service.OperatingCompanies with {
  code @title: '{i18n>OperatingCompany}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  name @title: '{i18n>Name}';
};

annotate service.QualificationStatuses with {
  code @title: '{i18n>Status}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  name @title: '{i18n>Name}';
};

annotate service.ItemKinds with {
  code @title: '{i18n>ItemKind}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
  name @title: '{i18n>Name}';
};

annotate service.SupplierStatuses with {
  code @title: '{i18n>ExistingQualificationStatus}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.Requirements with {
  code @title: '{i18n>Requirement}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

annotate service.HistoryEvents with {
  code @title: '{i18n>Event}'  @Common.Text: name  @Common.TextArrangement: #TextOnly;
};

// ---------------------------------------------------------------------------
// History: a read-only list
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
    {
      Value            : time,
      ![@UI.Importance]: #High
    },
    {
      Value            : event_code,
      ![@UI.Importance]: #High
    },
    {
      Value            : person,
      ![@UI.Importance]: #Medium
    },
    {
      Value            : detailText,
      ![@UI.Importance]: #High
    }
  ]
);
