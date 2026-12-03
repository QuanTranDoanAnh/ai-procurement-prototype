// Warning above the content of the requisition item (decisions D-023, D-041). It shows the text the
// service computes from the readiness check (warningText) in the message strip of the object page,
// through the public ExtensionAPI of SAP Fiori elements. The text follows the side effects of the
// item, so the warning changes when the check runs again in the draft.
// It also handles the header actions "Open Readiness View" and "Request Exception" (D-052).
sap.ui.define([
  "sap/ui/core/mvc/ControllerExtension",
  "sap/ui/core/message/Message",
  "sap/ui/core/message/MessageType",
  "sap/ushell/Container",
  "sap/m/MessageBox"
], function (ControllerExtension, Message, MessageType, Container, MessageBox) {
  "use strict";

  return ControllerExtension.extend("ws.requisitions.ext.controller.RequisitionPage", {
    override: {
      routing: {
        onAfterBinding: function (context) {
          this.bindWarning(context);
        }
      },
      // When the draft opens after Edit, SAP Fiori elements clears the messages of the page after
      // binding it; the warning is shown again once the page is ready (S9 visual review)
      onPageReady: function () {
        this.showWarning();
      },
      onExit: function () {
        this.releaseWarning();
      }
    },

    showWarning: function () {
      const extensionAPI = this.base.getExtensionAPI();
      const text = this.warningBinding?.getValue();
      if (text) {
        extensionAPI.showMessages([new Message({ message: text, type: MessageType.Warning })]);
      } else {
        extensionAPI.hideMessage();
      }
    },

    releaseWarning: function () {
      if (this.warningBinding) {
        this.warningBinding.destroy();
        this.warningBinding = null;
      }
    },

    /**
     * Asks the service where the item leads in the readiness view (D-052). The service creates the
     * scope or adds the product group if they do not exist yet, so the link is never dead.
     */
    readinessTarget: async function (forException) {
      const context = this.base.getExtensionAPI().getBindingContext();
      const operation = context.getModel().bindContext("ReadinessService.readinessTarget(...)", context);
      operation.setParameter("forException", forException);
      await operation.invoke();
      return operation.getBoundContext().getObject();
    },

    navigate: async function (target) {
      const navigation = await Container.getServiceAsync("Navigation");
      await navigation.navigate({ target: target });
    },

    /** "Open Readiness View": the page of the supplier for the operating company, by intent */
    onOpenReadiness: async function () {
      try {
        const target = await this.readinessTarget(false);
        await this.navigate({ shellHash: "SupplierReadiness-display?ID=" + encodeURIComponent(target.scope) });
      } catch (error) {
        MessageBox.warning(error.message);
      }
    },

    /** "Request Exception": the requirement in the readiness view, where the request is made (S9) */
    onRequestException: async function () {
      try {
        const target = await this.readinessTarget(true);
        const scope = "'" + target.scope + "'";
        const route =
          "SupplierScopes(" + scope + ")/requirements(scope_ID=" + scope + ",productGroup_code='" + target.productGroup + "',requirement_code='" + target.requirement + "')";
        await this.navigate({ shellHash: "SupplierReadiness-display&/" + route });
      } catch (error) {
        MessageBox.warning(error.message);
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
      this.warningBinding = binding;
      binding.attachChange(this.showWarning.bind(this));
      binding.initialize();
    }
  });
});
