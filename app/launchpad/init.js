// Places the SAP Fiori launchpad shell into the page once SAPUI5 and the sandbox are initialised.
sap.ui.define(["sap/ushell/Container"], function (Container) {
  "use strict";
  Container.createRendererInternal("fiori2").then(function (renderer) {
    renderer.placeAt("content");
  });
});
