sap.ui.define(
    ["sap/fe/core/AppComponent"],
    function (Component) {
        "use strict";

        return Component.extend("ws.requisitions.Component", {
            metadata: {
                manifest: "json"
            },

            /**
             * The app shares no cards with Microsoft Teams or the collaboration manager: the prototype
             * connects to no channel and imitates no Microsoft product (PF-16). Without this, SAP Fiori
             * elements may request the design-time card module sap.cards.ap, which the pinned SAPUI5
             * build does not contain (D-062, D-075, DEF-014).
             * @returns {boolean} false
             */
            isCollaborationManagerServiceEnabled: function () {
                return false;
            }
        });
    }
);