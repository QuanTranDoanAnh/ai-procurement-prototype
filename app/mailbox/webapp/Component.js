sap.ui.define(
    ["sap/fe/core/AppComponent"],
    function (Component) {
        "use strict";

        return Component.extend("ws.mailbox.Component", {
            metadata: {
                manifest: "json"
            },

            /**
             * The mailbox shares no cards with Microsoft Teams or the collaboration manager: the
             * prototype connects to no channel and imitates no Microsoft product (PF-16). Without this,
             * the full-width object page requests the design-time card module sap.cards.ap, which the
             * pinned SAPUI5 build does not contain (D-062).
             * @returns {boolean} false
             */
            isCollaborationManagerServiceEnabled: function () {
                return false;
            }
        });
    }
);
