// Actions "Approve and Send" (under the draft) and "Route" (beside the proposed routing) of the
// message page (D-058). Both open the action confirmation of ws.reuse: the service prepares the send
// or the routing and sends nothing; the confirmation shows recipient, object, acting person, the
// exact text and its effect, with Confirm, Edit and Cancel; only Confirm executes approveAndSend or
// route with the ID of the preparation and the text as it is in the dialog (UI-CNV-03 to UI-CNV-05).
// Cancel and Escape discard it.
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
   * @param {sap.ui.core.Control} owner the button; the dialog takes its models and lifetime
   * @param {sap.ui.model.odata.v4.Context} context the message
   * @param {string} prepare name of the bound action that prepares
   * @param {function(sap.ui.model.odata.v4.ODataModel, string, string): Promise<string>} execute
   */
  function confirm(owner, context, prepare, execute) {
    const model = context.getModel();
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
    onApproveAndSend: function (event) {
      const button = event.getSource();
      return confirm(button, button.getBindingContext(), "prepareSend", (model, action, text) => call(model, "approveAndSend", { action, text }));
    },

    onRoute: function (event) {
      const button = event.getSource();
      return confirm(button, button.getBindingContext(), "prepareRoute", (model, action, summary) => call(model, "route", { action, summary }));
    }
  };
});
