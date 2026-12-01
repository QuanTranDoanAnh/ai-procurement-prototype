// Warning above the content of the purchase order (decision D-023). It shows the text the service
// computes from the readiness check (warningText) in the message strip of the object page, through
// the public ExtensionAPI of SAP Fiori elements. The text changes with the side effects of the
// items, so the warning follows a recalculation in the draft.
sap.ui.define(["sap/ui/core/mvc/ControllerExtension", "sap/ui/core/message/Message", "sap/ui/core/message/MessageType", "sap/ui/core/EventBus"], function (
  ControllerExtension,
  Message,
  MessageType,
  EventBus
) {
  "use strict";

  return ControllerExtension.extend("ws.orders.ext.controller.OrderPage", {
    override: {
      routing: {
        onAfterBinding: function (context) {
          this.bindWarning(context);
        }
      },
      onInit: function () {
        EventBus.getInstance().subscribe("ws.orders", "readinessChanged", this.onReadinessChanged, this);
      },
      onExit: function () {
        EventBus.getInstance().unsubscribe("ws.orders", "readinessChanged", this.onReadinessChanged, this);
        this.releaseWarning();
      }
    },

    // After the assistant created an exception request: refresh the order (readiness section,
    // warning) without a reload by the user (S2, step A7)
    onReadinessChanged: function () {
      return this.base.getExtensionAPI().refresh();
    },

    // Opens the assistant pane in the end column of the flexible column layout (D-006)
    openAssistant: function () {
      const path = this.base.getExtensionAPI().getBindingContext().getPath();
      const key = path.slice(path.indexOf("(") + 1, path.lastIndexOf(")"));
      this.base.getExtensionAPI().routing.navigateToRoute("AssistantPage", { key: key });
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
