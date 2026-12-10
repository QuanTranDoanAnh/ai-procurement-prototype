// Ask about Procurement Data (simulated), slice S14. Loads the suggested questions, asks the service
// (action ask) and shows each answer with the records it is based on. A record opens in its own app
// through the navigation service of the launchpad. The app only reads; nothing is stored.
sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel"], function (Controller, JSONModel) {
  "use strict";

  return Controller.extend("ws.assistant.controller.Main", {
    onInit: function () {
      this.state = new JSONModel({ suggestions: [], turns: [], busy: false, question: "" });
      this.getView().setModel(this.state, "view");
      this.loadSuggestions();
    },

    loadSuggestions: async function () {
      const binding = this.getOwnerComponent().getModel().bindContext("/suggestions()");
      const result = await binding.requestObject();
      this.state.setProperty("/suggestions", result?.value ?? []);
    },

    onSuggestion: function (event) {
      const suggestion = event.getSource().getBindingContext("view").getObject();
      this.ask(suggestion.text, suggestion.id);
    },

    onAsk: function () {
      const question = String(this.state.getProperty("/question") ?? "").trim();
      if (!question) return;
      this.state.setProperty("/question", "");
      this.ask(question, null);
    },

    ask: async function (question, suggestion) {
      const turns = this.state.getProperty("/turns");
      // Earlier questions and answers of this screen, so that the model can follow up
      const history = JSON.stringify(turns.filter((t) => !t.unsupported).map((t) => ({ question: t.question, answer: t.text })));
      const operation = this.getOwnerComponent().getModel().bindContext("/ask(...)");
      operation.setParameter("question", question);
      operation.setParameter("suggestion", suggestion);
      operation.setParameter("history", history);
      this.state.setProperty("/busy", true);
      try {
        await operation.execute();
        const answer = operation.getBoundContext().getObject();
        this.state.setProperty("/turns", turns.concat([answer]));
      } catch (e) {
        // The OData model reports the error in the message model of the app
      } finally {
        this.state.setProperty("/busy", false);
      }
    },

    onOpenRecord: function (event) {
      const record = event.getSource().getBindingContext("view").getObject();
      sap.ui.require(["sap/ushell/Container"], async function (Container) {
        const navigation = await Container.getServiceAsync("Navigation");
        navigation.navigate({ target: { shellHash: record.target } });
      });
    }
  });
});
