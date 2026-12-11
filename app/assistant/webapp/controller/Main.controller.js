// Ask about Procurement Data (simulated), slice S14. Loads the suggested questions, asks the service
// (action ask) and shows each answer with the records it is based on. A record opens in its own app
// through the navigation service of the launchpad. Nothing of the conversation is stored.
// From S15 (D-069) an instruction may return actions the agent prepared; each opens the existing
// action confirmation (AssistantActionConfirmation), and only the person's Confirm executes it.
sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "./AssistantActionConfirmation"], function (Controller, JSONModel, AssistantActionConfirmation) {
  "use strict";

  return Controller.extend("ws.assistant.controller.Main", {
    onInit: function () {
      this.state = new JSONModel({ questions: [], instructions: [], turns: [], busy: false, question: "" });
      this.getView().setModel(this.state, "view");
      this.loadSuggestions();
    },

    loadSuggestions: async function () {
      const binding = this.getOwnerComponent().getModel().bindContext("/suggestions()");
      const result = await binding.requestObject();
      const all = result?.value ?? [];
      this.state.setProperty("/questions", all.filter((s) => s.type !== "INSTRUCTION"));
      this.state.setProperty("/instructions", all.filter((s) => s.type === "INSTRUCTION"));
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
        const answer = Object.assign({}, operation.getBoundContext().getObject());
        // Each prepared action waits for the person; the record after Confirm is added later
        answer.actions = (answer.actions ?? []).map((a) => Object.assign({}, a, { state: "OPEN", resultText: "", record: [] }));
        answer.openActions = answer.actions.length;
        this.state.setProperty("/turns", turns.concat([answer]));
      } catch (e) {
        // The OData model reports the error in the message model of the app
      } finally {
        this.state.setProperty("/busy", false);
      }
    },

    /** Opens the action confirmation of one prepared action, with the model of the service that prepared it */
    onReviewAction: function (event) {
      const button = event.getSource();
      const context = button.getBindingContext("view");
      const action = context.getObject();
      const path = context.getPath();
      const turnPath = path.replace(/\/actions\/\d+$/, "");
      const component = this.getOwnerComponent();
      const finish = (state, resultText) => {
        this.state.setProperty(path + "/state", state);
        this.state.setProperty(path + "/resultText", resultText);
        this.state.setProperty(turnPath + "/openActions", Math.max(0, this.state.getProperty(turnPath + "/openActions") - 1));
      };
      return AssistantActionConfirmation.open({
        owner: button,
        model: component.getModel(action.service),
        action,
        done: async (result) => {
          const i18n = this.getView().getModel("i18n").getResourceBundle();
          finish("CONFIRMED", action.kind === "EXCEPTION" ? i18n.getText("requestSent", [result]) : result);
          // The records as their services store them now, with their status: a record the action
          // created below the item (only an exception request creates one), and the record the
          // answer listed, read again, so that the conversation shows one state per record
          const read = (kind, key) =>
            component.getModel().bindContext("/record(kind='" + kind + "',key='" + encodeURIComponent(key) + "')").requestObject().catch(() => null);
          if (action.kind === "EXCEPTION") {
            const request = await read("REQUEST", result);
            if (request?.title) this.state.setProperty(path + "/record", [request]);
          }
          const object = action.kind === "EXCEPTION" ? await read("REQUIREMENT", action.recordKey) : await read("MESSAGE", action.recordKey);
          if (object?.title) {
            const records = this.state.getProperty(turnPath + "/records").map((r) => (r.target === object.target ? object : r));
            this.state.setProperty(turnPath + "/records", records);
          }
        },
        cancelled: () => finish("DISCARDED", "")
      });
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
