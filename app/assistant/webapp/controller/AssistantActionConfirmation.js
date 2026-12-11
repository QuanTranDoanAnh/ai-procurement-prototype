// Action confirmation of an action the agent prepared (S15, D-069). The agent prepared the action
// with the prepare operation of its service; this opens the action confirmation of ws.reuse with what
// that operation returned: recipient, object, acting person, the exact text and its effect, with
// Confirm, Edit and Cancel (UI-CNV-03, UI-CNV-04). Only Confirm executes the action, with the existing
// operation of the same service and the text as it is in the dialog (UI-CNV-05): confirmAction for an
// exception request, approveAndSend for a reply, route for a routing. Cancel and Escape discard the
// preparation. One dialog confirms one action.
sap.ui.define(["ws/reuse/ActionConfirmation"], function (ActionConfirmation) {
  "use strict";

  /** Calls an unbound action of the service and returns its value */
  async function call(model, name, parameters) {
    const operation = model.bindContext("/" + name + "(...)");
    Object.entries(parameters).forEach(([key, value]) => operation.setParameter(key, value));
    await operation.invoke();
    return operation.getBoundContext().getProperty("value");
  }

  /** The operation that executes a confirmed action, by its kind */
  const EXECUTE = {
    EXCEPTION: (model, action, content) => call(model, "confirmAction", { action, justification: content }),
    SEND: (model, action, content) => call(model, "approveAndSend", { action, text: content }),
    ROUTE: (model, action, content) => call(model, "route", { action, summary: content })
  };

  return {
    /**
     * Opens the action confirmation for one prepared action
     * @param {object} options
     * @param {sap.ui.core.Control} options.owner the button; the dialog takes its models and lifetime
     * @param {sap.ui.model.odata.v4.ODataModel} options.model the model of the service that prepared it
     * @param {object} options.action the prepared action as the assistant service returned it
     * @param {function(string): void} options.done called with the result of the service
     * @param {function(): void} options.cancelled called after Cancel or Escape
     */
    open: function (options) {
      const action = options.action;
      return ActionConfirmation.open({
        owner: options.owner,
        model: options.model,
        // Prepared already by the agent through the service; the dialog shows it as returned
        prepare: async function () {
          return {
            id: action.id,
            name: action.name,
            system: action.system,
            object: action.object,
            actor: action.actor,
            content: action.content,
            contentLabel: action.contentLabel,
            aiGenerated: action.aiGenerated,
            sourceText: action.sourceText,
            effect: action.effect
          };
        },
        execute: (id, content) => EXECUTE[action.kind](options.model, id, content),
        done: options.done,
        cancelled: options.cancelled
      });
    }
  };
});
