// The lanes scripts/ide_test.mjs runs (ide-test.bat). A lane is one scenario
// file in this folder, run with node:test in a process of its own, with its own
// DevTools port, work folder and copy of the twinBASIC install;
// scripts/lib/tb-lane.mjs is what the file gets. A scenario file imports
// `scenario` from "../addin/scenario.mjs", as the add-in ones do.
//
//   file      the scenario file
//   name      what --only matches and the report calls the lane; by default
//             the file's name without ".test.mjs"
//   settings  every application name the lane's programs pass to SaveSetting.
//             SaveSetting writes under HKCU\Software\VB and VBA Program
//             Settings\<name>. The runner records those keys before the first
//             lane starts, deletes them before this lane starts, and puts them
//             back as found once every lane has ended. Two lanes that name the
//             same one never run at once. Settings that are not named here are
//             left changed after the run.
//   page      the size of each IDE's page in CSS pixels, { width, height }, or
//             null for the window's own; by default 1600 by 1000 (PAGE in
//             scripts/lib/tb-lane.mjs), whatever size the user's IDE last left
//             its window at

export default [
  { file: "export.test.mjs" },
  // The Drag And Drop Selection option and its item in the code editor's menu. Saves nothing.
  { file: "drag-drop-option.test.mjs" },
  { file: "debugger.test.mjs" },
  { file: "assert.test.mjs" },
  { file: "packages.test.mjs" },
  { file: "breakpoints.test.mjs" },
  { file: "watches.test.mjs" },
  { file: "break-into.test.mjs" },
  { file: "console-completion.test.mjs" },
  { file: "console-space.test.mjs" },
  { file: "build-and-exit-silent.test.mjs" },
  { file: "typing-after-open.test.mjs" },
  { file: "restart-file-order.test.mjs" },
  { file: "customising.test.mjs" },
  { file: "keyeditor.test.mjs" },
  { file: "layouteditor.test.mjs" },
  { file: "code-find.test.mjs" },
  { file: "quick-find-keys.test.mjs" },
  { file: "code-editor.test.mjs" },
  { file: "memory.test.mjs" },
  { file: "debugging.test.mjs" },
  { file: "hover-values.test.mjs" },
  { file: "forms.test.mjs" },
  { file: "vb6-import.test.mjs" },
  { file: "projects.test.mjs" },
  { file: "projects-loss.test.mjs" },
  { file: "projects-import-crash.test.mjs" },
  { file: "projects-import-lf.test.mjs" },
  // Linked files: File storage, Change Link Path..., Import Files (Link)... Saves the lane's copy.
  { file: "projects-linked.test.mjs" },
  { file: "linked-watch.test.mjs", name: "linked-watch-import" },
  { file: "linked-watch.test.mjs", name: "linked-watch-import-no-tab" },
  { file: "linked-watch.test.mjs", name: "linked-watch-store" },
  { file: "linked-watch.test.mjs", name: "linked-watch-restarted" },
  { file: "linked-watch.test.mjs", name: "linked-watch-reopened" },
  { file: "linked-watch.test.mjs", name: "linked-watch-win64" },
  { file: "linked-watch.test.mjs", name: "linked-watch-between-0" },
  { file: "linked-watch.test.mjs", name: "linked-watch-between-1" },
  { file: "linked-watch.test.mjs", name: "linked-watch-between-2" },
  { file: "linked-watch.test.mjs", name: "linked-watch-between-3" },
  { file: "linked-watch.test.mjs", name: "linked-watch-new-project" },
  { file: "building.test.mjs" },
  { file: "building-hklm.test.mjs" },
  { file: "building-llvm-box.test.mjs" },
  { file: "build-path-appdata.test.mjs" },
  { file: "zoom.test.mjs" },
  { file: "object-browser.test.mjs" },
  { file: "language.test.mjs" },
  { file: "starting.test.mjs" },
  { file: "troubleshooting.test.mjs" },
  { file: "troubleshooting-missing.test.mjs" },
  { file: "samples.test.mjs" },
  { file: "completion-row-zero.test.mjs" },
  { file: "completion-before-edit.test.mjs" },
  { file: "folding-before-breakpoint.test.mjs" },
  { file: "hover-description.test.mjs" },
  { file: "console-cleared.test.mjs" },
];
