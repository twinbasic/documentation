// 3-state theme toggle (progressive enhancement): system -> light -> dark.
//
// The page works fully without this file: prefers-color-scheme supplies the
// default theme (see just-the-docs-combined.css) and the button ships `hidden`,
// so there is no dead control. When this runs it cycles a manual override,
// persisted in localStorage, and reveals the button.
//
// State model:
//   - localStorage['theme'] = 'light' | 'dark' for an explicit override, or
//     ABSENT to follow the OS. Returning to 'system' removes the key.
//   - <html data-theme> mirrors that (absent = follow OS, so the CSS media
//     query keeps governing and re-resolves on OS change -- no matchMedia
//     listener needed here).
//
//   - sessionStorage['theme'] = 'light' | 'dark' when a page of this tab was
//     opened with ?theme=light or ?theme=dark (the help add-in passes the
//     IDE's theme so). It wins over localStorage and is never written there;
//     a click on the button replaces it with the reader's own choice.
//
//   - Where storage throws, the snippet keeps the parameter in window.name
//     instead (see renderHead in builder/themes/docs/template.mjs), so the button mirrors
//     the attribute the snippet set, never storage alone.
//
// A matching inline no-flash snippet in <head> applies the override before
// first paint; both MUST agree on the 'theme' storage key.
(function () {
  var KEY = "theme";
  var ORDER = ["system", "light", "dark"];

  var root = document.documentElement;
  var button = document.getElementById("theme-toggle");
  if (!button) return;
  var status = document.getElementById("a11y-status");

  // Mode labels ride on data-* attributes so the strings stay in the template.
  var labels = {
    system: button.getAttribute("data-label-system") || "Follow system",
    light: button.getAttribute("data-label-light") || "Light",
    dark: button.getAttribute("data-label-dark") || "Dark",
  };
  // The button's base name ("Theme"), captured before the first apply() rewrites
  // it, so the accessible name can carry the current mode as "Theme: Dark".
  // aria-pressed can't model three states, so the name is where the state lives
  // -- discoverable on focus at any time, not only via the live-region announce.
  var baseLabel = button.getAttribute("aria-label") || "Theme";

  // What the no-flash snippet applied: the ?theme= parameter or the stored
  // choice, or, where storage throws, what the frame's window.name kept.
  function shownChoice() {
    var shown = root.getAttribute("data-theme");
    return shown === "light" || shown === "dark" ? shown : "system";
  }

  function currentChoice() {
    try {
      var stored = sessionStorage.getItem(KEY) || localStorage.getItem(KEY);
      if (stored === "light" || stored === "dark") return stored;
    } catch (_e) {
      // Storage unavailable (private mode, or a frame of another site whose
      // storage is blocked): the page's own theme is the choice.
      return shownChoice();
    }
    return "system";
  }

  // `persist` stores the choice as the reader's own, in place of any ?theme=
  // override; the first sync after load only mirrors what the page shows.
  function apply(choice, announce, persist) {
    if (choice === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", choice);
    }
    if (persist) {
      try {
        sessionStorage.removeItem(KEY);
        if (choice === "system") localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, choice);
      } catch (_e) {
        // ignore: the preference simply won't persist
      }
    }
    button.setAttribute("data-theme-choice", choice); // drives which icon shows
    var name = baseLabel + ": " + labels[choice];
    button.setAttribute("aria-label", name);
    if (status && announce) status.textContent = name;
  }

  // Sync the button to whatever the no-flash snippet already applied, then
  // reveal. Read from the page rather than from storage, which may throw where
  // the snippet applied a ?theme= parameter all the same.
  apply(shownChoice(), false, false);
  button.hidden = false;

  button.addEventListener("click", function () {
    var next = ORDER[(ORDER.indexOf(currentChoice()) + 1) % ORDER.length];
    apply(next, true, true);
  });
})();
