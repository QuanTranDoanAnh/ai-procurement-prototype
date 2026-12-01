// Handler of the action confirmation card (ws.reuse.fragments.ActionConfirmation). A prepared
// exception request is executed only here, after the user pressed Confirm (UI-CNV-05).
sap.ui.define(["sap/m/MessageBox"], function (MessageBox) {
  "use strict";

  /** Calls the service action confirmAction with the text that is on the card. */
  async function confirmAction(model, actionId, justification) {
    const operation = model.bindContext("/confirmAction(...)");
    operation.setParameter("action", actionId);
    operation.setParameter("justification", justification);
    await operation.invoke();
  }

  async function cancelAction(model, actionId) {
    const operation = model.bindContext("/cancelAction(...)");
    operation.setParameter("action", actionId);
    await operation.invoke();
  }

  /**
   * @param {object} options
   * @param {sap.ui.model.odata.v4.ODataModel} options.model the service model
   * @param {sap.ui.model.json.JSONModel} options.card the model of the card ("msg")
   * @param {function(Promise): Promise} options.run shows the working state while the promise runs
   * @param {function(): Promise} options.done called after the action was confirmed or cancelled
   */
  return function ActionConfirmation(options) {
    const action = () => options.card.getProperty("/action");
    const fail = (error) => MessageBox.error(error.message);

    this.onEdit = function () {
      options.card.setProperty("/action/editing", true);
    };

    this.onCancel = function () {
      options.run(cancelAction(options.model, action().id)).then(options.done, fail);
    };

    this.onConfirm = function () {
      options.run(confirmAction(options.model, action().id, action().content)).then(options.done, fail);
    };
  };
});
