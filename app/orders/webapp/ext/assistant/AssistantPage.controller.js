// Assistant pane of the purchase order (decision D-006). Shows the stored conversation of the
// signed-in user for this order, sends prompts to the service action "ask" and renders the
// answers with the shared fragments of the library ws.reuse.
sap.ui.define(
  [
    "sap/fe/core/PageController",
    "sap/ui/core/Fragment",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/resource/ResourceModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/core/format/DateFormat",
    "sap/m/MessageBox",
    "ws/orders/ext/assistant/ActionConfirmation",
  ],
  function (PageController, Fragment, EventBus, JSONModel, ResourceModel, Filter, FilterOperator, Sorter, DateFormat, MessageBox, ActionConfirmation) {
    "use strict";

    const FRAGMENTS = {
      user: "ws.reuse.fragments.UserMessage",
      none: "ws.reuse.fragments.PlainAnswer",
      insight: "ws.reuse.fragments.InsightCard",
      alert: "ws.reuse.fragments.AlertCard",
      result: "ws.reuse.fragments.ResultCard",
      action: "ws.reuse.fragments.ActionConfirmation",
    };
    const EXPAND = "preparedAction($expand=requirement,recipientFunction,order($select=orderNumber,supplier_supplierNumber;$expand=supplier,productGroup))";

    return PageController.extend("ws.orders.ext.assistant.AssistantPage", {
      onInit: function () {
        PageController.prototype.onInit.apply(this, arguments);
        this.getView().setModel(new ResourceModel({ bundleName: "ws.reuse.i18n.i18n" }), "reuse");
        this.getView().setModel(new JSONModel({ promptsVisible: true }), "pane");
        this.timeFormat = DateFormat.getDateTimeInstance({ style: "medium" });
        this.rendered = 0;
        this.getView().attachModelContextChange(this.onContextChange, this);
      },

      i18n: function (key, args) {
        return this.getView().getModel("i18n").getResourceBundle().getText(key, args);
      },

      onContextChange: function () {
        const context = this.getView().getBindingContext();
        if (!context || context === this.context) {
          return;
        }
        this.context = context;
        context.requestObject("orderNumber").then((orderNumber) => {
          this.orderNumber = orderNumber;
          return this.loadConversation(true);
        });
      },

      /** Reads the conversation of this order and shows the messages not shown yet. */
      loadConversation: async function (fromStart) {
        const box = this.byId("assistantMessages");
        if (fromStart) {
          box.getItems().slice(1).forEach((item) => item.destroy());
          this.rendered = 0;
          this.loads = (this.loads ?? 0) + 1;
        }
        const load = this.loads;
        const list = this.getView()
          .getModel()
          .bindList("/AssistantMessages", undefined, [new Sorter("time")], [new Filter("order_orderNumber", FilterOperator.EQ, this.orderNumber)], {
            $expand: EXPAND,
          });
        const contexts = await list.requestContexts(0, 500);
        const messages = contexts.map((c) => c.getObject());
        list.destroy();
        if (load !== this.loads) {
          return; // a newer load for another order started
        }
        this.validity = this.validity ?? (await this.requestValidity());
        const added = [];
        for (const message of messages.slice(this.rendered)) {
          added.push(await this.addMessage(message, this.rendered++));
        }
        // While a prepared action waits for Confirm, its buttons must be in view: the quick prompts
        // give way and the pane shows the end of the card; other answers are shown from their start
        const last = messages.at(-1);
        const waiting = last?.cardType === "action" && last.preparedAction?.state === "prepared";
        this.getView().getModel("pane").setProperty("/promptsVisible", !waiting);
        if (waiting) {
          this.scrollToEnd();
        } else {
          this.scrollTo(added.at(-1));
        }
      },

      requestValidity: function () {
        return this.getView().getModel().bindContext("/ExceptionValidities('THIS_ORDER')").requestObject("name");
      },

      addMessage: async function (message, index) {
        const type = message.role === "user" ? "user" : message.cardType || "none";
        const card = new JSONModel(this.cardData(message));
        const controller = type === "action" ? this.actionHandler(card) : this;
        const control = await Fragment.load({
          id: this.getView().createId(`message${this.loads}_${index}`),
          name: FRAGMENTS[type] ?? FRAGMENTS.none,
          controller: controller,
        });
        control.setModel(card, "msg");
        this.byId("assistantMessages").addItem(control);
        return control;
      },

      cardData: function (message) {
        const time = message.time ? this.timeFormat.format(new Date(message.time)) : "";
        const data = {
          text: message.text,
          sourceLine: message.source ? `${message.source} · ${time}` : "",
          requirement: message.preparedAction?.requirement_code,
        };
        if (message.cardType === "result" && message.preparedAction) {
          data.objectLinkText = this.i18n("assistantShowRequirement", [message.preparedAction.requirement?.name]);
        }
        const action = message.preparedAction;
        if (message.cardType === "action" && action) {
          const order = action.order ?? {};
          data.action = {
            id: action.ID,
            name: this.i18n("actionRequestException"),
            system: this.i18n("actionRecipient", [action.recipientFunction?.name]),
            object: this.i18n("actionObject", [order.orderNumber, order.supplier?.name, order.supplier_supplierNumber, order.productGroup?.name, action.requirement?.name]),
            actor: action.actingPerson,
            content: action.justification,
            validity: this.validity,
            effect: action.effect,
            open: action.state === "prepared",
            editing: false,
            stateText: action.state === "confirmed" ? this.i18n("actionConfirmed") : action.state === "cancelled" ? this.i18n("actionCancelled") : "",
          };
        }
        return data;
      },

      actionHandler: function (card) {
        return new ActionConfirmation({
          model: this.getView().getModel(),
          card: card,
          run: (promise) => this.working(promise),
          done: () => {
            EventBus.getInstance().publish("ws.orders", "readinessChanged", { orderNumber: this.orderNumber });
            return this.loadConversation(true);
          },
        });
      },

      /** Shows the working state while the service prepares the answer (PF-17). */
      working: async function (promise) {
        const indicator = this.byId("assistantWorking");
        indicator.setVisible(true);
        this.scrollToEnd();
        try {
          return await promise;
        } finally {
          indicator.setVisible(false);
        }
      },

      ask: async function (text) {
        if (!text || !this.orderNumber) {
          return;
        }
        this.byId("promptInput").setValue("");
        await this.addMessage({ role: "user", text: text }, this.rendered++);
        const operation = this.getView().getModel().bindContext("/ask(...)");
        operation.setParameter("order", this.orderNumber);
        operation.setParameter("text", text);
        try {
          await this.working(operation.invoke());
          this.rendered--; // the stored user message replaces the one shown at once
          this.byId("assistantMessages").getItems().at(-1).destroy();
          await this.loadConversation(false);
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onSend: function () {
        this.ask(this.byId("promptInput").getValue().trim());
      },

      onQuickPrompt: function (event) {
        this.ask(event.getParameter("listItem").getTitle());
      },

      /** Shows the start of the newest answer, so that a long card is read from its title (PF-14). */
      scrollTo: function (control) {
        const scroll = this.byId("assistantScroll");
        setTimeout(() => (control ? scroll.scrollToElement(control, 200) : scroll.scrollTo(0, 100000, 200)), 0);
      },

      scrollToEnd: function () {
        const scroll = this.byId("assistantScroll");
        setTimeout(() => scroll.scrollTo(0, 100000, 200), 0);
      },

      /** Link of a result card: the requirement in the detail column. */
      onShowObject: function (event) {
        const requirement = event.getSource().getModel("msg").getProperty("/requirement");
        const key = `orderNumber='${this.orderNumber}',IsActiveEntity=true`;
        const key2 = `order_orderNumber='${this.orderNumber}',requirement_code='${requirement}',IsActiveEntity=true`;
        this.routing.navigateToRoute("RequirementResultPage", { key: key, key2: key2 });
      },

      // Collapse: back to the order alone (two columns)
      onCollapse: function () {
        const path = this.getView().getBindingContext().getPath();
        const key = path.slice(path.indexOf("(") + 1, path.lastIndexOf(")"));
        this.routing.navigateToRoute("PurchaseOrderPage", { key: key });
      },
    });
  },
);
