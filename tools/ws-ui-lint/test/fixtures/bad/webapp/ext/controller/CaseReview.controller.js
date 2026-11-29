sap.ui.define(["sap/ui/core/mvc/Controller", "sap/m/MessageToast", "sap/m/Button", "@ui5/webcomponents-ai/dist/Button"], function (Controller, MessageToast, Button) {
  "use strict";
  return Controller.extend("ws.review.ext.controller.CaseReview", {
    onSave: function (oDate) {
      MessageToast.show("Saved successfully");
      var oButton = new Button({ text: "Go ahead" });
      oButton.addStyleClass("myClass");
      fetch("https://api.ariba.com/v2/suppliers");
      document.getElementById("evidence").innerHTML = "<b>changed</b>";
      this.getOwnerComponent().getActionService().confirmAction(this._sReference);
      alert(oDate.toLocaleDateString());
    }
  });
});
