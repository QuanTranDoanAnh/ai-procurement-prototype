// Ask about Procurement Data (simulated), slice S14 (DEV-002): one conversation screen of standard
// SAP Fiori controls, beside the embedded controls of the other apps. It reads only.
sap.ui.define(["sap/ui/core/UIComponent"], function (UIComponent) {
  "use strict";

  return UIComponent.extend("ws.assistant.Component", {
    metadata: {
      manifest: "json",
      interfaces: ["sap.ui.core.IAsyncContentCreation"]
    }
  });
});
