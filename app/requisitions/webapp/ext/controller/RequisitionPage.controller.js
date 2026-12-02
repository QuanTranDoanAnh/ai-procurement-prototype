// Warning above the content of the requisition item (decisions D-023, D-041). It shows the text the
// service computes from the readiness check (warningText) in the message strip of the object page,
// through the public ExtensionAPI of SAP Fiori elements. The text follows the side effects of the
// item, so the warning changes when the check runs again in the draft.
sap.ui.define(["sap/ui/core/mvc/ControllerExtension", "sap/ui/core/message/Message", "sap/ui/core/message/MessageType"], function (
  ControllerExtension,
  Message,
  MessageType
) {
  "use strict";

  return ControllerExtension.extend("ws.requisitions.ext.controller.RequisitionPage", {
    override: {
      routing: {
        onAfterBinding: function (context) {
          this.bindWarning(context);
        }
      },
      onExit: function () {
        this.releaseWarning();
      }
    },

    releaseWarning: function () {
      if (this.warningBinding) {
        this.warningBinding.destroy();
        this.warningBinding = null;
      }
    },

    bindWarning: function (context) {
      const extensionAPI = this.base.getExtensionAPI();
      this.releaseWarning();
      extensionAPI.hideMessage();
      if (!context) {
        return;
      }
      const binding = context.getModel().bindProperty("warningText", context);
      binding.attachChange(function () {
        const text = binding.getValue();
        if (text) {
          extensionAPI.showMessages([new Message({ message: text, type: MessageType.Warning })]);
        } else {
          extensionAPI.hideMessage();
        }
      });
      binding.initialize();
      this.warningBinding = binding;
    }
  });
});
