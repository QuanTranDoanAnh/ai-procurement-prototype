sap.ui.define(["sap/ui/core/mvc/Controller", "sap/m/MessageToast"], function (Controller, MessageToast) {
  "use strict";
  return Controller.extend("ws.review.ext.controller.ActionConfirmation", {
    onConfirm: function () {
      var oBundle = this.getView().getModel("i18n").getResourceBundle();
      this.getOwnerComponent().getActionService().confirmAction(this._sReference).then(function () {
        MessageToast.show(oBundle.getText("actionDone"));
      });
      this.byId("panel").addStyleClass("sapUiSmallMargin wsConfirmed");
    }
  });
});
