// Action confirmation in a dialog (ws.reuse.fragments.ActionConfirmationDialog). A prepared action,
// such as an exception request, is executed only here, after the user pressed Confirm (UI-CNV-05).
// Cancel, Escape and closing the dialog discard the preparation: nothing is created or sent.
sap.ui.define(["sap/ui/core/Fragment", "sap/ui/model/json/JSONModel", "sap/m/MessageBox"], function (Fragment, JSONModel, MessageBox) {
  "use strict";

  /** Calls the unbound service action confirmAction with the text as it is in the dialog. */
  async function confirmAction(model, actionId, justification) {
    const operation = model.bindContext("/confirmAction(...)");
    operation.setParameter("action", actionId);
    operation.setParameter("justification", justification);
    await operation.invoke();
    return operation.getBoundContext().getProperty("value");
  }

  async function cancelAction(model, actionId) {
    const operation = model.bindContext("/cancelAction(...)");
    operation.setParameter("action", actionId);
    await operation.invoke();
  }

  return {
    /**
     * Opens the dialog in its working state, fills it with the prepared action and waits for the user.
     * @param {object} options
     * @param {sap.ui.core.Control} options.owner the control the dialog belongs to (models, lifetime)
     * @param {sap.ui.model.odata.v4.ODataModel} options.model the service model
     * @param {function(): Promise<object>} options.prepare prepares the action and returns what the dialog shows
     * @param {function(string): void} options.done called with the result after the action was confirmed
     * @param {function(string, string): Promise<string>} [options.execute] executes the confirmed action
     *   with its ID and content; by default the unbound service action confirmAction
     * @param {function(): void} [options.cancelled] called after the preparation was discarded with
     *   Cancel or Escape (S15: the conversation says that nothing was done)
     */
    open: async function (options) {
      const card = new JSONModel({ busy: true, action: { aiGenerated: false } });
      let finished = false;
      let dialog;
      const action = () => card.getProperty("/action");
      const close = () => {
        finished = true;
        dialog.close();
      };
      const handler = {
        onEdit: function () {
          card.setProperty("/action/editing", true);
        },
        onCancel: async function () {
          card.setProperty("/busy", true);
          try {
            if (action().id) await cancelAction(options.model, action().id);
          } finally {
            close();
            if (options.cancelled) options.cancelled();
          }
        },
        onConfirm: async function () {
          card.setProperty("/busy", true);
          try {
            // The caller may name the operation that executes the action (D-058); by default the
            // unbound action confirmAction of the service
            const result = options.execute
              ? await options.execute(action().id, action().content)
              : await confirmAction(options.model, action().id, action().content);
            close();
            options.done(result);
          } catch (error) {
            card.setProperty("/busy", false);
            MessageBox.warning(error.message);
          }
        },
        onAfterClose: function () {
          // Closed with Escape: the preparation is discarded as with Cancel
          if (!finished && action().id) {
            cancelAction(options.model, action().id).catch(() => undefined);
            if (options.cancelled) options.cancelled();
          }
          dialog.destroy();
        }
      };
      dialog = await Fragment.load({ id: options.owner.getId() + "-confirm", name: "ws.reuse.fragments.ActionConfirmationDialog", controller: handler });
      dialog.setModel(card, "msg");
      options.owner.addDependent(dialog);
      dialog.open();
      try {
        const prepared = await options.prepare();
        // Without a prepared draft the text is empty and is entered at once (architecture 5)
        card.setProperty("/action", Object.assign({}, prepared, { editing: !prepared.content }));
        card.setProperty("/busy", false);
      } catch (error) {
        close();
        MessageBox.warning(error.message);
      }
    }
  };
});
