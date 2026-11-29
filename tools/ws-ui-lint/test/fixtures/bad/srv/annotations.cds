annotate ReviewService.Cases with @(UI.LineItem: [
  { Value: supplierName, Label: 'Supplier' },
  { Value: status, Criticality: statusCriticality, CriticalityRepresentation: #WithoutIcon }
]) {
  supplierName @title: 'Supplier Name';
};
