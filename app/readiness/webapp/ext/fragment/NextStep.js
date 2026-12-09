// Handlers of the section "Next Step" of the requirement detail (D-049): opening the supplier in SAP
// Ariba SLP (simulated) and requesting an exception, two ways of equal weight.
sap.ui.define(["sap/ushell/Container", "sap/m/MessageToast", "ws/reuse/ActionConfirmation"], function (Container, MessageToast, ActionConfirmation) {
  "use strict";

  const i18n = (control, key, args) => control.getModel("i18n").getResourceBundle().getText(key, args);

  return {
    /** Opens the supplier in the app SAP Ariba SLP (simulated) through the launchpad */
    onOpenInSlp: async function (event) {
      // The button is enabled only once the requirement is bound (S12: a press while the detail
      // column was being bound found no context)
      const supplierNumber = event.getSource().getBindingContext()?.getProperty("supplierNumber");
      if (!supplierNumber) return;
      const navigation = await Container.getServiceAsync("Navigation");
      await navigation.navigate({ target: { semanticObject: "SlpSupplier", action: "display" }, params: { supplierNumber } });
    },

    /** Prepares the exception request and shows it in the action confirmation */
    onRequestException: function (event) {
      const source = event.getSource();
      const context = source.getBindingContext();
      const model = context.getModel();
      return ActionConfirmation.open({
        owner: source,
        model,
        prepare: async function () {
          const operation = model.bindContext("ReadinessService.prepareExceptionRequest(...)", context);
          await operation.invoke();
          return operation.getBoundContext().getObject();
        },
        done: function (requestNumber) {
          MessageToast.show(i18n(source, "requestSent", [requestNumber]));
          // The requirement, the requirement table and the status of the product group follow the
          // new request (absolute paths start with the entity container, as the API requires)
          const container = "/ReadinessService.EntityContainer/SupplierScopes";
          context.requestSideEffects([
            "*",
            "lastRequest",
            "requests",
            container,
            container + "/productGroups",
            container + "/requirements"
          ]);
        }
      });
    }
  };
});
