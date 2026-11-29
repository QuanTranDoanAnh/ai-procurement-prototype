// Stylelint rules for UI-THM-03, UI-THM-04 and UI-THM-06. Uses built-in rules only.
const THEME_VALUE = ["/^var\\(--sap/", "inherit", "transparent", "currentColor", "none", "unset"];

export default {
  rules: {
    "color-no-hex": [true, { message: "UI-THM-03: no hard-coded colours. Use a theme parameter, for example var(--sapTextColor)." }],
    "color-named": ["never", { message: "UI-THM-03: no named colours. Use a theme parameter." }],
    "function-disallowed-list": [["rgb", "rgba", "hsl", "hsla"], { message: "UI-THM-03: no colour functions. Use a theme parameter." }],
    "declaration-property-value-allowed-list": [
      { "/color$/": THEME_VALUE, "font-family": ["/^var\\(--sapFont/", "inherit"], "font-size": ["/^var\\(--sapFont/", "inherit"] },
      { message: "UI-THM-03: colours and fonts must come from theme parameters (var(--sap…))." },
    ],
    "declaration-no-important": [true, { message: "UI-THM-04: !important is not allowed." }],
    "selector-max-id": [0, { message: "UI-THM-04: ID selectors are not allowed." }],
    "selector-disallowed-list": [["/\\.sap[A-Z]/"], { message: "UI-THM-04: do not restyle SAP controls." }],
    "selector-class-pattern": ["^ws[A-Z][A-Za-z0-9]*$", { message: "UI-THM-06: custom classes start with the project prefix \"ws\"." }],
  },
};
