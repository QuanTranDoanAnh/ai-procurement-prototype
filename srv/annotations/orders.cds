using ReadinessService as service from '../readiness-service';

// Default content of the app "Purchase Orders (simulated)". Columns, filters and the
// content of the order page are built in slice S1.

annotate service.PurchaseOrders with {
  orderNumber     @title: '{i18n>OrderNumber}';
  supplier        @title: '{i18n>Supplier}'  @Common: {
    Text           : supplier.name,
    TextArrangement: #TextFirst
  };
  purchasingGroup @title: '{i18n>PurchasingGroup}';
  orderDate       @title: '{i18n>OrderDate}';
  netValue        @title: '{i18n>NetValue}'  @Measures.ISOCurrency: currency_code;
  createdBy       @title: '{i18n>CreatedBy}';
  savedAt         @title: '{i18n>SavedAt}';
};

annotate service.PurchaseOrders with @(
  UI.HeaderInfo: {
    TypeName      : '{i18n>PurchaseOrder}',
    TypeNamePlural: '{i18n>PurchaseOrders}',
    Title         : {Value: orderNumber},
    Description   : {Value: supplier.name}
  },
  UI.PresentationVariant: {
    SortOrder     : [{
      Property  : orderDate,
      Descending: true
    }],
    Visualizations: ['@UI.LineItem']
  },
  UI.LineItem  : [
    {Value: orderNumber},
    {
      Value               : supplier_supplierNumber,
      @HTML5.CssDefaults: {width: '24rem'}
    },
    {
      Value               : orderDate,
      @HTML5.CssDefaults: {width: '9rem'}
    },
    {Value: netValue},
    {Value: createdBy}
  ],
  UI.Facets    : [{
    $Type : 'UI.ReferenceFacet',
    ID    : 'GeneralData',
    Label : '{i18n>GeneralData}',
    Target: '@UI.FieldGroup#GeneralData'
  }],
  UI.FieldGroup #GeneralData: {Data: [
    {Value: orderNumber},
    {Value: supplier_supplierNumber},
    {Value: purchasingGroup},
    {Value: orderDate},
    {Value: netValue},
    {Value: createdBy}
  ]}
);

annotate service.Suppliers with {
  supplierNumber @title: '{i18n>SupplierNumber}'  @Common.Text: name;
  name           @title: '{i18n>SupplierName}';
};
