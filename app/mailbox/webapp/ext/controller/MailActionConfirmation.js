// Footer actions "Approve and Send" and "Route" of the message page (D-058). Both open the action
// confirmation of ws.reuse: the service prepares the send or the routing and sends nothing; the
// confirmation shows recipient, object, acting person, the exact text and its effect, with Confirm,
// Edit and Cancel; only Confirm executes approveAndSend or route with the ID of the preparation and
// the text as it is in the dialog (UI-CNV-03 to UI-CNV-05). Cancel and Escape discard it.
sap.ui.define(["sap/m/MessageToast", "ws/reuse/ActionConfirmation"], function (MessageToast, ActionConfirmation) {
  "use strict";

  /** Calls an unbound action of the service and returns its value */
  async function call(model, name, parameters) {
    const operation = model.bindContext("/" + name + "(...)");
    Object.entries(parameters).forEach(([key, value]) => operation.setParameter(key, value));
    await operation.invoke();
    return operation.getBoundContext().getProperty("value");
  }

  /**
   * Opens the confirmation for a bound preparation of the message
   * @param {sap.fe.core.ExtensionAPI} api the extension API of the object page
   * @param {sap.ui.model.odata.v4.Context} context the message
   * @param {string} prepare name of the bound action that prepares
   * @param {function(sap.ui.model.odata.v4.ODataModel, string, string): Promise<string>} execute
   */
  function confirm(api, context, prepare, execute) {
    const model = context.getModel();
    // The dialog belongs to the page: its models (i18n, reuse) and its lifetime
    const owner = {
      getId: () => "mailbox-" + prepare,
      addDependent: (dialog) => api.addDependent(dialog)
    };
    return ActionConfirmation.open({
      owner,
      model,
      prepare: async function () {
        const operation = model.bindContext("InquiryService." + prepare + "(...)", context);
        await operation.invoke();
        return operation.getBoundContext().getObject();
      },
      execute: (id, content) => execute(model, id, content),
      done: function (result) {
        MessageToast.show(result);
        // The state, the draft, the routing and the history follow the result
        context.refresh();
      }
    });
  }

  return {
    onApproveAndSend: function (context) {
      return confirm(this, context, "prepareSend", (model, action, text) => call(model, "approveAndSend", { action, text }));
    },

    onRoute: function (context) {
      return confirm(this, context, "prepareRoute", (model, action, summary) => call(model, "route", { action, summary }));
    }
  };
});
