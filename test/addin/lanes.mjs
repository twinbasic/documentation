// The lanes scripts/addin_test.mjs runs (addin-test.bat). A lane is one
// scenario file in this folder, run with node:test in a process of its own,
// with its own DevTools port, work folder and copy of the twinBASIC install;
// scripts/lib/tb-lane.mjs is what the file gets.
//
//   file      the scenario file
//   name      what --only matches and the report calls the lane; by default
//             the file's name without ".test.mjs"
//   settings  every application name the lane's add-ins pass to SaveSetting.
//             SaveSetting writes under HKCU\Software\VB and VBA Program
//             Settings\<name>, the key any installed copy of the same add-in
//             uses. The runner records those keys before the first lane
//             starts, deletes them before this lane starts, so that its
//             add-ins begin from their defaults, and puts them back as found
//             once every lane has ended. Two lanes that name the same one
//             never run at once. An add-in whose settings are not named here
//             leaves them changed after the run.
//   page      the size of each IDE's page in CSS pixels, { width, height }, or
//             null for the window's own; by default 1600 by 1000 (PAGE in
//             scripts/lib/tb-lane.mjs), whatever size the user's IDE last left
//             its window at

export default [
  { file: "sample10.test.mjs" },
  // Sample 15 saves all four of its option boxes whenever one is clicked.
  { file: "sample15.test.mjs", settings: ["GlobalSearchAddIn"] },
  // Stage 2 probes. Each finds what it needs in probes/<name>: an add-in it
  // builds (keys, panes, appdata, arch, reload, entry, env, references) or a
  // project it opens (symbols); ideserver needs neither. env's add-in prints the
  // harness's environment variable and references' lists the packages a project
  // references (the hosts it opens are in probes/references-*); neither saves
  // anything.
  { file: "keys.test.mjs" },
  // The same file with the help add-in loaded, which makes {ctrl} and {alt} shortcuts fire.
  { file: "keys.test.mjs", name: "keys-help", settings: ["tbDocsHelp"] },
  { file: "panes.test.mjs" },
  { file: "symbols.test.mjs" },
  { file: "ideserver.test.mjs" },
  { file: "appdata.test.mjs" },
  { file: "arch.test.mjs" },
  { file: "reload.test.mjs" },
  { file: "entry.test.mjs" },
  { file: "env.test.mjs" },
  { file: "references.test.mjs" },
  // P21: one IDE per case reading the Parent of the file system's root, the
  // add-in told the case by an environment variable; some cases crash the compiler.
  { file: "parent.test.mjs" },
  // Hover help's two routes: widgets builds its add-in and saves nothing.
  { file: "widgets.test.mjs" },
  // Detaching the help pane: a Form with a WebView2, shown by an add-in. Saves nothing.
  { file: "detach.test.mjs" },
  // An add-in's tool window against the panel layouts: two IDE defects the help
  // add-in works round (layouts.js). Its add-in saves nothing.
  { file: "toolwindow-layouts.test.mjs" },
  // DebugConsole.PrintText against its ColorRGB argument: an IDE defect. Its add-in saves nothing.
  { file: "console-colour.test.mjs" },
  // tbIDE's Menus, ProjectExplorer and --themeAddin* colours, new in BETA 1045, and an add-in returning UnsupportedHostAddin. Neither add-in calls SaveSetting.
  { file: "menus.test.mjs", settings: [] },
  // The ICO Designer that ships with the IDE against a .cur file: an add-in defect. It
  // takes the install's own DLL and saves nothing.
  { file: "ico-cur.test.mjs" },
  // The datasheet element of BETA 1045 in a tool window: its events, controller and replies. Its add-in saves nothing.
  { file: "datasheet.test.mjs", settings: [] },
  // The same add-in with BETA 1052's copyEvent left unfixed: an IDE defect. Saves nothing.
  { file: "datasheet-copyevent.test.mjs", settings: [] },
  // The custom-designer API of BETA 1045: its probe add-in registers designers for the files
  // of probes/designers-host and logs every call on them. Saves nothing.
  { file: "designers.test.mjs" },
  // tbIDE's Integration (commands, hovers, CodeLens), AI conversations and ToolWindow V2, new in
  // BETA 1046, against a fake chat-completions service the file starts on 127.0.0.1. Saves nothing.
  { file: "integration.test.mjs", settings: [] },
  // The same add-in's Integration objects turned off and on again, one IDE for each. Saves nothing.
  { file: "integration-toggle.test.mjs", settings: [] },
  // The help add-in, add-in/ at the repository's root. It saves the page its
  // pane shows. The second lane builds it with the help archive, so its pane's
  // pages come from the add-in's own server.
  { file: "help.test.mjs", settings: ["tbDocsHelp"] },
  { file: "help.test.mjs", name: "help-offline", settings: ["tbDocsHelp"] },
];
