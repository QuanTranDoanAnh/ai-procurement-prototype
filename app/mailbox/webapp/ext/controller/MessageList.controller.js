// AI notice of the message list (Q-008, option 2; UI-AI-01). Topic and responsibility in the list
// are a classification by the agent, so the list says so in the message strip above the table,
// through the public ExtensionAPI of SAP Fiori elements (setCustomMessage). The note on the
// message page shows the phrases each classification comes from (UI-AI-02).
//
// onPageReady is a private extension of the list report controller in SAPUI5 1.136.24. A message
// set before the table has its first data is kept in the message model but not always shown in
// the strip (checked in the browser), so it is set once the rows of the table have been received.
sap.ui.define(["sap/ui/core/mvc/ControllerExtension", "sap/ui/core/message/MessageType"], function (ControllerExtension, MessageType) {
  "use strict";

  return ControllerExtension.extend("ws.mailbox.ext.controller.MessageList", {
    override: {
      onAfterRendering: function () {
        if (this.noticeSet) return;
        const table = this.base.byId("fe::table::InquiryMessages::LineItem");
        if (!table) return;
        this.noticeSet = true;
        const show = () => {
          const bundle = this.base.getAppComponent().getModel("i18n").getResourceBundle();
          this.base.getExtensionAPI().setCustomMessage({ message: bundle.getText("listAiNotice"), type: MessageType.Information });
        };
        // The table is bound after the first rendering (event "bindingUpdated", as SAP Fiori
        // elements waits for it itself); the message follows the first rows
        const afterRows = () => {
          const rows = table.getRowBinding();
          if (rows.isLengthFinal()) show();
          else rows.attachEventOnce("dataReceived", show);
        };
        if (table.getRowBinding()) afterRows();
        else table.attachEventOnce("bindingUpdated", afterRows);
      }
    }
  });
});
