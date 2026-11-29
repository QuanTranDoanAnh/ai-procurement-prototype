annotate ReviewService.Cases with @(UI.LineItem: [
  { Value: supplierName, Label: '{i18n>supplier}' },
  { Value: status, Criticality: statusCriticality }
]) {
  supplierName @title: '{i18n>supplier}';
};
// eslint-disable-next-line ws-ui/cds-no-hardcoded-label -- DEV-003 technical field, not shown
annotate ReviewService.Cases with { technicalKey @title: 'Technical Key'; };
