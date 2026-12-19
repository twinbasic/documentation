// The style sheet that keeps a page still for a picture. A module of its own, with no import, so
// that what needs only this does not load the converter (capture.mjs, which passes it on).

/** What keeps a page still while it is taken: no animation, no transition, no caret. */
export const QUIET_CSS =
  "*,*::before,*::after{animation:none !important;transition:none !important;caret-color:transparent !important;scroll-behavior:auto !important}" +
  ".monaco-editor .cursors-layer{visibility:hidden !important}";
