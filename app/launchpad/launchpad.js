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

  // The signed-in user, shown in the user menu of the shell (avatar and name)
  async function currentUser() {
    const response = await fetch("odata/v4/readiness/currentUser()");
    if (!response.ok) throw new Error(`currentUser: HTTP ${response.status}`);
    const { id, firstName, lastName } = await response.json();
    return { id, firstName, lastName, fullName: `${firstName} ${lastName}` };
  }

  function shellConfig(t, user) {
    const applications = {
      "SupplierReadiness-display": application("ws.readiness", "apps/readiness"),
      "PurchaseRequisition-manage": application("ws.requisitions", "apps/requisitions"),
      "SlpSupplier-display": application("ws.slp", "apps/slp"),
      "ExceptionRequest-decide": application("ws.decisions", "apps/decisions"),
      "QualificationRule-review": application("ws.rules", "apps/rules"),
      "OpenItem-display": application("ws.openitems", "apps/openitems"),
      "SupplierInquiry-answer": application("ws.mailbox", "apps/mailbox"),
      "ProcurementData-ask": application("ws.assistant", "apps/assistant"),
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
        Container: {
          adapter: { config: user },
        },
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
                      id: "ws_tile_readiness",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.readinessTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://supplier",
                        targetURL: "#SupplierReadiness-display",
                      },
                    },
                    {
                      id: "ws_tile_slp",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.slpTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://customer-briefing",
                        targetURL: "#SlpSupplier-display",
                      },
                    },
                    {
                      id: "ws_tile_requisitions",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.requisitionsTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://request",
                        targetURL: "#PurchaseRequisition-manage",
                      },
                    },
                    {
                      id: "ws_tile_decisions",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.decisionsTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://bell",
                        targetURL: "#ExceptionRequest-decide",
                      },
                    },
                    {
                      id: "ws_tile_rules",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.rulesTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://course-book",
                        targetURL: "#QualificationRule-review",
                      },
                    },
                    {
                      id: "ws_tile_openitems",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.openItemsTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://activity-items",
                        targetURL: "#OpenItem-display",
                      },
                    },
                    {
                      id: "ws_tile_mailbox",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.mailboxTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://email",
                        targetURL: "#SupplierInquiry-answer",
                      },
                    },
                    {
                      id: "ws_tile_assistant",
                      tileType: "sap.ushell.ui.tile.StaticTile",
                      properties: {
                        title: t.assistantTitle,
                        subtitle: t.tileSubtitle,
                        icon: "sap-icon://ai",
                        targetURL: "#ProcurementData-ask",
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

  const ready = Promise.all([texts(language()), currentUser()]).then(([t, user]) => {
    window["sap-ushell-config"] = shellConfig(t, user);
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
