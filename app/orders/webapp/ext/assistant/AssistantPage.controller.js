// SPIKE D-006: controller of the assistant pane (custom page of SAP Fiori elements).
sap.ui.define(["sap/fe/core/PageController"], function (PageController) {
  "use strict";

  return PageController.extend("ws.orders.ext.assistant.AssistantPage", {
    // Collapse: back to the order alone (two columns)
    onCollapse: function () {
      const path = this.getView().getBindingContext().getPath();
      const key = path.slice(path.indexOf("(") + 1, path.lastIndexOf(")"));
      this.routing.navigateToRoute("PurchaseOrderPage", { key: key });
    }
  });
});
