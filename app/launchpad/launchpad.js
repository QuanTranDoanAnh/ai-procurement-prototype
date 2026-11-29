// Launchpad sandbox of the prototype. Loaded after the sandbox bootstrap and before SAPUI5.
// It reads the tile texts from the i18n files of the launchpad (English and German) and holds
// the sandbox boot task until the shell configuration with these texts is in place.
(function () {
  "use strict";

  function language() {
    const param = new URLSearchParams(window.location.search).get("sap-language");
    const lang = (param || "en").toLowerCase();
    return lang.startsWith("de") ? "de" : "en";
  }

  async function texts(lang) {
    const file = lang === "de" ? "i18n_de.properties" : "i18n.properties";
    const response = await fetch(`launchpad/i18n/${file}`);
    const result = {};
    for (const line of (await response.text()).split(/\r?\n/)) {
      const m = /^\s*([^#!=\s][^=]*?)\s*=\s*(.*)$/.exec(line);
      if (m) result[m[1]] = m[2];
    }
    return result;
  }

  function application(component, url) {
    return {
      additionalInformation: `SAPUI5.Component=${component}`,
      applicationType: "URL",
      url,
    };
  }

  function shellConfig(t) {
    const applications = {
      "PurchaseOrder-manage": application("ws.orders", "orders"),
    };
    return {
      defaultRenderer: "fiori2",
      renderers: {
        fiori2: {
          componentData: {
            config: {
              rootIntent: "Shell-home",
              enableSearch: false,
            },
          },
        },
      },
      services: {
        LaunchPage: {
          adapter: {
            config: {
              groups: [
                {
                  id: "ws_group_procurement",
                  title: t.groupTitle,
                  isPreset: true,
                  isVisible: true,
                  tiles: [
                    {
                      id: "ws_tile_orders",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.ordersTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://sales-order",
                        targetURL: "#PurchaseOrder-manage",
                      },
                    },
                  ],
                },
              ],
            },
          },
        },
        NavTargetResolutionInternal: {
          config: { enableClientSideTargetResolution: true },
          adapter: { config: { applications } },
        },
      },
    };
  }

  const ready = texts(language()).then((t) => {
    window["sap-ushell-config"] = shellConfig(t);
  });

  const config = window["sap-ui-config"];
  const sandboxBootTask = config["xx-bootTask"];
  config["xx-bootTask"] = function (callback) {
    ready.then(() => sandboxBootTask(callback));
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (window.matchMedia("(pointer: fine)").matches) document.body.classList.add("sapUiSizeCompact");
  });
})();
