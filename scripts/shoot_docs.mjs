#!/usr/bin/env node
// Take the screenshots of the IDE that the documentation shows, from an IDE on a
// private desktop: one run rewrites every picture after a new BETA, and rewrites
// none that has not changed.
//
//     node scripts/shoot_docs.mjs [options]
//
// No wrapper, and not a gate, for the reasons try-help-addin.bat is not one: it
// needs Windows and a twinBASIC install. It is set up as try_help_addin.mjs
// sets an IDE up (a lane of addin-test, lib/tb-lane.mjs) and keeps its rules,
// so that taking the pictures changes nothing the user owns:
//
//   * Every IDE runs from a copy of the install made in the work folder, with an
//     APPDATA of its own there, so none of the user's add-ins loads.
//     TB_ADDIN_TEST is on, so Open in browser starts nothing.
//   * The IDE's registry entries and the SaveSetting keys of the add-ins the run
//     loads (tbDocsHelp, GlobalSearchAddIn) are recorded first and put back at the end.
//
// The tool is a table of shots, and each shot names the setup (one IDE, started
// one way) it is taken in. A setup is started only when a shot in it is
// selected. Up to --jobs of them run at once, each IDE with a work folder and a
// slot (a private desktop, from tbbroker) of its own and a DevTools port Windows
// picks, and no state is shared between them but the registry, which is put back
// once for the whole run:
//
//   help        the help add-in built into the copy, and test/addin/helpdemo
//               open; the pane's pages come from the built site, docs/_site, served
//               on localhost, so build.bat has to have run
//   project     test/addin/helpdemo open, with no add-in: what needs a compiler
//               that has answered, as About's licence line does
//   community   the same, its compiler restarted on no licence key (in the page only):
//               the COMMUNITY EDITION badge, and the LIMITED one while a compiler starts
//   splash      the same again, for the splash dialog alone (see splashShot)
//   sample      test/shots/sample, SampleProject: the Project Explorer and the other
//               panels with a project, and the editor
//   settings    the sample with a Settings file of test/shots/settings, for the pictures
//               of Project Settings (-symbols, -webview2 and -fusion have the
//               references those pictures list); glyphs is the sample itself, for
//               the icons the pages show inline
//   global-search  the Global Search add-in that the install ships, its DLL copied
//               into the copy, and Sample 15's project open: the add-in's pictures and
//               the toolbar that has its button
//   sample6     Sample 6, the CustomControls sample, open: its package in the Project
//               Explorer, and the package as JSON
//   designer    the sample with the forms of test/shots/designer staged onto it and the
//               Global Search add-in built into the copy: the form and report designers,
//               the Format menu over two selected controls, and the toolbar with a form open
//   forms       the same project without the add-in: PROPERTIES for a TextBox, the
//               Toolbox beside a QR code, and the window in a layout of its own;
//               settings-webview2 stages a form with a WebView2 control as well, for
//               the WebView2 tutorial's Toolbox and PROPERTIES
//   customcontrols  test/shots/customcontrols, two custom controls of its own on a
//               CustomControls form: the CustomControls tutorial's composites of their code
//               and PROPERTIES (lib/shot-composite.mjs)
//   code        the sample with test/shots/code staged onto it: the editor's greying of a
//               conditional-compilation block under each build, and the inline hints of a
//               [Flags] enumeration; customcontrols also has the tutorial's code pictures
//               (attributes, the GUID hint, the hover, a form's JSON)
//   sample9     Sample 9 open: its WebView_Create handler, for the WebView2 tutorial, and the
//               code of the Samples tutorials' picture of it
//   sample2, sample3, sample4, sample5, sample7, sample18, sample21, sample23
//               the sample of that number opened unchanged: the code that teaches it (18 and 23
//               with the DEBUG CONSOLE of their run, 21 as the message box it shows)
//   featuremap  test/shots/featuremap, FeatureTour: the whole window with twelve of the IDE's
//               features named, in a layout and with editor options set in the page only
//   tour        test/shots/forms, FormsDemo: the whole window as the IDE's landing page shows
//               it, a form in its designer and each part of the window named
//   toolbox-icons  the same project, a form in its designer: the icon of each control in
//               the Toolbox, one picture each, for the reference's pages
//   code-chapter  the same project with test/shots/codechapter staged onto it: the
//               "Writing code" chapter's pictures of the editor (tabs, combo boxes, menus,
//               IntelliSense, finding, bookmarks, Outline, DIAGNOSTICS) and the Edit and
//               View menus with the code focused, the View menu torn as well to show
//               PACKAGE PUBLISHING (lib/shot-tear.mjs)
//   debugging   the same with test/shots/debugging staged as well: the "Running and
//               debugging" chapter's pictures of a paused program, run from the IDE
//   assert      test/shots/assert, AssertDemo: the Testing with Assert tutorial's tests,
//               stopped at a failed assertion
//   no-project  no project, as from the IDE's icon: every menu in its
//               no-project state, the dialogs that need no project, and the window,
//               its bars and its panels (each shown as a floating window on its own)
//   starting-first-run  the three dialogs of a first start, in a page over a guard of its own
//               (lib/shot-first-run.mjs); starting, starting-new and starting-boxes no project,
//               then the "Starting a project" chapter's other pictures, with test/shots/starting
//   troubleshooting  test/shots/troubleshooting, the "When something goes wrong" chapter's pictures:
//               a compiler restarted, killed and in Safe Mode, a native exception and TRACE mode;
//               troubleshooting-box no page: a copy of the install with a file gone, and its box
//   programs   test/shots/programs, ShotPrograms, built in the IDE: each picture is the
//               window of the exe, started on a private desktop with a command line naming
//               its form, taken with PrintWindow (lib/tb-ide.mjs's captureWindow), once,
//               in no theme; the ListView's is of the project run from the IDE (F5)
//   vbflexgrid  test/shots/vbflexgrid, FlexGridShots, with the TWINSERV package VBFLXGRD18
//               embedded in a staged copy: the VBFLXGRD18 section's pictures of a VBFlexGrid,
//               taken as the programs setup's are, its drop-down list or calendar laid over
//               the form
//   vb          test/shots/vb, VBShots: the VB, VBRUN and VBA sections' pictures of the VB
//               package's controls and a form's drawing, taken as the programs setup's are
//   commonctls  test/shots/commonctls, CommonCtlsShots: the WinNativeCommonCtls section's
//               pictures of its controls, taken as the programs setup's are, the DTPicker's
//               calendar laid over the form
//   webview2    test/shots/webview2, WebView2Shots: the WebView2 section's picture of the
//               control showing a page, taken as the programs setup's are
//   cef         test/shots/cef, CefShots: the CEF section's picture of the CefBrowser control
//               showing a page, taken as webview2's is, with the CEF runtime downloaded once
//               into .claude/tb-cef of the main checkout
//   waynes     test/shots/waynes, WaynesShots: the CustomControls section's pictures of its
//               controls on a form of the package, taken as the programs setup's are; a
//               picture of several states or frames is several runs of the program in rows
//   smp-<id>    the IDE's own samples that run as programs (0, 1, 1a, 1b, 6, 8, 17, 19, 20, 22), one
//               setup each: the sample exported from the install, built in the IDE, run on a
//               private desktop and its window taken (22 is run from the IDE: it needs
//               administrator rights)
//   xcalendar   test/shots/xcalendar, XCalendarShots, with the TWINSERV package xCalendar
//               embedded as vbflexgrid's is: the xCalendar section's pictures of its control,
//               taken as the programs setup's are
//   vbccr       test/shots/vbccr, VBCCRShots, with the TWINSERV package VBCCR18 embedded: the
//               VBCCR18 section's picture of each control, cut out of a form of several
//               controls (a sheet), without the form's frame
//   dialogs     test/shots/dialogs, DialogShots, with the TWINSERV packages VBComDlg and
//               AutoCompleteLib embedded: the dialogs of a CommonDialog, taken as the vb setup's
//               MsgBox is, and an AutoComplete's suggestion list laid over its form
//   tbide       test/shots/tbide, MyAddInDemo, an add-in built into the copy, the sample open:
//               the tbIDE section's pictures of its toolbar buttons, its tool window floating
//               and docked by a drag, and its DEBUG CONSOLE lines; tbide-sample10 Sample 10
//               built and loaded, for its window of styled div elements
//   sample-addin-11 .. sample-addin-16   Samples 11 to 16 built into the copy as add-ins, each
//               with its tool window: the pictures at the head of the /Tutorials/Samples/ pages
//   addins      the add-ins that ship with the IDE, the install's own DLLs, and the sample with
//               test/shots/addins and the files the setup writes: the Add-Ins menu, the Hex
//               Editor, the ICO Designer, Diff Compare and the Data Explorer (on a CSV file)
//   codelens   test/shots/codelens: a procedure run by its CodeLens bar, the editor above
//               the DEBUG CONSOLE
//   memory      test/shots/memory: Sub Main run to its Stop, and the MEMORY 1 pane showing
//               a String's characters
//   package     the sample built as a TWINPACK package, and fusion test/shots/fusion, whose
//               Fusion host the compiler builds as it loads: the DEBUG CONSOLE's lines,
//               the paths they name on a folder of the tool's own (PACKAGE_ROOT)
//   package-server  the sample with test/shots/packages, signed out, with the network to
//               TWINSERV and an APPDATA of the tool's own on PACKAGE_ROOT: Project Settings'
//               list of packages, packages downloaded, embedded and linked, and the questions
//               the IDE asks about a linked copy; settings-linked the sample linking a package
//               it has no copy of, and package-check the sample with an older build of a
//               package from TWINSERV embedded, for the check the IDE makes as it loads it
//   import      the sample open, and the VB6 project test/shots/vbp imported from a folder of
//               the tool's own on PACKAGE_ROOT: the Import from twinproj dialog
//   webpage     the demo open, and the Webpage pane on the documentation's home page, whose
//               page is captured from its own DevTools target and put into the pane's picture
//   web         no IDE: a Chrome (puppeteer's) on a private desktop, for the public web pages
//               the FAQ shows, taken once, at 2x
//
// What makes the pictures repeatable, so that a second run changes no byte:
//
//   * The IDE's page is laid out at 100% whatever the display's scaling
//     (--force-device-scale-factor=1, a WebView2 argument), and is then given a
//     fixed size and density, 1280 by 880 CSS pixels at 2x, through the DevTools
//     device-metrics override. A capture of a rectangle (Page.captureScreenshot
//     with a clip) is exactly twice the rectangle's size, and the pages show it
//     at half that size.
//   * Text is drawn in grey levels, never ClearType (--disable-lcd-text, for the
//     IDE's WebView2 and the web pages' Chrome alike). Without it Chromium chose
//     per run: one picture came out in ClearType from a run of a few setups and in
//     grey from a full run, and so changed from run to run.
//   * Pages are drawn in software, never by the GPU (--disable-gpu, for the IDE's
//     WebView2, the help window's and the web pages' Chrome alike; owner, 2026-12-14).
//     Software drawing does not depend on the graphics card or its driver. On a private
//     desktop a capture through the GPU also waited for the compositor, a second or two
//     each, against 20 to 80 ms in software (WIP.Screenshots.md, Software rendering).
//   * Animations, transitions, the text caret and Monaco's cursor are turned
//     off by a style sheet put into the document and into every shadow root
//     (a tool window is one), in every picture. Otherwise a blink or a fade is
//     in some captures.
//   * Every picture is taken twice, in the IDE's dark theme as X.png and in its Light
//     theme as X.light.png, by one IDE: it takes its pictures, is switched to Light by
//     the IDE's own command, and takes them again. The site shows the light picture in
//     its light theme (builder/theme-pictures.mjs). A light picture with the dark one's
//     pixels is not kept. Light lays the window out a few pixels differently, so a light
//     picture can be a few pixels off the dark one's size; the page shows each at its own
//     (SIZE_SLACK). A label's pill follows the theme (svgshot/annotate.mjs). The two pictures say
//     the same: text one shows whole and the other shows none of fails the picture
//     (TEXT_IN_CLIP, themeTextDifference).
//   * What the user's machine would put into a picture is kept out of the IDE's
//     page, in the page only (the no-project and project setups): the IDE's
//     options are set to their defaults, the saved panel layouts and keyboard
//     groups are dropped and the recent lists are replaced by lists of the
//     tool's own. Nothing in the page is saved: the IDE is started with
//     IDE_FLAGS (--no-save-ide-settings, --no-update-recent-files), and the one
//     call on the recent list they do not guard, RemoveRecentsList, is replaced
//     by a call that does nothing before the options are changed. The language
//     is the one the IDE runs in.
//
// A menu is captured as a cut-out: the bar item and its drop-downs are kept, as
// the IDE draws them, and the rest of the page, background included, is
// transparent. A dialog is captured opaque, as a clip of the dialog's box. The open
// list of a native select is an OS window, which no capture holds: it is drawn
// in the page as a replica (svgshot/annotate.mjs's `list`).
//
// The Windows user name must never be in a published picture. Before a picture
// is kept, the visible text of the page it was taken from (the document, every
// shadow root and the docs page in the pane's frame) is searched for it, and a
// picture whose page holds it is refused. A native tooltip is not drawn and is not
// read (the IDE's title tooltip holds the project's path), except the services badge's, a
// replica drawn in the page (lib/shot-tooltip.mjs) that is read like the rest. A program's window is
// not a page: the texts of the window and its child windows are searched instead,
// and what the program draws itself is the fixture's own text (see programShot).

import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  mkdtempSync,
  renameSync,
  rmdirSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir, userInfo } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer";
import { createStaticHandler } from "../builder/static-files.mjs";
import {
  die,
  exitOnCrash,
  numberOption,
  parseCli,
  printHelpAndExit,
  refuseTogether,
  regexOption,
  withUsageError,
} from "../lib/cli.mjs";
import { REPO_ROOT } from "../lib/repo-paths.mjs";
import { hoverText, mouseAway, pointOf, restMouse } from "../test/addin/hover.mjs";
import { frameEval, frameOf, serveLoopback } from "../test/addin/pages.mjs";
import { launchBrowser } from "./lib/browser.mjs";
import { annotate as annotateOver, LAYER_ID, resolveAnchors, unannotate } from "./svgshot/annotate.mjs";
import { COMPOSITE_ID, composite, uncomposite } from "./lib/shot-composite.mjs";
import { tearBelow, tearMenu, untearMenu } from "./lib/shot-tear.mjs";
import { decodePng, encodePng, pngSize } from "./lib/png.mjs";
import { bitmapOfIcon, iconGroup, iconImage, manifestResource, resFile } from "./lib/res-file.mjs";
import { inRects, withinNoise } from "./lib/shot-change.mjs";
import { pngsNear } from "./lib/shot-change-png.mjs";
import { clamp, grow, IDE_SIZE, inside, SCALE, snapOut, union, unsteadyRects } from "./lib/shot-geometry.mjs";
import { CAPTURE_BUDGET_MS, CAPTURE_GAPS, settleCapture } from "./lib/shot-settle.mjs";
import { cutoutOff, cutoutOn, frames, mouseMove, parkMouse, quiet, rectOf } from "./lib/shot-page.mjs";
import {
  clickInModal,
  closeMenus,
  closeModal,
  command,
  dialogStill as untilStill,
  hoverItem,
  inDialog as openedDialog,
  menuItems,
  menuOpened,
  modals,
  openMenu,
  resetUi,
  TOP,
  TOP_MODAL,
  waitModal,
} from "./lib/shot-menus.mjs";
import { atSize, ensureTheme, fixPageSize, pageIsDark, THEME_NAME } from "./lib/shot-theme.mjs";
import {
  defaultLayout,
  dockedRect,
  endFlash,
  floatPanel,
  panelSel,
  toolbarRect,
  undock,
  unfloatPanel,
} from "./lib/shot-panels.mjs";
import {
  PE_SCOPE,
  peFind,
  peFolderStates,
  peFolderStatesBack,
  peOpen,
  peRightClick,
  treeIcon,
} from "./lib/shot-explorer.mjs";
import { closeTabs, editorTabs } from "./lib/shot-tabs.mjs";
import { breakpointOn, caretOn, closeFindWidget, codePlace } from "./lib/shot-code.mjs";
import { tooltipOff, tooltipOn } from "./lib/shot-tooltip.mjs";
import { rightClickAt } from "./lib/tb-input.mjs";
import { changedPictures, openRevision, planCleanup } from "./lib/shot-revision.mjs";
import { syncSizes } from "./lib/shot-sizes.mjs";
import { applyPicture, applySvg, dropPicture, restorePictures, restoreSvg, svgOf } from "./lib/shot-apply.mjs";
import { freezePage, showFrozen } from "./lib/shot-freeze.mjs";
import { FIRST_RUN, guardSource, SETTLED, settingsHash } from "./lib/shot-first-run.mjs";
import { sessionRun } from "./lib/shot-front.mjs";
import { droverNodeModule, lanesRefusal, startDroverRun } from "./lib/lanes.mjs";
import { ARGS_VARIABLE, relayDrover } from "./lib/shot-drover.mjs";
import { openJournal, recoverDead, regexOf } from "./lib/shot-journal.mjs";
import { SETTINGS_RESOURCE } from "./lib/lane-runner.mjs";
import { holdsRoot, rootPattern, SHOWN_ROOT, TOOL_ROOT } from "./lib/shot-root.mjs";
import { shownBoxesBackJs, shownBoxesJs, shownTextJs } from "./lib/shot-shown.mjs";
import { buildPattern, SHOWN_BUILD } from "./lib/shot-build.mjs";
import {
  consoleTimePattern,
  importTimePattern,
  pinSampleClock,
  SAMPLE_NOW,
  SHOWN_CONSOLE_TIME,
  SHOWN_IMPORT_TIME,
} from "./lib/shot-time.mjs";
import {
  bundleFollowsSvg,
  cleanupResets,
  decidePicture,
  entryAtScale,
  entryWithCarets,
  pngRule,
  SVG_FAITHFUL,
  svgFollowsPng,
  themeTextDifference,
} from "./lib/shot-policy.mjs";
import { hashOf, MANIFEST, openManifest, svgDecision } from "./lib/shot-manifest.mjs";
import { reviewPicture, reviewSvg } from "./lib/shot-queue.mjs";
import {
  pngVerdict,
  stageCapture,
  stageFolders,
  stageRefusal,
  stageSvg,
  svgVerdict,
  WINDOW_WHY,
  writeVerdict,
} from "./lib/shot-stage.mjs";
import { onStop, writeRecord } from "./lib/record-lines.mjs";
import { staleBundle, writeJudged } from "./svgshot/redraw.mjs";
import { diffPicture } from "./lib/shot-diff.mjs";
import { attach, listen } from "./lib/tb-cdp.mjs";
import { consoleMark, linesSince } from "./lib/tb-ide-console.mjs";
import { loadedAddins } from "./lib/tb-ide-addins.mjs";
import { removeTree } from "./lib/tb-ide-copy.mjs";
import {
  activateWindow,
  awaitNewCompiler,
  buildProject,
  captureWindow,
  compilerPid,
  desktopWindows,
  IDE_FLAGS,
  killTree,
  launchOnDesktop,
  leaseSlot,
  postWindowMessage,
  redrawWindow,
  windowThreadState,
  readCrash,
  sessionColors,
  shutdownIde,
  sleep,
  waitForCompile,
} from "./lib/tb-ide.mjs";
import { IDE_DRIVER } from "./lib/tb-session.mjs";
import { BUNDLE_CACHE, defaultBundleCache, svgOfPage, writeBundle } from "./svgshot/bundle.mjs";
import { QUIET_CSS } from "./svgshot/capture.mjs";
import { useSubsetCache } from "./svgshot/fonts.mjs";
import { holdsUserName, judgeSvg, sameSvgAs, sameWhy } from "./svgshot/keep.mjs";
import { stageProject, unpackProject } from "./lib/tb-project.mjs";
import {
  buildSampleWin64,
  buildTree,
  keySnapshot,
  OURS,
  officeTraces,
  registryDiff,
  removeNewTraces,
  restoreKey,
  restoreLostBlocks,
  restoreRegistry,
  sampleRegistry,
  unregisterBuilt,
} from "./lib/sample-host.mjs";
import { findAccess64, VbaSession } from "./lib/vba.mjs";
import { findExcel64, OfficeSession } from "./lib/office.mjs";
import { blurRect, userPrefix } from "./lib/shot-blur.mjs";
import { judge, mainCheckout, trustedFolder } from "./vba_host_test.mjs";
import { embeddedPackages } from "./lib/example-batches.mjs";
import { ensurePackage } from "./lib/twinserv-cache.mjs";
import { holdLlvmCache } from "./lib/tb-llvm-cache.mjs";
import { guard, presentKeys, press, serverRequests } from "../test/ide/building-kit.mjs";
import { layout } from "../test/ide/starting-kit.mjs";
import { checkHarness } from "./lib/harness-settings.mjs";
import { buildNumber, findIde, unsupportedIde } from "./lib/tb-install.mjs";
import { pipeRefusal } from "./lib/tb-ide-control.mjs";
import { Lane } from "./lib/tb-lane.mjs";
import {
  answerMessageBox,
  click,
  clickAt,
  editorText,
  listViewItems,
  openFile,
  pressKey,
  setCursor,
  typeText,
  waitFor,
} from "./lib/tb-operate.mjs";
import {
  alive,
  deleteSettings,
  finishTidy,
  restoreKeys,
  settingsKey,
  snapshotKeys,
  homeTemp,
  startTidy,
  tempRoots,
} from "./lib/tb-registry.mjs";

const SETTINGS = "tbDocsHelp";
const PANE = "tbDocsHelpPane";
// Sample 15's SaveSetting application name, the id it gives its tool window, and its
// toolbar button's element.
const GS_SETTINGS = "GlobalSearchAddIn";
const GS_WINDOW = "GlobalSearchAddInData";
const GS_BUTTON = "addinButton-GlobalSearchAddInButton";
const ADDIN = path.join(REPO_ROOT, "add-in");
const DEMO = path.join(REPO_ROOT, "test", "addin", "helpdemo");
const SAMPLE = path.join(REPO_ROOT, "test", "shots", "sample");
const DESIGNER = path.join(REPO_ROOT, "test", "shots", "designer");
const DESIGNER_WEBVIEW2 = path.join(DESIGNER, "webview2");
const CUSTOMCONTROLS = path.join(REPO_ROOT, "test", "shots", "customcontrols");
const CODE = path.join(REPO_ROOT, "test", "shots", "code");
const FEATUREMAP = path.join(REPO_ROOT, "test", "shots", "featuremap");
const SETTINGS_FIXTURES = path.join(REPO_ROOT, "test", "shots", "settings");
const DEMO_FILE = "/Inventory/Sources/Inventory.twin";
// The project.id of every project a setup opens (Lane's projectId), in place of the lane's own
// for its slot, which differed from run to run: Project Settings shows it (Settings_Close). One id
// for all IDEs at once is safe here: the recent lists are not written (IDE_FLAGS), ProjectState is
// keyed by the project's path, each IDE has a temp folder and an APPDATA of its own, and the
// one type library a build registers (the ax fixture's, under the project's id) has class GUIDs
// that are fixed already.
const DOCS_PROJECT_ID = "{D0C5D0C5-0000-4000-8000-00000000D0C5}";
const DEMO_SOURCE = path.join(DEMO, "Sources", "Inventory.twin");
const SITE = path.join(REPO_ROOT, "docs", "_site");
const DEFAULT_OUT = path.join(REPO_ROOT, "docs");
const DEFAULT_BUNDLES = BUNDLE_CACHE;

// The detached window's size in CSS pixels, drawn at SCALE as the IDE's page is.
const WINDOW_SIZE = { width: 900, height: 700 };
// Every IDE lays its page out at 100% whatever the display's scaling, and draws its text in
// grey levels, never ClearType (LCD_TEXT).
const LCD_TEXT = "--disable-lcd-text";
// Every page a picture is taken of is drawn in software (the header above).
const NO_GPU = "--disable-gpu";
const BROWSER_ARGS = `--force-device-scale-factor=1 ${LCD_TEXT} ${NO_GPU}`;

// The setups that reach a page other than the IDE's own, by a DevTools port, and so keep the port
// under --pipe-launcher: the Webpage pane's page, the help add-in's detached window (`port`), and
// the shipped IDE's own box (`noPage`), which only the install's launcher shows.
const PORT_ONLY = new Set(["webpage", "help", "troubleshooting-box"]);
const PORT_ONLY_LIST = [...PORT_ONLY].join(", ");

// The setups that can share an IDE under --share-ide: each opens one project with Lane.open,
// asks nothing of the IDE's environment, and has no `closing` or `end`, no add-in, no program
// started outside the IDE, no Office and no first start. Checked against the table as the run
// starts (sharedRefusal), in case a setup changes. A setup that splits into parts shares only
// with --jobs 1, when it is one job.
const SHARED = new Set([
  "sample",
  "glyphs",
  "settings",
  "settings-symbols",
  "settings-version",
  "settings-fusion",
  "code",
  "code-chapter",
  "debugging",
  "featuremap",
  "assert",
  "codelens",
  "memory",
  "projects",
  "projects-refs",
  "sample2",
  "sample3",
  "sample4",
  "sample5",
  "sample7",
  "sample6",
  "sample9",
]);
const SHARED_LIST = [...SHARED].join(", ");
// `text` broken at its spaces into lines of at most `width` characters, each indented by `indent`.
function wrapList(text, indent, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && indent + line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.map((l) => " ".repeat(indent) + l).join("\n");
}
// The time a group of shared setups is expected to take at most, from their JOB_SECONDS: a group
// is one Drover unit, which packs worse the longer it is, and a crash costs all of it.
const SHARE_SECONDS = 180;

const USAGE = `usage: node scripts/shoot_docs.mjs [--only <regex>] [--out <dir>] [--diffs <dir> | --stage <dir>] [--events] [--jobs N] [--ide <twinBASIC.exe>] [--pipe-launcher <exe>] [--share-ide] [--svg] [--against <rev> | --against-disk] [--drover] [-h, --help]
       node scripts/shoot_docs.mjs --cleanup [--dry-run] [--only <regex>] [--out <dir>] [--against <rev>]
       node scripts/shoot_docs.mjs --list [--only <regex>]
       node scripts/shoot_docs.mjs --recover

Takes the pictures of the IDE that the documentation shows, from IDEs on a
private desktop, at 2x, each in the IDE's dark theme (X.png) and then in its Light
theme (X.light.png, not kept when it has the dark picture's pixels, and removed
when there is one already): the help add-in's eight (setup help),
the menus, dialogs, bars and panels that need no project (setups no-project and project),
the splash and the status bar's COMMUNITY EDITION and LIMITED badges (setups splash and
community),
the panels, editor, Project Settings and icons of a sample project (setups sample,
settings and glyphs), those of the Global Search add-in the IDE ships, with
Sample 15 open, and of Sample 6 (setups global-search and sample6), the form and report designers and the Format menu
(setup designer), the Toolbox and PROPERTIES with a control on a form (setups
forms and settings-webview2), and the CustomControls tutorial's pictures of a
custom control's code and PROPERTIES (setup customcontrols), and the editor alone:
the build select's greying, inline hints, a hover, a form's JSON (setups code,
customcontrols and sample9), the whole window with its features named (setup
featuremap), the editor's tabs, combo boxes, menus, IntelliSense, finding and DIAGNOSTICS
in the same project (setup code-chapter), the same project paused, stopped by an error
and running, with its panels, hovers, console and the Debug and Run menus (setup debugging),
a procedure run by its CodeLens bar (setup codelens), the MEMORY 1
pane at a Stop, showing a String (setup memory), the DEBUG
CONSOLE after a package build and a Fusion host build (setups package and fusion),
Project Settings' packages from TWINSERV, signed out, downloaded, embedded and linked
(setups package-server, settings-linked and package-check; they need the network),
and the windows of a running program, the fixture test/shots/programs (setup
programs): those are taken once, as the program draws them, at the display's
DPI, and shown at their size at 96 DPI; a VB6 project's import (setup import),
the Webpage pane on the documentation's home page (setup webpage), and the
public web pages the FAQ shows, in a Chrome on a private desktop, once (setup
web; it and webpage need the network).
A light picture can be a few pixels off the dark one's size, since Light lays
the window out a little differently; the site shows each at its own size.
Each setup is one IDE, started when a picture in it is selected. A capture is
compared first with the picture as git has it at HEAD (--against, --against-disk),
then with the file already there: one that is HEAD's picture, but for a capture's
noise (a few grey levels at a few edge pixels), puts the file back as HEAD has it,
with its SVG, when it holds anything else (an earlier run's drift), and is
reported restored; else a picture is written only when it differs from the file
by more than that noise. Each is reported as new, updated, restored or
unchanged, and the run ends with how many of each
theme came out each way. The IDE's registry entries and the
saved settings of the add-ins it loads are put back afterwards. The help add-in's pane
shows pages from docs/_site, so run build.bat first for those.

What a run changes on the machine (the add-ins' saved settings, the folders it
makes) is written down first, in a journal in the user's own temp folder
(scripts/lib/shot-journal.mjs), so that a run that was killed is put back by the
next: before it changes anything, a run puts back what the journals of dead runs
say, unless another run is alive. A dead run's add-in settings go back only when
they hold nothing, or what that run last left in them.

A picture is refused, and the run fails, when the visible text of the page it
was taken from, or a text of the program window it is of, holds the Windows user
name.

With the default --out, test/shots/manifest.json is read and written: each
picture written gets the build it was taken on there, and a picture's entry can
change its noise rule (levels, share, rectangles left out) and its SVG's bar,
and hold a review's decision about one capture, or one SVG against one PNG,
which takes the rule's place for those bytes only (--cleanup too).

  --only <regex>   only the pictures whose path under the output folder
                   (IDE/Menu/Images/Menu_File.png, or its .light.png) matches;
                   each is taken in both themes, a program's window once
  --out <dir>      the folder the pictures' paths are under (default docs)
  --diffs <dir>    write a difference picture into <dir> (not under docs) for
                   each picture that is updated, named for its path and theme
                   (IDE__Menu__Images__Menu_File.dark.png): the file on disk, the new
                   picture and their difference side by side, the difference
                   amplified (yellow for one grey level, shading to red), with
                   the differing region magnified under them. Also one for each
                   two captures of one state that disagree, named .capture-<n>,
                   one for each picture left as it is because it differs only by
                   a capture's noise, named .noise, one for each picture restored,
                   the file and the revision's, named .restored, and one of the two themes of
                   a light picture refused for its size, named .size. Files of
                   the same name are overwritten
  --jobs <n>       how many IDEs run at once (default 6). The setups are queued,
                   the longest first, and the long ones (no-project, sample and
                   customcontrols) are split into parts that each get an IDE of their own; every
                   line is prefixed with its setup or part. With --jobs 1 each
                   setup runs in one IDE, one after another, in the table's order
  --ide <path>     the twinBASIC.exe to copy (default: $TB_IDE, else the
                   newest twinBASIC_IDE_BETA_* on the Desktop)
  --pipe-launcher <path>
                   start each IDE with this launcher program, which opens a named
                   pipe the run reaches the IDE through instead of a DevTools port
                   (scripts/lib/tb-ide-control.mjs); its client module is named by
                   $TB_PIPE_CLIENT. With --stage only. A setup that reaches a page
                   other than the IDE's own (${PORT_ONLY_LIST}) still uses
                   the port
  --share-ide      open several setups' projects one after another in one IDE,
                   each through the IDE's own File > Open Project, instead of an IDE
                   a setup, for the setups that can share one, in groups of about
                   ${SHARE_SECONDS / 60} minutes' work, each group one job. With --stage only.
                   Between two setups the page is put back as a new IDE has it, as
                   far as the tool knows how; a setup that fails ends its IDE, and
                   the next starts a new one. The setups that share:
${wrapList(SHARED_LIST, 19, 80)}
  --svg           also write each picture as SVG beside its PNG (X.svg),
                   drawn from the page's DOM at the moment of the capture, its
                   text in subsets of the fonts the IDE drew it with (needs
                   Python with fontTools: scripts/subset_font.py); each is
                   reported with how much of it differs from the PNG, and with
                   --diffs its difference map goes there as <name>.svg-diff.png.
                   An SVG with more than 0.25% of its pixels far off the PNG's
                   is not written, and one written before is removed, so that
                   the page shows the PNG; with --diffs it goes there instead,
                   as <name>.svg. An SVG that holds the Windows user name fails
                   the picture. Each picture's bundle, what its SVG is drawn
                   from, goes to the bundle cache for scripts/svgshot/replay.mjs
  --bundles <dir>  with --svg, the bundle cache (default .svgshot-bundles in the
                   repository, which git ignores); never under docs
  --against <rev>  compare each capture first with the picture as the git revision
                   <rev> has it (default HEAD), read with git run in the output
                   folder, in one process for the run's pictures: a capture that
                   is that picture, or within a capture's noise of it, leaves the
                   file as the revision has it (restored, with its SVG: the
                   revision's, or none when it has none), so that a picture does
                   not drift from the repository's over several runs. A picture
                   the revision does not have is compared with the file only. With
                   the default, an output folder outside git is compared with its
                   files only
  --against-disk   compare each capture with the file on disk only, as if the
                   revision had none of the pictures
  --cleanup        start no IDE: put back every PNG under the output folder that
                   git reports modified against the revision (--against, default
                   HEAD) and that is within a capture's noise of the revision's,
                   with its SVG (the revision's, or none when it has none). An
                   added or deleted PNG, one that differs beyond noise, and one
                   whose SVG alone changed are real changes and are left alone.
                   Prints each path put back and a summary. Takes --only (a PNG is
                   chosen when the regex matches its dark path or its .light.png),
                   --out and --against, and none of the options that need an IDE
  --dry-run        with --cleanup, list what it would put back and change nothing
  --stage <dir>    write nothing under the output folder, to the bundle cache or
                   to the manifest: put each picture's capture, its SVG (faithful
                   or not), its bundle, its difference pictures, its strength maps
                   and what was decided about it into <dir> instead, for the
                   screenshot review tool to apply (scripts/lib/shot-stage.mjs).
                   <dir> must be new or empty, and neither under docs nor where
                   git would take it. The lines printed say what was decided, as
                   without it. Not with --diffs, which it holds, or --bundles
  --events         also write a line per event on stdout, @@shot-event {json}
                   (the run, each job started and done, each picture's verdict,
                   each SVG's, a failure, the summary), among the lines meant for
                   a person; and stop when a line "stop" arrives on stdin: no
                   further picture is taken, the IDEs end and the registry is put
                   back, as at the normal end
  --list           start no IDE and take nothing: print the table's pictures as one
                   line of JSON, [{out, setup, once, window}], each \`out\` the dark
                   picture's path (its light one is X.light.png, unless \`once\`) and
                   \`window\` whether it is of a program's window, which has no SVG.
                   Takes --only, and none of the other options
  --drover         run under Drover (WIP.md, Lanes): list the run's jobs as units
                   and take each one Drover names, as the Droverish protocol says,
                   up to --jobs at once, Warden deciding when; started by
                   jobs/shots.job.json, never by hand. Each job is one unit, its
                   lines its own log. Needs the Lanes checkout in modules/Warden, and
                   writes nothing under docs: give --stage, or --out elsewhere. Not
                   with --events. Without it the run is as it always was
  --system-load    with --drover: the run is jobs/shots-load.job.json's, which holds
                   Warden's system-load for the whole run: the machine's processors
                   kept busy by Warden while the pictures are taken, for a fault that
                   shows only on a busy machine. Its own job name keeps its times out
                   of the usual run's history
  --timing         with --drover: the run is jobs/shots-timing.job.json's, of
                   Warden's priority timing, for a run whose result is a time (an A/B
                   of two ways, turn about): above normal priority, on the few lanes
                   Warden keeps for such work, and never beside system load. Its own
                   job name keeps its times out of the usual run's history. The job
                   runs copies of the process, each one setup at a time, since a
                   timing unit has its process to itself: --jobs is not taken, and
                   no setup is split into parts. Not with --system-load
  --recover      start no IDE and take nothing: put back what the journals of
                   runs that were killed say, as a run does before it starts, and
                   say what was done. Takes none of the other options
  -h, --help       print this text and exit

A run that would write under docs (no --stage, no --out elsewhere; --cleanup
without --dry-run among them) is a run of the screenshot review session
(scripts/lib/shot-front.mjs): handed to the review tool when it is open for this
checkout and followed here, else run here in the session as the tool runs it,
staged, its verdicts applied under docs as they arrive and recorded for a review.
It is compared with the session's baseline, and takes no --diffs, --bundles or
--against-disk. Ctrl+C stops it as the tool's Stop does; a second ends it at once.

Exit codes:
  0  every picture was written or was unchanged (with --cleanup: every modified
     picture was compared); a run stopped (--events) exits as for the pictures
     it took
  1  a picture failed: an element was not found, the page showed the user name,
     a light picture's size is more than 32 pixels off the dark one's (the IDE
     was not in the state the dark picture shows), the add-in did not build, or
     the demo project does not compile; with --cleanup, a picture could not be
     read as a PNG
  2  the tool could not run: a refused command line, no IDE, no built site, a
     registry it could not record, no such revision (or, with --against or
     --cleanup, no git repository), or a crash
  3  the registry or the work folder was not put back; see the lines above
     (with --recover: a dead run's entry could not be put back, or another run
     is alive, so nothing was)`;

// Started by Drover from jobs/shots.job.json, the process is `--drover` alone, and its command line
// is in SHOOT_DOCS_ARGS, where the run started outside Drover put it (lib/shot-drover.mjs). A
// process Drover started without it (drover try) has its own command line.
const INNER = !!process.env.DROVER_SPEC;
const ARGV =
  INNER && process.env[ARGS_VARIABLE] !== undefined
    ? [...JSON.parse(process.env[ARGS_VARIABLE]).filter((a) => a !== "--drover"), "--drover"]
    : process.argv.slice(2);

const { values } = withUsageError(() =>
  parseCli(ARGV, {
    options: {
      only: { type: "string" },
      out: { type: "string" },
      diffs: { type: "string" },
      bundles: { type: "string" },
      jobs: { type: "string" },
      ide: { type: "string" },
      "pipe-launcher": { type: "string" },
      "share-ide": { type: "boolean", default: false },
      svg: { type: "boolean", default: false },
      against: { type: "string" },
      "against-disk": { type: "boolean", default: false },
      cleanup: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      stage: { type: "string" },
      events: { type: "boolean", default: false },
      list: { type: "boolean", default: false },
      recover: { type: "boolean", default: false },
      drover: { type: "boolean", default: false },
      "system-load": { type: "boolean", default: false },
      timing: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
    stopAt: ["help"],
  }),
);
if (values.help) printHelpAndExit(USAGE);
withUsageError(() => {
  if (values.recover)
    for (const other of [
      "only",
      "out",
      "diffs",
      "bundles",
      "jobs",
      "ide",
      "pipe-launcher",
      "share-ide",
      "svg",
      "against",
      "against-disk",
      "cleanup",
      "dry-run",
      "stage",
      "events",
      "list",
      "drover",
    ])
      refuseTogether(values, ["recover", other]);
  for (const other of ["list", "cleanup"]) refuseTogether(values, ["drover", other]);
  if (values.list)
    for (const other of [
      "out",
      "diffs",
      "bundles",
      "jobs",
      "ide",
      "pipe-launcher",
      "share-ide",
      "svg",
      "against",
      "against-disk",
      "cleanup",
      "dry-run",
      "stage",
      "events",
    ])
      refuseTogether(values, ["list", other]);
  refuseTogether(values, ["against", "against-disk"]);
  for (const other of ["diffs", "bundles"]) refuseTogether(values, ["stage", other]);
  if (values.cleanup)
    for (const other of [
      "against-disk",
      "diffs",
      "bundles",
      "jobs",
      "ide",
      "pipe-launcher",
      "share-ide",
      "svg",
      "stage",
      "events",
    ])
      refuseTogether(values, ["cleanup", other]);
});
if (values.dryRun && !values.cleanup) die(2, "--dry-run is for --cleanup");
// The launcher is only tried on staged runs until its pictures have been compared with the port's.
const pipeLauncher = values.pipeLauncher === undefined ? null : path.resolve(values.pipeLauncher);
if (pipeLauncher) {
  if (values.stage === undefined) die(2, "--pipe-launcher is for --stage");
  const refused = pipeRefusal(pipeLauncher);
  if (refused) die(2, `--pipe-launcher: ${refused}`);
  if (!existsSync(pipeLauncher)) die(2, `--pipe-launcher: ${pipeLauncher} does not exist`);
}
// Shared IDEs are only tried on staged runs until their pictures have been compared with one IDE
// a setup's.
const shareIde = values.shareIde;
if (shareIde && values.stage === undefined) die(2, "--share-ide is for --stage");
if (values.systemLoad && !values.drover) die(2, "--system-load is for --drover");
if (values.timing && !values.drover) die(2, "--timing is for --drover");
// Warden refuses work that asks for both (job-file.md section 6f).
if (values.timing && values.systemLoad) die(2, "--timing and --system-load shut each other out");
// A timing unit has its process to itself (job-file.md section 6f), so the timing job runs copies
// of the process, each listing the same units and taking one at a time (jobCount 1 below).
if (values.timing && values.jobs !== undefined) die(2, "--timing takes no --jobs: its job runs copies, one setup each");

// What the journals of runs that were killed say (lib/shot-journal.mjs), put back and said, before
// a run changes anything of its own; true when all of it went back.
function recoverKilled() {
  let r;
  try {
    r = recoverDead();
  } catch (e) {
    console.error(`what a killed run left could not be put back: ${e.message}`);
    return false;
  }
  if (r.waiting.length) {
    console.log(
      `what a killed run left is not put back while another run of shoot_docs is alive (process ${r.waiting.join(", ")})`,
    );
    return false;
  }
  for (const { pid, lines } of r.recovered)
    console.log(`put back what run ${pid} left when it was killed:${lines.map((l) => `\n  ${l}`).join("")}`);
  for (const line of r.failed) console.error(`not put back: ${line}`);
  return !r.failed.length;
}

// --recover: that, and the IDE's registry entries of a killed run, which the registry's tidy
// sweeps as it starts with no other run alive (lib/tb-registry.mjs); this one starts and ends at once.
if (values.recover) {
  let done = recoverKilled();
  const finished = finishTidy(startTidy());
  if (finished?.deferred)
    console.log(
      `the IDE's registry entries of a killed run are left while other runs are alive (process ${finished.deferred.join(", ")}): the last of them puts them back`,
    );
  else if (!finished) done = false;
  if (done) console.log("nothing a killed run left is waiting to be put back");
  process.exit(done ? 0 : 3);
}
const only = values.only === undefined ? null : withUsageError(() => regexOption(values.only, { option: "--only" }));
const jobCount = withUsageError(() =>
  numberOption(values.jobs ?? (values.timing ? "1" : "6"), { option: "--jobs", integer: true, min: 1, max: 16 }),
);
const outRoot = path.resolve(values.out ?? DEFAULT_OUT);
// With --stage, the run's stage (lib/shot-stage.mjs): it holds the difference pictures and the
// bundles, and nothing is written under the output folder, to the bundle cache or to the
// manifest. The review tool applies its verdicts.
const stageRoot = values.stage === undefined ? null : path.resolve(values.stage);
if (stageRoot) {
  // under Drover a copy started afresh, after another was cut short, adds to its job's stage
  const refused = stageRefusal(stageRoot, [DEFAULT_OUT, outRoot], { shared: INNER && values.drover });
  if (refused) die(2, `--stage: ${refused}`);
  mkdirSync(stageRoot, { recursive: true });
}
const staged = stageRoot ? stageFolders(stageRoot) : null;
const diffsRoot = staged ? staged.diffs : values.diffs === undefined ? null : path.resolve(values.diffs);
// With --svg, each picture's bundle (svgshot/bundle.mjs), for replay.mjs: never under docs,
// since a bundle holds the Windows user name.
// A worktree's default cache is filled from the main checkout's the first time --svg uses it.
const bundleCache = path.resolve(values.bundles ?? (values.svg ? defaultBundleCache("shoot_docs") : DEFAULT_BUNDLES));
const bundlesRoot = !values.svg ? null : staged ? staged.bundles : bundleCache;
// path.relative gives an absolute path across drives, which is outside docs and does not start with "..".
for (const [option, root] of [
  ["--diffs", diffsRoot],
  ["--bundles", bundlesRoot],
]) {
  if (!root) continue;
  const rel = path.relative(path.join(REPO_ROOT, "docs"), root);
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) die(2, `${option} must not be under docs: ${root}`);
}
// The fonts' cuts are kept beside the bundles, as replay.mjs keeps them (fonts.mjs): in the
// bundle cache with --stage too, since a cut depends on the font and its characters alone.
if (values.svg) useSubsetCache(path.join(bundleCache, "subsets"));

// --events: a record per event on stdout (lib/record-lines.mjs), for the review tool.
const event = (type, value = {}) => {
  if (values.events) writeRecord("shot-event", { type, ...value });
};

// The revision a capture is compared with before the file on disk (--against, HEAD by default;
// none with --against-disk), and the one --cleanup puts pictures back to.
const AGAINST = values.against ?? "HEAD";

// The manifest (lib/shot-manifest.mjs): its entries are for the pictures under docs/, so a run
// into another folder neither reads it nor writes it.
let manifest = null;
if (outRoot === path.resolve(DEFAULT_OUT)) {
  try {
    manifest = openManifest(MANIFEST);
  } catch (e) {
    die(2, e.message);
  }
}
const entryOf = (out) => manifest?.entry(out) ?? null;

// A run that writes under docs is a run of the screenshot review session (lib/shot-front.mjs):
// handed to the review tool when it is open, else run here in the session, as the tool runs it.
// It is made once the command line has passed every check that needs no IDE started, so that a
// mistake in it is said as before and no run is recorded for it.
const writesDocs = !stageRoot && !values.list && !values.dryRun && outRoot === path.resolve(DEFAULT_OUT);
// --drover (WIP.Screenshots.md, The tool): the run goes through Drover, which needs the Lanes clone
// (lib/lanes.mjs), on the owner's machine only. Started outside Drover, this process stands in for
// the run (lib/shot-drover.mjs, after the session has had its say below); started by Drover, it
// is the run, and speaks Droverish with the protocol's Node module. That one writes nothing under
// docs: a run that would is the review session's, which gives it a stage.
let droverServe = null;
if (values.drover) {
  const refusal = lanesRefusal();
  if (refusal) die(2, `--drover: ${refusal}`);
  const module = droverNodeModule();
  if (INNER) {
    if (writesDocs) die(2, "--drover writes nothing under docs: give --stage <dir>, or --out <dir> elsewhere");
    droverServe = (await import(pathToFileURL(module).href)).serve;
  }
}
if (values.cleanup && writesDocs) {
  try {
    openRevision(outRoot, AGAINST);
  } catch (e) {
    die(2, e.message);
  }
  await sessionRun({ tool: "cleanup", name: "shoot_docs", writes: true });
}

// --cleanup: no IDE. Every PNG git reports modified against the revision that is within a
// capture's noise of the revision's goes back to the revision's bytes, with its SVG.
if (values.cleanup) {
  let found;
  let revision;
  try {
    found = changedPictures(outRoot, AGAINST);
    revision = openRevision(outRoot, found.hash);
  } catch (e) {
    die(2, e.message);
  }
  // --only as a shot's: a picture is chosen when it matches its dark path or its light one.
  const chosen = (out) => {
    const dark = out.replace(/\.light\.png$/i, ".png");
    return !only || only.test(dark) || only.test(dark.replace(/\.png$/i, ".light.png"));
  };
  const pictures = found.pictures.filter((p) => chosen(p.out));
  const modified = pictures.filter((p) => p.status === "modified").map((p) => p.out);
  const before = revision.read(modified);
  const decoded = (bytes, what) => {
    if (!bytes) throw new Error(`${what} has no such file`);
    return decodePng(bytes);
  };
  const plan = planCleanup(
    pictures,
    (out) => before.get(out),
    (out) => readFileSync(path.join(outRoot, out)),
    (a, b, out) =>
      cleanupResets({
        before: a,
        after: b,
        entry: entryOf(out),
        near: (x, y, rule) => withinNoise(decoded(x, AGAINST), decoded(y, "the working tree"), rule),
      }),
  );
  const verb = values.dryRun ? "would be put back" : "put back";
  let fates;
  try {
    fates = restorePictures(outRoot, revision, plan.reset, { dryRun: values.dryRun });
  } catch (e) {
    die(2, e.message);
  }
  for (const out of plan.reset) {
    const svgText = {
      keep: "",
      write: ", and its SVG",
      remove: `; its SVG ${values.dryRun ? "would be removed" : "removed"}, as ${found.short} has none`,
    }[fates.get(out).fate];
    console.log(`${out}: ${verb} as ${found.short} has it${svgText}`);
  }
  // a picture put back may be of another size than the pages say: they follow its pixels
  try {
    syncPageSizes(plan.reset, { dryRun: values.dryRun });
  } catch (e) {
    die(2, `the pages' picture sizes could not be set: ${e.message}`);
  }
  for (const { out, error } of plan.unreadable) console.error(`${out}: not compared: ${error}`);
  const n = (list, one, many = `${one}s`) => `${list.length} ${list.length === 1 ? one : many}`;
  console.log(
    `${AGAINST} (${found.short}): ${n(plan.reset, "picture")} within a capture's noise ${verb}${values.dryRun ? " (a dry run: nothing changed)" : ""}; ` +
      `${n(plan.real, "real change")} left; skipped ${plan.added.length} added and ${plan.deleted.length} deleted` +
      (plan.unreadable.length ? `; ${plan.unreadable.length} not compared` : ""),
  );
  process.exit(plan.unreadable.length ? 1 : 0);
}

// test/harness.json gives the IDE's waits their limits (test/harness.md).
try {
  checkHarness();
} catch (e) {
  die(2, e.message);
}
// --list reads the table alone, and needs no IDE.
const ide = values.list ? null : findIde(values.ide || undefined);
if (!values.list && unsupportedIde(ide)) die(2, unsupportedIde(ide));
// The build the manifest records for each picture written, or null when it cannot be read.
const BUILD = buildNumber(ide);
if (!values.list && (!ide || !existsSync(ide))) {
  die(
    2,
    "no twinBASIC IDE found: pass --ide <twinBASIC.exe>, set TB_IDE, " +
      "or unpack a twinBASIC_IDE_BETA_<n> folder on your Desktop",
  );
}
await sessionRun({ tool: "shoot_docs", writes: writesDocs });

// --drover outside Drover: the run is jobs/shots.job.json's, through Drover, and this process
// stands in for it (lib/shot-drover.mjs) with this command line. With --system-load it is
// jobs/shots-load.job.json's, the same job holding Warden's system-load; with --timing,
// jobs/shots-timing.job.json's, the same job of Warden's priority timing. Drover's logs and
// result.json go beside the stage, or in the temp folder. A Ctrl+C reaches Drover too, which
// ends the job and gives its process its `leave`: this one waits for that.
if (values.drover && !INNER) {
  const jobFile = values.systemLoad
    ? "shots-load.job.json"
    : values.timing
      ? "shots-timing.job.json"
      : "shots.job.json";
  const logs = stageRoot
    ? `${stageRoot}.drover`
    : path.join(tmpdir(), "tbshoot-docs-drover", `${process.pid}-${Date.now()}`);
  console.log(`under Drover: jobs/${jobFile}, its logs and result.json in ${logs}`);
  process.on("SIGINT", () => console.error("Drover ends the job; waiting for it"));
  let child;
  try {
    child = startDroverRun({
      job: path.join(REPO_ROOT, "jobs", jobFile),
      logs,
      env: { [ARGS_VARIABLE]: JSON.stringify(process.argv.slice(2)) },
    });
  } catch (e) {
    die(2, e.message);
  }
  child.on("error", (e) => die(2, `Drover could not be started: ${e.message}`));
  const code = await relayDrover(child, {
    print: (line) => console.log(line),
    printErr: (line) => console.error(line),
    stdin: process.stdin,
  });
  process.exit(code);
}

const USER = userInfo().username;
const USER_PATTERN = USER.replace(/[.*+?^$|()[\]{}\\]/g, "\\$&");

// ---------------------------------------------------------------- capturing

// The visible text of a page: the document's and each shadow root's, where an
// element's innerText leaves out what is not drawn, and the values of its text boxes,
// which innerText leaves out too.
const VISIBLE_TEXT = `(() => {
  const out = [];
  const take = (e) => { if (e.innerText) out.push(e.innerText); };
  const values = (root) => {
    for (const e of root.querySelectorAll("input, textarea")) if (e.value && e.getBoundingClientRect().width) out.push(e.value);
  };
  const walk = (root) => {
    for (const e of root.querySelectorAll("*")) {
      if (e.shadowRoot) {
        for (const k of e.shadowRoot.children) take(k);
        values(e.shadowRoot);
        walk(e.shadowRoot);
      }
    }
  };
  take(document.body);
  values(document);
  walk(document);
  return out.join("\\n");
})()`;

// The text a picture of `clip` shows, read from the page as it is captured, for the check that
// its two themes say the same (themeTextDifference): each block of text, in the document's order,
// across every shadow root, the text boxes' values and each closed select's choice among them. A
// line of text shows where part of it is inside the clip and inside every box of its ancestors
// that clips it, and is on top there: a dialog hides what is behind it, a list's rows that scrolled
// away are clipped, and the copies of rows a list keeps out of sight lie under the ones it shows.
// A block counts all its text once any line of it shows, so a line a picture's edge cuts off, and
// text an ellipsis shortens, read the same in both themes. It is `whole` when a line of it shows
// its full height and half its width, or 40 px of it, and else `cut`: a row at the clip's edge,
// which a theme that lays it out a few pixels further on shows less of. Null for a composite's
// layer, whose parts were read as they were captured. The annotation layer is the tool's own, and
// takes no hits, so it is not read.
const TEXT_IN_CLIP = (clip) => `(() => {
  if (document.getElementById(${JSON.stringify(COMPOSITE_ID)})) return null;
  const c = ${JSON.stringify(clip ?? null)} ?? { x: scrollX, y: scrollY, width: innerWidth, height: innerHeight };
  const x0 = c.x - scrollX, y0 = c.y - scrollY, x1 = x0 + c.width, y1 = y0 + c.height;
  const boxes = new Map();
  const clipBox = (e) => {
    if (!e) return { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
    if (boxes.has(e)) return boxes.get(e);
    let box = clipBox(e.parentElement ?? e.getRootNode().host ?? null);
    const s = getComputedStyle(e);
    if (s.overflowX !== "visible" || s.overflowY !== "visible") {
      const r = e.getBoundingClientRect();
      box = { left: Math.max(box.left, r.left), top: Math.max(box.top, r.top), right: Math.min(box.right, r.right), bottom: Math.min(box.bottom, r.bottom) };
    }
    boxes.set(e, box);
    return box;
  };
  const shown = (e, r) => {
    const b = clipBox(e);
    const left = Math.max(r.left, x0, b.left), right = Math.min(r.right, x1, b.right);
    const top = Math.max(r.top, y0, b.top), bottom = Math.min(r.bottom, y1, b.bottom);
    if (right <= left || bottom <= top) return 0;
    const hit = e.getRootNode().elementFromPoint((left + right) / 2, (top + bottom) / 2);
    if (!hit || !(hit === e || e.contains(hit) || hit.contains(e))) return 0;
    return bottom - top >= r.height - 1 && right - left >= Math.min(r.width / 2, 40) ? 2 : 1;
  };
  const blockOf = (e) => {
    for (let a = e; a; a = a.parentElement) if (!/^(inline$|contents)/.test(getComputedStyle(a).display)) return a;
    return e;
  };
  const blocks = new Map();
  const entry = (key) => {
    if (!blocks.has(key)) blocks.set(key, { text: "", shown: 0 });
    return blocks.get(key);
  };
  const range = document.createRange();
  const SKIP = /^(STYLE|SCRIPT|NOSCRIPT|OPTION|TITLE|TEMPLATE|TEXTAREA)$/;
  const read = (root) => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const e = n.parentElement;
      if (!e || !/\\S/.test(n.data) || SKIP.test(e.tagName) || getComputedStyle(e).visibility !== "visible") continue;
      const b = entry(blockOf(e));
      b.text += n.data;
      if (b.shown === 2) continue;
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) b.shown = Math.max(b.shown, shown(e, r));
    }
    for (const e of root.querySelectorAll("input, textarea, select")) {
      const r = e.getBoundingClientRect();
      if (/^(checkbox|radio|hidden|button|submit)$/.test(e.type) || r.width < 4 || r.height < 4) continue;
      if (getComputedStyle(e).visibility !== "visible") continue;
      const b = entry(e);
      b.text = e.tagName === "SELECT" ? (e.options[e.selectedIndex]?.text ?? "") : e.value;
      b.shown = shown(e, r);
    }
    for (const e of root.querySelectorAll("*")) if (e.shadowRoot) read(e.shadowRoot);
  };
  read(document);
  const all = [...blocks.values()].filter((b) => b.text);
  return { whole: all.filter((b) => b.shown === 2).map((b) => b.text), cut: all.filter((b) => b.shown === 1).map((b) => b.text) };
})()`;

// `expression` evaluated in the document of a frame: `frame` is the origin of a child frame
// of `conn`'s page, or the connection to a frame of another site, which is a target of its
// own (the detached help window's page is a string, and its frame is on another site).
const inFrame = (conn, frame, expression) =>
  typeof frame === "string" ? frameEval(conn, frame, expression) : frame.evaluate(expression);

async function textOf(conn, withFrame) {
  let text = await conn.evaluate(VISIBLE_TEXT);
  if (withFrame) text += `\n${await inFrame(conn, withFrame, "document.body.innerText")}`;
  return text;
}

// What one running setup keeps, on its connection as `c.shot` (the detached window's
// connection shares it): `name` the setup's, for its lines; `reference` the bytes of the
// picture the running shot writes as the revision has it (--against) and as its file holds
// it, a list of those there are (or one, or null), which `capture` prefers the version of a
// picture that equals; `editedOriginal` the module of the sample that a shot has replaced in
// the page, to put back; for a light picture, `prefer` the dark picture when no light file is
// there yet; `ignore` the rectangles the picture's entry in the manifest leaves out of its
// comparison (pngRule), which `capture` leaves out as it does the shot's unsteady regions;
// with --svg, `svg` the SVG of the picture `capture` returned last.
const newShotState = (name) => ({
  name,
  out: null,
  reference: null,
  prefer: null,
  ignore: null,
  noise: null, // the noise rule the picture is judged by (pngRule), which capture stops by too
  editedOriginal: null,
  svg: null,
  text: { whole: [], cut: [] },
});

// A line of output, prefixed with the setup it is from (they run at once).
const say = (name, text) => console.log(`[${name}] ${text}`);
const complain = (name, text) => console.error(`[${name}] ${text}`);

// With --diffs, the difference picture of `before` and `after` (PNG files) for the picture
// `out`, as <out with its folders joined by __ and no extension>.<theme><suffix>.png, the
// theme dark or light (--stage: in its diffs folder). A failure to write it is said, and fails
// nothing. Returns the name written, or null.
function writeDiff(name, out, before, after, { suffix = "", labels } = {}) {
  if (!diffsRoot) return null;
  const theme = /\.light\.png$/i.test(out) ? "light" : "dark";
  const base = out.replace(/[\\/]/g, "__").replace(/(\.light)?\.png$/i, "");
  const file = path.join(diffsRoot, `${base}.${theme}${suffix}.png`);
  try {
    mkdirSync(diffsRoot, { recursive: true });
    writeFileSync(file, diffPicture(before, after, labels));
    return path.basename(file);
  } catch (e) {
    complain(name, `the difference picture ${file} was not written: ${e.message}`);
    return null;
  }
}

// Whether two captures (PNG files) are the same picture but for a capture's noise
// (withinNoise, scripts/lib/shot-change.mjs, which holds the rule and what it rests on).
// `rule` is withinNoise's: its limits, and `rects` the pixels left out (unsteadyRects, or a
// picture's entry in the manifest, pngRule).
const nearly = pngsNear;

// Fails the picture `name` when `text` holds the Windows user name, quoting where.
function refuseUserName(text, name, what) {
  const at = text.toLowerCase().indexOf(USER.toLowerCase());
  if (at < 0) return;
  const around = `${text.slice(Math.max(0, at - 40), at)}<user>${text.slice(at + USER.length, at + USER.length + 40)}`;
  throw new Error(`${what} for ${name} shows the Windows user name: ${JSON.stringify(around)}`);
}

// The tool's real folder, which every picture shows as SHOWN_ROOT (lib/shot-root.mjs).
const ROOT_PATTERN = rootPattern(TOOL_ROOT);
// The build the IDE runs, which every picture shows as SHOWN_BUILD (lib/shot-build.mjs); null when
// the build cannot be read, and then nothing is rewritten.
const BUILD_PATTERN = BUILD ? buildPattern(BUILD) : null;
// The run's own folder under the temp folder (`root`, below), where the setups stage their
// projects. Under Drover the temp folder is the job's, a new name each run; outside it, it holds
// the Windows user name. It is not rewritten: the tool reads the build log back from the page and
// starts the program it names, so a folder that is not there would be started from (2026-12-18:
// Samples 0 and 6 failed so, "CreateProcess failed: The directory name is invalid"). A picture
// that names a project's file has the project on a folder of the tool's own (runFolder), and one
// that still shows the run's folder is noted (noteShown).
const RUN_ROOT = path.join(tmpdir(), "tbshoot-docs", String(process.pid));
const RUN_PATTERN = rootPattern(RUN_ROOT);
// What the page shows in place of the real text: the tool's folder, the build, then the times
// (lib/shot-time.mjs). Made when first asked for, since the times a shot sets itself are named
// further down.
let shownText = null;
const SHOWN_TEXT = () =>
  (shownText ??= [
    { pattern: ROOT_PATTERN, shown: SHOWN_ROOT },
    ...(BUILD_PATTERN ? [{ pattern: BUILD_PATTERN, shown: String(SHOWN_BUILD) }] : []),
    { pattern: consoleTimePattern([NATIVE_RED_TIME, NATIVE_YELLOW_TIME]), shown: SHOWN_CONSOLE_TIME },
    { pattern: importTimePattern(), shown: SHOWN_IMPORT_TIME },
  ]);
const showRootText = (conn) => conn.evaluate(shownTextJs(SHOWN_TEXT()));
const showRootBoxes = (conn) => conn.evaluate(shownBoxesJs(SHOWN_TEXT()));

// The status bar at one height (the owner, 2026-12-20). Ln, Col is the bar's tallest item, and
// the IDE takes it out (display: none, by `hide` or `disabledCommand`) whenever the code editor
// loses the focus: the bar goes from 28 px to 27, the panels above it grow by a fraction, and the
// code panel's resize handler and changedSize lay the editor out again, each rounding its width
// its own way, so a picture showed whichever ran last (main.js, BETA 1063). Ln, Col is held to
// the height of the bar's other items, 24 px, so the bar is 27 px whether it shows or not, as it
// was in most of the pictures. The community setup is left without it: its pictures are the
// status bar's own badges, taken at the bar's height with Ln, Col showing. In the page only.
const STATUS_BAR_CSS =
  "#statusLineCol{height:24px !important;max-height:24px !important;overflow:hidden !important;box-sizing:border-box !important}";
const STATUS_BAR_FREE = new Set(["community"]);

// The IDE's tooltip fades in over a second (styles.css: `transition: filter 1s ease`, from
// opacity 0.1 to 0.95), and a picture of one waits for the fade to end: a tenth of a second
// reaches the same last state sooner (the owner, 2026-12-20). In the page only, every setup.
const TOOLTIP_FADE_CSS = "#hoverTooltip{transition-duration:0.1s !important}";

// The IDE's setTooltip starts a 1.5 s timer for the tooltip without clearing the one before
// (main.js, BETA 1063), so an element that gets mouseenter twice with no mouseleave between (an
// editor tab drawn again under the pointer: a preview tab, in Tabs_States) leaves a timer that
// unsetTooltip cannot clear, and the tooltip shows 1.5 s later in whatever picture is being taken,
// with the text of the last hover. setTooltip is made to clear the timer it replaces, in the page
// only, every setup: the IDE then does what its unsetTooltip assumes.
const TOOLTIP_ONE_TIMER_JS = `(() => {
  const patch = () => {
    if (typeof setTooltip !== "function" || setTooltip.tbShotOneTimer) return;
    const own = setTooltip;
    window.setTooltip = function (...a) {
      if (tooltipTimer) clearTimeout(tooltipTimer);
      tooltipTimer = undefined;
      return own.apply(this, a);
    };
    window.setTooltip.tbShotOneTimer = true;
  };
  patch();
  window.addEventListener("load", patch);
})()`;

// A style sheet `css` of our own, with the id `id`, in the page now and in every page it loads.
async function addPageStyle(conn, id, css) {
  const source = `(() => {
  const add = () => {
    if (document.getElementById(${JSON.stringify(id)})) return;
    const s = document.createElement("style");
    s.id = ${JSON.stringify(id)};
    s.textContent = ${JSON.stringify(css)};
    document.head.appendChild(s);
  };
  if (document.head) add();
  else document.addEventListener("DOMContentLoaded", add);
})()`;
  await conn.send("Page.addScriptToEvaluateOnNewDocument", { source });
  await conn.evaluate(source);
}

// Says so, in the job `job`'s lines, when `text`, of the picture `name`, still shows the build the
// IDE runs or the run's folder. Not a failure: the page can name the build in text the rewrite
// does not reach (a frozen frame of the help add-in's pages), where it is not the IDE's own, and a
// picture that shows either only changes from run to run, which its review sees. A run folder
// that holds the Windows user name fails by that guard.
function noteShown(text, job, name, what) {
  const left = [
    [BUILD_PATTERN, `build ${BUILD}, not ${SHOWN_BUILD}`],
    [RUN_PATTERN, "the run's folder"],
  ];
  for (const [pattern, shows] of left) {
    if (!pattern || !holdsRoot(text, pattern)) continue;
    const at = text.search(pattern);
    say(job, `${name}: ${what} still shows ${shows}: ${JSON.stringify(text.slice(Math.max(0, at - 40), at + 40))}`);
  }
}

// Fails the picture `name` when `text` holds the real folder: what could not be rewritten is
// fixed where it is, and this is never relaxed.
function refuseRoot(text, name, what) {
  if (!holdsRoot(text, ROOT_PATTERN)) return;
  const at = text.search(ROOT_PATTERN);
  throw new Error(
    `${what} for ${name} shows ${TOOL_ROOT}, not ${SHOWN_ROOT}: ${JSON.stringify(text.slice(Math.max(0, at - 40), at + TOOL_ROOT.length + 40))}`,
  );
}

// A capture of `clip` (CSS pixels, on whole device pixels) from `conn`, refused
// when the page's visible text holds the user name: before the first capture, and
// again, with the SVG when there is one, when a capture is chosen. The page can draw
// again in between (Project Settings put a row's real path back over the one a shot
// set, a second after the first check), and a capture is written to its file as soon
// as it is returned. `away` first takes the mouse
// where it touches nothing, since a control under it draws its hover look, unless
// the picture is of what the mouse rests on. `keep` makes it a cut-out, on a ground
// of the colour `solid` when that is given. `unsteady` names where the page draws
// differently from frame to frame of its own accord (unsteadyRects).
async function capture(conn, name, clip, { frame, away = null, keep = null, solid = null, unsteady = null } = {}) {
  refuseUserName(await textOf(conn, frame), name, "the page");
  if (away) await away();
  await quiet(conn);
  await showRootText(conn);
  try {
    if (keep) await cutoutOn(conn, keep, solid);
    else await frames(conn);
    const params = { format: "png" };
    if (clip) params.clip = { ...clip, scale: 1 };
    // A picture that has not changed is final at its first capture once the page is quiet
    // and two frames are drawn, so the page is captured back to back, with no rest, until
    // one capture equals the picture wanted (the revision's or the file's) or two in a row agree. But a capture is not
    // byte-stable: the compositor draws some pictures in two or more versions, a few pixels
    // to tens of thousands apart, from one capture to the next (a submenu's shadow corner, a
    // gradient's dither, the striped ground round a designer), and no way of taking it
    // removes that (captureBeyondViewport and fromSurface:false do, but they also drop the
    // scrollbars and the alpha channel); and some states are still on their way when the
    // shot's own condition is met (a rename box's colour, a designer's readout fading in). So
    // a picture two captures agree on that is beyond noise of the file is not kept at once: the
    // captures go on, CAPTURE_GAPS apart, until one equals a picture wanted, or two agree on one
    // within the picture's own noise rule of it, or CAPTURE_BUDGET_MS have gone,
    // and the last two that agreed are kept; with none equal, the last two within a capture's
    // noise of each other. A picture is rewritten only when the IDE draws something else.
    // The pictures wanted are the revision's (--against) and the file's: a capture equal to
    // either ends the captures, and keep() decides what it means.
    // A new light picture has no file to equal, and prefers the dark picture (`prefer`) as
    // long as its first capture is within the noise of it: then one the theme does not change
    // comes out with the dark one's pixels. Else it is taken as a new picture.
    const wants = [conn.shot.reference].flat().filter(Boolean);
    const prefer = conn.shot.prefer;
    // With --svg, the SVG of the same clip, read while the page is still as captured
    // (the cut-out on, the menu open, the overlay drawn); a cut-out has no background.
    // Its size is the PNG's: a clip half a pixel past a whole CSS pixel (a menu 168.5
    // wide) is captured a device pixel short of it (168), and an SVG of the whole clip
    // would show the half of an edge the PNG cuts off.
    const picked = async (png) => {
      const text = await textOf(conn, frame);
      refuseUserName(text, name, "the page as captured");
      refuseRoot(text, name, "the page as captured");
      const read = await conn.evaluate(TEXT_IN_CLIP(clip));
      conn.shot.text.whole.push(...(read?.whole ?? []));
      conn.shot.text.cut.push(...(read?.cut ?? []));
      // Noted only for what the picture shows: the page's text in the clip, and the frame's in
      // its own view. A docs page in the help pane names builds in callouts further down
      // (MsgBox's "BETA 1063"), which its body's text holds and the picture does not. A
      // composite has no reading of the clip, and is noted from the whole page.
      const framed = frame ? await inFrame(conn, frame, TEXT_IN_CLIP(null)).catch(() => null) : null;
      const inPicture =
        read && (!frame || framed) ? [read, framed].flatMap((r) => [...(r?.whole ?? []), ...(r?.cut ?? [])]) : null;
      noteShown(inPicture ? inPicture.join("\n") : text, conn.shot.name, name, "the page as captured");
      if (frame) conn.shot.text.whole.push(await inFrame(conn, frame, "document.body.innerText"));
      if (values.svg) {
        const [width, height] = pngSize(png);
        const size = { width: width / SCALE, height: height / SCALE };
        await showRootBoxes(conn);
        conn.shot.svg = await svgOfPage(conn, clip && { ...clip, ...size }, { background: !keep });
        if (holdsUserName(conn.shot.svg.svg, USER)) throw new Error(`the SVG of ${name} holds the Windows user name`);
        refuseRoot(conn.shot.svg.svg, name, "the SVG");
        noteShown(conn.shot.svg.svg, conn.shot.name, name, "the SVG");
      }
      return png;
    };
    // Outside its unsteady regions a capture is compared byte for byte, as everywhere else;
    // one that matches the file or the dark picture there keeps that picture's bytes, so a
    // pixel that flickers does not rewrite the file on every run.
    // With no two captures in a row equal by the end of the budget, the last two within a
    // capture's noise of each other are taken (settleCapture, lib/shot-settle.mjs): in the
    // review sessions' runs up to BETA 1055, 25 of the 32 pictures that failed as changing had
    // only noise between their captures.
    const masks = [...(await unsteadyRects(conn, clip, unsteady)), ...(conn.shot.ignore ?? [])];
    let settled;
    try {
      settled = await settleCapture({
        next: async () => {
          await showRootBoxes(conn);
          const { data } = await conn.send("Page.captureScreenshot", params);
          return Buffer.from(data, "base64");
        },
        decode: decodePng,
        wants,
        prefer,
        rects: masks,
        noise: conn.shot.noise,
        budgetMs: CAPTURE_BUDGET_MS,
        gaps: CAPTURE_GAPS,
        sleep,
        onDiffer: (before, after, i) => {
          if (conn.shot.out)
            writeDiff(conn.shot.name, conn.shot.out, before, after, {
              suffix: `.capture-${i}`,
              labels: { before: `CAPTURE ${i - 1}`, after: `CAPTURE ${i}` },
            });
        },
      });
    } catch (e) {
      throw new Error(`the page for ${name} kept changing: ${e.message}`);
    }
    if (settled.how === "noise")
      say(
        conn.shot.name,
        `${name}: no two captures in a row were equal; took the last two within a capture's noise of each other`,
      );
    return await picked(settled.png);
  } finally {
    await conn.evaluate(shownBoxesBackJs);
    if (keep) await cutoutOff(conn);
  }
}

// ---------------------------------------------------------------- the IDE's page

// Every picture is taken in the IDE's dark theme and again in its Light one (not Classic):
// X.png is the dark picture and X.light.png beside it the light one, and the site shows the
// one for its own theme (builder/theme-pictures.mjs). A setup takes its pictures in dark,
// is switched to Light and takes them again.
const THEMES = ["dark", "light"];
// A shot's `themeWords`: the words its two themes must differ by, for themeTextDifference. A shot
// that shows the list of colour themes shows the theme it is taken in.
const SHOWS_ITS_THEME = { dark: ["Dark"], light: ["Light"] };
// The path of a picture in a theme: the dark one is the path the shot table gives.
const themedOut = (out, theme) => (theme === "dark" ? out : out.replace(/\.png$/, ".light.png"));

// Keeps the user's machine out of the pictures, in the IDE's page only. The IDE
// is started with IDE_FLAGS, so it saves no setting and adds nothing to the
// recent list, now or when it ends; the one call that touches the list and is
// not guarded, RemoveRecentsList, is replaced by a call that does nothing. Then
// the IDE's options go back to their defaults, the saved panel layouts and
// keyboard groups go, the panel features are all allowed, and the recent lists
// are the tool's own. The title bar shows the window maximized, as the host tells the page
// when it maximizes the window (the window itself is left alone: maximizing it would have the
// IDE save its place in the registry). The language is left as the IDE runs it, and so are
// the options the schema does not list. Returns what differed from the defaults.
// The host object is wrapped once a page: a second setup in a shared IDE (--share-ide) runs this
// again, and the rest of it then puts back what the setup before it changed.
const PAGE_DEFAULTS = `(() => {
  window.__shotBlocked = new Set(["RemoveRecentsList"]);
  // The New / Open Project dialog remembers the section it was left on as the setting
  // NEWFRONTPAGE, which is never read or saved here. Its recent lists, twinBASIC's and VB6's,
  // are answered by the defaults hook (scripts/lib/tb-defaults.mjs), the outer wrapper of the
  // host object, from __tbRecents (setRecents) and __tbVb6Recents, before this proxy sees a
  // call. A native picker a shot goes through is answered from __shotAnswers.
  window.__tbRecents = "";
  window.__tbVb6Recents = "";
  window.__shotAnswers = {};
  const FRONT_PAGE = "NEWFRONTPAGE";
  if (!window.__shotProxied) {
    window.__shotProxied = true;
    hostAppObject = new Proxy(hostAppObject, {
      get(target, key) {
        if (window.__shotBlocked.has(key)) return async () => undefined;
        if (Object.hasOwn(window.__shotAnswers, key)) return async () => window.__shotAnswers[key];
        const member = Reflect.get(target, key);
        if (key === "GetIDESetting" || key === "SaveIDESetting") {
          return (...a) => (String(a[0]) === FRONT_PAGE ? Promise.resolve("") : member(...a));
        }
        return member;
      },
    });
  }
  const differed = [];
  for (const o of ideOptionsSchema) {
    const now = JSON.stringify(liveIDEOptions[o.name]);
    if (now !== JSON.stringify(o.default)) differed.push(o.name + " was " + now);
    if (o.default === undefined) delete liveIDEOptions[o.name];
    else liveIDEOptions[o.name] = structuredClone(o.default);
  }
  differed.push(...Object.keys(liveIDEOptions2).filter((k) => k !== "projectExplorerFileMode").map((k) => "panel option " + k));
  liveIDEOptions2 = {};
  syncDockPanelOptions();
  if (Object.keys(customPanelLayouts).length) differed.push("custom panel layouts " + Object.keys(customPanelLayouts).join(","));
  if (activePanelLayoutName !== "<DEFAULT>") differed.push("active panel layout " + JSON.stringify(activePanelLayoutName));
  if (Object.keys(customKeyboardShortcutGroups).length) differed.push("keyboard groups " + Object.keys(customKeyboardShortcutGroups).join(","));
  if (activeKeyboardShortcutGroupNames !== "") differed.push("active keyboard groups " + JSON.stringify(activeKeyboardShortcutGroupNames));
  customPanelLayouts = {};
  activePanelLayoutName = "<DEFAULT>";
  customKeyboardShortcutGroups = {};
  activeKeyboardShortcutGroupNames = "";
  window.HostGetRecentsList = (e) => {
    e.classList.add("frontPageListViewLIST");
    listviewFromArray(e, [], () => {});
  };
  if (!rootMenuMaximize?.classList.contains("isMaximized")) differed.push("the window was not maximized");
  cefWindowChangeNotification("WINDOW-MAXIMIZED");
  changedIdeOptions();
  return JSON.stringify(differed);
})()`;

// The recent list the New / Open Project dialog shows, from the next time it opens: the
// projects' paths, each shown as both its name and its path.
const setRecents = (c, paths) =>
  c.evaluate(`window.__tbRecents =${JSON.stringify(paths.join("?"))};
window.HostGetRecentsList = (e) => {
  e.classList.add("frontPageListViewLIST");
  listviewFromArray(e, ${JSON.stringify(paths.map((p) => ({ name: p, projectPath: p })))}, () => {});
}`);

// ---------------------------------------------------------------- setups

// A setup is one IDE: `start` which opens it and returns the connection,
// `prepare` which brings it to a state the shots start from and returns their
// context, and `port` when it needs a port chosen before it is bound (the help
// add-in's detached window), which its slot then carries; `closing`, when given, runs
// before the IDE ends, whatever happened, to check what only its page can say; `end`,
// when given, runs once the IDE has ended, whatever happened, to check or give back
// what the setup holds (a lease, the registry the Building setups' ActiveX builds wrote
// and cleaned). `noPage` says that the setup has no page: its `start` returns a stand-in
// for the connection, and its shots are `once`. `run` holds the lane,
// its slot (tbbroker: the IDE's private desktop), the work folder and what the
// setup has to put back.

const demoLines = () => readFileSync(DEMO_SOURCE, "utf8").split("\n");

// ---- help

// Whether the help add-in's pane holds the last thing its BuildPane makes: the hidden
// #helpTextFind with textfind.js in it (add-in/Sources/HelpAddIn.twin). Host_OnProjectLoaded
// prints its loaded line just after BuildPane returns.
const helpPaneBuilt = (c) =>
  c.evaluate(`(() => {
  const w = typeof toolWindowsById === "undefined" ? null : toolWindowsById[${JSON.stringify(PANE)}];
  const find = w?.bodyElement?.getRootNode().querySelector("#helpTextFind");
  return !!find && find.innerHTML.length > 0;
})()`);

async function startHelp(run) {
  const { lane, slot, work } = run;
  const files = createStaticHandler(SITE);
  run.server = await serveLoopback((req, res) => files(req, res));
  run.origin = `http://localhost:${run.server.port}`;
  run.step = "build";
  say(run.name, `building ${path.relative(REPO_ROOT, ADDIN)} into a copy of ${ide}`);
  // The add-in as committed, without the help archive, so that the pane's frame
  // loads the site served here (as the help lane does).
  const src = path.join(work, "help-src");
  cpSync(ADDIN, src, {
    recursive: true,
    filter: (f) => ![path.join(ADDIN, "Build"), path.join(ADDIN, "Resources", "HELP")].includes(f),
  });
  await lane.addAddin(src, { show: false });
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, DEMO)}`);
  return lane.open(DEMO, {
    env: {
      TB_DOCS_HELP_SITE: run.origin,
      TB_DOCS_HELP_WINDOW_PORT: String(slot.port),
      // The window's WebView2 at a scale of 1, as the IDE's is (Lane's browserArgs): on
      // a scaled display its DOM snapshot would otherwise be in the display's pixels,
      // and its SVG drawn that much too large. Drawn in software, as the IDE's page is.
      TB_DOCS_HELP_WINDOW_ARGS: `--force-device-scale-factor=1 ${NO_GPU}`,
      TB_DOCS_HELP_REAL_TITLEBAR: "0",
    },
  });
}

async function prepareHelp(run) {
  const { c, origin } = run;
  run.step = "shoot";
  const addinLines = (mark) => linesSince(c, mark, { prefix: "[tbDocsHelp] " });
  // The add-in has loaded once it has printed its loaded line, or, since that line can be
  // gone, once its pane holds what it builds last, a few statements before the line.
  // On BETA 1042 the DEBUG CONSOLE is emptied a second time as the first project opens,
  // after the add-in has printed (BUGS-TO-REPORT.md, console-cleared-at-open).
  const loaded = async () => (await addinLines(null)).some((l) => l.startsWith("loaded")) || (await helpPaneBuilt(c));
  if (!(await waitFor(c, loaded, { timeout: 30000 }))) {
    throw new Error(
      `the add-in neither printed its loaded line nor built its pane: ${JSON.stringify(await addinLines(null))}`,
    );
  }
  await openFile(c, DEMO_FILE, { line: 1, column: 1 });
  run.defaults = JSON.parse(await c.evaluate(PAGE_DEFAULTS));
  await ensureTheme(c, "dark");
  await fixPageSize(c);
  const ctx = {
    c,
    origin,
    windowPort: run.slot.port,
    addinLines,
    results: async () => (await listViewItems(c, { toolWindow: PANE, css: "#helpResults" })).map((i) => i.text),
  };
  ctx.help = helpTakes(ctx);
  return ctx;
}

// ---- project: the demo, with no add-in

async function startProject(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, DEMO)}`);
  return run.lane.open(DEMO);
}

async function prepareProject(run) {
  const { c } = run;
  run.step = "shoot";
  await openFile(c, DEMO_FILE, { line: 1, column: 1 });
  run.defaults = JSON.parse(await c.evaluate(PAGE_DEFAULTS));
  await ensureTheme(c, "dark");
  await fixPageSize(c);
  return { c };
}

// ---- no-project

async function startNoProject(run) {
  run.step = "open";
  say(run.name, "opening the IDE with no project");
  run.lane.includeProjects();
  return run.lane.openNoProject();
}

async function prepareNoProject(run) {
  const { c } = run;
  run.step = "shoot";
  await fixPageSize(c);
  // The splash, then the New / Open Project dialog the IDE starts with. Nothing the page shows
  // changes in the 3 s after it does, and the page's defaults, once set, stay set (BETA 1063).
  if (!(await waitModal(c, "New / Open", { timeout: 60000 }))) throw new Error("the IDE showed no New / Open dialog");
  run.defaults = JSON.parse(await c.evaluate(PAGE_DEFAULTS));
  await closeModal(c, "Cancel");
  await ensureTheme(c, "dark");
  await parkMouse(c);
  await frames(c);
  return { c };
}

// ---- sample: the project made for the pictures

// test/shots/sample is SampleProject, a Standard EXE of a form, a few modules, three
// resources, a string table, a changelog and a licence file, which compiles clean. A
// shot that needs errors edits a module in the page and puts it back. The one file the
// tree does not hold is the template's icon, a binary: it is taken from the install's
// own Standard EXE project, as the New Project dialog would give it.
// The fixture in the work folder, with the template's icon.
function stageSample(run) {
  const src = path.join(run.work, "sample-src");
  cpSync(SAMPLE, src, { recursive: true });
  const template = path.join(run.work, "template");
  unpackProject(path.join(path.dirname(ide), "projects", "_Standard EXE", "projectName.twinproj"), template);
  mkdirSync(path.join(src, "Resources", "ICON"), { recursive: true });
  cpSync(
    path.join(template, "Resources", "ICON", "twinBASIC.ico"),
    path.join(src, "Resources", "ICON", "twinBASIC.ico"),
  );
  return src;
}

async function startSample(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)}`);
  return run.lane.open(stageSample(run));
}

// The sample with another Settings file, test/shots/settings/<variant>.json: the
// references, the warnings and the aliases a Project Settings picture shows. Without the
// VB package the form cannot compile, so the form and the line that shows it go
// (`keepForm` leaves them, for a variant that has the package). `stage`, a folder, is copied
// onto the project as well. The build path is the templates' own: the lane's default is in its
// temporary folder, under the user's, and the dialog draws a row again now and then with the
// project's real value, over any other a shot could set in the page.
const startSettings =
  (variant, { keepForm = false, stage = null } = {}) =>
  async (run) => {
    run.step = "open";
    say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)} with the ${variant} settings`);
    const src = stageSample(run);
    cpSync(path.join(SETTINGS_FIXTURES, `${variant}.json`), path.join(src, "Settings"));
    if (stage) cpSync(stage, src, { recursive: true });
    if (!keepForm) {
      rmSync(path.join(src, "Sources", "frmMain.twin"));
      rmSync(path.join(src, "Sources", "frmMain.tbform"));
      const main = path.join(src, "Sources", "MainModule.twin");
      writeFileSync(main, readFileSync(main, "utf8").replace("frmMain.Show", 'Debug.Print "Hello"'));
    }
    return run.lane.open(src, { buildPath: BD_BUILD_PATH });
  };

async function prepareSample(run) {
  const { c } = run;
  run.step = "shoot";
  run.defaults = JSON.parse(await c.evaluate(PAGE_DEFAULTS));
  // the Project Explorer starts in the file view whatever the IDE saved (in the page only)
  await c.evaluate("switchToProjectExplorerFileMode()");
  await ensureTheme(c, "dark");
  await fixPageSize(c);
  await parkMouse(c);
  return { c };
}

// The Fusion references make the compiler write a line to the DEBUG CONSOLE that names
// the temporary folder ("[BUILD] failed to build Fusion server file '<the work folder>...", or
// "successfully built" where it can be),
// so the console is emptied with a click on its Clear button, once the line is in and the
// project ready: nothing more is written after (BETA 1063).
const FUSION_SERVER_JS = `(debugConsoleContent?.dataNodes ?? []).some((e) => String(e).includes("Fusion server file"))`;
async function prepareFusion(run) {
  const ctx = await prepareSample(run);
  const { c } = run;
  if (
    !(await waitFor(c, () => c.evaluate(`${FUSION_SERVER_JS} && ${PROJECT_READY_JS}`), {
      timeout: 30000,
      interval: 50,
    }))
  ) {
    throw new Error("the Fusion project wrote no line about its server file, or did not become ready");
  }
  const b = await rectOf(c, '[title="Clear Debug Console"]');
  if (!b) throw new Error("the DEBUG CONSOLE has no Clear button");
  await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
  if (!(await waitFor(c, async () => !(await c.evaluate(FUSION_SERVER_JS)), { timeout: 5000, interval: 20 }))) {
    throw new Error("the DEBUG CONSOLE's Clear button left the Fusion line");
  }
  await parkMouse(c);
  return ctx;
}

// ---- global-search: the Global Search add-in that the install ships, its DLL copied into the
// copy's addins\win32 (never into the install, nor into %APPDATA%) and loaded, with Sample 15's
// project open, as the pictures have always had it. Since BETA 1049 the shipped DLL is newer than
// Sample 15, whose source is the add-in as it was, so the pictures take the DLL, not the sample.
// Its options and its history are saved with SaveSetting, under GS_SETTINGS, which the run
// records first and puts back.

// Puts the install's own Global Search DLL into the lane's copy of the install; returns Sample
// 15's exported tree, the project the setup opens.
async function buildGlobalSearch(run) {
  const { lane } = run;
  run.step = "build";
  say(run.name, `copying the Global Search add-in of ${ide} into a copy of it`);
  // the install is only read: its DLL is copied, and the sample exported into the work folder
  lane.placeAddin(path.join(path.dirname(ide), "addins", "win32", "tbGlobalSearchAddIn1.dll"));
  return lane.exportSample("Sample 15");
}

// Waits for the add-in's button on the toolbar, which says it has loaded.
async function globalSearchLoaded(c) {
  if (!(await waitFor(c, () => rectOf(c, `#${GS_BUTTON}`), { timeout: 30000, interval: 100 }))) {
    throw new Error("the Global Search add-in put no button on the toolbar");
  }
}

async function startGlobalSearch(run) {
  const src = await buildGlobalSearch(run);
  run.step = "open";
  say(run.name, "opening Sample 15");
  return run.lane.open(src);
}

async function prepareGlobalSearch(run) {
  await globalSearchLoaded(run.c);
  return prepareSample(run);
}

// ---- sample6: Sample 6, the CustomControls sample, exported from the install and open

async function startSample6(run) {
  run.step = "open";
  say(run.name, "opening Sample 6");
  return run.lane.open(run.lane.exportSample("Sample 6"));
}

// ---- designer: the sample with test/shots/designer's forms staged onto it (in the work
// folder only: test/shots/sample is not changed, so the sample's pictures do not move), and
// the Global Search add-in built into the copy, as global-search builds it, for the toolbar
// with a form open. MyForm is empty; frmControls holds two command buttons, for the Format
// menu; frmAnchors a TextBox and frmQRCode a QR code. The report is added by the IDE itself,
// as a person adds one (designerShots). A second icon, MyOwnIcon.ico, is the template's icon
// under another name. `forms` is the same project without the add-in, for the pictures of
// the panels with a control (formShots). test/shots/designer/webview2 holds a form with a
// WebView2 control, which only the settings-webview2 setup stages: the others have no
// WebView2 package.

async function startDesigner(run, { addin = true } = {}) {
  if (addin) await buildGlobalSearch(run);
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)} with ${path.relative(REPO_ROOT, DESIGNER)}`);
  const src = stageSample(run);
  cpSync(DESIGNER, src, { recursive: true, filter: (f) => f !== DESIGNER_WEBVIEW2 });
  const icons = path.join(src, "Resources", "ICON");
  cpSync(path.join(icons, "twinBASIC.ico"), path.join(icons, "MyOwnIcon.ico"));
  return run.lane.open(src);
}

// Every five seconds the page compares the device pixel ratio with the one it loaded at, and
// on a change covers each open designer with RESYNC until it is pressed. The ratio is the
// tool's own (fixPageSize), so the page is told it is the one it has. No designer is open yet.
async function prepareWithDesigners(run) {
  const ctx = await prepareSample(run);
  await run.c.evaluate("currentDPI = window.devicePixelRatio");
  return ctx;
}

async function prepareDesigner(run) {
  await globalSearchLoaded(run.c);
  return prepareWithDesigners(run);
}

// ---- customcontrols: test/shots/customcontrols, CustomControlsDemo, a project referencing
// the CustomControls package with two custom controls of its own, MyGrid and MyButton (named
// so that they are not taken for the package's WaynesGrid and WaynesButton, which the Toolbox
// lists beside them), on a CustomControls form, frmCustom: the CustomControls tutorial's
// property sheet pictures. Their members have the tutorial's names. The controls' Toolbox
// images are the package's own, taken from the install's copy of the package under the names
// the classes' [CustomControl] attributes give.

async function startCustomControls(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, CUSTOMCONTROLS)}`);
  const src = path.join(run.work, "customcontrols-src");
  cpSync(CUSTOMCONTROLS, src, { recursive: true });
  const packages = path.join(path.dirname(ide), "packages");
  const pkg = readdirSync(packages).find((d) => d.endsWith("_CustomControlsPackage"));
  if (!pkg) throw new Error(`the install has no CustomControls package in ${packages}`);
  const unpacked = path.join(run.work, "customcontrols-package");
  unpackProject(path.join(packages, pkg, "Package.twinproj"), unpacked);
  mkdirSync(path.join(src, "Miscellaneous"), { recursive: true });
  for (const [from, to] of [
    ["frmGrid.png", "MyGrid.png"],
    ["frmButton.png", "MyButton.png"],
  ]) {
    cpSync(path.join(unpacked, "Miscellaneous", from), path.join(src, "Miscellaneous", to));
  }
  return run.lane.open(src);
}

// ---- code: the sample with test/shots/code staged onto it (in the work folder only): a module
// with a conditional-compilation block (the Compiler Constants page) and a module with a
// [Flags] enumeration (the Attributes page), for the pictures of the editor alone.

async function startCode(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)} with ${path.relative(REPO_ROOT, CODE)}`);
  const src = stageSample(run);
  cpSync(CODE, src, { recursive: true });
  return run.lane.open(src);
}

// ---- sample9: Sample 9, the ActiveX WebView2 + Monaco sample, exported from the install and
// open: the code of its WebView_Create handler, for the WebView2 tutorial.

async function startSample9(run) {
  run.step = "open";
  say(run.name, "opening Sample 9");
  return run.lane.open(run.lane.exportSample("Sample 9"));
}

// ---- featuremap: test/shots/featuremap, FeatureTour, a Standard EXE of a class with a long
// function, a module and a user-defined type, with three variables declared without a type
// (warnings): the whole window with twelve of the IDE's features named.

async function startFeatureMap(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, FEATUREMAP)}`);
  const src = path.join(run.work, "featuremap-src");
  cpSync(FEATUREMAP, src, { recursive: true });
  return run.lane.open(src);
}

// ---- code-chapter: FeatureTour, the Inventory project of the feature map, with
// test/shots/codechapter's files staged onto it (in the work folder only: the feature map does
// not move), for the pictures of the "Writing code" chapter, all of one project. Helpers is a
// module with an enumeration, a hexadecimal constant of the wrong width and a variable ReDim
// declares; Ev and Ev2 are classes with events, one file; Watcher a class with WithEvents fields
// of both, handling one event of the first. The project's warnings are set as a person sets them
// in Project Settings, so that DIAGNOSTICS has a hint and an information message as well as the
// feature map's warnings: TB0016 (ReDim declares a variable) a hint, TB0012 (a hexadecimal
// literal of the wrong width) information. The project compiles clean; the one error its
// pictures show is put in by the shot, in the page only.
const CODE_CHAPTER = path.join(REPO_ROOT, "test", "shots", "codechapter");
const CODE_CHAPTER_WARNINGS = { errors: [], hints: ["TB0016"], ignored: [], info: ["TB0012"], warnings: [] };

// ---- debugging: the same project with test/shots/debugging staged onto it as well, for the
// "Running and debugging" chapter: a module, Checks, with the chapter's FillTable (a Subscript
// error on its fourth pass), a Sub that starts a short ping with Shell, and a Sub that waits a
// minute at most. It is a setup of its own, so that the Writing code chapter's pictures (whose
// combo boxes list the project's modules) do not change.
const DEBUGGING = path.join(REPO_ROOT, "test", "shots", "debugging");

async function startCodeChapter(run, { extra = null } = {}) {
  run.step = "open";
  const what = [CODE_CHAPTER, ...(extra ? [extra] : [])].map((d) => path.relative(REPO_ROOT, d)).join(" and ");
  say(run.name, `opening ${path.relative(REPO_ROOT, FEATUREMAP)} with ${what}`);
  const src = path.join(run.work, extra ? "debugging-src" : "codechapter-src");
  cpSync(FEATUREMAP, src, { recursive: true });
  cpSync(CODE_CHAPTER, src, { recursive: true });
  if (extra) cpSync(extra, src, { recursive: true });
  const file = path.join(src, "Settings");
  const settings = JSON.parse(readFileSync(file, "utf8"));
  settings["project.warnings"] = CODE_CHAPTER_WARNINGS;
  writeFileSync(file, `${JSON.stringify(settings, null, "\t")}\n`);
  return run.lane.open(src);
}

// ---- forms-chapter: test/shots/forms, FormsDemo, for the pictures of the "Designing forms and
// reports" chapter (formsChapterShots): a form with a menu and controls of a few kinds, a
// Frame holding a TextBox, a control array, and a report with controls in two of its bands.
const FORMS_CHAPTER = path.join(REPO_ROOT, "test", "shots", "forms");

async function startFormsChapter(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, FORMS_CHAPTER)}`);
  const src = path.join(run.work, "forms-src");
  cpSync(FORMS_CHAPTER, src, { recursive: true });
  return run.lane.open(src);
}

// The IDE's desktop, where a previewed form's window shows, and a folder for its captures.
async function prepareFormsChapter(run) {
  const ctx = await prepareWithDesigners(run);
  ctx.desktop = run.lane.desktop;
  ctx.windows = path.join(run.work, "windows");
  mkdirSync(ctx.windows, { recursive: true });
  return ctx;
}

// ---- tour: FormsDemo again, for the one picture of the IDE's landing page. Its status bar is in
// the picture, so the compiler starts on no licence key, as in community. The DEBUG CONSOLE in
// the picture names the project's file, so the project is on a folder of the tool's own, which
// every picture shows under SHOWN_ROOT, and removed at the end (endBuilding).
async function startTour(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, FORMS_CHAPTER)}`);
  const src = path.join(run.work, "forms-src");
  cpSync(FORMS_CHAPTER, src, { recursive: true });
  return run.lane.open(src, { folder: runFolder(run, "Tour") });
}

async function prepareTour(run) {
  const ctx = await prepareFormsChapter(run);
  await communityCompiler(run);
  return ctx;
}

// ---- projects: test/shots/projects, MyProject, for the pictures of the "Projects and files"
// chapter (projectsShots): a form, a .bas module, a module and a class in a Helpers folder, a
// manifest, and two binaries, so not in the fixture: Resources/ICON/AppIcon.ico, the install's
// template icon under another name, and Resources/BITMAP/Logo.bmp, the same picture as a bitmap. projects-refs is the same project with two references
// changed, as the Settings file of a project can hold them: Microsoft Scripting Runtime with its
// symbol overridden as SR, and a type library that is not on the machine, which makes the IDE
// open Project Settings by itself once the project is loaded. projects-start is the IDE with no
// project, for the Recent tab.
const PROJECTS = path.join(REPO_ROOT, "test", "shots", "projects");
const MISSING_LIBRARY = {
  id: "{0BADC0DE-1234-4321-ABCD-0123456789AB}",
  lcid: 0,
  name: "Charts Library",
  path32: "C:\\Libraries\\Charts.tlb",
  path64: "C:\\Libraries\\Charts.tlb",
  versionMajor: 1,
  versionMinor: 0,
};

function stageProjects(run, { refs = false } = {}) {
  const src = path.join(run.work, "projects-src");
  cpSync(PROJECTS, src, { recursive: true });
  const template = path.join(run.work, "template");
  unpackProject(path.join(path.dirname(ide), "projects", "_Standard EXE", "projectName.twinproj"), template);
  mkdirSync(path.join(src, "Resources", "ICON"), { recursive: true });
  cpSync(path.join(template, "Resources", "ICON", "twinBASIC.ico"), path.join(src, "Resources", "ICON", "AppIcon.ico"));
  mkdirSync(path.join(src, "Resources", "BITMAP"), { recursive: true });
  const icon = readFileSync(path.join(src, "Resources", "ICON", "AppIcon.ico"));
  writeFileSync(path.join(src, "Resources", "BITMAP", "Logo.bmp"), bitmapOfIcon(icon));
  const file = path.join(src, "Settings");
  const settings = JSON.parse(readFileSync(file, "utf8"));
  // Export Project's folder, a folder of the tool's own (PACKAGE_ROOT), which the export makes
  settings["project.exportPath"] = PJ_EXPORT();
  if (refs) {
    const list = settings["project.references"];
    const scripting = list.find((r) => r.name === "Microsoft Scripting Runtime");
    scripting.overrideSymbol = "SR";
    list.push(MISSING_LIBRARY);
  }
  writeFileSync(file, `${JSON.stringify(settings, null, "\t")}\n`);
  return src;
}

// With `addins`, the add-ins the IDE ships are in the lane's copy of the install first, as the addins
// setup has them: projects-addins, for the right-click menu's Open with, which the IDE shows only when
// an add-in offers an editor for the file (owner, 2026-12-17).
const startProjects =
  ({ refs = false, addins = false } = {}) =>
  async (run) => {
    run.step = "open";
    if (addins)
      for (const dll of SHIPPED_ADDINS) run.lane.placeAddin(path.join(path.dirname(ide), "addins", "win32", dll));
    say(run.name, `opening ${path.relative(REPO_ROOT, PROJECTS)}${refs ? " with two references changed" : ""}`);
    return run.lane.open(stageProjects(run, { refs }));
  };

// Project Settings, which the IDE opens by itself a second or so after it loads a project with
// a reference it cannot load, closed with Cancel, so that the shots start with nothing open.
async function prepareProjectsRefs(run) {
  const ctx = await prepareSample(run);
  if (await waitModal(run.c, "Project Settings", { timeout: 15000 })) {
    await dialogStill(run.c, { ms: 500 });
    await closeModal(run.c, "Cancel");
  }
  return ctx;
}

// ---- community: the demo with the compiler started on no licence key, the status bar's
// COMMUNITY EDITION badge as the IDE draws it for a key that is not there (the Community
// Edition), and its LIMITED services badge while a compiler starts.The IDE reads the key from its settings into
// the page's `licenceKey` and passes it to each compiler it starts, which answers with the
// edition. The key is emptied in the page only, and the compiler restarted with the toolbar's
// button, as a key removed in IDE Options would be: the setting itself is never read, changed
// or removed by the tool, and the page's call that would save one is one PAGE_DEFAULTS has made
// do nothing (the compiler hands back the key it was given, which is then the page's own, so
// the IDE has nothing to save anyway).

async function prepareCommunity(run) {
  const ctx = await prepareProject(run);
  await communityCompiler(run);
  return ctx;
}

async function communityCompiler(run) {
  const { c } = run;
  if (
    !(await waitFor(c, () => c.evaluate("licenceIsSet === true && !!compilerLicence.innerText"), {
      timeout: 60000,
      interval: 250,
    }))
  ) {
    throw new Error("the compiler never answered the licence check");
  }
  await c.evaluate(`licenceKey = ""`);
  say(run.name, "restarting the compiler with no licence key, in the page only");
  await run.lane.restartCompiler();
  const community = await waitFor(c, () => c.evaluate(`compilerLicence.innerText === "COMMUNITY EDITION"`), {
    timeout: 60000,
    interval: 250,
  });
  if (!community) throw new Error("the compiler started with no key, and the licence badge is not COMMUNITY EDITION");
  await clearUserFromConsole(c);
}

// A compiler's restart writes a line to the DEBUG CONSOLE that names the project's folder,
// which is under the Windows user's: while the page shows the user name, the console's Clear
// button is pressed (a real click), and the page given time to empty it.
async function clearUserFromConsole(c) {
  const shows = async () => (await textOf(c)).toLowerCase().includes(USER.toLowerCase());
  for (let i = 0; i < 5 && (await shows()); i++) {
    const b = await rectOf(c, '[title="Clear Debug Console"]');
    if (!b) throw new Error("the DEBUG CONSOLE has no Clear button");
    await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
    await waitFor(c, async () => !(await shows()), { timeout: 10000, interval: 200 });
  }
  await parkMouse(c);
  await frames(c);
}

const SETUPS = {
  help: { port: true, start: startHelp, prepare: prepareHelp },
  "global-search": { start: startGlobalSearch, prepare: prepareGlobalSearch },
  sample6: { start: startSample6, prepare: prepareSample },
  designer: { start: startDesigner, prepare: prepareDesigner },
  forms: { start: (run) => startDesigner(run, { addin: false }), prepare: prepareWithDesigners },
  "forms-chapter": { start: startFormsChapter, prepare: prepareFormsChapter },
  "toolbox-icons": { start: startFormsChapter, prepare: prepareFormsChapter },
  tour: { start: startTour, prepare: prepareTour, end: endBuilding },
  projects: { start: startProjects(), prepare: prepareSample },
  "projects-refs": { start: startProjects({ refs: true }), prepare: prepareProjectsRefs },
  "projects-addins": { start: startProjects({ addins: true }), prepare: prepareAddins },
  "projects-start": { start: startNoProject, prepare: prepareNoProject },
  building: { start: (run) => startBuilding("exe", "Building")(run), prepare: prepareSample, end: endBuilding },
  "building-new": { start: startNoProject, prepare: prepareBuildingNew },
  "building-ax": {
    // it registers a class for the current user, which an Office setup beside it would find
    async start(run) {
      await takeOfficeTurn(run);
      return startBuilding("ax", "BuildingActiveX")(run);
    },
    prepare: prepareBuildingAx,
    async end(run) {
      try {
        await endBuilding(run);
      } finally {
        run.releaseOffice?.();
      }
    },
  },
  "building-hklm": { start: startBuildingHklm, prepare: prepareNoProject, end: endBuilding },
  "building-llvm": {
    start: (run) =>
      startBuilding("exe", "BuildingLLVM", { settings: { "compiler.buildOptions": "+llvm" }, llvm: true })(run),
    prepare: prepareBuildingLlvm,
    end: endBuilding,
  },
  "building-pkg": {
    start: (run) => startBuilding("pkg", "BuildingPackage")(run),
    prepare: prepareBuildingPkg,
    end: endBuilding,
  },
  "starting-first-run": { start: startFirstRun, prepare: prepareFirstRun, end: endFirstRun },
  starting: { start: startStarting, prepare: prepareStarting, end: endBuilding },
  "starting-new": { start: startStarting, prepare: prepareStarting, end: endBuilding },
  "starting-boxes": { start: startStarting, prepare: prepareStarting, end: endBuilding },
  troubleshooting: {
    start: startTroubleshooting,
    prepare: prepareTroubleshooting,
    closing: closingTroubleshooting,
    end: endBuilding,
  },
  "troubleshooting-box": { noPage: true, start: startMissingDll, prepare: prepareMissingDll, end: endMissingDll },
  customcontrols: { start: startCustomControls, prepare: prepareWithDesigners },
  code: { start: startCode, prepare: prepareSample },
  sample9: { start: startSample9, prepare: prepareSample },
  "sample9-access": officeHostSetup(startSample9Access, prepareSample9Access, closingSample9Access),
  "sample5-excel": officeHostSetup(startSample5Excel, prepareOfficeHost, closingSample5Excel),
  "sample4-access": officeHostSetup(startSample4Access, prepareOfficeHost, closingSample4Access),
  "sample3-excel": officeHostSetup(startSample3Excel, prepareOfficeHost, closingSample3Excel),
  sample2: { start: startSampleN(2), prepare: prepareSample },
  sample3: { start: startSampleN(3), prepare: prepareSample },
  sample4: { start: startSampleN(4), prepare: prepareSample },
  sample5: { start: startSampleN(5), prepare: prepareSample },
  sample7: { start: startSampleN(7), prepare: prepareSample },
  sample18: { start: startSampleN(18), prepare: prepareSampleIde },
  sample21: { start: startSampleN(21), prepare: prepareSampleIde },
  sample23: { start: startSampleN(23), prepare: prepareSampleIde },
  featuremap: { start: startFeatureMap, prepare: prepareSample },
  "code-chapter": { start: startCodeChapter, prepare: prepareSample },
  debugging: { start: (run) => startCodeChapter(run, { extra: DEBUGGING }), prepare: prepareSample },
  assert: { start: startAssert, prepare: prepareSample },
  project: { start: startProject, prepare: prepareProject },
  community: { start: startProject, prepare: prepareCommunity },
  splash: { start: startProject, prepare: prepareProject },
  sample: { start: startSample, prepare: prepareSample },
  settings: { start: startSettings("base"), prepare: prepareSample },
  "settings-symbols": { start: startSettings("symbols"), prepare: prepareSample },
  "settings-version": { start: startSettings("versioninfo"), prepare: prepareSample },
  "settings-webview2": {
    start: startSettings("webview2", { keepForm: true, stage: DESIGNER_WEBVIEW2 }),
    prepare: prepareWithDesigners,
  },
  "settings-fusion": { start: startSettings("fusion"), prepare: prepareFusion },
  glyphs: { start: startSample, prepare: prepareSample },
  "no-project": { start: startNoProject, prepare: prepareNoProject },
  programs: { start: startPrograms, prepare: preparePrograms },
  vbflexgrid: {
    start: (run) => startWithPackages(run, FLEXGRID),
    prepare: (run) => preparePrograms(run, "FlexGridShots"),
  },
  xcalendar: {
    start: (run) => startWithPackages(run, XCALENDAR_SHOTS),
    prepare: (run) => preparePrograms(run, "XCalendarShots"),
  },
  vbccr: {
    start: (run) => startWithPackages(run, VBCCR_SHOTS),
    prepare: (run) => preparePrograms(run, "VBCCRShots"),
  },
  dialogs: {
    start: (run) => startWithPackages(run, DIALOG_SHOTS),
    prepare: (run) => preparePrograms(run, "DialogShots"),
  },
  vb: { start: (run) => startPrograms(run, VB_SHOTS), prepare: (run) => preparePrograms(run, "VBShots") },
  commonctls: {
    start: (run) => startPrograms(run, COMMONCTLS_SHOTS),
    prepare: (run) => preparePrograms(run, "CommonCtlsShots"),
  },
  webview2: {
    start: (run) => startPrograms(run, WEBVIEW2_SHOTS),
    prepare: (run) => preparePrograms(run, "WebView2Shots"),
  },
  cef: { start: startCef, prepare: prepareCef },
  waynes: {
    start: (run) => startPrograms(run, WAYNES_SHOTS),
    prepare: (run) => preparePrograms(run, "WaynesShots"),
  },
  "smp-0": sampleSetup("0"),
  "smp-1": sampleSetup("1"),
  "smp-1a": sampleSetup("1a"),
  "smp-1b": sampleSetup("1b"),
  "smp-2": sampleSetup("2"),
  "smp-6": sampleSetup("6"),
  "smp-8": sampleSetup("8"),
  "smp-17": sampleSetup("17"),
  "smp-19": sampleSetup("19"),
  "smp-20": sampleSetup("20"),
  "smp-22": sampleSetup("22"),
  tbide: { start: startTbIde, prepare: prepareTbIde, end: endBuilding },
  "tbide-sample10": { start: startTbIdeSample10, prepare: prepareTbIdeSample10 },
  ...Object.fromEntries(
    [11, 12, 13, 14, 15, 16].map((n) => [
      `sample-addin-${n}`,
      { start: startSampleAddin(n), prepare: prepareSampleAddin(n) },
    ]),
  ),
  addins: { start: startAddins, prepare: prepareAddins },
  codelens: { start: startCodeLens, prepare: prepareSample },
  memory: { start: startMemory, prepare: prepareSample },
  package: { start: startPackage, prepare: prepareSample },
  fusion: { start: startFusion, prepare: prepareSample },
  "package-server": { start: startPackageServer, prepare: preparePackageServer },
  "settings-linked": { start: startSettings("linked"), prepare: prepareSample },
  "package-check": { start: startPackageCheck, prepare: prepareSample },
  import: { start: startImport, prepare: prepareSample },
  webpage: { start: startProject, prepare: prepareWebpage },
  web: { start: startWeb, prepare: prepareWeb },
};

// ---------------------------------------------------------------- the shots of the no-project setup

// A menu, as a cut-out: the bar item and its drop-down, and the submenu of an
// item when one is hovered. The menus carry a 1 px outline outside their
// border box, so the clip is grown by it, which is also what rounds their
// corners: the outline's corner is what fills the pixel the border's curve leaves.
const OUTLINE = 1;
// `before(c)` brings the IDE to the state the menu is shown in, after every menu is closed,
// and `after(c)`, when given, takes it out of that state once the menu is closed. `check(c)`,
// when given, runs with the menu open and fails the picture by throwing. `out` is the picture's
// path when it is not the Menu pages' folder.
function menuShot(
  name,
  top,
  item = null,
  { subOnly = false, setup = "no-project", before = null, after = null, check = null, out = null } = {},
) {
  return {
    out: out ?? `IDE/Menu/Images/${name}.png`,
    setup,
    async take({ c }) {
      await resetUi(c);
      try {
        if (before) await before(c);
        const drop = await openMenu(c, top, { close: !before });
        const title = await rectOf(c, `#${TOP[top]}`);
        const sub = item ? await hoverItem(c, item) : null;
        if (check) await check(c);
        let area;
        let keep;
        if (subOnly) {
          area = grow(sub, OUTLINE);
          keep = ["#contextMenuSUB"];
        } else {
          const u = sub ? union(union(title, drop), sub) : union(title, drop);
          // the outline is outside the sides and the bottom; the bar is above
          area = { x: u.x - OUTLINE, y: u.y, width: u.width + 2 * OUTLINE, height: u.height + OUTLINE };
          keep = [`#${TOP[top]}`, "#contextMenu", ...(sub ? ["#contextMenuSUB"] : [])];
        }
        return await capture(c, name, snapOut(area), { keep });
      } finally {
        await closeMenus(c);
        if (after) await after(c);
      }
    },
  };
}

// The menu bar on its own, at a width that puts the window buttons beside the titles.
const menuBarShot = {
  out: "IDE/Menu/Images/Menu.png",
  setup: "no-project",
  async take({ c }) {
    await resetUi(c);
    try {
      await c.send("Emulation.setDeviceMetricsOverride", {
        width: 611,
        height: IDE_SIZE.height,
        deviceScaleFactor: SCALE,
        mobile: false,
      });
      await frames(c);
      await closeMenus(c);
      const bar = await rectOf(c, "#rootMenu1");
      if (!bar) throw new Error("the page has no menu bar");
      return await capture(c, "Menu", snapOut(bar, 611, IDE_SIZE.height), { away: () => parkMouse(c) });
    } finally {
      await c.send("Emulation.setDeviceMetricsOverride", { ...IDE_SIZE, deviceScaleFactor: SCALE, mobile: false });
      await frames(c);
    }
  },
};

// dialogStill of lib/shot-menus.mjs, which says in the setup's lines when it gives up.
const dialogStill = (c, options = {}) => untilStill(c, { report: (text) => say(c.shot.name, `  ${text}`), ...options });

// The top dialog's box, opaque (its shadow falls outside), or `clipOf(box)` of it.
// `annotate`, a shot's list of primitives (svgshot/annotate.mjs), is drawn over
// the page for the capture and taken off again however that goes; the clip grows to
// hold what it drew.
async function dialogShot(c, name, clipOf = (m) => m, annotate = null, { unsteady = null } = {}) {
  await c.evaluate("document.activeElement?.blur?.()");
  await frames(c);
  const box = (await modals(c)).pop();
  if (!box) throw new Error(`no dialog is open for ${name}`);
  let area = await clipOf(box);
  try {
    if (annotate) {
      const { box: drawn } = await annotateOver(c, annotate);
      if (drawn) area = union(area, drawn);
    }
    return await capture(c, name, snapOut(area), { away: () => parkMouse(c), unsteady });
  } finally {
    if (annotate) await unannotate(c);
  }
}

// The two "See your logo here!" boxes of the VIP Gold supporters on About and the splash, the
// last two of the logos: their gradient is dithered differently from capture to capture, by a
// level or two over thousands of pixels, beyond a capture's noise (owner: unsteady).
const VIP_GOLD_SPARES = [{ on: { css: ".vipGoldX:nth-last-child(2)" } }, { on: { css: ".vipGoldX:last-child" } }];

// inDialog of lib/shot-menus.mjs, its wait the one above: still for `still` milliseconds.
const inDialog = (c, { still = 250, ...dialog }, run) =>
  openedDialog(c, { ...dialog, settle: () => dialogStill(c, { ms: still }) }, run);

// The New / Open Project dialog, with no VB6 tab (the tool's own recent lists).
const inNewProject = (c, run) => inDialog(c, { command: "tbProject_New", title: "New / Open", close: "Cancel" }, run);

const dialogOut = (dir, name) => `${dir}/Images/${name}.png`;

// `annotate`: the primitives drawn over the picture (svgshot/annotate.mjs). `recents`: the
// recent list, set before the dialog opens, since it reads the list as it opens, and emptied
// again afterwards.
const newProjectShot = (
  name,
  prepare = async () => {},
  { out = dialogOut("IDE", name), annotate = null, recents = null } = {},
) => ({
  out,
  setup: "no-project",
  annotate,
  async take({ c }) {
    if (recents) await setRecents(c, recents);
    try {
      return await inNewProject(c, async () => {
        await prepare(c);
        return dialogShot(c, name, undefined, annotate);
      });
    } finally {
      if (recents) await setRecents(c, []);
    }
  },
});

// A section of the dialog's rail (New, Samples, Recent), with a real click on its name.
const dialogSection = async (c, title) => {
  await clickInModal(c, title, ".fp2-railItemText");
  await dialogStill(c);
};
const samplesTab = (c) => dialogSection(c, "Samples");

// Scrolls the Samples section until the sample whose name starts with `title` ("Sample 10.",
// as the IDE lists it: its card shows the name without the number) is `above` pixels under
// the section's top edge.
async function scrollSamples(c, title, above = 12) {
  const found = await c.evaluate(`(() => {
  const l = document.querySelector("#fp2root .fp2-content");
  const it = [...l.querySelectorAll(".fp2-card")].find((e) => e.fp2Item?.name.startsWith(${JSON.stringify(title)}));
  if (!it) return false;
  l.scrollTop += it.getBoundingClientRect().top - l.getBoundingClientRect().top - ${above};
  return true;
})()`);
  if (!found) throw new Error(`the Samples section lists no ${title}`);
  await frames(c);
}

// Anchors in the New / Open Project dialog, for the annotations of its pictures: a card by the
// name it shows (a sample's without its number), that name alone, and a section of the rail.
const NEW_TILE = (title) => ({ css: "#fp2root .fp2-card", text: title });
const SAMPLE_TITLE = (title) => ({ css: "#fp2root .fp2-cardName", text: title, own: true });
// The Samples section scrolled so that a sample's row of cards is the second shown, the row
// above it whole and no part of the one before: a gap (10 px) and one row (a card of 66 and a
// gap of 10).
const SECOND_ROW = 10 + 66 + 10;
const DIALOG_TAB = (title) => ({ css: "#fp2root .fp2-railItem", text: title });

// A row of the Recent section whose project path is `path`: its point a third of the way in.
const recentRow = (c, path) =>
  c.evaluate(`(() => {
  const e = [...document.querySelectorAll("#fp2root .fp2-row")].find((x) => x.getBoundingClientRect().width && x.fp2Item?.projectPath === ${JSON.stringify(path)});
  const r = e && e.getBoundingClientRect();
  return r ? { x: r.x + r.width / 3, y: r.y + r.height / 2 } : null;
})()`);

const dialogShots = [
  newProjectShot("New_Project"),
  newProjectShot("New_Project_Samples", samplesTab),
  newProjectShot("New_Project_Recent_1", (c) => dialogSection(c, "Recent")),
  // two made-up projects, as a reader's list would hold (owner: not blank entries, which no
  // reader sees); paths of no machine's user
  newProjectShot("New_Project_Recent_2", (c) => dialogSection(c, "Recent"), {
    recents: ["C:\\Projects\\InvoiceManager\\InvoiceManager.twinproj", "D:\\Work\\ImageViewer\\ImageViewer.twinproj"],
  }),
  {
    out: dialogOut("IDE", "Components_Message"),
    setup: "no-project",
    take: ({ c }) =>
      inDialog(c, { command: "tbToolbox_ShowMoreComponents", title: "twinBASIC", close: "OK" }, () =>
        dialogShot(c, "Components_Message"),
      ),
  },
  {
    // With a project open: with none, the two font rows read "<font list
    // unavailable: load a project first>" in place of their lists.
    out: dialogOut("IDE/Menu", "Menu_Tools_IDEOptions"),
    setup: "project",
    themeWords: SHOWS_ITS_THEME,
    take: ({ c }) =>
      inDialog(c, { command: "tbIde_ShowIDEOptions", title: "IDE Options", close: "Close" }, () =>
        dialogShot(c, "Menu_Tools_IDEOptions"),
      ),
  },
  {
    // The LLVM rows of IDE Options, the default thread count among them: the group Compiler,
    // which holds those three rows, from the title bar to the end of its section.
    out: "LLVM/Images/llvmdoc2.png",
    setup: "project",
    take: ({ c }) =>
      inDialog(c, { command: "tbIde_ShowIDEOptions", title: "IDE Options", close: "Close" }, async () => {
        await settingsGroup(c, "Compiler", "tbis");
        const rows = await c.evaluate(
          `[...document.querySelectorAll(".tbis-optionRow")].filter((r) => r.getBoundingClientRect().height).map((r) => r.dataset.optionId).join(" ")`,
        );
        if (rows !== "llvmThreadCount llvmSlowThresholdMs llvmKeepCacheAlive") {
          throw new Error(`IDE Options' Compiler shows other rows than the LLVM ones: ${rows}`);
        }
        const s = await shownRect(c, ".tbis-settingsPane .tbis-groupSection");
        return dialogShot(c, "llvmdoc2", (m) => ({
          x: m.x,
          y: m.y,
          width: m.width,
          height: s.y + s.height + 14 - m.y,
        }));
      }),
  },
  {
    out: dialogOut("IDE/Menu", "Menu_Window_KeyboardShortcuts_ManageKeyboardShortcuts"),
    setup: "no-project",
    take: ({ c }) =>
      inDialog(
        c,
        { command: "tbKeyboardShortcuts_ShowManageKeyboardShortcuts", title: "Manage Keyboard", close: "Cancel" },
        () => dialogShot(c, "ManageKeyboardShortcuts"),
      ),
  },
  {
    out: dialogOut("IDE/Menu", "Menu_Window_KeyboardShortcuts_ManageKeyboardShortcuts_1"),
    setup: "no-project",
    take: ({ c }) =>
      inDialog(
        c,
        { command: "tbKeyboardShortcuts_ShowManageKeyboardShortcuts", title: "Manage Keyboard", close: "Cancel" },
        async () => {
          await clickInModal(c, "Edit as JSON");
          await dialogStill(c);
          return dialogShot(c, "ManageKeyboardShortcuts_1");
        },
      ),
  },
  {
    out: dialogOut("IDE/Menu", "Menu_Window_PanelLayouts_ManagePanelLayouts_Default"),
    setup: "no-project",
    take: ({ c }) =>
      inDialog(c, { command: "tbPanels_ShowManagePanelLayouts", title: "Manage Panel", close: "Cancel" }, () =>
        dialogShot(c, "ManagePanelLayouts_Default"),
      ),
  },
  {
    out: dialogOut("IDE/Menu", "Menu_Window_PanelLayouts_ManagePanelLayouts_Fullscreen"),
    setup: "no-project",
    take: ({ c }) =>
      inDialog(c, { command: "tbPanels_ShowManagePanelLayouts", title: "Manage Panel", close: "Cancel" }, async () => {
        await clickInModal(c, "<FULLSCREEN> (built-in)");
        await dialogStill(c);
        return dialogShot(c, "ManagePanelLayouts_Fullscreen");
      }),
  },
  {
    // The Samples tab scrolled to the add-in samples.
    out: "Miscellaneous/Images/0e24eb5c-c9af-49a9-a908-03968b211554.png",
    setup: "no-project",
    take: ({ c }) =>
      inNewProject(c, async () => {
        await samplesTab(c);
        await scrollSamples(c, "Sample 10.");
        return dialogShot(c, "Samples_Scrolled");
      }),
  },
  // ---- annotated
  newProjectShot("FAQ_ImportVBP", async () => {}, {
    out: "Miscellaneous/Images/7e1cb69c-6db3-4f3f-aea1-c1fae25938a2.png",
    annotate: [
      // from below the card, up at its icon (36 px square, 15 px in from the card's left and top)
      {
        type: "arrow",
        from: { of: NEW_TILE("Import from VBP"), at: "bottom-left", dx: 33, dy: 34 },
        to: { of: NEW_TILE("Import from VBP"), at: "bottom-left", dx: 33, dy: -12 },
      },
    ],
  }),
  newProjectShot(
    "Package_Sample",
    async (c) => {
      await samplesTab(c);
      await scrollSamples(c, "Sample 7.", SECOND_ROW);
    },
    {
      out: "Features/Packages/Images/6ad7a172-0e1b-4276-ac89-042681552507.png",
      annotate: [{ type: "ring", on: SAMPLE_TITLE("Package") }],
    },
  ),
  newProjectShot(
    "ccSampleProject",
    async (c) => {
      await samplesTab(c);
      await scrollSamples(c, "Sample 6.", SECOND_ROW);
    },
    {
      out: "Tutorials/CustomControls/Images/ccSampleProject.png",
      annotate: [
        { type: "ring", on: DIALOG_TAB("Samples") },
        { type: "badge", n: 1, on: DIALOG_TAB("Samples"), side: "right" },
        { type: "ring", on: SAMPLE_TITLE("CustomControls") },
        { type: "badge", n: 2, on: SAMPLE_TITLE("CustomControls"), side: "right" },
      ],
    },
  ),
  newProjectShot("WebView2_Sample", samplesTab, {
    out: "Tutorials/WebView2/Images/tbWebView2Sample0.png",
    annotate: [
      {
        type: "arrow",
        from: { of: NEW_TILE("WebView2 Examples"), at: "right", dx: -24 },
        to: SAMPLE_TITLE("WebView2 Examples"),
      },
    ],
  }),
];

// ---- the window, its bars and its panels (no project)

// The status bar's last region names the command under the mouse and keeps it after
// the menu has closed under it. Hovering File > Open Project puts tbProject_Open there;
// the mouse then rests on the editor, which has no command of its own. (Until BETA 1045
// the pictures named tbProject_Close, greyed out with no project; since BETA 1052 a
// greyed-out item names nothing.)
const NAMED_COMMAND = "tbProject_Open";
async function nameHoveredCommand(c) {
  await openMenu(c, "File");
  const item = (await menuItems(c)).find((i) => i.text.startsWith("Open Project"));
  if (!item) throw new Error("the File menu has no Open Project");
  await mouseMove(c, item.x + 8, item.y + item.height / 2);
  const hovered = () => c.evaluate(`document.getElementById("statusHoveringCommand").innerText`);
  await waitFor(c, async () => (await hovered()) === NAMED_COMMAND, { timeout: 2000, interval: 50 });
  await pressKey(c, "Escape");
  // a closed menu leaves its box in the page, 2 by 8 pixels and empty
  if (!(await waitFor(c, async () => (await menuItems(c)).length === 0, { timeout: 2000, interval: 50 }))) {
    throw new Error("the File menu did not close");
  }
  const { w, h } = await c.evaluate("({ w: innerWidth, h: innerHeight })");
  await mouseMove(c, w / 2, h / 2);
  await frames(c);
  const named = await hovered();
  if (named !== NAMED_COMMAND) throw new Error(`the status bar names "${named}", not ${NAMED_COMMAND}`);
}

// The IDE's whole window at the size of a full-HD screen, as it opens with no project. The
// panels' pictures after it float each panel on its own, so a pass that follows theirs would show
// the window without them: the shot puts the default layout back itself.
const ideWindowShot = {
  out: "IDE/Images/IDE.png",
  setup: "no-project",
  take: ({ c }) =>
    atSize(c, 1920, 1032, async () => {
      await resetUi(c);
      await command(c, "tbPanels_SetActiveLayoutDefault");
      await frames(c);
      await nameHoveredCommand(c);
      return capture(c, "IDE", snapOut({ x: 0, y: 0, width: 1920, height: 1032 }, 1920, 1032));
    }),
};

// The box of the docked panel headed `title`.
const dockedBox = (c, title) =>
  c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === ${JSON.stringify(title)});
  const r = h?.closest(".toolWindowContainer").getBoundingClientRect();
  return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

// The tour's picture: the window at work, in the default layout, with a form in its designer, so
// that the Toolbox and Properties have something to show. A bar's label stands on the bar, and a
// panel's in its own empty part; the Toolbox and Properties are full, so theirs stand on the
// ground round the form, with an arrow.
const tourShot = {
  out: "IDE/Images/IDE_Tour.png",
  setup: "tour",
  async take({ c }) {
    await formsDesigner(c);
    try {
      await communityBadge(c);
      const titles = ["TOOLBOX", "EDITOR 1", "PROJECT EXPLORER", "PROPERTIES", "DEBUG CONSOLE", "DIAGNOSTICS"];
      const [toolbox, editor, explorer, properties, console_, diagnostics] = await Promise.all(
        titles.map((t) => dockedBox(c, t)),
      );
      const [stack, variables] = await Promise.all(["CALL STACK", "VARIABLES"].map((t) => dockedBox(c, t)));
      const missing = [toolbox, editor, explorer, properties, console_, diagnostics, stack, variables].some((b) => !b);
      if (missing) throw new Error("the default layout does not hold every panel");
      const { width: W, height: H } = await c.evaluate(`({ width: innerWidth, height: innerHeight })`);
      const bar = await c.evaluate(`(() => {
  const r = rootStatusBar.getBoundingClientRect();
  return { y: r.y, height: r.height };
})()`);
      const tools = await toolbarRect(c);
      const menus = await c.evaluate(`(() => {
  const r = rootMenuHelp.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
      const mid = (r) => r.y + r.height / 2;
      const pill = (text, x, y, side = "right") => ({ type: "label", text, on: POINT(x, y), side, gap: 0 });
      const arrow = (from, to) => ({ type: "arrow", from, to });
      // the ground under the form, level with Properties' upper part
      const low = editor.y + editor.height - 44;
      const inPanel = (text, box) => pill(text, box.x + 16, box.y + box.height - 40);
      const annotate = [
        pill("Menu bar", menus.x + menus.width + 24, mid(menus)),
        pill("Toolbar", W - 110, mid(tools)),
        pill("Toolbox", editor.x + 34, low),
        arrow(POINT(editor.x + 30, low), POINT(toolbox.x + toolbox.width - 6, low)),
        pill("Editor", editor.x + editor.width / 2 - 30, low),
        pill("Properties", editor.x + editor.width - 34, low, "left"),
        arrow(POINT(editor.x + editor.width - 30, low), POINT(properties.x + 6, low)),
        inPanel("Project Explorer", explorer),
        inPanel("Debug Console", console_),
        inPanel("Diagnostics", diagnostics),
        inPanel("Call Stack", stack),
        inPanel("Variables", variables),
        pill("Status bar", W / 2, bar.y + bar.height / 2),
      ];
      await annotateOver(c, annotate);
      const clip = snapOut({ x: 0, y: 0, width: W, height: H }, W, H);
      return await capture(c, "IDE_Tour", clip, { unsteady: await groundUnsteady(c, clip, await layerBoxes(c)) });
    } finally {
      await unannotate(c);
      await formsReset(c);
    }
  },
};

// The status bar at the width of its own contents, with the command named at its right.
const statusBarShot = {
  out: "IDE/Images/StatusBar.png",
  setup: "no-project",
  take: ({ c }) =>
    atSize(c, 661, IDE_SIZE.height, async () => {
      await nameHoveredCommand(c);
      const bar = await rectOf(c, "#rootStatusBar");
      return capture(c, "StatusBar", snapOut(bar, 661, IDE_SIZE.height));
    }),
};

// The four community icons at the right of the services and licence badges.
const linksShot = {
  out: "IDE/Images/Links.png",
  setup: "no-project",
  async take({ c }) {
    await resetUi(c);
    const bar = await rectOf(c, "#rootStatusBar");
    const icons = await rectOf(c, "#findUsOnline");
    if (!bar || !icons) throw new Error("the status bar has no community icons");
    return capture(c, "Links", snapOut({ x: icons.x, y: bar.y, width: icons.width, height: bar.height }), {
      away: () => parkMouse(c),
    });
  },
};

// The toolbar at the width of its buttons, the close button of the bar at its right.
const TOOLBAR_WIDTH = 1128;
const toolbarShot = {
  out: "IDE/Images/Toolbar_1.png",
  setup: "no-project",
  take: ({ c }) =>
    atSize(c, TOOLBAR_WIDTH, IDE_SIZE.height, async () =>
      capture(c, "Toolbar_1", snapOut(await toolbarRect(c), TOOLBAR_WIDTH, IDE_SIZE.height), {
        away: () => parkMouse(c),
      }),
    ),
};

// A panel on its own, sized to hold its title bar and the start of its body. With a
// project open (`setup: "sample"`), `before(c)` brings the IDE to a state before the panel
// floats, `prepare(c)` brings the panel to the state shown once it floats, and
// `clipOf(box)` takes a part of the panel in place of the whole.
const panelShot = (
  name,
  id,
  [width, height],
  {
    setup = "no-project",
    out = `IDE/Images/${name}.png`,
    before = null,
    prepare = null,
    restore = null,
    clipOf = (box) => box,
    away = true,
  } = {},
) => ({
  out,
  setup,
  async take({ c }) {
    await resetUi(c);
    try {
      if (before) await before(c);
      let box = await floatPanel(c, id, { width, height });
      if (prepare) {
        await prepare(c);
        box = await rectOf(c, panelSel(id));
      }
      return await capture(c, name, snapOut(await clipOf(box, c)), { away: away ? () => parkMouse(c) : null });
    } finally {
      if (restore) await restore(c);
      await unfloatPanel(c, id);
    }
  },
});

// A panel with annotations: the panel (and the menu `open` shows, if any) on a plain ground
// of the colour of its own body, the annotations drawn over, and the clip as large as they
// need. Labels sit on the ground at the panel's left; the primitives are those of
// svgshot/annotate.mjs. With none, it is the panel and its menu on that ground; `away:
// false` leaves the mouse where `open` put it, for a menu item's hover look.
function annotatedPanelShot(
  name,
  id,
  size,
  {
    open = null,
    annotate = [],
    setup = "no-project",
    out = `IDE/Images/${name}.png`,
    before = null,
    after = null,
    away = true,
  },
) {
  return {
    out,
    setup,
    async take({ c }) {
      await resetUi(c);
      const sel = panelSel(id);
      try {
        const box = await floatPanel(c, id, { ...size, left: 280 });
        if (before) await before(c);
        // the body's colour, as the first of it and its ancestors that is not transparent
        const ground = await c.evaluate(`(() => {
  // the Toolbox has no sectionBody: the panel's own then
  const body = document.querySelector(${JSON.stringify(`${sel} .sectionBody`)}) ?? document.querySelector(${JSON.stringify(sel)});
  for (let e = body; e; e = e.parentElement) {
    const k = getComputedStyle(e).backgroundColor;
    if (!/^rgba\\(.*, 0\\)$/.test(k) && k !== "transparent") return k;
  }
  return null;
})()`);
        if (!ground) throw new Error(`the ${id} panel has no background colour`);
        if (open) await open(c);
        const menu = open ? await rectOf(c, "#contextMenu") : null;
        // an empty submenu leaves a box of a few pixels in the page
        const submenu = open && (await menuItems(c, true)).length ? await rectOf(c, "#contextMenuSUB") : null;
        let area = menu ? union(box, menu) : box;
        if (submenu) area = union(area, submenu);
        try {
          const { box: drawn } = annotate.length ? await annotateOver(c, annotate) : { box: null };
          area = grow(drawn ? union(area, drawn) : area, 8);
          return await capture(c, name, snapOut(area), {
            away: away ? () => parkMouse(c) : null,
            // the menus only when they are open: a closed one leaves its box in the page, 2
            // by 8 pixels and empty, where it last was, which a kept one draws over the panel
            // (a sliver beside packLicenceFiles' Sources row, after 2b32ab8c's menu)
            keep: [sel, ...(menu ? ["#contextMenu"] : []), ...(submenu ? ["#contextMenuSUB"] : []), `#${LAYER_ID}`],
            solid: ground,
          });
        } finally {
          await unannotate(c);
          await closeMenus(c);
        }
      } finally {
        if (after) await after(c);
        await unfloatPanel(c, id);
      }
    },
  };
}

// The Debug Console's header buttons and its input row, with its Options menu open: the menu
// opens where the mouse is pressed, so the press is at the button's lower left.
const DC = panelSel("DEBUG CONSOLE");
const DC_PANEL = { css: DC };
const DC_BUTTON = (title) => ({ css: `${DC} [title="${title}"]` });
const DC_OPTIONS = { css: `${DC} .ellipsesIcon2` };
const DC_INPUT = { css: `${DC} .debugConsoleEntryContainer` };
// a point `dy` below the panel's top edge, `dx` from its left edge, where a label ends
const LEFT_OF = (panel, dy, dx = -30) => ({ of: panel, at: "top-left", dx, dy });

const debugConsoleShot = annotatedPanelShot(
  "DebugConsole",
  "DEBUG CONSOLE",
  { width: 430, height: 215 },
  {
    async open(c) {
      const b = await rectOf(c, `${DC} .ellipsesIcon2`);
      await clickAt(c, b.x + 2, b.y + 15);
      if (!(await menuOpened(c))) throw new Error("the Options menu did not open");
    },
    annotate: [
      // the buttons are 21 pixels apart, so their boxes are tight and need no halo
      { type: "box", on: DC_BUTTON("Auto Scroll"), pad: 1, halo: false },
      { type: "box", on: DC_BUTTON("Clear Debug Console"), pad: 1, halo: false },
      { type: "box", on: DC_OPTIONS, pad: 1, halo: false },
      { type: "box", on: DC_INPUT },
      // the two buttons are named from above, since the menu covers the panel below them:
      // Auto Scroll's label to the left, Clear's higher and to the right, so the arrows never cross
      {
        type: "label",
        text: "Auto Scroll",
        on: { of: DC_BUTTON("Auto Scroll"), at: "top", dx: -70, dy: -34 },
        side: "above",
      },
      {
        type: "arrow",
        from: { of: DC_BUTTON("Auto Scroll"), at: "top", dx: -60, dy: -38 },
        to: { of: DC_BUTTON("Auto Scroll"), at: "top", dy: -3 },
      },
      {
        type: "label",
        text: "Clear Debug Console",
        on: { of: DC_BUTTON("Clear Debug Console"), at: "top", dx: 60, dy: -60 },
        side: "above",
      },
      {
        type: "arrow",
        from: { of: DC_BUTTON("Clear Debug Console"), at: "top", dx: 50, dy: -64 },
        to: { of: DC_BUTTON("Clear Debug Console"), at: "top", dy: -3 },
      },
      // the menu is the Options button's: named from the right, since the arrows from the left
      // already converge on the buttons
      { type: "label", text: "Options", on: { css: "#contextMenu" }, side: "right", gap: 70 },
      { type: "arrow", from: { of: { css: "#contextMenu" }, at: "right", dx: 66 }, to: { css: "#contextMenu" } },
      { type: "label", text: "Input", on: LEFT_OF(DC_PANEL, 203, -90), side: "left" },
      { type: "arrow", from: LEFT_OF(DC_PANEL, 203, -86), to: DC_INPUT, tipGap: 11 },
    ],
  },
);

// The four counts in the Diagnostics header, each named from the left.
const DIAG = panelSel("PROBLEMS");
const DIAG_PANEL = { css: DIAG };
// a point under the badge, so that the arrow comes up at it from the body and not along the header
const DIAG_BADGE = (id) => ({ of: { css: `${DIAG} #${id}` }, at: "bottom", dy: 8 });
const diagnosticsShot = annotatedPanelShot(
  "Diagnostics",
  "PROBLEMS",
  { width: 430, height: 250 },
  {
    // the first label is low enough that the shortest arrow still has room to turn upright
    annotate: [
      ["Errors", "statusErrors", 95],
      ["Warnings", "statusWarnings", 135],
      ["Hints", "statusHints", 175],
      ["Information", "statusInfos", 215],
    ].flatMap(([text, id, dy]) => [
      { type: "label", text, on: LEFT_OF(DIAG_PANEL, dy), side: "left" },
      { type: "arrow", from: LEFT_OF(DIAG_PANEL, dy, -26), to: DIAG_BADGE(id), elbow: true },
    ]),
  },
);

const panelShots = [
  ideWindowShot,
  statusBarShot,
  linksShot,
  toolbarShot,
  panelShot("ProjectExplorer", "PROJECT EXPLORER", [400, 116]),
  panelShot("Outline", "OUTLINE", [300, 96]),
  panelShot("History", "HISTORY", [300, 96]),
  panelShot("Watches", "WATCHES", [300, 76]),
  panelShot("OpenEditors", "OPEN EDITORS", [360, 92]),
  panelShot("Variables", "VARIABLES", [240, 248]),
  panelShot("Properties", "PROPERTIES", [400, 376]),
  panelShot("PackagePublishing", "PACKAGE PUBLISHING", [300, 268]),
  panelShot("Memory", "MEMORY 1", [696, 82]),
  diagnosticsShot,
  // after Diagnostics: the mouse press that opens the console's menu leaves a ghost of the
  // pointer in the next picture at the same place
  debugConsoleShot,
];

// ---- the panels and the editor of the sample project

const PE = panelSel("PROJECT EXPLORER");

// Selects a row with a real click on its name (which toggles a folder as well), and waits for
// the tree to mark it selected (treeItemSelected, main.js BETA 1063).
async function peSelect(c, text) {
  const n = await peFind(c, text);
  await clickAt(c, n.name.x + n.name.width / 2, n.name.y + n.name.height / 2);
  const selected = () =>
    c.evaluate(
      `[...${PE_SCOPE}.querySelectorAll(".itemNode")].some((e) => e.textContent.trim() === ${JSON.stringify(text)} && !!e.closest(".treeItemSelected"))`,
    );
  if (!(await waitFor(c, selected, { timeout: 3000, interval: 20 }))) {
    throw new Error(`a click on "${text}" in the Project Explorer did not select it`);
  }
  await frames(c);
}

// openFile, and then the file's tab shown whole: while the file is still loading the tab has a
// spinner in place of its close icon (editorTabs).
async function openFileTab(c, file) {
  await openFile(c, file);
  const name = file.split("/").pop();
  const shown = async () => (await editorTabs(c)).some((t) => t.name === name && t.close);
  if (!(await waitFor(c, shown, { timeout: 10000, interval: 20 }))) {
    throw new Error(`the tab of ${name} still had no close icon 10 s after it opened`);
  }
}

const peHeader = (box, c) =>
  rectOf(c, `${PE} .sectionHeader`).then((h) => ({
    x: box.x,
    y: box.y,
    width: box.width,
    height: h.y + h.height - box.y + 1,
  }));

const headerButton = (id, title) => `${panelSel(id)} .sectionHeader [title^="${title}"]`;

// ---- the editor's tabs

const TABS_BUTTON = ".codicon-triangle-down[title='Tabs List']";
const SAMPLE_FILE = (rest) => `/SampleProject/${rest}`;
const RESOURCES = ["Resources/MANIFEST/#1.xml", "Resources/STRING/Strings.json", "Resources/MESSAGETABLE/Strings.json"];

async function openTabsList(c) {
  await resetUi(c);
  const b = await rectOf(c, TABS_BUTTON);
  if (!b) throw new Error("the editor has no Tabs List button");
  await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
  if (!(await menuOpened(c))) throw new Error("the Tabs List did not open");
}

// Three resource files opened and closed, in the order the pictures list them.
async function closedResources(ctx) {
  if (ctx.resourcesClosed) return;
  const { c } = ctx;
  await closeTabs(c);
  // the list shows the last one closed first; openFile returns once the open has settled, and
  // closeTabs waits for the tab's close icon
  for (const f of [...RESOURCES].reverse()) {
    await openFile(c, SAMPLE_FILE(f));
    await closeTabs(c);
  }
  ctx.resourcesClosed = true;
}

// The Tabs List menu as a cut-out: the menu, and the button and the submenu when asked.
function tabsListShot(name, { button = false, submenu = false, open = async () => {} }) {
  return {
    out: `IDE/Images/${name}.png`,
    setup: "sample",
    async take(ctx) {
      const { c } = ctx;
      await closedResources(ctx);
      await open(c);
      try {
        await openTabsList(c);
        const menu = await rectOf(c, "#contextMenu");
        const sub = submenu ? await hoverItem(c, "Recently Closed") : null;
        let area = grow(menu, OUTLINE);
        if (button) area = union(area, grow(await rectOf(c, TABS_BUTTON), 1));
        if (sub) area = union(area, grow(sub, OUTLINE));
        return await capture(c, name, snapOut(area), {
          keep: ["#contextMenu", ...(sub ? ["#contextMenuSUB"] : []), ...(button ? [TABS_BUTTON] : [])],
        });
      } finally {
        await closeMenus(c);
      }
    },
  };
}

// ---- the mouse pointer, which a capture does not hold

const drawPointer = (c, tip) =>
  c.evaluate(`(() => {
  const d = document.createElement("div");
  d.id = "tbShotPointer";
  d.style.cssText = "position:fixed;left:${tip.x}px;top:${tip.y}px;width:12px;height:19px;pointer-events:none;z-index:2147483647";
  d.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="19" viewBox="0 0 12 19"><path d="M0.5 0.5 V15.5 L4 12.3 L6.6 18.3 L9 17.3 L6.4 11.4 H11.4 Z" fill="#fff" stroke="#000" stroke-width="1" stroke-linejoin="round"/></svg>';
  document.body.appendChild(d);
})()`);
const removePointer = (c) => c.evaluate(`document.getElementById("tbShotPointer")?.remove()`);

// ---- the sample's own pictures

// A capture of a part of the page, with the annotations over it if any, the clip grown to
// hold them.
// `view`: the page's size, when a shot has made it other than IDE_SIZE.
async function annotatedClip(c, name, area, annotate = null, { view = null, ...options } = {}) {
  try {
    if (annotate) {
      const { box } = await annotateOver(c, annotate);
      if (box) area = union(area, box);
    }
    return await capture(c, name, snapOut(area, view?.width, view?.height), { away: () => parkMouse(c), ...options });
  } finally {
    if (annotate) await unannotate(c);
  }
}

// ---- History: its times are the page's own clock, so the page's clock is set for the
// edits that make its entries and the time zone is London's, as the old pictures'

const FAKE_CLOCK = (iso) => `(() => {
  const Real = window.tbRealDate || Date;
  window.tbRealDate = Real;
  const T = new Real(${JSON.stringify(iso)}).getTime();
  window.Date = class extends Real {
    constructor(...a) { if (a.length === 0) super(T); else super(...a); }
    static now() { return T; }
  };
})()`;
const REAL_CLOCK = "(() => { if (window.tbRealDate) window.Date = window.tbRealDate; })()";

// The Caption's cell in the Properties panel, its name's next sibling.
const CAPTION_CELL = `[...document.querySelectorAll(".propertyName")].find((e) => e.textContent.trim() === "Caption")?.nextElementSibling`;

// The version of the file in the selected editor tab, which the form designer raises with each
// change it sends to the compiler, and with it calls updateHistory (main.js, BETA 1063).
const SELECTED_VERSION = "openEditors.selectedEditorNode?.fileNode?.ideVersionId ?? null";

// A property of the form, typed into its cell in the Properties panel: `keys` pressed at the
// end of the Caption, once the click has put the focus in the cell's text box (a click made while
// the panel is still being filled does not), and then the form's change awaited, with the page's
// expression `also` true as well.
async function editCaption(c, key, also = "true") {
  const cell = await waitFor(
    c,
    () =>
      c.evaluate(`(() => {
  const r = ${CAPTION_CELL}?.querySelector("input")?.getBoundingClientRect();
  return r?.width ? { x: r.x + 20, y: r.y + r.height / 2 } : null;
})()`),
    { timeout: 10000, interval: 50 },
  );
  if (!cell) throw new Error("the Properties panel has no Caption");
  const focused = () => c.evaluate(`document.activeElement === ${CAPTION_CELL}?.querySelector("input")`);
  for (let i = 0; i < 5 && !(await focused()); i++) {
    await clickAt(c, cell.x, cell.y);
    await waitFor(c, focused, { timeout: 1000, interval: 20 });
  }
  if (!(await focused())) throw new Error("a click on the Caption's cell did not put the focus in it");
  const version = await c.evaluate(SELECTED_VERSION);
  await pressKey(c, "End");
  await pressKey(c, key);
  await pressKey(c, "Enter");
  if (
    !(await waitFor(c, () => c.evaluate(`(${SELECTED_VERSION}) > ${version} && (${also})`), {
      timeout: 10000,
      interval: 20,
    }))
  ) {
    throw new Error(`the form's Caption edit (${key}) did not reach the History`);
  }
}

// The page's expression that says whether a code edit made after the language request `seq` was
// sent has been answered and its scopes taken: the IDE sends it from a setTimeout(0), and the
// answer's decorations update the scopes, which adds the History entry (main.js, BETA 1063:
// sendDocumentChangeToServer, parseDocumentDecorations, changedDocumentPosition). The request is
// sent (the sequence moved on), none from `seq` on waits for its answer, and the flag that marks
// the next scope update as an edit's is spent.
const CODE_EDIT_IN = (seq) =>
  `lspSocket.sequenceId > ${seq} && !Object.keys(lspSocket.requestsAwaitingResponse).some((id) => Number(id) >= ${seq}) && !nextScopeUpdateIsAnEdit`;

// Whether the History holds an entry of `file` at the page's time `iso`.
const HISTORY_AT = (file, iso) =>
  `editorHistoryLinks.some((h) => h.path.endsWith(${JSON.stringify(file)}) && h.time.getTime() === ${new Date(iso).getTime()})`;

// A code edit at the end of the line the cursor is on: `key`, then its answer awaited, with
// `also` (a page expression) true as well.
async function codeEdit(c, key, also = "true") {
  const seq = await c.evaluate("lspSocket.sequenceId");
  await pressKey(c, key);
  if (!(await waitFor(c, () => c.evaluate(`${CODE_EDIT_IN(seq)} && (${also})`), { timeout: 10000, interval: 20 }))) {
    throw new Error(`the compiler did not answer the edit (${key}) of the History's code`);
  }
}

// Two entries: the code edited at 16:41 and then the form at 18:02, as the old pictures had
// them (the list shows the newest first). Each edit is awaited until its entry is in, while the
// page's clock still says its time.
async function makeHistory(ctx) {
  if (ctx.history) return;
  const { c } = ctx;
  const CODE_TIME = "2026-01-09T16:41:58Z";
  const FORM_TIME = "2026-01-09T18:02:51Z";
  await c.send("Emulation.setTimezoneOverride", { timezoneId: "Europe/London" });
  try {
    await c.evaluate(FAKE_CLOCK(CODE_TIME));
    await openFile(c, SAMPLE_FILE("Sources/frmMain.twin"), { line: 4, column: 1 });
    await setCursor(c, 4, 1);
    await codeEdit(c, " ", HISTORY_AT("frmMain.twin", CODE_TIME));
    await codeEdit(c, "Backspace");
    await c.evaluate(FAKE_CLOCK(FORM_TIME));
    await openFile(c, SAMPLE_FILE("Sources/frmMain.tbform"));
    await editCaption(c, " ", HISTORY_AT("frmMain.tbform", FORM_TIME));
    await editCaption(c, "Backspace");
  } finally {
    await c.evaluate(REAL_CLOCK);
    await c.send("Emulation.setTimezoneOverride", { timezoneId: "" });
  }
  ctx.history = true;
}

// The HISTORY panel on its own; with `row`, the pointer on that row (0 the newest) and the
// IDE's own tooltip, in the picture.
function historyShot(name, row = null) {
  return {
    out: `IDE/Images/${name}.png`,
    setup: "sample",
    async take(ctx) {
      const { c } = ctx;
      await makeHistory(ctx);
      await resetUi(c);
      try {
        // wider than the tooltip when there is one, so that no editor shows beside the panel
        const box = await floatPanel(c, "HISTORY", {
          width: row === null ? 300 : 360,
          height: row === null ? 96 : 120,
        });
        let area = box;
        if (row === null) return await capture(c, name, snapOut(area), { away: () => parkMouse(c) });
        const r = await c.evaluate(`(() => {
  const rows = [...document.querySelectorAll('${panelSel("HISTORY")} .treeItemInner')].map((e) => e.getBoundingClientRect()).sort((a, b) => a.y - b.y);
  const e = rows[${row}];
  return { x: e.x, y: e.y, width: e.width, height: e.height };
})()`);
        const tip = { x: r.x + 80, y: r.y + r.height / 2 };
        // the tooltip of an earlier hover may still be showing: it goes when the pointer is away
        await parkMouse(c);
        await waitFor(c, async () => !(await rectOf(c, "#hoverTooltip.visibleTooltip")), {
          timeout: 4000,
          interval: 200,
        });
        await mouseMove(c, tip.x - 2, tip.y);
        await mouseMove(c, tip.x, tip.y);
        // the IDE's own tooltip, which it shows 1.5 s after the pointer rests and then fades in
        // (TOOLTIP_FADE_CSS), once the fade has ended (the entries are listed newest first: the
        // form's, then the code's)
        const named = ["frmMain.tbform", "frmMain.twin"][row];
        const tooltip = await waitFor(
          c,
          async () =>
            (await c.evaluate(`(() => {
  const t = document.querySelector("#hoverTooltip.visibleTooltip");
  return !!t?.innerText.includes(${JSON.stringify(named)}) && !t.getAnimations({ subtree: true }).length;
})()`)) && rectOf(c, "#hoverTooltip.visibleTooltip"),
          { timeout: 6000, interval: 50 },
        );
        if (!tooltip) throw new Error(`the History entry showed no tooltip for ${named}`);
        await drawPointer(c, { x: tip.x + 1, y: tip.y });
        area = union(union(box, tooltip), { x: tip.x, y: tip.y, width: 12, height: 19 });
        return await capture(c, name, snapOut(area));
      } finally {
        await removePointer(c);
        // the row's mouseleave hides the tooltip and clears its timer (unsetTooltip), unless the
        // pointer is on the tooltip: the next shot's hover then starts its own 1.5 s timer
        await mouseMove(c, IDE_SIZE.width / 2, IDE_SIZE.height / 2);
        if (
          !(await waitFor(
            c,
            () =>
              c.evaluate(
                `tooltipTimer === undefined && !isHoveringOnTooltip && !hoverTooltip.classList.contains("visibleTooltip")`,
              ),
            { timeout: 5000, interval: 50 },
          ))
        ) {
          complain(c.shot.name, "the History entry's tooltip did not go when the pointer left it");
        }
        await unfloatPanel(c, "HISTORY");
        await parkMouse(c);
      }
    },
  };
}

const PE_ROW = (text) => ({ css: `${PE} .itemNode`, text, own: true });
const CS_THREAD = { css: `${panelSel("CALL STACK")} .itemNode`, text: "MAIN_THREAD [IDLE]", own: true };
const DIAG_ITEM = (id) => ({ css: `${DIAG} #${id}` });

// The Project Explorer's file view toggle, a real click on its button.
async function toggleFileView(c) {
  const b = await rectOf(c, headerButton("PROJECT EXPLORER", "Toggle file view"));
  const was = await c.evaluate("context.fileMode.value");
  await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
  // the command switches the view at once (switchToProjectExplorerFileMode and ObjectMode, main.js
  // BETA 1063): the mode flipped, and the view it shows with a row drawn
  const switched = () =>
    c.evaluate(
      `context.fileMode.value === ${!was} && [...(${!was} ? fs.tree.rootFolder.domObject : fs.objectListOuter).querySelectorAll("*")].some((e) => e.getBoundingClientRect().height > 0 && e.textContent.trim())`,
    );
  if (!(await waitFor(c, switched, { timeout: 5000, interval: 20 }))) {
    throw new Error("Toggle file view did not switch the Project Explorer's view");
  }
  await frames(c);
}

// ---- text of a module of the page, replaced and put back

const DIAG_TWO_ERRORS = `Module MainModule

    DefInt A-C

    Public Sub Main()
        ReDim items(3)
        frmMain.Show
        hMenu = 1
        hr = 2
    End Sub

End Module
`;
const FIVE_ERRORS = `[Description("The sample's main window")]
[FormDesignerId("5C0F8A71-3B2E-4D69-8A14-7E91C2D4B601")]
[PredeclaredId]
Class frmMain

    Sub New()
        hr = 0
        hMenu = 1
        hMenu = 2
        hMenu = 3
        hMenu = 4
    End Sub

End Class
`;

const diagCounts = (c) =>
  c.evaluate(
    `["errorCount", "warningCount", "hintCount", "infoCount"].map((i) => Number(document.getElementById(i).innerText))`,
  );

// Waits for the Diagnostics counts to be `want` and to stay so for a second and a half.
async function waitCounts(c, want) {
  let since = 0;
  const ok = await waitFor(
    c,
    async () => {
      const now = (await diagCounts(c)).join();
      if (now !== want.join()) {
        since = 0;
        return false;
      }
      since ||= Date.now();
      return Date.now() - since > 1500;
    },
    { timeout: 30000, interval: 300 },
  );
  if (!ok) throw new Error(`the diagnostics never settled at ${want.join(",")}: ${(await diagCounts(c)).join(",")}`);
}

async function editText(c, text, counts, file = "Sources/MainModule.twin") {
  await openFile(c, SAMPLE_FILE(file));
  c.shot.editedOriginal = { file, text: await editorText(c) };
  await c.evaluate(`editor.getModel().setValue(${JSON.stringify(text)})`);
  await waitCounts(c, counts);
}

async function restoreText(c) {
  if (!c.shot.editedOriginal) return;
  const { file, text } = c.shot.editedOriginal;
  c.shot.editedOriginal = null;
  await openFile(c, SAMPLE_FILE(file));
  await c.evaluate(`editor.getModel().setValue(${JSON.stringify(text)})`);
  await waitCounts(c, [0, 0, 0, 0]);
}

const PUBLISH_BUTTON = { css: `${panelSel("PACKAGE PUBLISHING")} .packageManagerPublish` };

// Once the form designer has been shown, the page draws a border at a fractional position a
// grey level or two differently, for good (the page's own drawing changes; the layout does
// not). A picture of the sample taken after the first that opens the form, in the table's
// order, opens the form first, so that it comes out the same in a part of the setup.
const formShown = (c) => openFile(c, SAMPLE_FILE("Sources/frmMain.tbform"));

// The layout the sample's later pictures are of: without the side panels its earlier
// pictures float (a docked panel leaves the layout when it floats).
const sampleLayout = async (c) => {
  for (const id of ["OPEN EDITORS", "HISTORY", "TOOLBOX", "PROJECT EXPLORER", "WATCHES"]) await undock(c, id);
};

// Closes a floating panel that is showing, whatever the command that opened it.
async function closePanelIfShown(c, id) {
  const close = await rectOf(c, `${panelSel(id)} .sectionHeader .codicon-close`);
  if (close) await clickAt(c, close.x + close.width / 2, close.y + close.height / 2);
  await sleep(300);
}

// Find / Replace shown by Ctrl+H on a line of frmMain's code that holds no word to search for;
// `fn(sel)` takes the picture, `sel` the panel's selector, and the panel goes again however
// that goes.
async function inFindReplace(c, fn) {
  await resetUi(c);
  await openFile(c, SAMPLE_FILE("Sources/frmMain.twin"));
  await setCursor(c, 5, 1);
  await pressKey(c, "h", { ctrl: true });
  const sel = panelSel("FIND REPLACE");
  if (!(await waitFor(c, () => rectOf(c, sel), { timeout: 5000, interval: 100 }))) {
    throw new Error("Ctrl+H did not show the Find / Replace panel");
  }
  await sleep(800);
  try {
    return await fn(sel);
  } finally {
    await pressKey(c, "Escape");
    await sleep(400);
    await closePanelIfShown(c, "FIND REPLACE");
  }
}

// A capture of `area` with `prims` drawn over it (a select's list among them: svgshot/annotate.mjs's
// `list`), the clip as large as what they drew and `margin` more round it all, and `below`
// more at its foot.
async function listClip(c, name, area, prims, { margin = 6, below = 0 } = {}) {
  try {
    const { box } = await annotateOver(c, prims);
    const clip = grow(box ? union(area, box) : area, margin);
    clip.height += below;
    return await capture(c, name, snapOut(clip), { away: () => parkMouse(c) });
  } finally {
    await unannotate(c);
  }
}

const sampleShots = [
  tabsListShot("Editor_TabsList_RecentlyClosed", { button: true }),
  tabsListShot("Editor_TabsList_RecentlyClosed_Example", { button: true, submenu: true }),
  tabsListShot("Editor_TabsList_Example", {
    async open(c) {
      await openFile(c, SAMPLE_FILE("Sources/frmMain.tbform"));
      await sleep(600);
    },
  }),
  // ---- with the Project Explorer docked, as the layout has it: before a picture floats it
  {
    // the editor and the Project Explorer, the string table open and its folder shown
    out: "Miscellaneous/Images/97cc8655-7a8b-47f3-b52c-eb1ddfce662f.png",
    setup: "sample",
    take: ({ c }) =>
      atSize(c, 1160, IDE_SIZE.height, async () => {
        await closeTabs(c);
        for (const f of ["Sources/frmMain.twin", "Sources/frmMain.tbform", "Sources/MainModule.twin", RESOURCES[1]]) {
          await openFileTab(c, SAMPLE_FILE(f));
        }
        for (const folder of ["Resources", "ICON", "MANIFEST", "STRING"]) await peOpen(c, folder, true);
        await peSelect(c, "Strings.json");
        const ed = await c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "EDITOR 1");
  const r = h.closest(".toolWindowContainer").getBoundingClientRect();
  return { x: r.x, y: r.y };
})()`);
        return capture(
          c,
          "97cc8655",
          snapOut({ x: ed.x, y: ed.y, width: 1160 - ed.x, height: 417 }, 1160, IDE_SIZE.height),
          {
            away: () => parkMouse(c),
          },
        );
      }),
  },
  {
    // a window crop: the right of the title bar, the toolbar, the editor's tab and the Project Explorer
    out: "Miscellaneous/Images/71ddde83-a091-47e3-b5b8-681954b0639d.png",
    setup: "sample",
    async take({ c }) {
      await resetUi(c);
      await closeTabs(c);
      await openFileTab(c, SAMPLE_FILE("Sources/MainModule.twin"));
      for (const folder of ["Resources", "ICON", "MANIFEST"]) await peOpen(c, folder, true);
      await peOpen(c, "STRING", false);
      await peOpen(c, "MESSAGETABLE", false);
      return capture(c, "71ddde83", snapOut({ x: 340, y: 0, width: 940, height: 426 }), { away: () => parkMouse(c) });
    },
  },
  {
    // a right click on the Sources folder: the menu and the Add submenu, as a cut-out
    out: "IDE/Images/RightClick-Add.png",
    setup: "sample",
    async take({ c }) {
      await resetUi(c);
      try {
        await peOpen(c, "Sources", true);
        await peRightClick(c, "Sources");
        const sub = await hoverItem(c, "Add");
        const menu = await rectOf(c, "#contextMenu");
        return await capture(c, "RightClick-Add", snapOut(grow(union(menu, sub), OUTLINE)), {
          keep: ["#contextMenu", "#contextMenuSUB"],
        });
      } finally {
        await closeMenus(c);
      }
    },
  },
  {
    // Add CustomControls Form asks for the package first
    out: "IDE/Images/RightClick-Add-CustomControlsForm-Popup.png",
    setup: "sample",
    async take({ c }) {
      await resetUi(c);
      await peRightClick(c, "Sources");
      await hoverItem(c, "Add");
      const items = await menuItems(c, true);
      const it = items.find((i) => i.text.startsWith("Add CustomControls Form"));
      if (!it) throw new Error("the Add submenu has no Add CustomControls Form");
      await mouseMove(c, it.x + 20, it.y + it.height / 2);
      await frames(c);
      await clickAt(c, it.x + 20, it.y + it.height / 2);
      if (!(await waitModal(c, "twinBASIC", { timeout: 5000 }))) throw new Error("no Package needed message appeared");
      await dialogStill(c);
      try {
        return await dialogShot(c, "RightClick-Add-CustomControlsForm-Popup");
      } finally {
        await closeModal(c, "Cancel").catch(() => pressKey(c, "Escape"));
      }
    },
  },
  panelShot("OpenEditors_1", "OPEN EDITORS", [360, 92], {
    setup: "sample",
    async prepare(c) {
      await closeTabs(c);
      await openFile(c, SAMPLE_FILE("Sources/frmMain.tbform"));
      await openFile(c, SAMPLE_FILE("Sources/frmMain.twin"));
      await sleep(600);
    },
  }),
  historyShot("History_1"),
  historyShot("History_2", 0),
  historyShot("History_3", 1),
  {
    // the Toolbox with a form open, as tall as its list: More components is at the end
    out: "IDE/Images/Toolbox_MoreComponents.png",
    setup: "sample",
    async take({ c }) {
      await resetUi(c);
      await openFile(c, SAMPLE_FILE("Sources/frmMain.tbform"));
      await sleep(1000);
      try {
        await floatPanel(c, "TOOLBOX", { width: 210, height: 800, top: 40 });
        const b = await rectOf(c, ".toolboxMoreComponents");
        if (!b) throw new Error("the Toolbox has no More components item");
        return await capture(c, "Toolbox_MoreComponents", snapOut(b), { away: () => parkMouse(c) });
      } finally {
        await unfloatPanel(c, "TOOLBOX");
      }
    },
  },
  {
    // Find / Replace with its Current File scope, on a line that holds no word to search for
    out: "IDE/Images/FindReplace.png",
    setup: "sample",
    take: ({ c }) =>
      inFindReplace(c, async (sel) => {
        const label = await c.evaluate(`(() => {
  const e = [...document.querySelectorAll(${JSON.stringify(`${sel} *`)})].find((x) => x.children.length === 0 && x.textContent.trim() === "Current File");
  const r = e.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
        await clickAt(c, label.x, label.y);
        await sleep(400);
        return capture(c, "FindReplace", snapOut(await rectOf(c, sel)), { away: () => parkMouse(c) });
      }),
  },
  {
    // the Direction row, its select's list drawn open below it
    out: "IDE/Images/FindReplace_Direction.png",
    setup: "sample",
    take: ({ c }) =>
      inFindReplace(c, async (sel) => {
        const row = await rectOf(c, `${sel} .findReplacePanelHorzGroup:has(.findReplacePanelDropDown2)`);
        if (!row) throw new Error("the Find / Replace panel has no Direction row");
        return listClip(c, "FindReplace_Direction", row, [
          { type: "list", select: { css: `${sel} .findReplacePanelDropDown2` } },
        ]);
      }),
  },
  {
    // the toolbar crop, a ring on the Build button
    out: "Features/Packages/Images/4d90f313-35d5-426d-8fc3-852ca03382fa.png",
    setup: "sample",
    async take({ c }) {
      await resetUi(c);
      const b = await rectOf(c, "#buildIcon");
      if (!b) throw new Error("the toolbar has no Build button");
      const area = { x: b.x + b.width / 2 - 190, y: 0, width: 323, height: b.y + b.height + 34 };
      return annotatedClip(c, "4d90f313", area, [{ type: "ring", on: { css: "#buildIcon" } }]);
    },
  },
  panelShot("ProjectExplorer_Sample", "PROJECT EXPLORER", [400, 200], {
    setup: "sample",
    async prepare(c) {
      // a click on a folder's name may toggle it as well as select it: selected, then closed
      await peOpen(c, "Resources", false);
      await peOpen(c, "Sources", true);
      await peSelect(c, "Sources");
      await sleep(400);
      await peOpen(c, "Sources", false);
    },
  }),
  panelShot("ProjectExplorer_Header", "PROJECT EXPLORER", [400, 200], {
    setup: "sample",
    clipOf: peHeader,
  }),
  // the file view's toggle under the mouse, as it looks on a hover
  panelShot("b000d3aa", "PROJECT EXPLORER", [296, 200], {
    setup: "sample",
    out: "Features/Images/b000d3aa-3689-4d94-88e3-bca44f8b7de6.png",
    away: false,
    async prepare(c) {
      const b = await rectOf(c, headerButton("PROJECT EXPLORER", "Toggle file view"));
      await mouseMove(c, b.x + b.width / 2, b.y + b.height / 2);
      await sleep(400);
    },
    clipOf: peHeader,
  }),
  panelShot("Watches_1", "WATCHES", [300, 76], { setup: "sample" }),
  panelShot("Watches_2", "WATCHES", [300, 76], {
    setup: "sample",
    async prepare(c) {
      const b = await rectOf(c, headerButton("WATCHES", "Add Watch"));
      await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
      await sleep(600);
    },
  }),
  panelShot("PackagePublishing_1", "PACKAGE PUBLISHING", [300, 330], { setup: "sample", before: formShown }),
  {
    // the panel as it shows over the editor, with the code of the project behind it
    out: "Features/Packages/Images/9eeffbcf-d73e-4a92-bce5-811ed60aba98.png",
    setup: "sample",
    async take({ c }) {
      await resetUi(c);
      // The window behind the panel as the picture shows it: the later layout, and the form,
      // its code and the module open, in that order.
      // Only the tabs that should not be there are closed: the History pictures have edited
      // the form and its code (and put them back), and closing either asks to save it.
      await sampleLayout(c);
      await closeTabs(c, ["frmMain.tbform", "frmMain.twin", "MainModule.twin"]);
      for (const f of ["Sources/frmMain.tbform", "Sources/frmMain.twin", "Sources/MainModule.twin"]) {
        await openFile(c, SAMPLE_FILE(f));
      }
      await frames(c);
      try {
        const box = await floatPanel(c, "PACKAGE PUBLISHING", { width: 300, height: 330, left: 300 });
        return await capture(c, "9eeffbcf", snapOut(grow(box, 24)), { away: () => parkMouse(c) });
      } finally {
        await unfloatPanel(c, "PACKAGE PUBLISHING");
      }
    },
  },
  annotatedPanelShot(
    "packPublishButton",
    "PACKAGE PUBLISHING",
    { width: 300, height: 345 },
    {
      setup: "sample",
      out: "Features/Packages/Images/packPublishButton.png",
      // from the empty body under the button, straight up at its lower corners
      annotate: [
        { at: "bottom-left", dx: 28 },
        { at: "bottom-right", dx: -28 },
      ].map(({ at, dx }) => ({
        type: "arrow",
        from: { of: PUBLISH_BUTTON, at, dx, dy: 56 },
        to: { of: PUBLISH_BUTTON, at, dx, dy: 0 },
      })),
    },
  ),
  // the Project Explorer of a package: the changelog and the licence file, from the right
  annotatedPanelShot(
    "packLicenceFiles",
    "PROJECT EXPLORER",
    { width: 400, height: 236 },
    {
      setup: "sample",
      out: "Features/Packages/Images/packLicenceFiles.png",
      async before(c) {
        // Both folders closed, and no row that shows selected: a click on a row selects it,
        // and so does the editor that becomes active, its file's, which is in Sources
        for (const folder of ["Resources", "Sources"]) await peOpen(c, folder, false);
        for (const f of ["Sources/frmMain.twin", "Sources/MainModule.twin"]) await openFile(c, SAMPLE_FILE(f));
      },
      annotate: ["CHANGELOG.md", "LICENCE.md"].map((file) => ({
        type: "arrow",
        from: { of: PE_ROW(file), at: "right", dx: 110 },
        to: PE_ROW(file),
      })),
    },
  ),
  // the thread list with no program running: the compiler's and the main thread
  annotatedPanelShot(
    "CallStack",
    "CALL STACK",
    { width: 360, height: 190 },
    {
      setup: "sample",
      annotate: [
        // the label under the main thread, an arrow straight up at it, and one that leaves its
        // right side level and then rises at the compiler's row, clear of the text below it
        {
          type: "label",
          text: "Active Threads",
          on: { of: CS_THREAD, at: "bottom", dy: 52 },
          side: "below",
          gap: 0,
        },
        { type: "arrow", from: { of: CS_THREAD, at: "bottom", dy: 49 }, to: { of: CS_THREAD, at: "bottom", dy: 4 } },
        {
          type: "arrow",
          from: { of: CS_THREAD, at: "bottom", dx: 82, dy: 65 },
          to: { of: CS_THREAD, at: "top", dx: 108, dy: -3 },
          elbow: true,
        },
      ],
    },
  ),
  panelShot("9a5c50d5", "PROJECT EXPLORER", [423, 526], {
    setup: "sample",
    out: "Features/Images/9a5c50d5-a9f8-44a7-96f7-ae84548bd7ef.png",
    prepare: toggleFileView,
    restore: toggleFileView,
  }),
  // the context menu of the Sources folder with the Add submenu, the way to Import marked
  annotatedPanelShot(
    "2b32ab8c",
    "PROJECT EXPLORER",
    { width: 300, height: 215 },
    {
      setup: "sample",
      out: "Miscellaneous/Images/2b32ab8c-fabc-4f42-9e6b-06e85574eaf4.png",
      async before(c) {
        // folded, so that the arrow to Add crosses no file name
        await peOpen(c, "Resources", false);
        await peOpen(c, "Sources", false);
      },
      async open(c) {
        await peRightClick(c, "Sources");
        await hoverItem(c, "Add");
      },
      annotate: [
        { type: "ring", on: { css: "#contextMenuSUB > *", text: "Import...", own: true } },
        {
          type: "arrow",
          from: { of: { css: "#contextMenuSUB > *", text: "Import..." }, at: "right", dx: 60 },
          to: { css: "#contextMenuSUB > *", text: "Import...", own: true },
          tipGap: 9,
        },
        // from the Sources row, past its name (the offsets count from the menu row's left
        // edge): level with Add, the line would cross CHANGELOG.md
        {
          type: "arrow",
          from: { of: { css: "#contextMenu > *", text: "Add" }, at: "left", dx: -30, dy: -14 },
          to: { css: "#contextMenu > *", text: "Add", own: true },
          tipGap: 9,
        },
      ],
    },
  ),
  // ---- with errors: a module of the page is edited, and put back
  annotatedPanelShot(
    "Diagnostics_Toggles",
    "PROBLEMS",
    { width: 430, height: 30 },
    {
      setup: "sample",
      before: (c) => editText(c, DIAG_TWO_ERRORS, [2, 0, 0, 3]),
      after: restoreText,
      annotate: [
        ...["statusErrors", "statusWarnings", "statusHints", "statusInfos"].map((id) => ({
          type: "box",
          on: DIAG_ITEM(id),
          pad: 1,
          halo: false,
        })),
        {
          type: "label",
          text: "Click to toggle ON/OFF",
          on: { of: DIAG_PANEL, at: "bottom-left", dx: 20, dy: 58 },
          side: "right",
          gap: 0,
        },
        ...["statusErrors", "statusWarnings", "statusHints", "statusInfos"].map((id) => ({
          type: "arrow",
          from: { of: DIAG_PANEL, at: "bottom-left", dx: 232, dy: 58 },
          to: { of: DIAG_ITEM(id), at: "bottom", dy: 7 },
          elbow: true,
        })),
      ],
    },
  ),
  annotatedPanelShot(
    "Diagnostics_Totals",
    "PROBLEMS",
    { width: 430, height: 30 },
    {
      setup: "sample",
      before: (c) => editText(c, DIAG_TWO_ERRORS, [2, 0, 0, 3]),
      after: restoreText,
      annotate: [
        ...["errorCount", "warningCount", "hintCount", "infoCount"].map((id) => ({
          type: "box",
          on: DIAG_ITEM(id),
          pad: 2,
          halo: false,
        })),
        {
          type: "label",
          text: "Total counts for each category",
          on: { of: DIAG_PANEL, at: "bottom-left", dx: 20, dy: 58 },
          side: "right",
          gap: 0,
        },
        ...["errorCount", "warningCount", "hintCount", "infoCount"].map((id) => ({
          type: "arrow",
          from: { of: DIAG_PANEL, at: "bottom-left", dx: 280, dy: 58 },
          to: { of: DIAG_ITEM(id), at: "bottom", dy: 8 },
          elbow: true,
        })),
      ],
    },
  ),
  {
    // five unrecognised symbols in one file, the first entry open
    out: "Miscellaneous/Images/e409ea37-96ad-44c5-8017-3699ef04b53d.png",
    setup: "sample",
    async take({ c }) {
      await resetUi(c);
      try {
        await floatPanel(c, "PROBLEMS", { width: 347, height: 193 });
        await editText(c, FIVE_ERRORS, [5, 0, 0, 0], "Sources/frmMain.twin");
        const row = await c.evaluate(`(() => {
  const area = (e) => e.getBoundingClientRect().width * e.getBoundingClientRect().height;
  const hits = [...document.querySelectorAll('${panelSel("PROBLEMS")} *')].filter((x) => /TB5079/.test(x.textContent) && area(x) > 0);
  const e = hits.sort((a, b) => area(a) - area(b))[0];
  const r = e.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
        await clickAt(c, row.x, row.y);
        await sleep(800);
        return await capture(c, "e409ea37", snapOut(await rectOf(c, panelSel("PROBLEMS"))), {
          away: () => parkMouse(c),
        });
      } finally {
        await restoreText(c);
        await unfloatPanel(c, "PROBLEMS");
      }
    },
  },
  editorOptionsShot(),
];

// ---- the editor's Options pop-up, its four selects drawn open at once

// EDITOR 1's own element `css` (its header's buttons).
const editorPanelPart = (css) =>
  `[...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "EDITOR 1")?.closest(".toolWindowContainer")?.querySelector(${JSON.stringify(css)})`;
const EDITOR_OPTIONS = ".ellipsesIcon2";
// The page the picture is of: EDITOR 1 alone, with no file open.
const EDITOR_OPTIONS_PAGE = { width: 760, height: 560 };
// The pop-up's selects, in its order, and their lists' names.
const EDITOR_SELECTS = ["folding", "whitespace", "fontSize", "navigationBar"];
const editorSelect = (i) => `#contextMenu > .contextMenuItem:nth-child(${i + 1}) select`;

// EDITOR 1 with no file open and every other panel out of the layout, in a page of
// EDITOR_OPTIONS_PAGE, its Options pop-up open (a real click on its button) and moved down
// and left, under the header, so that the four lists fit beside it: a native select's list is
// an OS window, so the four are drawn, open at once, to the right of the pop-up (the lists of
// lower rows nearer), each with an arrow from its select. The header's two buttons boxed and
// named. The default layout is put back after it. (A function declaration: sampleShots is
// made before this part of the file is run.)
function editorOptionsShot() {
  return { out: "IDE/Images/Editor.png", setup: "sample", take: takeEditorOptions };
}
async function takeEditorOptions({ c }) {
  await resetUi(c);
  // the earlier pictures of the setup have edited frmMain's code and put it back
  await closeTabs(c, [], { discard: true });
  for (const id of DOCKED_BESIDE_EDITOR) await undock(c, id);
  try {
    return await atSize(c, EDITOR_OPTIONS_PAGE.width, EDITOR_OPTIONS_PAGE.height, async () => {
      const ed = await settledBox(c, editorPanelRect);
      const button = await c.evaluate(`(() => {
  const e = ${editorPanelPart(EDITOR_OPTIONS)};
  const r = e?.getBoundingClientRect();
  return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);
      const tabs = await rectOf(c, TABS_BUTTON);
      if (!button || !tabs) throw new Error("EDITOR 1 has no Options or no Tabs List button");
      try {
        await clickAt(c, button.x + button.width / 2, button.y + button.height / 2);
        if (!(await menuOpened(c))) throw new Error("the Options button opened no pop-up");
        await c.evaluate(
          `Object.assign(document.getElementById("contextMenu").style, { left: "${ed.x + 24}px", top: "${tabs.y + tabs.height + 56}px" })`,
        );
        await frames(c);
        const at = await resolveAnchors(c, {
          popup: { css: "#contextMenu" },
          ...Object.fromEntries(EDITOR_SELECTS.map((n, i) => [n, { css: editorSelect(i) }])),
        });
        // each list's top 34 pixels under its select's middle, the lists of lower rows nearer the
        // pop-up, so that each arrow can leave its select level and turn down into its list
        // without crossing another
        const top = (n) => at[n].y + at[n].height / 2 + 34;
        const point = (x, y) => ({ rect: { x, y, width: 0, height: 0 } });
        const LIST = (n) => ({ css: `.tbShotList[data-name="${n}"]` });
        const lists = [];
        let prev = null;
        for (const n of [...EDITOR_SELECTS].reverse()) {
          lists.push({
            type: "list",
            name: n,
            select: { css: editorSelect(EDITOR_SELECTS.indexOf(n)) },
            at: prev
              ? { of: LIST(prev), at: "top-right", dx: 24, dy: top(n) - top(prev) }
              : point(at.popup.x + at.popup.width + 20, top(n)),
            rows: n === "fontSize" ? 7 : undefined,
          });
          prev = n;
        }
        const BUTTON = { rect: button };
        const POPUP = { css: "#contextMenu" };
        const annotate = [
          ...lists,
          ...EDITOR_SELECTS.map((n, i) => ({
            type: "arrow",
            from: { of: { css: editorSelect(i) }, at: "right", dx: 4 },
            to: { of: LIST(n), at: "top", dy: -3 },
            elbow: true,
          })),
          { type: "box", on: BUTTON, pad: 2, halo: false },
          { type: "box", on: { css: TABS_BUTTON }, pad: 2, halo: false },
          // the pop-up's arrow leaves the button level, to the left, and comes down onto it
          {
            type: "arrow",
            from: { of: BUTTON, at: "left", dx: -6 },
            to: { of: POPUP, at: "top-right", dx: -40, dy: -4 },
            elbow: true,
          },
          {
            type: "label",
            text: "Options",
            on: { of: POPUP, at: "top-right", dx: -54, dy: -32 },
            side: "left",
            gap: 0,
          },
          { type: "label", text: "Tabs List", on: { css: TABS_BUTTON }, side: "left", gap: 64 },
          {
            type: "arrow",
            from: { of: { css: TABS_BUTTON }, at: "left", dx: -60 },
            to: { css: TABS_BUTTON },
            tipGap: 8,
          },
        ];
        const { box } = await annotateOver(c, annotate);
        const popup = await rectOf(c, "#contextMenu");
        const area = union({ x: ed.x, y: ed.y, width: ed.width, height: popup.y + popup.height + 16 - ed.y }, box);
        return await capture(c, "Editor", snapOut(area, EDITOR_OPTIONS_PAGE.width, EDITOR_OPTIONS_PAGE.height), {
          away: () => parkMouse(c),
        });
      } finally {
        await unannotate(c);
        await closeMenus(c);
      }
    });
  } finally {
    await defaultLayout(c);
  }
}

// ---- Project Settings (BETA 1033's dialog; IDE Options is drawn by the same code, its classes
// `tbis-` for `tbps-`): a rail of the option groups under a filter box, and a pane that shows
// the group chosen (All, at first). In the pane each option is a row, `.tbps-optionRow` with the
// option's id as `data-option-id` (ids hold dots, so never a class selector), its name and
// description above each other on the left and its control on the right.

const SETTINGS_PANE = ".tbps-settingsPane";
const settingRowCss = (key) => `.tbps-optionRow[data-option-id="${key}"]`;
const SETTING_PARTS = { NAME: ".tbps-optionName", DESC: ".tbps-optionDesc", VALUE: ".tbps-optionValueCol" };
// A part of the row of `key`: NAME, DESC or VALUE.
const settingPart = (key, part) => `${settingRowCss(key)} ${SETTING_PARTS[part]}`;
const SETTING = (key, part) => ({ css: settingPart(key, part) });

// A group of the rail (`prefix` tbis for IDE Options), with a real click on its name; the pane
// then shows that group's rows only.
async function settingsGroup(c, title, prefix = "tbps") {
  await clickInModal(c, title, `.${prefix}-navItemText`);
  const chosen = await waitFor(
    c,
    () =>
      c.evaluate(
        `[...document.querySelectorAll(".${prefix}-navItemSelected .${prefix}-navItemText")].some((e) => e.textContent.trim() === ${JSON.stringify(title)})`,
      ),
    { timeout: 3000, interval: 50 },
  );
  if (!chosen) throw new Error(`the rail's ${title} was not chosen`);
  await dialogStill(c);
}

// Types `text` into the filter box above the rail, a real click and real keys.
async function settingsFilter(c, text) {
  const box = await shownRect(c, ".tbps-settingsSearch");
  if (!box) throw new Error("Project Settings has no filter box");
  await clickAt(c, box.x + box.width / 2, box.y + box.height / 2);
  await typeText(c, text);
  await dialogStill(c);
}

// The section of the group shown in the pane, as a rectangle.
const settingsSection = (c) => shownRect(c, `${SETTINGS_PANE} .tbps-groupSection`);

// The first element matching `css` that is drawn, as a rectangle.
const shownRect = (c, css) =>
  c.evaluate(`(() => {
  const e = [...document.querySelectorAll(${JSON.stringify(css)})].find((x) => x.getBoundingClientRect().width > 0);
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);

// Scrolls the pane until the row of `key`, which it shows, is `below` pixels under its top edge.
async function scrollToSetting(c, key, below = 6) {
  const done = await c.evaluate(`(() => {
  const pane = document.querySelector(${JSON.stringify(SETTINGS_PANE)});
  const row = document.querySelector(${JSON.stringify(settingRowCss(key))});
  if (!pane || !row || !row.getBoundingClientRect().height) return false;
  pane.scrollTop += row.getBoundingClientRect().top - pane.getBoundingClientRect().top - ${below};
  return true;
})()`);
  if (!done) throw new Error(`Project Settings shows no row ${key}`);
  await frames(c);
}

// The row of `key` as a rectangle.
const settingRow = (c, key) => shownRect(c, settingRowCss(key));

// A path in the dialog that holds the Windows user name (the build path the lane stages the
// project with, a library registered under the profile folder) names the user "User"
// instead, in the page only, in its text and in its text boxes. nameUserAsUserIn does it in
// each element `css` selects.
const nameUserAsUserIn = (c, css) =>
  c.evaluate(`(() => {
  const re = new RegExp(${JSON.stringify(USER_PATTERN)}, "gi");
  const roots = ${css ? `[...document.querySelectorAll(${JSON.stringify(css)})]` : `[[...document.querySelectorAll(".modalDialogContainer")].pop()]`};
  for (const m of roots) {
    const walk = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) n.nodeValue = n.nodeValue.replace(re, "User");
    for (const i of m.querySelectorAll("input, textarea")) i.value = i.value.replace(re, "User");
  }
})()`);
const nameUserAsUser = (c) => nameUserAsUserIn(c, null);

// Project > References filters the dialog to the library references and marks their row with a
// flash for 2.5 s (tbps_applyFilter), whose class stays on the row while it lasts, animations
// off or not: waits for it to be taken off.
async function noFlash(c) {
  // a class that a timer takes off after 2.5 s, and nothing waits on
  await c.evaluate(
    `for (const e of document.querySelectorAll(".tbps-highlight")) e.classList.remove("tbps-highlight")`,
  );
  await frames(c);
}

// The dialog of Project > Project Settings (or Project > References, which filters it to the
// library references), picture `out` of it, Cancel to close it. `prepare(c)` chooses a group
// or scrolls; `clipOf(box, c)` takes a part of the dialog; `unsteady`, capture's. The settings
// setups stage the project with the build path the templates have (startSettings), so no row
// shows a path under the user's folder.
const settingsShot = (
  out,
  {
    setup = "settings",
    command: id = "tbProject_ShowSettings",
    prepare = null,
    clipOf = (m) => m,
    annotate = null,
    unsteady = null,
  },
) => ({
  out,
  setup,
  take: ({ c }) =>
    inDialog(c, { command: id, title: "Project Settings", close: "Cancel", still: 500 }, async () => {
      await noFlash(c);
      await nameUserAsUser(c);
      if (prepare) await prepare(c);
      // the count's box has no height until the dialog has counted, which can be after it is still
      if (unsteady?.includes(CHANGED_COUNT)) {
        await waitFor(c, () => rectOf(c, CHANGED_COUNT.on.css), { timeout: 5000, interval: 100 });
      }
      return dialogShot(c, out, (m) => clipOf(m, c), annotate, { unsteady });
    }),
});

// The count of changed settings in the dialog's footer, an `unsteady` region of every picture
// that holds the footer (owner): BETA 1033 counts a setting changed as the dialog opens, and
// what it counts is no matter to the reader.
const CHANGED_COUNT = { on: { css: ".tbps-changedCount" } };

const LIBRARY_REFERENCES = "tbProject_ShowReferences";

// The last row of the library list that is showing: where a picture of the list can end.
const lastReferenceBottom = (c) =>
  c.evaluate(`(() => {
  const list = [...document.querySelectorAll(".referencesListNewOuter")].find((e) => e.getBoundingClientRect().width > 0);
  return Math.max(...[...list.querySelectorAll(".referencesListColVersion")].map((e) => e.getBoundingClientRect().bottom));
})()`);

const settingsShots = [
  // the two compiler option sections, the group Optimization, each a column of flags taller
  // than half the pane: scrolled to the first, shown whole, and the start of the second (its
  // first flags, Enable LLVM Compilation among them)
  settingsShot("LLVM/Images/llvmdoc1.png", {
    async prepare(c) {
      await settingsGroup(c, "Optimization");
      await scrollToSetting(c, "compiler.buildOptions");
    },
    unsteady: [CHANGED_COUNT],
  }),
  // the group Tracing: its two rows, from the title bar
  settingsShot("Features/Images/4fc2bf99-2bec-4943-837d-21038d791574.png", {
    prepare: (c) => settingsGroup(c, "Tracing"),
    clipOf: async (m, c) => {
      const s = await settingsSection(c);
      return { x: m.x, y: m.y, width: m.width, height: s.y + s.height + 14 - m.y };
    },
  }),
  // the Build Output Path row above the ActiveX Fusion Host one, which the group Build puts
  // fourteen rows apart: "Output Path" typed into the filter box shows the two together, the
  // Fusion row boxed; from the title bar to the Fusion row
  settingsShot("Features/Images/569150839-9ffc87ac-250d-40a4-bb47-669b607ad76f.png", {
    prepare: (c) => settingsFilter(c, "Output Path"),
    clipOf: async (m, c) => {
      const r = await settingRow(c, "project.fusionBuildPath");
      return { x: m.x, y: m.y, width: m.width, height: r.y + r.height + 8 - m.y };
    },
    annotate: [{ type: "box", on: { css: settingRowCss("project.fusionBuildPath") }, pad: 2 }],
  }),
  // the group Compiler, from the title bar to the Option Explicit On row
  settingsShot("Miscellaneous/Images/01009879-fdbc-4a8e-8683-353aab6193df.png", {
    prepare: (c) => settingsGroup(c, "Compiler"),
    clipOf: async (m, c) => {
      const r = await settingRow(c, "project.optionExplicit");
      return { x: m.x, y: m.y, width: m.width, height: r.y + r.height + 1 - m.y };
    },
  }),
  settingsShot("IDE/Images/project settings description text.png", {
    prepare: (c) => settingsGroup(c, "Compiler"),
    clipOf: async (_m, c) => {
      const r = await settingRow(c, "project.optionExplicit");
      return { x: r.x, y: r.y - 1, width: r.width, height: r.height + 2 };
    },
    // the description is under the name, against the row's left edge: from the empty space
    // to the right of its text, level with it, back to its last word
    annotate: [
      {
        type: "arrow",
        from: { of: { ...SETTING("project.optionExplicit", "DESC"), own: true }, at: "right", dx: 130 },
        to: { ...SETTING("project.optionExplicit", "DESC"), own: true },
      },
    ],
  }),
  settingsShot("Features/Images/017bd6f8-4b35-43a9-b6be-84cba69daf64.png", {
    // the group Compiler Warnings, the first sixteen warnings shown whole: the list scrolls in
    // a box of its own, which the page lets grow
    async prepare(c) {
      await settingsGroup(c, "Compiler Warnings");
      await c.evaluate(`document.querySelector(".tbps-warningsList").style.maxHeight = "none"`);
      await frames(c);
    },
    clipOf: async (_m, c) =>
      c.evaluate(`(() => {
  const w = document.querySelector(".tbps-warningsList").getBoundingClientRect();
  const rows = [...document.querySelectorAll(".tbps-warningsList .tbps-warningRow")].map((e) => e.getBoundingClientRect());
  const first = rows[0];
  const last = rows[15];
  return { x: w.x - 6, y: first.y - 6, width: w.width + 12, height: last.bottom - first.y + 8 };
})()`),
  }),
  settingsShot("Miscellaneous/Images/2a1c71fd-f81c-4bd3-b61a-0f2979e8961f.png", {
    // the group Compiler Warnings, its title to the fifteenth warning, TB0002's list drawn open
    // below its select and the two warnings Option Explicit is about ringed
    async prepare(c) {
      await settingsGroup(c, "Compiler Warnings");
      await c.evaluate(`document.querySelector(".tbps-warningsList").style.maxHeight = "none"`);
      await frames(c);
    },
    clipOf: async (_m, c) =>
      c.evaluate(`(() => {
  const s = document.querySelector(${JSON.stringify(SETTINGS_PANE)}).getBoundingClientRect();
  const t = [...document.querySelectorAll(".tbps-groupTitle")].find((e) => e.getBoundingClientRect().width).getBoundingClientRect();
  const rows = [...document.querySelectorAll(".tbps-warningsList .tbps-warningRow")].map((e) => e.getBoundingClientRect());
  const w = document.querySelector(".tbps-warningsList").getBoundingClientRect();
  const y = t.y - 8;
  return { x: s.x + 8, y, width: w.right + 12 - (s.x + 8), height: rows[14].bottom + 1 - y };
})()`),
    annotate: [
      { type: "list", select: { css: ".tbps-warningRow:has(.warning_TB0002_warning) .tbps-warningState" } },
      // a ring round each code: the rows are 36 px apart, and one ring round both would be a
      // circle through their letters
      { type: "ring", on: { css: ".tbps-warningDesc b", text: "TB0002" }, pad: 2, padX: 4 },
      { type: "ring", on: { css: ".tbps-warningDesc b", text: "TB0003" }, pad: 2, padX: 4 },
    ],
  }),
  settingsShot("IDE/Images/ProjectSettings_LibraryReferences.png", {
    command: LIBRARY_REFERENCES,
    unsteady: [CHANGED_COUNT],
  }),
  settingsShot("IDE/Images/ProjectSettings_AvailableCOMReferences.png", {
    command: LIBRARY_REFERENCES,
    unsteady: [CHANGED_COUNT],
    async prepare(c) {
      await clickInModal(c, "Available COM References");
      const listed = await waitFor(
        c,
        async () =>
          (await c.evaluate(
            `[...document.querySelectorAll(".referencesListNewOuter")].some((e) => e.getBoundingClientRect().width > 0 && e.querySelectorAll(".referencesListColVersion").length > 3)`,
          )) === true,
        { timeout: 20000, interval: 250 },
      );
      if (!listed) throw new Error("the Available COM References list stayed empty");
      await dialogStill(c, { ms: 500 });
      // Some libraries are registered under the user's profile folder
      await nameUserAsUser(c);
      await frames(c);
      const names = await c.evaluate(
        `[...document.querySelectorAll(".referencesListNewOuter")].find((e) => e.getBoundingClientRect().width > 0).innerText.split("\\n").filter(Boolean).slice(0, 12).join(" | ")`,
      );
      say(c.shot.name, `  Available COM References starts: ${names}`);
    },
  }),
  // the group Version Info of a project whose version resource is filled in (the fixture
  // test/shots/settings/versioninfo.json), the whole dialog: what App.Major, App.ProductName,
  // App.FileDescription and the others return; from the title bar to the version resource's
  // Auto-Increment row, so neither the footer (whose count of changes comes and goes) nor the
  // type library's rows, cut by the pane's edge
  settingsShot("IDE/Images/ProjectSettings_VersionInfo.png", {
    setup: "settings-version",
    prepare: (c) => settingsGroup(c, "Version Info"),
    clipOf: async (m, c) => {
      const r = await settingRow(c, "project.versionAutoIncrement");
      if (!r) throw new Error("Project Settings shows no Auto-Increment row");
      return { x: m.x, y: m.y, width: m.width, height: r.y + r.height + 1 - m.y };
    },
  }),
  settingsShot("Features/Packages/Images/LibrarySymbols.png", {
    setup: "settings-symbols",
    command: LIBRARY_REFERENCES,
    clipOf: async (m, c) => {
      const alias = await shownRect(c, ".referencesListColSymbolOverride");
      return { x: m.x, y: m.y, width: m.width, height: alias.y + alias.height + 10 - m.y };
    },
  }),
  settingsShot("Features/Images/569100769-f1f2790a-0094-4843-809f-a8a9e928fd41.png", {
    setup: "settings-fusion",
    command: LIBRARY_REFERENCES,
    // the table scrolled right to the Locale to Fusion columns, from the label to the list's foot,
    // the rail left out
    async prepare(c) {
      await c.evaluate(`(() => {
  const l = [...document.querySelectorAll(".referencesListNewOuter")].find((e) => e.getBoundingClientRect().width > 0);
  l.scrollLeft = l.scrollWidth;
})()`);
      await frames(c);
    },
    clipOf: async (_m, c) => {
      const label = await shownRect(c, settingPart("project.references", "NAME"));
      const list = await shownRect(c, ".referencesListNewOuter");
      const x = label.x - 12;
      return {
        x,
        y: label.y - 12,
        width: list.x + list.width + 12 - x,
        height: list.y + list.height + 8 - (label.y - 12),
      };
    },
  }),
  settingsShot("Tutorials/WebView2/Images/tbWebView2References.png", {
    setup: "settings-webview2",
    command: LIBRARY_REFERENCES,
    clipOf: referencesListClip,
  }),
  // the library references of Samples 4 and 5 (owner, 2026-12-08): the two type libraries of an
  // Office add-in each, the Add-In Designer with VBA Extensibility 5.3 or the Office 16.0 Object
  // Library, in the sample exported from the install unchanged
  ...["4", "5"].map((id) =>
    settingsShot(`Tutorials/Samples/Images/Sample_${id}_References.png`, {
      setup: `sample${id}`,
      command: LIBRARY_REFERENCES,
      clipOf: referencesListClip,
    }),
  ),
];

// The label, the tabs and the rows of the library list, as Project > References shows them.
async function referencesListClip(_m, c) {
  const label = await shownRect(c, settingPart("project.references", "NAME"));
  const list = await shownRect(c, ".referencesListNewOuter");
  const bottom = await lastReferenceBottom(c);
  const x = label.x - 12;
  return { x, y: label.y - 12, width: list.x + list.width + 12 - x, height: bottom + 12 - (label.y - 12) };
}

// ---- the IDE's own icons, as the pages show them inline

// An icon clipped to its element's box: `find(c)` returns the rectangle.
const glyphShot = (name, find, { prepare = null, restore = null, away = true } = {}) => ({
  out: `IDE/Images/${name}.png`,
  setup: "glyphs",
  async take({ c }) {
    await resetUi(c);
    try {
      if (prepare) await prepare(c);
      const r = await find(c);
      if (!r) throw new Error(`no element for the ${name} icon`);
      return await capture(c, name, snapOut(r), { away: away ? () => parkMouse(c) : null });
    } finally {
      if (restore) await restore(c);
    }
  },
});

// The element matching `css` in the docked panel headed `title`.
const inDocked = (title, css) => (c) => dockedRect(c, title, css);

// The icon of an entry of the Add submenu (Sources > right click > Add), the mouse left on Add.
const addMenuIcon = (text) => ({
  find: (c) =>
    c.evaluate(`(() => {
  const row = [...document.querySelectorAll("#contextMenuSUB > .contextMenuItem")].find((e) => e.innerText.trim().startsWith(${JSON.stringify(text)}));
  const e = row?.querySelector(".contextMenuItemIcon");
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`),
  options: {
    away: false,
    async prepare(c) {
      await peOpen(c, "Sources", true);
      await peRightClick(c, "Sources");
      await hoverItem(c, "Add");
    },
    restore: closeMenus,
  },
});

const sourcesOpen = (c) => peOpen(c, "Sources", true);

const glyphShots = [
  glyphShot("Settings", inDocked("PROJECT EXPLORER", '[title="Project Settings"]')),
  glyphShot("Toggle", inDocked("PROJECT EXPLORER", '[title^="Toggle file view"]')),
  glyphShot("Add", inDocked("PROJECT EXPLORER", '[title="Add..."]')),
  glyphShot("Folder", treeIcon("Sources"), { prepare: sourcesOpen }),
  glyphShot("File-Green", treeIcon("CHANGELOG.md"), { prepare: sourcesOpen }),
  glyphShot("tB-Green", treeIcon("frmMain.tbform"), { prepare: sourcesOpen }),
  glyphShot("tB-Red", treeIcon("MainModule.twin"), { prepare: sourcesOpen }),
  glyphShot("tB-Blue", addMenuIcon("Add Module (.BAS)").find, addMenuIcon("Add Module (.BAS)").options),
  glyphShot("tB-Orange", addMenuIcon("Add Class (.CLS)").find, addMenuIcon("Add Class (.CLS)").options),
  glyphShot("DebugConsole_AutoScroll", inDocked("DEBUG CONSOLE", '[title="Auto Scroll"]')),
  glyphShot("DebugConsole_Clear", inDocked("DEBUG CONSOLE", '[title="Clear Debug Console"]')),
  glyphShot("DebugConsole_Options", inDocked("DEBUG CONSOLE", ".ellipsesIcon2")),
  glyphShot("DebugConsole_Input", inDocked("DEBUG CONSOLE", ".debugConsoleEntryMarker")),
  glyphShot("Clear", (c) => shownRect(c, `${panelSel("WATCHES")} [title="Clear Watches"]`), {
    async prepare(c) {
      await floatPanel(c, "WATCHES", { width: 300, height: 76 });
    },
    restore: (c) => unfloatPanel(c, "WATCHES"),
  }),
];

// ---- the Global Search add-in that the install ships, with Sample 15's project open

const GS_FILE = "/tbGlobalSearchAddIn1/Sources/MainModule.twin";
// the floating panel that holds the add-in's tool window, and the window's body
const GS_PANEL = `toolWindowsById[${JSON.stringify(GS_WINDOW)}]?.shadowDom.host.closest(".floatingPanel")`;
const GS_BODY = `toolWindowsById[${JSON.stringify(GS_WINDOW)}].bodyElement`;
const GS_OPTIONS = [
  "searchBarMatchCase",
  "searchBarMatchWholeWordOnly",
  "searchBarRegex",
  "searchBarInsidePackages",
  "searchBarExcludeComments",
];
// the status bar under the results says how long the search took, which no two runs agree on:
// its pixels, and its words in the two themes
const GS_STATUS = { on: { css: "#searchStatus" } };
const GS_TOOK = { dark: [/\d+ms/], light: [/\d+ms/] };

const gsPanelRect = (c) =>
  c.evaluate(`(() => {
  const p = ${GS_PANEL};
  if (!p) return null;
  const r = p.getBoundingClientRect();
  return r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

// The add-in's tool window, shown with a real click on its toolbar button when it is not
// showing, as a floating panel of `width` by `height`.
async function gsShow(c, { width, height }) {
  if (!(await gsPanelRect(c))) {
    await click(c, GS_BUTTON);
    if (!(await waitFor(c, () => gsPanelRect(c), { timeout: 5000, interval: 50 }))) {
      throw new Error("the Global Search button showed no tool window");
    }
  }
  await c.evaluate(
    `Object.assign(${GS_PANEL}.style, { left: "140px", top: "120px", width: "${width}px", height: "${height}px" })`,
  );
  await endFlash(c, GS_PANEL);
  return gsPanelRect(c);
}

// Closes the tool window with a real click on its close button.
async function gsHide(c) {
  const x = await c.evaluate(`(() => {
  const e = ${GS_PANEL}?.querySelector(".sectionHeader .codicon-close");
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
  if (x) {
    await clickAt(c, x.x, x.y);
    await waitFor(c, async () => !(await gsPanelRect(c)), { timeout: 3000, interval: 50 });
  }
  await parkMouse(c);
}

// What the search found, as the status bar under the results says it, less the time it took
// ("2 matches · 2 files"), and the number of rows the results draw.
const gsResults = (c) =>
  c.evaluate(`(() => {
  const b = ${GS_BODY};
  const status = b.querySelector("#searchStatus")?.innerText.replace(/ · took .*$/, "") ?? null;
  return status + " / " + (b.querySelector("#gsVirtualRows")?.children.length ?? 0);
})()`);

// A search for `query` with only Packages ticked, or none, and All files, each option set with
// a real click or a pick (which the add-in saves with SaveSetting). The add-in searches a
// moment after the last key: done when the status bar and the rows have not changed for two
// seconds.
async function gsSearch(c, query, { packages = false } = {}) {
  for (const id of GS_OPTIONS) {
    const want = packages && id === "searchBarInsidePackages";
    if ((await c.evaluate(`${GS_BODY}.querySelector("#${id}").checked`)) !== want) {
      await click(c, { toolWindow: GS_WINDOW, css: `#${id}Label` });
    }
  }
  if ((await c.evaluate(`${GS_BODY}.querySelector("#searchFileType").value`)) !== "all") {
    await c.evaluate(`(() => {
  const s = ${GS_BODY}.querySelector("#searchFileType");
  s.value = "all";
  s.dispatchEvent(new Event("change", { bubbles: true }));
})()`);
  }
  if ((await c.evaluate(`${GS_BODY}.querySelector("#searchBarInput").value`)) !== query) {
    await click(c, { toolWindow: GS_WINDOW, css: "#searchBarInput" });
    const focused = await waitFor(
      c,
      () => c.evaluate(`${GS_BODY}.getRootNode().activeElement?.id === "searchBarInput"`),
      { timeout: 3000, interval: 50 },
    );
    if (!focused) throw new Error("the search box did not take the focus");
    // Emptied first, and typed into once it is empty: the key after the add-in's own Ctrl+A
    // is lost (the BETA 1052 add-in searched "utton1" for "Button1").
    if (await c.evaluate(`${GS_BODY}.querySelector("#searchBarInput").value !== ""`)) {
      await pressKey(c, "a", { ctrl: true });
      await pressKey(c, "Backspace");
      const empty = await waitFor(c, () => c.evaluate(`${GS_BODY}.querySelector("#searchBarInput").value === ""`), {
        timeout: 3000,
        interval: 50,
      });
      if (!empty) throw new Error("the search box did not empty");
      await sleep(500);
    }
    if (query) await typeText(c, query, { delay: 150 });
  }
  const typed = await c.evaluate(`${GS_BODY}.querySelector("#searchBarInput").value`);
  if (typed !== query) throw new Error(`the search box holds ${JSON.stringify(typed)}, not ${JSON.stringify(query)}`);
  let last = null;
  let since = 0;
  const settled = await waitFor(
    c,
    async () => {
      const n = await gsResults(c);
      if (n !== last) [last, since] = [n, Date.now()];
      return Date.now() - since >= 2000;
    },
    { timeout: 30000, interval: 200 },
  );
  if (!settled) throw new Error(`the search for "${query}" never settled`);
  await c.evaluate(`${GS_BODY}.getRootNode().activeElement?.blur()`);
  await frames(c);
  return last;
}

// The tool window 389 pixels tall after a search for `query`; with `head`, its part above
// the results.
const gsShot = (name, query, { packages = false, head = false } = {}) => ({
  out: `IDE/AddIns/Images/${name}.png`,
  setup: "global-search",
  themeWords: head ? null : GS_TOOK,
  async take({ c }) {
    await resetUi(c);
    try {
      const panel = await gsShow(c, { width: 352, height: 389 });
      const found = await gsSearch(c, query, { packages });
      if (query) say(c.shot.name, `  the search for "${query}" finds ${found}`);
      let clip = panel;
      if (head) {
        const list = await c.evaluate(`${GS_BODY}.querySelector("#gsResults").getBoundingClientRect().top`);
        clip = { ...panel, height: list - panel.y };
      }
      return await capture(c, name, snapOut(clip), {
        away: () => parkMouse(c),
        unsteady: head ? null : [GS_STATUS],
      });
    } finally {
      await gsHide(c);
    }
  },
});

// The toolbar with a project open, the Global Search add-in's button at the right: as wide
// as Toolbar_1 and the button, which comes after the theme's, so that the close button of
// the bar is as far from it as it is from the theme's there. `before(c)` brings the editor
// to the state the toolbar shows, and `after(c)`, when given, takes it out of that state.
const searchToolbarShot = (name, setup, before, after = null) => ({
  out: `IDE/Images/${name}.png`,
  setup,
  async take({ c }) {
    await resetUi(c);
    try {
      await before(c);
      const theme = await rectOf(c, "#menuBarColorMode");
      const b = await rectOf(c, `#${GS_BUTTON}`);
      if (!theme || !b) throw new Error("the toolbar has no theme button or no Global Search button");
      const width = Math.ceil(TOOLBAR_WIDTH + b.x + b.width - (theme.x + theme.width));
      return await atSize(c, width, IDE_SIZE.height, async () =>
        capture(c, name, snapOut(await toolbarRect(c), width, IDE_SIZE.height), {
          away: () => parkMouse(c),
        }),
      );
    } finally {
      if (after) await after(c);
    }
  },
});

// Whether the IDE is running the project (Start pressed, not yet ended).
const codeExecuting = (c) => c.evaluate("!!context.codeExecuting?.value");

// The project run, as Start does, once the IDE says it is running; and ended, as Stop does.
async function startRun(c) {
  await command(c, "tbDebug_StartOrContinue");
  if (!(await waitFor(c, () => codeExecuting(c), { timeout: 60000, interval: 100 }))) {
    throw new Error("the IDE never started running the project");
  }
  await frames(c);
}
async function stopRun(c) {
  if (!(await codeExecuting(c))) return;
  await command(c, "tbDebug_Stop");
  if (!(await waitFor(c, async () => !(await codeExecuting(c)), { timeout: 30000, interval: 100 }))) {
    throw new Error("the IDE did not stop running the project");
  }
  await frames(c);
}

const globalSearchShots = [
  {
    // the add-in's button, with a little of the toolbar each side of it
    out: "IDE/AddIns/Images/Toolbar_GlobalSearch.png",
    setup: "global-search",
    async take({ c }) {
      await resetUi(c);
      const bar = await toolbarRect(c);
      const b = await rectOf(c, `#${GS_BUTTON}`);
      return capture(
        c,
        "Toolbar_GlobalSearch",
        snapOut({ x: b.x - 10, y: bar.y, width: b.width + 20, height: bar.height }),
        { away: () => parkMouse(c) },
      );
    },
  },
  // the toolbar with a project open and no editor
  searchToolbarShot("Toolbar_2", "global-search", (c) => closeTabs(c)),
  gsShot("GlobalSearch", "", { head: true }),
  gsShot("GlobalSearch_2", "Button1", { packages: true }),
  // the sample's module open: the Outline lists what it declares
  panelShot("Outline_1", "OUTLINE", [300, 96], {
    setup: "global-search",
    async before(c) {
      await openFile(c, GS_FILE);
    },
    async prepare(c) {
      const listed = await waitFor(
        c,
        () =>
          c.evaluate(
            `!!document.querySelector(${JSON.stringify(panelSel("OUTLINE"))})?.innerText.includes("MainModule")`,
          ),
        { timeout: 10000, interval: 100 },
      );
      if (!listed) throw new Error("the Outline never listed MainModule");
      await frames(c);
    },
  }),
  menuShot("Menu_Add-Ins_GlobalSearch", "Add-Ins", null, { setup: "global-search" }),
  {
    // the message the add-in's entry in the Add-Ins menu shows, closed with its own button
    out: "IDE/Menu/Images/GlobalSearch-Popup.png",
    setup: "global-search",
    async take({ c }) {
      await resetUi(c);
      await openMenu(c, "Add-Ins");
      const it = (await menuItems(c)).find((i) => i.text.startsWith("GlobalSearchAddIn"));
      if (!it) throw new Error("the Add-Ins menu has no GlobalSearchAddIn entry");
      await clickAt(c, it.x + it.width / 2, it.y + it.height / 2);
      const box = await waitFor(
        c,
        () =>
          c.evaluate(`(() => {
  const t = document.getElementById("msgBox1text");
  if (!t || !/not been implemented/.test(t.textContent)) return null;
  const e = document.getElementById("msgBoxInner1");
  const r = e.getBoundingClientRect();
  return r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`),
        { timeout: 5000, interval: 50 },
      );
      if (!box) throw new Error("the Add-Ins entry showed no message");
      try {
        // with its 1 px outline, which is outside its box
        return await capture(c, "GlobalSearch-Popup", snapOut(grow(box, OUTLINE)), { away: () => parkMouse(c) });
      } finally {
        const x = await rectOf(c, "#closeMsgBox1");
        if (x) await clickAt(c, x.x + x.width / 2, x.y + x.height / 2);
        await waitFor(c, async () => !(await rectOf(c, "#msgBox1text")), { timeout: 3000, interval: 50 });
        await parkMouse(c);
      }
    },
  },
];

// ---- Sample 6, the CustomControls sample: its controls are in the CustomControls package,
// and their toolbox images in the package's Miscellaneous folder

const CC_PACKAGE = "CustomControlsPackage";

const sample6Shots = [
  annotatedPanelShot(
    "ccGridButtonImage",
    "PROJECT EXPLORER",
    { width: 400, height: 330 },
    {
      setup: "sample6",
      out: "Tutorials/CustomControls/Images/ccGridButtonImage.png",
      async before(c) {
        await peOpen(c, "Sources", false);
        await peOpen(c, "Packages", true);
        await peOpen(c, CC_PACKAGE, true);
        await peOpen(c, "Miscellaneous", true, CC_PACKAGE);
      },
      annotate: [
        {
          type: "arrow",
          from: { of: PE_ROW("frmGrid.png"), at: "right", dx: 110 },
          to: PE_ROW("frmGrid.png"),
        },
      ],
    },
  ),
];

// ---- the designers: a form, the Format menu over a selection, and a report (setup designer)

const DESIGNER_GLOBALS = "getCurrentFormEditorGlobals()";
// the open designer's own area, which dialogStill watches
const DESIGNER_AREA = `${DESIGNER_GLOBALS}?.designerContainer?.parentElement`;

// Waits until the open designer has its form from the compiler and is not covered by RESYNC,
// and then until nothing in it has changed for half a second and its pictures are decoded.
async function designerShown(c) {
  const ready = await waitFor(
    c,
    () =>
      c.evaluate(`(() => {
  const g = ${DESIGNER_GLOBALS};
  return !!g && g.gotInitialFormData === true && g.resyncOverlay.style.visibility !== "visible";
})()`),
    { timeout: 20000, interval: 100 },
  );
  if (!ready) throw new Error("the designer never showed its form");
  await dialogStill(c, { ms: 500, root: DESIGNER_AREA });
}

// Opens a form or report of the sample's Sources in its designer, and waits for it.
async function openDesigner(c, file) {
  await openFile(c, SAMPLE_FILE(`Sources/${file}`));
  await designerShown(c);
}

// The names of the controls selected in the open designer, sorted (the form's own name when
// no control is).
const selectedControls = (c) =>
  c.evaluate(`(${DESIGNER_GLOBALS}.selectedControls || []).map((x) => x.properties.Name).sort()`);

// The centres of the named controls of the open designer: the form's client area, offset by
// each control's Left and Top (in pixels in the .tbform), as long as what is drawn there is a
// control.
const controlCentres = (c, names) =>
  c.evaluate(`(() => {
  const g = ${DESIGNER_GLOBALS};
  const d = g.designer.getBoundingClientRect();
  return ${JSON.stringify(names)}.map((n) => {
    const p = g.allControls.find((x) => x.properties.Name === n)?.properties;
    if (!p) return null;
    const at = { x: d.x + p.Left + p.Width / 2, y: d.y + p.Top + p.Height / 2 };
    return document.elementFromPoint(at.x, at.y)?.closest(".baseControl") ? at : null;
  });
})()`);

// A real click with the left button at x, y; with `ctrl`, Ctrl held.
async function pressAt(c, x, y, { ctrl = false } = {}) {
  const modifiers = ctrl ? 2 : 0;
  await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, modifiers });
  for (const type of ["mousePressed", "mouseReleased"]) {
    await c.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, modifiers });
  }
}

// frmControls open with both its buttons selected, as a person selects them: a click on the
// first and a Ctrl+click on the second. With two controls selected the Format menu has every
// command but the two Make Equal, which it greys.
const FORMAT_SELECTION = ["Command1", "Command2"];
async function selectTwoControls(c) {
  await openDesigner(c, "frmControls.tbform");
  const want = FORMAT_SELECTION.join();
  if ((await selectedControls(c)).join() !== want) {
    const at = await controlCentres(c, FORMAT_SELECTION);
    if (at.includes(null)) throw new Error(`the designer does not draw ${FORMAT_SELECTION.join(" and ")}`);
    await pressAt(c, at[0].x, at[0].y);
    await pressAt(c, at[1].x, at[1].y, { ctrl: true });
    const selected = await waitFor(c, async () => (await selectedControls(c)).join() === want, {
      timeout: 3000,
      interval: 50,
    });
    if (!selected) throw new Error(`the clicks selected ${JSON.stringify(await selectedControls(c))}`);
  }
  await parkMouse(c);
  await frames(c);
}

// MyReport, added as a person adds a report: Sources > Add > Add Windows Report, and the name
// the IDE offers, MyReport, taken with Enter. It is added to the project in the page and saved
// nowhere; once per IDE.
async function addReport(ctx) {
  if (ctx.report) return;
  const { c } = ctx;
  await resetUi(c);
  // the other theme's pictures were taken after it was added: it is opened
  const REPORT = SAMPLE_FILE("Sources/MyReport.tbreport");
  if (await c.evaluate(`!!fs.tree.resolvePath(${JSON.stringify(`twinbasic:${REPORT}`)})`)) {
    await openFile(c, REPORT);
  } else {
    await newReport(c);
  }
  const opened = await waitFor(c, async () => (await editorTabs(c)).some((t) => t.name === "MyReport.tbreport"), {
    timeout: 10000,
    interval: 100,
  });
  if (!opened) throw new Error("the new report did not open in the designer");
  await designerShown(c);
  ctx.report = true;
}

// Sources > Add > Add Windows Report in the Project Explorer, and its name taken as offered.
async function newReport(c) {
  // the Project Explorer floats for it, since an earlier picture may have taken it out of the
  // layout, and goes again once the name is taken
  try {
    await floatPanel(c, "PROJECT EXPLORER", { width: 300, height: 400 });
    try {
      await peOpen(c, "Sources", true);
      await peRightClick(c, "Sources");
      await hoverItem(c, "Add");
      const it = (await menuItems(c, true)).find((i) => i.text.startsWith("Add Windows Report"));
      if (!it) throw new Error("the Add submenu has no Add Windows Report");
      await mouseMove(c, it.x + 20, it.y + it.height / 2);
      await frames(c);
      await clickAt(c, it.x + 20, it.y + it.height / 2);
    } catch (e) {
      // not after the click: the Escape closeMenus may press would end the renaming
      await closeMenus(c);
      throw e;
    }
    // the new file's row, its name in a text box to rename it
    const offered = await waitFor(
      c,
      () => c.evaluate(`document.activeElement?.tagName === "INPUT" ? document.activeElement.value : null`),
      { timeout: 5000, interval: 50 },
    );
    if (offered !== "MyReport.tbreport") {
      throw new Error(`Add Windows Report offered the name ${JSON.stringify(offered)}`);
    }
    await pressKey(c, "Enter");
  } finally {
    await unfloatPanel(c, "PROJECT EXPLORER");
  }
}

// EDITOR 1's box, its header included.
// The box `measure(c)` returns once two reads 100 ms apart agree: the panels are laid out
// again a moment after the page changes size.
async function settledBox(c, measure) {
  let last = null;
  const box = await waitFor(
    c,
    async () => {
      const now = await measure(c);
      const same = last && JSON.stringify(now) === JSON.stringify(last);
      last = now;
      return same && now;
    },
    { timeout: 5000, interval: 100 },
  );
  if (!box) throw new Error("a panel kept changing size");
  return box;
}

// The page size at which the panel `measure(c)` returns has the width and height `want`
// gives (one of them, or both). A panel can grow with the page by less than the page does:
// the page size is a first guess, measured, and corrected once along the slope that gives. A
// size `want` does not give stays IDE_SIZE's.
async function fitPage(c, measure, want) {
  const at = await settledBox(c, measure);
  const guess = { ...IDE_SIZE };
  for (const k in want) guess[k] = Math.round(IDE_SIZE[k] + want[k] - at[k]);
  const then = await atSize(c, guess.width, guess.height, () => settledBox(c, measure));
  const fit = { ...guess };
  for (const k in want) {
    if (then[k] !== at[k]) {
      fit[k] = Math.round(guess[k] + ((want[k] - then[k]) * (guess[k] - IDE_SIZE[k])) / (then[k] - at[k]));
    }
  }
  return fit;
}

// EDITOR 1 with one designer open and no other tab, at the size of the old pictures. The
// panels the default layout docks around it are taken out of the layout first, so that the
// page is no larger than the editor: in a page of about 1920 by 1030, the captures of the
// striped ground behind a designer alternate between two versions a few pixels apart, and
// no two in a row agree.
const EDITOR_SIZE = { width: 1319, height: 698 };
const DOCKED_BESIDE_EDITOR = [
  "TOOLBOX",
  "PROJECT EXPLORER",
  "PROPERTIES",
  "DEBUG CONSOLE",
  "PROBLEMS",
  "CALL STACK",
  "VARIABLES",
];
function designerShot(name, file, { report = false } = {}) {
  return {
    out: `IDE/Images/${name}.png`,
    setup: "designer",
    async take(ctx) {
      const { c } = ctx;
      await resetUi(c);
      if (report) await addReport(ctx);
      await openDesigner(c, file);
      await closeTabs(c, [file], { discard: true });
      for (const id of DOCKED_BESIDE_EDITOR) await undock(c, id);
      const { width, height } = await fitPage(c, editorPanelRect, EDITOR_SIZE);
      return atSize(c, width, height, async () => {
        const box = await settledBox(c, editorPanelRect);
        await designerShown(c);
        return capture(c, name, snapOut(box, width, height), { away: () => parkMouse(c) });
      });
    },
  };
}

const formatShot = (name, item = null) =>
  menuShot(name, "Format", item, { setup: "designer", before: selectTwoControls });

const designerShots = [
  designerShot("tbForm", "MyForm.tbform"),
  formatShot("Menu_Format_1"),
  formatShot("Menu_Format_Align", "Align"),
  formatShot("Menu_Format_MakeSameSize", "Make Same Size"),
  // with three controls selected, so that Make Equal is live (setup forms-chapter, frmMain:
  // Command1, Check1 and Command2(0), at Left 10, 140 and 250 as in Arranging.md's example)
  menuShot("Menu_Format_HorizontalSpacing", "Format", "Horizontal Spacing", {
    setup: "forms-chapter",
    before: async (c) => {
      await formsDesigner(c);
      await selectNamed(c, ["Command1", "Check1", "Command2(0)"]);
      await parkMouse(c);
    },
    after: formsReset,
  }),
  formatShot("Menu_Format_VerticalSpacing", "Vertical Spacing"),
  // the toolbar with a form open in the designer
  searchToolbarShot("Toolbar_3", "designer", (c) => openDesigner(c, "MyForm.tbform")),
  // the same while the project runs: its Sub Main shows frmMain, which stays open until Stop
  searchToolbarShot(
    "Toolbar_4",
    "designer",
    async (c) => {
      await openDesigner(c, "MyForm.tbform");
      await startRun(c);
      await clearUserFromConsole(c);
    },
    stopRun,
  ),
  // the report's pictures last: the first of them adds the report to the project
  designerShot("tbReport", "MyReport.tbreport", { report: true }),
  {
    // The Toolbox with the report open, from its title bar to a little below the report's
    // last tool. Docked, as the default layout has it: the report's tools hide the others
    // only inside the window's own layout, and a floating Toolbox shows every tool whatever
    // the designer. An earlier picture has taken it out of the layout: Window > Panel Layouts
    // > Default puts it back.
    out: "IDE/Images/Toolbox_Report.png",
    setup: "designer",
    async take(ctx) {
      const { c } = ctx;
      await resetUi(c);
      await addReport(ctx);
      const docked = () => c.evaluate(`isPanelIdDocked("TOOLBOX")`);
      if (!(await docked())) {
        await command(c, "tbPanels_SetActiveLayoutDefault");
        if (!(await waitFor(c, docked, { timeout: 5000, interval: 50 }))) {
          throw new Error("the default layout did not dock the Toolbox");
        }
      }
      await openDesigner(c, "MyReport.tbreport");
      // The docked panel's box, to the bottom of its last tool, once only the report's show;
      // in a page as wide as makes the panel as wide as the old picture, so that its title
      // bar has room for its buttons.
      const reportTools = () =>
        c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "TOOLBOX");
  const p = h?.closest(".toolWindowContainer");
  if (!p) return null;
  const t = [...p.querySelectorAll(".toolboxItemOuter")].filter((e) => e.getBoundingClientRect().width);
  if (!t.length || !t.every((e) => e.classList.contains("toolboxReportCtrl"))) return null;
  const r = p.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: Math.max(...t.map((e) => e.getBoundingClientRect().bottom)) - r.y };
})()`);
      if (!(await waitFor(c, reportTools, { timeout: 5000, interval: 100 }))) {
        throw new Error("the docked Toolbox did not show the report's tools alone");
      }
      const { width, height } = await fitPage(c, reportTools, { width: 198 });
      return atSize(c, width, height, async () => {
        const box = await settledBox(c, reportTools);
        // the layout puts the focus on the Pointer, which draws a box round it
        await c.evaluate("document.activeElement?.blur?.()");
        return capture(c, "Toolbox_Report", snapOut({ ...box, height: box.height + 12 }, width, height), {
          away: () => parkMouse(c),
        });
      });
    },
  },
];

// ---- the panels with a control on a form (setups forms and settings-webview2)

// Selects the control `name` of the open designer with a real click on it.
async function selectControl(c, name) {
  if ((await selectedControls(c)).join() !== name) {
    const [at] = await controlCentres(c, [name]);
    if (!at) throw new Error(`the designer does not draw ${name}`);
    await pressAt(c, at.x, at.y);
    if (!(await waitFor(c, async () => (await selectedControls(c)).join() === name, { timeout: 3000, interval: 50 }))) {
      throw new Error(`the click selected ${JSON.stringify(await selectedControls(c))}, not ${name}`);
    }
  }
  await parkMouse(c);
  await frames(c);
}

const editorPanelRect = (c) => dockedRect(c, "EDITOR 1");

const PROPS = panelSel("PROPERTIES");
// A row of the floating PROPERTIES panel, by its property's name (its title starts with it,
// and goes on with the property's description when it has one), and the cell of its value.
const PROP_NAME = (name) => `${PROPS} .propertyName[title^="${name}"]`;
const PROP_VALUE = (name) => `${PROP_NAME(name)} + .propertyValue`;

// Scrolls the floating PROPERTIES panel until the group headed `category` is just under the
// control's name, which stays at the top of the panel as the list scrolls, or as near as the
// list's end lets it. With `upTo`, a row's property name, the panel is first made as tall as
// shows the list from the group's heading to the bottom of that row and no further, and the
// group must then reach the top; `upTo: { text }` names the row by its text instead (a row
// with no title: an event, an array's + (add)).
async function scrollProperties(c, category, { upTo = null } = {}) {
  const done = await c.evaluate(`(() => {
  const p = document.querySelector(${JSON.stringify(PROPS)});
  const list = p?.querySelector(".propertiesBoxInner");
  const name = p?.querySelector(".controlSelecter");
  const cat = p && [...p.querySelectorAll(".propertyCategory")].find((e) => e.textContent.trim() === ${JSON.stringify(category)});
  const last = ${
    upTo === null
      ? "null"
      : typeof upTo === "string"
        ? `p?.querySelector(${JSON.stringify(PROP_NAME(upTo))})`
        : `p && [...p.querySelectorAll(".propertyName")].find((e) => e.getBoundingClientRect().height && e.textContent.trim() === ${JSON.stringify(upTo.text)})`
  };
  if (!list || !name || !cat || (${upTo !== null} && !last)) return "none";
  const top = (e) => e.getBoundingClientRect().top;
  const bottom = (e) => e.getBoundingClientRect().bottom;
  if (last) {
    // the list's box shows the name and the group: its height set through the panel's
    const want = name.getBoundingClientRect().height + bottom(last) - top(cat);
    p.style.height = p.getBoundingClientRect().height + want - list.clientHeight + "px";
  }
  // twice: the name sticks to the top only once the list has scrolled
  for (let i = 0; i < 2; i++) list.scrollTop += top(cat) - bottom(name);
  // and the panel corrected by what the list still shows past the row, or lacks of it (the
  // tabs a custom control's panel has above the name are in the list's box)
  for (let i = 0; last && i < 3; i++) {
    const over = top(list) + list.clientHeight - bottom(last);
    if (Math.abs(over) < 0.5) break;
    p.style.height = p.getBoundingClientRect().height - over + "px";
    for (let j = 0; j < 2; j++) list.scrollTop += top(cat) - bottom(name);
  }
  return Math.abs(top(cat) - bottom(name)) < 1 ? "done" : "short";
})()`);
  if (done === "none") {
    throw new Error(`the PROPERTIES panel has no group ${category}${upTo ? ` or row ${upTo.text ?? upTo}` : ""}`);
  }
  if (done === "short" && upTo) throw new Error(`the PROPERTIES panel's list ends before ${category} reaches its top`);
  await frames(c);
}

// Opens or closes a property that holds others (Anchors) with a real click on its arrow.
async function expandProperty(c, name, want) {
  const state = () =>
    c.evaluate(`(() => {
  const e = document.querySelector(${JSON.stringify(`${PROP_NAME(name)} > .treeNodeExpanded, ${PROP_NAME(name)} > .treeNodeCollapsed`)});
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { open: e.className === "treeNodeExpanded", x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
  const s = await state();
  if (!s) throw new Error(`the PROPERTIES panel has no ${name} to expand`);
  if (s.open === want) return;
  await clickAt(c, s.x, s.y);
  if (!(await waitFor(c, async () => (await state())?.open === want, { timeout: 3000, interval: 50 }))) {
    throw new Error(`the click on ${name}'s arrow did not ${want ? "open" : "close"} it`);
  }
  await frames(c);
}

// frmAnchors open with Text1 selected, and PROPERTIES floating on its own with the LAYOUT
// group at its top, the Anchors row closed or open, and the panel as tall as shows the group
// down to the Dock row under Anchors.
function anchorsShot(out, name, { expanded, annotate = null }) {
  return {
    out,
    setup: "forms",
    annotate,
    async take({ c }) {
      await resetUi(c);
      await openDesigner(c, "frmAnchors.tbform");
      await selectControl(c, "Text1");
      try {
        await floatPanel(c, "PROPERTIES", { width: 400, height: 360 });
        // scrolled to before the click, which lands on what is drawn, and again after it
        await scrollProperties(c, "LAYOUT");
        await expandProperty(c, "Anchors", expanded);
        await scrollProperties(c, "LAYOUT", { upTo: "Dock" });
        return await annotatedClip(c, name, await rectOf(c, PROPS), annotate);
      } finally {
        await unfloatPanel(c, "PROPERTIES");
      }
    },
  };
}

// The 8611d12a picture's layout, set in the page: the Project Explorer above History at the
// left, the Toolbox, then the editor (the default layout has the Project Explorer at the
// right and no History). Nothing is saved: the layout is the window's until the default one
// is put back.
const EXPLORER_LAYOUT = {
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    {
      type: "vertical",
      variableSize: true,
      size: "0%",
      content: [
        {
          type: "horizontal",
          variableSize: false,
          size: "26%",
          content: [
            { id: "PROJECT EXPLORER", variableSize: false, size: "47%" },
            { id: "HISTORY", variableSize: true, size: "0%" },
          ],
        },
        {
          type: "vertical",
          variableSize: true,
          size: "0%",
          content: [
            { id: "TOOLBOX", variableSize: false, size: "15%" },
            { id: "EDITOR", variableSize: true, size: "0%" },
          ],
        },
      ],
    },
  ],
};
// How much of the window 8611d12a shows, from its left edge: the IDE's title is further right.
const EXPLORER_CROP_WIDTH = 642;

const WEB_TILE = { css: `${panelSel("TOOLBOX")} .toolboxItemOuter[title="WebView2"]` };

const formShots = [
  anchorsShot("Features/Images/b26da59b-4e98-40b7-b97b-bb3cef4ca1d0.png", "b26da59b", {
    expanded: false,
    // the whole Anchors row, its name and its value
    annotate: [{ type: "underline", on: { span: [{ css: PROP_NAME("Anchors") }, { css: PROP_VALUE("Anchors") }] } }],
  }),
  anchorsShot("Features/Images/d5dff8f5-c5fa-4620-ba11-430d06276b27.png", "d5dff8f5", { expanded: true }),
  {
    // Text1's Dock select with its list drawn open, from the panel's title bar to the list's
    // foot: the LAYOUT group at the top, Anchors closed
    out: "Features/Images/4c8b881e-1216-4819-a558-d2ce20f47fcd.png",
    setup: "forms",
    async take({ c }) {
      await resetUi(c);
      await openDesigner(c, "frmAnchors.tbform");
      await selectControl(c, "Text1");
      try {
        // short enough that the list can scroll LAYOUT to its top
        await floatPanel(c, "PROPERTIES", { width: 360, height: 320 });
        await scrollProperties(c, "LAYOUT");
        await expandProperty(c, "Anchors", false);
        await scrollProperties(c, "LAYOUT");
        const panel = await rectOf(c, PROPS);
        const dock = await rectOf(c, PROP_VALUE("Dock"));
        if (!dock) throw new Error("the PROPERTIES panel has no Dock row");
        return await listClip(
          c,
          "4c8b881e",
          { ...panel, height: dock.y + dock.height - panel.y },
          [{ type: "list", select: { css: PROP_VALUE("Dock") } }],
          { margin: 0, below: 8 },
        );
      } finally {
        await unfloatPanel(c, "PROPERTIES");
      }
    },
  },
  {
    // The Toolbox and the form beside it, with a QR code on the form: from the panels' title
    // bars to below the Toolbox's tools, as far right as a little past the QR code.
    out: "Features/Images/54ed49d8-b434-45e3-9e63-a1fe75cdf814.png",
    setup: "forms",
    async take({ c }) {
      await resetUi(c);
      await defaultLayout(c);
      await openDesigner(c, "frmQRCode.tbform");
      await closeTabs(c, ["frmQRCode.tbform"], { discard: true });
      await designerShown(c);
      const panel = await dockedRect(c, "TOOLBOX");
      const tools = await c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "TOOLBOX");
  const t = [...h.closest(".toolWindowContainer").querySelectorAll(".toolboxItemOuter[title]")].filter((e) => e.getBoundingClientRect().width);
  return Math.max(...t.map((e) => e.getBoundingClientRect().bottom));
})()`);
      const qr = await c.evaluate(`(() => {
  const g = ${DESIGNER_GLOBALS};
  const d = g.designer.getBoundingClientRect();
  const p = g.allControls.find((x) => x.properties.Name === "QRCode1")?.properties;
  return p ? { right: d.x + p.Left + p.Width, bottom: d.y + p.Top + p.Height } : null;
})()`);
      if (!panel || !qr) throw new Error("the Toolbox or the QR code is not drawn");
      const bottom = Math.max(tools, qr.bottom) + 10;
      return capture(
        c,
        "54ed49d8",
        snapOut({ x: panel.x, y: panel.y, width: qr.right + 40 - panel.x, height: bottom - panel.y }),
        { away: () => parkMouse(c) },
      );
    },
  },
  {
    // A crop of the window from its left edge, the menu bar down to History's title bar: the
    // Project Explorer with Resources > ICON open on its two icons, the Toolbox, and MyForm's
    // code and form open, the form in front. The layout is set in the page for it.
    out: "Miscellaneous/Images/8611d12a-d7a6-48cc-9544-cb27c5299aa5.png",
    setup: "forms",
    async take({ c }) {
      await resetUi(c);
      await closeTabs(c, [], { discard: true });
      await openFile(c, SAMPLE_FILE("Sources/MyForm.twin"));
      await openDesigner(c, "MyForm.tbform");
      try {
        if (!(await c.evaluate(`restorePanelLayout(${JSON.stringify(JSON.stringify(EXPLORER_LAYOUT))})`))) {
          throw new Error("the page refused the layout");
        }
        await frames(c);
        await designerShown(c);
        for (const [folder, open] of [
          ["Resources", true],
          ["ICON", true],
          ["MANIFEST", false],
          ["MESSAGETABLE", false],
          ["STRING", false],
          ["Sources", false],
        ]) {
          await peOpen(c, folder, open);
        }
        const history = await dockedRect(c, "HISTORY", ".sectionHeader");
        if (!history) throw new Error("the layout has no History panel");
        const clip = snapOut({ x: 0, y: 0, width: EXPLORER_CROP_WIDTH, height: history.y + history.height });
        // the striped ground under the form, at the foot of the crop, differs by a grey level
        // in a pixel or two from one capture to the next
        return await capture(c, "8611d12a", clip, {
          away: () => parkMouse(c),
          unsteady: await groundUnsteady(c, clip),
        });
      } finally {
        await defaultLayout(c);
      }
    },
  },
  // frmWeb's Toolbox, floating, its WebView2 tile pointed at. A floating Toolbox lists every
  // tool whatever the designer (Toolbox_Report): for a form it lists what the docked one does.
  annotatedPanelShot(
    "tbWebView2Toolbox",
    "TOOLBOX",
    { width: 180, height: 350 },
    {
      setup: "settings-webview2",
      out: "Tutorials/WebView2/Images/tbWebView2Toolbox.png",
      before: (c) => openDesigner(c, "frmWeb.tbform"),
      // level with the tile, from the empty end of its row
      annotate: [{ type: "arrow", from: { of: WEB_TILE, at: "right", dx: 90 }, to: WEB_TILE }],
    },
  ),
  {
    // Web1 in PROPERTIES, floating, with its GENERAL group, where the WebView2 control's own
    // properties are, from the top of the list to its end. The control draws nothing in the
    // designer: it has no DocumentURL, so no page is loaded. (The old picture had a property's
    // description at the foot of the panel: the panel shows none, and the
    // description is only the native tooltip of the property's name, which no capture holds.)
    out: "Tutorials/WebView2/Images/tbWebView2Properties.png",
    setup: "settings-webview2",
    async take({ c }) {
      await resetUi(c);
      await openDesigner(c, "frmWeb.tbform");
      await selectControl(c, "Web1");
      try {
        // wide enough for the longest name, AdditionalAllowedFrameAncestors
        await floatPanel(c, "PROPERTIES", { width: 500, height: 640, top: 40 });
        await scrollProperties(c, "GENERAL", { upTo: "ZoomFactor" });
        return await capture(c, "tbWebView2Properties", snapOut(await rectOf(c, PROPS)), {
          away: () => parkMouse(c),
        });
      } finally {
        await unfloatPanel(c, "PROPERTIES");
      }
    },
  },
];

// ---- the "Designing forms and reports" chapter (setup forms-chapter): FormsDemo,
// test/shots/forms. frmMain has a File menu (Open, a separator, Exit) and the controls the
// chapter's pages name: Text1, Label1, Command1, Check1, Frame1 holding Text2, and the control
// array Command2(0) and Command2(1); MyReport has a Label in its Report Header and a Line and a
// Label in its Report Detail. The project refers to WinNativeCommonCtls, so a form's Toolbox
// has a COMMON CONTROLS group. Every picture starts from no tab, no menu and the default layout
// (formsReset), and closes the designer's tab with Discard Changes after it, so that a change
// a picture makes (a lock, a menu, the outlines, the zoom) is never in the next one: the
// designer reads the form from its file again when it opens.

const FORMS_IMAGE = (name) => `IDE/Forms/Images/${name}.png`;
const REPORTS_IMAGE = (name) => `IDE/Reports/Images/${name}.png`;
const FORMS_FILE = (name) => `/FormsDemo/Sources/${name}`;

async function formsReset(c) {
  await resetUi(c);
  await closeTabs(c, [], { discard: true });
  await defaultLayout(c);
  await parkMouse(c);
}

// `file` of FormsDemo open in its designer, alone, from its file.
async function formsDesigner(c, file = "frmMain.tbform") {
  await formsReset(c);
  await openFile(c, FORMS_FILE(file));
  await designerShown(c);
}

// The controls named selected as a person selects them: a click on the first, a Shift+click
// on each other one. A name with an index, `Command2(1)`, is that member of the array.
async function selectNamed(c, names) {
  const centre = (n) =>
    c.evaluate(`(() => {
  const [, name, index] = /^(\\w+)(?:\\((\\d+)\\))?$/.exec(${JSON.stringify(n)});
  const k = ${DESIGNER_GLOBALS}.allControls.find((x) => x.properties.Name === name && (index === undefined || x.properties.Index === Number(index)));
  if (!k) return null;
  const r = k.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
  for (const [i, n] of names.entries()) {
    const at = await centre(n);
    if (!at) throw new Error(`the designer does not draw ${n}`);
    const modifiers = i ? 8 : 0;
    await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y, modifiers });
    for (const type of ["mousePressed", "mouseReleased"]) {
      await c.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1, modifiers });
    }
  }
  const want = names
    .map((n) => n.replace(/\(\d+\)$/, ""))
    .sort()
    .join();
  if (!(await waitFor(c, async () => (await selectedControls(c)).join() === want, { timeout: 3000, interval: 50 }))) {
    throw new Error(`the clicks selected ${JSON.stringify(await selectedControls(c))}, not ${want}`);
  }
  await frames(c);
}

// The box of the open designer's form with its menu bar and the readouts under it.
const formArea = (c) =>
  c.evaluate(`(() => {
  const g = ${DESIGNER_GLOBALS};
  const boxes = [g.designer, g.designerMenuBar, g.designerDragInfoLeft, g.designerDragInfoRight]
    .filter((e) => e && e.getBoundingClientRect().width)
    .map((e) => e.getBoundingClientRect());
  const x = Math.min(...boxes.map((r) => r.left));
  const y = Math.min(...boxes.map((r) => r.top));
  return { x, y, width: Math.max(...boxes.map((r) => r.right)) - x, height: Math.max(...boxes.map((r) => r.bottom)) - y };
})()`);

// The boxes of the selected control's middle grabber on its right edge and of its in-place
// toolbar (the toolbar's element has no size of its own: its buttons' boxes, joined).
const selectionParts = (c) =>
  c.evaluate(`(() => {
  const box = (r) => ({ x: r.x, y: r.y, width: r.width, height: r.height });
  const pts = [...document.querySelectorAll(".selectedControlDragPointsContainer > *")]
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width);
  const right = Math.max(...pts.map((r) => r.x));
  const column = pts.filter((r) => Math.abs(r.x - right) < 1).sort((a, b) => a.y - b.y);
  const parts = [...document.querySelectorAll(".miniToolbarVisible *")]
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width && r.height);
  const x = Math.min(...parts.map((r) => r.left));
  const y = Math.min(...parts.map((r) => r.top));
  return {
    grab: column.length ? box(column[Math.floor(column.length / 2)]) : null,
    mini: parts.length ? { x, y, width: Math.max(...parts.map((r) => r.right)) - x, height: Math.max(...parts.map((r) => r.bottom)) - y } : null,
  };
})()`);

// The striped ground round a designer's form is drawn a little differently from one capture to
// the next (a few dozen pixels along the stripes, by more than a capture's noise), so that no two
// captures of a picture with much of it agree. These are capture's `unsteady` regions for the
// ground a clip shows: the clip less the form's own boxes (the form, its menu bar, the readouts)
// and the boxes `over` names (a menu, a list), so that nothing but the ground is left out.
async function groundUnsteady(c, clip, over = []) {
  const { parts, ground, tabs } = await c.evaluate(`(() => {
  const g = ${DESIGNER_GLOBALS};
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  return {
    parts: [g.designer, g.designerMenuBar, g.designerDragInfoLeft, g.designerDragInfoRight]
      .filter((e) => e && e.getBoundingClientRect().width)
      .map((e) => ({ ...box(e), pill: e !== g.designer && e !== g.designerMenuBar })),
    ground: (() => {
      const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "EDITOR 1");
      const p = h.closest(".toolWindowContainer").getBoundingClientRect();
      const tabs = document.getElementById("codePanelTabs").getBoundingClientRect();
      return { x: p.x, y: tabs.top, width: p.width, height: p.bottom - tabs.top };
    })(),
    // the tabs and the Tabs List button, in the row the ground is drawn behind
    tabs: [...document.querySelectorAll("#codePanelTabs > *, #codePanelTabs ~ *")]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        const t = document.getElementById("codePanelTabs").getBoundingClientRect();
        return r.width && r.top < t.bottom && r.bottom <= t.bottom + 4;
      })
      .map(box),
  };
})()`);
  // the ground is the editor's area under its tabs
  const x0 = Math.max(clip.x, ground.x);
  const y0 = Math.max(clip.y, ground.y);
  const x1 = Math.min(clip.x + clip.width, ground.x + ground.width);
  const y1 = Math.min(clip.y + clip.height, ground.y + ground.height);
  if (x0 >= x1 || y0 >= y1) return [];
  let left = [{ x: x0, y: y0, width: x1 - x0, height: y1 - y0 }];
  // The form's own boxes are compared only 2 pixels in from their edges, where the ground
  // shows through their anti-aliased edges and shadows, and a readout, a pill, only between
  // its rounded ends; a menu or a label over the ground is compared to 2 pixels beyond it.
  const inner = (s) => {
    const r = grow(s, -2);
    return s.pill ? { ...r, x: s.x + s.height / 2, width: s.width - s.height } : r;
  };
  const cuts = [...parts.map(inner), ...[...tabs, ...over.filter(Boolean)].map((s) => grow(s, 2))];
  for (const cut of cuts.filter((r) => r.width > 0 && r.height > 0)) {
    left = left.flatMap((r) => {
      const ix0 = Math.max(r.x, cut.x);
      const iy0 = Math.max(r.y, cut.y);
      const ix1 = Math.min(r.x + r.width, cut.x + cut.width);
      const iy1 = Math.min(r.y + r.height, cut.y + cut.height);
      if (ix0 >= ix1 || iy0 >= iy1) return [r];
      return [
        { x: r.x, y: r.y, width: r.width, height: iy0 - r.y },
        { x: r.x, y: iy1, width: r.width, height: r.y + r.height - iy1 },
        { x: r.x, y: iy0, width: ix0 - r.x, height: iy1 - iy0 },
        { x: ix1, y: iy0, width: r.x + r.width - ix1, height: iy1 - iy0 },
      ].filter((p) => p.width > 0 && p.height > 0);
    });
  }
  return left.map((rect) => ({ on: { rect }, pad: 0 }));
}

// The boxes of what the annotation layer draws, each label, arrow and ring on its own: the
// pictures whose labels lie on a designer's ground leave only the ground round them unsteady.
const layerBoxes = (c) =>
  c.evaluate(`(() => {
  const l = document.getElementById(${JSON.stringify(LAYER_ID)});
  if (!l) return [];
  let kids = [...l.children].filter((e) => e.tagName !== "defs");
  while (kids.length === 1 && kids[0].children.length) kids = [...kids[0].children];
  return kids
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width || r.height)
    .map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height }));
})()`);

// A point of the open designer's form, in form pixels.
const formPoint = (c, x, y) =>
  c.evaluate(`(() => {
  const r = ${DESIGNER_GLOBALS}.designer.getBoundingClientRect();
  return { x: r.x + ${x}, y: r.y + ${y} };
})()`);

const formsChapterShots = [
  {
    // frmMain with Label1 selected: its grabbers and the in-place toolbar under it, and the
    // readouts under the form, the pointer's position read with the mouse resting on an empty
    // part of the form (no pointer is drawn). Labels on the editor's ground right of the form.
    out: FORMS_IMAGE("Designer_Selected"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        await selectNamed(c, ["Label1"]);
        const rest = await formPoint(c, 300, 245);
        await mouseMove(c, rest.x - 4, rest.y);
        await mouseMove(c, rest.x, rest.y);
        const shown = await waitFor(
          c,
          () => c.evaluate(`/^x:\\d+ y:\\d+$/.test(${DESIGNER_GLOBALS}.designerDragInfoLeft.innerText)`),
          { timeout: 3000, interval: 50 },
        );
        if (!shown) throw new Error("the readouts do not show the pointer's position");
        await frames(c);
        const area = await formArea(c);
        const { grab, mini } = await selectionParts(c);
        const x = area.x + area.width + 36;
        const mid = (r) => r.y + r.height / 2;
        const READOUTS = { span: [{ css: ".designerDragInfoLeft" }, { css: ".designerDragInfoRight" }] };
        const under = { of: READOUTS, at: "bottom", dy: 34 };
        const annotate = [
          { type: "label", text: "Grabbers", on: POINT(x, mid(grab)), side: "right", gap: 0 },
          { type: "arrow", from: POINT(x - 4, mid(grab)), to: { rect: grab } },
          { type: "label", text: "In-place toolbar", on: POINT(x, mid(mini)), side: "right", gap: 0 },
          { type: "arrow", from: POINT(x - 4, mid(mini)), to: { rect: mini } },
          { type: "label", text: "Readouts", on: under, side: "below", gap: 0 },
          { type: "arrow", from: under, to: [{ css: ".designerDragInfoLeft" }, { css: ".designerDragInfoRight" }] },
        ];
        try {
          const { box } = await annotateOver(c, annotate);
          const clip = snapOut(union({ x: area.x, y: area.y, width: area.width + 6, height: area.height + 8 }, box));
          return await capture(c, "Designer_Selected", clip, {
            unsteady: await groundUnsteady(c, clip, await layerBoxes(c)),
          });
        } finally {
          await unannotate(c);
        }
      } finally {
        await formsReset(c);
      }
    },
  },
  formStateShot(
    "Designer_TabIndex",
    async (c) => {
      // the designer focused with a click on an empty part of the form, the pointer left there
      // (moved away, the pointer readout shows or not by the moment it left), then Ctrl held
      const at = await formPoint(c, 300, 245);
      await pressAt(c, at.x, at.y);
      await mouseMove(c, at.x, at.y);
      const readout = () =>
        c.evaluate(`(() => {
  const e = ${DESIGNER_GLOBALS}.designerDragInfoLeft;
  return !!e && e.getBoundingClientRect().width > 0 && e.innerText.includes("x:300 y:245");
})()`);
      if (!(await waitFor(c, readout, { timeout: 3000, interval: 50 }))) {
        throw new Error("the pointer readout does not show x:300 y:245");
      }
      await c.send("Input.dispatchKeyEvent", {
        type: "rawKeyDown",
        key: "Control",
        code: "ControlLeft",
        windowsVirtualKeyCode: 17,
        nativeVirtualKeyCode: 17,
        modifiers: 2,
      });
      const shown = () => c.evaluate(`${DESIGNER_GLOBALS}.designer.classList.contains("designerShowTabIndex")`);
      if (!(await waitFor(c, shown, { timeout: 3000, interval: 50 }))) {
        throw new Error("holding Ctrl showed no TabIndex circles");
      }
    },
    { unsteady: tabIndexRings },
  ),
  formStateShot("Controls_MultiSelect", async (c) => {
    await selectNamed(c, ["Command1", "Text1", "Check1"]);
    // the pointer rests on Check1, where it clicked last; the readout shows where it is once
    // the pointer moves there after the click, as Designer_TabIndex's does
    const at = await c.evaluate(`(() => {
  const r = ${DESIGNER_GLOBALS}.allControls.find((x) => x.properties.Name === "Check1").getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
    await mouseMove(c, at.x, at.y);
    const readout = () =>
      c.evaluate(`(() => {
  const e = ${DESIGNER_GLOBALS}.designerDragInfoLeft;
  return !!e && e.getBoundingClientRect().width > 0 && /x:\\d+ y:\\d+/.test(e.innerText);
})()`);
    if (!(await waitFor(c, readout, { timeout: 3000, interval: 50 }))) {
      throw new Error("the pointer readout does not show where the pointer rests");
    }
  }),
  formStateShot(
    "Controls_RubberBand",
    async (c) => {
      // pressed on the form's empty top right, dragged down and left over Label1 and Text1
      const from = await formPoint(c, 300, 4);
      const to = await formPoint(c, 60, 46);
      await mouseMove(c, from.x, from.y);
      await c.send("Input.dispatchMouseEvent", {
        type: "mousePressed",
        x: from.x,
        y: from.y,
        button: "left",
        clickCount: 1,
        buttons: 1,
      });
      for (let i = 1; i <= 10; i++) {
        await sleep(30);
        const x = from.x + ((to.x - from.x) * i) / 10;
        const y = from.y + ((to.y - from.y) * i) / 10;
        await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
      }
      await frames(c);
    },
    {
      after: async (c) => {
        const to = await formPoint(c, 60, 46);
        await c.send("Input.dispatchMouseEvent", {
          type: "mouseReleased",
          x: to.x,
          y: to.y,
          button: "left",
          clickCount: 1,
        });
      },
    },
  ),
  formStateShot("Controls_Container", async (c) => {
    // the OptionButton tool picked in the Toolbox, the pointer resting inside Frame1
    const tool = await rectOf(c, `${TOOLBOX_TILE("OptionButton")}`);
    if (!tool) throw new Error("the Toolbox has no OptionButton");
    await pressAt(c, tool.x + tool.width / 2, tool.y + tool.height / 2);
    const at = await formPoint(c, 120, 220);
    await mouseMove(c, at.x - 6, at.y);
    await mouseMove(c, at.x, at.y);
    const red = await waitFor(
      c,
      () =>
        c.evaluate(
          `(() => { const f = ${DESIGNER_GLOBALS}.currentFlashingContainer; return f?.properties?.Name === "Frame1" && f.classList.contains("boxShadowRed"); })()`,
        ),
      { timeout: 3000, interval: 50 },
    );
    if (!red) throw new Error("Frame1 was not outlined in red under the OptionButton tool");
    // The outline blinks (the IDE's borderBlink animation, red at its middle), and the quiet
    // style sheet stops every animation at its start, where the outline is transparent: this
    // one is held at its middle instead, as the IDE draws it half the time.
    await c.evaluate(`(() => {
  const s = document.createElement("style");
  s.id = "tbShotBlink";
  s.textContent = ".designer .boxShadowRed { animation: borderBlink 0.5s linear -0.25s 1 normal both paused !important }";
  document.head.appendChild(s);
})()`);
  }),
  formStateShot("Designer_Locked", async (c) => {
    // the outlines on from the grid button's panel, then Command1 locked from the Format menu
    await gridOptions(c);
    const box = await rectOf(c, ".optionShowOutlines");
    if (!box) throw new Error("the grid options have no Show Outlines");
    await pressAt(c, box.x + box.width / 2, box.y + box.height / 2);
    if (
      !(await waitFor(
        c,
        () => c.evaluate(`${DESIGNER_GLOBALS}.state.item.form[0].__IDEOptions.showOutlines === true`),
        { timeout: 3000, interval: 50 },
      ))
    ) {
      throw new Error("Show Outlines did not turn the outlines on");
    }
    await parkMouse(c);
    await waitFor(c, () => c.evaluate(`menuBarGridOptions.style.visibility !== "visible"`), {
      timeout: 3000,
      interval: 50,
    });
    await designerShown(c);
    await selectNamed(c, ["Command1"]);
    await openMenu(c, "Format", { close: false });
    const lock = (await menuItems(c)).find((i) => i.text.startsWith("Lock Controls"));
    if (!lock) throw new Error("the Format menu has no Lock Controls");
    await clickAt(c, lock.x + lock.width / 2, lock.y + lock.height / 2);
    if (!(await waitFor(c, () => rectOf(c, ".hasLockedIcon"), { timeout: 3000, interval: 50 }))) {
      throw new Error("Lock Controls drew no lock");
    }
    await parkMouse(c);
  }),
  {
    // the grid button's panel, opened by the pointer resting on the button, over the editor
    out: FORMS_IMAGE("Designer_GridOptions"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        await gridOptions(c);
        const panel = await rectOf(c, ".menuBarGridOptions");
        const button = await rectOf(c, "#menuBarGrid, .menuBarGrid");
        const area = grow(union(panel, button), 12);
        const clip = snapOut({ ...area, y: button.y - 4, height: area.y + area.height - button.y + 4 });
        return await capture(c, "Designer_GridOptions", clip, {
          unsteady: await groundUnsteady(c, clip, [panel]),
        });
      } finally {
        await formsReset(c);
      }
    },
  },
  {
    // 50 % picked in the zoom box, as a person picks it from the box's list, and the list drawn
    // open over the toolbar, with the form at half size below
    out: FORMS_IMAGE("Designer_Zoom"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        const full = (await formArea(c)).width;
        await c.evaluate(`(() => {
  zoomSelect.selectedIndex = [...zoomSelect.options].findIndex((o) => o.text === "50%");
  zoomSelect.dispatchEvent(new Event("change", { bubbles: true }));
})()`);
        const half = await waitFor(
          c,
          async () => {
            const w = (await formArea(c)).width;
            return w < full * 0.6 ? w : null;
          },
          { timeout: 5000, interval: 50 },
        );
        if (!half) throw new Error("50 % in the zoom box did not shrink the form");
        await designerShown(c);
        const zoom = await rectOf(c, "#zoomSelect");
        try {
          const { box } = await annotateOver(c, [{ type: "list", select: { css: "#zoomSelect" }, rows: 4 }]);
          // the box and its list, with the toolbar's buttons left of it: the form drawn at half
          // size is not in the picture, since its scaled dots come out differently in every
          // capture
          const area = grow(union(zoom, box), 8);
          const clip = snapOut({ ...area, x: area.x - 160, width: area.width + 160 });
          // four rows (the list scrolls): the Light theme's list is drawn in a smaller font, and
          // a list of every option makes its picture 100 px shorter than the dark one
          return await capture(c, "Designer_Zoom", clip, {
            away: () => parkMouse(c),
            unsteady: await groundUnsteady(c, clip, await layerBoxes(c)),
          });
        } finally {
          await unannotate(c);
        }
      } finally {
        await formsReset(c);
      }
    },
  },
  {
    // frmMain at 50 %, picked in the zoom box as Designer_Zoom picks it: the half-size form, its
    // readouts still in form pixels. The form's grid is turned off first (its command, as the toolbar's grid
    // button runs it; a change of the form that formsReset discards): its dots, scaled, come out
    // differently in every capture. Taken once, in the dark theme only, as the owner decided.
    out: FORMS_IMAGE("Designer_Zoom50"),
    setup: "forms-chapter",
    once: true,
    async take({ c }) {
      await formsDesigner(c);
      try {
        const look = () =>
          c.evaluate(
            `(() => { const d = ${DESIGNER_GLOBALS}.designer; return d.style.cssText + "|" + getComputedStyle(d).backgroundImage; })()`,
          );
        const before = await look();
        await command(c, "tbFormDesigner_TurnGridIndicatorsOff");
        if (!(await waitFor(c, async () => (await look()) !== before, { timeout: 5000, interval: 50 }))) {
          throw new Error("turning the grid off changed nothing on the form");
        }
        const full = (await formArea(c)).width;
        await c.evaluate(`(() => {
  zoomSelect.selectedIndex = [...zoomSelect.options].findIndex((o) => o.text === "50%");
  zoomSelect.dispatchEvent(new Event("change", { bubbles: true }));
})()`);
        const half = await waitFor(
          c,
          async () => {
            const w = (await formArea(c)).width;
            return w < full * 0.6 ? w : null;
          },
          { timeout: 5000, interval: 50 },
        );
        if (!half) throw new Error("50 % in the zoom box did not shrink the form");
        await designerShown(c);
        await parkMouse(c);
        // the form, its menu bar and its readouts, clipped as formStateShot clips them: the box
        // is at the toolbar's far end, and the tab above shows the form changed
        const area = await formArea(c);
        const clip = snapOut({ x: area.x, y: area.y, width: area.width + 6, height: area.height + 8 });
        return await capture(c, "Designer_Zoom50", clip, {
          away: () => parkMouse(c),
          unsteady: await groundUnsteady(c, clip),
        });
      } finally {
        await formsReset(c);
      }
    },
  },
  {
    // a right click on Command1, with Command2(0) selected too, and the Align submenu open
    out: FORMS_IMAGE("Controls_ContextMenu"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        // the panels under the editor out of the layout, so that the menu is over the editor alone
        for (const id of ["DEBUG CONSOLE", "PROBLEMS", "CALL STACK", "VARIABLES"]) await undock(c, id);
        await designerShown(c);
        await selectNamed(c, ["Command1", "Command2(0)"]);
        const at = await formPoint(c, 60, 85);
        await mouseMove(c, at.x, at.y);
        await c.send("Input.dispatchMouseEvent", {
          type: "mousePressed",
          x: at.x,
          y: at.y,
          button: "right",
          buttons: 2,
          clickCount: 1,
        });
        await c.send("Input.dispatchMouseEvent", {
          type: "mouseReleased",
          x: at.x,
          y: at.y,
          button: "right",
          buttons: 0,
          clickCount: 1,
        });
        if (!(await menuOpened(c))) throw new Error("the right click on Command1 opened no menu");
        const sub = await hoverItem(c, "Align");
        const menu = await rectOf(c, "#contextMenu");
        const clip = snapOut(grow(union(union(await formArea(c), menu), sub), 6));
        return await capture(c, "Controls_ContextMenu", clip, { unsteady: await groundUnsteady(c, clip, [menu, sub]) });
      } finally {
        await closeMenus(c);
        await formsReset(c);
      }
    },
  },
  {
    // + menu clicked in the Form Menu bar, beside the File menu, and &Edit typed into the box
    out: FORMS_IMAGE("MenuEditor_Bar"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        const add = await rectOf(c, ".designerMenuItemAdd");
        if (!add) throw new Error("the Form Menu bar has no + menu");
        await pressAt(c, add.x + add.width / 2, add.y + add.height / 2);
        const box = await waitFor(
          c,
          () => c.evaluate(`document.activeElement?.tagName === "INPUT" ? document.activeElement.value : null`),
          {
            timeout: 3000,
            interval: 50,
          },
        );
        if (box !== "Menu1") throw new Error(`+ menu opened a box holding ${JSON.stringify(box)}`);
        await typeText(c, "&Edit");
        await parkMouse(c);
        await frames(c);
        const bar = await c.evaluate(
          `(() => { const r = ${DESIGNER_GLOBALS}.designerMenuBar.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
        );
        return await capture(c, "MenuEditor_Bar", snapOut({ ...bar, height: bar.height + 48 }), {});
      } finally {
        await pressKey(c, "Escape");
        await formsReset(c);
      }
    },
  },
  {
    // the File menu clicked in the Form Menu bar, its items listed under it, and the right-click
    // menu of Open beside them
    out: FORMS_IMAGE("MenuEditor_Open"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        const item = (sel, text) =>
          c.evaluate(`(() => {
  const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getBoundingClientRect().width && e.textContent.trim() === ${JSON.stringify(text)});
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
        const file = await item(".designerMenuItem", "File");
        if (!file) throw new Error("the Form Menu bar has no File");
        await pressAt(c, file.x + file.width / 2, file.y + file.height / 2);
        const open = await waitFor(c, () => item(".designerPopUpMenuItem", "Open"), { timeout: 3000, interval: 50 });
        if (!open) throw new Error("File opened no list with Open");
        // at the item's right end, so that the menu opens beside the list rather than over it
        const at = { x: open.x + open.width - 4, y: open.y + open.height / 2 };
        await mouseMove(c, at.x, at.y);
        await c.send("Input.dispatchMouseEvent", {
          type: "mousePressed",
          x: at.x,
          y: at.y,
          button: "right",
          buttons: 2,
          clickCount: 1,
        });
        await c.send("Input.dispatchMouseEvent", {
          type: "mouseReleased",
          x: at.x,
          y: at.y,
          button: "right",
          buttons: 0,
          clickCount: 1,
        });
        if (!(await menuOpened(c))) throw new Error("the right click on Open opened no menu");
        await parkMouse(c);
        await frames(c);
        const pop = await rectOf(c, ".designerPopUpMenuBar");
        const bar = await c.evaluate(
          `(() => { const r = ${DESIGNER_GLOBALS}.designerMenuBar.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
        );
        const menu = await rectOf(c, "#contextMenu");
        const clip = snapOut(grow(union(union(bar, pop), menu), 6));
        return await capture(c, "MenuEditor_Open", clip, { unsteady: await groundUnsteady(c, clip, [pop, menu]) });
      } finally {
        await closeMenus(c);
        await formsReset(c);
      }
    },
  },
  {
    // Add > Add Windows Form on Sources in the Project Explorer: the name box in the tree,
    // holding MyForm.tbform with MyForm selected; Escape then creates nothing
    out: FORMS_IMAGE("Designer_AddName"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsReset(c);
      try {
        await peOpen(c, "Sources", true);
        await peRightClick(c, "Sources");
        await hoverItem(c, "Add");
        const it = (await menuItems(c, true)).find((i) => i.text.startsWith("Add Windows Form"));
        if (!it) throw new Error("the Add submenu has no Add Windows Form");
        await mouseMove(c, it.x + 20, it.y + it.height / 2);
        await frames(c);
        await clickAt(c, it.x + 20, it.y + it.height / 2);
        const offered = await waitFor(
          c,
          () => c.evaluate(`document.activeElement?.tagName === "INPUT" ? document.activeElement.value : null`),
          { timeout: 5000, interval: 50 },
        );
        if (offered !== "MyForm.tbform")
          throw new Error(`Add Windows Form offered the name ${JSON.stringify(offered)}`);
        await parkMouse(c);
        await frames(c);
        const panel = await dockedRect(c, "PROJECT EXPLORER");
        // down to the last row of the tree, Startup.twin
        const last = await c.evaluate(
          `Math.max(...[...document.querySelectorAll("*")].filter((e) => e.childElementCount === 0 && e.textContent.trim() === "Startup.twin" && e.getBoundingClientRect().width).map((e) => e.getBoundingClientRect().bottom))`,
        );
        if (!(last > panel.y)) throw new Error("the Project Explorer shows no Startup.twin");
        return await capture(c, "Designer_AddName", snapOut({ ...panel, height: last + 6 - panel.y }), {});
      } finally {
        await pressKey(c, "Escape");
        await formsReset(c);
        if (await c.evaluate(`!!fs.tree.resolvePath(${JSON.stringify(`twinbasic:${FORMS_FILE("MyForm.tbform")}`)})`)) {
          complain(c.shot.name, "Escape in the name box created MyForm.tbform");
        }
      }
    },
  },
  {
    // MyReport with the Report Detail bar clicked: the bands, the controls in two of them, and
    // the page's three bars
    out: REPORTS_IMAGE("Report_Controls"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c, "MyReport.tbreport");
      try {
        // the panels beside the editor out of the layout, so that the editor is wide enough for
        // the report and the bar right of it
        for (const id of DOCKED_BESIDE_EDITOR) await undock(c, id);
        await designerShown(c);
        const bar = await c.evaluate(`(() => {
  const b = [...document.querySelectorAll(".sectionBarDetail")].find((e) => e.getBoundingClientRect().width);
  if (!b) return null;
  const r = b.getBoundingClientRect();
  return { x: r.x + 60, y: r.y + r.height / 2 };
})()`);
        if (!bar) throw new Error("the report shows no Report Detail bar");
        await pressAt(c, bar.x, bar.y);
        const picked = await waitFor(
          c,
          () =>
            c.evaluate(
              `(() => { const s = ${DESIGNER_GLOBALS}.controlSelecter; return s.options[s.selectedIndex]?.text.startsWith("Report Detail"); })()`,
            ),
          { timeout: 3000, interval: 50 },
        );
        if (!picked) throw new Error("the click on the Report Detail bar did not select the section");
        // The three bars are drawn only under the pointer (opacity 0, 1 on hover): the pointer
        // rests on PAGE WIDTH, at the report's right edge, half way down
        const width = await c.evaluate(
          `(() => { const r = ${DESIGNER_GLOBALS}.reportWidthResizerBar.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, height: r.height }; })()`,
        );
        if (!width.height) throw new Error("the report has no PAGE WIDTH bar");
        await mouseMove(c, width.x - 20, width.y);
        await mouseMove(c, width.x, width.y);
        const shown = await waitFor(
          c,
          () => c.evaluate(`getComputedStyle(${DESIGNER_GLOBALS}.reportWidthResizerBar).opacity === "1"`),
          { timeout: 3000, interval: 50 },
        );
        if (!shown) throw new Error("the PAGE WIDTH bar did not show under the pointer");
        await frames(c);
        const panel = await editorPanelRect(c);
        const bottom = await c.evaluate(
          `Math.max(...[...document.querySelectorAll(".designerContainerSectionResizer")].filter((e) => e.getBoundingClientRect().width).map((e) => e.getBoundingClientRect().bottom))`,
        );
        const label = await c.evaluate(
          `(() => { const r = ${DESIGNER_GLOBALS}.reportWidthResizerBar.querySelector(".resizerBarLabel").getBoundingClientRect(); return r.right; })()`,
        );
        const clip = snapOut({ ...panel, width: label + 24 - panel.x, height: bottom + 12 - panel.y });
        return await capture(c, "Report_Controls", clip, { unsteady: await groundUnsteady(c, clip) });
      } finally {
        await formsReset(c);
      }
    },
  },
  {
    // the docked Toolbox of frmMain with Show Control Names chosen from its ... menu, in a page
    // tall enough for every tool: the standard group and the COMMON CONTROLS group
    out: FORMS_IMAGE("Toolbox_Form"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        await toolboxNames(c, true);
        // docked at the left the full height of the window, wide enough for the names, and
        // scrolled to its end with the mouse wheel: the end of the first group, the COMMON
        // CONTROLS group and More components (a capture holds no more than the window's
        // own height, so a taller page does not show the whole list)
        await useLayout(c, TOOLBOX_LAYOUT);
        await designerShown(c);
        const lastTile = () =>
          c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "TOOLBOX");
  const p = h.closest(".toolWindowContainer");
  const t = [...p.querySelectorAll(".toolboxItemOuter")].filter((e) => e.getBoundingClientRect().width);
  return { last: t[t.length - 1].getBoundingClientRect().bottom, bottom: p.getBoundingClientRect().bottom };
})()`);
        const panel = await dockedRect(c, "TOOLBOX");
        const at = { x: panel.x + panel.width / 2, y: panel.y + panel.height / 2 };
        await mouseMove(c, at.x, at.y);
        for (let i = 0; i < 10 && (await lastTile()).last > (await lastTile()).bottom; i++) {
          await c.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: at.x, y: at.y, deltaX: 0, deltaY: 400 });
          await frames(c);
        }
        const end = await lastTile();
        if (end.last > end.bottom) throw new Error("the wheel did not scroll the Toolbox to its end");
        await c.evaluate("document.activeElement?.blur?.()");
        await parkMouse(c);
        return await capture(c, "Toolbox_Form", snapOut(await dockedRect(c, "TOOLBOX")), { away: () => parkMouse(c) });
      } finally {
        await toolboxNames(c, false);
        await formsReset(c);
      }
    },
  },
  {
    // the Toolbox's search box opened with its magnifier and "Command, Text" typed into it, and
    // the ... menu open on Show Control Names
    out: FORMS_IMAGE("Toolbox_Search"),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        // the Toolbox docked wide enough for the search box
        await useLayout(c, TOOLBOX_LAYOUT);
        await designerShown(c);
        const icon = await dockedRect(c, "TOOLBOX", ".searchObjectsIcon");
        if (!icon) throw new Error("the Toolbox's title bar has no magnifier");
        await pressAt(c, icon.x + icon.width / 2, icon.y + icon.height / 2);
        const focused = await waitFor(
          c,
          () => c.evaluate("document.activeElement === toolboxDockablePanel.searchBarEntry"),
          {
            timeout: 3000,
            interval: 50,
          },
        );
        if (!focused) throw new Error("the magnifier opened no search box");
        await typeText(c, "Command, Text");
        const shown = () =>
          c.evaluate(
            `[...document.querySelectorAll(".toolboxItemOuter")].filter((e) => e.getBoundingClientRect().width).map((e) => e.title || e.innerText.trim()).join()`,
          );
        const narrowed = await waitFor(c, async () => /^Pointer,TextBox,CommandButton(,|$)/.test(await shown()), {
          timeout: 3000,
          interval: 50,
        });
        if (!narrowed) throw new Error(`the search left ${await shown()}`);
        await openToolboxMenu(c);
        const box = await toolboxBox(c);
        const menu = await rectOf(c, "#contextMenu");
        const clip = snapOut(grow(union(box, menu), 2));
        return await capture(c, "Toolbox_Search", clip, {
          away: () => parkMouse(c),
          unsteady: await groundUnsteady(c, clip, [box, menu]),
        });
      } finally {
        await closeMenus(c);
        // Escape in the box ends the search and shows every tool again
        if (await c.evaluate("!!toolboxDockablePanel.searchBarEntry?.getBoundingClientRect().width")) {
          await c.evaluate("toolboxDockablePanel.searchBarEntry.focus()");
          await pressKey(c, "Escape");
        }
        const all = await waitFor(c, () => rectOf(c, TOOLBOX_TILE("OptionButton")), { timeout: 3000, interval: 50 });
        if (!all) complain(c.shot.name, "the Toolbox's search did not end");
        await formsReset(c);
      }
    },
  },
  propertiesShot(
    "Properties_Control",
    async (c) => {
      // the panel's parts named from its left
      const parts = await c.evaluate(`(() => {
  const p = document.querySelector(${JSON.stringify(PROPS)});
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  const own = (t) => [...p.querySelectorAll("*")].find((e) => e.childElementCount === 0 && e.textContent.trim() === t && e.getBoundingClientRect().width && !e.closest(".sectionHeader"));
  const sel = p.querySelector(".controlSelecter");
  const cat = [...p.querySelectorAll(".propertyCategory")].find((e) => e.getBoundingClientRect().height);
  const tab = own("PROPERTIES");
  return { sel: sel && box(sel), cat: cat && box(cat), tab: tab && box(tab), panel: box(p) };
})()`);
      if (!parts.sel || !parts.cat || !parts.tab)
        throw new Error(`the PROPERTIES panel lacks a part: ${JSON.stringify(parts)}`);
      const x = parts.panel.x - 64;
      const mid = (r) => r.y + r.height / 2;
      const row = (text, r) => [
        { type: "label", text, on: POINT(x, mid(r)), side: "left", gap: 0 },
        { type: "arrow", from: POINT(x + 4, mid(r)), to: { rect: { ...r, width: 24 } } },
      ];
      return [...row("Tabs", parts.tab), ...row("Object drop-down", parts.sel), ...row("Category", parts.cat)];
    },
    { left: 820 },
  ),
  propertiesShot(
    "Properties_ColourPicker",
    async (c) => {
      await scrollProperties(c, "APPEARANCE");
      const swatch = await rectOf(c, `${PROP_VALUE("BackColor")} .colorElement`);
      if (!swatch) throw new Error("the BackColor row has no swatch");
      await pressAt(c, swatch.x + swatch.width / 2, swatch.y + swatch.height / 2);
      if (!(await waitFor(c, () => rectOf(c, ".sp-container:not(.sp-hidden)"), { timeout: 3000, interval: 50 }))) {
        throw new Error("the swatch opened no colour picker");
      }
      await parkMouse(c);
      return null;
    },
    {
      extra: async (c) => [await rectOf(c, ".sp-container:not(.sp-hidden)")],
      cut: [".sp-container"],
      after: async (c) => {
        const cancel = await rectOf(c, ".sp-container:not(.sp-hidden) .sp-cancel");
        if (cancel) await pressAt(c, cancel.x + cancel.width / 2, cancel.y + cancel.height / 2);
      },
    },
  ),
  propertiesShot(
    "Properties_SystemColours",
    async (c) => {
      await scrollProperties(c, "APPEARANCE");
      const v = await rectOf(c, PROP_VALUE("BackColor"));
      if (!v) throw new Error("the PROPERTIES panel has no BackColor row");
      const at = { x: v.x + v.width - 30, y: v.y + v.height / 2 };
      await mouseMove(c, at.x, at.y);
      await c.send("Input.dispatchMouseEvent", {
        type: "mousePressed",
        x: at.x,
        y: at.y,
        button: "right",
        buttons: 2,
        clickCount: 1,
      });
      await c.send("Input.dispatchMouseEvent", {
        type: "mouseReleased",
        x: at.x,
        y: at.y,
        button: "right",
        buttons: 0,
        clickCount: 1,
      });
      if (!(await menuOpened(c))) throw new Error("the right click on BackColor's value opened no menu");
      await hoverItem(c, "SYSTEM COLORS");
      return null;
    },
    {
      extra: async (c) => [await rectOf(c, "#contextMenu"), await rectOf(c, "#contextMenuSUB")],
      after: closeMenus,
      away: false,
      cut: ["#contextMenu", "#contextMenuSUB"],
    },
  ),
  {
    // Add Windows Form in a project without the VB package (the settings setup's sample has
    // none) asks for WinNativeForms first
    out: FORMS_IMAGE("Designer_PackageNeeded"),
    setup: "settings",
    async take({ c }) {
      await resetUi(c);
      await peRightClick(c, "Sources");
      await hoverItem(c, "Add");
      const it = (await menuItems(c, true)).find((i) => i.text.startsWith("Add Windows Form"));
      if (!it) throw new Error("the Add submenu has no Add Windows Form");
      await mouseMove(c, it.x + 20, it.y + it.height / 2);
      await frames(c);
      await clickAt(c, it.x + 20, it.y + it.height / 2);
      if (!(await waitModal(c, "twinBASIC", { timeout: 5000 }))) throw new Error("no Package needed message appeared");
      await dialogStill(c);
      try {
        return await dialogShot(c, "Designer_PackageNeeded");
      } finally {
        await closeModal(c, "Cancel").catch(() => pressKey(c, "Escape"));
      }
    },
  },
  {
    // frmMain previewed with the toolbar's PREVIEW: its window on the IDE's desktop, as it draws
    // itself, with the File menu of the menu editor open, as Alt+F opens it (WM_SYSCOMMAND
    // SC_KEYMENU 'f' posted to the window), the menu's own window laid over the form's; taken
    // once, as a running program's window is
    out: FORMS_IMAGE("Preview_Window"),
    setup: "forms-chapter",
    once: true,
    window: true,
    async take(ctx) {
      const { c } = ctx;
      await formsDesigner(c);
      let w = null;
      try {
        const preview = await rectOf(c, "#menuBarPreview");
        if (!preview) throw new Error("the toolbar has no PREVIEW button");
        await pressAt(c, preview.x + preview.width / 2, preview.y + preview.height / 2);
        await parkMouse(c);
        w = await formWindow(ctx.desktop, { title: "frmMain", timeout: 60000 });
        const menu = await openFileMenu(ctx.desktop, w, "the previewed form");
        const form = await windowPicture(ctx.desktop, w.hwnd, "preview", path.join(ctx.windows, "preview.png"));
        const drop = await windowPicture(ctx.desktop, menu.hwnd, "its File menu", path.join(ctx.windows, "menu.png"), {
          flags: MENU_PRINT,
        });
        return besideEachOther([await formWithMenu(ctx.desktop, w, form, menu, drop, "the previewed form")]);
      } finally {
        if (w && (await openMenuWindow(ctx.desktop, w.pid))) {
          await postWindowMessage(ctx.desktop, w.hwnd, WM_CANCELMODE);
          await waitFor(null, async () => !(await openMenuWindow(ctx.desktop, w.pid)), {
            timeout: 5000,
            interval: 100,
          });
        }
        await stopRun(c);
        await clearConsole(c);
        await formsReset(c);
      }
    },
  },
  propertiesShot("Properties_Events", async (c) => {
    const tab = await c.evaluate(
      `(() => { const r = ${DESIGNER_GLOBALS}.toolbarEvents.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
    );
    await pressAt(c, tab.x + tab.width / 2, tab.y + tab.height / 2);
    const shown = await waitFor(
      c,
      () =>
        c.evaluate(
          `[...document.querySelectorAll(${JSON.stringify(`${PROPS} .propertyName`)})].some((e) => e.getBoundingClientRect().height && e.textContent.trim() === "Click")`,
        ),
      { timeout: 3000, interval: 50 },
    );
    if (!shown) throw new Error("the EVENTS tab lists no Click");
    await parkMouse(c);
    return null;
  }),
];

// The Toolbox docked at the left of the editor, the window's full height (set in the page and
// saved nowhere; formsReset puts the default layout back).
const TOOLBOX_LAYOUT = {
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    {
      type: "vertical",
      variableSize: true,
      size: "0%",
      content: [
        { id: "TOOLBOX", variableSize: false, size: "17%" },
        { id: "EDITOR", variableSize: true, size: "0%" },
      ],
    },
  ],
};

// The docked Toolbox, from its title bar to a little below its last tool.
const toolboxBox = (c) =>
  c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "TOOLBOX");
  const p = h.closest(".toolWindowContainer");
  const r = p.getBoundingClientRect();
  const last = Math.max(...[...p.querySelectorAll(".toolboxItemOuter")].filter((e) => e.getBoundingClientRect().width).map((e) => e.getBoundingClientRect().bottom));
  return { x: r.x, y: r.y, width: r.width, height: Math.min(r.bottom, last + 10) - r.y };
})()`);

// The docked Toolbox's ... menu, opened with a real click.
async function openToolboxMenu(c) {
  const dots = await dockedRect(c, "TOOLBOX", ".ellipsesIcon2");
  if (!dots) throw new Error("the Toolbox's title bar has no ... button");
  await pressAt(c, dots.x + dots.width / 2, dots.y + dots.height / 2);
  if (!(await menuOpened(c))) throw new Error("the Toolbox's ... button opened no menu");
}

// Show Control Names ticked (`on`) or not, chosen from the Toolbox's ... menu when it is not
// so already. The option it saves is saved nowhere (PAGE_DEFAULTS).
async function toolboxNames(c, on) {
  if ((await c.evaluate("!liveIDEOptions.showToolboxIconsOnly")) === on) return;
  await openToolboxMenu(c);
  const it = (await menuItems(c)).find((i) => i.text.startsWith("Show Control Names"));
  if (!it) throw new Error("the Toolbox's ... menu has no Show Control Names");
  await clickAt(c, it.x + it.width / 2, it.y + it.height / 2);
  if (
    !(await waitFor(c, async () => (await c.evaluate("!liveIDEOptions.showToolboxIconsOnly")) === on, {
      timeout: 3000,
      interval: 50,
    }))
  ) {
    throw new Error("Show Control Names did not change the Toolbox");
  }
  await closeMenus(c);
  await frames(c);
}

// frmMain open with Command1 selected and PROPERTIES floating on its own, brought to a state
// by `state(c)`, which returns the annotations (or null). `extra(c)` gives a box the picture
// holds as well as the panel (a colour picker, a menu); `after(c)` runs once it is taken.
function propertiesShot(
  name,
  state,
  { extra = null, after = null, away = true, left = 300, top = 120, height = 520, cut = null } = {},
) {
  return {
    out: FORMS_IMAGE(name),
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        await selectNamed(c, ["Command1"]);
        await parkMouse(c);
        await floatPanel(c, "PROPERTIES", { width: 360, height, left, top });
        const annotate = await state(c);
        let area = await rectOf(c, PROPS);
        const solids = [area];
        for (const box of extra ? await extra(c) : []) {
          area = union(area, box);
          solids.push(box);
        }
        try {
          if (annotate) {
            const { box } = await annotateOver(c, annotate);
            area = union(area, box);
            solids.push(...(await layerBoxes(c)));
          }
          const clip = snapOut(area);
          return await capture(c, name, clip, {
            away: away ? () => parkMouse(c) : null,
            // a picture of the panel and what opens beside it is a cut-out of them, as a menu's is
            ...(cut ? { keep: [PROPS, ...cut] } : { unsteady: await groundUnsteady(c, clip, solids) }),
          });
        } finally {
          if (annotate) await unannotate(c);
        }
      } finally {
        if (after) await after(c);
        await unfloatPanel(c, "PROPERTIES");
        await formsReset(c);
      }
    },
  };
}

// A Toolbox tile by its tool's name.
const TOOLBOX_TILE = (name) => `.toolboxItemOuter[title="${name}"]`;

// ---- the Toolbox's icons, one picture each: the reference shows a control's icon beside its name

// The tools of a Windows form's Toolbox that are controls, by the titles of their tiles: the
// first group, then COMMON CONTROLS, which FormsDemo references.
const TOOLBOX_ICONS = [
  "PictureBox",
  "Label",
  "TextBox",
  "Frame",
  "CommandButton",
  "CheckBox",
  "OptionButton",
  "ComboBox",
  "ListBox",
  "HScrollBar",
  "VScrollBar",
  "Timer",
  "DriveListBox",
  "DirListBox",
  "FileListBox",
  "Shape",
  "Line",
  "Image",
  "CheckMark",
  "QRCode",
  "Data",
  "OLE",
  "MultiFrame",
  "DTPicker",
  "ImageList",
  "ListView",
  "MonthView",
  "ProgressBar",
  "Slider",
  "TreeView",
  "UpDown",
];

// The icon of a tile, the 24-pixel box inside it, in the docked Toolbox as the IDE first shows
// it for a form: icons only, every tile in view. Null when the Toolbox has no such tile,
// `{hidden}` when the tile is outside the panel's box.
const toolboxIcon = (c, name) =>
  c.evaluate(`(() => {
  const t = [...document.querySelectorAll(${JSON.stringify(TOOLBOX_TILE(name))})].find((e) => e.getBoundingClientRect().width);
  if (!t) return null;
  const p = t.closest(".toolWindowContainer").getBoundingClientRect();
  const r = (t.querySelector(".toolBoxItem") ?? t).getBoundingClientRect();
  if (r.top < p.top || r.bottom > p.bottom) return { hidden: true };
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);

const toolboxIconShot = (name) => ({
  out: `Reference/Images/Toolbox/${name}.png`,
  setup: "toolbox-icons",
  async take({ c }) {
    // frmMain's designer, opened when a shot before this one has not left it open
    if (!(await toolboxIcon(c, name))) await formsDesigner(c);
    if (await c.evaluate("!liveIDEOptions.showToolboxIconsOnly")) await toolboxNames(c, false);
    const r = await toolboxIcon(c, name);
    if (!r) throw new Error(`the Toolbox has no ${name} tile`);
    if (r.hidden) throw new Error(`the Toolbox's ${name} tile is not in view`);
    return await capture(c, `Toolbox_${name}`, snapOut(r), { away: () => parkMouse(c) });
  },
});

const toolboxIconShots = TOOLBOX_ICONS.map(toolboxIconShot);

// The grid options panel, opened as the pointer opens it: moved onto the grid button.
async function gridOptions(c) {
  const b = await rectOf(c, "#menuBarGrid, .menuBarGrid");
  if (!b) throw new Error("the toolbar has no grid button");
  await mouseMove(c, b.x - 30, b.y + b.height / 2);
  await mouseMove(c, b.x + b.width / 2, b.y + b.height / 2);
  if (
    !(await waitFor(c, () => c.evaluate(`menuBarGridOptions.style.visibility === "visible"`), {
      timeout: 3000,
      interval: 50,
    }))
  ) {
    throw new Error("the grid options did not open under the pointer");
  }
  await frames(c);
}

// The soft shadow round each TabIndex circle (a control's ::after, box-shadow 1px 1px 4px) is
// dithered in one of two versions from capture to capture, some 600 pixels apart, over the dots
// of the grid (owner: unsteady). These are capture's `unsteady` regions for a ring round each
// circle, from 2 pixels inside its edge to 6 beyond it, so that its number is still compared.
async function tabIndexRings(c) {
  const circles = await c.evaluate(`[...document.querySelectorAll(".designerShowTabIndex .baseControl")]
  .map((e) => {
    const r = e.getBoundingClientRect();
    const a = getComputedStyle(e, "::after");
    if (a.content === "none" || !r.width) return null;
    const px = (v) => parseFloat(v) || 0;
    const width = px(a.width) + px(a.paddingLeft) + px(a.paddingRight);
    const height = px(a.height) + px(a.paddingTop) + px(a.paddingBottom);
    return { x: r.right - px(a.right) - width, y: r.top + px(a.top), width, height };
  })
  .filter(Boolean)`);
  if (!circles.length) throw new Error("no TabIndex circle to leave its shadow out");
  return circles.flatMap((b) => {
    const o = grow(b, 6);
    const i = grow(b, -2);
    return [
      { x: o.x, y: o.y, width: o.width, height: i.y - o.y },
      { x: o.x, y: i.y + i.height, width: o.width, height: o.y + o.height - i.y - i.height },
      { x: o.x, y: i.y, width: i.x - o.x, height: i.height },
      { x: i.x + i.width, y: i.y, width: o.x + o.width - i.x - i.width, height: i.height },
    ].map((rect) => ({ on: { rect }, pad: 0 }));
  });
}

// frmMain's form, its menu bar and readouts, in the state `state(c)` brings it to; `after(c)`
// runs once the picture is taken, before the tab is closed. `unsteady(c)` gives more of
// capture's `unsteady` regions than the ground's.
function formStateShot(name, state, { after = null, out = FORMS_IMAGE(name), unsteady = null } = {}) {
  return {
    out,
    setup: "forms-chapter",
    async take({ c }) {
      await formsDesigner(c);
      try {
        await state(c);
        const area = await formArea(c);
        const clip = snapOut({ x: area.x, y: area.y, width: area.width + 6, height: area.height + 8 });
        return await capture(c, name, clip, {
          unsteady: [...(await groundUnsteady(c, clip)), ...(unsteady ? await unsteady(c) : [])],
        });
      } finally {
        if (after) await after(c);
        await c.evaluate(`document.getElementById("tbShotBlink")?.remove()`);
        await c.send("Input.dispatchKeyEvent", {
          type: "keyUp",
          key: "Control",
          code: "ControlLeft",
          windowsVirtualKeyCode: 17,
          nativeVirtualKeyCode: 17,
        });
        await formsReset(c);
      }
    },
  };
}

// ---------------------------------------------------------------- the "Projects and files" chapter

// The pictures of docs/IDE/Projects/ (setups projects, projects-refs and projects-start). Each
// starts from nothing (projectsReset) and sets the tree's folders it shows itself. A change a
// picture makes to the project is undone after it: a rename is renamed back, a folder or a
// module added is deleted, an edit is undone; the project stays changed (the title's dot) from
// the first of them on, which no picture but the title's shows.

const PJ_IMAGE = (name) => `IDE/Projects/Images/${name}.png`;
const PJ_FILE = (rest) => `/MyProject/${rest}`;

// The box of the button of the Project Explorer's title bar whose title starts with `title`,
// docked or floating, when it is shown.
const peButton = (c, title) =>
  c.evaluate(`(() => {
  const e = [...${PE_SCOPE}.querySelectorAll(".sectionHeader [title]")].find((x) => x.title.startsWith(${JSON.stringify(title)}) && x.getBoundingClientRect().width);
  const r = e && e.getBoundingClientRect();
  return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

// The object view is showing when the Project Explorer's Search button is.
const peObjectView = async (c) => !!(await peButton(c, "Search"));

// A real click on the Project Explorer's file view toggle, and the view switched.
async function peToggleView(c) {
  const was = await peObjectView(c);
  const b = await peButton(c, "Toggle file view");
  if (!b) throw new Error("the Project Explorer has no file view toggle");
  await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
  if (!(await waitFor(c, async () => (await peObjectView(c)) !== was, { timeout: 5000, interval: 100 }))) {
    throw new Error("the file view toggle did not switch the view");
  }
  await frames(c);
}

async function projectsReset(c) {
  await resetUi(c);
  await closeTabs(c, [], { discard: true });
  await defaultLayout(c);
  if (await peObjectView(c)) await peToggleView(c);
  await parkMouse(c);
  await frames(c);
}

// The tree's folders open or closed as `folders` says ({ name: open }), in that order.
async function peFolders(c, folders) {
  for (const [name, open] of Object.entries(folders)) await peOpen(c, name, open);
}

// The class of a tree row's inner element (`error`, `warning`, `treeItemSelected`), by its path
// under the project; null when there is no such row.
const peRowClass = (c, rest) =>
  c.evaluate(`(() => {
  const n = fs.tree.resolvePath("twinbasic:" + ${JSON.stringify(PJ_FILE(rest))});
  return n && n.innerDiv ? n.innerDiv.className : null;
})()`);

// The docked Project Explorer from its top to `margin` pixels below the row named `last`.
async function peDownTo(c, last, margin = 6) {
  const panel = await dockedRect(c, "PROJECT EXPLORER");
  const row = await peFind(c, last);
  return { ...panel, height: row.row.y + row.row.height + margin - panel.y };
}

// The item of the Add submenu of the row `row`'s menu that starts with `item`, chosen with real
// mouse moves and a click.
async function peAdd(c, row, item) {
  await peRightClick(c, row);
  await hoverItem(c, "Add");
  const it = (await menuItems(c, true)).find((i) => i.text.startsWith(item));
  if (!it) throw new Error(`the Add submenu has no ${item}`);
  await mouseMove(c, it.x + 20, it.y + it.height / 2);
  await frames(c);
  await clickAt(c, it.x + 20, it.y + it.height / 2);
}

// The name box the tree opens (Add, F2): its value once it is focused.
const nameBox = (c) =>
  waitFor(
    c,
    () =>
      c.evaluate(`(() => {
  const i = document.getElementById("renameInput");
  return i && document.activeElement === i ? { value: i.value, start: i.selectionStart, end: i.selectionEnd, invalid: i.classList.contains("invalidRename") } : null;
})()`),
    { timeout: 5000, interval: 50 },
  );

// A real click on the button of the top dialog whose caption is `caption`, and the dialog gone.
async function modalButton(c, caption) {
  const before = (await modals(c)).length;
  await clickInModal(c, caption, ".msgBoxButton");
  if (!(await waitFor(c, async () => (await modals(c)).length < before, { timeout: 5000, interval: 100 }))) {
    throw new Error(`the dialog did not close on "${caption}"`);
  }
  await frames(c);
}

// Deletes the file or folder `rest` with the Delete key and the box's Delete button. The row is
// clicked first, whether or not it is selected, so that the key goes to the tree.
async function peDelete(c, rest) {
  const name = rest.split("/").pop();
  await peSelect(c, name);
  const selected = await c.evaluate("fs.tree.selectedItems.map((e) => e.getFullPath())");
  if (selected.join() !== PJ_FILE(rest)) throw new Error(`the tree did not select ${rest}`);
  const before = (await modals(c)).length;
  await pressKey(c, "Delete");
  if (!(await waitFor(c, async () => (await modals(c)).length > before, { timeout: 5000, interval: 100 }))) {
    throw new Error(`Delete on ${rest} asked nothing`);
  }
  await modalButton(c, "Delete");
  if (!(await waitFor(c, async () => (await peRowClass(c, rest)) === null, { timeout: 5000, interval: 100 }))) {
    throw new Error(`${rest} is still in the tree after Delete`);
  }
}

// Sources > Add > Add Module, the name the box offers kept (MyModule.twin); returns its path.
async function addModule(c) {
  await peOpen(c, "Sources", true);
  await peAdd(c, "Sources", "Add Module");
  const box = await nameBox(c);
  if (!box) throw new Error("Add Module opened no name box");
  await pressKey(c, "Enter");
  const rest = `Sources/${box.value}`;
  if (!(await waitFor(c, async () => (await peRowClass(c, rest)) !== null, { timeout: 5000, interval: 100 }))) {
    throw new Error(`Add Module did not add ${rest}`);
  }
  return rest;
}

// The IDE's title as the menu bar shows it, centred or at the right: its text and box.
const ideTitle = (c) =>
  c.evaluate(`(() => {
  for (const e of [rootMenuText, rootMenuTitleFull]) {
    const r = e.getBoundingClientRect();
    if (r.width && !e.classList.contains("invisible") && !e.classList.contains("hide"))
      return { text: e.innerText, x: r.x, y: r.y, width: r.width, height: r.height };
  }
  return null;
})()`);

// The project marked changed, as a module added and deleted again marks it, unless it is so.
async function projectChanged(c) {
  if ((await ideTitle(c))?.text.startsWith("\u{2022} ")) return;
  const rest = await addModule(c);
  await closeTabs(c, [], { discard: true });
  await peDelete(c, rest);
  if (!(await waitFor(c, async () => (await ideTitle(c))?.text.startsWith("\u{2022} "), { timeout: 5000 }))) {
    throw new Error("the title has no dot after a module was added and deleted");
  }
}

// A double-click on the name of a tree row, as a mouse makes it.
async function peDoubleClick(c, text) {
  const n = await peFind(c, text);
  const x = n.name.x + n.name.width / 2;
  const y = n.name.y + n.name.height / 2;
  await mouseMove(c, x, y);
  for (const clickCount of [1, 2]) {
    for (const type of ["mousePressed", "mouseReleased"]) {
      await c.send("Input.dispatchMouseEvent", {
        type,
        x,
        y,
        button: "left",
        buttons: type === "mousePressed" ? 1 : 0,
        clickCount,
      });
    }
  }
}

// Renames the row `name` with F2, typing `to` over the selected part, and Enter.
async function peRename(c, name, to) {
  await peSelect(c, name);
  await pressKey(c, "F2");
  // the box selects the base name a moment after it takes the focus; typed before that, the
  // keys land round the name (frmA.tbform once came back naifrmA.tbform)
  const base = name.lastIndexOf(".") < 0 ? name.length : name.lastIndexOf(".");
  const box = await waitFor(
    c,
    async () => {
      const b = await nameBox(c);
      return b?.value === name && b.start === 0 && b.end === base && b;
    },
    { timeout: 3000, interval: 50 },
  );
  if (!box) throw new Error(`F2 on ${name} opened ${JSON.stringify(await nameBox(c))}`);
  await typeText(c, to);
  await pressKey(c, "Enter");
}

// A notification showing whose text holds `text`: its box.
const notification = (c, text) =>
  c.evaluate(`(() => {
  const e = [...document.querySelectorAll(".msgBoxElement")].find((b) => b.getBoundingClientRect().width && b.innerText.includes(${JSON.stringify(text)}));
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);

// A real click on the inline button `caption` of the notification holding `text`.
async function notificationButton(c, text, caption) {
  const p = await c.evaluate(`(() => {
  const e = [...document.querySelectorAll(".msgBoxElement")].find((b) => b.getBoundingClientRect().width && b.innerText.includes(${JSON.stringify(text)}));
  const b = e && [...e.querySelectorAll(".inlineMsgBoxButtons > div")].find((x) => x.textContent.trim() === ${JSON.stringify(caption)});
  if (!b) return null;
  const r = b.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
  if (!p) throw new Error(`no notification holding "${text}" has a ${caption} button`);
  await clickAt(c, p.x, p.y);
  await waitFor(c, async () => !(await notification(c, text)), { timeout: 5000, interval: 100 });
}

// The tree from MyProject's row to Startup.twin's, the folders as most pictures have them.
const SOURCES_OPEN = { Resources: false, Sources: true, Helpers: false };

// Legacy.bas with F2 pressed: the name box, its base name selected; with `typed`, that typed
// over it. Escape after: nothing is renamed.
function renameBoxShot(name, typed = null) {
  return {
    out: PJ_IMAGE(name),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      try {
        await peFolders(c, SOURCES_OPEN);
        await peSelect(c, "Legacy.bas");
        // Rename from the row's menu, not F2: the box checks its name on each key's release
        // (invalidRename), and with F2, whose release lands in the box or not by how soon the
        // box takes the focus, it came out red now and then
        await peRightClick(c, "Legacy.bas");
        const rename = (await menuItems(c)).find((i) => i.text.startsWith("Rename"));
        if (!rename) throw new Error("the menu of Legacy.bas has no Rename");
        await clickAt(c, rename.x + rename.width / 2, rename.y + rename.height / 2);
        // the box selects the base name a moment after it takes the focus
        const box = await waitFor(
          c,
          async () => {
            const b = await nameBox(c);
            return b?.value === "Legacy.bas" && b.start === 0 && b.end === 6 && b;
          },
          { timeout: 3000, interval: 50 },
        );
        if (!box) throw new Error(`Rename on Legacy.bas opened ${JSON.stringify(await nameBox(c))}`);
        if (typed) {
          await typeText(c, typed);
          if (!(await waitFor(c, async () => (await nameBox(c))?.invalid, { timeout: 3000, interval: 50 }))) {
            throw new Error(`the name box did not turn red for ${typed}`);
          }
        }
        await parkMouse(c);
        return await capture(c, name, snapOut(await peDownTo(c, "Startup.twin")), {});
      } finally {
        await pressKey(c, "Escape");
        await frames(c);
        if ((await peRowClass(c, "Sources/Legacy.bas")) === null) complain(c.shot.name, "Escape renamed Legacy.bas");
      }
    },
  };
}

const projectsShots = [
  // the File menu with a saved project open
  menuShot("Menu_File_Project", "File", null, { setup: "projects", out: PJ_IMAGE("Menu_File_Project") }),
  {
    // the object view with its search bar open from the Search button, holding Util
    out: PJ_IMAGE("ObjectView_Search"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      try {
        await peSelect(c, "Startup.twin");
        await peToggleView(c);
        const listed = () =>
          c.evaluate(
            `[...document.querySelectorAll(".objListRow")].filter((r) => r.getBoundingClientRect().height).map((r) => r.innerText.replace(/\\s+/g, " ").trim())`,
          );
        if (!(await waitFor(c, async () => (await listed()).includes("Util Util.twin"), { timeout: 15000 }))) {
          throw new Error("the object view never listed Util");
        }
        const b = await peButton(c, "Search");
        if (!b) throw new Error("the object view shows no Search button");
        await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
        if (!(await waitFor(c, () => c.evaluate(`document.activeElement?.classList.contains("objListSearchEntry")`)))) {
          throw new Error("the Search button opened no search bar");
        }
        await typeText(c, "Util");
        const filtered = await waitFor(
          c,
          async () => {
            const rows = await listed();
            return (
              rows.includes("Util Util.twin") && !rows.includes("Legacy Legacy.bas") && rows.includes("VB") && rows
            );
          },
          { timeout: 15000 },
        );
        if (!filtered) throw new Error(`the search for Util listed ${JSON.stringify(await listed())}`);
        await parkMouse(c);
        await sleep(500);
        return await capture(c, "ObjectView_Search", snapOut(await dockedRect(c, "PROJECT EXPLORER")), {});
      } finally {
        await pressKey(c, "Escape");
        await frames(c);
        if (await peObjectView(c)) await peToggleView(c);
      }
    },
  },
  {
    // the right-click menu of Startup.twin in the file view, as a cut-out, with the add-ins the IDE
    // ships loaded, so that it has Open with
    out: PJ_IMAGE("RightClick-File"),
    setup: "projects-addins",
    async take({ c }) {
      await projectsReset(c);
      try {
        await peFolders(c, SOURCES_OPEN);
        await peRightClick(c, "Startup.twin");
        await parkMouse(c);
        await frames(c);
        return await capture(c, "RightClick-File", snapOut(grow(await rectOf(c, "#contextMenu"), OUTLINE)), {
          keep: ["#contextMenu"],
        });
      } finally {
        await closeMenus(c);
      }
    },
  },
  renameBoxShot("Rename_Box"),
  renameBoxShot("Rename_Invalid", "bad|name"),
  {
    // frmMain.tbform renamed frmA.tbform: the notification that asks about frmMain.twin. NO, and
    // the form renamed back
    out: PJ_IMAGE("Rename_Partner"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      const QUESTION = "Rename frmMain.twin to frmA.twin also?";
      let renamed = false;
      try {
        await peFolders(c, SOURCES_OPEN);
        await peRename(c, "frmMain.tbform", "frmA");
        renamed = await waitFor(c, async () => (await peRowClass(c, "Sources/frmA.tbform")) !== null, {
          timeout: 5000,
        });
        const box = await waitFor(c, () => notification(c, QUESTION), { timeout: 5000, interval: 100 });
        if (!box) throw new Error("renaming frmMain.tbform asked nothing about frmMain.twin");
        await parkMouse(c);
        await sleep(500);
        return await capture(c, "Rename_Partner", snapOut(await notification(c, QUESTION)), {});
      } finally {
        if (await notification(c, QUESTION)) await notificationButton(c, QUESTION, "NO");
        if (renamed) {
          await peRename(c, "frmA.tbform", "frmMain");
          if (
            !(await waitFor(c, async () => (await peRowClass(c, "Sources/frmMain.tbform")) !== null, { timeout: 5000 }))
          ) {
            complain(c.shot.name, "frmA.tbform was not renamed back to frmMain.tbform");
          }
        }
      }
    },
  },
  {
    // Delete on frmMain.tbform, which has a partner: the box with its three buttons; Cancel
    out: PJ_IMAGE("Delete_Pair"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      await peFolders(c, SOURCES_OPEN);
      await peSelect(c, "frmMain.tbform");
      await pressKey(c, "Delete");
      if (!(await waitModal(c, "twinBASIC", { timeout: 5000 })))
        throw new Error("Delete on frmMain.tbform asked nothing");
      await dialogStill(c);
      try {
        return await dialogShot(c, "Delete_Pair");
      } finally {
        await modalButton(c, "Cancel");
      }
    },
  },
  {
    // Logo.bmp double-clicked (an icon opens in the ICO Designer add-in): its preview tab beside the tree, in a smaller window with the
    // editor and the Project Explorer alone
    out: PJ_IMAGE("Resource_Preview"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      try {
        return await atSize(c, 900, 420, async () => {
          await useLayout(c, PREVIEW_LAYOUT);
          await peFolders(c, { Sources: false, Resources: true, ICON: false, BITMAP: true });
          await peDoubleClick(c, "Logo.bmp");
          const shown = await waitFor(
            c,
            () =>
              c.evaluate(`(() => {
  const tab = [...document.querySelectorAll(".tabItem")].some((t) => t.innerText.trim() === "Logo.bmp");
  const e = [...document.querySelectorAll("embed")].find((x) => x.getBoundingClientRect().width);
  return tab && !!e;
})()`),
            { timeout: 10000, interval: 100 },
          );
          if (!shown) {
            const what = await c.evaluate(`({
  tabs: [...document.querySelectorAll(".tabItem")].map((t) => t.innerText.trim()),
  embeds: [...document.querySelectorAll("embed")].map((x) => x.getBoundingClientRect().width + "x" + x.getBoundingClientRect().height),
  imgs: [...document.querySelectorAll("img")].filter((x) => x.getBoundingClientRect().width > 40).map((x) => (x.src || "").slice(0, 60)),
})`);
            throw new Error(`the double-click opened no preview of Logo.bmp: ${JSON.stringify(what)}`);
          }
          await sleep(1000);
          await parkMouse(c);
          const editor = await dockedRect(c, "EDITOR 1");
          const pe = await dockedRect(c, "PROJECT EXPLORER");
          return await capture(c, "Resource_Preview", snapOut(union(editor, pe), 900, 420), {});
        });
      } finally {
        await closeTabs(c, [], { discard: true });
        await defaultLayout(c);
      }
    },
  },
  {
    // Add Resource: Visual Styles Manifest with Resources/MANIFEST/#1.xml in the project: the
    // box that says the file exists; Cancel
    out: PJ_IMAGE("Resource_Exists"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      try {
        await peFolders(c, SOURCES_OPEN);
        await peAdd(c, "Sources", "Add Resource: Visual Styles Manifest");
        if (!(await waitModal(c, "twinBASIC", { timeout: 5000 }))) throw new Error("the manifest item asked nothing");
        await dialogStill(c);
        return await dialogShot(c, "Resource_Exists");
      } finally {
        if ((await modals(c)).length) await modalButton(c, "Cancel");
        await closeTabs(c, [], { discard: true });
      }
    },
  },
  {
    // Project Settings with its description changed, the title bar's close button pressed: the
    // question over the dialog; Yes, close, which keeps nothing
    out: PJ_IMAGE("Settings_Close"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      try {
        await command(c, "tbProject_ShowSettings");
        if (!(await waitModal(c, "Project Settings", { timeout: 10000 })))
          throw new Error("Project Settings did not open");
        await dialogStill(c, { ms: 500 });
        // the group General, so that no row shows the build path the lane stages the project
        // with, which is under the user's folder; its one change is then the description typed
        await settingsGroup(c, "General");
        await nameUserAsUser(c);
        const input = `${settingPart("project.description", "VALUE")} input`;
        const i = await shownRect(c, input);
        if (!i) throw new Error("Project Settings shows no description box");
        await clickAt(c, i.x + i.width - 6, i.y + i.height / 2);
        await pressKey(c, "End");
        await typeText(c, " Updated.");
        const x = await c.evaluate(`(() => {
  const b = ${TOP_MODAL}.querySelector(".modalTitleBarCloseBtn");
  const r = b && b.getBoundingClientRect();
  return r && r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
})()`);
        if (!x) throw new Error("Project Settings has no close button");
        await clickAt(c, x.x, x.y);
        if (!(await waitFor(c, async () => (await modals(c)).length === 2, { timeout: 5000, interval: 100 }))) {
          throw new Error("the close button asked nothing");
        }
        await dialogStill(c);
        await c.evaluate("document.activeElement?.blur?.()");
        await parkMouse(c);
        await frames(c);
        const [settings] = await modals(c);
        return await capture(c, "Settings_Close", snapOut(settings), { unsteady: [CHANGED_COUNT] });
      } finally {
        if ((await modals(c)).length === 2) await modalButton(c, "Yes, close");
        await resetUi(c);
      }
    },
  },
  {
    // a module with an error in Helpers and one with a warning in Sources (each made so by a
    // line put in, in the page), and a new folder in Helpers, open: the tints and (empty). The
    // folder is deleted and the lines undone afterwards
    out: PJ_IMAGE("Tree_Tints"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      const edited = [];
      let folder = null;
      try {
        for (const [file, after, text] of [
          ["Sources/Helpers/Util.twin", "Public Function UtilTwice", "total = n"],
          ["Sources/Startup.twin", "Debug.Print LegacyHello()", "ReDim made(3)"],
        ]) {
          await openFile(c, PJ_FILE(file));
          edited.push({ file, version: await c.evaluate("editor.getModel().getAlternativeVersionId()") });
          await newLineAfter(c, after, text);
        }
        await peFolders(c, { Resources: false, Sources: true, Helpers: true });
        const tinted = await waitFor(
          c,
          async () =>
            /\berror\b/.test(await peRowClass(c, "Sources/Helpers/Util.twin")) &&
            /\bwarning\b/.test(await peRowClass(c, "Sources/Startup.twin")),
          { timeout: 30000, interval: 200 },
        );
        if (!tinted) throw new Error("the tree never tinted Util.twin and Startup.twin");
        await peAdd(c, "Helpers", "Add Folder");
        const box = await nameBox(c);
        if (!box) throw new Error("Add Folder opened no name box");
        await pressKey(c, "Enter");
        folder = `Sources/Helpers/${box.value}`;
        if (!(await waitFor(c, async () => (await peRowClass(c, folder)) !== null, { timeout: 5000 }))) {
          throw new Error(`Add Folder did not add ${folder}`);
        }
        await peOpen(c, box.value, true);
        const empty = await waitFor(
          c,
          () =>
            c.evaluate(
              `[...fs.tree.sectionRoot.querySelectorAll("*")].some((e) => e.children.length === 0 && e.textContent.trim() === "(empty)" && e.getBoundingClientRect().width)`,
            ),
          { timeout: 3000 },
        );
        if (!empty) throw new Error(`the open ${box.value} shows no (empty)`);
        await parkMouse(c);
        await sleep(500);
        return await capture(c, "Tree_Tints", snapOut(await peDownTo(c, "Startup.twin")), {});
      } finally {
        await resetUi(c);
        if (folder && (await peRowClass(c, folder)) !== null) await peDelete(c, folder);
        for (const { file, version } of edited) {
          await openFile(c, PJ_FILE(file));
          const back = await c.evaluate(`(() => {
  const m = editor.getModel();
  for (let i = 0; i < 100 && m.getAlternativeVersionId() !== ${version} && m.canUndo(); i++) editor.trigger("shoot_docs", "undo");
  return m.getAlternativeVersionId() === ${version};
})()`);
          if (!back) complain(c.shot.name, `the line put in ${file} could not be undone`);
        }
        await closeTabs(c, [], { discard: true });
        const clear = await waitFor(
          c,
          async () => !/\berror\b|\bwarning\b/.test((await peRowClass(c, "Sources/Helpers/Util.twin")) ?? ""),
          { timeout: 30000, interval: 200 },
        );
        if (!clear) complain(c.shot.name, "the tree still tints Util.twin after the line was undone");
      }
    },
  },
  {
    // a module added: the title in the menu bar, with the dot of a changed project. The module
    // is deleted afterwards
    out: PJ_IMAGE("Title_Changed"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      let added = null;
      try {
        added = await addModule(c);
        if (!(await waitFor(c, async () => (await ideTitle(c))?.text.startsWith("\u{2022} "), { timeout: 5000 }))) {
          throw new Error(`the title has no dot after a module was added: ${JSON.stringify(await ideTitle(c))}`);
        }
        await parkMouse(c);
        await frames(c);
        const t = await ideTitle(c);
        const bar = await rectOf(c, "#rootMenu1");
        return await capture(
          c,
          "Title_Changed",
          snapOut({ x: t.x - 16, y: bar.y, width: t.width + 32, height: bar.height }),
          {},
        );
      } finally {
        await closeTabs(c, [], { discard: true });
        if (added) await peDelete(c, added);
      }
    },
  },
  {
    // File > Close Project with the project changed: the question; Cancel, which keeps it open
    out: PJ_IMAGE("Close_Question"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      await projectChanged(c);
      await projectsReset(c);
      await openMenu(c, "File");
      const it = (await menuItems(c)).find((i) => i.text.startsWith("Close Project"));
      if (!it) throw new Error("the File menu has no Close Project");
      await mouseMove(c, it.x + 20, it.y + it.height / 2);
      await frames(c);
      await clickAt(c, it.x + 20, it.y + it.height / 2);
      if (!(await waitModal(c, "twinBASIC", { timeout: 5000 }))) throw new Error("Close Project asked nothing");
      await dialogStill(c);
      try {
        return await dialogShot(c, "Close_Question");
      } finally {
        await modalButton(c, "Cancel");
        if ((await peRowClass(c, "Sources/Startup.twin")) === null) complain(c.shot.name, "Cancel closed the project");
      }
    },
  },
  {
    // Project > References in a project with an overridden symbol and a library that is not on
    // the machine: the Enabled Libraries list
    out: PJ_IMAGE("References_Detail"),
    setup: "projects-refs",
    take: ({ c }) =>
      inDialog(c, { command: LIBRARY_REFERENCES, title: "Project Settings", close: "Cancel", still: 500 }, async () => {
        await nameUserAsUser(c);
        const ok = await waitFor(
          c,
          () =>
            c.evaluate(`(() => {
  const t = [...document.querySelectorAll(".referencesListRow")].filter((r) => r.getBoundingClientRect().height).map((r) => r.innerText);
  return t.some((x) => x.includes("unable to load this reference")) && t.some((x) => /Scripting[\\s\\S]*SR/.test(x));
})()`),
          { timeout: 10000 },
        );
        if (!ok) throw new Error("the Enabled Libraries list shows no error row or no SR");
        // a movable row shows its two priority arrows only under the pointer: the pointer rests
        // on Microsoft Scripting Runtime's name
        const row = await c.evaluate(`(() => {
  const r = [...document.querySelectorAll(".referencesListRow")].find((x) => x.getBoundingClientRect().height && x.innerText.includes("Microsoft Scripting Runtime"));
  const n = r && r.querySelector(".referencesListColName");
  const b = n && n.getBoundingClientRect();
  return b ? { x: b.x + 40, y: b.y + b.height / 2 } : null;
})()`);
        if (!row) throw new Error("the list has no Microsoft Scripting Runtime row");
        await c.evaluate("document.activeElement?.blur?.()");
        await mouseMove(c, row.x, row.y);
        const arrows = await waitFor(
          c,
          () =>
            c.evaluate(
              `[...document.querySelectorAll(".referencesListRow:hover .pinkArrowUp")].some((a) => getComputedStyle(a).visibility === "visible")`,
            ),
          { timeout: 3000, interval: 50 },
        );
        if (!arrows) throw new Error("the row under the pointer shows no priority arrows");
        await frames(c);
        const [m] = await modals(c);
        const area = { ...m, height: (await lastReferenceBottom(c)) + 12 - m.y };
        return capture(c, "References_Detail", snapOut(area), {});
      }),
  },
  {
    // the Recent tab with an entry whose file is gone, double-clicked: the box over the dialog;
    // Keep It
    out: PJ_IMAGE("Failed_To_Load"),
    setup: "projects-start",
    async take({ c }) {
      await resetUi(c);
      await setRecents(c, RECENT_GONE);
      try {
        await command(c, "tbProject_OpenRecent");
        if (!(await waitModal(c, "New / Open", { timeout: 10000 }))) throw new Error("Open Recent opened no dialog");
        await dialogStill(c);
        const row = await recentRow(c, RECENT_GONE[0]);
        if (!row) throw new Error("the Recent tab does not list the entry");
        await mouseMove(c, row.x, row.y);
        for (const clickCount of [1, 2]) {
          for (const type of ["mousePressed", "mouseReleased"]) {
            await c.send("Input.dispatchMouseEvent", {
              type,
              x: row.x,
              y: row.y,
              button: "left",
              buttons: type === "mousePressed" ? 1 : 0,
              clickCount,
            });
          }
        }
        const box = await waitFor(c, async () => (await modals(c)).find((m) => m.title === "twinBASIC") ?? null, {
          timeout: 15000,
          interval: 150,
        });
        if (!box) throw new Error("the double-click on a project that is gone asked nothing");
        await dialogStill(c);
        await c.evaluate("document.activeElement?.blur?.()");
        await parkMouse(c);
        await frames(c);
        const all = await modals(c);
        const shown = all.reduce((u, m) => union(u, m));
        return await capture(c, "Failed_To_Load", snapOut(shown), {});
      } finally {
        if ((await modals(c)).some((m) => m.title === "twinBASIC")) await modalButton(c, "Keep It");
        await resetUi(c);
        await setRecents(c, []);
      }
    },
  },
  {
    // File > Export Project into the Export Path the staged Settings give (PJ_EXPORT, a folder of
    // the tool's own, so that the first line names no user), Export Verbose off: the DEBUG
    // CONSOLE floated (docked, it is too narrow for the first line) and emptied with its Clear
    // button first, then the two lines the export writes. The console is emptied again
    // afterwards, as the load left it for no other picture.
    out: PJ_IMAGE("Export_Console"),
    setup: "projects",
    async take({ c }) {
      await projectsReset(c);
      // each export into an empty folder, as the first one is
      rmSync(PJ_EXPORT(), { recursive: true, force: true });
      try {
        const box = await floatPanel(c, "DEBUG CONSOLE", { width: 600, height: 132 });
        await clearConsole(c);
        await openMenu(c, "File");
        const it = (await menuItems(c)).find((i) => i.text.startsWith("Export Project"));
        if (!it) throw new Error("the File menu has no Export Project");
        await mouseMove(c, it.x + 20, it.y + it.height / 2);
        await clickAt(c, it.x + 20, it.y + it.height / 2);
        const text = await waitFor(
          c,
          async () => {
            const t = await consoleText(c);
            return /\[EXPORT\] (COMPLETED|export failed)/.test(t) && t;
          },
          { timeout: 60000, interval: 200 },
        );
        if (!text?.includes("COMPLETED")) {
          const open = (await modals(c)).map((m) => m.title);
          throw new Error(
            `Export Project did not complete: ${JSON.stringify(text || (await consoleText(c)))}, dialogs ${JSON.stringify(open)}`,
          );
        }
        await parkMouse(c);
        await frames(c);
        return await capture(c, "Export_Console", snapOut(box), { away: () => parkMouse(c) });
      } finally {
        await clearConsole(c);
        await unfloatPanel(c, "DEBUG CONSOLE");
        await projectsReset(c);
        rmSync(PJ_EXPORT(), { recursive: true, force: true });
      }
    },
  },
];

// The Export Path the projects setups' staged Settings give, for Export_Console.
const PJ_EXPORT = () => path.join(PACKAGE_ROOT, "Export");

// The Recent tab's entries for Failed_To_Load: paths of projects that do not exist (the first
// is double-clicked), in place of the user's own list, in the page only.
const RECENT_GONE = [
  "C:\\Projects\\Inventory\\Inventory.twinproj",
  "C:\\Projects\\MyProject\\MyProject.twinproj",
  "C:\\Projects\\Reports\\Reports.twinproj",
];

// ---------------------------------------------------------------- the Building chapter

// The pictures of docs/IDE/Building/ (setups building, building-new, building-ax,
// building-hklm, building-llvm and building-pkg). The fixtures are test/shots/building/: exe
// (Program, a Standard EXE whose Sub Main waits a minute), ax (ShotActiveX, an ActiveX DLL with
// one class of fixed GUIDs) and pkg (MyPackage, a PRIVATE package). Each project is staged in a
// folder of the tool's own on PACKAGE_ROOT, named for its setup, with the templates' build
// path, so that the DEBUG CONSOLE's lines name no user: the files a build writes go into that
// folder's Build. Every picture builds what it shows and leaves the IDE as it found it.

const BUILDING = path.join(REPO_ROOT, "test", "shots", "building");
const BD_IMAGE = (name) => `IDE/Building/Images/${name}.png`;
const BD_FILE = (rest) => `/Program/${rest}`;
const BD_BUILD_PATH = "${SourcePath}\\Build\\${ProjectName}_${Architecture}.${FileExtension}";
// The folder a setup's project is staged in, emptied first.
const buildingFolder = (name) => {
  const dir = path.join(PACKAGE_ROOT, name);
  rmSync(dir, { recursive: true, force: true });
  return dir;
};
// The setup's folder, recorded for its `end`, which removes it.
const runFolder = (run, name) => {
  run.buildingDir = buildingFolder(name);
  return run.buildingDir;
};

// A copy of the fixture `name` in the work folder, its Settings changed by `settings`.
function stageBuilding(run, name, settings = {}) {
  const src = path.join(run.work, `${name}-src`);
  rmSync(src, { recursive: true, force: true });
  cpSync(path.join(BUILDING, name), src, { recursive: true });
  const file = path.join(src, "Settings");
  const s = JSON.parse(readFileSync(file, "utf8"));
  writeFileSync(file, `${JSON.stringify({ ...s, ...settings }, null, "\t")}\n`);
  return src;
}

// `llvm`: the LLVM cache server leased before the IDE starts, so that it is never one this
// IDE's compiler starts in its own job (tb-llvm-cache.mjs); the setup's `end` releases it.
const startBuilding =
  (name, folder, { settings = {}, llvm = false } = {}) =>
  async (run) => {
    if (llvm) run.lease = await holdLlvmCache(ide);
    run.step = "open";
    const dir = runFolder(run, folder);
    say(run.name, `opening ${path.relative(REPO_ROOT, path.join(BUILDING, name))} in ${dir}`);
    return run.lane.open(stageBuilding(run, name, settings), { folder: dir, buildPath: BD_BUILD_PATH });
  };

// The keys a build of the ax fixture can write, in HKCU and HKLM, both views: its class's
// GUIDs, its ProgID and its type library, whose id is the project's.
const AX_SHOT_IDS = ["B001", "B002", "B003"].map((x) => `{B01D0000-0000-4000-8000-00000000${x}}`);
function axShotKeys(projectId) {
  const rel = [
    ...AX_SHOT_IDS.flatMap((g) => [
      `CLSID\\${g}`,
      `Interface\\${g}`,
      `WOW6432Node\\CLSID\\${g}`,
      `WOW6432Node\\Interface\\${g}`,
    ]),
    `TypeLib\\${projectId}`,
    `WOW6432Node\\TypeLib\\${projectId}`,
    "ShotActiveX.MyClass",
  ];
  return ["HKCU\\Software\\Classes", "HKLM\\Software\\Classes"].flatMap((r) => rel.map((k) => `${r}\\${k}`));
}

// The ax project's keys, from the id the lane gave it, and a check that none exists yet.
async function prepareBuildingAx(run) {
  const ctx = await prepareSample(run);
  const id = await run.c.evaluate(`new Promise((done) => getProjectSettings((s) => done(s["project.id"])))`, {
    awaitPromise: true,
  });
  run.axKeys = axShotKeys(id);
  const left = presentKeys(run.axKeys);
  if (left.length) throw new Error(`the ax fixture's keys exist before any build: ${left.join(", ")}`);
  return ctx;
}

// At a setup's end, its IDE gone: a key of the ax fixture's still in the registry is reported,
// never removed (nothing here writes the registry), the LLVM lease is released, and the
// setup's folder on PACKAGE_ROOT is removed.
async function endBuilding(run) {
  run.lease?.release();
  if (run.buildingDir) rmSync(run.buildingDir, { recursive: true, force: true });
  if (run.axKeys) {
    const left = presentKeys(run.axKeys);
    if (left.length) throw new Error(`the ax fixture's keys are in the registry: ${left.join(", ")}`);
    say(run.name, "none of the ax fixture's registry keys exists, in HKCU or HKLM");
  }
}

// building-hklm: the ax fixture with Register DLLs to HKLM, packed into its folder before an
// IDE with no project starts, and opened from the Recent list by the picture of the warning
// the IDE shows as it opens it (the IDE is not elevated). Nothing registers: HKLM refuses.
const hklmProject = () => path.join(PACKAGE_ROOT, "BuildingHKLM", "project.twinproj");
async function startBuildingHklm(run) {
  const dir = runFolder(run, "BuildingHKLM");
  mkdirSync(dir, { recursive: true });
  stageProject({
    src: stageBuilding(run, "ax", { "project.dllRegisterLocalMachine": true }),
    stage: path.join(run.work, "hklm-stage"),
    project: hklmProject(),
    settings: { "project.buildPath": BD_BUILD_PATH, "project.id": "{B01D0000-0000-4000-8000-00000000B0F0}" },
  });
  run.axKeys = axShotKeys("{B01D0000-0000-4000-8000-00000000B0F0}");
  const left = presentKeys(run.axKeys);
  if (left.length) throw new Error(`the ax fixture's keys exist before any build: ${left.join(", ")}`);
  return startNoProject(run);
}

// building-pkg: the package server blocked in the page and by CDP for the whole setup
// (building-kit.mjs's guard, which also records any request), and the saved publisher name
// and password emptied, in the page only.
async function prepareBuildingPkg(run) {
  const ctx = await prepareSample(run);
  await guard(run.c);
  await run.c.evaluate(`packagePublisherName = ""; packagePublisherPassword = ""; packagePublisherSessionID = ""`);
  return ctx;
}

// building-llvm: LLVM needs a licence that allows it, which the lane's IDE reads from the
// user's settings; a Community or Personal one refuses the build, and the setup with it.
async function prepareBuildingLlvm(run) {
  const ctx = await prepareSample(run);
  const { c } = run;
  if (
    !(await waitFor(c, () => c.evaluate("licenceIsSet === true && !!compilerLicence.innerText"), {
      timeout: 60000,
      interval: 250,
    }))
  ) {
    throw new Error("the compiler never answered the licence check");
  }
  const edition = await c.evaluate("compilerLicence.innerText");
  if (/COMMUNITY|PERSONAL/i.test(edition)) throw new Error(`the licence (${edition}) refuses an LLVM build`);
  return ctx;
}

// Throws when the page has made a request to the package server, or started a publish.
async function noServerRequests(c) {
  const seen = await serverRequests(c);
  if (seen.length) throw new Error(`a request to the package server: ${seen.join(", ")}`);
  if ((await consoleText(c)).includes("[PUBLISH] attempting")) throw new Error("a publish was started");
}

// building-new: the IDE with no project, then New Project's Standard EXE tile, Open, and
// Continue in New Project Options, as a person makes a project: it has no file.
async function prepareBuildingNew(run) {
  const ctx = await prepareNoProject(run);
  const { c } = run;
  await command(c, "tbProject_New");
  if (!(await waitModal(c, "New / Open", { timeout: 10000 }))) throw new Error("New Project opened no dialog");
  await dialogStill(c);
  const tile = await c.evaluate(`(() => {
  const e = [...document.querySelectorAll("#fp2root .fp2-card")].find((x) => x.getBoundingClientRect().width && x.fp2Item?.name === "Standard EXE");
  const r = e && e.getBoundingClientRect();
  return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
})()`);
  if (!tile) throw new Error("the New section has no Standard EXE card");
  await clickAt(c, tile.x, tile.y);
  await clickInModal(c, "Open", ".msgBoxButton");
  if (!(await waitModal(c, "New Project Options", { timeout: 60000 }))) {
    throw new Error("Open on Standard EXE did not show the New Project Options dialog");
  }
  await dialogStill(c);
  await closeModal(c, "Continue");
  if (
    !(await waitFor(c, async () => (await c.evaluate("licenceIsSet === true")) && !(await modals(c)).length, {
      timeout: 60000,
      interval: 250,
    }))
  ) {
    throw new Error("the new project's compiler never answered the licence check");
  }
  // the new project's form opens in the editor a while after its compiler answers
  await dialogStill(c, { ms: 1500, timeout: 20000, root: "document.body", what: "IDE" });
  // and is closed: its designer's grid, behind the box, is drawn a little differently each
  // time, which changed the picture's SVG
  await closeTabs(c, [], { discard: true });
  await parkMouse(c);
  return ctx;
}

// The DEBUG CONSOLE floated on its own, wide enough for a build's longest line, and emptied.
const BD_CONSOLE = { width: 900, height: 96 };
async function buildConsole(c) {
  await floatPanel(c, "DEBUG CONSOLE", BD_CONSOLE);
  await clearConsole(c);
}

// The floated console grown a line at a time until `lines` lines show whole in it: it draws
// its lines in a box of its own (.listItems), which clips them, with a scroll bar of its own.
async function fitConsole(c, lines) {
  const hidden = () =>
    c.evaluate(`(() => {
  const p = document.querySelector(${JSON.stringify(panelSel("DEBUG CONSOLE"))});
  const box = p.querySelector(".listItems").getBoundingClientRect();
  const rows = [...p.querySelectorAll(".listItems .listitem")].map((e) => e.getBoundingClientRect()).filter((r) => r.height);
  if (rows.length >= ${lines} && rows.every((r) => r.top >= box.top && r.bottom <= box.bottom)) return false;
  p.style.height = (p.getBoundingClientRect().height + (rows[0]?.height ?? 20)) + "px";
  return true;
})()`);
  for (let i = 0; i < 12 && (await hidden()); i++) await frames(c);
  if (await hidden()) throw new Error(`the DEBUG CONSOLE does not show its ${lines} lines`);
  // the console draws its lines again after a resize: what is clicked or set in the page is
  // clicked or set after
  await dialogStill(c, {
    ms: 500,
    root: `document.querySelector(${JSON.stringify(panelSel("DEBUG CONSOLE"))})`,
    what: "console",
  });
}

// The console's scroll bar thumb put at the top of its track, in the page. Its lines fit, so
// the thumb is the track's whole height, but the console leaves it where an earlier length of
// the list put it (a few pixels up or down, differing from run to run).
async function fixConsoleThumb(c) {
  const ok = await c.evaluate(`(() => {
  const p = document.querySelector(${JSON.stringify(panelSel("DEBUG CONSOLE"))});
  const thumb = p.querySelector(".scrollBackV > div:nth-child(2) > div");
  if (!thumb || thumb.style.height !== "100%") return false;
  thumb.style.top = "0px";
  return true;
})()`);
  if (!ok) throw new Error("the DEBUG CONSOLE's scroll bar thumb is not the whole track");
}

// The floated console grown to show its `lines` lines, its scroll bar set, captured; `fix` sets
// what else changes from run to run, in the page (its times are the page rewrite's, SHOWN_TEXT).
async function consolePicture(c, name, lines, fix = null) {
  await fitConsole(c, lines);
  if (fix) await fix();
  await fixConsoleThumb(c);
  await parkMouse(c);
  await frames(c);
  // the IDE behind the panel hidden, on a ground of the panel's colour: the SVG would
  // otherwise hold it, and its editor is laid out a pixel taller or shorter from run to run.
  // Not a cut-out (`keep`), which shows every element inside the panel, and the console
  // keeps hidden copies of its rows there
  const sel = panelSel("DEBUG CONSOLE");
  const ground = await groundOf(c, `${sel} .sectionBody`);
  if (!ground) throw new Error("the DEBUG CONSOLE has no background colour");
  await c.evaluate(`(() => {
  for (let e = document.querySelector(${JSON.stringify(sel)}); e.parentElement; e = e.parentElement)
    for (const s of e.parentElement.children) if (s !== e) s.setAttribute("data-tb-behind", "");
  const s = document.createElement("style");
  s.id = "tbBehind";
  s.textContent = ${JSON.stringify(`[data-tb-behind],[data-tb-behind] *{visibility:hidden !important}html,body,#bodyInner{background:${ground} !important;background-image:none !important}.floatingPanel{box-shadow:none !important}`)};
  document.head.appendChild(s);
})()`);
  try {
    await frames(c);
    return await capture(c, name, snapOut(await rectOf(c, sel)), { away: () => parkMouse(c) });
  } finally {
    await c.evaluate(`(() => {
  document.getElementById("tbBehind")?.remove();
  for (const e of document.querySelectorAll("[data-tb-behind]")) e.removeAttribute("data-tb-behind");
})()`);
    await frames(c);
  }
}

// The console's link `text`, clicked with the mouse: the one drawn where the mouse reaches it
// (the console's list keeps copies of its rows that are not shown).
async function consoleLink(c, text) {
  const p = await c.evaluate(`(() => {
  const links = [...document.querySelectorAll(".debugConsoleOuter a")].filter((x) => x.textContent.replace(/\\s+/g, " ").trim() === ${JSON.stringify(text)});
  for (const e of links.reverse()) {
    const r = e.getBoundingClientRect();
    if (!r.width) continue;
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    const at = document.elementFromPoint(x, y);
    if (at && e.contains(at)) return { x, y };
  }
  return null;
})()`);
  if (!p) throw new Error(`the DEBUG CONSOLE shows no ${text} link`);
  await clickAt(c, p.x, p.y);
}

// The console's lines since `mark` once one matches `re`.
async function consoleLine(c, mark, re, timeout = 15000) {
  const lines = await waitFor(
    c,
    async () => {
      const l = await linesSince(c, mark);
      return l.some((x) => re.test(x)) && l;
    },
    { timeout, interval: 150 },
  );
  if (!lines) {
    throw new Error(
      `the DEBUG CONSOLE printed no line matching ${re}, only: ${(await linesSince(c, mark)).join(" / ")}`,
    );
  }
  return lines.map((l) => l.trim()).find((x) => re.test(x));
}

// The pid in LOCKED BY's line, set in the page to the one the page's text names.
const LOCKED_PID = 4120;
const fixLockedPid = (c) =>
  c.evaluate(`(() => {
  const walk = document.createTreeWalker(document.querySelector(".debugConsoleOuter"), NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) n.nodeValue = n.nodeValue.replace(/\\(pid \\d+\\)/, "(pid ${LOCKED_PID})");
})()`);

const processAlive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

// The build configuration box's value, and the IDE settled after a switch: the compiler
// has the project and nothing covers the IDE. `before` is the pid of the compiler the switch
// replaces: the box changes at once, and for the next second the page still says what it said
// of the old compiler, so only another pid says that the restart has happened.
const configValue = (c) => c.evaluate("buildConfigSelector.value");
async function configSettled(c, value, before = null) {
  const ok = await waitFor(
    c,
    async () =>
      (await configValue(c)) === value &&
      (!before || ![null, before].includes(await compilerPid(c))) &&
      (value === "nocompile" || (await c.evaluate("licenceIsSet === true && !(lockUICount > 0)"))) &&
      !(await modals(c)).some((m) => /Please wait/i.test(m.title)),
    { timeout: 90000, interval: 250 },
  );
  if (!ok) throw new Error(`the build configuration did not settle at ${value}: ${await configValue(c)}`);
}

// The box opened with a real click, and the next entry chosen with the keys, as a person does.
async function configDown(c) {
  const b = await rectOf(c, "#buildConfigSelector");
  await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
  await sleep(300);
  await pressKey(c, "ArrowDown");
  await pressKey(c, "Enter");
}

// The modal whose text holds `text`: its box (the top one of them).
const modalHolding = (c, text) =>
  c.evaluate(`(() => {
  const m = [...document.querySelectorAll(".modalDialogContainer")].filter((x) => x.getBoundingClientRect().width && x.innerText.includes(${JSON.stringify(text)})).pop();
  const r = m && m.getBoundingClientRect();
  return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

// A capture of the modal holding `text`, the focus out of it.
async function modalPicture(c, name, text) {
  await c.evaluate("document.activeElement?.blur?.()");
  await parkMouse(c);
  await frames(c);
  const box = await modalHolding(c, text);
  if (!box) throw new Error(`no dialog holds "${text}"`);
  return capture(c, name, snapOut(box), { away: () => parkMouse(c) });
}

// The PACKAGE PUBLISHING pane floated, as View > Package Publishing shows it.
const publishingPane = (c) => floatPanel(c, "PACKAGE PUBLISHING", { width: 300, height: 330, left: 20, top: 520 });

// A real click on the smallest element of the top dialog whose text starts with `text`.
async function clickInModalStarting(c, text) {
  const p = await c.evaluate(`(() => {
  const m = [...document.querySelectorAll(".modalDialogContainer")].filter((x) => x.getBoundingClientRect().width).pop();
  const area = (e) => e.getBoundingClientRect().width * e.getBoundingClientRect().height;
  const e = m && [...m.querySelectorAll("*")].filter((x) => area(x) && x.textContent.trim().startsWith(${JSON.stringify(text)})).sort((a, b) => area(a) - area(b))[0];
  const r = e && e.getBoundingClientRect();
  return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
})()`);
  if (!p) throw new Error(`nothing in the top dialog starts "${text}"`);
  await clickAt(c, p.x, p.y);
}

// A real click on the element of the PACKAGE PUBLISHING pane whose text is `text`.
async function paneLink(c, text) {
  const p = await c.evaluate(`(() => {
  const e = [...document.querySelectorAll(${JSON.stringify(`${panelSel("PACKAGE PUBLISHING")} *`)})].find((x) => x.children.length === 0 && x.textContent.trim() === ${JSON.stringify(text)} && x.getBoundingClientRect().width);
  const r = e && e.getBoundingClientRect();
  return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
})()`);
  if (!p) throw new Error(`the PACKAGE PUBLISHING pane has no ${text}`);
  await clickAt(c, p.x, p.y);
}

// The sign-in box opened from the pane's SIGN IN, once it shows.
async function signInBox(c) {
  await publishingPane(c);
  await paneLink(c, "SIGN IN");
  if (!(await waitModal(c, "Publisher Login", { timeout: 10000 }))) throw new Error("SIGN IN opened no box");
  await dialogStill(c);
}

// The text box `id` of the sign-in box emptied and `text` typed into it, with real keys.
async function signInType(c, id, text) {
  const b = await rectOf(c, `#${id}`);
  if (!b) throw new Error(`the sign-in box shows no #${id}`);
  await clickAt(c, b.x + 10, b.y + b.height / 2);
  await c.evaluate(`document.getElementById(${JSON.stringify(id)}).select()`);
  await pressKey(c, "Backspace");
  if (text) await typeText(c, text);
}

// The tab LOGIN or REGISTER of the sign-in box, chosen with a click unless it shows.
async function signInTab(c, tab) {
  const login = () => c.evaluate(`!!document.querySelector(".isLogin")`);
  if ((await login()) === (tab === "LOGIN")) return;
  await clickInModal(c, tab);
  if (!(await waitFor(c, async () => (await login()) === (tab === "LOGIN"), { timeout: 3000, interval: 100 }))) {
    throw new Error(`the sign-in box did not switch to ${tab}`);
  }
}

// The success text of a publish, as the IDE shows it (ide/main.js).
const PUBLISH_SUCCESS = "[PUBLISH] successful.  Your package should appear in the package manager database shortly.";
// The made-up publisher of the pictures.
const SHOT_PUBLISHER = "ExamplePublisher";

// The hook that holds an LLVM build's last progress event (-1, which closes the Compiling...
// box) until the picture is taken; the events before it pass.
const HOLD_BUILD_END = `(() => {
  const proto = Object.getPrototypeOf(debugSocket);
  if (!window.__realBuildProgress) {
    window.__realBuildProgress = proto.event_setBuildProgress;
    proto.event_setBuildProgress = function (e) {
      if (window.__holdBuildEnd && e.body.percent10 === -10) { window.__heldBuild = [this, e]; return; }
      return window.__realBuildProgress.call(this, e);
    };
  }
  window.__holdBuildEnd = true;
  window.__heldBuild = null;
})()`;
const RELEASE_BUILD_END = `(() => {
  window.__holdBuildEnd = false;
  const h = window.__heldBuild;
  window.__heldBuild = null;
  if (h) window.__realBuildProgress.call(h[0], h[1]);
  return !!h;
})()`;

const buildingShots = [
  {
    // a project made by New Project, never saved: the box Build opens; Cancel
    out: BD_IMAGE("Save_First"),
    setup: "building-new",
    async take({ c }) {
      await resetUi(c);
      const b = await rectOf(c, "#buildIcon");
      await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
      if (!(await waitFor(c, () => modalHolding(c, "You must first save"), { timeout: 10000, interval: 150 }))) {
        throw new Error("Build on a project with no file asked nothing");
      }
      await dialogStill(c);
      try {
        return await modalPicture(c, "Save_First", "You must first save");
      } finally {
        await closeModal(c, "Cancel");
      }
    },
  },
  {
    // a build of the exe: the console's three lines, the links on the last
    out: BD_IMAGE("Console_Exe"),
    setup: "building",
    async take({ c }) {
      await resetUi(c);
      try {
        await buildConsole(c);
        const r = await press(c, "build");
        if (!r.lines.some((l) => l.startsWith("[LINKER] SUCCESS"))) throw new Error(`the build failed: ${r.lines}`);
        return await consolePicture(c, "Console_Exe", 3);
      } finally {
        await clearConsole(c);
        await unfloatPanel(c, "DEBUG CONSOLE");
      }
    },
  },
  {
    // NoSuchProcedure 1 typed into Sub Main, its error listed, then Build: the failure lines;
    // the edit undone after
    out: BD_IMAGE("Console_Failed"),
    setup: "building",
    async take({ c }) {
      await resetUi(c);
      await openFile(c, BD_FILE("Sources/MainMod.twin"));
      try {
        return await editedThenUndone(c, async () => {
          const at = await caretOn(c, "Public Sub Main()");
          await setCursor(c, at.line, 9999);
          await pressKey(c, "Enter");
          await typeText(c, "NoSuchProcedure 1");
          await pressKey(c, "Escape");
          if (!(await waitFor(c, async () => (await diagCounts(c))[0] > 0, { timeout: 30000, interval: 250 }))) {
            throw new Error("the call to NoSuchProcedure was not listed as an error");
          }
          await buildConsole(c);
          const r = await press(c, "build");
          if (r.lines.at(-1) !== "[BUILD] failed") throw new Error(`the build did not fail: ${r.lines}`);
          return await consolePicture(c, "Console_Failed", 4);
        });
      } finally {
        await clearConsole(c);
        await unfloatPanel(c, "DEBUG CONSOLE");
        await closeTabs(c, [], { discard: true });
        await waitCounts(c, [0, 0, 0, 0]);
      }
    },
  },
  {
    // the exe built and started with Launch EXE, then Build again: LOCKED BY and the red
    // Terminate link, the pid the page's; Terminate after, and the exe ended by its pid if
    // it still runs
    out: BD_IMAGE("Console_Locked"),
    setup: "building",
    async take({ c }) {
      await resetUi(c);
      let pid = null;
      try {
        await buildConsole(c);
        const r = await press(c, "build");
        if (!r.lines.some((l) => l.startsWith("[LINKER] SUCCESS"))) throw new Error(`the build failed: ${r.lines}`);
        await fitConsole(c, 3);
        const mark = await consoleMark(c);
        await consoleLink(c, "Launch EXE");
        pid = Number((await consoleLine(c, mark, /\[SHELL\] process \d+ started/)).match(/process (\d+)/)[1]);
        await clearConsole(c);
        const locked = await press(c, "build");
        if (!locked.lines.includes("LOCKED BY:")) throw new Error(`the second build was not refused: ${locked.lines}`);
        return await consolePicture(c, "Console_Locked", 5, () => fixLockedPid(c));
      } finally {
        if (pid) {
          const mark = await consoleMark(c);
          await consoleLink(c, "Terminate").catch((e) => complain(c.shot.name, e.message));
          await waitFor(c, async () => !processAlive(pid), { timeout: 10000, interval: 200 });
          // the compiler's line for the exe's end, before the console is emptied
          await consoleLine(c, mark, /exited with code/, 10000).catch((e) => complain(c.shot.name, e.message));
          if (processAlive(pid)) {
            const printed = (await linesSince(c, mark)).join(" / ");
            complain(
              c.shot.name,
              `Terminate left the exe running (the console printed: ${printed}): ending pid ${pid}`,
            );
            killTree(pid);
          }
        }
        await clearConsole(c);
        await unfloatPanel(c, "DEBUG CONSOLE");
      }
    },
  },
  {
    // the build configuration box with its list open (the list a replica: the OS draws the
    // real one), win32 chosen
    out: BD_IMAGE("Configuration_List"),
    setup: "building",
    async take({ c }) {
      await resetUi(c);
      if ((await configValue(c)) !== "win32") throw new Error(`the box shows ${await configValue(c)}`);
      // the toolbar's group of the box: from the splitter before it to the one after Build
      // (the box, Restart, Clean and Build)
      const group = await c.evaluate(`(() => {
  const kids = [...buildConfigSelector.parentElement.children];
  const i = kids.indexOf(buildConfigSelector);
  const before = kids.slice(0, i).reverse().find((e) => e.classList.contains("toolbarSplitter"));
  const after = kids.slice(i).find((e) => e.classList.contains("toolbarSplitter"));
  if (!before || !after) return null;
  const a = before.getBoundingClientRect(), b = after.getBoundingClientRect();
  return { x: a.x, right: b.x + b.width };
})()`);
      if (!group) throw new Error("the build configuration box has no splitter on each side");
      const bar = await toolbarRect(c);
      const area = { x: group.x, y: bar.y, width: group.right - group.x, height: bar.height };
      return listClip(c, "Configuration_List", area, [{ type: "list", select: { css: "#buildConfigSelector" } }]);
    },
  },
  {
    // the box set to safeMode with the keys (Down twice from win32): the box the IDE shows
    // once the project is open in safe mode; OK, and Ctrl+F2 back to win32
    out: BD_IMAGE("Safe_Mode"),
    setup: "building",
    async take({ c }) {
      await resetUi(c);
      try {
        const before = await compilerPid(c);
        await configDown(c);
        await configSettled(c, "win64", before);
        await configDown(c);
        if (!(await waitFor(c, () => modalHolding(c, "SafeMode is designed"), { timeout: 90000, interval: 250 }))) {
          throw new Error("safeMode showed no box");
        }
        await dialogStill(c, { ms: 500 });
        return await modalPicture(c, "Safe_Mode", "SafeMode is designed");
      } catch (e) {
        // said here, since an error of the way back would replace it
        complain(c.shot.name, e.message);
        throw e;
      } finally {
        if (await modalHolding(c, "SafeMode is designed")) await closeModal(c, "OK");
        // a take that failed before its first switch has nothing to go back from
        if ((await configValue(c)) !== "win32") {
          const before = await compilerPid(c);
          await pressKey(c, "F2", { ctrl: true });
          await configSettled(c, "win32", before);
        }
        await resetUi(c);
      }
    },
  },
  {
    // the ax fixture built (registered in HKCU), the console emptied, then Clean: its lines;
    // a build that Clean did not follow is cleaned after
    out: BD_IMAGE("Console_Clean"),
    setup: "building-ax",
    async take({ c }) {
      await resetUi(c);
      let built = false;
      try {
        await buildConsole(c);
        const b = await press(c, "build");
        built = true;
        if (!b.lines.some((l) => /^\[REGISTER\] .* returned OK$/.test(l)))
          throw new Error(`the build failed: ${b.lines}`);
        await clearConsole(c);
        const r = await press(c, "clean");
        built = false;
        if (
          r.lines.at(-1) !== "[BUILD-CLEAN] build cleanup completed." ||
          !r.lines.some((l) => l.startsWith("[UNREGISTER]"))
        ) {
          throw new Error(`Clean did not deregister and delete: ${r.lines}`);
        }
        return await consolePicture(c, "Console_Clean", 3);
      } finally {
        if (built) await press(c, "clean");
        await clearConsole(c);
        await unfloatPanel(c, "DEBUG CONSOLE");
      }
    },
  },
  {
    // the HKLM project opened from the Recent list: the first of the two warnings it shows;
    // Continue Anyway to each, and the project open
    out: BD_IMAGE("HKLM_Warning"),
    setup: "building-hklm",
    async take({ c }) {
      await resetUi(c);
      const project = hklmProject();
      await setRecents(c, [project]);
      let shown = false;
      try {
        await command(c, "tbProject_OpenRecent");
        if (!(await waitModal(c, "New / Open", { timeout: 10000 }))) throw new Error("Open Recent opened no dialog");
        await dialogStill(c);
        const row = await recentRow(c, project);
        if (!row) throw new Error("the Recent tab does not list the project");
        await mouseMove(c, row.x, row.y);
        for (const clickCount of [1, 2]) {
          for (const type of ["mousePressed", "mouseReleased"]) {
            await c.send("Input.dispatchMouseEvent", {
              type,
              x: row.x,
              y: row.y,
              button: "left",
              buttons: type === "mousePressed" ? 1 : 0,
              clickCount,
            });
          }
        }
        if (!(await waitFor(c, () => modalHolding(c, "HKEY_LOCAL_MACHINE"), { timeout: 60000, interval: 150 }))) {
          throw new Error("the project opened with no HKLM warning");
        }
        shown = true;
        await dialogStill(c, { ms: 500 });
        return await modalPicture(c, "HKLM_Warning", "HKEY_LOCAL_MACHINE");
      } finally {
        if (shown) {
          // each warning answered as it shows, until the project is open: the load waits for
          // the answers, so once it is done no warning is still to come
          const loaded = await waitFor(
            c,
            async () => {
              if (await modalHolding(c, "HKEY_LOCAL_MACHINE")) {
                await answerMessageBox(c, "Continue Anyway");
                return false;
              }
              return (await c.evaluate(PROJECT_READY_JS)) && !(await modals(c)).length;
            },
            { timeout: 50000, interval: 100 },
          );
          if (!loaded) complain(c.shot.name, "the HKLM project did not open after its warnings were answered");
        }
        await setRecents(c, []);
        await resetUi(c);
      }
    },
  },
  {
    // the HKLM project built twice, the second build's deregistration failed: the box;
    // Cancel, then Clean (its box cancelled too) and the DLL deleted from the setup's folder
    out: BD_IMAGE("Delete_It_And_Continue"),
    setup: "building-hklm",
    async take({ c }) {
      await resetUi(c);
      const dll = path.join(path.dirname(hklmProject()), "Build", "ShotActiveX_win32.dll");
      rmSync(dll, { force: true });
      try {
        const first = await press(c, "build");
        if (first.lines.at(-1) !== "[BUILD] failed" || !first.lines.some((l) => l.startsWith("[REGISTER]"))) {
          throw new Error(`the first build did not fail to register: ${first.lines}`);
        }
        const second = await press(c, "build");
        if (!second.boxes.some((b) => b.includes("unable to unregister"))) {
          throw new Error(`the second build asked nothing: ${second.lines} ${second.boxes}`);
        }
        await dialogStill(c, { ms: 500 });
        return await modalPicture(c, "Delete_It_And_Continue", "unable to unregister");
      } finally {
        if (await modalHolding(c, "unable to unregister")) await closeModal(c, "Cancel");
        const r = await press(c, "clean");
        if (r.boxes.length) await closeModal(c, "Cancel");
        rmSync(dll, { force: true });
        await resetUi(c);
      }
    },
  },
  {
    // an LLVM build with its last progress event held: the Compiling... box
    out: BD_IMAGE("Compiling"),
    setup: "building-llvm",
    async take({ c }) {
      await resetUi(c);
      await c.evaluate(HOLD_BUILD_END);
      try {
        await press(c, "build");
        if (!(await waitFor(c, () => c.evaluate("!!window.__heldBuild"), { timeout: 60000, interval: 100 }))) {
          throw new Error("the LLVM build never ended");
        }
        if (!(await modalHolding(c, "Compiling"))) throw new Error("the LLVM build showed no Compiling... box");
        await dialogStill(c, { ms: 500 });
        return await modalPicture(c, "Compiling", "Compiling");
      } finally {
        await c.evaluate(RELEASE_BUILD_END);
        if (
          !(await waitFor(c, async () => !(await modals(c)).length && (await c.evaluate("lockUICount")) === 0, {
            timeout: 10000,
            interval: 100,
          }))
        ) {
          // what is left closed from the page, as the lane does, so that the IDE can go on
          complain(c.shot.name, "the Compiling... box stayed after the build's end was let through");
          failed = 1;
          for (let i = 0; i < 3 && (await c.evaluate("modalDialogs.length")) > 0; i++) {
            await c.evaluate("hideModalDialog()");
          }
        }
      }
    },
  },
  {
    // the sign-in box on LOGIN, a made-up name typed, Remember password ticked; Cancel
    out: BD_IMAGE("SignIn_Login"),
    setup: "building-pkg",
    async take({ c }) {
      await resetUi(c);
      try {
        await signInBox(c);
        await signInTab(c, "LOGIN");
        await signInType(c, "PublisherUserIdLogin", SHOT_PUBLISHER);
        await signInType(c, "PublisherPasswordLogin", "");
        const remember = await c.evaluate(`(() => {
  const g = document.getElementById("PublisherLoginGroup");
  const i = g && [...g.querySelectorAll("input[type=checkbox]")].find((x) => x.getBoundingClientRect().width);
  const r = i && i.getBoundingClientRect();
  return r ? { checked: i.checked, x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
})()`);
        if (!remember) throw new Error("the LOGIN form has no Remember password box");
        if (!remember.checked) await clickAt(c, remember.x, remember.y);
        await dialogStill(c);
        return await modalPicture(c, "SignIn_Login", "Remember password");
      } finally {
        if (await modalHolding(c, "Remember password")) await closeModal(c, "Cancel");
        await unfloatPanel(c, "PACKAGE PUBLISHING");
        await noServerRequests(c);
      }
    },
  },
  {
    // the sign-in box on REGISTER, SIGN UP pressed with a username of three letters: the
    // error under the form; Cancel
    out: BD_IMAGE("SignIn_Register"),
    setup: "building-pkg",
    async take({ c }) {
      await resetUi(c);
      try {
        await signInBox(c);
        await signInTab(c, "REGISTER");
        await signInType(c, "PublisherUserId", "abc");
        await clickInModalStarting(c, "SIGN UP");
        const error = "ERROR: Username must be at least 4 characters long";
        if (!(await waitFor(c, () => modalHolding(c, error), { timeout: 5000, interval: 100 }))) {
          throw new Error("SIGN UP showed no error for a username of three letters");
        }
        await dialogStill(c);
        return await modalPicture(c, "SignIn_Register", error);
      } finally {
        if (await modalHolding(c, "Remember password")) await closeModal(c, "Cancel");
        await unfloatPanel(c, "PACKAGE PUBLISHING");
        await noServerRequests(c);
      }
    },
  },
  {
    // a login made up in the page (a session id and a publisher's name), then PUBLISH THIS
    // PACKAGE: the confirmation; Cancel, and the login undone
    out: BD_IMAGE("Publish_Confirm"),
    setup: "building-pkg",
    async take({ c }) {
      await resetUi(c);
      await c.evaluate(
        `packagePublisherName = ${JSON.stringify(SHOT_PUBLISHER)}; packagePublisherSessionID = "not-a-real-session"`,
      );
      try {
        await publishingPane(c);
        await paneLink(c, "PUBLISH THIS PACKAGE");
        if (!(await waitFor(c, () => modalHolding(c, "Do you want to proceed?"), { timeout: 30000, interval: 200 }))) {
          throw new Error("PUBLISH THIS PACKAGE asked nothing");
        }
        await dialogStill(c);
        return await modalPicture(c, "Publish_Confirm", "Do you want to proceed?");
      } finally {
        if (await modalHolding(c, "Do you want to proceed?")) await closeModal(c, "Cancel");
        await c.evaluate(`packagePublisherName = ""; packagePublisherSessionID = ""`);
        await unfloatPanel(c, "PACKAGE PUBLISHING");
        await noServerRequests(c);
      }
    },
  },
  {
    // the box a publish's result is shown in, with the success text, shown by the IDE's own
    // showModalNotification (nothing is uploaded); OK
    out: BD_IMAGE("Publish_Result"),
    setup: "building-pkg",
    async take({ c }) {
      await resetUi(c);
      await c.evaluate(`showModalNotification(${JSON.stringify(PUBLISH_SUCCESS)})`);
      try {
        if (!(await waitFor(c, () => modalHolding(c, "[PUBLISH] successful"), { timeout: 5000, interval: 100 }))) {
          throw new Error("showModalNotification showed no box");
        }
        await dialogStill(c);
        return await modalPicture(c, "Publish_Result", "[PUBLISH] successful");
      } finally {
        if (await modalHolding(c, "[PUBLISH] successful")) await closeModal(c, "OK");
        await noServerRequests(c);
      }
    },
  },
];

// The editor and the Project Explorer alone, side by side, for the preview tab.
const PREVIEW_LAYOUT = {
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    {
      type: "vertical",
      variableSize: true,
      size: "0%",
      content: [
        { id: "EDITOR", variableSize: true, size: "0%" },
        { id: "PROJECT EXPLORER", variableSize: false, size: "34%" },
      ],
    },
  ],
};

// ---- the CustomControls tutorial's property sheet: composites of the fixture's code and the
// PROPERTIES panel (setup customcontrols)

const CC_FILE = (file) => `/CustomControlsDemo/Sources/${file}`;
const CC_FORM = "frmCustom.tbform";
const CC_GRID = "MyGrid1";
const CC_BUTTON = "MyButton1";
// how far the arrow's start is above its end, so that it slopes down to the row
const CC_SLOPE = -48;

// frmCustom open in its designer.
async function ccDesigner(c) {
  await openFile(c, CC_FILE(CC_FORM));
  await designerShown(c);
}

// The value the designer has for a property of one of its controls.
const designerValue = (c, control, property) =>
  c.evaluate(
    `${DESIGNER_GLOBALS}?.allControls.find((x) => x.properties.Name === ${JSON.stringify(control)})?.properties[${JSON.stringify(property)}]`,
  );

// A part of a composite: the lines of one of the fixture's files from the one holding `first`
// to the first after it holding `last`, as the editor shows them (see codeLines).
async function codePart(c, name, file, first, last = first, anchors = {}) {
  await openFile(c, CC_FILE(file));
  return codeLines(c, name, first, last, { anchors });
}

// The lines of the file the editor shows, from the one holding `first` to the first after it
// holding `last` and `after` lines more, as a capture of the real editor, cut to the code's own
// width: from 16 pixels left of the least indented line's first letter to 16 right of the
// longest line's end, and 8 above and below. A line is the one that is `first` (white space
// aside), else the first that holds it. In the page, for the capture: the editor hides every
// other line (as folding does), has 8 pixels of padding at its top, and marks neither the
// caret's line nor the words like the one at the caret. `anchors`, an object of them, are
// resolved in the part. `include`, selectors of elements inside the editor (a code lens above
// a line, a hover), grow the clip to hold them (`{ css, rows: true }` only in height: a code
// lens is as wide as the editor), and `extraRight` more pixels to the right of the code
// (the hints a line ends in); `annotate` is drawn over the code, and the clip grows to hold
// it. `hover`, `{ line, word, offset?, text }`, rests the mouse on that word of that line until
// the IDE's hover that holds `text` shows. `view` is the page size the clip is cut from. With
// `bare`, the part is the picture itself: it returns the PNG.
async function codeLines(
  c,
  name,
  first,
  last = first,
  {
    anchors = {},
    after = 0,
    include = [],
    extraRight = 0,
    annotate = null,
    bare = false,
    hover = null,
    view = IDE_SIZE,
  } = {},
) {
  const PAD = 8;
  const was = await c.evaluate(`(() => {
  const o = monaco.editor.EditorOption;
  const was = {
    padding: editor.getOption(o.padding),
    renderLineHighlight: editor.getOption(o.renderLineHighlight),
    occurrencesHighlight: editor.getOption(o.occurrencesHighlight),
    selectionHighlight: editor.getOption(o.selectionHighlight),
    matchBrackets: editor.getOption(o.matchBrackets),
  };
  editor.updateOptions({
    padding: { ...was.padding, top: ${PAD} },
    renderLineHighlight: "none",
    occurrencesHighlight: typeof was.occurrencesHighlight === "string" ? "off" : false,
    selectionHighlight: false,
    matchBrackets: "never",
  });
  // the margin left of the code (where a line that starts in the first column has its 16
  // pixels) in the colour of the code's own background
  const node = editor.getDomNode();
  const bg = getComputedStyle(node.querySelector(".monaco-editor-background") ?? node).backgroundColor;
  const s = document.createElement("style");
  s.id = "tbShotCodeMargin";
  s.textContent = ".monaco-editor .margin{background-color:" + bg + " !important}";
  document.head.appendChild(s);
  return was;
})()`);
  try {
    const lines = await waitFor(
      c,
      () =>
        c.evaluate(`(() => {
  const m = editor.getModel();
  if (!m) return null;
  const all = m.getLinesContent();
  const find = (from, text) => {
    const rest = all.slice(from - 1);
    const i = rest.findIndex((l) => l.trim() === text);
    const j = i >= 0 ? i : rest.findIndex((l) => l.includes(text));
    return j < 0 ? 0 : from + j;
  };
  const a = find(1, ${JSON.stringify(first)});
  const found = a && find(a, ${JSON.stringify(last)});
  if (!a || !found) return null;
  const b = Math.min(found + ${after}, m.getLineCount());
  const hide = [];
  if (a > 1) hide.push(new monaco.Range(1, 1, a - 1, 1));
  if (b < m.getLineCount()) hide.push(new monaco.Range(b + 1, 1, m.getLineCount(), 1));
  editor.setHiddenAreas(hide);
  editor.setPosition({ lineNumber: a, column: 1 });
  editor.setScrollTop(0);
  return { a, b };
})()`),
      { timeout: 10000, interval: 100 },
    );
    if (!lines) throw new Error(`the open file has no lines from "${first}" to "${last}"`);
    await frames(c);
    if (hover) {
      // the IDE's own hover, from a real mouse resting on `word` of the line `line`
      const at = await c.evaluate(`(() => {
  const m = editor.getModel();
  const n = m.getLinesContent().findIndex((l) => l.includes(${JSON.stringify(hover.line)})) + 1;
  return n ? { n, col: m.getLineContent(n).indexOf(${JSON.stringify(hover.word)}) + 1 + ${hover.offset ?? 0} } : null;
})()`);
      if (!at) throw new Error(`no line "${hover.line}" to hover on`);
      let shown = false;
      for (let attempt = 0; attempt < 3 && !shown; attempt++) {
        await restMouse(c, at.n, at.col);
        shown = await waitFor(c, async () => (await hoverText(c))?.includes(hover.text) && true, { timeout: 6000 });
      }
      if (!shown) throw new Error(`the hover on "${hover.word}" did not show`);
      // the hover is drawn in full once it has been still for a moment
      await sleep(600);
    }
    const clip = await c.evaluate(`(() => {
  const m = editor.getModel();
  const d = editor.getDomNode().getBoundingClientRect();
  const lh = editor.getOption(monaco.editor.EditorOption.lineHeight);
  const at = (lineNumber, column) => editor.getScrolledVisiblePosition({ lineNumber, column });
  let left = Infinity;
  let right = 0;
  for (let n = ${lines.a}; n <= ${lines.b}; n++) {
    const text = m.getLineContent(n);
    if (!text.trim()) continue;
    left = Math.min(left, at(n, text.search(/\\S/) + 1).left);
    right = Math.max(right, at(n, m.getLineMaxColumn(n)).left);
  }
  const top = at(${lines.a}, 1).top;
  const bottom = at(${lines.b}, 1).top + lh;
  const lay = editor.getLayoutInfo();
  let x0 = d.x + left - 16;
  let y0 = d.y + top - ${PAD};
  let x1 = d.x + right + 16 + ${extraRight};
  let y1 = d.y + bottom + ${PAD};
  if (x1 > d.x + (lay.minimap?.minimapLeft ?? lay.width)) return null;
  for (const item of ${JSON.stringify(include)}) {
    const css = typeof item === "string" ? item : item.css;
    for (const e of document.querySelectorAll(css)) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || e.classList.contains("hidden")) continue;
      // with { css, rows: true } only the rows it takes count: it is as wide as the editor
      if (typeof item === "string") {
        x0 = Math.min(x0, r.left - 16);
        x1 = Math.max(x1, r.right + 16);
      }
      y0 = Math.min(y0, r.top - ${PAD});
      y1 = Math.max(y1, r.bottom + ${PAD});
    }
  }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
})()`);
    if (!clip) throw new Error(`the lines "${first}" to "${last}" are wider than the editor shows`);
    const resolved = await resolveAnchors(c, anchors);
    let area = snapOut(clip, view.width, view.height);
    try {
      if (annotate) {
        const { box } = await annotateOver(c, annotate);
        if (box) area = snapOut(union(clip, box), view.width, view.height);
      }
      // a hover goes when the mouse is taken away, and the picture is of it
      const png = await capture(c, name, area, { away: hover ? null : () => parkMouse(c) });
      return bare ? png : { png, clip: area, anchors: resolved, column: 0 };
    } finally {
      if (annotate) await unannotate(c);
      if (hover) await mouseAway(c);
    }
  } finally {
    await c.evaluate(`(() => {
  editor.setHiddenAreas([]);
  editor.updateOptions(${JSON.stringify(was)});
  document.getElementById("tbShotCodeMargin")?.remove();
})()`);
  }
}

// A part of a composite: PROPERTIES, floating, for the control `control` of frmCustom, on the
// IDE's background: its EVENTS tab when `events`, the properties `expand` open (in that order)
// and Anchors and Columns otherwise closed, scrolled and sized as scrollProperties does with
// `category` and `upTo`. With `list`, the list of that property's select drawn open below it,
// the part as large as it needs. `anchors` are resolved in the part.
async function propertiesPart(c, name, control, { category, upTo, expand = [], events = false, list = null, anchors }) {
  await ccDesigner(c);
  await selectControl(c, control);
  const tab = (which) => `${PROPS} .toolbar${which}`;
  try {
    await floatPanel(c, "PROPERTIES", { width: 360, height: 700, top: 40 });
    if (events) {
      const t = await rectOf(c, tab("Events"));
      if (!t) throw new Error("PROPERTIES has no EVENTS tab");
      await clickAt(c, t.x + t.width / 2, t.y + t.height / 2);
      const shown = await waitFor(
        c,
        () => c.evaluate(`!!document.querySelector(${JSON.stringify(`${tab("Events")}.selected`)})`),
        {
          timeout: 3000,
          interval: 50,
        },
      );
      if (!shown) throw new Error("a click on EVENTS did not show the events");
      await parkMouse(c);
    } else {
      for (const p of ["Anchors", "Columns"]) {
        if (!expand.includes(p) && (await c.evaluate(`!!document.querySelector(${JSON.stringify(PROP_NAME(p))})`))) {
          await expandProperty(c, p, false);
        }
      }
      for (const p of expand) await expandProperty(c, p, true);
    }
    await scrollProperties(c, category, { upTo });
    const panel = await rectOf(c, PROPS);
    const ground = await c.evaluate("getComputedStyle(document.body).backgroundColor");
    try {
      const { box } = list
        ? await annotateOver(c, [{ type: "list", select: { css: PROP_VALUE(list) } }])
        : { box: null };
      const area = snapOut(box ? union(panel, box) : panel);
      const found = await resolveAnchors(c, anchors);
      const png = await capture(c, name, area, {
        away: () => parkMouse(c),
        keep: [PROPS, `#${LAYER_ID}`],
        solid: ground,
      });
      return { png, clip: area, anchors: found, column: 1 };
    } finally {
      await unannotate(c);
    }
  } finally {
    if (events) {
      const t = await rectOf(c, tab("Properties"));
      if (t) await clickAt(c, t.x + t.width / 2, t.y + t.height / 2);
      await parkMouse(c);
    }
    await unfloatPanel(c, "PROPERTIES");
  }
}

// A composite of the parts `parts(c)` makes, the code left and PROPERTIES right, with one
// arrow from the end of the code anchor `decl` to the row anchor `row`; the column of the
// code is placed so that the arrow slopes down to the row. `before` and `after` change the
// fixture in the page and put it back.
function ccShot(name, parts, { before = null, after = null } = {}) {
  return {
    out: `Tutorials/CustomControls/Images/${name}.png`,
    setup: "customcontrols",
    async take({ c }) {
      await resetUi(c);
      try {
        if (before) await before(c);
        // the parts are not the picture: capture keeps the first two captures that agree
        const { reference, prefer, ignore } = c.shot;
        Object.assign(c.shot, { reference: null, prefer: null, ignore: null });
        let made;
        try {
          made = await parts(c);
        } finally {
          Object.assign(c.shot, { reference, prefer, ignore });
        }
        try {
          const { box } = await composite(
            c,
            made,
            // to the left end of the row: a flat row's edge nearest the code is its top
            [
              {
                type: "arrow",
                from: { of: { ref: "decl" }, at: "right", dx: 10 },
                to: { of: { ref: "row" }, at: "left", dx: -4 },
              },
            ],
            { align: { from: "decl", to: "row", dy: CC_SLOPE } },
          );
          return await capture(c, name, snapOut(box), { away: () => parkMouse(c) });
        } finally {
          await uncomposite(c);
        }
      } finally {
        if (after) await after(c);
      }
    },
  };
}

// MyField's declaration in MyGrid.twin, with the initializer ` = 42` added at its end (in the
// page, as a person types it), or taken off again, and the designer's MyGrid1 then showing the
// value the class gives it, 42 or 0. An open designer takes a class's new defaults only when
// it opens the form again (it shows no RESYNC for them), so the form's tab is closed first.
const MYFIELD = "Public MyField As Long";
async function myFieldInitializer(c, on) {
  const closeForm = async () =>
    closeTabs(
      c,
      (await editorTabs(c)).map((t) => t.name).filter((n) => n !== CC_FORM),
      { discard: true },
    );
  await closeForm();
  await openFile(c, CC_FILE("MyGrid.twin"));
  const edited = await c.evaluate(`(() => {
  const m = editor.getModel();
  const n = m.getLinesContent().findIndex((l) => l.trim().startsWith(${JSON.stringify(MYFIELD)})) + 1;
  if (n < 1) return false;
  const text = m.getLineContent(n);
  const want = text.replace(/ = 42$/, "") + (${on} ? " = 42" : "");
  if (text !== want) editor.executeEdits("shoot_docs", [{ range: new monaco.Range(n, 1, n, text.length + 1), text: want }]);
  return true;
})()`);
  if (!edited) throw new Error(`MyGrid.twin has no line "${MYFIELD}"`);
  // the form opened again until the compiler has the class's new default: it is read as the
  // designer opens
  const want = on ? 42 : 0;
  for (let attempt = 1; ; attempt++) {
    await ccDesigner(c);
    const has = async () => (await designerValue(c, CC_GRID, "MyField")) === want;
    if (await waitFor(c, has, { timeout: 3000, interval: 100 })) break;
    if (attempt === 6) throw new Error(`the designer's ${CC_GRID} never had MyField ${want}`);
    await closeForm();
  }
}

// MyField's line and MyGrid1's whole property sheet to MyField.
const myFieldParts = (name, decl) => async (c) => [
  await codePart(c, `${name}-code`, "MyGrid.twin", MYFIELD, MYFIELD, { decl: { code: decl } }),
  await propertiesPart(c, `${name}-panel`, CC_GRID, {
    category: "DESIGN",
    upTo: "MyField",
    anchors: { row: { css: PROP_NAME("MyField") } },
  }),
];

const customControlsShots = [
  ccShot("ccMyFieldPropertySheet1a", myFieldParts("ccMyFieldPropertySheet1a", MYFIELD)),
  // the same with MyField's default 42, given in the page and taken off again
  ccShot("ccMyFieldPropertySheet1b", myFieldParts("ccMyFieldPropertySheet1b", `${MYFIELD} = 42`), {
    before: (c) => myFieldInitializer(c, true),
    after: (c) => myFieldInitializer(c, false),
  }),
  // the enumeration and the field of its type; the field's select with its list open
  ccShot("ccMyEnumFieldPropertySheet", async (c) => [
    await codePart(c, "ccMyEnumFieldPropertySheet-code", "MyGrid.twin", "Enum MyEnum", "Public MyEnumField As MyEnum", {
      decl: { code: "Public MyEnumField As MyEnum" },
    }),
    await propertiesPart(c, "ccMyEnumFieldPropertySheet-panel", CC_GRID, {
      category: "LAYOUT",
      upTo: "MyField",
      list: "MyEnumField",
      anchors: { row: { css: PROP_NAME("MyEnumField") } },
    }),
  ]),
  // the class with its ClassId, the field of its type, and the field open in PROPERTIES
  ccShot("ccMyFieldClass", async (c) => [
    await codePart(c, "ccMyFieldClass-class", "MyButton.twin", '[ClassId("B4E1D7A2', "End Class"),
    await codePart(c, "ccMyFieldClass-code", "MyButton.twin", "Public NormalState As", "Public NormalState As", {
      decl: { code: "Public NormalState As MyButtonState = New MyButtonState" },
    }),
    await propertiesPart(c, "ccMyFieldClass-panel", CC_BUTTON, {
      category: "LAYOUT",
      // a nested property's title is its path
      upTo: "NormalState.TextRendering",
      expand: ["NormalState", "NormalState.Corners", "NormalState.Corners.TopLeft"],
      anchors: { row: { css: PROP_NAME("NormalState") } },
    }),
  ]),
  // the class of the array's elements, the array, and the array open in PROPERTIES
  ccShot("ccMyFieldArray", async (c) => [
    await codePart(c, "ccMyFieldArray-class", "MyGrid.twin", '[ClassId("3F6B2C1A', "End Class"),
    await codePart(c, "ccMyFieldArray-code", "MyGrid.twin", "Public Columns() As", "Public Columns() As", {
      decl: { code: "Public Columns() As GridColumn" },
    }),
    await propertiesPart(c, "ccMyFieldArray-panel", CC_GRID, {
      category: "APPEARANCE",
      upTo: { text: "+ (add)" },
      expand: ["Columns", "Columns(0)"],
      anchors: { row: { css: PROP_NAME("Columns") } },
    }),
  ]),
  // the events, and the EVENTS tab that lists them
  ccShot("ccEvents", async (c) => [
    await codePart(c, "ccEvents-code", "MyButton.twin", "Class MyButton", "Event LostFocus()", {
      decl: { code: "Event Click()" },
    }),
    await propertiesPart(c, "ccEvents-panel", CC_BUTTON, {
      events: true,
      category: "GENERAL",
      upTo: { text: "LostFocus" },
      anchors: { row: { css: `${PROPS} .propertyName`, text: "Click" } },
    }),
  ]),
];

// ---- the CustomControls tutorial's code: attributes, the ClassId hint, the hover, a property
// pair and a form's JSON (setup customcontrols, a part of its own)

// MyGrid.twin with the editor showing only the lines `first` to `last` (see codeLines).
const grid = (name, first, last, options = {}) => ({
  out: `Tutorials/CustomControls/Images/${name}.png`,
  setup: "customcontrols",
  async take({ c }) {
    await resetUi(c);
    await openFile(c, CC_FILE("MyGrid.twin"));
    return codeLines(c, name, first, last, { bare: true, ...options });
  },
});

const GRID_CUSTOMCONTROL = '[CustomControl("/Miscellaneous/MyGrid.png")]';
const GRID_COMCREATABLE = "[COMCreatable(False)]";

// The ClassId attribute of GridColumn (the first line of MyGrid.twin) made `[ ClassId () ]`, as
// a person types it above a class: the compiler then offers to insert a GUID, as a line above it.
// The text is replaced in the page and put back.
const CLASSID_EMPTY = "[ ClassId () ]";
const classIdInsertShot = {
  out: "Tutorials/CustomControls/Images/ccClassIdInsert.png",
  setup: "customcontrols",
  async take({ c }) {
    await resetUi(c);
    await openFile(c, CC_FILE("MyGrid.twin"));
    const original = await editorText(c);
    try {
      await c.evaluate(`(() => {
  const m = editor.getModel();
  editor.executeEdits("shoot_docs", [{ range: new monaco.Range(1, 1, 1, m.getLineMaxColumn(1)), text: ${JSON.stringify(CLASSID_EMPTY)} }]);
  editor.focus();
  editor.setPosition({ lineNumber: 1, column: 12 });
  editor.setScrollTop(0);
})()`);
      // the hint and the squiggle under ClassId come from the compiler
      const hint = await waitFor(
        c,
        () =>
          c.evaluate(
            `document.querySelector(".codeLensWidgetText")?.textContent.includes("randomly generated GUID") && !!document.querySelector(".monaco-editor .squiggly-error")`,
          ),
        { timeout: 20000, interval: 200 },
      );
      if (!hint) throw new Error("the compiler offered no GUID for an empty ClassId");
      return await codeLines(c, "ccClassIdInsert", CLASSID_EMPTY, CLASSID_EMPTY, {
        bare: true,
        include: [{ css: ".codeLensWidget", rows: true }, ".codeLensWidgetText"],
      });
    } finally {
      await c.evaluate(`editor.getModel().setValue(${JSON.stringify(original)})`);
      await closeTabs(c, [], { discard: true });
    }
  },
};

const customControlsCodeShots = [
  grid("ccCustomControlAttribute", GRID_CUSTOMCONTROL, GRID_CUSTOMCONTROL),
  grid("ccClassIdAttribute", GRID_CUSTOMCONTROL, '[ClassId("8C2E5A47'),
  grid("ccCOMCreatable", GRID_CUSTOMCONTROL, "Class MyGrid", {
    annotate: [
      {
        type: "arrow",
        from: { of: { code: GRID_COMCREATABLE }, at: "right", dx: 130 },
        to: { code: GRID_COMCREATABLE },
      },
    ],
  }),
  grid("ccICustomControl", "Class MyGrid", "Implements CustomControls.ICustomControl", {
    hover: {
      line: "Implements CustomControls.ICustomControl",
      word: "ICustomControl",
      offset: 3,
      text: "interface ICustomControl",
    },
    include: [".monaco-hover"],
  }),
  classIdInsertShot,
  {
    // a property pair that repaints the control, in a class of its own
    out: "Tutorials/CustomControls/Images/ccMyFieldCustomProperty.png",
    setup: "customcontrols",
    async take({ c }) {
      await resetUi(c);
      await openFile(c, CC_FILE("MyGridProperty.twin"));
      return codeLines(c, "ccMyFieldCustomProperty", "Private _MyField", "ControlContext.Repaint", {
        bare: true,
        after: 1,
      });
    },
  },
  {
    // the JSON of a saved form, what Open with > JSON Preview on its row in the Project Explorer
    // opens (by its command: Open with is greyed out when no add-in is loaded): the lines
    // of MyGrid1's MyField and Name
    out: "Tutorials/CustomControls/Images/ccMyFieldJson1a.png",
    setup: "customcontrols",
    async take({ c }) {
      await resetUi(c);
      try {
        await peOpen(c, "Sources", true);
        await peSelect(c, "frmCustomJson.tbform");
        await command(c, "tbProjectExplorer_SelectedItemsViewAsJSON");
      } finally {
        await closeMenus(c);
      }
      const shown = await waitFor(
        c,
        async () =>
          (await editorTabs(c)).some((t) => t.name.startsWith("JSON:")) &&
          (await c.evaluate(`editor.getModel()?.getValue().includes('"MyField"') ?? false`)),
        { timeout: 10000, interval: 100 },
      );
      if (!shown) throw new Error("JSON Preview opened no JSON of the form");
      try {
        return await codeLines(c, "ccMyFieldJson1a", '"MyField"', '"Name": "MyGrid1"', { bare: true });
      } finally {
        await closeTabs(c);
      }
    },
  },
];

// ---- the editor alone: the code a page shows (setups code and sample9)

// The build select of the toolbar changed as a person does, and the compiler's answer awaited:
// the lines of the branch that is not compiled are greyed (the editor's excluded-code style).
async function buildConfiguration(c, value) {
  const greyed = (n) =>
    c.evaluate(`editor.getLineDecorations(${n}).some((d) => /ExcludedCode/.test(d.options.inlineClassName || ""))`);
  await c.evaluate(`(() => {
  const e = document.getElementById("buildConfigSelector");
  e.value = ${JSON.stringify(value)};
  e.dispatchEvent(new Event("change", { bubbles: true }));
})()`);
  // the Win64 branch (line 4) is greyed in win32 and the Else branch (line 7) in win64
  const moved = await waitFor(
    c,
    async () => (await greyed(4)) === (value === "win32") && (await greyed(7)) === (value === "win64"),
    { timeout: 20000, interval: 100 },
  );
  if (!moved) throw new Error(`the editor did not grey the branch that ${value} does not compile`);
  // the compiler restarts, and the DEBUG CONSOLE says so with the path of the project, which is
  // under the Windows user's folder: its Clear button empties it, once the line is in
  const restarted = async () => /restarting from/.test(await textOf(c));
  await waitFor(c, restarted, { timeout: 10000, interval: 100 });
  for (let i = 0; i < 5 && (await restarted()); i++) {
    const b = await rectOf(c, '[title="Clear Debug Console"]');
    if (!b) throw new Error("the DEBUG CONSOLE has no Clear button");
    await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
    await waitFor(c, async () => !(await restarted()), { timeout: 5000, interval: 50 });
  }
  await parkMouse(c);
  await frames(c);
}

// The toolbar's build select, the editor's tab and the first eleven lines of ConstantsDemo, in
// one clip, whichever build is chosen; win32 is put back after.
function constantsShot(out, name, build) {
  return {
    out,
    setup: "code",
    async take({ c }) {
      await resetUi(c);
      await closeTabs(c, ["ConstantsDemo.twin"]);
      await openFile(c, SAMPLE_FILE("Sources/ConstantsDemo.twin"), { line: 10, column: 1 });
      try {
        await buildConfiguration(c, build);
        const bar = await toolbarRect(c);
        const panel = await editorPanelRect(c);
        const bottom = await c.evaluate(`(() => {
  const p = editor.getScrolledVisiblePosition({ lineNumber: 11, column: 1 });
  return editor.getDomNode().getBoundingClientRect().y + p.top + p.height + 2;
})()`);
        const clip = { x: panel.x, y: bar.y, width: 700, height: bottom - bar.y };
        // The toolbar's four text-formatting buttons are enabled while the code editor has the
        // text focus (their commands' context, focusedTextEditorInput), and the picture shows
        // them disabled. The Clear click above takes the focus only when the restart's line
        // was there to clear, so the focus is taken here: J-3738 caught them enabled.
        await c.evaluate("document.activeElement?.blur()");
        const unfocused = await waitFor(
          c,
          () =>
            c.evaluate(
              `!editor.hasTextFocus() && [commentIcon, uncommentIcon, indentIcon, unindentIcon].every((e) => e.classList.contains("disabledCommand"))`,
            ),
          { timeout: 5000, interval: 50 },
        );
        if (!unfocused) throw new Error("the text-formatting buttons stayed enabled after the editor lost the focus");
        return await capture(c, name, snapOut(clip), { away: () => parkMouse(c) });
      } finally {
        await buildConfiguration(c, "win32");
      }
    },
  };
}

// The inline hints that show an enumeration's values are the IDE's, drawn on every line when
// IDE Options has Always show IDE Inline Code Hints ticked: ticked in the page, and put back.
const HINTS_OPTION = "codeHintsVisibility2";
const codeShots = [
  constantsShot("Reference/Images/oHpCiV1.png", "oHpCiV1", "win32"),
  constantsShot("Reference/Images/TYizrRW.png", "TYizrRW", "win64"),
  {
    out: "Reference/Images/flags-attribute.png",
    setup: "code",
    async take({ c }) {
      await resetUi(c);
      await openFile(c, SAMPLE_FILE("Sources/FlagsDemo.twin"));
      const hints = (on) => c.evaluate(`liveIDEOptions.${HINTS_OPTION} = ${on}; changedIdeOptions();`);
      try {
        await hints(true);
        const drawn = await waitFor(
          c,
          () =>
            c.evaluate(
              `[...document.querySelectorAll(".inlineDecoration")].some((e) => getComputedStyle(e, "::after").content.includes("1 << 3"))`,
            ),
          { timeout: 10000, interval: 100 },
        );
        if (!drawn) throw new Error("the editor drew no inline hints for the enumeration's values");
        return await codeLines(c, "flags-attribute", "[Flags]", "End Enum", { bare: true, extraRight: 190 });
      } finally {
        await hints(false);
      }
    },
  },
];

// Sample 9's WebView_Create handler, in a page wide enough for its longest comment line.
const sample9Shots = [
  {
    out: "Tutorials/WebView2/Images/tbWebView2CreateEvent.png",
    setup: "sample9",
    async take({ c }) {
      await resetUi(c);
      return atSize(c, 1500, IDE_SIZE.height, async () => {
        await openFile(c, "/NewProject/Sources/myMonacoControl.twin");
        return codeLines(c, "tbWebView2CreateEvent", "Private Sub WebView_Create()", "End Sub", {
          bare: true,
          view: { width: 1500, height: IDE_SIZE.height },
        });
      });
    },
  },
];

// ---- samples: IDE views (setups sample2 ... sample23, and sample9)
//
// A picture of each sample that is best shown inside the IDE, for the Samples tutorials: the
// sample opened from the install unchanged, nothing built (a build of 3, 4, 5 and 9 registers COM
// classes), and the lines that teach it as codeLines shows them, in one clip or several laid one
// over another (lib/shot-composite.mjs). 18 and 23 add the DEBUG CONSOLE of their run, 21 the
// message box it shows.

const SAMPLE_IDE_OUT = (id) => `Tutorials/Samples/Images/Sample_${id}.png`;
// each sample's project name, which is the first folder of its files' paths in the IDE
const SAMPLE_IDE_PROJECT = {
  2: "IPAddressesProject",
  3: "MyTestLibraryProject",
  4: "myToolWindowProject",
  5: "MyCOMAddin",
  7: "ExamplePackage",
  9: "NewProject",
  18: "tbLibDeflate",
  21: "tbServiceTest1",
  23: "InheritanceExample1",
};

function startSampleN(id) {
  return async (run) => {
    run.step = "open";
    say(run.name, `opening Sample ${id}`);
    return run.lane.open(run.lane.exportSample(`Sample ${id}`));
  };
}

// The prepared state of prepareSample, with the IDE's desktop (where a program run from the IDE
// shows its windows) and the run, which holds the work folder.
async function prepareSampleIde(run) {
  return { ...(await prepareSample(run)), run, ideDesktop: run.lane.desktop };
}

// One part of a sample's picture: the lines of `file` from the one holding `first` to the first
// after it holding `last`, and `after` lines more. `bare` makes it the picture itself.
async function samplePart(c, id, view, { file, first, last = first, after = 0 }, bare = false) {
  await openFile(c, `/${SAMPLE_IDE_PROJECT[id]}/Sources/${file}`);
  return codeLines(c, `Sample_${id}`, first, last, { after, view, bare });
}

// The parts `build(c)` makes laid one over another on the IDE's ground, 8 pixels apart, and
// captured as one picture. The parts are not the picture: capture keeps the first two captures
// that agree, so the reference is left out while they are made.
async function stackedParts(c, id, build) {
  const { reference, prefer, ignore } = c.shot;
  Object.assign(c.shot, { reference: null, prefer: null, ignore: null });
  let made;
  try {
    made = await build(c);
  } finally {
    Object.assign(c.shot, { reference, prefer, ignore });
  }
  try {
    const { box } = await composite(c, made, [], { gap: 8, margin: 0 });
    return await capture(c, `Sample_${id}`, snapOut(box), { away: () => parkMouse(c) });
  } finally {
    await uncomposite(c);
  }
}

// A picture of code alone: one part is the clip itself, several lie one over another. `width`
// and `height` are the page's, wide enough for the longest line and tall enough for the parts.
function sampleCodeShot(id, { width = 1700, height = 1000 } = {}, parts) {
  const view = { width, height };
  return {
    out: SAMPLE_IDE_OUT(id),
    setup: `sample${id}`,
    async take({ c }) {
      await resetUi(c);
      try {
        return await atSize(c, width, height, async () => {
          // the editor alone, as wide as the page: the docked panels would leave it too narrow
          await useLayout(c, SAMPLE_EDITOR_LAYOUT);
          if (parts.length === 1) return samplePart(c, id, view, parts[0], true);
          return stackedParts(c, id, async () => {
            const made = [];
            for (const p of parts) made.push(await samplePart(c, id, view, p));
            return made;
          });
        });
      } finally {
        await closeTabs(c, [], { discard: true });
        await defaultLayout(c);
      }
    },
  };
}

const WM_CLOSE = 0x10;

// The message box a program run from the IDE waits in, closed (WM_CLOSE: a box with one button,
// OK, takes it as OK) so that the program ends: Stop does not end a program that waits in its
// box. A sample's box only informs; nothing is installed or started by it.
async function closeRunBox(c, desktop) {
  const open = (await desktopWindows(desktop)).find((w) => w.depth === 0 && w.visible && w.class === "#32770");
  if (!open) return;
  await postWindowMessage(desktop, open.hwnd, WM_CLOSE);
  await waitFor(c, async () => !(await codeExecuting(c)), { timeout: 15000, interval: 200 });
}

const SAMPLE_EDITOR_LAYOUT = {
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    { id: "EDITOR", variableSize: true, size: "0%" },
  ],
};

// The toolbar's build select set to `value` as a person sets it, and the compiler's restart
// awaited; the console is emptied after, since its restart line names the work folder. Nothing
// happens when the select has the value already.
async function sampleBuildConfiguration(c, value) {
  const select = `document.getElementById("buildConfigSelector")`;
  if ((await c.evaluate(`${select}.value`)) === value) return;
  await c.evaluate(`(() => {
  const e = ${select};
  e.value = ${JSON.stringify(value)};
  e.dispatchEvent(new Event("change", { bubbles: true }));
})()`);
  if (
    !(await waitFor(c, async () => /restarting from/.test(await consoleText(c)), { timeout: 15000, interval: 100 }))
  ) {
    throw new Error(`the compiler did not restart for ${value}`);
  }
  await projectReady(c);
  await clearConsole(c);
}

// The DEBUG CONSOLE floated, its times set in the page, as a part of a stack.
async function sampleConsolePart(c, width, height, taken = null) {
  const box = await floatConsole(c, height, width);
  if (taken) await fixTimeTaken(c, taken);
  await frames(c);
  const clip = snapOut(box);
  const png = await capture(c, "Sample_console", clip, { away: () => parkMouse(c) });
  return { png, clip, anchors: {}, column: 0 };
}

// The code of `part` over the DEBUG CONSOLE once `ready(c)` says the run has printed what the
// picture shows. `run(c)` starts it. The run is ended and the layout put back after.
function sampleRunShot(id, part, { run, ready, width = 1700, height = 1000, console: size, taken = null }) {
  const view = { width, height };
  return {
    out: SAMPLE_IDE_OUT(id),
    setup: `sample${id}`,
    async take({ c, ideDesktop }) {
      await debugReset(c);
      try {
        return await atSize(c, width, height, async () => {
          await useLayout(c, CODELENS_LAYOUT);
          await openFile(c, `/${SAMPLE_IDE_PROJECT[id]}/Sources/${part.file}`);
          await clearConsole(c);
          try {
            await run(c);
          } catch (e) {
            throw new Error(`${e.message}; the console reads ${JSON.stringify(await consoleText(c))}`);
          }
          if (!(await waitFor(c, async () => ready(await consoleText(c)), { timeout: 60000, interval: 200 }))) {
            throw new Error(`the run of Sample ${id} printed ${JSON.stringify(await consoleText(c))}`);
          }
          return await stackedParts(c, id, async () => {
            // the console is as wide as the code, which is the clip of the part
            const code = await samplePart(c, id, view, part);
            return [code, await sampleConsolePart(c, Math.ceil(code.clip.width), size.height, taken)];
          });
        });
      } finally {
        await closeRunBox(c, ideDesktop);
        await unfloatPanel(c, "DEBUG CONSOLE");
        await debugReset(c);
      }
    },
  };
}

// ---- Sample 9 hosted in Access (setup sample9-access): the control on an Access form, its editor
// showing SELECT * FROM customers, as the page's "Hosting the control in Access" describes. It
// reuses scripts/vba_host_test.mjs's pieces: the win64 build and its registration
// (lib/sample-host.mjs), the form Access saved (test/vba-host/Sample9Form.txt), the module that
// loads it, waits for the control's events and sets the text (test/vba-host/Sample9.bas, held
// open by a hold.txt until a release.txt appears), and VbaSession, which runs Access on the
// setup's own private desktop. The build registers the control for the current user; the setup
// unregisters it before it ends and checks that the registry holds what it held before.

// Access's window, in pixels, set before the capture so that the picture has one size: wide enough
// for the navigation pane and the form, high enough for the form with its Read button
const SAMPLE9_WINDOW = [1440, 1400];

const SAMPLE9_FOLDER = (run) => path.join(run.work, "sample9");

async function startSample9Access(run) {
  run.step = "open";
  const access = findAccess64();
  if (!access) throw new Error("no 64-bit Access: the picture of Sample 9 hosted in Access needs it");
  run.accessDir = trustedFolder();
  // none of Sample 9's keys is there now (a template's NewProject.MyClass may be): the build adds them,
  // and the unregistration must take them away again
  run.registryBefore = sampleRegistry();
  if (/myMonacoControl|EAEAEAEA/i.test(run.registryBefore["64"] + run.registryBefore["32"])) {
    throw new Error("keys of Sample 9 are in HKCU before the build");
  }
  const tree = run.lane.exportSample("Sample 9");
  run.dataDir = path.join(tmpdir(), `tb-sample9-data-${process.pid}-${run.slot.slot}`);
  noteOffice(run, { kind: "remove", path: run.dataDir });
  noteOffice(
    run,
    { kind: "registration", pattern: regexOf(OURS), folders: officeFolders(run, run.dataDir) },
    run.registryBefore,
  );
  say(run.name, "building Sample 9 for win64 (registers it for the current user)");
  run.built = await buildSampleWin64({ tree, work: SAMPLE9_FOLDER(run), ide, dataDir: run.dataDir });
  return { dialogs: [] };
}

async function prepareSample9Access(run) {
  run.step = "shoot";
  return { c: run.c, run, desktop: run.lane.desktop };
}

// Before the setup's desktop goes back: Sample 9 unregistered, anything the unregistration
// removed that was there before put back, and the registry compared with what it was.
async function closingSample9Access(run) {
  let failure = null;
  try {
    if (run.built) {
      const code = await unregisterBuilt(run.built, run.hostDesktop);
      say(run.name, `regsvr32 /u exited ${code}`);
    }
  } catch (e) {
    failure = e;
  }
  rmSync(run.dataDir ?? "", { recursive: true, force: true });
  if (run.registryBefore) {
    let diff = registryDiff(run.registryBefore, sampleRegistry());
    if (diff.some((l) => l.includes(" - "))) {
      restoreRegistry(run.registryBefore);
      diff = registryDiff(run.registryBefore, sampleRegistry());
    }
    say(
      run.name,
      `registry keys of NewProject.* and {EAEAEAEA-...}, before against after: ${diff.length} lines differ`,
    );
    if (diff.length) failure ??= new Error(`the registry is not as it was: ${diff.join("; ")}`);
  }
  if (failure) throw failure;
}

const gitConfig = (key) => {
  const r = spawnSync("git", ["config", key], { encoding: "utf8", windowsHide: true });
  return r.status === 0 ? r.stdout.trim() : "";
};

// The picture of Access's form in Form view, with the parts of Access around it: from the navigation
// pane's top left, which is below the ribbon, to the status bar's bottom right. Never the title bar, the
// ribbon, the Quick Access Toolbar or the account area, which can show the signed-in Office account's
// initials, name and e-mail: the clip starts at the navigation pane's top, the row below the ribbon
// whether it is collapsed or not. The window is set to a fixed size first (test/vba-host/Sample9.bas),
// and refused if it is another, if a box is open or if the form shows a scroll bar. A text of any window
// of Access that holds the Windows user name, git's user.name or user.email refuses the picture, and so
// does a path in what the navigation pane lists or the status bar says (read by the module, since Access
// draws both itself).
async function sample9AccessPicture(ctx) {
  const { run, desktop } = ctx;
  const dir = SAMPLE9_FOLDER(run);
  const job = path.join(dir, "job");
  rmSync(job, { recursive: true, force: true });
  mkdirSync(job, { recursive: true });
  copyFileSync(path.join(REPO_ROOT, "test", "vba-host", "Sample9Form.txt"), path.join(job, "form-fixture.txt"));
  writeFileSync(path.join(job, "hold.txt"), SAMPLE9_WINDOW.join(" "));
  const database = path.join(run.accessDir, `Sample9Shot-${run.slot.slot}.accdb`);
  rmSync(database, { force: true });
  const module = readFileSync(path.join(REPO_ROOT, "test", "vba-host", "Sample9.bas"), "latin1");
  const session = new VbaSession({ desktop });
  const outFile = path.join(job, "out.txt");
  const lines = () => (existsSync(outFile) ? readFileSync(outFile, "latin1") : "");
  let picture;
  let result;
  const running = session.runDatabase(job, {
    mode: "new",
    database,
    modules: { "HostTest.bas": module },
    procedure: "RunTest",
    save: ["HostTest"],
    security: 2,
    timeoutMs: 240000,
    dismiss: /WebView2 Runtime Error/,
  });
  try {
    const held = await waitFor(
      null,
      async () => /^SHOT held/m.test(lines()) || /^RESULT .*FAIL|^RESULT error/m.test(lines()),
      { timeout: 200000, interval: 1000 },
    );
    if (!held || !/^SHOT held/m.test(lines())) throw new Error(`Access never held the form:\n${lines()}`);
    const text = lines();
    if (!/RESULT SetMonacoData\/GetMonacoData: PASS/.test(text)) throw new Error(`the editor was not set:\n${text}`);
    const windows = await desktopWindows(desktop, { children: true });
    const main = windows.find((w) => w.depth === 0 && w.visible && w.class === "OMain");
    if (!main) throw new Error("Access has no main window on the desktop");
    const mine = windows.filter((w) => w.pid === main.pid);
    const box = mine.find((w) => w.depth === 0 && w.visible && w.class === "#32770");
    if (box) throw new Error(`a box is open over the form: ${box.title}`);
    const find = (cls, title) => mine.find((w) => w.class === cls && (title === undefined || w.title === title));
    const nav = find("NetUINativeHWNDHost", "Navigation Pane Host");
    const tabs = find("NetUINativeHWNDHost", "ODocTabs");
    const status = find("MsoCommandBar", "Status Bar");
    const bar = find("NetUINativeHWNDHost", "RecNavHost");
    const form = find("OForm", "frmHostTest");
    const control = find("ThunderRT6UserControlDC");
    if (!nav || !tabs || !status || !bar || !form || !control) {
      throw new Error(
        "Access's window lacks the navigation pane, document tab, status bar, record bar, form or control",
      );
    }
    const [l, t, r, b] = main.rect;
    if (r - l !== SAMPLE9_WINDOW[0] || b - t !== SAMPLE9_WINDOW[1]) {
      throw new Error(`Access's window is ${r - l} by ${b - t}, not ${SAMPLE9_WINDOW.join(" by ")}`);
    }
    // the form is whole: the document area has no scroll bar showing
    const scrolling = mine.find((w) => w.class === "NUIScrollbar" && w.visible);
    if (scrolling) throw new Error(`the form does not fit the document area: its ${scrolling.title} scroll bar shows`);
    const name = "Sample 9 in Access";
    const file = path.join(job, "access.png");
    const { info, picture: whole } = await stableWindow(desktop, main.hwnd, name, file, 2);
    const words = [gitConfig("user.name"), gitConfig("user.email")].filter(Boolean);
    const all = [...info.texts, ...mine.map((w) => w.title)].join("\n").toLowerCase();
    for (const word of words) {
      if (all.includes(word.toLowerCase())) throw new Error("a window of Access holds git's user.name or user.email");
    }
    // what the navigation pane lists and the status bar says, as the module read them: a path in
    // either refuses the picture (a drive letter, a backslash or a slash)
    for (const key of ["nav", "status"]) {
      const m = new RegExp(`^SHOT ${key}: (.*)$`, "m").exec(text);
      if (!m)
        throw new Error(`the module did not report the ${key === "nav" ? "navigation pane" : "status bar"}'s text`);
      if (/[\\/]|[A-Za-z]:/.test(m[1])) throw new Error(`the ${key} text holds a path: ${m[1]}`);
      for (const word of words) {
        if (m[1].toLowerCase().includes(word.toLowerCase())) throw new Error(`the ${key} text holds ${word}`);
      }
    }
    // below the ribbon (its row, collapsed or not, is the dock above the navigation pane), from the
    // navigation pane's left edge to the window's right edge, down to the status bar's bottom
    const box2 = [nav.rect[0] - l, nav.rect[1] - t, status.rect[2] - l, status.rect[3] - t];
    picture = { picture: crop(whole, box2), dpi: info.dpi };
  } finally {
    writeFileSync(path.join(job, "release.txt"), "");
    try {
      result = await running;
    } finally {
      await session.close();
      rmSync(database, { force: true });
      rmSync(database.replace(/\.accdb$/, ".laccdb"), { force: true });
    }
  }
  const verdict = judge(result.lines);
  if (!verdict.passed || result.result !== "ran") {
    throw new Error(`the Access run did not pass (${result.result}): ${result.lines.join(" | ")}`);
  }
  return sampleShot(picture);
}

const sample9AccessShot = {
  out: SAMPLE_IDE_OUT(9),
  setup: "sample9-access",
  once: true,
  window: true,
  take: sample9AccessPicture,
};

// ---- Sample 5 loaded in Excel (setup sample5-excel; owner, 2026-12-08): the twinBASIC Test tab
// of the ribbon, the box its Hello World button shows, and Excel's COM Add-ins dialog listing the
// add-in. The sample, exported from the install unchanged, is built for win64, which registers it
// for the current user and writes its Addins keys under Excel's and Access's (its
// DllRegisterServer). Excel is started by automation on the setup's own private desktop
// (lib/office.mjs), loads the add-in as it starts, and is driven through UI Automation: the tab
// selected, the button pressed. The setup unregisters the sample before it ends, deletes what
// Excel itself wrote about the add-in (lib/sample-host.mjs, officeTraces), and fails unless
// HKCU\Software\Classes and every Office key that names the add-in are as they were.
//
// Never the title bar: it holds the signed-in account's name (MeControlWidget). The ribbon's
// picture starts at the row of tabs and ends before the first tab right of twinBASIC Test, which
// is another add-in's. The COM Add-ins dialog shows the selected add-in's Location, the path of
// the DLL Excel loaded (a path changed in the registry while Excel runs, or written with %TEMP%,
// is not what it shows): the DLL is loaded from a copy under %TEMP%, and the start of its path,
// through the Windows user name, is blurred in the picture (owner, 2026-12-08; lib/shot-blur.mjs).

const SAMPLE5_PROGID = "MyCOMAddin.MyCOMAddin";
const SAMPLE5_INPROC = "HKCU\\Software\\Classes\\CLSID\\{EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01}\\InprocServer32";
// The temp folder the Office setups copy a sample's DLL into: the user's own, so that the path
// the COM Add-ins and References dialogs show is the same in every run and its start, through the
// user name, is blurred. Under Drover the process's TEMP is its job's own (C:\lt\J-...), which
// changes from run to run and holds no user name, so the user's own is read (homeTemp).
const OFFICE_TEMP = process.env.DROVER_SPEC ? homeTemp() : (process.env.TEMP ?? tmpdir());
const SAMPLE5_COPY = path.join(OFFICE_TEMP, "tbshots", "MyCOMAddin", "Build");
// what Office keeps about the add-in: its Addins keys and the values Excel writes as it loads it
const SAMPLE5_TRACES = /MyCOMAddin/i;
// the whole of HKCU\Software\Classes but its Local Settings, which Windows writes at any time, and
// the .twinproj association, which an IDE of another setup can point at itself while this one
// runs and the harness puts back (lib/tb-registry.mjs, ASSOCIATION_KEYS)
const CLASSES_BUT_LOCAL =
  /^\[HKEY_CURRENT_USER\\Software\\Classes(?!\\Local Settings|\\\.twinproj(?:\\|\])|\\twinBASIC\.ProjectFile(?:\\|\]))/i;
const SAMPLE5_FOLDER = (run) => path.join(run.work, "sample5");

async function startSample5Excel(run) {
  run.step = "open";
  if (!findExcel64()) throw new Error("no 64-bit Excel: the pictures of Sample 5 loaded in Excel need it");
  run.officeBefore = officeTraces(SAMPLE5_TRACES);
  if ([...run.officeBefore].some((t) => /\\Addins\\MyCOMAddin\.MyCOMAddin$/i.test(t))) {
    throw new Error("Sample 5 is registered as an Office add-in before the build");
  }
  noteOffice(run, { kind: "traces", pattern: regexOf(SAMPLE5_TRACES), roots: null, before: [...run.officeBefore] });
  run.classesBefore = sampleRegistry(CLASSES_BUT_LOCAL);
  noteOffice(
    run,
    { kind: "registration", pattern: regexOf(CLASSES_BUT_LOCAL), folders: officeFolders(run, SAMPLE5_COPY) },
    run.classesBefore,
  );
  const tree = run.lane.exportSample("Sample 5");
  say(run.name, "building Sample 5 for win64 (registers it for the current user and for Excel and Access)");
  const work = SAMPLE5_FOLDER(run);
  mkdirSync(work, { recursive: true });
  run.built = await buildTree({ src: tree, work, ide, arch: "win64" });
  // the class loaded from a copy in a folder of a fixed name, so that the Location the COM Add-ins
  // dialog shows is the same in every run (the setup's work folder is numbered)
  run.location = path.join(SAMPLE5_COPY, path.basename(run.built));
  if (existsSync(SAMPLE5_COPY))
    throw new Error(`${SAMPLE5_COPY} is there already: another run's, or one not cleaned up`);
  noteOffice(run, { kind: "remove", path: SAMPLE5_COPY });
  mkdirSync(SAMPLE5_COPY, { recursive: true });
  run.copyDir = SAMPLE5_COPY;
  copyFileSync(run.built, run.location);
  setRegDefault(SAMPLE5_INPROC, run.location);
  return { dialogs: [] };
}

// The setups that register a sample for the current user and host it in an Office program
// (sample9-access, sample5-excel, sample4-access, sample3-excel) run one at a time: each checks the registry
// against what it was before its build, and a program one starts loads whatever add-in another
// has registered (an Access of sample4-access loaded Sample 5's COM add-in, which registers for
// Access too, when the two ran at once). `start` waits for the turn; the turn is given back in
// `end`, which always runs, after `closing` has put the registry back. When `start` failed after
// its build, `closing` (which runs only once `start` has returned) has not, and `end` runs it,
// with a desktop of its own, since the setup's has gone back by then (`run.hostDesktop`).
// building-ax, which registers a class of its own, takes the turn too.
let officeTurn = Promise.resolve();
async function takeOfficeTurn(run) {
  const previous = officeTurn;
  officeTurn = new Promise((resolve) => {
    run.releaseOffice = resolve;
  });
  await previous;
}

// What an Office setup changes, in the run's journal before each change (lib/shot-journal.mjs),
// so that a killed run's is put back by the next; dropped once its closing has put it all back.
// A registration is the run's when it names the setup's work folder (its build goes there), a temp
// folder or the tool's, which is in one.
function noteOffice(run, entry, side = undefined) {
  (run.journalIds ??= []).push(journal.note(entry, side));
}
const officeFolders = (run, ...more) => [...tempRoots(), run.work, TOOL_ROOT, ...more];
function officeDone(run) {
  for (const id of run.journalIds ?? []) journal.done(id);
  run.journalIds = [];
}

function officeHostSetup(start, prepare, closing) {
  return {
    noPage: true,
    async start(run) {
      await takeOfficeTurn(run);
      return start(run);
    },
    prepare,
    async closing(run) {
      run.hostDesktop = run.lane.desktop;
      run.hostClosed = true;
      await closing(run);
      officeDone(run);
    },
    async end(run) {
      try {
        if (!run.hostClosed && run.built) {
          run.hostDesktop = undefined;
          run.hostClosed = true;
          await closing(run);
          officeDone(run);
        } else if (!run.hostClosed) {
          // no build to unregister, but a failed build may have registered before it failed: what
          // the journal says is put back now, as the next run would
          for (const id of (run.journalIds ?? []).toReversed()) {
            try {
              const line = journal.undo(id);
              if (line) say(run.name, line);
            } catch (e) {
              complain(run.name, `not put back, left for the next run: ${e.message}`);
            }
          }
          run.journalIds = [];
        }
      } finally {
        run.releaseOffice?.();
      }
    },
  };
}

// The prepared state of the Office hosts' setups (sample5-excel, sample4-access, sample3-excel): the program is
// started by the first shot that needs it, on the setup's desktop. Office's windows are aware of
// the display's DPI, so no picture of them is scaled (systemDpi, sampleWindowPicture).
async function prepareOfficeHost(run) {
  run.step = "shoot";
  const signals = path.join(run.work, "signals");
  mkdirSync(signals, { recursive: true });
  return { c: run.c, run, desktop: run.lane.desktop, signals, systemDpi: 96 };
}

const VK_ESCAPE = 0x1b;
const WM_SYSKEYDOWN = 0x104;
const WM_SYSKEYUP = 0x105;
// a key's lParam: a repeat count of 1, and the context code (bit 29) that says Alt is down; a key
// up has the previous-state and transition bits (30, 31) as well
const ALT_DOWN = (1 << 29) | 1;
const KEY_UP_BITS = (1 << 30) | (1 << 31);
const main0 = (state) => state.main.hwnd;

// Excel with the add-in loaded and its tab selected, started for the first shot that needs it and
// kept for the others; the rectangles of the ribbon's parts.
async function sample5Excel(ctx) {
  const { run } = ctx;
  if (!run.excel) {
    run.excel = new OfficeSession({ desktop: ctx.desktop });
    say(run.name, "starting Excel");
    await run.excel.open("Excel", { addin: SAMPLE5_PROGID });
  }
  return run.excel.tab("twinBASIC Test", "Hello Group");
}

// Excel's main window on the setup's desktop.
async function sample5Window(ctx) {
  const windows = await desktopWindows(ctx.desktop);
  const main = windows.find((w) => w.depth === 0 && w.visible && w.class === "XLMAIN" && w.pid === ctx.run.excel.pid);
  if (!main) throw new Error("Excel has no main window on the desktop");
  return main;
}

// A window of Excel's that `find` picks among the visible top-level ones, once there is one.
const excelWindow = (ctx, what, find) =>
  sampleWait(ctx.desktop, ctx.run.excel.pid, what, (ws) => find(ws.filter((w) => w.depth === 0 && w.visible)));

// The ribbon with twinBASIC Test selected: from the row of tabs, below the title bar, to the
// bottom of the lower ribbon, and from the window's left edge to the next tab's left edge.
async function sample5RibbonPicture(ctx) {
  const parts = await sample5Excel(ctx);
  if (!parts.selected) throw new Error("the twinBASIC Test tab is not selected");
  const at = parts.tabs.findIndex((t) => t.name === "twinBASIC Test");
  const ours = parts.tabs[at];
  const next = parts.tabs.slice(at + 1).find((t) => t.rect && t.type === "ControlType.TabItem");
  const main = await sample5Window(ctx);
  // the tab has the focus once it is selected, and can have Excel's own ring round it, which no UI state
  // takes away: the focus goes to the window
  await activated(ctx.desktop, main.hwnd, "Sample 5 in Excel");
  const p = await sampleWindowPicture(ctx, main.hwnd, "Sample 5 in Excel", sampleFile(ctx, "5-ribbon"));
  // screen coordinates to the picture's: the window's rectangle, then its frame's
  const [ox, oy] = [main.rect[0] + p.frame[0], main.rect[1] + p.frame[1]];
  const top = parts.row[1];
  if (parts.account && top < parts.account[3]) throw new Error("the row of tabs starts above the account's name ends");
  const right = next ? next.rect[0] : ours.rect[2] + 24;
  const box = [Math.max(0, -ox), top - oy, right - ox, parts.lower[3] - oy];
  return sampleShot({ ...p, picture: crop(p.picture, box) });
}

// The box the Hello World button opens, closed again once it is taken.
async function sample5BoxPicture(ctx) {
  await sample5Excel(ctx);
  await ctx.run.excel.invoke("Hello World");
  const text = /^Hello world, from twinBASIC!/;
  const windows = await sampleWait(ctx.desktop, ctx.run.excel.pid, "the box of Hello World", (ws) =>
    messageBoxOf(ws, text) ? ws : null,
  );
  const box = messageBoxOf(windows, text);
  try {
    return await boxShot(ctx, box, "Sample 5's box", sampleFile(ctx, "5-box"));
  } finally {
    await postWindowMessage(ctx.desktop, box.hwnd, WM_CLOSE);
  }
}

// A key's default value set with reg, its arguments passed as such, never through a shell.
function setRegDefault(key, value, type = "REG_SZ") {
  const r = spawnSync("reg", ["add", key, "/ve", "/t", type, "/d", value, "/f", "/reg:64"], {
    windowsHide: true,
    stdio: "ignore",
  });
  if (r.status !== 0) throw new Error(`reg add of ${key} failed`);
}

// The faces the Location line is measured in, at every size from 7 to 10 points: the dialog
// draws in one of them, and which is no matter, as long as one draws the whole path as wide as
// the picture shows it. (Segoe UI at 9 points, Windows' message font, does not: 720 pixels at 144
// DPI where the dialog drew 627.)
const SDM_FACES = ["Segoe UI", "Tahoma", "Microsoft Sans Serif"];

// The rows and columns of the Location line in the picture of the COM Add-ins dialog: the first
// band of rows below the list (`below`) that holds dark pixels and is `minHeight` rows or more,
// and in it the value, the dark columns after the first gap of `gap` or more columns that
// follows the label. The `margin` columns at each side, where the window's frame is drawn dark
// in every row, are left out.
function locationLine(picture, below, gap, minHeight, margin) {
  const { width, height, rgba } = picture;
  const [left, right] = [margin, width - margin];
  const dark = (x, y) => {
    const i = (y * width + x) * 4;
    return rgba[i + 3] > 0 && rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114 < 110;
  };
  const rowDark = (y) => {
    for (let x = left; x < right; x++) if (dark(x, y)) return true;
    return false;
  };
  // the first band of dark rows as tall as a line of text: a border's line is thinner
  let top = Math.max(0, Math.ceil(below));
  let bottom = top;
  for (;;) {
    while (top < height && !rowDark(top)) top++;
    bottom = top;
    while (bottom < height && rowDark(bottom)) bottom++;
    if (top >= height || bottom - top >= minHeight) break;
    top = bottom;
  }
  if (top >= height) throw new Error("the COM Add-ins dialog shows no line below its list");
  const colDark = (x) => {
    for (let y = top; y < bottom; y++) if (dark(x, y)) return true;
    return false;
  };
  let x = left;
  while (x < right && !colDark(x)) x++;
  // past the label, to the first gap that wide
  let run = 0;
  for (; x < right && run < gap; x++) run = colDark(x) ? 0 : run + 1;
  while (x < right && !colDark(x)) x++;
  const start = x;
  let end = right - 1;
  while (end > start && !colDark(end)) end--;
  if (start >= right || end <= start) throw new Error("the Location line has no value after its label");
  return { top, bottom, start, end };
}

// Excel's COM Add-ins dialog as it opens, MyCOMAddin selected, its Location the path of the copy
// Excel loaded with the part through the user name blurred; Cancel closes it. The width GDI draws
// the whole path at must be the width of the value in the picture (within LOCATION_SLACK pixels),
// or the picture is refused: that is the proof that the line is the path and where it starts, so
// that the blur covers the user name; a selected add-in other than MyCOMAddin fails it too.
const LOCATION_SLACK = 3;

async function sample5ComAddinsPicture(ctx) {
  await sample5Excel(ctx);
  const { run } = ctx;
  let dialog = null;
  try {
    await run.excel.mso("ComAddInsDialog");
    dialog = await excelWindow(ctx, "the COM Add-ins dialog", (ws) =>
      ws.find((w) => w.class === "bosa_sdm_XL9" && w.title === "COM Add-ins"),
    );
    const p = await sampleWindowPicture(ctx, dialog.hwnd, "COM Add-ins", sampleFile(ctx, "5-comaddins"));
    const windows = await desktopWindows(ctx.desktop, { children: true });
    const list = childrenOf(windows, dialog.hwnd).find((w) => w.class === "ScrollBar");
    if (!list) throw new Error("the COM Add-ins dialog has no scroll bar beside its list");
    // the list's foot, from screen to the picture's rows: the window's top, then its frame's
    const oy = dialog.rect[1] + p.frame[1];
    const scale = p.dpi / 96;
    const line = locationLine(
      p.picture,
      list.rect[3] - oy,
      Math.round(10 * scale),
      Math.round(6 * scale),
      Math.round(4 * scale),
    );
    say(
      run.name,
      `  the Location line: rows ${line.top} to ${line.bottom}, its value from column ${line.start} to ${line.end}`,
    );
    const prefix = userPrefix(run.location, USER);
    const texts = prefix ? [run.location, prefix] : [run.location];
    // the em heights of 7 to 10 points at the dialog's DPI
    const pixels = [];
    for (let px = Math.floor((7 * p.dpi) / 72); px <= Math.ceil((10 * p.dpi) / 72); px++) pixels.push(px);
    const { fonts, dpi } = await run.excel.measure(dialog.hwnd, SDM_FACES, pixels, texts);
    if (dpi !== p.dpi) throw new Error(`the dialog's DPI is ${dpi} to GDI and ${p.dpi} to the capture`);
    const shown = line.end - line.start + 1;
    const fits = fonts.filter((f) => Math.abs(shown - f.widths[0]) <= LOCATION_SLACK);
    if (!fits.length) {
      const nearest = fonts.reduce((a, b) => (Math.abs(shown - b.widths[0]) < Math.abs(shown - a.widths[0]) ? b : a));
      throw new Error(
        `the Location line is ${shown} pixels wide, and no font measured draws the path that wide (nearest: ${nearest.face} at ${nearest.pixels} px, ${nearest.widths[0]}): it is not the path of the copy Excel loaded`,
      );
    }
    // the fonts that fit must agree on where the user name ends
    const ends = fits.map((f) => f.widths[1] ?? 0);
    if (Math.max(...ends) - Math.min(...ends) > LOCATION_SLACK) {
      throw new Error(
        `the fonts that draw the path ${shown} pixels wide put the user name's end ${ends.join(", ")} pixels in`,
      );
    }
    const font = fits.reduce((a, b) => (Math.abs(shown - b.widths[0]) < Math.abs(shown - a.widths[0]) ? b : a));
    say(
      run.name,
      `  the Location line, ${shown} pixels: ${font.face} at ${font.pixels} px draws the path ${font.widths[0]}`,
    );
    if (!prefix) return sampleShot(p);
    const pad = Math.round(3 * scale);
    blurRect(p.picture, [line.start - pad, line.top - pad, line.start + Math.max(...ends) + 1, line.bottom + pad]);
    say(run.name, `  the Location's first ${prefix.length} characters, through the user name, blurred`);
    return { ...sampleShot(p), blurred: true };
  } finally {
    if (dialog) await postWindowMessage(ctx.desktop, dialog.hwnd, WM_CLOSE);
  }
}

// Before the setup's desktop goes back: Excel quit, Sample 5 unregistered, what Excel wrote about
// the add-in deleted, and the registry compared with what it was.
async function closingSample5Excel(run) {
  let failure = null;
  try {
    // a program ended by force is started again by Office on the user's desktop (lib/office.mjs, 8)
    if (run.excel && (await run.excel.close()).forced)
      failure = new Error(
        "Excel did not quit and was ended by force: Office may have started it again on the user's desktop",
      );
  } catch (e) {
    failure = e;
  }
  try {
    if (run.built) say(run.name, `regsvr32 /u exited ${await unregisterBuilt(run.built, run.hostDesktop)}`);
  } catch (e) {
    failure ??= e;
  }
  if (run.copyDir) {
    rmSync(run.copyDir, { recursive: true, force: true });
    // and the folders above it that the setup made, tbshots\MyCOMAddin, once they are empty
    const temp = OFFICE_TEMP;
    for (
      let dir = path.dirname(run.copyDir);
      dir.length > temp.length && dir.startsWith(temp);
      dir = path.dirname(dir)
    ) {
      try {
        rmdirSync(dir);
      } catch {
        break;
      }
    }
  }
  if (run.officeBefore) {
    const removed = removeNewTraces(SAMPLE5_TRACES, run.officeBefore);
    say(run.name, `Office's own entries about the add-in, deleted: ${removed.length ? removed.join("; ") : "none"}`);
    const now = officeTraces(SAMPLE5_TRACES);
    const lost = [...run.officeBefore].filter((t) => !now.has(t));
    const left = [...now].filter((t) => !run.officeBefore.has(t));
    if (lost.length || left.length) {
      failure ??= new Error(
        `Office's keys about the add-in are not as they were: lost ${lost.join("; ")}; left ${left.join("; ")}`,
      );
    }
  }
  if (run.classesBefore) {
    const diff = registryDiff(run.classesBefore, sampleRegistry(CLASSES_BUT_LOCAL));
    say(run.name, `HKCU\\Software\\Classes, before against after: ${diff.length} lines differ`);
    if (diff.length) failure ??= new Error(`HKCU\\Software\\Classes is not as it was: ${diff.slice(0, 20).join("; ")}`);
  }
  if (failure) throw failure;
}

const sample5ExcelShots = [
  ["Ribbon", sample5RibbonPicture],
  ["MessageBox", sample5BoxPicture],
  ["COMAddins", sample5ComAddinsPicture],
].map(([name, take]) => ({
  out: `Tutorials/Samples/Images/Sample_5_${name}.png`,
  setup: "sample5-excel",
  once: true,
  window: true,
  take,
}));

// ---- Sample 4 loaded in Access's VBA editor (setup sample4-access; owner, 2026-12-08): the
// editor with the add-in's tool window docked, and its Add-Ins menu open on the item the add-in
// adds. The sample, exported from the install unchanged, is built for win64, which registers it
// for the current user and as an add-in of the VBA editor (Addins64, its DllRegisterServer).
// Access is started by automation on the setup's own private desktop with a new database,
// Database1, in the run's folder, and its editor shown, which loads the add-in (lib/office.mjs).
//
// What a run changes, and how each is put back:
// - the editor's own settings, HKCU\Software\Microsoft\VBA (its window's place, and the docking
//   of every tool window, in 7.1\Common's Dock): the key is put back as it was exported before
//   (restoreKey), since they are the user's;
// - the add-in's own settings, SaveSetting's VB and VBA Program Settings\myToolWindowProject, and
//   its Addins64 key: deleted (removeNewTraces), the second by its unregistration too;
// - HKCU\Software\Classes: the unregistration removes the sample's keys, and also a
//   myToolWindowProject.myToolWindow key an earlier registration of the sample left (measured on
//   this machine, 2026-12-08), which is written back (restoreLostBlocks).
// Access's own caches (Office\16.0\Access\DocumentTemplateCache) are its own, as Excel's are.

const SAMPLE4_PROGID = "myToolWindowProject.myAddIn";
const SAMPLE4_WINDOW = "myToolWindow - twinBASIC";
const SAMPLE4_TRACES = /myToolWindowProject/i;
const SAMPLE4_ROOTS = [
  "HKCU\\Software\\Microsoft\\VBA",
  "HKCU\\Software\\VB and VBA Program Settings",
  "HKCU\\Software\\Microsoft\\Office",
];
const VBA_SETTINGS = "HKCU\\Software\\Microsoft\\VBA";
// the editor's window, in pixels at the desktop's 150%: the code area, the Project and Properties
// windows and the docked tool window side by side
const SAMPLE4_VBE = [1500, 1000];
const SAMPLE4_FOLDER = (run) => path.join(run.work, "sample4");

async function startSample4Access(run) {
  run.step = "open";
  if (!findAccess64()) throw new Error("no 64-bit Access: the pictures of Sample 4 loaded in its VBA editor need it");
  run.officeBefore = officeTraces(SAMPLE4_TRACES, SAMPLE4_ROOTS);
  if ([...run.officeBefore].some((t) => /\\Addins64\\myToolWindowProject\.myAddIn$/i.test(t))) {
    throw new Error("Sample 4 is registered as a VBA editor add-in before the build");
  }
  noteOffice(run, {
    kind: "traces",
    pattern: regexOf(SAMPLE4_TRACES),
    roots: SAMPLE4_ROOTS,
    before: [...run.officeBefore],
  });
  run.vbaBefore = keySnapshot(VBA_SETTINGS);
  noteOffice(run, { kind: "key", key: VBA_SETTINGS, what: "the VBA editor's settings" }, run.vbaBefore);
  run.classesBefore = sampleRegistry(CLASSES_BUT_LOCAL);
  noteOffice(
    run,
    { kind: "registration", pattern: regexOf(CLASSES_BUT_LOCAL), folders: officeFolders(run) },
    run.classesBefore,
  );
  const tree = run.lane.exportSample("Sample 4");
  editSample4(tree);
  say(run.name, "building Sample 4 for win64 (registers it for the current user and for the VBA editor)");
  const work = SAMPLE4_FOLDER(run);
  mkdirSync(work, { recursive: true });
  run.built = await buildTree({ src: tree, work, ide, arch: "win64" });
  return { dialogs: [] };
}

// Access with Database1 open and its editor showing the add-in's tool window, started for the
// first shot that needs it and kept for the other.
async function sample4Editor(ctx) {
  const { run } = ctx;
  if (!run.access) {
    run.access = new OfficeSession({ desktop: ctx.desktop });
    say(run.name, "starting Access");
    const database = path.join(SAMPLE4_FOLDER(run), "Database1.accdb");
    rmSync(database, { force: true });
    await run.access.open("Access", { database });
    const [width, height] = SAMPLE4_VBE;
    run.editor = await run.access.vbe({ addin: SAMPLE4_PROGID, window: SAMPLE4_WINDOW, width, height, dock: true });
    say(run.name, `  the editor: add-in connected ${run.editor.connected}, its window docked ${run.editor.docked}`);
  }
  return run.editor;
}

// The editor's windows on the setup's desktop: its main window, and the tool window when it floats.
async function sample4Windows(ctx) {
  const windows = await desktopWindows(ctx.desktop, { children: true });
  const main = windows.find((w) => w.hwnd === ctx.run.editor.hwnd);
  if (!main) throw new Error("the VBA editor has no window on the desktop");
  const floating = windows.find(
    (w) => w.depth === 0 && w.visible && w.class === "VBFloatingPalette" && w.title === SAMPLE4_WINDOW,
  );
  return { windows, main, floating };
}

// The tool window's "Active Project: Database1" is set by the add-in's timer (myToolWindow.twin,
// Timer1), whose first tick comes a second after the window opens: its label is blank till then, and
// two captures 200 ms apart (STABLE_GAP) took it blank (2026-12-21). The setup's copy of the sample
// is changed, for its pictures only (owner, 2026-12-21): the timer's first tick comes after 10 ms,
// and the tick that fills the label puts the interval back to the sample's 1000 ms. Each text it
// replaces must be there once, so that a sample changed in a later build fails the setup rather than
// being pictured unchanged.
const SAMPLE4_EDITS = [
  ["myToolWindow.tbcontrol", '"Interval": 1000,', '"Interval": 10,'],
  [
    "myToolWindow.twin",
    'Me.lblActiveProject.Caption = "Active Project: " & myAddIn.GetVBE().ActiveVBProject.Name',
    'Me.lblActiveProject.Caption = "Active Project: " & myAddIn.GetVBE().ActiveVBProject.Name: Timer1.Interval = 1000',
  ],
];
function editSample4(tree) {
  for (const [name, was, now] of SAMPLE4_EDITS) {
    const file = path.join(tree, "Sources", name);
    const text = readFileSync(file, "utf8");
    const found = text.split(was).length - 1;
    if (found !== 1)
      throw new Error(`Sample 4's ${name} holds ${found} of ${JSON.stringify(was)}, where one was expected`);
    writeFileSync(file, text.replace(was, now));
  }
}

// The editor, its tool window docked.
async function sample4EditorPicture(ctx) {
  const editor = await sample4Editor(ctx);
  const { main, floating } = await sample4Windows(ctx);
  if (!editor.docked || floating) throw new Error("the add-in's tool window is not docked in the editor");
  return sampleShot(await sampleWindowPicture(ctx, main.hwnd, "Sample 4's editor", sampleFile(ctx, "4-editor")));
}

// Parts captured from the screen laid where they are on it, in `box` ([left, top, right, bottom]
// on the screen), each `{picture, left, top}` drawn over the ones before it, on a transparent
// ground.
function onScreen(parts, box) {
  const [l, t, r, b] = box;
  const width = r - l;
  const height = b - t;
  const rgba = Buffer.alloc(width * height * 4);
  const carets = [];
  for (const { picture: p, left, top } of parts) {
    carets.push(...movedCarets(p.carets, left - l, top - t, width, height));
    for (let y = 0; y < p.height; y++) {
      const ty = top + y - t;
      if (ty < 0 || ty >= height) continue;
      const x0 = Math.max(0, l - left);
      const x1 = Math.min(p.width, r - left);
      if (x1 <= x0) continue;
      rgba.set(p.rgba.subarray((y * p.width + x0) * 4, (y * p.width + x1) * 4), (ty * width + (left + x0 - l)) * 4);
    }
  }
  return { width, height, rgba, carets };
}

// The editor's Add-Ins menu open, over the editor, the add-in's item highlighted: from the menu
// bar's top left to the menu's bottom right, with a margin. The menu is a window of its own
// (MsoCommandBarPopup), so the editor and the menu are each captured (neither made active, which
// would close the menu) and laid where they are; Escape closes the menu.
async function sample4MenuPicture(ctx) {
  await sample4Editor(ctx);
  const { run } = ctx;
  const first = await sample4Windows(ctx);
  const before = new Set(first.windows.filter((w) => w.depth === 0).map((w) => w.hwnd));
  const menuBar = childrenOf(first.windows, first.main.hwnd).find(
    (w) => w.class === "MsoCommandBar" && w.title === "Menu Bar",
  );
  if (!menuBar) throw new Error("the VBA editor has no menu bar");
  // the menu's window; its shadow is three windows of their own (MsoCommandBarShadow), left out
  const opened = (ws) =>
    ws.find(
      (w) =>
        w.depth === 0 &&
        w.visible &&
        w.class === "MsoCommandBarPopup" &&
        w.title === "Add-Ins" &&
        !before.has(w.hwnd) &&
        w.rect[3] > w.rect[1],
    );
  // the menu bar's items are no elements UI Automation sees: the menu is opened from the keyboard,
  // Alt and the letter of Add-Ins, as a keyboard user opens it
  await postWindowMessage(ctx.desktop, main0(first), WM_SYSCOMMAND, SC_KEYMENU, "a".charCodeAt(0));
  let popup = null;
  try {
    popup = await sampleWait(ctx.desktop, run.access.pid, "the Add-Ins menu (SC_KEYMENU)", opened, 5000);
  } catch {
    say(run.name, "  SC_KEYMENU opened no menu: Alt+A posted");
    await postWindowMessage(ctx.desktop, main0(first), WM_SYSKEYDOWN, "A".charCodeAt(0), ALT_DOWN);
    await postWindowMessage(ctx.desktop, main0(first), WM_SYSKEYUP, "A".charCodeAt(0), ALT_DOWN | KEY_UP_BITS);
    popup = await sampleWait(ctx.desktop, run.access.pid, "the Add-Ins menu (Alt+A)", opened, 5000);
  }
  try {
    const { windows, main } = await sample4Windows(ctx);
    const bar = childrenOf(windows, main.hwnd).find((w) => w.class === "MsoCommandBar" && w.title === "Menu Bar");
    if (!bar) throw new Error("the VBA editor has no menu bar");
    const shot = async (w, id) => {
      const { info, picture } = await stableWindow(ctx.desktop, w.hwnd, `Sample 4 ${id}`, sampleFile(ctx, `4-${id}`));
      const [fl, ft, fr, fb] = info.frame;
      return { picture: crop(picture, [fl, ft, fr, fb]), left: w.rect[0] + fl, top: w.rect[1] + ft, dpi: info.dpi };
    };
    const editor = await shot(main, "menu-editor");
    // the add-in's item highlighted, the second: the keyboard's Down from the first, which the
    // menu highlights as it opens, read by the menu's loop from the editor's queue; the capture
    // waits for the menu to change
    const opening = await shot(popup, "menu-opening");
    await postWindowMessage(ctx.desktop, main.hwnd, WM_KEYDOWN, VK_DOWN, 0);
    let menu = opening;
    const moved = await waitFor(
      null,
      async () => {
        menu = await shot(popup, "menu");
        return !menu.picture.rgba.equals(opening.picture.rgba);
      },
      { timeout: 10000, interval: 250 },
    );
    if (!moved) throw new Error("the Add-Ins menu's highlight did not move to the add-in's item");
    const pad = Math.round(12 * (menu.dpi / 96));
    const box = [
      bar.rect[0],
      bar.rect[1],
      Math.min(main.rect[2], menu.left + menu.picture.width + pad),
      Math.min(main.rect[3], menu.top + menu.picture.height + pad),
    ];
    return sampleShot({ picture: onScreen([editor, menu], box), dpi: menu.dpi });
  } finally {
    await postWindowMessage(ctx.desktop, popup.hwnd, WM_KEYDOWN, VK_ESCAPE, 0);
  }
}

// Before the setup's desktop goes back: Access quit, Sample 4 unregistered, and the registry put
// back and compared with what it was (above).
async function closingSample4Access(run) {
  let failure = null;
  try {
    // a program ended by force may be started again by Office on the user's desktop (lib/office.mjs, 8)
    if (run.access && (await run.access.close()).forced)
      failure = new Error(
        "Access did not quit and was ended by force: Office may have started it again on the user's desktop",
      );
  } catch (e) {
    failure = e;
  }
  try {
    if (run.built) say(run.name, `regsvr32 /u exited ${await unregisterBuilt(run.built, run.hostDesktop)}`);
  } catch (e) {
    failure ??= e;
  }
  try {
    if (run.vbaBefore !== undefined)
      say(run.name, `the VBA editor's settings ${restoreKey(VBA_SETTINGS, run.vbaBefore) ? "put back" : "unchanged"}`);
  } catch (e) {
    failure ??= e;
  }
  if (run.officeBefore) {
    const removed = removeNewTraces(SAMPLE4_TRACES, run.officeBefore, SAMPLE4_ROOTS);
    say(run.name, `the add-in's own entries, deleted: ${removed.length ? removed.join("; ") : "none"}`);
    const now = officeTraces(SAMPLE4_TRACES, SAMPLE4_ROOTS);
    const lost = [...run.officeBefore].filter((t) => !now.has(t));
    const left = [...now].filter((t) => !run.officeBefore.has(t));
    if (lost.length || left.length) {
      failure ??= new Error(
        `the keys that name the add-in are not as they were: lost ${lost.join("; ")}; left ${left.join("; ")}`,
      );
    }
  }
  if (run.classesBefore) {
    const restored = restoreLostBlocks(run.classesBefore, sampleRegistry(CLASSES_BUT_LOCAL));
    if (restored.length) say(run.name, `HKCU\\Software\\Classes, written back: ${restored.join("; ")}`);
    const diff = registryDiff(run.classesBefore, sampleRegistry(CLASSES_BUT_LOCAL));
    say(run.name, `HKCU\\Software\\Classes, before against after: ${diff.length} lines differ`);
    if (diff.length) failure ??= new Error(`HKCU\\Software\\Classes is not as it was: ${diff.slice(0, 20).join("; ")}`);
  }
  if (failure) throw failure;
}

const sample4AccessShots = [
  ["Editor", sample4EditorPicture],
  ["AddInsMenu", sample4MenuPicture],
].map(([name, take]) => ({
  out: `Tutorials/Samples/Images/Sample_4_${name}.png`,
  setup: "sample4-access",
  once: true,
  window: true,
  take,
}));

// ---- Sample 3 called from Excel's VBA (setup sample3-excel; owner, 2026-12-08): the VBA
// editor's References dialog with the library ticked and selected, the box TestMyLibrary shows,
// and the Object Browser on the library's class. The sample, exported from the install unchanged,
// is built for win64, which registers its class and its type library for the current user; the
// DLL is then loaded from a copy at a fixed path under %TEMP% (both registrations pointed at it),
// so that the Location the References dialog shows is the same in every run, and the start of
// that path, through the Windows user name, is blurred (owner, as Sample 5's COM Add-ins dialog).
//
// Excel adds a reference or imports a module by automation only with "Trust access to the VBA
// project object model" on (AccessVBOM; lib/vba.mjs, 2). The owner chose (2026-12-08) to switch
// it on for the run: the whole of Excel's Security key is exported before and put back exactly as
// it was (restoreKey), as the VBA editor's own settings are.

const SAMPLE3_CLSID = "{EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01}";
const SAMPLE3_COPY = path.join(OFFICE_TEMP, "tbshots", "MyTestLibrary", "Build");
const SAMPLE3_TRACES = /MyTestLibrary/i;
const SC_MAXIMIZE = 0xf030;
const SAMPLE3_FOLDER = (run) => path.join(run.work, "sample3");
const EXCEL_SECURITY = "HKCU\\Software\\Microsoft\\Office\\16.0\\Excel\\Security";
// the editor's window, in pixels at the desktop's 150%
const SAMPLE3_VBE = [1500, 1000];
// the module the page's section "Calling the class from VBA" shows, early bound
const SAMPLE3_MODULE = [
  'Attribute VB_Name = "Module1"',
  "Sub TestMyLibrary()",
  "    Dim testObject As New MyTestLibrary",
  "    MsgBox testObject.MultiplyByTen(123456)",
  "End Sub",
  "",
].join("\r\n");

// Whether `key` is there, by reg, its arguments passed as such.
const regExists = (key) =>
  spawnSync("reg", ["query", key, "/reg:64"], { windowsHide: true, stdio: "ignore" }).status === 0;

// The type library the build registered: the one TypeLib\{guid}\<version>\0\win64 key whose path
// is the DLL `built` (the class's key names no type library). Its GUID, its version, and the key.
function sample3TypeLib(built) {
  const text = sampleRegistry(/^\[HKEY_CURRENT_USER\\Software\\Classes\\TypeLib\\/i)["64"];
  const found = [];
  for (const block of text.split(/\r?\n\r?\n/)) {
    const [head, ...values] = block.split(/\r?\n/);
    const key =
      /^\[HKEY_CURRENT_USER\\Software\\Classes\\TypeLib\\(\{[^}]+\})\\([0-9a-f]+)\.([0-9a-f]+)\\0\\win64\]$/i.exec(
        head,
      );
    if (!key) continue;
    const value = values.find((v) => v.startsWith("@="));
    if (value && JSON.parse(value.slice(2)).toLowerCase() === built.toLowerCase())
      found.push({ guid: key[1], major: parseInt(key[2], 16), minor: parseInt(key[3], 16), win64: head.slice(1, -1) });
  }
  if (found.length !== 1) throw new Error(`${found.length} type libraries are registered at ${built}, not one`);
  return found[0];
}

async function startSample3Excel(run) {
  run.step = "open";
  if (!findExcel64()) throw new Error("no 64-bit Excel: the pictures of Sample 3 called from Excel need it");
  run.officeBefore = officeTraces(SAMPLE3_TRACES);
  noteOffice(run, { kind: "traces", pattern: regexOf(SAMPLE3_TRACES), roots: null, before: [...run.officeBefore] });
  run.classesBefore = sampleRegistry(CLASSES_BUT_LOCAL);
  noteOffice(
    run,
    { kind: "registration", pattern: regexOf(CLASSES_BUT_LOCAL), folders: officeFolders(run, SAMPLE3_COPY) },
    run.classesBefore,
  );
  // the class itself, not its ProgID: an earlier registration left the key
  // MyTestLibraryProject.MyTestLibrary on this machine (2026-12-08), which restoreLostBlocks writes
  // back if the unregistration removes it. Sample 5 has the same CLSID, and the setups take turns.
  if (regExists(`HKCU\\Software\\Classes\\CLSID\\${SAMPLE3_CLSID}`))
    throw new Error(`the class ${SAMPLE3_CLSID} is registered before the build`);
  if (existsSync(SAMPLE3_COPY))
    throw new Error(`${SAMPLE3_COPY} is there already: another run's, or one not cleaned up`);
  run.vbaBefore = keySnapshot(VBA_SETTINGS);
  noteOffice(run, { kind: "key", key: VBA_SETTINGS, what: "the VBA editor's settings" }, run.vbaBefore);
  run.securityBefore = keySnapshot(EXCEL_SECURITY);
  noteOffice(run, { kind: "key", key: EXCEL_SECURITY, what: "Excel's Security key (AccessVBOM)" }, run.securityBefore);
  noteOffice(run, { kind: "remove", path: SAMPLE3_COPY });
  const tree = run.lane.exportSample("Sample 3");
  say(run.name, "building Sample 3 for win64 (registers its class and type library for the current user)");
  const work = SAMPLE3_FOLDER(run);
  mkdirSync(work, { recursive: true });
  run.built = await buildTree({ src: tree, work, ide, arch: "win64" });
  // the DLL loaded from a copy in a folder of a fixed name, so that the Location the References
  // dialog shows is the same in every run (the setup's work folder is numbered)
  run.location = path.join(SAMPLE3_COPY, path.basename(run.built));
  mkdirSync(SAMPLE3_COPY, { recursive: true });
  run.copyDir = SAMPLE3_COPY;
  copyFileSync(run.built, run.location);
  run.typeLib = sample3TypeLib(run.built);
  setRegDefault(`HKCU\\Software\\Classes\\CLSID\\${SAMPLE3_CLSID}\\InprocServer32`, run.location);
  setRegDefault(run.typeLib.win64, run.location);
  return { dialogs: [] };
}

// Excel with a new workbook whose VBA project references the library and holds Module1, and the
// VBA editor shown; started for the first shot that needs it and kept for the others.
async function sample3Excel(ctx) {
  const { run } = ctx;
  if (!run.excel) {
    // AccessVBOM on, for this run only: put back in closingSample3Excel
    const r = spawnSync(
      "reg",
      ["add", EXCEL_SECURITY, "/v", "AccessVBOM", "/t", "REG_DWORD", "/d", "1", "/f", "/reg:64"],
      { windowsHide: true, stdio: "ignore" },
    );
    if (r.status !== 0) throw new Error("reg add of AccessVBOM failed");
    run.excel = new OfficeSession({ desktop: ctx.desktop });
    say(run.name, "starting Excel");
    await run.excel.open("Excel");
    const module = path.join(SAMPLE3_FOLDER(run), "Module1.bas");
    writeFileSync(module, SAMPLE3_MODULE);
    const { guid, major, minor } = run.typeLib;
    const project = await run.excel.project({ references: [{ guid, major, minor }], modules: [module] });
    const added = project.added[0];
    say(
      run.name,
      `  the reference: ${added.name}, "${added.description}", ${added.path === run.location ? "the copy" : added.path}`,
    );
    if (added.path.toLowerCase() !== run.location.toLowerCase())
      throw new Error("the reference is not to the copy of the DLL");
    const [width, height] = SAMPLE3_VBE;
    run.editor = await run.excel.vbe({ width, height });
  }
  return run.editor;
}

// The ink of a picture inside `box` ([left, top, right, bottom)): the first and last columns
// that hold a dark pixel (text drawn black on the dialog's grey), or null.
function inkColumns(picture, [l, t, r, b]) {
  const { width, rgba } = picture;
  const dark = (x) => {
    for (let y = t; y < b; y++) {
      const i = (y * width + x) * 4;
      if (rgba[i + 3] > 0 && rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114 < 110) return true;
    }
    return false;
  };
  let start = l;
  while (start < r && !dark(start)) start++;
  if (start >= r) return null;
  let end = r - 1;
  while (end > start && !dark(end)) end--;
  return { start, end };
}

// The References dialog as Tools > References opens it, the library ticked and selected, its
// Location the path of the copy with the part through the user name blurred; Cancel closes it.
// The Location is a Static window, so its text is the path itself and the font it draws in is its
// own (WM_GETFONT): the blur's width is the width GDI gives the path's start in that font. That
// the label draws the path from its left edge is proved by the picture: its ink starts at the
// label's left (within LOCATION_SLACK pixels) and runs the path's width, or to the label's right
// edge where the label cuts it off (it does: the path is wider than the label).
async function sample3ReferencesPicture(ctx) {
  await sample3Excel(ctx);
  const { run } = ctx;
  await run.excel.command("Tools", "References...");
  const dialog = await sampleWait(ctx.desktop, run.excel.pid, "the References dialog", (ws) =>
    ws.find((w) => w.depth === 0 && w.visible && w.class === "#32770" && w.title.startsWith("References")),
  );
  try {
    const kids = childrenOf(await desktopWindows(ctx.desktop, { children: true }), dialog.hwnd);
    // the group box below the list carries the name of the selected reference
    if (!kids.some((w) => w.class === "Button" && w.title === "MyTestLibrary project"))
      throw new Error("the References dialog does not show MyTestLibrary project selected");
    const location = kids.find((w) => w.class === "Static" && w.title.toLowerCase() === run.location.toLowerCase());
    if (!location) throw new Error("the References dialog's Location is not the copy of the DLL");
    const prefix = userPrefix(location.title, USER);
    const file = sampleFile(ctx, "3-references");
    const options = { blurring: prefix ? [location.title] : [] };
    await mouseUser(ctx, dialog.hwnd, "References", file, options);
    const p = await sampleWindowPicture(ctx, dialog.hwnd, "References", file, options);
    if (!prefix) return sampleShot(p);
    const { widths, dpi } = await run.excel.textWidths(location.hwnd, [location.title, prefix]);
    if (dpi !== p.dpi) throw new Error(`the dialog's DPI is ${dpi} to GDI and ${p.dpi} to the capture`);
    // the label in the picture's pixels: the window's place, then its frame's
    const [ox, oy] = [dialog.rect[0] + p.frame[0], dialog.rect[1] + p.frame[1]];
    const label = [location.rect[0] - ox, location.rect[1] - oy, location.rect[2] - ox, location.rect[3] - oy];
    const ink = inkColumns(p.picture, label);
    const shown = Math.min(widths[0], label[2] - label[0]);
    if (
      !ink ||
      Math.abs(ink.start - label[0]) > LOCATION_SLACK ||
      Math.abs(ink.end + 1 - (label[0] + shown)) > LOCATION_SLACK
    )
      throw new Error(
        `the Location's ink ${ink ? `runs from column ${ink.start} to ${ink.end}` : "is not there"}, where the path drawn from the label's left (${label[0]}) would run ${shown} pixels`,
      );
    say(
      run.name,
      `  the Location: ink ${ink.start} to ${ink.end}, the path ${widths[0]} pixels, its start ${widths[1]}`,
    );
    const pad = Math.round(3 * (p.dpi / 96));
    blurRect(p.picture, [label[0] - pad, label[1] - pad, label[0] + widths[1] + 1, label[3] + pad]);
    say(run.name, `  the Location's first ${prefix.length} characters, through the user name, blurred`);
    return { ...sampleShot(p), blurred: true };
  } finally {
    await postWindowMessage(ctx.desktop, dialog.hwnd, WM_CLOSE);
  }
}

// The box TestMyLibrary shows, closed again once it is taken.
async function sample3BoxPicture(ctx) {
  await sample3Excel(ctx);
  await ctx.run.excel.runMacro("TestMyLibrary");
  const text = /^1234560$/;
  const windows = await sampleWait(ctx.desktop, ctx.run.excel.pid, "the box of TestMyLibrary", (ws) =>
    messageBoxOf(ws, text) ? ws : null,
  );
  const box = messageBoxOf(windows, text);
  try {
    const file = sampleFile(ctx, "3-box");
    await mouseUser(ctx, box.hwnd, "Sample 3's box", file);
    return sampleShot(await sampleWindowPicture(ctx, box.hwnd, "Sample 3's box", file));
  } finally {
    await postWindowMessage(ctx.desktop, box.hwnd, WM_CLOSE);
  }
}

// The Object Browser, maximized in the editor, on the class MyTestLibrary and its member
// MultiplyByTen, whose declaration the details pane shows. Its library box and lists are
// owner-drawn and keep no strings, so UI Automation sees no item in them: the browser is opened
// as a person opens it on a word of the code, MultiplyByTen selected in Module1 and View >
// Definition, which for a member of a referenced library shows it in the Object Browser. The
// member's list is given the focus, so that no caret blinks in the search box.
async function sample3BrowserPicture(ctx) {
  await sample3Excel(ctx);
  const { run } = ctx;
  await run.excel.codeSelect("Module1", "MultiplyByTen");
  await run.excel.command("View", "Definition");
  // its MDI window, maximized as its Maximize button does (the VBA object's WindowState leaves it
  // as it is), once the browser's area has grown to the editor's
  const mdi = await sampleWait(ctx.desktop, run.excel.pid, "the Object Browser", (ws) =>
    ws.find((w) => w.visible && w.class === "DockingView" && w.title === "Object Browser"),
  );
  const before = mdi.rect[2] - mdi.rect[0];
  await postWindowMessage(ctx.desktop, mdi.hwnd, WM_SYSCOMMAND, SC_MAXIMIZE, 0);
  // its parts, by kind and place, waited for with the maximizing: the browser hides the details pane
  // for 10 to 20 ms while it fills it, some 30 ms after it is maximized
  let seen = "no browser as large as the editor";
  const { members, details } = await sampleWait(ctx.desktop, run.excel.pid, "the Object Browser's parts", (ws) => {
    const browser = ws.find(
      (w) => w.visible && w.class === "VbaWindow" && w.title === "Object Browser" && w.rect[2] - w.rect[0] > before,
    );
    if (!browser) return null;
    // desktopWindows lists every child of a top-level window at depth 1: the browser's own are those
    // inside its rectangle
    const [bl, bt, br, bb] = browser.rect;
    const under = ws.filter(
      (w) =>
        w.visible &&
        w.depth > 0 &&
        w !== browser &&
        w.rect[0] >= bl &&
        w.rect[1] >= bt &&
        w.rect[2] <= br &&
        w.rect[3] <= bb,
    );
    seen = under.map((w) => w.class).join(", ");
    // the classes' list on the left, the members' on the right
    const [, members] = under.filter((w) => w.class === "ListBox").sort((a, b) => a.rect[0] - b.rect[0]);
    const details = under.find((w) => /^RichEdit/.test(w.class));
    return members && details ? { members, details } : null;
  }).catch((e) => {
    throw new Error(`${e.message}; the last look found: ${seen}`);
  });
  await run.excel.focus(members.hwnd);
  let text = "";
  const shown = await waitFor(
    null,
    async () => {
      text = await run.excel.text(details.hwnd);
      return /Function MultiplyByTen\(/.test(text) && /Member of MyTestLibraryProject\.MyTestLibrary/.test(text);
    },
    { timeout: 10000, interval: 250 },
  );
  if (!shown) throw new Error(`the details pane does not show MultiplyByTen: ${JSON.stringify(text)}`);
  say(run.name, `  the details pane: ${JSON.stringify(text.replace(/\s+/g, " ").trim())}`);
  return sampleShot(await sampleWindowPicture(ctx, run.editor.hwnd, "Object Browser", sampleFile(ctx, "3-browser")));
}

// Before the setup's desktop goes back: Excel quit, Sample 3 unregistered, the copy removed, and
// the registry put back and compared with what it was.
async function closingSample3Excel(run) {
  let failure = null;
  try {
    // a program ended by force is started again by Office on the user's desktop (lib/office.mjs, 8)
    if (run.excel && (await run.excel.close()).forced)
      failure = new Error(
        "Excel did not quit and was ended by force: Office may have started it again on the user's desktop",
      );
  } catch (e) {
    failure = e;
  }
  try {
    if (run.built) say(run.name, `regsvr32 /u exited ${await unregisterBuilt(run.built, run.hostDesktop)}`);
  } catch (e) {
    failure ??= e;
  }
  for (const [key, before, what] of [
    [EXCEL_SECURITY, run.securityBefore, "Excel's Security key (AccessVBOM)"],
    [VBA_SETTINGS, run.vbaBefore, "the VBA editor's settings"],
  ]) {
    try {
      if (before !== undefined) say(run.name, `${what} ${restoreKey(key, before) ? "put back" : "unchanged"}`);
    } catch (e) {
      failure ??= e;
    }
  }
  // the copy, and the folders above it that the setup made; a failure here (a program still holding
  // the DLL) is reported, and the registry is put back all the same
  try {
    if (run.copyDir) {
      rmSync(run.copyDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
      const temp = OFFICE_TEMP;
      for (
        let dir = path.dirname(run.copyDir);
        dir.length > temp.length && dir.startsWith(temp);
        dir = path.dirname(dir)
      ) {
        try {
          rmdirSync(dir);
        } catch {
          break;
        }
      }
    }
  } catch (e) {
    failure ??= e;
  }
  if (run.officeBefore) {
    const removed = removeNewTraces(SAMPLE3_TRACES, run.officeBefore);
    say(run.name, `Office's own entries about the library, deleted: ${removed.length ? removed.join("; ") : "none"}`);
    const now = officeTraces(SAMPLE3_TRACES);
    const lost = [...run.officeBefore].filter((t) => !now.has(t));
    const left = [...now].filter((t) => !run.officeBefore.has(t));
    if (lost.length || left.length)
      failure ??= new Error(
        `Office's keys about the library are not as they were: lost ${lost.join("; ")}; left ${left.join("; ")}`,
      );
  }
  if (run.classesBefore) {
    const restored = restoreLostBlocks(run.classesBefore, sampleRegistry(CLASSES_BUT_LOCAL));
    if (restored.length) say(run.name, `HKCU\\Software\\Classes, written back: ${restored.join("; ")}`);
    const diff = registryDiff(run.classesBefore, sampleRegistry(CLASSES_BUT_LOCAL));
    say(run.name, `HKCU\\Software\\Classes, before against after: ${diff.length} lines differ`);
    if (diff.length) failure ??= new Error(`HKCU\\Software\\Classes is not as it was: ${diff.slice(0, 20).join("; ")}`);
  }
  if (failure) throw failure;
}

const sample3ExcelShots = [
  ["References", sample3ReferencesPicture],
  ["MessageBox", sample3BoxPicture],
  ["ObjectBrowser", sample3BrowserPicture],
].map(([name, take]) => ({
  out: `Tutorials/Samples/Images/Sample_3_${name}.png`,
  setup: "sample3-excel",
  once: true,
  window: true,
  take,
}));

const sampleIdeShots = [
  // the Declare statements, the structure they fill and the calls that fill it
  sampleCodeShot(2, { width: 1700 }, [
    { file: "MainModule.twin", first: "'A couple of API functions", last: "End Type" },
    { file: "MainModule.twin", first: "Call GetIpAddrTable(ByVal 0&", last: "CopyMemory NumIPAddresses" },
  ]),
  // the COM class an ActiveX DLL exposes, with its comments
  sampleCodeShot(3, {}, [{ file: "MyTestLibrary.twin", first: '[ClassId("EAEAEAEA', last: "End Class" }]),
  // the add-in's connection to the VBA editor, and the tool window it creates
  sampleCodeShot(4, { height: 1100 }, [
    { file: "myAddIn.twin", first: "Implements IDTExtensibility2", last: "End Sub" },
    { file: "myAddIn.twin", first: "Private Sub CreateToolWindow()", last: "End Sub" },
  ]),
  // the two interfaces the add-in implements, the ribbon XML it returns and the callback it names
  sampleCodeShot(5, { height: 1100 }, [
    { file: "MyCOMAddin.twin", first: "[WithDispatchForwarding]", last: "*/" },
    { file: "MyCOMAddin.twin", first: "Private Function GetCustomUI", last: "End Function" },
    { file: "MyCOMAddin.twin", first: "Public Sub OnHelloWorldClicked", last: "End Sub" },
  ]),
  // the class and the module a package exports
  sampleCodeShot(7, { height: 600 }, [
    { file: "HelloWorldClass.twin", first: '[ClassId("EAEAEAEA', last: "End Class" },
    { file: "HelloWorldModule.twin", first: "Module HelloWorldModule", last: "End Module" },
  ]),
  // Start: the static library's import and first declarations, and what Main prints
  sampleRunShot(
    18,
    { file: "MainModule.twin", first: "#If Win64 Then", last: "Declare PtrSafe Function libdeflate_alloc_compressor" },
    {
      // the IDE's win32 run stops with ACCESS_VIOLATION in DeflateData (WIP.BugHunt.md): win64 runs
      run: async (c) => {
        await sampleBuildConfiguration(c, "win64");
        await startRun(c);
      },
      ready: (text) => text.includes("DECOMPRESSED TEXT"),
      console: { height: 230 },
    },
  ),
  // F6 with the caret in DemoAnimals, the module's only procedure, and what it prints
  sampleRunShot(
    23,
    { file: "Main.twin", first: "Module AnimalsDemoMod", last: "End Module" },
    {
      run: async (c) => {
        await caretOn(c, "Dim myDog As Dog");
        await command(c, "tbDebug_RunOrPreview");
      },
      ready: (text) => /time taken: [\d.]+s/.test(text) && text.includes("Misty says"),
      console: { height: 290 },
      taken: "0.0021175s",
    },
  ),
  // the box the service sample shows in the IDE, in place of installing anything
  {
    out: SAMPLE_IDE_OUT(21),
    setup: "sample21",
    once: true,
    window: true,
    async take({ c, run, ideDesktop }) {
      await debugReset(c);
      await startRun(c);
      try {
        const box = await waitFor(
          null,
          async () =>
            (await desktopWindows(ideDesktop)).find((w) => w.depth === 0 && w.visible && w.class === "#32770"),
          { timeout: 30000, interval: 200 },
        );
        if (!box) throw new Error("the run of Sample 21 opened no message box");
        say("sample21", `${box.class} ${JSON.stringify(box.title)}`);
        const dir = path.join(run.work, "sample21-box");
        mkdirSync(dir, { recursive: true });
        const file = path.join(dir, "box.png");
        // once it is drawn, in the state of a user of the mouse, as boxShot's are
        await windowPicture(ideDesktop, box.hwnd, "Sample_21", file, { active: true });
        await postWindowMessage(ideDesktop, box.hwnd, WM_CHANGEUISTATE, MOUSE_USER_STATE, 0);
        await redrawWindow(ideDesktop, box.hwnd);
        return besideEachOther([await windowPicture(ideDesktop, box.hwnd, "Sample_21", file, { active: true })]);
      } finally {
        await closeRunBox(c, ideDesktop);
        await stopRun(c);
        await debugReset(c);
      }
    },
  },
];

// ---- the feature map: the whole window, twelve of the IDE's features each named by a label
// with an arrow to it (setup featuremap)

// The page's size, and its layout, set in the page and saved nowhere: the Project Explorer,
// OUTLINE, HISTORY and DIAGNOSTICS down the left, the editor with its mini-map filling the rest,
// and no DEBUG CONSOLE, whose compiler lines name the user's folder.
const FEATURE_PAGE = { width: 1440, height: 900 };
const FEATURE_LAYOUT = {
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    {
      type: "vertical",
      variableSize: true,
      size: "0%",
      content: [
        {
          type: "horizontal",
          variableSize: false,
          size: "21%",
          content: [
            { id: "PROJECT EXPLORER", variableSize: false, size: "30%" },
            { id: "OUTLINE", variableSize: false, size: "15%" },
            { id: "HISTORY", variableSize: false, size: "22%" },
            { id: "PROBLEMS", variableSize: true, size: "0%" },
          ],
        },
        { id: "EDITOR", variableSize: true, size: "0%" },
      ],
    },
  ],
};
const FEATURE_FILE = "/FeatureTour/Sources/Inventory.twin";
// The options the picture shows that are not the defaults, set in the page only (PAGE_DEFAULTS
// has made saving them do nothing) and put back after it: sticky scroll, the advanced hover, the
// inline hints on every line, the folding controls shown always, and the memory and object
// counts in the status bar.
const FEATURE_OPTIONS = {
  stickyScrolling: true,
  showAdvancedHoverInfo: true,
  codeHintsVisibility2: true,
  hideCodeEditorFolding: false,
  codeFoldingAlwaysVisible: true,
  showDebuggerMemUsage: true,
};
// History's entries: a change in each of three procedures, at these times (London's); the panel
// lists the newest first.
const FEATURE_EDITS = [
  ["2026-01-09T09:12:40Z", "ReDim Preserve items(count)", "Inventory.Add"],
  ["2026-01-09T10:05:17Z", "Find = -1", "Inventory.Find"],
  ["2026-01-09T11:48:03Z", "Total = subtotal", "Inventory.Total"],
];
// The status bar's memory and object counts are the IDE process's own, which change from run to
// run: they are set in the page, as History's times are, and the page stops writing them (the
// IDE writes them only while memUsageDiv is set).
const FEATURE_MEMORY = { memUsage: "175.6", userObjects: "100", gdiObjects: "16" };

// A change in each procedure of FEATURE_EDITS, made and undone at its time: the cursor put on the
// line holding its text, and a space put in at its start and taken out again.
async function featureHistory(c) {
  await c.send("Emulation.setTimezoneOverride", { timezoneId: "Europe/London" });
  try {
    for (const [iso, text] of FEATURE_EDITS) {
      await c.evaluate(FAKE_CLOCK(iso));
      for (const edit of ["insert", "remove"]) {
        const done = await c.evaluate(`(() => {
  const m = editor.getModel();
  const n = m.getLinesContent().findIndex((l) => l.includes(${JSON.stringify(text)})) + 1;
  if (!n) return false;
  // History names the procedure the cursor is in
  editor.setPosition({ lineNumber: n, column: 1 });
  const range = ${edit === "insert"} ? new monaco.Range(n, 1, n, 1) : new monaco.Range(n, 1, n, 2);
  return editor.executeEdits("shoot_docs", [{ range, text: ${edit === "insert"} ? " " : "" }]);
})()`);
        if (!done) throw new Error(`the editor has no line "${text}" to change`);
        await sleep(300);
      }
      await sleep(1200);
    }
  } finally {
    await c.evaluate(REAL_CLOCK);
    await c.send("Emulation.setTimezoneOverride", { timezoneId: "" });
  }
  const names = FEATURE_EDITS.map(([, , name]) => name).reverse();
  const listed = await waitFor(
    c,
    async () => {
      const text = await dockedText(c, "HISTORY");
      return names.every((n) => text.includes(n)) && text;
    },
    { timeout: 5000, interval: 100 },
  );
  if (!listed) throw new Error(`HISTORY does not list ${names.join(", ")}: ${await dockedText(c, "HISTORY")}`);
}

// The text of the docked panel headed `title`.
const dockedText = (c, title) =>
  c.evaluate(
    `[...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === ${JSON.stringify(title)})?.closest(".toolWindowContainer").innerText ?? ""`,
  );

// The box of the lowest element `css` matches in the docked panel headed `title`.
const lowestIn = (c, title, css) =>
  c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === ${JSON.stringify(title)});
  const rs = [...(h?.closest(".toolWindowContainer").querySelectorAll(${JSON.stringify(css)}) ?? [])].map((e) => e.getBoundingClientRect()).filter((r) => r.height);
  const r = rs.sort((a, b) => b.bottom - a.bottom)[0];
  return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

// The box of the topmost inline hint (the editor draws it as its decoration's ::after) that holds
// `text`.
const hintBox = (c, text) =>
  c.evaluate(`(() => {
  const r = [...document.querySelectorAll(".inlineDecoration")]
    .filter((e) => getComputedStyle(e, "::after").content.includes(${JSON.stringify(text)}))
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width)
    .sort((a, b) => a.y - b.y)[0];
  return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

const POINT = (x, y) => ({ rect: { x, y, width: 0, height: 0 } });

// The window as IDE-Features.md shows it. Inventory.twin is scrolled into Total, so that sticky
// scroll holds the class's and the function's first lines at the top; the mouse rests on
// StockItem in ItemByIndex's line near the foot, whose hover with the advanced information then
// opens above it, right of the code it covers. The labels are on the editor's empty right and
// foot and in the panels' empty space, each with an arrow to what it names.
const featureMapShot = {
  out: "Features/Images/IDE-FeatureMap.png",
  setup: "featuremap",
  take: takeFeatureMap,
};
async function takeFeatureMap({ c }) {
  await resetUi(c);
  await openFile(c, FEATURE_FILE);
  const keys = Object.keys(FEATURE_OPTIONS);
  const was = JSON.parse(
    await c.evaluate(
      `JSON.stringify(Object.fromEntries(${JSON.stringify(keys)}.map((k) => [k, liveIDEOptions[k] === undefined ? null : liveIDEOptions[k]])))`,
    ),
  );
  const { width: W, height: H } = FEATURE_PAGE;
  try {
    return await atSize(c, W, H, async () => {
      if (!(await c.evaluate(`restorePanelLayout(${JSON.stringify(JSON.stringify(FEATURE_LAYOUT))})`))) {
        throw new Error("the page refused the layout");
      }
      await c.evaluate(`Object.assign(liveIDEOptions, ${JSON.stringify(FEATURE_OPTIONS)}); changedIdeOptions();`);
      // the compiler has read the project: History keeps no change made before that
      await waitCounts(c, [0, 3, 0, 0]);
      await featureHistory(c);
      // the cursor on ItemByIndex's line, and the view from Total's third line: sticky scroll holds two
      await c.evaluate(`(() => {
  const m = editor.getModel();
  const n = (t) => m.getLinesContent().findIndex((l) => l.includes(t)) + 1;
  editor.setPosition({ lineNumber: n("Public Function ItemByIndex"), column: 5 });
  editor.setScrollTop(editor.getTopForLineNumber(n("Dim note")));
})()`);
      const settled = await waitFor(
        c,
        async () =>
          (await c.evaluate(`document.querySelectorAll(".sticky-widget .sticky-line-root").length`)) === 2 &&
          (await hintBox(c, "i = 0 To count - 1")) &&
          (await c.evaluate(`/^[\\d.]+$/.test(document.getElementById("memUsage").innerText)`)),
        { timeout: 20000, interval: 100 },
      );
      if (!settled) throw new Error("the editor showed no sticky lines or no hints, or the memory counts never came");
      await c.evaluate(`(() => {
  memUsageDiv = null;
  for (const [id, v] of Object.entries(${JSON.stringify(FEATURE_MEMORY)})) document.getElementById(id).innerText = v;
})()`);
      const hint = await hintBox(c, "i = 0 To count - 1");
      const history = await lowestIn(c, "HISTORY", ".treeItemInner");
      const problem = await lowestIn(c, "DIAGNOSTICS", ".problemNodeItem");
      if (!history || !problem) throw new Error("HISTORY or DIAGNOSTICS lists nothing");
      // What the labels point at, before the hover (a hover redraws none of it).
      const at = await resolveAnchors(c, {
        editor: { css: ".monaco-editor" },
        sticky: { css: ".sticky-widget" },
        brackets: { code: "(1 + taxRate), 2)" },
        unicode: { code: '"Grüße 👋 こんにちは"' },
        guided: { code: "If items(i).Quantity > 0 Then" },
        belowBlank: { code: "End If", nth: 2 },
        folding: { css: ".cldr" },
        itemByIndex: { code: "Public Function ItemByIndex" },
        minimap: { css: ".minimap" },
        memory: { css: "#statusMemUsage" },
        outline: { css: ".outlineNodeItem", text: "Inventory", own: true },
      });
      const { outline } = at;
      // the IDE's own hover, from a real mouse resting on StockItem in ItemByIndex's line
      const line = await c.evaluate(`(() => {
  const m = editor.getModel();
  const n = m.getLinesContent().findIndex((l) => l.includes("Public Function ItemByIndex")) + 1;
  return { n, col: m.getLineContent(n).indexOf("StockItem") + 4 };
})()`);
      let shown = false;
      for (let attempt = 0; attempt < 3 && !shown; attempt++) {
        await restMouse(c, line.n, line.col);
        shown = await waitFor(c, async () => (await hoverText(c))?.includes("UDT Alignment") && true, {
          timeout: 6000,
        });
      }
      if (!shown) throw new Error("the hover on StockItem showed no advanced information");
      await sleep(600);
      const popup = await c.evaluate(`(() => {
  const r = [...document.querySelectorAll(".monaco-hover")].find((e) => !e.classList.contains("hidden") && e.getBoundingClientRect().height > 0).getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
      // A label is a pill whose left (or, `side: "left"`, right) end is at a point, centred on
      // it, and its arrow leaves 4 pixels beyond that end.
      const pill = (text, x, y, side = "right") => ({
        type: "label",
        text,
        on: POINT(x, y),
        side,
        gap: 0,
      });
      const arrow = (from, to, extra = {}) => ({ type: "arrow", from, to, ...extra });
      const box = (r) => ({ rect: r });
      const mid = (r) => r.y + r.height / 2;
      const lh = at.itemByIndex.height;
      // the labels right of the code: their left ends line up
      const right = at.editor.x + 560;
      const sticky =
        await c.evaluate(`[...document.querySelectorAll(".sticky-widget .sticky-line-root")].map((root) => {
  const r = root.querySelector(".sticky-line:last-child > span").getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})`);
      // the blank line inside the If block, where its indent guide crosses nothing
      const guide = { x: at.guided.x, y: at.belowBlank.y - lh / 2 };
      const chevron = { x: at.folding.x + at.folding.width / 2, y: at.itemByIndex.y + lh };
      const minimap = { x: at.minimap.x, y: at.minimap.y + 50 };
      // the top of a label at the foot of the editor, under the last line
      const foot = at.editor.y + at.editor.height - 30;
      const annotate = [
        pill("Sticky scroll", right, at.sticky.y + lh),
        arrow(POINT(right - 4, at.sticky.y + lh), sticky.map(box)),
        pill("Colour matching", at.brackets.x + at.brackets.width + 64, at.brackets.y - 12),
        arrow(POINT(at.brackets.x + at.brackets.width + 60, at.brackets.y - 12), box(at.brackets)),
        pill("Unicode in the editor", right, mid(at.unicode)),
        arrow(POINT(right - 4, mid(at.unicode)), box(at.unicode)),
        pill("Indent guides", right, guide.y),
        arrow(POINT(right - 4, guide.y), POINT(guide.x, guide.y)),
        pill("Inline code hints", right, mid(hint)),
        arrow(POINT(right - 4, mid(hint)), box(hint)),
        // below the hover's right part, right of ItemByIndex's line
        pill("Advanced info popup", popup.x + popup.width - 200, popup.y + popup.height + 50),
        arrow(
          POINT(popup.x + popup.width - 150, popup.y + popup.height + 33),
          POINT(popup.x + popup.width - 150, popup.y + popup.height + 3),
        ),
        pill("Mini-map", minimap.x - 70, minimap.y + 110, "left"),
        arrow(POINT(minimap.x - 66, minimap.y + 100), POINT(minimap.x, minimap.y)),
        // from the foot of the editor, straight up the gutter to ItemByIndex's, clear of the first
        // letter of End Class
        pill("Folding controls", chevron.x + 30, foot, "below"),
        arrow(POINT(chevron.x, foot - 4), POINT(chevron.x, chevron.y + 2)),
        pill("Memory usage and object counts", at.memory.x + at.memory.width / 2 - 200, at.memory.y - 50),
        arrow(
          POINT(at.memory.x + at.memory.width / 2 - 20, at.memory.y - 36),
          POINT(at.memory.x + at.memory.width / 2 - 20, at.memory.y - 3),
        ),
        // the panels: Outline's class from its right, History's and Diagnostics' last rows from below
        pill("Outline", outline.x + outline.width + 60, mid(outline)),
        arrow(POINT(outline.x + outline.width + 56, mid(outline)), box(outline)),
        pill("History", history.x + 110, history.y + history.height + 34),
        arrow(
          POINT(history.x + 106, history.y + history.height + 34),
          POINT(history.x + 70, history.y + history.height + 3),
        ),
        pill("Diagnostics", problem.x + 110, problem.y + problem.height + 40),
        arrow(
          POINT(problem.x + 106, problem.y + problem.height + 40),
          POINT(problem.x + 70, problem.y + problem.height + 3),
        ),
      ];
      await annotateOver(c, annotate);
      return await capture(c, "IDE-FeatureMap", snapOut({ x: 0, y: 0, width: W, height: H }, W, H));
    });
  } finally {
    await unannotate(c);
    await mouseAway(c);
    await c.evaluate(`(() => {
  memUsageDiv = document.getElementById("memUsage");
  const was = ${JSON.stringify(was)};
  for (const k of Object.keys(was)) {
    if (was[k] === null) delete liveIDEOptions[k];
    else liveIDEOptions[k] = was[k];
  }
  changedIdeOptions();
})()`);
    await defaultLayout(c);
  }
}

// ---- the "Writing code" chapter (setup code-chapter): FeatureTour with test/shots/codechapter

const CHAPTER_FILE = (name) => `/FeatureTour/Sources/${name}`;
const CHAPTER_IMAGE = (name) => `IDE/Code/Images/${name}.png`;
// The editor's three navigation combo boxes, native selects named by their class, left to
// right, and the bar that holds them.
const COMBOS = ["codePanelDropDownComponent", "codePanelDropDownScope", "codePanelDropDownProcedure"];
const COMBO = (n) => ({ css: `select.${COMBOS[n]}` });
const COMBO_BAR = ".codePanelDropDownContainer";
// 16 pixels past the right end of box 3, where a picture of the boxes and the code stops: the
// minimap beyond it is drawn a little differently according to what the editor showed before.
const comboEnd = async (c) => {
  const r = await rectOf(c, "select.codePanelDropDownProcedure");
  return r.x + r.width + 16;
};
// What each combo box shows, closed.
const comboTexts = (c) =>
  c.evaluate(
    `${JSON.stringify(COMBOS)}.map((k) => { const s = document.querySelector("select." + k); return s && s.selectedIndex >= 0 ? s.options[s.selectedIndex].text : null; })`,
  );

// The box of the editor's code area (the Monaco editor: margin, code, minimap).
const editorBox = (c) =>
  c.evaluate(`(() => {
  const r = editor.getDomNode().getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);

// The box of lines `from` to `to` of the open file as shown, the editor's width.
async function linesBox(c, from, to) {
  const r = await c.evaluate(`(() => {
  const e = editor.getDomNode().getBoundingClientRect();
  const top = editor.getTopForLineNumber(${from}) - editor.getScrollTop();
  const bottom = editor.getTopForLineNumber(${to}) - editor.getScrollTop() + editor.getOption(monaco.editor.EditorOption.lineHeight);
  return { x: e.x, y: e.y + top, width: e.width, height: bottom - top };
})()`);
  return r;
}

// Inventory open with the caret inside Add, so that the three combo boxes show the class, (general)
// and the procedure; the bar of combo boxes and the first lines of the class under it, each box
// numbered as the Editor page's table numbers it.
const codeCombosShot = {
  out: CHAPTER_IMAGE("Combos"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Inventory.twin"]);
    await caretOn(c, "ReDim Preserve items(count)", { offset: 0 });
    const want = ["Inventory", "(general)", "Add"];
    const shown = await waitFor(
      c,
      async () => {
        const t = await comboTexts(c);
        return t.every((s, i) => s?.startsWith(want[i])) && t;
      },
      { timeout: 10000, interval: 100 },
    );
    if (!shown) throw new Error(`the combo boxes show ${JSON.stringify(await comboTexts(c))}, not ${want.join(", ")}`);
    const bar = await rectOf(c, COMBO_BAR);
    if (!bar) throw new Error("the editor shows no combo boxes");
    const code = await linesBox(c, 1, 11);
    const area = { x: bar.x, y: bar.y, width: (await comboEnd(c)) - bar.x, height: code.y + code.height - bar.y };
    // each badge inside its box, short of the box's arrow
    const annotate = [0, 1, 2].map((n) => ({
      type: "badge",
      n: n + 1,
      on: { of: COMBO(n), at: "right", dx: -44 },
      side: "above",
      gap: -11,
    }));
    return annotatedClip(c, "Combos", area, annotate);
  },
};

// The editor alone in the window, every panel docked beside it out of the layout, in a page
// `width` wide; the default layout put back after `fn`.
async function editorAlone(c, width, fn, height = IDE_SIZE.height) {
  await resetUi(c);
  await closeFindWidget(c);
  for (const id of DOCKED_BESIDE_EDITOR) await undock(c, id);
  try {
    return await atSize(c, width, height, async () => {
      await settledBox(c, editorBox);
      return fn();
    });
  } finally {
    await defaultLayout(c);
  }
}

// Runs `fn` on the open file and then undoes every edit made since, in the page, so that the
// file is as it was opened and its tab shows no unsaved change; whatever box is open closed
// first.
async function editedThenUndone(c, fn) {
  const version = await c.evaluate("editor.getModel().getAlternativeVersionId()");
  let out;
  let failure = null;
  try {
    out = await fn();
  } catch (e) {
    failure = e;
  }
  await pressKey(c, "Escape");
  await pressKey(c, "Escape");
  const back = await c.evaluate(`(() => {
  const m = editor.getModel();
  for (let i = 0; i < 100 && m.getAlternativeVersionId() !== ${version} && m.canUndo(); i++) editor.trigger("shoot_docs", "undo");
  return m.getAlternativeVersionId() === ${version};
})()`);
  if (failure) throw failure;
  if (!back) throw new Error("the edits made for the picture could not be undone");
  return out;
}

// A new line put in after the `nth` line holding `after` in the open file, indented eight
// spaces, holding `text`; returns its number.
async function newLineAfter(c, after, text, { nth = 1 } = {}) {
  const { line } = await codePlace(c, after, { nth });
  await c.evaluate(
    `editor.executeEdits("shoot_docs", [{ range: new monaco.Range(${line + 1}, 1, ${line + 1}, 1), text: ${JSON.stringify(`        ${text}\n`)} }])`,
  );
  return line + 1;
}

// The signature-help box, as the page holds it: whether it is on and shown, its box, its
// signatures, and whether F1 has expanded it.
const SIGNATURE = `(() => {
  const b = debugConsoleEntryIntellisenseBoxSignature;
  const r = b.getBoundingClientRect();
  return { on: !!context.activeSignatureHelp.value, shown: r.width > 0 && r.height > 0,
    box: { x: r.x, y: r.y, width: r.width, height: r.height },
    sigs: b.querySelectorAll(".sigHelpHeaderText").length, expanded: sigHelpIsExpanded };
})()`;

// Signature help as it opens when `(` is typed after `call`, on a new line put in after the
// `nth` line holding `after` in Inventory, with the editor alone in a page wide enough for the
// whole box; with `expand`, after F1 too. The picture is the box and the code from the line
// above it down to the typed line; the help under the typed line (its datatype) is left out.
// The compiler underlines the call, which has no arguments yet, so the picture waits for that
// underline: it is there or not according to when the picture is taken, else.
function signatureShot(name, { after, nth = 1, call, sigs, expand = false }) {
  return {
    out: CHAPTER_IMAGE(name),
    setup: "code-chapter",
    take: ({ c }) =>
      editorAlone(c, 1600, async () => {
        await openFile(c, CHAPTER_FILE("Inventory.twin"));
        return editedThenUndone(c, async () => {
          const line = await newLineAfter(c, after, call, { nth });
          await setCursor(c, line, 9 + call.length);
          await frames(c);
          await pressKey(c, "(");
          const open = await waitFor(
            c,
            async () => {
              const s = await c.evaluate(SIGNATURE);
              return s.on && s.shown && s.sigs === sigs && s;
            },
            { timeout: 10000, interval: 100 },
          );
          if (!open) throw new Error(`typing ( after ${call} showed no signature help with ${sigs} signatures`);
          const marked = await waitFor(
            c,
            () =>
              c.evaluate(
                `monaco.editor.getModelMarkers({ resource: editor.getModel().uri }).some((m) => m.startLineNumber === ${line})`,
              ),
            { timeout: 15000, interval: 100 },
          );
          if (!marked) throw new Error(`the compiler never marked the call on line ${line}`);
          // F1 expands or collapses the box, and the page keeps the state for the next box it shows
          const f1 = async (want) => {
            if ((await c.evaluate(SIGNATURE)).expanded === want) return;
            await pressKey(c, "F1");
            const now = await waitFor(c, async () => (await c.evaluate(SIGNATURE)).expanded === want, {
              timeout: 5000,
              interval: 100,
            });
            if (!now) throw new Error(`F1 did not ${want ? "expand" : "collapse"} the signature help`);
          };
          await f1(expand);
          const { box } = await settledBox(c, () => c.evaluate(SIGNATURE));
          const lineBox = await linesBox(c, line - 1, line);
          const ed = await editorBox(c);
          // from the top of the line 6 pixels above the box, so that its edge has room
          const crossed = await c.evaluate(
            `editor.getTargetAtClientPoint(${ed.x + 8}, ${box.y - 6})?.position?.lineNumber ?? null`,
          );
          if (!crossed) throw new Error("no line of code lies under the signature help's top edge");
          const top = (await linesBox(c, crossed, crossed)).y;
          const area = {
            x: ed.x,
            y: top,
            width: box.x + box.width + 12 - ed.x,
            height: lineBox.y + lineBox.height - top,
          };
          try {
            return await capture(c, name, snapOut(area, 1600, IDE_SIZE.height), { away: () => parkMouse(c) });
          } finally {
            await f1(false);
          }
        });
      }),
  };
}

// The hover over a call to a procedure of the project: Total, in MainModule's Main, a function
// of the Inventory class. The picture is the popup and the line under it, from the editor's left.
const codeHoverShot = {
  out: CHAPTER_IMAGE("Hover"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["MainModule.twin"]);
    const at = await codePlace(c, "stock.Total(", { offset: "stock.".length + 2 });
    await c.evaluate("editor.setScrollTop(0)");
    let shown = false;
    for (let attempt = 0; attempt < 3 && !shown; attempt++) {
      await restMouse(c, at.line, at.column);
      shown = await waitFor(c, async () => (await hoverText(c))?.includes("Inventory") && true, { timeout: 6000 });
    }
    if (!shown) throw new Error(`the hover on Total showed nothing naming Inventory: ${await hoverText(c)}`);
    try {
      const popup = await settledBox(c, () =>
        c.evaluate(`(() => {
  const r = [...document.querySelectorAll(".monaco-hover")].find((e) => !e.classList.contains("hidden") && e.getBoundingClientRect().height > 0).getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`),
      );
      const lineBox = await linesBox(c, at.line, at.line);
      const ed = await editorBox(c);
      const top = Math.min(popup.y, lineBox.y) - 8;
      const bottom = Math.max(popup.y + popup.height, lineBox.y + lineBox.height) + 8;
      const area = { x: ed.x, y: top, width: popup.x + popup.width + 12 - ed.x, height: bottom - top };
      // the mouse stays on Total: the popup goes when it leaves
      return await capture(c, "Hover", snapOut(area));
    } finally {
      await mouseAway(c);
    }
  },
};

// Inventory's Total with the inline code hints on (Always show IDE Inline Code Hints, set in the
// page only, as for flags-attribute): each End line, and Next, followed by the hint the compiler
// sends for it. The picture is the function, from the editor's left to past the longest hint.
const codeHintsShot = {
  out: CHAPTER_IMAGE("Hints"),
  setup: "code-chapter",
  take: ({ c }) => editorAlone(c, IDE_SIZE.width, () => takeCodeHints(c)),
};
async function takeCodeHints(c) {
  await openFile(c, CHAPTER_FILE("Inventory.twin"));
  const first = (await codePlace(c, "Public Function Total")).line;
  const last = (await codePlace(c, "Total = subtotal")).line + 1;
  await caretOn(c, "Public Function Total", { top: first - 1 });
  const hints = (on) => c.evaluate(`liveIDEOptions.${HINTS_OPTION} = ${on}; changedIdeOptions();`);
  const ends = `[...document.querySelectorAll(".inlineDecoration")].map((e) => e.getBoundingClientRect()).filter((r) => r.width)`;
  try {
    await hints(true);
    const drawn = await waitFor(
      c,
      () =>
        c.evaluate(
          `[...document.querySelectorAll(".inlineDecoration")].some((e) => getComputedStyle(e, "::after").content.includes("Total") && getComputedStyle(e, "::after").display !== "none")`,
        ),
      { timeout: 10000, interval: 100 },
    );
    if (!drawn) throw new Error("the editor drew no inline hint after End Function");
    const box = await linesBox(c, first, last);
    // past the longest hint and the longest line
    const right = await settledBox(c, () =>
      c.evaluate(`(() => {
  const m = editor.getModel();
  const left = editor.getDomNode().getBoundingClientRect().x;
  const lines = [];
  for (let n = ${first}; n <= ${last}; n++) lines.push(left + editor.getScrolledVisiblePosition({ lineNumber: n, column: m.getLineMaxColumn(n) }).left);
  return Math.max(...lines, ...${ends}.filter((r) => r.y >= ${box.y} && r.y < ${box.y + box.height}).map((r) => r.right));
})()`),
    );
    const ed = await editorBox(c);
    const area = { x: ed.x, y: box.y - 4, width: right + 24 - ed.x, height: box.height + 4 };
    return await capture(c, "Hints", snapOut(area), { away: () => parkMouse(c) });
  } finally {
    await hints(false);
  }
}

// The chapter's files open as tabs, in this order, and no other tab.
// With `layout`, the default layout first: a picture of DIAGNOSTICS leaves it floated and hidden.
async function chapterTabs(c, names, { layout = true } = {}) {
  await resetUi(c);
  await closeFindWidget(c);
  if (layout) await defaultLayout(c);
  await closeTabs(c, [], { discard: true });
  for (const n of names) await openFile(c, CHAPTER_FILE(n));
  const shown = (await editorTabs(c)).map((t) => t.name);
  if (shown.join() !== names.join())
    throw new Error(`the editor's tabs are ${shown.join(", ")}, not ${names.join(", ")}`);
}

const TAB = (name) => ({ css: "#codePanelTabs > .tabItem", text: name });

// The tab strip with four tabs in four states, each named by a label under it with an arrow up
// to it: Types as it was opened; Watcher with a change not saved (a space put in at the end of
// its first line, in the page, and undone after), which puts a dot in place of the close button;
// Inventory tinted by its warnings; and Ev opened by one click in the Project Explorer with
// File Explorer: Single-Click Preview on (set in the page only), a preview tab in italics.
const codeTabsStatesShot = {
  out: CHAPTER_IMAGE("Tabs_States"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Types.twin", "Inventory.twin"]);
    // The page tints a tab when the compiler sends the file's diagnostics while the tab is open,
    // not when a tab opens on a file the compiler has reported already: so Inventory is changed
    // and the change undone, as a person editing it would, and the compiler reports it again.
    const tinted = () =>
      c.evaluate(
        `[...document.querySelectorAll("#codePanelTabs > .tabItem")].some((e) => e.querySelector(".tabItemText").textContent.trim() === "Inventory.twin" && e.classList.contains("warning"))`,
      );
    await editedThenUndone(c, async () => {
      await c.evaluate(
        `editor.executeEdits("shoot_docs", [{ range: new monaco.Range(1, editor.getModel().getLineMaxColumn(1), 1, editor.getModel().getLineMaxColumn(1)), text: " " }])`,
      );
      if (!(await waitFor(c, tinted, { timeout: 15000, interval: 100 }))) {
        throw new Error("the compiler's diagnostics for Inventory did not tint its tab");
      }
    });
    await openFile(c, CHAPTER_FILE("Watcher.twin"));
    const was = await c.evaluate("liveIDEOptions.previewDocs");
    try {
      await c.evaluate("liveIDEOptions.previewDocs = true; changedIdeOptions();");
      // the change goes with the tab, closed with Discard Changes after the picture
      await c.evaluate(
        `editor.executeEdits("shoot_docs", [{ range: new monaco.Range(1, editor.getModel().getLineMaxColumn(1), 1, editor.getModel().getLineMaxColumn(1)), text: " " }])`,
      );
      await peOpen(c, "Sources", true);
      await peSelect(c, "Ev.twin");
      const states = await waitFor(
        c,
        () =>
          c.evaluate(`(() => {
  const tabs = [...document.querySelectorAll("#codePanelTabs > .tabItem")];
  const t = (n) => tabs.find((e) => e.querySelector(".tabItemText").textContent.trim() === n);
  const ok = !!t("Ev.twin")?.querySelector(".tabItemPreview") &&
    t("Inventory.twin")?.classList.contains("warning") &&
    !!t("Watcher.twin")?.querySelector(".circleIconSmall") &&
    !t("Types.twin")?.classList.contains("warning") && !t("Types.twin")?.classList.contains("error");
  return ok ? tabs.map((e) => e.className) : null;
})()`),
        { timeout: 10000, interval: 100 },
      );
      if (!states) {
        const now = await c.evaluate(
          `[...document.querySelectorAll("#codePanelTabs > .tabItem")].map((e) => e.className + " / " + e.innerHTML.replace(/\\s+/g, " ").slice(0, 300))`,
        );
        throw new Error(`the four tabs never showed their four states: ${JSON.stringify(now)}`);
      }
      await mouseAway(c);
      const strip = await rectOf(c, "#codePanelTabs");
      const tabs = [
        ["Types.twin", "Normal"],
        ["Inventory.twin", "Has warnings"],
        ["Watcher.twin", "Unsaved changes"],
        ["Ev.twin", "Preview tab"],
      ];
      // the labels in two rows, so that two side by side never touch
      const annotate = tabs.flatMap(([name, text], i) => {
        const gap = i % 2 ? 78 : 36;
        return [
          { type: "label", text, on: TAB(name), side: "below", gap },
          { type: "arrow", from: { of: TAB(name), at: "bottom", dy: gap - 2 }, to: TAB(name) },
        ];
      });
      const last = (await editorTabs(c)).at(-1).tab;
      const area = { x: strip.x, y: strip.y, width: last.x + last.width + 40 - strip.x, height: strip.height };
      // the strip and the labels on the strip's own ground, the code under it left out
      const ground = await c.evaluate(`(() => {
  for (let e = document.getElementById("codePanelTabs"); e; e = e.parentElement) {
    const k = getComputedStyle(e).backgroundColor;
    if (!/^rgba\\(.*, 0\\)$/.test(k) && k !== "transparent") return k;
  }
  return null;
})()`);
      if (!ground) throw new Error("the tab strip has no background colour");
      return await annotatedClip(c, "Tabs_States", area, annotate, {
        keep: ["#codePanelTabs", `#${LAYER_ID}`],
        solid: ground,
      });
    } finally {
      await c.evaluate(`liveIDEOptions.previewDocs = ${JSON.stringify(was)}; changedIdeOptions();`);
      await closeTabs(c, [], { discard: true });
    }
  },
};

// The right-click menu of a tab, open over the editor: the tab strip and the menu.
const codeTabMenuShot = {
  out: CHAPTER_IMAGE("Tab_Menu"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Types.twin", "Inventory.twin", "Helpers.twin"]);
    // the active tab, at its lower right corner, so that the menu opens under it and covers no
    // tab's name
    const tab = (await editorTabs(c)).find((t) => t.name === "Helpers.twin").tab;
    try {
      await rightClickAt(c, tab.x + tab.width - 6, tab.y + tab.height - 3);
      if (!(await menuOpened(c))) throw new Error("a right-click on a tab opened no menu");
      const menu = await rectOf(c, "#contextMenu");
      const strip = await rectOf(c, "#codePanelTabs");
      // the strip's tabs and the menu, from the strip's left to past the menu, short of the minimap
      // (see comboEnd)
      const area = grow(union(strip, menu), 8);
      area.x = strip.x;
      area.width = menu.x + menu.width + 40 - strip.x;
      return await capture(c, "Tab_Menu", snapOut(area), { away: () => parkMouse(c) });
    } finally {
      await closeMenus(c);
      await closeTabs(c, [], { discard: true });
    }
  },
};

// The editor's right-click menu, opened over Twice's Return line in Helpers, with its Code Editor
// Options submenu open: from the line above the one clicked, the code under the menu and the
// submenu, with the editor alone in the window so that both open over code. The submenu opens
// level with its item, near the menu's foot, and hangs below it: the page is tall enough that it
// still ends over the code.
const CONTEXT_MENU_HEIGHT = 1040;
const codeContextMenuShot = {
  out: CHAPTER_IMAGE("Context_Menu"),
  setup: "code-chapter",
  take: ({ c }) => editorAlone(c, IDE_SIZE.width, () => takeContextMenu(c), CONTEXT_MENU_HEIGHT),
};
async function takeContextMenu(c) {
  await chapterTabs(c, ["Helpers.twin"]);
  // the clicked line second in the view, so that the menu and its submenu open over code
  const { line: returnLine } = await codePlace(c, "Return n * 2");
  const at = await caretOn(c, "Return n * 2", { offset: 4, top: returnLine - 1 });
  try {
    const line = await linesBox(c, at.line, at.line);
    const p = await c.evaluate(`(() => {
  const e = editor.getDomNode().getBoundingClientRect();
  const q = editor.getScrolledVisiblePosition({ lineNumber: ${at.line}, column: ${at.column} });
  return { x: e.x + q.left, y: e.y + q.top + q.height / 2 };
})()`);
    await rightClickAt(c, p.x, p.y);
    if (!(await menuOpened(c))) throw new Error("a right-click in the code opened no menu");
    const sub = await hoverItem(c, "Code Editor Options");
    const menu = await rectOf(c, "#contextMenu");
    const above = { ...line, y: line.y - line.height, width: menu.x - line.x };
    const area = grow(union(union(menu, sub), above), 8);
    area.x = line.x;
    area.y = above.y;
    area.height = Math.max(menu.y + menu.height, sub.y + sub.height) + 8 - above.y;
    return await capture(c, "Context_Menu", snapOut(area, IDE_SIZE.width, CONTEXT_MENU_HEIGHT));
  } finally {
    await closeMenus(c);
  }
}

// Monaco's command palette, opened by the command of the right-click menu's Monaco Command
// Palette, its input empty: the palette and the top of the editor round it.
const codePaletteShot = {
  out: CHAPTER_IMAGE("Command_Palette"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Helpers.twin"]);
    await caretOn(c, "Return n * 2", { offset: 4 });
    const widget = `[...document.querySelectorAll(".quick-input-widget")].find((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== "none")`;
    try {
      await command(c, "tbEditor_ShowMonacoCommandPalette");
      const box = await waitFor(
        c,
        () =>
          c.evaluate(`(() => {
  const w = ${widget};
  if (!w || !w.querySelectorAll(".monaco-list-row").length) return null;
  const r = w.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`),
        { timeout: 5000, interval: 100 },
      );
      if (!box) throw new Error("the command palette did not open with its list");
      const settled = await settledBox(c, () =>
        c.evaluate(
          `(() => { const r = ${widget}.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
        ),
      );
      const ed = await editorBox(c);
      // from the editor's left to past the palette, short of the minimap (see comboEnd)
      const area = {
        x: ed.x,
        y: ed.y,
        width: settled.x + settled.width + 24 - ed.x,
        height: settled.y + settled.height + 16 - ed.y,
      };
      return await capture(c, "Command_Palette", snapOut(area), { away: () => parkMouse(c) });
    } finally {
      await pressKey(c, "Escape");
      await waitFor(c, async () => !(await c.evaluate(`!!(${widget})`)), { timeout: 3000, interval: 50 });
    }
  },
};

// Watcher open with the caret in src_Changed, so that box 2 shows src and box 3 the event the
// handler is for; box 3's list, which the page fills on a real press and an OS window draws, drawn
// open as a replica below it: Changed [src_Changed] in bold above Reset. The bar and the class's
// code under it.
const codeComboListsShot = {
  out: CHAPTER_IMAGE("Combo_Lists"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Watcher.twin"]);
    await caretOn(c, "Count = Count + Twice", { offset: 0 });
    const want = ["Watcher", "src", "Changed [src_Changed]"];
    const shown = await waitFor(
      c,
      async () => {
        const t = await comboTexts(c);
        return t.join("|") === want.join("|") && t;
      },
      { timeout: 10000, interval: 100 },
    );
    if (!shown) throw new Error(`the combo boxes show ${JSON.stringify(await comboTexts(c))}, not ${want.join(", ")}`);
    const box = await rectOf(c, "select.codePanelDropDownProcedure");
    const count = () =>
      c.evaluate(
        `[...document.querySelector("select.codePanelDropDownProcedure").options].filter((o) => !o.hidden && o.text).length`,
      );
    try {
      // a real press fills the list, and opens the OS's, which Escape closes
      await clickAt(c, box.x + box.width / 2, box.y + box.height / 2);
      const filled = await waitFor(c, async () => (await count()) >= 2, { timeout: 5000, interval: 100 });
      await pressKey(c, "Escape");
      if (!filled) throw new Error("a press on box 3 did not fill its list");
      const bar = await rectOf(c, COMBO_BAR);
      const code = await linesBox(c, 1, 15);
      const area = { x: bar.x, y: bar.y, width: (await comboEnd(c)) - bar.x, height: code.y + code.height - bar.y };
      return await listClip(c, "Combo_Lists", area, [{ type: "list", select: COMBO(2) }], { margin: 0 });
    } finally {
      await caretOn(c, "Count = Count + Twice", { offset: 0 });
    }
  },
};

// The Edit and View menus with the code editor focused (the caret in Helpers), as cut-outs.
const focusCode = async (c) => {
  await chapterTabs(c, ["Helpers.twin"]);
  await caretOn(c, "Return n * 2", { offset: 4 });
  if (!(await c.evaluate("editor.hasTextFocus()"))) throw new Error("the code editor does not have the focus");
};

// The View menu as Menu_View shows it, torn so that it shows only its first rows and PACKAGE
// PUBLISHING, in a box, between the rows next to it: where a package's author opens the panel
// (Creating a TWINPACK package).
const tornViewMenuShot = {
  out: "Features/Packages/Images/Menu_View_PackagePublishing.png",
  setup: "code-chapter",
  async take({ c }) {
    await resetUi(c);
    try {
      await focusCode(c);
      await openMenu(c, "View", { close: false });
      const { bottom } = await tearMenu(c, { from: "PROJECT EXPLORER", to: "DIAGNOSTICS", end: "TOOLBAR" });
      const { box: drawn } = await annotateOver(c, [
        { type: "box", on: { css: "#contextMenu > .contextMenuItem", text: "PACKAGE PUBLISHING" } },
      ]);
      const title = await rectOf(c, `#${TOP.View}`);
      const drop = await rectOf(c, "#contextMenu");
      const u = union(union(title, { ...drop, height: bottom - drop.y }), drawn);
      // the outline is outside the sides; the bar is above
      const area = { x: u.x - OUTLINE, y: u.y, width: u.width + 2 * OUTLINE, height: u.height };
      return await capture(c, "Menu_View_PackagePublishing", snapOut(area), {
        keep: [`#${TOP.View}`, "#contextMenu", `#${LAYER_ID}`],
      });
    } finally {
      await unannotate(c);
      await untearMenu(c);
      await closeMenus(c);
    }
  },
};

// ---- the EDITOR panel, its parts named

// The EDITOR panel of the default layout on its own (a cut-out on the window's ground), Helpers
// open with Types and Inventory as tabs beside it and the caret in Twice, the fold arrows shown
// always (set in the page only, as the feature map sets them), and its parts named by labels in
// the space the panels round it leave: the header's ... button from above, the Tabs List button,
// the combo boxes and the minimap from the right, the tab strip and the margin from the left.
const EDITOR_PANEL_MARK = "data-tb-shot-editor";
const codeEditorPanelShot = {
  out: CHAPTER_IMAGE("Editor_Panel"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Types.twin", "Inventory.twin", "Helpers.twin"]);
    await caretOn(c, "Return n * 2", { offset: 4 });
    const options = { hideCodeEditorFolding: false, codeFoldingAlwaysVisible: true };
    const keys = Object.keys(options);
    const was = JSON.parse(
      await c.evaluate(
        `JSON.stringify(Object.fromEntries(${JSON.stringify(keys)}.map((k) => [k, liveIDEOptions[k] === undefined ? null : liveIDEOptions[k]])))`,
      ),
    );
    try {
      await c.evaluate(`Object.assign(liveIDEOptions, ${JSON.stringify(options)}); changedIdeOptions();`);
      // the panel is marked for the cut-out, an attribute that draws nothing
      const panel = await c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "EDITOR 1");
  const p = h.closest(".toolWindowContainer");
  p.setAttribute(${JSON.stringify(EDITOR_PANEL_MARK)}, "");
  const r = p.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
      const shown = await waitFor(c, () => c.evaluate(`document.querySelectorAll(".monaco-editor .cldr").length > 0`), {
        timeout: 5000,
        interval: 100,
      });
      if (!shown) throw new Error("the editor shows no fold arrows");
      const OPTIONS = { css: `[${EDITOR_PANEL_MARK}] .ellipsesIcon2` };
      const TABS_LIST = { css: TABS_BUTTON };
      const MINIMAP = { css: `[${EDITOR_PANEL_MARK}] .monaco-editor .minimap` };
      const GUTTER = { css: `[${EDITOR_PANEL_MARK}] .monaco-editor .margin` };
      const at = await resolveAnchors(c, {
        options: OPTIONS,
        tabsList: TABS_LIST,
        box3: COMBO(2),
        minimap: MINIMAP,
        gutter: GUTTER,
        tab: TAB("Types.twin"),
      });
      const right = panel.x + panel.width + 44;
      const left = panel.x - 44;
      const point = (x, y) => ({ rect: { x, y, width: 0, height: 0 } });
      const mid = (r) => r.y + r.height / 2;
      const marginY = mid(at.gutter) - 60;
      const annotate = [
        { type: "label", text: "Options", on: { of: OPTIONS, at: "top", dy: -44 }, side: "above", gap: 0 },
        { type: "arrow", from: { of: OPTIONS, at: "top", dy: -42 }, to: OPTIONS },
        { type: "label", text: "Tabs List", on: point(right, mid(at.tabsList)), side: "right", gap: 0 },
        { type: "arrow", from: point(right - 4, mid(at.tabsList)), to: TABS_LIST },
        { type: "label", text: "Combo boxes", on: point(right, mid(at.box3)), side: "right", gap: 0 },
        { type: "arrow", from: point(right - 4, mid(at.box3)), to: COMBO(2) },
        { type: "label", text: "Minimap", on: point(right, at.minimap.y + 60), side: "right", gap: 0 },
        {
          type: "arrow",
          from: point(right - 4, at.minimap.y + 60),
          to: point(at.minimap.x + at.minimap.width - 30, at.minimap.y + 60),
        },
        { type: "label", text: "Tab strip", on: point(left, mid(at.tab)), side: "left", gap: 0 },
        { type: "arrow", from: point(left + 4, mid(at.tab)), to: TAB("Types.twin") },
        { type: "label", text: "Margin", on: point(left, marginY), side: "left", gap: 0 },
        { type: "arrow", from: point(left + 4, marginY), to: point(at.gutter.x + 24, marginY) },
      ];
      const ground = await c.evaluate("getComputedStyle(document.body).backgroundColor");
      return await annotatedClip(c, "Editor_Panel", panel, annotate, {
        keep: [`[${EDITOR_PANEL_MARK}]`, `#${LAYER_ID}`],
        solid: ground,
      });
    } finally {
      await c.evaluate(`(() => {
  document.querySelector("[${EDITOR_PANEL_MARK}]")?.removeAttribute(${JSON.stringify(EDITOR_PANEL_MARK)});
  const was = ${JSON.stringify(was)};
  for (const k of Object.keys(was)) {
    if (was[k] === null) delete liveIDEOptions[k];
    else liveIDEOptions[k] = was[k];
  }
  changedIdeOptions();
})()`);
    }
  },
};

// ---- Paste As Comment: before and after

// The page's clipboard calls answered from a text of the tool's own, so that the IDE never reads
// or writes the host's clipboard; put back by REAL_CLIPBOARD.
const FAKE_CLIPBOARD = (text) => `(() => {
  if (!window.tbRealRequest) {
    window.tbRealRequest = debugSocket.request;
    window.tbRealReadText = navigator.clipboard.readText;
    window.tbRealWriteText = navigator.clipboard.writeText;
  }
  const real = window.tbRealRequest.bind(debugSocket);
  const clip = { text: ${JSON.stringify(text)} };
  debugSocket.request = function (method, params, cb, ...rest) {
    if (method === "copyClipboardIDE") { clip.text = params.text; cb && cb({ body: {} }); return; }
    if (method === "readClipboardIDE") { cb && cb({ body: { text: clip.text, extraData: undefined } }); return; }
    return real(method, params, cb, ...rest);
  };
  navigator.clipboard.readText = () => Promise.resolve(clip.text);
  navigator.clipboard.writeText = () => Promise.resolve();
})()`;
const REAL_CLIPBOARD = `(() => {
  if (!window.tbRealRequest) return;
  debugSocket.request = window.tbRealRequest;
  navigator.clipboard.readText = window.tbRealReadText;
  navigator.clipboard.writeText = window.tbRealWriteText;
  delete window.tbRealRequest;
})()`;
// Three lines of text, the second blank, as another program would put them on the clipboard.
const PASTED = "Debug.Print Twice(6)\r\n\r\nDebug.Print Twice(7)";

// Helpers' Third with a blank line put in under its Debug.Print and the caret on it, and the same
// Sub after Paste As Comment of PASTED there, side by side with an arrow from one to the other.
const codePasteAsCommentShot = {
  out: CHAPTER_IMAGE("Paste_As_Comment"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Helpers.twin"]);
    const { reference, prefer, ignore } = c.shot;
    Object.assign(c.shot, { reference: null, prefer: null, ignore: null });
    let made;
    try {
      made = await editedThenUndone(c, async () => {
        const line = await newLineAfter(c, "Debug.Print Twice(5)", "");
        await setCursor(c, line, 9);
        const SUB = { code: "Public Sub Third()" };
        const before = await codeLines(c, "Paste_As_Comment-before", "Public Sub Third()", "End Sub", {
          anchors: { before: SUB },
        });
        await c.evaluate(FAKE_CLIPBOARD(PASTED));
        try {
          await setCursor(c, line, 9);
          await command(c, "tbEditor_ClipboardPasteAsComment");
          const pasted = await waitFor(
            c,
            () =>
              c.evaluate(
                `editor.getModel().getLinesContent().filter((l) => l.includes("' Debug.Print Twice(")).length === 2`,
              ),
            { timeout: 5000, interval: 100 },
          );
          if (!pasted) throw new Error("Paste As Comment put in no commented lines");
        } finally {
          await c.evaluate(REAL_CLIPBOARD);
        }
        await pressKey(c, "Escape");
        const after = await codeLines(c, "Paste_As_Comment-after", "Public Sub Third()", "End Sub", {
          anchors: { after: SUB },
        });
        return [before, { ...after, column: 1 }];
      });
    } finally {
      Object.assign(c.shot, { reference, prefer, ignore });
    }
    try {
      const { box } = await composite(c, made, [
        {
          type: "arrow",
          from: { of: { ref: "before" }, at: "right", dx: 10 },
          to: { of: { ref: "after" }, at: "left", dx: -4 },
        },
      ]);
      return await capture(c, "Paste_As_Comment", snapOut(box), { away: () => parkMouse(c) });
    } finally {
      await uncomposite(c);
    }
  },
};

// ---- Finding

const FIND = panelSel("FIND REPLACE");

// Find In Project from the end of Helpers, Find What typed as a person types it, and Find Next
// pressed once: the match after Helpers' last Twice is in Watcher, which the panel opens in a
// preview tab with the match selected. The panel floating where it opens, and the editor round it.
const codeFindProjectShot = {
  out: CHAPTER_IMAGE("Find_Project"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Helpers.twin"]);
    await caretOn(c, "End Module");
    const state = () =>
      c.evaluate(`(() => { const t = findReplacePanel._this; return {
  what: t.findWhatInput.value, project: t.findScopeProjectButton.checked, packages: !t.findInPackagesInput.disabled,
  options: [t.findWholeWordGroupInput, t.findMatchCaseGroupInput, t.findUsePatternMatchingInput, t.findUseRegExpInput].some((e) => e.checked) }; })()`);
    const click = async (expr) => {
      const r = await c.evaluate(
        `(() => { const e = ${expr}; const q = e && e.getBoundingClientRect(); return q && q.width ? { x: q.x + q.width / 2, y: q.y + q.height / 2 } : null; })()`,
      );
      if (!r) throw new Error(`nothing to click: ${expr}`);
      await clickAt(c, r.x, r.y);
    };
    try {
      await pressKey(c, "f", { ctrl: true, shift: true });
      if (!(await waitFor(c, () => rectOf(c, FIND), { timeout: 5000, interval: 100 }))) {
        throw new Error("Ctrl+Shift+F did not show the Find / Replace panel");
      }
      if (!(await state()).project) await click("findReplacePanel._this.findScopeProjectButton");
      await click("findReplacePanel._this.findWhatInput");
      await pressKey(c, "a", { ctrl: true });
      await typeText(c, "Twice");
      const s = await state();
      if (s.what !== "Twice" || !s.project || !s.packages || s.options) {
        throw new Error(`the Find / Replace panel is not as the picture needs it: ${JSON.stringify(s)}`);
      }
      // The search starts at the top of the current file: Find Next is pressed until the match it
      // selects is in Watcher, a file after Helpers in the project's order.
      const at = () =>
        c.evaluate(`(() => {
  const tab = document.querySelector("#codePanelTabs > .tabItemSelected .tabItemText")?.textContent.trim();
  const p = editor.getPosition();
  return { tab, line: p.lineNumber, column: p.column, selected: editor.getModel().getValueInRange(editor.getSelection()) };
})()`);
      let found = false;
      for (let press = 0; press < 6 && !found; press++) {
        const was = JSON.stringify(await at());
        await click(
          `[...document.querySelectorAll(${JSON.stringify(`${FIND} *`)})].find((b) => b.children.length === 0 && b.textContent.trim() === "Find Next")`,
        );
        const now = await waitFor(
          c,
          async () => {
            const a = await at();
            return JSON.stringify(a) !== was && a.selected === "Twice" && a;
          },
          { timeout: 10000, interval: 100 },
        );
        if (!now) throw new Error(`Find Next selected no further match: ${was}`);
        found = now.tab === "Watcher.twin";
      }
      if (!found) throw new Error("Find Next never selected Twice in Watcher");
      await frames(c);
      const ed = await editorPanelRect(c);
      // the floating panel moved inside the editor panel, as a person drags it there, so that the
      // picture holds nothing of the panels beside the editor
      await c.evaluate(`document.querySelector(${JSON.stringify(FIND)}).style.left = "${ed.x + 24}px"`);
      await frames(c);
      const panel = await rectOf(c, FIND);
      // from the editor panel's left to past the panel, short of the minimap (see comboEnd)
      const area = {
        x: ed.x,
        y: ed.y,
        width: panel.x + panel.width + 24 - ed.x,
        height: (await linesBox(c, 15, 15)).y + 4 - ed.y,
      };
      return await capture(c, "Find_Project", snapOut(area), { away: () => parkMouse(c) });
    } finally {
      await pressKey(c, "Escape");
      await closePanelIfShown(c, "FIND REPLACE");
      await closeTabs(c, [], { discard: true });
    }
  },
};

// Quick Replace (Alt+H) in Helpers: Monaco's find widget at the top right of the editor, its
// replace row shown, Twice typed as the text to find, the count of matches, and the matches marked
// in the code.
const codeQuickFindShot = {
  out: CHAPTER_IMAGE("Quick_Find"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Helpers.twin"]);
    await caretOn(c, "Public Function Twice", { offset: "Public Function ".length + 2 });
    const widget = `editor.getDomNode().querySelector(".find-widget")`;
    try {
      await pressKey(c, "h", { alt: true });
      const open = await waitFor(
        c,
        () =>
          c.evaluate(`(() => { const w = ${widget}; return !!w && w.classList.contains("visible") && w.classList.contains("replaceToggled") &&
  w.contains(document.activeElement); })()`),
        { timeout: 5000, interval: 100 },
      );
      if (!open) throw new Error("Alt+H did not show the find widget with its replace row");
      // the word typed into the box to find, over whatever an earlier search left there
      await pressKey(c, "a", { ctrl: true });
      await typeText(c, "Twice");
      const counted = await waitFor(
        c,
        () =>
          c.evaluate(`(() => { const w = ${widget}; return document.activeElement.value === "Twice" &&
  /\\d+ of \\d+/.test(w.querySelector(".matchesCount")?.textContent ?? "") && w.querySelector(".matchesCount").textContent; })()`),
        { timeout: 5000, interval: 100 },
      );
      if (!counted) throw new Error("typing Twice into the find widget counted no matches");
      const box = await settledBox(c, () =>
        c.evaluate(
          `(() => { const r = ${widget}.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
        ),
      );
      const ed = await editorBox(c);
      const last = await codePlace(c, "Debug.Print Twice(5)");
      const lines = await linesBox(c, 1, last.line);
      // to just past the widget, short of the minimap (see comboEnd)
      const area = {
        x: ed.x,
        y: ed.y,
        width: box.x + box.width + 8 - ed.x,
        height: Math.max(box.y + box.height, lines.y + lines.height) + 4 - ed.y,
      };
      return await capture(c, "Quick_Find", snapOut(area), { away: () => parkMouse(c) });
    } finally {
      await closeFindWidget(c);
    }
  },
};

// ---- Navigating

// Helpers with a bookmark on Twice's first line and one on Third's, made with Ctrl+B, and the
// glyph of the lower one named from below, the arrow straight up the glyph margin. The bookmarks
// are cleared after with the right-click menu's Clear Bookmarks (Project) command.
const codeBookmarksShot = {
  out: CHAPTER_IMAGE("Bookmarks"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Helpers.twin"]);
    const first = await codePlace(c, "Public Function Twice");
    try {
      for (const text of ["Public Function Twice", "Public Sub Third"]) {
        await caretOn(c, text, { offset: 4, top: first.line - 1 });
        await pressKey(c, "b", { ctrl: true });
      }
      await caretOn(c, "End Module", { top: first.line - 1 });
      const glyphs = await waitFor(
        c,
        () =>
          c.evaluate(`(() => {
  const g = [...document.querySelectorAll(".bookmarkActiveGlyph")].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
  return g.length === 2 ? g.sort((a, b) => a.y - b.y).map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height })) : null;
})()`),
        { timeout: 5000, interval: 100 },
      );
      if (!glyphs) throw new Error("Ctrl+B on two lines did not draw two bookmark glyphs");
      const end = await codePlace(c, "End Module");
      const code = await linesBox(c, first.line - 1, end.line);
      const lower = glyphs[1];
      const x = lower.x + lower.width / 2;
      const labelY = code.y + code.height + 40;
      // the label's left end under the glyph, the arrow up from its top edge: nothing of the label
      // is left of the editor
      const annotate = [
        {
          type: "label",
          text: "Bookmark",
          on: { rect: { x: lower.x - 4, y: labelY, width: 0, height: 0 } },
          side: "right",
          gap: 0,
        },
        { type: "arrow", from: { rect: { x, y: labelY - 16, width: 0, height: 0 } }, to: { rect: lower } },
      ];
      const area = { x: code.x, y: code.y, width: 560, height: code.height };
      return await annotatedClip(c, "Bookmarks", area, annotate);
    } finally {
      await command(c, "tbEditor_ClearBookmarksProject");
      await waitFor(c, () => c.evaluate(`document.querySelectorAll(".bookmarkActiveGlyph").length === 0`), {
        timeout: 3000,
        interval: 100,
      });
    }
  },
};

// The OUTLINE panel, floating, for Helpers, with its ... menu open (a real click on the button).
const codeOutlineMenuShot = annotatedPanelShot(
  "Outline_Menu",
  "OUTLINE",
  { width: 300, height: 180 },
  {
    setup: "code-chapter",
    out: CHAPTER_IMAGE("Outline_Menu"),
    before: (c) => openFile(c, CHAPTER_FILE("Helpers.twin")),
    async open(c) {
      const b = await rectOf(c, `${panelSel("OUTLINE")} .ellipsesIcon2`);
      if (!b) throw new Error("OUTLINE has no ... button");
      await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
      if (!(await menuOpened(c))) throw new Error("the ... button of OUTLINE opened no menu");
    },
  },
);

// ---- Diagnostics

// An error put into Helpers in the page (a line printing a name nothing declares, in Third), with
// Hints and Information switched on in DIAGNOSTICS by their commands, as the count buttons do; the
// error discarded and the switches put back after.
const DIAG_ERROR = "Debug.Print Undefined1";
// Waits for the project's counts of errors, warnings, hints and information messages, as the page
// keeps them for the Project Explorer's root (which DIAGNOSTICS shows when it is open), to be
// `want` for a second and a half: DIAGNOSTICS may be closed, its counters with it.
async function waitProjectCounts(c, want) {
  const counts = () =>
    c.evaluate(
      `["Error", "Warning", "Hint", "Info"].map((k) => fs.tree.rootFolder["cachedDiagnostics_child" + k + "Count"] ?? 0)`,
    );
  let since = 0;
  const ok = await waitFor(
    c,
    async () => {
      if ((await counts()).join() !== want.join()) {
        since = 0;
        return false;
      }
      since ||= Date.now();
      return Date.now() - since > 1500;
    },
    { timeout: 30000, interval: 300 },
  );
  if (!ok)
    throw new Error(`the project's diagnostics never settled at ${want.join(",")}: ${(await counts()).join(",")}`);
}
// With `layout`, the default layout first (before DIAGNOSTICS floats, never after).
async function diagnosticsWithError(c, { layout = true } = {}) {
  await chapterTabs(c, ["Helpers.twin"], { layout });
  await newLineAfter(c, "Debug.Print Twice(5)", DIAG_ERROR);
  await waitProjectCounts(c, [1, 4, 1, 1]);
  const shown = await c.evaluate("JSON.stringify(problemsPanelOptions)");
  c.shot.problemsShown = shown;
  if (!(await c.evaluate("problemsPanelOptions.showHints"))) await command(c, "tbProblems_ToggleShowHints");
  if (!(await c.evaluate("problemsPanelOptions.showInfos"))) await command(c, "tbProblems_ToggleShowInfos");
}
async function diagnosticsBack(c) {
  const was = c.shot.problemsShown ? JSON.parse(c.shot.problemsShown) : null;
  c.shot.problemsShown = null;
  if (was) {
    if ((await c.evaluate("problemsPanelOptions.showHints")) !== was.showHints)
      await command(c, "tbProblems_ToggleShowHints");
    if ((await c.evaluate("problemsPanelOptions.showInfos")) !== was.showInfos)
      await command(c, "tbProblems_ToggleShowInfos");
  }
  await closeTabs(c, [], { discard: true });
  await waitProjectCounts(c, [0, 4, 1, 1]);
}
// The box of the floating DIAGNOSTICS row holding `code`, once the panel lists a row of each kind.
const diagRow = (c, code) =>
  waitFor(
    c,
    () =>
      c.evaluate(`(() => {
  const rows = [...document.querySelectorAll(${JSON.stringify(`${DIAG} .problemNodeItem`)})];
  if (!["TB5079", "TB0003", "TB0016", "TB0012"].every((k) => rows.some((e) => e.textContent.includes(k)))) return null;
  const r = rows.find((e) => e.textContent.includes(${JSON.stringify(code)}))?.getBoundingClientRect();
  return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`),
    { timeout: 5000, interval: 100 },
  );

// DIAGNOSTICS floating, its rows of all four kinds in three files, the error's row selected with a
// real click, which shows Jump to issue and Help under it.
const codeDiagnosticsRowsShot = panelShot("Diagnostics_Rows", "PROBLEMS", [560, 360], {
  setup: "code-chapter",
  out: CHAPTER_IMAGE("Diagnostics_Rows"),
  before: diagnosticsWithError,
  async prepare(c) {
    const r = await diagRow(c, "TB5079");
    if (!r) throw new Error("DIAGNOSTICS has no row for the error");
    await clickAt(c, r.x + 60, r.y + r.height / 2);
    if (!(await waitFor(c, () => rectOf(c, `${DIAG} .problemButtonJump`), { timeout: 3000, interval: 50 }))) {
      throw new Error("a click on the error's row showed no Jump to issue button");
    }
    await frames(c);
  },
  restore: diagnosticsBack,
});

// The same panel with its right-click menu open over the error's row.
const codeDiagnosticsMenuShot = annotatedPanelShot(
  "Diagnostics_Menu",
  "PROBLEMS",
  { width: 560, height: 360 },
  {
    setup: "code-chapter",
    out: CHAPTER_IMAGE("Diagnostics_Menu"),
    // the panel floats before this runs: the layout is left as it is
    before: (c) => diagnosticsWithError(c, { layout: false }),
    async open(c) {
      const r = await diagRow(c, "TB5079");
      if (!r) throw new Error("DIAGNOSTICS has no row for the error");
      await rightClickAt(c, r.x + 60, r.y + r.height / 2);
      if (!(await menuOpened(c))) throw new Error("a right-click on a DIAGNOSTICS row opened no menu");
    },
    after: diagnosticsBack,
  },
);

// The Object Browser, opened from the code with only a caret (so its search is empty), with
// Inventory chosen in Components and Total in Members by real clicks, so that the Description shows
// a function's declaration and the line it is on. The dialog's own colours are the same in every
// theme; only its title bar follows the theme. It opens with its default settings in every IDE the
// tool starts: the setting OBJECT_BROWSER is answered "no saved value" (scripts/lib/tb-defaults.mjs).
const obRow = (c, label, name) =>
  c.evaluate(`(() => {
  const b = window.__twinBasicObjectBrowser?.element.querySelector('.tbob-listbox[aria-label=${JSON.stringify(label)}]');
  const r = b && [...b.querySelectorAll(".tbob-item")].find((e) => e.querySelector(".tbob-itemname")?.textContent === ${JSON.stringify(name)});
  if (!r) return null;
  const q = r.getBoundingClientRect();
  return { x: q.x + q.width / 2, y: q.y + q.height / 2 };
})()`);
const codeObjectBrowserShot = {
  out: CHAPTER_IMAGE("Object_Browser"),
  setup: "code-chapter",
  async take({ c }) {
    await chapterTabs(c, ["Inventory.twin"]);
    await caretOn(c, "Public Function Total(", { offset: 4 });
    return inDialog(c, { command: "tbShowObjectBrowser", title: "Object Browser", close: "Close" }, async () => {
      for (const [label, name] of [
        ["Components", "Inventory"],
        ["Members", "Total"],
      ]) {
        const p = await obRow(c, label, name);
        if (!p) throw new Error(`the Object Browser's ${label} list has no ${name}`);
        await clickAt(c, p.x, p.y);
        await dialogStill(c);
      }
      const text = await c.evaluate(`document.querySelector(".tbob-description").innerText`);
      if (!text.includes("Total(ByVal taxRate As Double) As Double")) {
        throw new Error(`the Description does not show Total: ${JSON.stringify(text)}`);
      }
      return dialogShot(c, "Object_Browser");
    });
  },
};

const codeChapterShots = [
  codeEditorPanelShot,
  codeTabsStatesShot,
  codeTabMenuShot,
  codeComboListsShot,
  codeContextMenuShot,
  codePaletteShot,
  // the Edit and View menus are shown as they are while a person types code
  menuShot("Menu_Edit", "Edit", null, { setup: "code-chapter", before: focusCode }),
  menuShot("Menu_View", "View", null, { setup: "code-chapter", before: focusCode }),
  tornViewMenuShot,
  codeCombosShot,
  signatureShot("SignatureHelp", { after: "Dim i As Long", nth: 2, call: "i = InStr", sigs: 2 }),
  signatureShot("SignatureHelp_Expanded", { after: "count = 0", call: "MsgBox", sigs: 1, expand: true }),
  codeHoverShot,
  codeHintsShot,
  codePasteAsCommentShot,
  codeFindProjectShot,
  codeQuickFindShot,
  codeBookmarksShot,
  codeOutlineMenuShot,
  codeDiagnosticsRowsShot,
  codeDiagnosticsMenuShot,
  codeObjectBrowserShot,
];

// ---- the "Running and debugging" chapter (setup debugging): the Writing code chapter's project,
// FeatureTour, with test/shots/debugging's Checks module as well. Main calls Inventory.Total,
// whose loop line takes the breakpoint; the program prints one line on the loop's first pass.
// Every picture starts from nothing running, no breakpoint, no watch, an empty DEBUG CONSOLE and
// the default layout (debugReset), and leaves it so. The DEBUG CONSOLE's line times and the time
// a line took change from run to run: they are set in the page once the real ones are shown, as
// the CodeLens pictures' are.

const DEBUG_IMAGE = (name) => `IDE/Debugging/Images/${name}.png`;
const LOOP_LINE = "subtotal = subtotal + items(i).Quantity * price";
const isPaused = (c) => c.evaluate("!!context.atBreakpoint?.value");

// The value a panel's tree shows for the row at `names` (from the top), or null.
const treeValue = (c, panel, names) =>
  c.evaluate(`(() => {
  let f = ${panel}.tree.rootFolder;
  for (const n of ${JSON.stringify(names)}) f = f && Object.values(f.entries || {}).find((e) => e.name === n);
  return f ? ((f.customRenderData || {}).value ?? null) : null;
})()`);

// The text of the WATCHES panel: each row's expression, value and type on lines of their own.
const watchesText = (c) =>
  c.evaluate(String.raw`watchPanel.tree.sectionHeader.parentNode.innerText.replace(/\n{2,}/g, "\n")`);

// An object's address changes from run to run: each one the page shows is set to OBJECT_ADDRESS,
// in the page, once the real ones are shown.
const OBJECT_ADDRESS = "441954992";
const fixObjectAddresses = (c) =>
  c.evaluate(String.raw`(() => {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.nodeValue.includes("{object: ")) n.nodeValue = n.nodeValue.replace(/\{object: \d+\}/g, "{object: ${OBJECT_ADDRESS}}");
  }
})()`);

// The DEBUG CONSOLE emptied with its own button.
async function clearConsole(c) {
  if (await c.evaluate("debugConsoleContent.dataNodes.length === 0")) return;
  const clear = await rectOf(c, '[title="Clear Debug Console"]');
  if (!clear) throw new Error("the DEBUG CONSOLE has no Clear button");
  await clickAt(c, clear.x + clear.width / 2, clear.y + clear.height / 2);
  if (!(await waitFor(c, () => c.evaluate("debugConsoleContent.dataNodes.length === 0"), { timeout: 5000 }))) {
    throw new Error("the DEBUG CONSOLE was not cleared");
  }
  await parkMouse(c);
}

// Nothing running, no breakpoint, no watch, no tab, the default layout and an empty console.
async function debugReset(c) {
  await resetUi(c);
  await removePointer(c);
  for (let i = 0; i < 3 && (await codeExecuting(c)); i++) {
    await command(c, "tbDebug_Stop");
    await waitFor(c, async () => !(await codeExecuting(c)), { timeout: 15000, interval: 100 });
  }
  if (await codeExecuting(c)) throw new Error("the program would not end");
  await command(c, "tbDebug_BreakpointsClear");
  await command(c, "tbWatches_Clear");
  await closeTabs(c, [], { discard: true });
  await defaultLayout(c);
  await clearConsole(c);
  await frames(c);
}

// A watch added with Debug > Add Watch..., its expression typed and entered.
async function addWatch(c, expression) {
  await command(c, "tbWatches_Add");
  const box = await waitFor(c, () => c.evaluate(`document.activeElement?.placeholder === "Expression to watch"`), {
    timeout: 5000,
    interval: 50,
  });
  if (!box) throw new Error("Add Watch... opened no box");
  await typeText(c, expression);
  await pressKey(c, "Enter");
  const added = await waitFor(
    c,
    () =>
      c.evaluate(
        `Object.values(watchPanel.tree.rootFolder.entries || {}).some((e) => e.name === ${JSON.stringify(expression)})`,
      ),
    { timeout: 5000, interval: 50 },
  );
  if (!added) throw new Error(`the watch ${expression} was not added`);
}

// Waits for the program to be paused with `test` true; throws naming `what` otherwise.
async function waitStop(c, test, what) {
  const ok = await waitFor(c, async () => (await isPaused(c)) && (await test()), { timeout: 60000, interval: 150 });
  if (!ok) throw new Error(`the program did not stop ${what}`);
  await frames(c);
}

// Main run with a breakpoint on Total's loop line (and on `also`, if given), stopped there on
// the loop's first pass (`pass` 1, i = 0) or its second (`pass` 2, i = 1), when the first has
// printed its line. Inventory is open; `before` runs before Start.
async function pausedInTotal(c, { pass = 1, also = null, before = null } = {}) {
  await openFile(c, CHAPTER_FILE("Inventory.twin"));
  await breakpointOn(c, LOOP_LINE);
  if (also) await breakpointOn(c, also);
  if (before) await before(c);
  await clearConsole(c);
  await startRun(c);
  const iIs = (v) => async () => (await treeValue(c, "variablesPanel", ["Locals", "i"])) === v;
  await waitStop(c, iIs("0"), "at the breakpoint in Total");
  if (pass === 2) {
    await command(c, "tbDebug_StartOrContinue");
    // the console's text, whether or not the layout shows it
    const printed = async () =>
      (await c.evaluate(`document.querySelector(".debugConsoleOuter")?.textContent ?? ""`)).includes(": Widget") &&
      (await iIs("1")());
    await waitStop(c, printed, "on the loop's second pass");
  }
  // the panels fill in turn: wait for the call stack's two frames
  const frames2 = await waitFor(
    c,
    () =>
      c.evaluate(
        `Object.values(liveStackTraceInfo).some((t) => Object.values(t || {}).filter((f) => f && f.name).length >= 2)`,
      ),
    { timeout: 10000, interval: 100 },
  );
  if (!frames2) throw new Error("the Call Stack never showed Total and Main");
}

// A layout set in the page and saved nowhere.
async function useLayout(c, layout) {
  if (!(await c.evaluate(`restorePanelLayout(${JSON.stringify(JSON.stringify(layout))})`))) {
    throw new Error("the page refused the layout");
  }
  await frames(c);
}
const LAYOUT_ROWS = (bottom, size) => ({
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    { id: "EDITOR", variableSize: true, size: "0%" },
    { type: "vertical", variableSize: false, size, content: bottom },
  ],
});
// the editor with its panels below it, each `[id, size]` and the last taking the rest
const panelsRow = (panels) =>
  panels.map(([id, size], i) =>
    i === panels.length - 1 ? { id, variableSize: true, size: "0%" } : { id, variableSize: false, size },
  );
const PAUSED_LAYOUT = LAYOUT_ROWS(
  panelsRow([["DEBUG CONSOLE", "30%"], ["CALL STACK", "22%"], ["VARIABLES", "24%"], ["WATCHES"]]),
  "34%",
);
const STOP_LAYOUT = LAYOUT_ROWS(panelsRow([["CALL STACK", "42%"], ["VARIABLES"]]), "23%");
// the TOOLBOX, empty beside code, wide enough for labels on the editor's left
const GLYPHS_LAYOUT = {
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    {
      type: "vertical",
      variableSize: true,
      size: "0%",
      content: [
        { id: "TOOLBOX", variableSize: false, size: "22%" },
        { id: "EDITOR", variableSize: true, size: "0%" },
      ],
    },
  ],
};

// The box of the docked panel headed `title` (EDITOR 1, CALL STACK...).
const panelBox = (c, title) =>
  c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === ${JSON.stringify(title)});
  const r = h?.closest(".toolWindowContainer")?.getBoundingClientRect();
  return r && r.width ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

// The whole window paused in Total on the loop's second pass, in a layout with the DEBUG
// CONSOLE, CALL STACK, VARIABLES and WATCHES under the editor; two watches.
const debugPausedPanelsShot = {
  out: DEBUG_IMAGE("Paused_Panels"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      await useLayout(c, PAUSED_LAYOUT);
      await pausedInTotal(c, {
        pass: 2,
        before: async (c) => {
          await addWatch(c, "subtotal");
          await addWatch(c, "items(i).Quantity");
        },
      });
      const watched = await waitFor(c, async () => (await watchesText(c)).includes("items(i).Quantity:\n8\n"), {
        timeout: 10000,
        interval: 100,
      });
      if (!watched) {
        const shown = await watchesText(c);
        throw new Error(`the watches never showed their values: ${JSON.stringify(shown)}`);
      }
      await c.evaluate(
        `editor.setScrollTop(editor.getTopForLineNumber(${(await codePlace(c, "Public Function Total")).line}))`,
      );
      await fixObjectAddresses(c);
      await frames(c);
      return await capture(c, "Paused_Panels", snapOut({ x: 0, y: 0, ...IDE_SIZE }), { away: () => parkMouse(c) });
    } finally {
      await debugReset(c);
    }
  },
};

// FillTable run with F6 and stopped by its Subscript error: the editor with the error panel
// under the failing line, and CALL STACK and VARIABLES under the editor.
const debugErrorPanelShot = {
  out: DEBUG_IMAGE("Error_Panel"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      return await atSize(c, 1100, 700, async () => {
        await useLayout(c, STOP_LAYOUT);
        await openFile(c, CHAPTER_FILE("Checks.twin"));
        await caretOn(c, "For i = 1 To 6", { offset: 4 });
        await command(c, "tbDebug_RunOrPreview");
        await waitStop(
          c,
          async () =>
            (await c.evaluate(`document.querySelectorAll(".errorWidgetButton").length`)) === 4 &&
            (await treeValue(c, "variablesPanel", ["Locals", "idx"])) === "7",
          "at the Subscript error",
        );
        await c.evaluate(
          `editor.setScrollTop(editor.getTopForLineNumber(${(await codePlace(c, "Public Sub FillTable")).line}))`,
        );
        await frames(c);
        const ed = await panelBox(c, "EDITOR 1");
        const vars = await panelBox(c, "VARIABLES");
        if (!ed || !vars) throw new Error("the editor or VARIABLES is not in the layout");
        const area = { x: 0, y: ed.y, width: 1100, height: vars.y + vars.height - ed.y };
        return capture(c, "Error_Panel", snapOut(area, 1100, 700), { away: () => parkMouse(c) });
      });
    } finally {
      await debugReset(c);
    }
  },
};

// Inventory at Total with a breakpoint on the loop line and the mouse resting in the margin of
// the line above, which shows the faint dot there; a pointer drawn at the mouse, and the two
// dots named by labels in the empty TOOLBOX on the editor's left.
const debugBreakpointGlyphsShot = {
  out: DEBUG_IMAGE("Breakpoint_Glyphs"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      await useLayout(c, GLYPHS_LAYOUT);
      await openFile(c, CHAPTER_FILE("Inventory.twin"));
      const bp = await breakpointOn(c, LOOP_LINE);
      const first = (await codePlace(c, "Public Function Total")).line;
      await caretOn(c, "Public Sub Add", { top: first });
      const above = bp - 1;
      const at = await c.evaluate(`(() => {
  const e = editor.getDomNode().getBoundingClientRect();
  const l = editor.getLayoutInfo();
  const lh = editor.getOption(monaco.editor.EditorOption.lineHeight);
  const y = e.y + editor.getTopForLineNumber(${above}) - editor.getScrollTop() + lh / 2;
  return { x: e.x + l.glyphMarginLeft + l.glyphMarginWidth - 3, y: y + 3 };
})()`);
      await mouseMove(c, at.x - 6, at.y);
      await mouseMove(c, at.x, at.y);
      const ghost = await waitFor(c, () => rectOf(c, ".breakpointInactiveGlyph"), { timeout: 5000, interval: 50 });
      if (!ghost) throw new Error("the margin showed no faint dot under the mouse");
      await drawPointer(c, at);
      const code = await linesBox(c, first + 3, bp + 4);
      const ed = await editorBox(c);
      const left = ed.x - 64;
      const dot = await rectOf(c, ".breakpointActiveGlyph");
      const mid = (r) => r.y + r.height / 2;
      const annotate = [
        { type: "label", text: "Breakpoint", on: POINT(left, mid(dot) + 16), side: "left", gap: 0 },
        { type: "arrow", from: POINT(left + 4, mid(dot) + 16), to: { css: ".breakpointActiveGlyph" } },
        { type: "label", text: "Faint dot", on: POINT(left, mid(ghost) - 16), side: "left", gap: 0 },
        { type: "arrow", from: POINT(left + 4, mid(ghost) - 16), to: { css: ".breakpointInactiveGlyph" } },
      ];
      const area = { x: ed.x, y: code.y, width: 560, height: code.height };
      return await annotatedClip(c, "Breakpoint_Glyphs", area, annotate, { away: null });
    } finally {
      await removePointer(c);
      await mouseMove(c, 2, IDE_SIZE.height - 10);
      await debugReset(c);
    }
  },
};

// The first colour of the element `sel` and its ancestors that is not transparent: the ground
// a cut-out of it is put on.
const groundOf = (c, sel) =>
  c.evaluate(`(() => {
  for (let e = document.querySelector(${JSON.stringify(sel)}); e; e = e.parentElement) {
    const k = getComputedStyle(e).backgroundColor;
    if (!/^rgba\\(.*, 0\\)$/.test(k) && k !== "transparent") return k;
  }
  return null;
})()`);

// The open file scrolled so that the line holding `text` is the first shown.
async function scrollToLine(c, text) {
  await c.evaluate(`editor.setScrollTop(editor.getTopForLineNumber(${(await codePlace(c, text)).line}))`);
  await frames(c);
}

// Main run with a breakpoint on its last line, stopped there once Locals holds `first`.
async function pausedInMain(c) {
  await openFile(c, CHAPTER_FILE("MainModule.twin"));
  await breakpointOn(c, "Debug.Print first.Quantity");
  await clearConsole(c);
  await startRun(c);
  await waitStop(c, async () => (await treeValue(c, "variablesPanel", ["Locals", "first"])) !== null, "in Main");
}

// The node of a panel's tree at `names` (from the top), as an expression for the page.
const treeNode = (panel, names) =>
  `(() => { let f = ${panel}.tree.rootFolder; for (const n of ${JSON.stringify(names)}) f = f && Object.values(f.entries || {}).find((e) => e.name === n); return f || null; })()`;

// A folder of a panel's tree expanded (or collapsed, with `open` false) by a click on its
// plus (or minus) box, as a person does it, once its rows show. A click flips the folder at
// once, and the panel draws it again when its parts arrive, from the expanded state it keeps
// for each path: the flip does not always hold, so the click is made again until it does.
async function toggleRow(c, panel, names, open = true) {
  const node = treeNode(panel, names);
  const there = () =>
    c.evaluate(
      `(() => { const f = ${node}; return !!f && f.isCollapsed === ${!open} && (${!open} || Object.keys(f.entries || {}).length > 0); })()`,
    );
  for (let attempt = 0; attempt < 4; attempt++) {
    if ((await there()) && (await sleep(500), await there())) {
      await parkMouse(c);
      await frames(c);
      return;
    }
    const at = await c.evaluate(`(() => {
  const d = ${node}?.innerDiv?.querySelector(".treeNodeIcon");
  const r = d?.getBoundingClientRect();
  return r && r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
})()`);
    if (!at) throw new Error(`the ${panel} has no row ${names.join(" > ")}`);
    await clickAt(c, at.x, at.y);
    await waitFor(c, there, { timeout: 3000, interval: 50 });
  }
  throw new Error(`four clicks did not ${open ? "expand" : "collapse"} ${names.join(" > ")}`);
}

// A line typed into the DEBUG CONSOLE's input row and entered, once the console shows the
// time it took. The text is put in the row whole: a space typed while the row's completion
// list is open accepts the list's first entry.
async function consoleRun(c, line) {
  const taken = async () => ((await consoleText(c)).match(/\(time taken: /g) || []).length;
  const before = await taken();
  await c.evaluate(`(() => { const i = debugConsoleEntry; i.focus(); i.value = ${JSON.stringify(line)}; })()`);
  await pressKey(c, "Enter");
  if (!(await waitFor(c, async () => (await taken()) > before, { timeout: 15000, interval: 100 }))) {
    throw new Error(`the console never finished ${JSON.stringify(line)}`);
  }
  await frames(c);
}

// Inventory paused at its loop line on the loop's first pass, with a second breakpoint on the
// function's last line: the editor, and CALL STACK and VARIABLES under it.
const debugPausedLineShot = {
  out: DEBUG_IMAGE("Paused_Line"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      return await atSize(c, 1100, 700, async () => {
        await useLayout(c, STOP_LAYOUT);
        await pausedInTotal(c, { also: "Total = subtotal" });
        await scrollToLine(c, "Public Function Total");
        await fixObjectAddresses(c);
        await frames(c);
        const ed = await panelBox(c, "EDITOR 1");
        const vars = await panelBox(c, "VARIABLES");
        if (!ed || !vars) throw new Error("the editor or VARIABLES is not in the layout");
        const area = { x: 0, y: ed.y, width: 1100, height: vars.y + vars.height - ed.y };
        return capture(c, "Paused_Line", snapOut(area, 1100, 700), { away: () => parkMouse(c) });
      });
    } finally {
      await debugReset(c);
    }
  },
};

// The toolbar's run and step buttons while Inventory is paused, cut out on the toolbar's own
// ground (its other controls left out), each button that works named by a label below, the
// labels in a column at the right, the rightmost button's highest, so that no arrow crosses
// another.
const RUN_BUTTONS = ["playIcon", "pauseIcon", "stopIcon", "debugStepOverIcon", "debugStepIntoIcon", "debugStepOutIcon"];
const debugToolbarPausedShot = {
  out: DEBUG_IMAGE("Toolbar_Paused"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      await pausedInTotal(c);
      const bar = await toolbarRect(c);
      const ground = await groundOf(c, "#playIcon");
      if (!ground) throw new Error("the toolbar has no background colour");
      const ids = ["debugStepOutIcon", "debugStepIntoIcon", "debugStepOverIcon", "stopIcon", "playIcon"];
      const names = ["Step Out", "Step Into", "Step Over", "Stop", "Continue"];
      const boxes = [];
      for (const id of ids) {
        const r = await rectOf(c, `#${id}`);
        if (!r) throw new Error(`the toolbar has no #${id}`);
        boxes.push(r);
      }
      const live = await c.evaluate(
        `${JSON.stringify(ids)}.every((id) => !document.getElementById(id).classList.contains("disabledCommand")) && document.getElementById("pauseIcon").classList.contains("disabledCommand")`,
      );
      if (!live) throw new Error("the toolbar's buttons are not as they are at a stop");
      const right = boxes[0].x + boxes[0].width + 28;
      const below = bar.y + bar.height;
      const annotate = ids.flatMap((id, i) => {
        const y = below + 22 + 26 * i;
        return [
          { type: "label", text: names[i], on: POINT(right, y), side: "right", gap: 0 },
          { type: "arrow", from: POINT(right - 4, y), to: { css: `#${id}` }, elbow: true },
        ];
      });
      const left = boxes[4].x - 12;
      const area = { x: left, y: bar.y, width: right - left, height: bar.height };
      return await annotatedClip(c, "Toolbar_Paused", area, annotate, {
        keep: [...RUN_BUTTONS.map((id) => `#${id}`), `#${LAYER_ID}`],
        solid: ground,
      });
    } finally {
      await debugReset(c);
    }
  },
};

// The status bar's box for a program that the program started (Checks' PingLater, a ping with
// no window, typed into the console with nothing running), its menu open above it: the status
// bar from a little left of the box to a little right of it, cut out on the window's ground. The box
// names the process id, which changes from run to run: it is set in the page to PROCESS_ID.
// The ping is ended with the menu's Terminate, or by its id if the box has gone.
const PROCESS_BOX = "#runningProcessesContainer > .runningProcessOuter";
const PROCESS_ID = "10432";
const debugProcessBoxShot = {
  out: DEBUG_IMAGE("Process_Box"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    let pid = null;
    try {
      await consoleRun(c, "PingLater");
      if (!(await waitFor(c, () => rectOf(c, PROCESS_BOX), { timeout: 15000, interval: 100 }))) {
        throw new Error("PingLater put no PROCESS box in the status bar");
      }
      pid = Number((await consoleText(c)).match(/\[SHELL\] process (\d+) started/)?.[1]) || null;
      await c.evaluate(
        `document.querySelector(${JSON.stringify(`${PROCESS_BOX} .runningProcess`)}).textContent = "PROCESS ${PROCESS_ID}: RUNNING"`,
      );
      await frames(c);
      const box = await rectOf(c, PROCESS_BOX);
      await clickAt(c, box.x + box.width / 2, box.y + box.height / 2);
      if (!(await menuOpened(c))) throw new Error("a click on the PROCESS box opened no menu");
      const menu = await rectOf(c, "#contextMenu");
      const bar = await rectOf(c, "#rootStatusBar");
      const ground = await c.evaluate("getComputedStyle(document.body).backgroundColor");
      const left = Math.min(box.x, menu.x) - 24;
      const top = menu.y - 12;
      const right = Math.max(box.x + box.width, menu.x + menu.width) + 160;
      const area = { x: left, y: top, width: right - left, height: bar.y + bar.height - top };
      return await capture(c, "Process_Box", snapOut(area), {
        keep: ["#rootStatusBar", "#contextMenu"],
        solid: ground,
        away: () => parkMouse(c),
      });
    } finally {
      await endPing(c, pid);
      await debugReset(c);
    }
  },
};

// The ping PingLater started ended: with Terminate on its box's menu while the box is there,
// else by its process id.
async function endPing(c, pid) {
  await closeMenus(c);
  const box = await rectOf(c, PROCESS_BOX);
  if (box) {
    await clickAt(c, box.x + box.width / 2, box.y + box.height / 2);
    if (await menuOpened(c)) {
      const t = (await menuItems(c)).find((i) => i.text === "Terminate");
      if (t) await clickAt(c, t.x + t.width / 2, t.y + t.height / 2);
    }
    await waitFor(c, async () => !(await rectOf(c, PROCESS_BOX)), { timeout: 15000, interval: 100 });
    await closeMenus(c);
  }
  if (pid) killTree(pid);
}

// VARIABLES floated on its own, `width` by `height`.
const floatVariables = (c, width = 420, height = 214) => floatPanel(c, "VARIABLES", { width, height });

// Main paused on its last line, VARIABLES floated with the user-defined type `first` expanded.
const debugVariablesExpandedShot = {
  out: DEBUG_IMAGE("Variables_Expanded"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      await pausedInMain(c);
      await toggleRow(c, "variablesPanel", ["Locals", "first"]);
      const box = await floatVariables(c);
      await fixObjectAddresses(c);
      await frames(c);
      return await capture(c, "Variables_Expanded", snapOut(box), { away: () => parkMouse(c) });
    } finally {
      if (await c.evaluate(`${treeNode("variablesPanel", ["Locals", "first"])}?.isCollapsed === false`)) {
        await toggleRow(c, "variablesPanel", ["Locals", "first"], false);
      }
      await unfloatPanel(c, "VARIABLES");
      await debugReset(c);
    }
  },
};

// Total paused on the loop's second pass: VARIABLES floated, `subtotal`'s value double-clicked
// and its text box open (`edit`); or VARIABLES docked at the editor's right, the mouse resting
// on `subtotal`'s row and its tooltip shown, the top of the panel and the tooltip cut out on
// the panel's ground (a floating panel is drawn over the tooltip). The tooltip names the
// value's address, which changes from run to run: it is set in the page to POINTER_TEXT.
const POINTER_TEXT = "(&H0019F3A4)";
const TIP_MARK = "data-tb-shot-tip";
const PANEL_MARK = "data-tb-shot-panel";
const TIP_LAYOUT = {
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    {
      type: "vertical",
      variableSize: true,
      size: "0%",
      content: [
        { id: "VARIABLES", variableSize: false, size: "33%" },
        { id: "EDITOR", variableSize: true, size: "0%" },
      ],
    },
  ],
};
function variablesRowShot(name, { edit }) {
  return {
    out: DEBUG_IMAGE(name),
    setup: "debugging",
    async take({ c }) {
      await debugReset(c);
      try {
        await pausedInTotal(c, { pass: 2 });
        if (!edit) await useLayout(c, TIP_LAYOUT);
        await fixObjectAddresses(c);
        let box;
        if (edit) box = await floatVariables(c, 400, 236);
        else {
          const panel = await panelBox(c, "VARIABLES");
          if (!panel) throw new Error("VARIABLES is not in the layout");
          box = { ...panel, height: 250 };
          await c.evaluate(
            `[...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "VARIABLES").closest(".toolWindowContainer").setAttribute(${JSON.stringify(PANEL_MARK)}, "")`,
          );
        }
        const row = `${treeNode("variablesPanel", ["Locals", "subtotal"])}?.innerDiv`;
        const at = await c.evaluate(`(() => {
  const v = ${row}?.querySelector(".variableValue")?.getBoundingClientRect();
  const n = ${row}?.querySelector(".variableName")?.getBoundingClientRect();
  return v && n ? { value: { x: v.x + v.width / 2, y: v.y + v.height / 2 }, name: { x: n.x + n.width / 2, y: n.y + n.height / 2 } } : null;
})()`);
        if (!at) throw new Error("VARIABLES has no row for subtotal");
        if (edit) {
          // the first click of the two draws the row again, which can lose the double-click:
          // it is made again until the box opens
          let open = false;
          for (let attempt = 0; attempt < 3 && !open; attempt++) {
            await clickAt(c, at.value.x, at.value.y);
            await clickAt(c, at.value.x, at.value.y, { clickCount: 2 });
            open = await waitFor(
              c,
              () =>
                c.evaluate(
                  `document.activeElement?.tagName === "INPUT" && !!document.activeElement.closest(${JSON.stringify(panelSel("VARIABLES"))})`,
                ),
              { timeout: 3000, interval: 50 },
            );
          }
          if (!open) throw new Error("a double-click on subtotal's value opened no text box");
          await fixObjectAddresses(c);
          await frames(c);
          return await capture(c, name, snapOut(box), { away: () => parkMouse(c) });
        }
        await mouseMove(c, at.name.x - 4, at.name.y);
        await mouseMove(c, at.name.x, at.name.y);
        // The tooltip is laid out, hidden, as soon as the mouse rests, and placed again when it
        // is shown (class visibleTooltip) about a second later, then fades in: its box once it
        // is shown and its fade has ended, else null.
        const tipBox = () =>
          c.evaluate(`(() => {
  const t = document.getElementById("hoverTooltip");
  if (!t?.classList.contains("visibleTooltip") || t.getAnimations({ subtree: true }).length) return null;
  t.setAttribute(${JSON.stringify(TIP_MARK)}, "");
  const walk = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) n.nodeValue = n.nodeValue.replace(/\\(&H[0-9A-F]+\\)/, ${JSON.stringify(POINTER_TEXT)});
  const r = t.getBoundingClientRect();
  return r.width ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);
        if (!(await waitFor(c, tipBox, { timeout: 8000, interval: 100 }))) {
          throw new Error("resting on subtotal's row showed no tooltip");
        }
        const shown = await settledBox(c, tipBox);
        const ground = await groundOf(c, `[${PANEL_MARK}] .sectionBody`);
        const png = await capture(c, name, snapOut(grow(union(box, shown), 8)), {
          keep: [`[${PANEL_MARK}]`, `[${TIP_MARK}]`],
          solid: ground,
        });
        const still = await tipBox();
        if (JSON.stringify(still) !== JSON.stringify(shown)) {
          throw new Error(
            `the tooltip moved during the capture: ${JSON.stringify(shown)}, then ${JSON.stringify(still)}`,
          );
        }
        return png;
      } finally {
        await pressKey(c, "Escape");
        await c.evaluate(`(() => {
  document.querySelector("[${TIP_MARK}]")?.removeAttribute(${JSON.stringify(TIP_MARK)});
  document.querySelector("[${PANEL_MARK}]")?.removeAttribute(${JSON.stringify(PANEL_MARK)});
})()`);
        if (edit) await unfloatPanel(c, "VARIABLES");
        await debugReset(c);
      }
    },
  };
}

// WATCHES floated with four watches, one an expression the compiler refuses: while Total is
// paused on the loop's second pass, or (`ended`) once the program has been ended there.
const WATCHES = ["items(i).Name", "items(i).Quantity", "subtotal", "subtotal *"];
function watchesShot(name, { ended }) {
  return {
    out: DEBUG_IMAGE(name),
    setup: "debugging",
    async take({ c }) {
      await debugReset(c);
      try {
        await pausedInTotal(c, {
          pass: 2,
          before: async (c) => {
            for (const w of WATCHES) await addWatch(c, w);
          },
        });
        const evaluated = await waitFor(
          c,
          async () => {
            const t = await watchesText(c);
            return t.includes("(compile error") && t.includes('"Gadget"') && t;
          },
          { timeout: 10000, interval: 100 },
        );
        if (!evaluated) throw new Error(`the watches were never evaluated: ${JSON.stringify(await watchesText(c))}`);
        if (ended) {
          await stopRun(c);
          const gone = await waitFor(
            c,
            async () => ((await watchesText(c)).match(/not available/g) || []).length === WATCHES.length,
            { timeout: 10000, interval: 100 },
          );
          if (!gone)
            throw new Error(`the watches did not all read not available: ${JSON.stringify(await watchesText(c))}`);
        }
        const box = await floatPanel(c, "WATCHES", { width: 520, height: 128 });
        return await capture(c, name, snapOut(box), { away: () => parkMouse(c) });
      } finally {
        await unfloatPanel(c, "WATCHES");
        await debugReset(c);
      }
    },
  };
}

// Total paused on the loop's first pass, Main's row of CALL STACK clicked: MainModule's line
// highlighted with no arrow, VARIABLES showing Main's variables.
const debugCallStackFramesShot = {
  out: DEBUG_IMAGE("CallStack_Frames"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      return await atSize(c, 1100, 700, async () => {
        await useLayout(c, STOP_LAYOUT);
        await pausedInTotal(c);
        const at = await c.evaluate(`(() => {
  for (const t of Object.values(callStackPanel.tree.rootFolder.entries)) {
    for (const f of Object.values(t.entries || {})) {
      const d = f.innerDiv;
      if (d && /^Main\\n/.test(d.innerText)) { const r = d.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }
    }
  }
  return null;
})()`);
        if (!at) throw new Error("CALL STACK has no row for Main");
        await clickAt(c, at.x, at.y);
        const moved = await waitFor(
          c,
          async () =>
            (await c.evaluate(`editor.getModel().getLinesContent().some((l) => l.includes("Public Sub Main"))`)) &&
            (await treeValue(c, "variablesPanel", ["Locals", "first"])) !== null,
          { timeout: 10000, interval: 100 },
        );
        if (!moved) throw new Error("a click on Main in CALL STACK did not show Main");
        await c.evaluate("editor.setScrollTop(0)");
        await parkMouse(c);
        await fixObjectAddresses(c);
        await frames(c);
        const ed = await panelBox(c, "EDITOR 1");
        const vars = await panelBox(c, "VARIABLES");
        if (!ed || !vars) throw new Error("the editor or VARIABLES is not in the layout");
        const area = { x: 0, y: ed.y, width: 1100, height: vars.y + vars.height - ed.y };
        return capture(c, "CallStack_Frames", snapOut(area, 1100, 700), { away: () => parkMouse(c) });
      });
    } finally {
      await debugReset(c);
    }
  },
};

// Total paused on the loop's second pass, the mouse resting on the loop line: on `subtotal`,
// or (`selection`) inside `items(i).Quantity * price`, selected. The picture is the popup and
// the line, from the editor's left.
function debugHoverShot(name, { selection }) {
  return {
    out: DEBUG_IMAGE(name),
    setup: "debugging",
    async take({ c }) {
      await debugReset(c);
      try {
        await pausedInTotal(c, { pass: 2 });
        await scrollToLine(c, "Public Function Total");
        const at = await codePlace(c, LOOP_LINE);
        let col = at.column + 3;
        let want = "subtotal";
        if (selection) {
          const text = "items(i).Quantity * price";
          const from = at.column + LOOP_LINE.indexOf(text);
          await c.evaluate(
            `editor.setSelection(new monaco.Selection(${at.line}, ${from}, ${at.line}, ${from + text.length}))`,
          );
          col = from + 10;
          want = text;
        }
        let shown = false;
        for (let attempt = 0; attempt < 3 && !shown; attempt++) {
          await restMouse(c, at.line, col);
          shown = await waitFor(c, async () => (await hoverText(c))?.includes(`${want}:`) && true, { timeout: 6000 });
        }
        if (!shown) throw new Error(`the hover showed no value of ${want}: ${await hoverText(c)}`);
        const popup = await settledBox(c, () =>
          c.evaluate(`(() => {
  const r = [...document.querySelectorAll(".monaco-hover")].find((e) => !e.classList.contains("hidden") && e.getBoundingClientRect().height > 0).getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`),
        );
        const lineBox = await linesBox(c, at.line, at.line);
        const ed = await editorBox(c);
        const top = Math.min(popup.y, lineBox.y) - 8;
        const bottom = Math.max(popup.y + popup.height, lineBox.y + lineBox.height) + 8;
        const right = Math.max(popup.x + popup.width, (await pointOf(c, at.line, at.column + LOOP_LINE.length)).x);
        const area = { x: ed.x, y: top, width: right + 12 - ed.x, height: bottom - top };
        // the mouse stays on the line: the popup goes when it leaves
        return await capture(c, name, snapOut(area));
      } finally {
        await mouseAway(c);
        await debugReset(c);
      }
    },
  };
}

// The DEBUG CONSOLE floated on its own, `width` (560) by `height`.
const floatConsole = (c, height, width = 560) => floatPanel(c, "DEBUG CONSOLE", { width, height });

// Total paused on the loop's second pass, two lines entered in the DEBUG CONSOLE: the value of
// subtotal printed, then a new value given to it.
const debugConsoleRunShot = {
  out: DEBUG_IMAGE("Console_Run"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      await pausedInTotal(c, { pass: 2 });
      await consoleRun(c, "? subtotal");
      await consoleRun(c, "subtotal = 5");
      const box = await floatConsole(c, 236);
      await fixTimeTaken(c, "0.0001023s");
      await frames(c);
      return await capture(c, "Console_Run", snapOut(box), { away: () => parkMouse(c) });
    } finally {
      await unfloatPanel(c, "DEBUG CONSOLE");
      await debugReset(c);
    }
  },
};

// The DEBUG CONSOLE floated after Main has run to its end, its menu opened with a right-click
// right of its first line, the menu inside the panel and clear of the lines. (A cut-out of the console would show
// the line it measures its text with, which it hides.)
const debugConsoleMenuShot = {
  out: DEBUG_IMAGE("Console_Menu"),
  setup: "debugging",
  async take({ c }) {
    await debugReset(c);
    try {
      // the run can be over before the IDE is seen running: its last line is the time it took
      await command(c, "tbDebug_StartOrContinue");
      const ended = await waitFor(
        c,
        async () => (await consoleText(c)).includes("(time taken: ") && !(await codeExecuting(c)),
        { timeout: 60000, interval: 100 },
      );
      if (!ended) throw new Error("Main did not run to its end");
      const box = await floatConsole(c, 180, 640);
      await fixTimeTaken(c, "0.0021175s");
      await frames(c);
      await rightClickAt(c, box.x + 410, box.y + 34);
      if (!(await menuOpened(c))) throw new Error("a right-click in the DEBUG CONSOLE opened no menu");
      const menu = await rectOf(c, "#contextMenu");
      if (union(box, menu).width !== box.width || union(box, menu).height !== box.height) {
        throw new Error("the menu is not inside the DEBUG CONSOLE");
      }
      return await capture(c, "Console_Menu", snapOut(box), { away: () => parkMouse(c) });
    } finally {
      await closeMenus(c);
      await unfloatPanel(c, "DEBUG CONSOLE");
      await debugReset(c);
    }
  },
};

// The Debug and Run menus as they are while a program is paused and while one runs: Total
// paused, the caret in the code; Checks' WaitAWhile run with F6, a loop of a minute at most.
async function pausedForMenu(c) {
  await debugReset(c);
  await pausedInTotal(c);
  const top = (await codePlace(c, "Public Function Total")).line;
  await caretOn(c, LOOP_LINE, { offset: 4, top });
  if (!(await c.evaluate("editor.hasTextFocus()"))) throw new Error("the code editor does not have the focus");
}
async function runningForMenu(c) {
  await debugReset(c);
  await openFile(c, CHAPTER_FILE("Checks.twin"));
  await caretOn(c, "started = Timer", { offset: 4 });
  await command(c, "tbDebug_RunOrPreview");
  if (!(await waitFor(c, () => codeExecuting(c), { timeout: 30000, interval: 100 }))) {
    throw new Error("F6 never started WaitAWhile");
  }
  await frames(c);
}

const debuggingShots = [
  debugPausedPanelsShot,
  debugErrorPanelShot,
  debugBreakpointGlyphsShot,
  debugPausedLineShot,
  debugToolbarPausedShot,
  debugProcessBoxShot,
  debugVariablesExpandedShot,
  variablesRowShot("Variables_Edit", { edit: true }),
  variablesRowShot("Variables_Tooltip", { edit: false }),
  watchesShot("Watches_Values", { ended: false }),
  watchesShot("Watches_NotAvailable", { ended: true }),
  debugCallStackFramesShot,
  debugHoverShot("Hover_Paused", { selection: false }),
  debugHoverShot("Hover_Selection", { selection: true }),
  debugConsoleRunShot,
  debugConsoleMenuShot,
];

// ---- assert: test/shots/assert, AssertDemo, the Testing with Assert tutorial's two modules,
// its PadLeft given a bug (it pads on the right), for the picture of a failed assertion: the
// tutorial's RunAllTests run with F6 and stopped by its first test's Assert.Exact.AreEqual, the
// editor with the error panel, and CALL STACK (the test over RunAllTests) and VARIABLES under it,
// as Error_Panel is taken.
const ASSERT_SHOTS = path.join(REPO_ROOT, "test", "shots", "assert");

async function startAssert(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, ASSERT_SHOTS)}`);
  const src = path.join(run.work, "assert-src");
  cpSync(ASSERT_SHOTS, src, { recursive: true });
  return run.lane.open(src);
}

const assertFailedShot = {
  out: "Tutorials/Images/Assert_Failed.png",
  setup: "assert",
  async take({ c }) {
    await debugReset(c);
    try {
      return await atSize(c, 1100, 700, async () => {
        await useLayout(c, STOP_LAYOUT);
        await openFile(c, "/AssertDemo/Sources/TestStringUtils.twin");
        // the caret at the start of the line's code: F6 finds the procedure only left of the
        // column where its End Sub line ends (BUGS-TO-REPORT, docs/IDE/Debugging/Running.md)
        await caretOn(c, 'Debug.Print "All PadLeft tests passed."');
        await command(c, "tbDebug_RunOrPreview");
        // the error panel's buttons, its text and the call stack's frames, as the page has them
        const state = () =>
          c.evaluate(`({
  buttons: document.querySelectorAll(".errorWidgetButton").length,
  panel: [...document.querySelectorAll("[class*=errorWidget]")].map((e) => e.textContent).sort((a, b) => b.length - a.length)[0] ?? "",
  frames: Math.max(0, ...Object.values(liveStackTraceInfo).map((t) => Object.values(t || {}).filter((f) => f && f.name).length)),
})`);
        const stopped = await waitFor(
          c,
          async () => {
            const s = await state();
            return (await isPaused(c)) && s.buttons === 4 && /Assertion FAILED/.test(s.panel) && s.frames >= 2;
          },
          { timeout: 60000, interval: 150 },
        );
        if (!stopped) {
          throw new Error(
            `the program did not stop at the failed assertion: paused ${await isPaused(c)}, running ${await codeExecuting(c)}, ${JSON.stringify(await state())}, console ${JSON.stringify(await c.evaluate(`(debugConsoleContent.dataNodes ?? []).map((l) => l.replace(/<[^>]*>/g, " ").slice(0, 200))`))}`,
          );
        }
        await frames(c);
        await c.evaluate(`editor.setScrollTop(0)`);
        await frames(c);
        const ed = await panelBox(c, "EDITOR 1");
        const vars = await panelBox(c, "VARIABLES");
        if (!ed || !vars) throw new Error("the editor or VARIABLES is not in the layout");
        const area = { x: 0, y: ed.y, width: 1100, height: vars.y + vars.height - ed.y };
        return capture(c, "Assert_Failed", snapOut(area, 1100, 700), { away: () => parkMouse(c) });
      });
    } finally {
      await debugReset(c);
    }
  },
};

// The route a person takes: Standard EXE is selected on the New tab, and Open
// asks for its options. Cancel closes the dialog and creates nothing. Last
// of the setup, since the IDE has begun to start a project.
const newProjectOptionsShot = {
  out: "Miscellaneous/Images/05306a72-4ff6-427d-8970-969ef0c582e6.png",
  setup: "no-project",
  take: ({ c }) =>
    inNewProject(c, async () => {
      await clickInModal(c, "Open", ".msgBoxButton");
      if (!(await waitModal(c, "New Project Options", { timeout: 60000 }))) {
        throw new Error("Open on Standard EXE did not show the New Project Options dialog");
      }
      await dialogStill(c);
      // the Project Name is selected: leave its caret at the end of the name
      await c.evaluate(`(() => {
  const i = [...document.querySelectorAll(".modalDialogContainer")].pop().querySelector("input[type=text], input:not([type])");
  if (i) i.setSelectionRange(i.value.length, i.value.length);
})()`);
      try {
        return await dialogShot(c, "New_Project_Options");
      } finally {
        await closeModal(c, "Cancel");
        await sleep(1000);
      }
    }),
};

// About's last line reads the compiler's licence, which the IDE has only once a
// project has been loaded and its compiler has answered: so it is taken in the
// project setup.
const aboutShot = {
  out: "IDE/Menu/Images/Menu_Help_About.png",
  setup: "project",
  async take({ c }) {
    const ready = await waitFor(
      c,
      () => c.evaluate(`licenceIsSet === true && !/NOT READY/.test(compilerLicence.innerText)`),
      { timeout: 60000, interval: 250 },
    );
    if (!ready) throw new Error("the compiler never answered the licence check, so About would say NOT READY");
    return inDialog(c, { command: "tbHelp_ShowAboutWindow", title: "About", close: "Close" }, () =>
      dialogShot(c, "Menu_Help_About", undefined, null, { unsteady: VIP_GOLD_SPARES }),
    );
  },
};

// A picture of a badge's tooltip is of a replica drawn in the page: lib/shot-tooltip.mjs says why.
// The picture of the replica alone, as the January ones are.
async function tooltipShotTake(c, name, sel) {
  const { text, rect } = await tooltipOn(c, sel);
  try {
    say(c.shot.name, `  the tooltip text: ${JSON.stringify(text)}`);
    return await capture(c, name, snapOut(rect), { away: () => parkMouse(c) });
  } finally {
    await tooltipOff(c);
  }
}

// The status bar's services badge once the compiler's services have all answered.
const servicesBadgeReady = async (c) => {
  await resetUi(c);
  const ready = await waitFor(
    c,
    () =>
      c.evaluate(
        `(() => { const e = document.getElementById("compilerStatusOuter"); return !!e && e.classList.contains("servicesOK") && e.innerText.includes("OPERATIONAL"); })()`,
      ),
    { timeout: 60000, interval: 250 },
  );
  if (!ready) throw new Error("the services badge never said OPERATIONAL");
};

const servicesShot = {
  out: "IDE/Images/Services_Operational.png",
  setup: "project",
  async take({ c }) {
    await servicesBadgeReady(c);
    return capture(c, "Services_Operational", snapOut(await rectOf(c, "#compilerStatusOuter")), {
      away: () => parkMouse(c),
    });
  },
};

// The tooltip of that badge, the four services each OPERATIONAL (a replica, see lib/shot-tooltip.mjs).
const servicesTooltipShot = {
  out: "IDE/Images/Services_Operational_Tooltip.png",
  setup: "project",
  async take({ c }) {
    await servicesBadgeReady(c);
    return tooltipShotTake(c, "Services_Operational_Tooltip", "#compilerStatusOuter");
  },
};

// The services badge with no compiler connected, as the IDE starts with no project.
const unavailableBadgeReady = async (c) => {
  await resetUi(c);
  const unavailable = await c.evaluate(
    `!compilerStatusOuter.classList.contains("servicesOK") && !compilerStatusOuter.classList.contains("servicesPARTIAL") && /UNAVAILABLE/.test(compilerStatus.innerText)`,
  );
  if (!unavailable) throw new Error("the services badge does not say UNAVAILABLE");
};

// Its tooltip, each of the four services Not initialized (they read Disconnected only for 0.1 s
// between one compiler and the next), is the badge's own title, drawn as a replica.
const unavailableTooltipShot = {
  out: "IDE/Images/Services_Unavailable_Tooltip.png",
  setup: "no-project",
  async take({ c }) {
    await unavailableBadgeReady(c);
    return tooltipShotTake(c, "Services_Unavailable_Tooltip", "#compilerStatusOuter");
  },
};

const unavailableShot = {
  out: "IDE/Images/Services_Unavailable.png",
  setup: "no-project",
  async take({ c }) {
    await unavailableBadgeReady(c);
    say(c.shot.name, `  the badge's title: ${JSON.stringify(await c.evaluate("compilerStatusOuter.title"))}`);
    return capture(c, "Services_Unavailable", snapOut(await rectOf(c, "#compilerStatusOuter")), {
      away: () => parkMouse(c),
    });
  },
};

// The licence badge of a compiler started on no licence key (setup community).
const communityShot = {
  out: "IDE/Images/Licence_CommunityEdition.png",
  setup: "community",
  async take({ c }) {
    await resetUi(c);
    const text = await c.evaluate("compilerLicence.innerText");
    if (text !== "COMMUNITY EDITION") throw new Error(`the licence badge says ${JSON.stringify(text)}`);
    // the restart Services_Limited makes can write its line, which names the user's folder,
    // after that shot has cleared the console
    await clearUserFromConsole(c);
    return capture(c, "Licence_CommunityEdition", snapOut(await rectOf(c, "#compilerLicenceOuter")), {
      away: () => parkMouse(c),
    });
  },
};

// The services badge while a compiler starts: the IDE draws LIMITED from the moment the new
// compiler's own connection is up until the page has connected the other three, one after
// another (FS, then LSP, then the debugger, once the compiler has loaded the project), about
// 0.6 s, too short to capture. A closed connection is no route to a longer one: the compiler
// ends within 0.1 s of losing any of its four (and the browser takes a minute to close one),
// and the IDE starts another, so LIMITED shows for as long again. So the compiler is
// restarted with the toolbar's button, and the page's first call of the three, fs.connect, is
// held until the picture is taken: the IDE stays where its start-up is, the compiler up and the
// other three not yet connected, and draws LIMITED itself. The call is then made as the IDE
// made it, the other two follow, and the badge goes back to OPERATIONAL. Holding the second
// call, lspSocket.connect, stops the start-up with FS connected (Services_Limited_Tooltip).
const holdConnect = (socket) => `(() => {
  if (window.tbHeldConnect) return;
  const socket = ${socket};
  const own = Object.prototype.hasOwnProperty.call(socket, "connect");
  const connect = socket.connect;
  window.tbHeldConnect = { socket, own, connect, held: null };
  socket.connect = function (...args) {
    window.tbHeldConnect.held = () => connect.apply(socket, args);
  };
})()`;
const RELEASE_CONNECT = `(() => {
  const h = window.tbHeldConnect;
  if (!h) return false;
  delete window.tbHeldConnect;
  if (h.own) h.socket.connect = h.connect;
  else delete h.socket.connect;
  if (h.held) h.held();
  return !!h.held;
})()`;
const servicesAre = (c, cls) => c.evaluate(`compilerStatusOuter.classList.contains(${JSON.stringify(cls)})`);

// A restart with the toolbar's button, the page's call of `socket`.connect held: `shot()` once
// that call has come and the page's expression `state` holds, then the call made and the badge
// back on OPERATIONAL. `missing` says what never came.
async function whileConnectHeld(c, socket, state, missing, shot) {
  await resetUi(c);
  if (!(await waitFor(c, () => servicesAre(c, "servicesOK"), { timeout: 60000, interval: 250 }))) {
    throw new Error("the services badge never said OPERATIONAL before the restart");
  }
  await c.evaluate(holdConnect(socket));
  try {
    await click(c, "restartIcon");
    const held = await waitFor(c, () => c.evaluate(`!!window.tbHeldConnect?.held && (${state})`), {
      timeout: 60000,
      interval: 100,
    });
    if (!held) throw new Error(missing);
    // The restart's line names the project's folder, under the user's, and the console's
    // Clear does nothing until the compiler is connected: the name is replaced in the
    // console's text, in the page only, as nameUserAsUser does in a dialog. The picture
    // holds no name.
    await nameUserAsUserIn(c, ".debugConsoleOuter");
    return await shot();
  } finally {
    await c.evaluate(RELEASE_CONNECT);
    if (!(await waitFor(c, () => servicesAre(c, "servicesOK"), { timeout: 60000, interval: 250 }))) {
      complain(c.shot.name, "the services badge did not go back to OPERATIONAL after the restart");
    }
    await clearUserFromConsole(c);
  }
}

const limitedShot = {
  out: "IDE/Images/Services_Limited.png",
  setup: "community",
  take: ({ c }) =>
    whileConnectHeld(
      c,
      "fs",
      `compilerStatusOuter.classList.contains("servicesPARTIAL") && /LIMITED/.test(compilerStatus.innerText)`,
      "the restarted compiler never asked for its FS connection, with the badge LIMITED",
      async () => {
        say(c.shot.name, `  the badge's title: ${JSON.stringify(await c.evaluate("compilerStatusOuter.title"))}`);
        return capture(c, "Services_Limited", snapOut(await rectOf(c, "#compilerStatusOuter")), {
          away: () => parkMouse(c),
        });
      },
    ),
};

// Resolves once every CSS background image in the top dialog is decoded: the VIP Gold logos
// are backgrounds, which dialogStill's wait for <img> elements does not cover.
const dialogBackgrounds = (c) =>
  c.evaluate(
    `(async () => {
  const root = ${TOP_MODAL};
  if (!root) return 0;
  const urls = new Set();
  for (const e of [root, ...root.querySelectorAll("*")]) {
    for (const m of getComputedStyle(e).backgroundImage.matchAll(/url\\("?([^")]*)"?\\)/g)) urls.add(m[1]);
  }
  await Promise.all([...urls].map((u) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); }));
  return urls.size;
})()`,
    { awaitPromise: true },
  );

// The splash: the IDE's own dialog, which its start-up shows with showSplashWindow and closes
// 2.5 s later with the New / Open Project dialog in its place. The page is not yet at its
// fixed size by then, so the tool calls showSplashWindow again, as start-up does, and holds the
// 2.5 s close (the one timer of that length the call starts) until the picture is taken; the
// close then runs as the IDE wrote it, and New / Open Project is cancelled. The sponsors'
// logos come out scaled one of two ways (one of them about 8,800 pixels apart from the other),
// by what has drawn them before in the same IDE: in the no-project setup by whether the
// start-up splash was drawn before or after the page was set to 2x, and in the project setup
// About's light picture changed with the splash taken before it; and the New / Open Project
// dialog its close shows leaves the status bar's badges a pixel shorter in the pictures after
// it. So it has a setup of its own, the demo open, whose IDE draws the logos nowhere else and
// showed no splash at start-up.
const splashShot = {
  out: dialogOut("IDE", "Splash_Screen"),
  setup: "splash",
  async take({ c }) {
    await resetUi(c);
    const shown = await c.evaluate(`(() => {
  if (!window.chrome?.webview || inProcessPortNumber !== 0) return false;
  const real = window.setTimeout;
  window.setTimeout = (fn, ms, ...rest) => {
    if (ms === 2500 && !window.tbSplashClose) {
      window.tbSplashClose = fn;
      return 0;
    }
    return real(fn, ms, ...rest);
  };
  try {
    showSplashWindow();
  } finally {
    window.setTimeout = real;
  }
  return typeof window.tbSplashClose === "function";
})()`);
    if (!shown) throw new Error("showSplashWindow showed no splash");
    try {
      if (!(await waitModal(c, "Loading"))) throw new Error("the splash did not open");
      await dialogStill(c);
      await dialogBackgrounds(c);
      // its rounded corners come out a few pixels apart from capture to capture in the dark
      // theme (owner: unsteady)
      const box = (await modals(c)).pop();
      const corner = (i, j) => ({
        x: box.x + i * (box.width - 4),
        y: box.y + j * (box.height - 4),
        width: 4,
        height: 4,
      });
      const corners = [0, 1].flatMap((i) => [0, 1].map((j) => ({ on: { rect: corner(i, j) } })));
      return await dialogShot(c, "Splash_Screen", undefined, null, { unsteady: [...VIP_GOLD_SPARES, ...corners] });
    } finally {
      await c.evaluate(`(() => { const close = window.tbSplashClose; delete window.tbSplashClose; close?.(); })()`);
      if (await waitModal(c, "New / Open", { timeout: 10000 })) await closeModal(c, "Cancel");
      await resetUi(c);
    }
  },
};

// ---------------------------------------------------------------- pictures of a running program

// The windows of a running program (setup programs): test/shots/programs, ShotPrograms, a
// Standard EXE whose command line names the form it shows. The project is opened in the
// setup's IDE and built there; each picture starts the exe on a private desktop of its own,
// as a person starts a program, takes its window with PrintWindow (captureWindow in
// lib/tb-ide.mjs) and ends it. The program and the tool take turns through files in a folder
// (TB_SHOT_SIGNALS): the program writes "shown" once its form is drawn, a form that shows
// anchoring is made larger on "grow" and writes "grown", and "end" ends it. The ListView's
// picture is of the program run from the IDE (F5) instead, since Immediate Memory
// Invalidation is the debugger's: the fixture's Settings give the run its command line,
// "listview", and turn the setting on.
//
// A program's window is drawn as the system draws it, not by the IDE, so it is taken once: the
// shot is `once`, taken in the dark pass only. Its pixels are at the desktop's DPI (144 on a
// display at 150%), not at the page pictures' 2x; the page shows it at its size at 96 DPI
// (`scale`). The capture is cropped to the window's visible frame: the invisible resize
// borders of a Windows 10 frame are left out. A picture of two windows (a form before and
// after it is made larger) has them side by side, their tops level, with a transparent gap.
// The Windows user name: captureWindow returns the texts of the window and its child windows,
// which are searched for it; the text the program draws itself (labels, the ListView's rows,
// a frame's caption) is the fixture's own, which reads nothing from the machine.

const PROGRAMS = path.join(REPO_ROOT, "test", "shots", "programs");
// The class of a twinBASIC form's window: ThunderRT6FormDC in an exe, ThunderFormDC run from
// the IDE (whose own window is a ThunderForm); an MDI form's is ThunderRT6MDIForm; a form of
// the CustomControls package's is tbForm.
const FORM_CLASS = /^(Thunder(RT6)?(MDI)?Form(DC)?|tbForm)$/;
// The gap between two windows of one picture, in pixels at 96 DPI.
const WINDOW_GAP = 16;

async function startPrograms(run, root = PROGRAMS) {
  run.step = "open";
  run.signals = path.join(run.work, "signals");
  mkdirSync(run.signals, { recursive: true });
  say(run.name, `opening ${path.relative(REPO_ROOT, root)}`);
  return run.lane.open(root, { env: { TB_SHOT_SIGNALS: path.join(run.signals, "ide") } });
}

async function preparePrograms(run, project = "ShotPrograms") {
  const { c } = run;
  run.step = "shoot";
  const built = await buildProject(c);
  if (!built.ok || !/\.exe$/i.test(built.file ?? "")) {
    throw new Error(`${project} did not build: ${built.message ?? built.file}`);
  }
  say(run.name, `built ${path.basename(built.file)}`);
  // The programs' own desktop, a second slot of the job's (endRun gives it back), and the
  // IDE's, where a program run from the IDE shows.
  const programs = await leaseSlot({ tag: `shoot_docs ${run.name} programs` });
  run.more.push(programs);
  return {
    c,
    exe: built.file,
    signals: run.signals,
    desktop: programs.desktop,
    ideDesktop: run.lane.desktop,
  };
}

// Waits for the program's signal `name` in the folder `dir`.
async function signalled(dir, name, { timeout = 30000 } = {}) {
  if (!(await waitFor(null, () => existsSync(path.join(dir, name)), { timeout, interval: 50 }))) {
    throw new Error(`the program never wrote "${name}"`);
  }
}

// The visible form window on `desktop`: the program `pid`'s, or the one titled `title`.
async function formWindow(desktop, { pid = null, title = null, timeout = 15000 } = {}) {
  const found = await waitFor(
    null,
    async () =>
      (await desktopWindows(desktop)).find(
        (w) =>
          w.depth === 0 &&
          w.visible &&
          FORM_CLASS.test(w.class) &&
          (pid === null || w.pid === pid) &&
          (title === null || w.title === title),
      ),
    { timeout, interval: 200 },
  );
  if (!found) throw new Error(`no form window${title ? ` titled ${JSON.stringify(title)}` : ""} on ${desktop}`);
  return found;
}

// The pixels of a picture, `box` [left, top, right, bottom] of them. Its `carets`, where a program
// window's text caret was (captureWindow), go with them: moved, cut to the box, and dropped
// outside it.
function crop({ width, rgba, carets }, [left, top, right, bottom]) {
  const w = right - left;
  const h = bottom - top;
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    out.set(rgba.subarray(((top + y) * width + left) * 4, ((top + y) * width + right) * 4), y * w * 4);
  return { width: w, height: h, rgba: out, carets: movedCarets(carets, -left, -top, w, h) };
}

// The carets of two captures, each place once.
const caretsOfBoth = (a, b) => [...new Map([...(a ?? []), ...(b ?? [])].map((r) => [r.join(), r])).values()];

// `carets` ([x0, y0, x1, y1] each) moved by `dx`, `dy`, and cut to a picture `w` by `h`; [] for none.
const movedCarets = (carets, dx, dy, w = Infinity, h = Infinity) =>
  (carets ?? [])
    .map(([x0, y0, x1, y1]) => [Math.max(0, x0 + dx), Math.max(0, y0 + dy), Math.min(w, x1 + dx), Math.min(h, y1 + dy)])
    .filter(([x0, y0, x1, y1]) => x1 > x0 && y1 > y0);

// Whether two captures of a window (PNG bytes) are the same outside `carets` ([x0, y0, x1, y1]
// each), pixel for pixel: a blinking caret is on in one and off in the other by chance.
function sameOutside(a, b, carets) {
  if (a.equals(b)) return true;
  if (!carets.length) return false;
  const [A, B] = [decodePng(a), decodePng(b)];
  if (A.width !== B.width || A.height !== B.height) return false;
  const [u, v] = [A, B].map(({ rgba }) => new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.length / 4));
  for (let y = 0; y < A.height; y++)
    for (let x = 0; x < A.width; x++) {
      if (u[y * A.width + x] === v[y * A.width + x]) continue;
      if (!carets.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1)) return false;
    }
  return true;
}

// Makes a program's window the active one of its desktop (activateWindow): a program started on
// a desktop not on screen now and then draws its caption inactive (owner: made active).
async function activated(desktop, hwnd, name) {
  if (!(await activateWindow(desktop, hwnd)).active) throw new Error(`the window of ${name} would not become active`);
}

// One capture of a window, as `captureWindow` writes it to `file`, once two in a row are equal
// (a window being drawn can differ from one to the next); refused when a text of the window
// holds the user name, but for the texts `blurring` names, which the caller blurs in the picture
// and proves where (lib/shot-blur.mjs). With `drawnActive` its frame is drawn as the active window's
// in each capture (captureWindow); with `active`, the window is made active first too, and again
// whenever a capture finds its caption drawn inactive. Two captures are equal when they differ only
// where the window's text caret is in either (sameOutside, captureWindow's `carets`), which blinks
// (530 ms on, 530 off) and is pictured on or off by chance; the picture returned carries those places
// as its `carets`, which the capture's judging leaves out (owner, 2026-12-21: an automatic allowance).
// The captures are STABLE_GAP ms apart, for STABLE_MS at most. Before the allowance the gap was one
// blink, 1060 ms, so that a blinking caret was found alike in two in a row.
const STABLE_GAP = 200;
const STABLE_MS = 9000;
async function stableWindow(
  desktop,
  hwnd,
  name,
  file,
  flags = 2,
  { active = false, drawnActive = active, once = false, blurring = [] } = {},
) {
  let last = null;
  let lastCarets = [];
  // the last two captures in a row that differed, for the failure to say where
  let differed = null;
  if (active) await activated(desktop, hwnd, name);
  for (const end = Date.now() + STABLE_MS; Date.now() < end; ) {
    const info = await captureWindow(desktop, hwnd, file, { flags, active: drawnActive });
    const carets = info.carets ?? [];
    refuseRoot(info.texts.join("\n"), name, "the window");
    const named = info.texts.find((t) => t.toLowerCase().includes(USER.toLowerCase()) && !blurring.includes(t));
    if (named !== undefined)
      throw new Error(`the window of ${name} shows the Windows user name in ${JSON.stringify(named)}`);
    if (active && !info.active) {
      await activated(desktop, hwnd, name);
      last = null;
      lastCarets = [];
      continue;
    }
    const png = readFileSync(file);
    const both = caretsOfBoth(lastCarets, carets);
    if (once || (last && sameOutside(last, png, both)))
      return { info: { ...info, carets: both }, picture: { ...decodePng(png), carets: both } };
    if (last) differed = [last, png];
    last = png;
    lastCarets = carets;
    await sleep(STABLE_GAP);
  }
  if (!differed) throw new Error(`the window of ${name} stayed inactive: every capture found its caption so`);
  throw new Error(
    `the window of ${name} kept changing: no two captures in a row were equal; the last two: ${JSON.stringify(pixelsDiffering(...differed.map(decodePng)))}`,
  );
}

// Where two pictures differ: the box [left, top, right, bottom] of the pixels that differ and
// their count, or their two sizes when those differ.
function pixelsDiffering(a, b) {
  if (a.width !== b.width || a.height !== b.height)
    return { sizes: [`${a.width}x${a.height}`, `${b.width}x${b.height}`] };
  let [l, t, r, btm, n] = [a.width, a.height, -1, -1, 0];
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      const p = (y * a.width + x) * 4;
      const [u, v] = [a.rgba, b.rgba];
      if (u[p] === v[p] && u[p + 1] === v[p + 1] && u[p + 2] === v[p + 2] && u[p + 3] === v[p + 3]) continue;
      n++;
      l = Math.min(l, x);
      t = Math.min(t, y);
      r = Math.max(r, x + 1);
      btm = Math.max(btm, y + 1);
    }
  }
  return { box: [l, t, r, btm], pixels: n };
}

// A window's picture, cropped to its visible frame. A layered window (a form's Opacity and
// TransparencyKey) is given the alpha the system blends it with what is under it: its alpha
// everywhere, and none where its client area has the key colour. PW_RENDERFULLCONTENT draws
// those pixels black, so they are read from a capture of the client area alone (flags 1),
// which draws them in the key colour. The page is then what is under the window. `active`:
// as stableWindow's; `flags`: PrintWindow's for the whole window (MENU_PRINT for a menu).
async function windowPicture(desktop, hwnd, name, file, { active = false, flags = 2 } = {}) {
  const { info, picture } = await stableWindow(desktop, hwnd, name, file, flags, { active });
  if (info.layered) {
    const [key, alpha, lwa] = info.layered;
    const { picture: client } = await stableWindow(desktop, hwnd, name, file.replace(/\.png$/, "-client.png"), 1, {
      active,
    });
    const [cl, ct, cr, cb] = info.client;
    const k = [key & 255, (key >> 8) & 255, (key >> 16) & 255];
    for (let y = 0; y < picture.height; y++) {
      for (let x = 0; x < picture.width; x++) {
        let a = lwa & 2 ? alpha : 255;
        if (lwa & 1 && x >= cl && x < cr && y >= ct && y < cb) {
          const j = ((y - ct) * client.width + (x - cl)) * 4;
          if (client.rgba[j] === k[0] && client.rgba[j + 1] === k[1] && client.rgba[j + 2] === k[2]) a = 0;
        }
        picture.rgba[(y * picture.width + x) * 4 + 3] = a;
      }
    }
  }
  return { picture: crop(picture, info.frame), dpi: info.dpi, frame: info.frame, client: info.client };
}

// A window with the menu its menu bar opens: the window's picture, and the menu's window (a
// top-level window of class #32768, as the system draws a menu) laid over it where it is on the
// desktop, `win` and `menu` each as desktopWindows lists it. The ground beyond the window, where
// the menu reaches past it, is transparent.
function withMenu(win, winPicture, menu, menuPicture) {
  const at = (w, p) => [w.rect[0] + p.frame[0], w.rect[1] + p.frame[1]];
  const [wx, wy] = at(win, winPicture);
  const [mx, my] = at(menu, menuPicture);
  const x0 = Math.min(wx, mx);
  const y0 = Math.min(wy, my);
  const width = Math.max(wx + winPicture.picture.width, mx + menuPicture.picture.width) - x0;
  const height = Math.max(wy + winPicture.picture.height, my + menuPicture.picture.height) - y0;
  const rgba = Buffer.alloc(width * height * 4);
  const carets = [];
  for (const [p, x, y] of [
    [winPicture.picture, wx - x0, wy - y0],
    [menuPicture.picture, mx - x0, my - y0],
  ]) {
    for (let r = 0; r < p.height; r++)
      rgba.set(p.rgba.subarray(r * p.width * 4, (r + 1) * p.width * 4), ((y + r) * width + x) * 4);
    carets.push(...movedCarets(p.carets, x, y));
  }
  return { picture: { width, height, rgba, carets }, dpi: winPicture.dpi };
}

// The open menu of the program `pid` on `desktop` (class #32768), or null.
const openMenuWindow = async (desktop, pid) =>
  (await desktopWindows(desktop)).find((w) => w.depth === 0 && w.visible && w.class === "#32768" && w.pid === pid) ??
  null;

// The PrintWindow flags a menu's window is taken with: 0, the menu drawing itself (WM_PRINT),
// rather than PW_RENDERFULLCONTENT's copy of what the compositor has. That copy can be of a menu
// still opening: on a loaded machine its first row only, the rest black or white, alike in two
// captures in a row (Preview_Window and the VB package's Menu_File, 2026-12-21). Drawn by
// itself, the menu came out as the committed pictures have it, byte for byte or but for noise.
const MENU_PRINT = 0;

// The open menu of the program `pid` once it is where it stays: the same window at the same
// rectangle in two listings in a row, 100 ms apart; null when none is within `timeout` ms. A menu
// taken where it was first listed once landed 994 by 556 px from its form, at the picture's corner
// (Preview_Window, 2026-12-21), most likely listed before the system had moved it under its item.
async function settledMenuWindow(desktop, pid, timeout = 5000) {
  let last = null;
  return waitFor(
    null,
    async () => {
      const menu = await openMenuWindow(desktop, pid);
      const same = menu && last && menu.hwnd === last.hwnd && menu.rect.join() === last.rect.join();
      last = menu;
      return same ? menu : null;
    },
    { timeout, interval: 100 },
  );
}

// The File menu of a program's form `w` ({hwnd, pid}) opened as Alt+F opens it (WM_SYSCOMMAND
// SC_KEYMENU 'f' posted to the form), and returned as settledMenuWindow finds it. Now and then
// it is not (Preview_Window, the VB package's Menu_File, Sample_19: about one take in forty-five
// on 2026-12-21, more under --system-load, and four in a row one morning): the thread is in the
// menu bar's loop (GetGUIThreadInfo flags 4, the form the menu's owner and the capture) with no
// menu dropped down, as a bare Alt leaves it. The Alt of the post was taken, its 'f' was not.
// So a menu not shown in MENU_SHOWN_MS is asked for again as a keyboard user would, at most
// twice, each time after what the program was doing is written down (its thread's state and its
// windows): Down when the bar is in its loop, which drops the item the bar has selected, the
// first, File, in every program taken so; Alt+F again when it is not. The records are printed
// when the menu then opens, and carried in the error when it does not. The Down path was proven
// by entering the bar's loop as a bare Alt does (SC_KEYMENU with no letter), which left the very
// state of the failure: each program's File menu then opened, under --system-load too, and its
// picture came out unchanged.
const MENU_SHOWN_MS = 2000;
const GUI_INMENUMODE = 4;
async function openFileMenu(desktop, w, name) {
  const altF = () => postWindowMessage(desktop, w.hwnd, WM_SYSCOMMAND, SC_KEYMENU, "f".charCodeAt(0));
  await altF();
  let menu = await settledMenuWindow(desktop, w.pid, MENU_SHOWN_MS);
  const records = [];
  for (let attempt = 0; !menu && attempt < 2; attempt++) {
    const state = await windowThreadState(desktop, w.hwnd);
    const windows = (await desktopWindows(desktop))
      .filter((x) => x.pid === w.pid && x.depth === 0 && !SYSTEM_WINDOWS.test(x.class))
      .map(({ hwnd, class: kind, title, visible, rect }) => ({ hwnd, class: kind, title, visible, rect }));
    const inBar = (state.gui?.flags ?? 0) & GUI_INMENUMODE;
    records.push({ posted: inBar ? "Down" : "Alt+F", form: w.hwnd, state, windows });
    if (inBar) await postWindowMessage(desktop, w.hwnd, WM_KEYDOWN, VK_DOWN, 0);
    else await altF();
    menu = await settledMenuWindow(desktop, w.pid);
  }
  const said = JSON.stringify(records);
  if (!menu) throw new Error(`the File menu of ${name} did not open: ${said}`);
  if (records.length) console.log(`[menu] the File menu of ${name} opened only when asked again: ${said}`);
  return menu;
}

// A form's picture with its menu-bar menu laid over it (withMenu), both windows listed again after
// their pictures, in case either moved since. A menu of the menu bar opens under its item, so its
// top left corner is inside the form: one outside it is refused rather than laid out far off.
async function formWithMenu(desktop, w, form, menu, drop, name) {
  const windows = await desktopWindows(desktop);
  const now = windows.find((x) => x.hwnd === w.hwnd) ?? w;
  const menuNow = windows.find((x) => x.hwnd === menu.hwnd) ?? menu;
  const [l, t, r, b] = now.rect;
  const [ml, mt] = menuNow.rect;
  if (ml < l || ml >= r || mt < t || mt >= b)
    throw new Error(
      `the File menu of ${name} is at ${menuNow.rect.join(", ")}, outside its form at ${now.rect.join(", ")}`,
    );
  return withMenu(now, form, menuNow, drop);
}

const WM_SYSCOMMAND = 0x112;
const SC_KEYMENU = 0xf100;
const WM_CANCELMODE = 0x1f;

// The pictures of windows side by side, their tops level, WINDOW_GAP apart on a transparent
// ground, as a PNG to be shown at its size at 96 DPI; `window` marks a picture of program
// windows, which Windows draws: there is no page to draw an SVG from (keepSvg).
function besideEachOther(windows) {
  const { dpi } = windows[0];
  const gap = Math.round((WINDOW_GAP * dpi) / 96);
  const width = windows.reduce((n, w) => n + w.picture.width, 0) + gap * (windows.length - 1);
  const height = Math.max(...windows.map((w) => w.picture.height));
  const rgba = Buffer.alloc(width * height * 4);
  const carets = [];
  let x0 = 0;
  for (const { picture: p } of windows) {
    for (let y = 0; y < p.height; y++)
      rgba.set(p.rgba.subarray(y * p.width * 4, (y + 1) * p.width * 4), (y * width + x0) * 4);
    carets.push(...movedCarets(p.carets, x0, 0));
    x0 += p.width + gap;
  }
  return { png: encodePng({ width, height, rgba }), scale: dpi / 96, window: true, carets };
}

// The pictures of windows in rows of `perRow`, as besideEachOther lays out one row: each row's
// tops level, the windows and the rows WINDOW_GAP apart, on a transparent ground.
function inRows(windows, perRow) {
  const { dpi } = windows[0];
  const gap = Math.round((WINDOW_GAP * dpi) / 96);
  const rows = [];
  for (let i = 0; i < windows.length; i += perRow) rows.push(windows.slice(i, i + perRow));
  const rowWidth = (row) => row.reduce((n, w) => n + w.picture.width, 0) + gap * (row.length - 1);
  const rowHeight = (row) => Math.max(...row.map((w) => w.picture.height));
  const width = Math.max(...rows.map(rowWidth));
  const height = rows.reduce((n, row) => n + rowHeight(row), 0) + gap * (rows.length - 1);
  const rgba = Buffer.alloc(width * height * 4);
  const carets = [];
  let y0 = 0;
  for (const row of rows) {
    let x0 = 0;
    for (const { picture: p } of row) {
      for (let y = 0; y < p.height; y++)
        rgba.set(p.rgba.subarray(y * p.width * 4, (y + 1) * p.width * 4), ((y0 + y) * width + x0) * 4);
      carets.push(...movedCarets(p.carets, x0, y0));
      x0 += p.width + gap;
    }
    y0 += rowHeight(row) + gap;
  }
  return { png: encodePng({ width, height, rgba }), scale: dpi / 96, window: true, carets };
}

// Starts the program with `scene` on the setup's desktop, waits for its form, runs `fn` with
// its folder of signals and its window, and ends it: by "end", or by its process id when it
// has not ended ten seconds later. A box it opened (an unhandled error opens one) fails the
// picture.
async function withProgram(ctx, scene, fn) {
  // a scene's variant follows a colon ("button:hover"), which a folder's name cannot hold
  const dir = path.join(ctx.signals, scene.replace(/[^\w.-]/g, "-"));
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const run = await launchOnDesktop({
    exe: ctx.exe.split("/").join("\\"),
    arg: scene,
    desktop: ctx.desktop,
    env: { ...process.env, ...ctx.env, TB_SHOT_SIGNALS: dir },
    dialogs: "close",
  });
  let result;
  try {
    await signalled(dir, "shown");
    result = await fn(dir, await formWindow(ctx.desktop, { pid: run.pid }));
  } finally {
    writeFileSync(path.join(dir, "end"), "");
    if (!(await Promise.race([run.exited.then(() => true), sleep(10000).then(() => false)]))) {
      killTree(run.pid);
      run.launcher.kill();
    }
  }
  const { dialogs } = await run.finished;
  if (dialogs.length) {
    throw new Error(`the program opened a box: ${dialogs.map((d) => `${d.title}: ${d.text}`).join("; ")}`);
  }
  return result;
}

// A form of the program, `scene` its command line; with `grow`, the form and then the form
// made larger, side by side. The form is the active window, its caption drawn so.
const programShot = (out, scene, { grow = false } = {}) => ({
  out,
  setup: "programs",
  once: true,
  window: true,
  take: (ctx) =>
    withProgram(ctx, scene, async (dir, w) => {
      const shown = [await windowPicture(ctx.desktop, w.hwnd, scene, path.join(dir, "before.png"), { active: true })];
      if (grow) {
        writeFileSync(path.join(dir, "grow"), "");
        await signalled(dir, "grown");
        shown.push(await windowPicture(ctx.desktop, w.hwnd, scene, path.join(dir, "after.png"), { active: true }));
      }
      return besideEachOther(shown);
    }),
});

// The ListView whose column headers were given a freed string, run from the IDE with Immediate
// Memory Invalidation on: the IDE's run (F5) of the project, whose command line is "listview".
// Its window is on the IDE's desktop, where the IDE's window has the input; the program draws
// its frame as the active window's (MainModule's Activate).
const listViewShot = {
  out: "Features/Images/021f6cbf-acce-445d-ade7-3fcad0af4927.png",
  setup: "programs",
  once: true,
  window: true,
  async take(ctx) {
    const { c } = ctx;
    const dir = path.join(ctx.signals, "ide");
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    await startRun(c);
    try {
      await signalled(dir, "shown", { timeout: 60000 });
      const w = await formWindow(ctx.ideDesktop, { title: "ListView Demo" });
      return besideEachOther([await windowPicture(ctx.ideDesktop, w.hwnd, "listview", path.join(dir, "window.png"))]);
    } finally {
      // the program ends itself on "end"; Stop when it has not ten seconds later
      writeFileSync(path.join(dir, "end"), "");
      if (!(await waitFor(c, async () => !(await codeExecuting(c)), { timeout: 10000, interval: 200 }))) {
        await stopRun(c);
      }
    }
  },
};

const ANCHORS = (name) => `Features/Images/${name}.png`;
const programShots = [
  programShot(ANCHORS("fddbffa9-2b71-47f5-b925-e67fc66b9e5c"), "anchors-all", { grow: true }),
  programShot(ANCHORS("3fa1cf2b-0af5-44ae-ae6a-3c0662f51f57"), "anchors-top-left-bottom", { grow: true }),
  programShot(ANCHORS("0aeb25f6-d864-4ebb-a9f5-bbd7b5d242e8"), "anchors-right-bottom", { grow: true }),
  programShot(ANCHORS("4829696d-788b-40ee-bebd-5afa44477460"), "frame-all", { grow: true }),
  programShot(ANCHORS("bc9f3756-a14b-4ee7-b819-6822497b640a"), "frame-no-bottom", { grow: true }),
  programShot(ANCHORS("599a66ad-31d5-449f-bbf5-00963fe9aa2a"), "dock-bottom"),
  programShot(ANCHORS("80185a8d-2952-415f-bc02-ec3ddea89568"), "dock-multi"),
  programShot(ANCHORS("4ad9c774-b31d-47d3-9963-6d99ac4f37bb"), "multiframe"),
  programShot(ANCHORS("5fc60b7b-4f54-445c-8504-451019b7ec55"), "checkmark"),
  programShot(ANCHORS("85f25aa2-abc8-4d42-8510-078f8ee4a324"), "translucent"),
  listViewShot,
];

// ---- vbflexgrid: test/shots/vbflexgrid, FlexGridShots, the pictures of the VBFLXGRD18 section:
// a VBFlexGrid in each of its looks and states, one scene per picture, named on the exe's command
// line as the programs setup's forms are. The fixture references the TWINSERV package VBFLXGRD18
// embedded at /Packages/VBFLXGRD18, as a contributed section's sample template does, and commits
// none of its code: the package is downloaded from TWINSERV at the version the reference names
// into %LOCALAPPDATA%\tb-twinserv (the TWINSERV package cache, scripts/lib/twinserv-cache.mjs,
// that check_examples and package_tests share), and copied into a
// staged copy of the fixture, which the setup's IDE opens and builds. Each picture is the exe's
// window, as programShot takes it, with the program's other top-level windows (the grid's
// drop-down list or calendar) laid over it where they are on the desktop.

const FLEXGRID = path.join(REPO_ROOT, "test", "shots", "vbflexgrid");
// The window classes of the grid's popups: its drop-down list and its calendar.
const FLEXGRID_POPUPS = /ComboL|ListBox|SysMonthCal32|DropDown|VBFlexGrid/i;

// Opens a fixture that references TWINSERV packages embedded at /Packages/<folder>: a staged
// copy of `root` with each package copied in from the cache (downloaded into it when missing).
async function startWithPackages(run, root) {
  run.step = "open";
  run.signals = path.join(run.work, "signals");
  mkdirSync(run.signals, { recursive: true });
  const src = path.join(run.work, `${path.basename(root)}-src`);
  rmSync(src, { recursive: true, force: true });
  cpSync(root, src, { recursive: true });
  for (const p of embeddedPackages(JSON.parse(readFileSync(path.join(src, "Settings"), "utf8")))) {
    const tree = await ensurePackage(p, { log: (line) => say(run.name, line) });
    cpSync(tree, path.join(src, "Packages", p.folder), { recursive: true });
  }
  say(run.name, `opening ${path.relative(REPO_ROOT, root)} with its packages embedded`);
  return run.lane.open(src, { env: { TB_SHOT_SIGNALS: path.join(run.signals, "ide") } });
}

// Windows laid over each other where they are on the desktop, the first at the bottom: each a
// window `w` as desktopWindows lists it and its picture `p` as windowPicture returns it. The
// ground beyond the first window, where another reaches past it, is transparent (withMenu, for
// any number of windows).
function overlaid(layers) {
  const at = ({ w, p }) => [w.rect[0] + p.frame[0], w.rect[1] + p.frame[1]];
  const corners = layers.map(at);
  const x0 = Math.min(...corners.map(([x]) => x));
  const y0 = Math.min(...corners.map(([, y]) => y));
  const width = Math.max(...layers.map((l, i) => corners[i][0] + l.p.picture.width)) - x0;
  const height = Math.max(...layers.map((l, i) => corners[i][1] + l.p.picture.height)) - y0;
  const rgba = Buffer.alloc(width * height * 4);
  const carets = [];
  layers.forEach(({ p }, i) => {
    const [x, y] = [corners[i][0] - x0, corners[i][1] - y0];
    for (let r = 0; r < p.picture.height; r++)
      rgba.set(
        p.picture.rgba.subarray(r * p.picture.width * 4, (r + 1) * p.picture.width * 4),
        ((y + r) * width + x) * 4,
      );
    carets.push(...movedCarets(p.picture.carets, x, y));
  });
  return { picture: { width, height, rgba, carets }, dpi: layers[0].p.dpi };
}

// Fails the scene when the program's browser control shows one colour: a page not drawn yet, its
// ground alone (CefBrowser_Page, 2026-12-14: #1F1F1F all over, in a full run beside five other
// units, and right when taken alone). The program names where its browser is in the signal
// "browser", as `clips` names a sheet's parts: left, top, width and height in pixels of the client
// area at 96 DPI. A program that writes no "browser" is not checked. BROWSER_INSET pixels at 96
// DPI are left out at each side: the control's 3D border is about 6 (at 4 the broken picture's
// border was in the area, two colours, and it passed).
const BROWSER_INSET = 12;
function browserDrawn(p, dir, scene) {
  const file = path.join(dir, "browser");
  if (!existsSync(file)) return;
  const box = readFileSync(file, "utf8").trim().split(/\s+/).map(Number);
  if (box.length !== 4 || box.some((v) => !Number.isFinite(v)))
    throw new Error(`scene ${scene}: the program's "browser" signal is not four numbers`);
  const k = p.dpi / 96;
  const inset = BROWSER_INSET;
  const [x, y, bw, bh] = box;
  const cl = p.client[0] - p.frame[0];
  const ct = p.client[1] - p.frame[1];
  const x0 = Math.max(0, cl + Math.ceil((x + inset) * k));
  const y0 = Math.max(0, ct + Math.ceil((y + inset) * k));
  const x1 = Math.min(p.picture.width, cl + Math.floor((x + bw - inset) * k));
  const y1 = Math.min(p.picture.height, ct + Math.floor((y + bh - inset) * k));
  if (x1 <= x0 || y1 <= y0) throw new Error(`scene ${scene}: the program's browser is outside its picture`);
  const { rgba, width } = p.picture;
  const first = (y0 * width + x0) * 4;
  for (let row = y0; row < y1; row++)
    for (let col = x0; col < x1; col++) {
      const i = (row * width + col) * 4;
      if (
        rgba[i] !== rgba[first] ||
        rgba[i + 1] !== rgba[first + 1] ||
        rgba[i + 2] !== rgba[first + 2] ||
        rgba[i + 3] !== rgba[first + 3]
      )
        return;
    }
  const hex = [0, 1, 2]
    .map((c) => rgba[first + c].toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  throw new Error(`scene ${scene}: the browser shows one colour, #${hex}, all over: its page was not drawn`);
}

// A scene of a program run as the programs setup's are, its command line `scene`: the form, active, and the visible top-level windows of the program whose class `popups` matches
// (a drop-down list, a calendar, a menu, a suggestion list) laid over it where they are on the
// desktop.
const scenePicture = (ctx, setup, scene, popups) =>
  withProgram(ctx, scene, async (dir, w) => {
    // the program writes "error" with the error a scene's code raised, and shows its form all the same
    const error = path.join(dir, "error");
    if (existsSync(error)) throw new Error(`scene ${scene}: ${readFileSync(error, "utf8").trim()}`);
    const layers = [
      { w, p: await windowPicture(ctx.desktop, w.hwnd, scene, path.join(dir, "form.png"), { active: true }) },
    ];
    browserDrawn(layers[0].p, dir, scene);
    // the grid's drop-down list and calendar, top-level windows of the program; not its other
    // visible ones, such as the input-language indicator Windows gives a process
    const mine = (await desktopWindows(ctx.desktop)).filter(
      (x) => x.depth === 0 && x.visible && x.pid === w.pid && x.hwnd !== w.hwnd,
    );
    if (mine.length) say(setup, `${scene}: windows besides the form: ${mine.map((x) => x.class).join(", ")}`);
    const shown = mine.filter((x) => popups.test(x.class) && x.rect[2] > x.rect[0] && x.rect[3] > x.rect[1]);
    for (const [i, x] of shown.entries())
      layers.push({ w: x, p: await windowPicture(ctx.desktop, x.hwnd, scene, path.join(dir, `popup${i}.png`)) });
    return layers.length === 1 ? layers[0].p : overlaid(layers);
  });
// One scene as `out`.
const sceneShot = (out, setup, scene, popups) => ({
  out,
  setup,
  once: true,
  window: true,
  take: async (ctx) => besideEachOther([await scenePicture(ctx, setup, scene, popups)]),
});

// Several scenes, each taken as sceneShot takes one, in rows of `perRow`.
const sceneRuns = (out, setup, scenes, popups, perRow = scenes.length) => ({
  out,
  setup,
  once: true,
  window: true,
  async take(ctx) {
    const shown = [];
    for (const scene of scenes) shown.push(await scenePicture(ctx, setup, scene, popups));
    return inRows(shown, perRow);
  },
});

// A sheet: a scene whose form holds several controls, taken once for a setup's run and cut into
// a picture for each. The program writes the file "clips" before "shown": a line for each
// picture, its name and its left, top, width and height in pixels of the form's client area at
// 96 DPI. A setup's shots share its `ctx`, so the sheet's capture is kept there by scene.
const SHEETS = new WeakMap();
// The ground of the form kept round a clip, in pixels at 96 DPI.
const CLIP_MARGIN = 6;

function sheetOf(ctx, scene) {
  if (!SHEETS.has(ctx)) SHEETS.set(ctx, new Map());
  const taken = SHEETS.get(ctx);
  if (!taken.has(scene)) {
    const sheet = withProgram(ctx, scene, async (dir, w) => {
      const error = path.join(dir, "error");
      if (existsSync(error)) throw new Error(`sheet ${scene}: ${readFileSync(error, "utf8").trim()}`);
      const clips = new Map(
        readFileSync(path.join(dir, "clips"), "utf8")
          .split(/\r?\n/)
          .map((line) => line.trim().split(/\s+/))
          .filter((parts) => parts.length === 5)
          .map(([name, ...box]) => [name, box.map(Number)]),
      );
      const p = await windowPicture(ctx.desktop, w.hwnd, scene, path.join(dir, "form.png"), { active: true });
      // TB_SHOT_PLACEMENTS: print where the program says each control of the sheet is
      const placements = path.join(dir, "placements");
      if (process.env.TB_SHOT_PLACEMENTS && existsSync(placements)) {
        console.log(`sheet ${scene}:\n${readFileSync(placements, "utf8").trimEnd()}`);
      }
      return { p, clips };
    });
    // a sheet that failed is taken again by the next shot that asks for it
    sheet.catch(() => taken.delete(scene));
    taken.set(scene, sheet);
  }
  return taken.get(scene);
}

// The part `name` of the sheet `scene`, with CLIP_MARGIN of the form's ground round it and no
// more than the client area holds: a control's picture without its form's frame.
const clipShot = (out, setup, scene, name) => ({
  out,
  setup,
  once: true,
  window: true,
  async take(ctx) {
    const { p, clips } = await sheetOf(ctx, scene);
    const box = clips.get(name);
    if (!box) throw new Error(`sheet ${scene} has no clip named ${name}: it has ${[...clips.keys()].join(", ")}`);
    const k = p.dpi / 96;
    const [x, y, w, h] = box;
    // the client area within the picture, which is the capture cut to its visible frame
    const [cl, ct, cr, cb] = [
      p.client[0] - p.frame[0],
      p.client[1] - p.frame[1],
      p.client[2] - p.frame[0],
      p.client[3] - p.frame[1],
    ];
    const rect = [
      Math.max(cl, cl + Math.floor((x - CLIP_MARGIN) * k)),
      Math.max(ct, ct + Math.floor((y - CLIP_MARGIN) * k)),
      Math.min(cr, cl + Math.ceil((x + w + CLIP_MARGIN) * k)),
      Math.min(cb, ct + Math.ceil((y + h + CLIP_MARGIN) * k)),
    ];
    if (rect[2] <= rect[0] || rect[3] <= rect[1]) throw new Error(`the clip ${name} of ${scene} is outside its form`);
    const clipped = crop(p.picture, rect);
    return { png: encodePng(clipped), scale: k, window: true, carets: clipped.carets };
  },
});

// A scene of FlexGridShots, as `<Name>.png` beside the VBFlexGrid's topic pages.
const flexShot = (name, scene) =>
  sceneShot(`Reference/Contributed/VBFLXGRD18/VBFlexGrid/Images/${name}.png`, "vbflexgrid", scene, FLEXGRID_POPUPS);

const flexGridShots = [
  flexShot("Overview", "overview"),
  flexShot("Structure_Zones", "zones"),
  flexShot("Merging_Free", "merging"),
  flexShot("CellFormatting_Cells", "formatting"),
  flexShot("Text_Wrapping", "wrapping"),
  flexShot("Selection_Modes", "selection"),
  flexShot("Editing_EditBox", "editing"),
  flexShot("ComboEditing_DropDown", "dropdown"),
  flexShot("ComboEditing_Calendar", "calendar"),
  flexShot("ComboEditing_Cues", "cues"),
  flexShot("CheckBoxes_States", "checkboxes"),
  flexShot("Sorting_Arrows", "sortarrows"),
  flexShot("MouseAndKeyboard_InsertMarks", "insertmark"),
  flexShot("Appearance_GridLines", "gridlines"),
  flexShot("Appearance_TextStyles", "textstyles"),
  flexShot("Appearance_WallPaper", "wallpaper"),
];

// ---- vb: test/shots/vb, VBShots, the VB, VBRUN and VBA sections' pictures of a running
// program: the VB package's controls and the form's drawing, one scene per picture, named on the
// exe's command line as the programs setup's forms are, and taken as sceneShot takes them. The
// VB package's library symbol is *VB, for the QRCode's Private members.

const VB_SHOTS = path.join(REPO_ROOT, "test", "shots", "vb");
// The windows the program shows besides its form: a combo box's dropped-down list.
const VB_POPUPS = /^ComboLBox$/;
const vbShot = (out, scene) => sceneShot(`Reference/Default/${out}.png`, "vb", scene, VB_POPUPS);
// A scene of several forms: the program's other forms laid over the first where they are.
const vbForms = (out, scene) => sceneShot(`Reference/Default/${out}.png`, "vb", scene, FORM_CLASS);

// The scene's form with its File menu open, as Alt+F opens it (WM_SYSCOMMAND SC_KEYMENU 'f'
// posted to the form), the menu's window laid over the form's, as Preview_Window takes it.
const vbMenuShot = (out, scene) => ({
  out: `Reference/Default/${out}.png`,
  setup: "vb",
  once: true,
  window: true,
  take: (ctx) =>
    withProgram(ctx, scene, async (dir, w) => {
      await activated(ctx.desktop, w.hwnd, scene);
      const menu = await openFileMenu(ctx.desktop, w, scene);
      // the form is not made active again: that would close the menu
      const form = await windowPicture(ctx.desktop, w.hwnd, scene, path.join(dir, "form.png"));
      const drop = await windowPicture(ctx.desktop, menu.hwnd, "its File menu", path.join(dir, "menu.png"), {
        flags: MENU_PRINT,
      });
      return besideEachOther([await formWithMenu(ctx.desktop, w, form, menu, drop, scene)]);
    }),
});

// The windows the system gives a process besides its own: never part of a picture.
const SYSTEM_WINDOWS = /^(UAC_InputIndicatorOverlayWnd|UAC Input Indicator|ThunderRT6Main|IME|MSCTFIME UI|SysShadow)$/;

// The dialog a scene's program opens (MsgBox, InputBox, a common dialog) and nothing else: the
// program, started on the setup's desktop with the scene as its command line, waits in the
// dialog until the tool has it, and is then ended. Several scenes are laid out in rows of
// `perRow`. A program that writes "error" fails the picture with its text.
const programDialogShot = (out, setup, scenes, perRow = scenes.length) => ({
  out,
  setup,
  once: true,
  window: true,
  async take(ctx) {
    const shown = [];
    for (const scene of scenes) {
      const dir = path.join(ctx.signals, scene.replace(/\W/g, "-"));
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      const run = await launchOnDesktop({
        exe: ctx.exe.split("/").join("\\"),
        arg: scene,
        desktop: ctx.desktop,
        env: { ...process.env, TB_SHOT_SIGNALS: dir },
      });
      const error = path.join(dir, "error");
      const failed = () => {
        if (existsSync(error)) throw new Error(`scene ${scene}: ${readFileSync(error, "utf8").trim()}`);
      };
      try {
        const box = await waitFor(
          null,
          async () =>
            existsSync(error) ||
            (await desktopWindows(ctx.desktop)).find(
              (x) =>
                x.depth === 0 &&
                x.visible &&
                x.pid === run.pid &&
                !SYSTEM_WINDOWS.test(x.class) &&
                x.rect[2] > x.rect[0] &&
                x.rect[3] > x.rect[1],
            ),
          { timeout: 15000, interval: 200 },
        );
        failed();
        if (!box) throw new Error(`scene ${scene} opened no window`);
        say(setup, `${scene}: ${box.class} ${JSON.stringify(box.title)}`);
        // the program writes "shown" once it has put its box in the state the picture shows
        await signalled(dir, "shown");
        failed();
        shown.push(await windowPicture(ctx.desktop, box.hwnd, scene, path.join(dir, "dialog.png"), { active: true }));
      } finally {
        killTree(run.pid);
        run.launcher.kill();
        await Promise.race([run.exited, sleep(10000)]);
      }
    }
    return inRows(shown, perRow);
  },
});
const vbDialogShot = (out, scenes, perRow) => programDialogShot(`Reference/Default/${out}.png`, "vb", scenes, perRow);

const vbShots = [
  vbShot("VBRUN/Constants/Images/DrawStyleConstants", "drawstyle"),
  vbShot("VBRUN/Constants/Images/FillStyleConstants", "fillstyle"),
  vbShot("VBRUN/Constants/Images/DrawModeConstants", "drawmode"),
  vbShot("VB/Shape/Images/Shape_Kinds", "shapes"),
  vbShot("VB/Shape/Images/Shape_FillStyle", "shapefill"),
  vbShot("VB/Shape/Images/Shape_BorderStyle", "shapeborder"),
  vbShot("VB/CheckBox/Images/CheckBox_States", "checkbox"),
  vbShot("VB/OptionButton/Images/OptionButton_Styles", "optionbutton"),
  vbShot("VB/CommandButton/Images/CommandButton_Styles", "commandbutton"),
  vbShot("VB/ListBox/Images/ListBox_Styles", "listbox"),
  vbShot("VB/ComboBox/Images/ComboBox_Styles", "combobox"),
  vbShot("VB/QRCode/Images/QRCode_EccMode", "qrcode"),
  vbForms("VB/Form/Images/Form_BorderStyle", "formborders"),
  vbShot("VBA/Information/Images/QBColor", "qbcolor"),
  vbShot("VBRUN/Constants/Images/SystemColorConstants", "syscolors"),
  vbShot("VBRUN/Constants/Images/MousePointerConstants", "mousepointers"),
  vbMenuShot("VB/Menu/Images/Menu_File", "menu"),
  vbShot("VB/MDIForm/Images/MDIForm_Cascade", "mdi-cascade"),
  vbShot("VB/MDIForm/Images/MDIForm_TileHorizontal", "mdi-tilehorizontal"),
  vbShot("VB/MDIForm/Images/MDIForm_TileVertical", "mdi-tilevertical"),
  vbDialogShot("VBA/Constants/Images/VbMsgBoxStyle_Icons", ["msgbox:16", "msgbox:32", "msgbox:48", "msgbox:64"], 2),
  vbDialogShot(
    "VBA/Constants/Images/VbMsgBoxStyle_Buttons",
    ["msgbox:0", "msgbox:1", "msgbox:2", "msgbox:3", "msgbox:4", "msgbox:5", "msgbox:6"],
    3,
  ),
  vbDialogShot("VBA/Interaction/Images/InputBox", ["inputbox"]),
];

// ---- commonctls: test/shots/commonctls, CommonCtlsShots, the WinNativeCommonCtls section's
// pictures of its controls, one scene per picture, named on the exe's command line as the
// programs setup's forms are, and taken as sceneShot takes them. The scene form holds hidden
// controls of each class, which a scene places and shows.

const COMMONCTLS_SHOTS = path.join(REPO_ROOT, "test", "shots", "commonctls");
// The window the program shows besides its form: the DTPicker's dropped-down calendar.
const COMMONCTLS_POPUPS = /^DropDown$/;
const wnccShot = (out, scene) =>
  sceneShot(`Reference/Built-In/WinNativeCommonCtls/${out}.png`, "commonctls", scene, COMMONCTLS_POPUPS);

const commonCtlsShots = [
  wnccShot("Images/Overview", "overview"),
  wnccShot("ListView/Images/ListView_Views", "listview"),
  wnccShot("TreeView/Images/TreeView_Styles", "treeview"),
  wnccShot("Enumerations/Images/TreeLineStyleConstants", "treelines"),
  wnccShot("Enumerations/Images/TreeBorderStyleConstants", "treeborders"),
  wnccShot("Images/ProgressBar", "progressbar"),
  wnccShot("Images/Slider", "slider"),
  wnccShot("Images/MonthView", "monthview"),
  wnccShot("Images/DTPicker", "dtpicker"),
  wnccShot("Enumerations/Images/ImlDrawConstants", "imagelist"),
];

// ---- webview2: test/shots/webview2, WebView2Shots, the WebView2 section's picture of the
// control on a form, showing a page the form passed to NavigateToString, one line of it set by
// JsRun; taken as sceneShot takes a scene. The control's user data goes in the run's folder of
// signals. The program writes "shown" only once the page has loaded.

const WEBVIEW2_SHOTS = path.join(REPO_ROOT, "test", "shots", "webview2");
const webView2Shots = [
  sceneShot("Reference/Built-In/WebView2/WebView2/Images/WebView2_Page.png", "webview2", "page", /^$/),
];

// ---- cef: test/shots/cef, CefShots, the CEF section's picture of a CefBrowser showing the same
// kind of page as the WebView2 one, taken as sceneShot takes a scene. The CEF runtime is not part
// of twinBASIC: the setup downloads the release the CEF page links (v145, win32, the exe's
// architecture) into .claude/tb-cef of the main checkout, once for every run and worktree (139 MB;
// a temp folder is cleaned of what was not read lately, and Drover's job has one of its own, emptied
// with it), and names its folder to the program in
// TB_SHOT_CEF_RUNTIME, which the form passes to BrowserExecutableFolder; the control's cache
// goes under the LocalAppData that the stand-in shfolder.dll beside the exe names, in the run's
// folder of signals. The stand-in gives the browser the desktop's scale too, as it does Sample 1b's.

const CEF_SHOTS = path.join(REPO_ROOT, "test", "shots", "cef");
const CEF_RUNTIME_ZIP = "https://github.com/twinbasic/cef-runtimes/releases/download/v1.0.0/cefRuntime145_win32.zip";
const CEF_CACHE = path.join(mainCheckout(), ".claude", "tb-cef", "145_win32");
const CEF_RUNTIME = path.join(CEF_CACHE, "145_0_7632_160_Win32");

// The runtime's folder, downloaded and extracted (by Windows' own tar) when it is not there. It is
// extracted to a folder of this call's own and renamed into place whole, since the cef and smp-1b
// setups, or two runs, can ask for it at once.
async function cefRuntime(name) {
  const ready = () => existsSync(path.join(CEF_RUNTIME, "libcef.dll"));
  if (ready()) return CEF_RUNTIME;
  say(name, `downloading the CEF runtime into ${CEF_CACHE}`);
  mkdirSync(CEF_CACHE, { recursive: true });
  const part = mkdtempSync(path.join(CEF_CACHE, "part-"));
  try {
    const res = await fetch(CEF_RUNTIME_ZIP, { signal: AbortSignal.timeout(600000) });
    if (!res.ok) throw new Error(`the CEF runtime's download failed: HTTP ${res.status}`);
    const zip = path.join(part, path.basename(CEF_RUNTIME_ZIP));
    writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
    const tar = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
    const r = spawnSync(tar, ["-xf", zip, "-C", part], { encoding: "utf8", windowsHide: true });
    const got = path.join(part, path.basename(CEF_RUNTIME));
    if (r.status !== 0 || !existsSync(path.join(got, "libcef.dll"))) {
      throw new Error(`the CEF runtime did not extract to ${got}: ${r.stderr || r.error?.message || r.status}`);
    }
    try {
      renameSync(got, CEF_RUNTIME);
    } catch (e) {
      // another setup or run put its own there first
      if (!ready()) throw e;
    }
  } finally {
    rmSync(part, { recursive: true, force: true });
  }
  return CEF_RUNTIME;
}

async function startCef(run) {
  await buildStandin(run, "shfolder");
  return startPrograms(run, CEF_SHOTS);
}

async function prepareCef(run) {
  const ctx = await preparePrograms(run, "CefShots");
  const local = path.join(run.signals, "LocalAppData");
  mkdirSync(local, { recursive: true });
  copyFileSync(run.standin, path.join(path.dirname(ctx.exe), "shfolder.dll"));
  ctx.env = {
    // the package joins the folder and a file name with nothing between them
    TB_SHOT_CEF_RUNTIME: `${await cefRuntime(run.name)}\\`,
    TB_SHOT_LOCALAPPDATA: local,
    TB_SHOT_SCALE: String((await desktopDpi(run)) / 96),
  };
  return ctx;
}

const cefShots = [sceneShot("Reference/Built-In/CEF/CefBrowser/Images/CefBrowser_Page.png", "cef", "page", /^$/)];

// ---- waynes: test/shots/waynes, WaynesShots, the CustomControls section's pictures of its
// controls, one form of the package per scene, named on the exe's command line as the programs
// setup's forms are, and taken as sceneShot takes them. A form of the package shows nothing
// besides itself.

const WAYNES_SHOTS = path.join(REPO_ROOT, "test", "shots", "waynes");
const NO_POPUPS = /^$/;
const waynesShot = (out, scene) =>
  sceneShot(`Reference/Built-In/CustomControls/${out}.png`, "waynes", scene, NO_POPUPS);

// Several scenes of WaynesShots in rows of `perRow`, each the program's form, active, as
// `out`: a control in each of its states, a form in each of its border styles.
const waynesRuns = (out, scenes, perRow = scenes.length) => ({
  out: `Reference/Built-In/CustomControls/${out}.png`,
  setup: "waynes",
  once: true,
  window: true,
  async take(ctx) {
    const shown = [];
    for (const scene of scenes)
      shown.push(
        await withProgram(ctx, scene, async (dir, w) => {
          const error = path.join(dir, "error");
          if (existsSync(error)) throw new Error(`scene ${scene}: ${readFileSync(error, "utf8").trim()}`);
          return windowPicture(ctx.desktop, w.hwnd, scene, path.join(dir, "form.png"), { active: true });
        }),
      );
    return inRows(shown, perRow);
  },
});

const waynesShots = [
  waynesShot("Images/Overview", "overview"),
  waynesShot("Enumerations/Images/FillPattern", "fillpatterns"),
  waynesShot("Enumerations/Images/CornerShape", "corners"),
  waynesShot("Enumerations/Images/TextAlignment", "textalign"),
  waynesShot("Enumerations/Images/TextOverflowMode", "overflow"),
  waynesShot("Styles/Images/TextRendering", "textrendering"),
  waynesShot("Styles/Images/Borders", "borders"),
  waynesShot("Styles/Images/Fill", "fills"),
  waynesShot("WaynesSlider/Images/WaynesSlider", "slider"),
  waynesShot("WaynesTextBox/Images/WaynesTextBox", "textbox"),
  waynesShot("WaynesGrid/Images/WaynesGrid", "grid"),
  // PressedState cannot be shown: the program is told the mouse button is up as soon as it is
  // down, since no mouse button is down on a private desktop
  waynesRuns("WaynesButton/Images/WaynesButton_States", ["button:normal", "button:hover", "button:focused"]),
  waynesRuns(
    "Enumerations/Images/BorderStyle",
    [0, 1, 2, 3, 4, 5].map((v) => `borderstyle:${v}`),
    3,
  ),
];

// ---- samples: running programs. The IDE's own sample projects that run as programs, each
// taken as its author wrote it, with one change to the exported copy: each Now is a date literal,
// so that a time the program shows is the same in every picture (pinSampleClock). The setup
// `smp-<id>` exports the sample from the install, opens and builds it in the IDE as the programs
// setup does, starts the exe on a
// private desktop and takes its window as the system draws it. The samples do not write the
// signal files the other fixtures do, so each take finds the window itself and settles by what
// it can see: the window is there, its capture is the same twice in a row (windowPicture), its
// caption is drawn active, and after a click the picture has changed. A click is BM_CLICK posted
// to the button's own window; a menu item is chosen as a keyboard user does (SC_KEYMENU, then
// the arrow and Return keys posted to the form: the menu's loop reads them); a window of the
// CustomControls package (Samples 6 and 8) draws its own buttons and reads the mouse from the
// hardware, which a private desktop has none of, so those are taken as they open. The pictures
// go to Tutorials/Samples/Images/Sample_<id>.png.

const SAMPLE_OUT = (id) => `Tutorials/Samples/Images/Sample_${id}.png`;
const WM_KEYDOWN = 0x100;
const WM_KEYUP = 0x101;
const WM_CHANGEUISTATE = 0x127;
const VK_RETURN = 0x0d;
const VK_DOWN = 0x28;
// UIS_SET (1) with UISF_HIDEFOCUS | UISF_HIDEACCEL (1 | 2) in the high word: the state of a
// user of the mouse, as the vb setup's boxes are put in (no focus rectangle, no underlines)
const MOUSE_USER_STATE = (3 << 16) | 1;

function sampleSetup(id) {
  return {
    start: (run) => startSampleProgram(run, id),
    prepare: id === "22" ? prepareSampleInIde : prepareSampleProgram,
  };
}

// The samples whose programs are given a stand-in DLL beside the exe, a project of
// test/shots/<dll> that Windows loads before the system's library of that name (neither is one
// of the KnownDLLs):
// - shfolder.dll, for the samples that look up Documents or LocalAppData through it and write
//   there (Samples 1a and 1b: the web files of Examples 2 to 4; 1b's CEF runtime and cache), so
//   that both are folders of the run under %TEMP%. `cef` names the CEF runtime the program looks
//   for under LocalAppData.
// - iphlpapi.dll, for Sample 2, whose GetIpAddrTable answers with made-up addresses, so that the
//   machine's own never reach a picture (owner, 2026-12-08).
const SAMPLE_STANDINS = {
  "1a": { dll: "shfolder", folders: true },
  "1b": { dll: "shfolder", folders: true, cef: path.join("twinBASIC_CEF_Runtime", path.basename(CEF_RUNTIME)) },
  2: { dll: "iphlpapi" },
};

// The stand-in DLL, the project test/shots/<dll>, built into the setup's work folder: `run.standin`.
async function buildStandin(run, dll) {
  // by tbbuild in a slot of its own: the lane's add-in build refuses a DLL that is no add-in
  say(run.name, `building the stand-in ${dll}.dll`);
  const work = path.join(run.work, dll);
  mkdirSync(work, { recursive: true });
  const built = await buildTree({ src: path.join(REPO_ROOT, "test", "shots", dll), work, ide });
  // under the name Windows looks for: the built file's has its architecture
  run.standin = path.join(work, `${dll}.dll`);
  copyFileSync(built, run.standin);
}

// The desktop's DPI: a window of the IDE, which is per-monitor aware, says it.
const desktopDpi = async (run) => Math.max(96, ...(await desktopWindows(run.lane.desktop)).map((w) => w.dpi));

async function startSampleProgram(run, id) {
  run.step = "open";
  run.signals = path.join(run.work, "signals");
  mkdirSync(run.signals, { recursive: true });
  if (SAMPLE_STANDINS[id]) await buildStandin(run, SAMPLE_STANDINS[id].dll);
  say(run.name, `opening Sample ${id}`);
  const tree = run.lane.exportSample(`Sample ${id}`);
  // the time the program shows is the tool's own, in the exported copy only (lib/shot-time.mjs)
  const pinned = pinSampleClock(tree);
  if (pinned) say(run.name, `Now replaced by ${SAMPLE_NOW} in the copy, ${pinned} time(s)`);
  return run.lane.open(tree);
}

async function prepareSampleProgram(run) {
  const ctx = await preparePrograms(run, run.name);
  const id = Object.keys(SAMPLE_STANDINS).find((k) => run.name === `smp-${k}`);
  const standin = id && SAMPLE_STANDINS[id];
  const folders = standin && {
    dll: run.standin,
    name: `${standin.dll}.dll`,
    folders: !!standin.folders,
    cef: standin.cef && { link: standin.cef, runtime: await cefRuntime(run.name) },
  };
  return { ...ctx, systemDpi: await desktopDpi(run), folders, programs: 0 };
}

// The program's environment, and what it is given: with `ctx.folders`, the stand-in DLL beside
// the exe, and for shfolder.dll a Documents and a LocalAppData of this program's own in the
// run's signals (the CEF runtime linked into the second, a junction to the downloaded one).
function sampleEnvironment(ctx) {
  const env = { ...process.env };
  if (!ctx.folders) return { env, done: () => {} };
  // once: a program of an earlier shot can still hold the copy while it ends
  const dll = path.join(path.dirname(ctx.exe), ctx.folders.name);
  if (!existsSync(dll)) copyFileSync(ctx.folders.dll, dll);
  if (!ctx.folders.folders) return { env, done: () => {} };
  const root = path.join(ctx.signals, `folders-${++ctx.programs}`);
  const documents = path.join(root, "Documents");
  const local = path.join(root, "LocalAppData");
  mkdirSync(documents, { recursive: true });
  mkdirSync(local, { recursive: true });
  let link = null;
  if (ctx.folders.cef) {
    link = path.join(local, ctx.folders.cef.link);
    mkdirSync(path.dirname(link), { recursive: true });
    symlinkSync(ctx.folders.cef.runtime, link, "junction");
  }
  env.TB_SHOT_DOCUMENTS = documents;
  env.TB_SHOT_LOCALAPPDATA = local;
  // the scale of the pages of a CEF browser, which finds no display here (test/shots/shfolder)
  env.TB_SHOT_SCALE = String(ctx.systemDpi / 96);
  // the junction is removed on its own, never followed into the runtime it names
  return { env, done: () => link && unlinkSync(link) };
}

// Sample 22's manifest asks for administrator rights, which a program started on a private desktop
// is refused ("the requested operation requires elevation"): it is run from the IDE (F5) instead,
// on the IDE's desktop, as the ListView picture's program is.
async function prepareSampleInIde(run) {
  run.step = "shoot";
  return { c: run.c, ideDesktop: run.lane.desktop, signals: run.signals, systemDpi: await desktopDpi(run) };
}

// Starts the sample's exe on the setup's desktop, runs `fn(program)`, and ends it.
async function sampleProgram(ctx, fn) {
  const { env, done } = sampleEnvironment(ctx);
  try {
    const program = await launchOnDesktop({
      exe: ctx.exe.split("/").join("\\"),
      desktop: ctx.desktop,
      env,
    });
    try {
      return await fn(program);
    } finally {
      killTree(program.pid);
      program.launcher.kill();
      await Promise.race([program.exited, sleep(10000)]);
    }
  } finally {
    done();
  }
}

// The program's windows (the children of the visible ones too) once `find` finds what it looks for.
async function sampleWait(desktop, pid, what, find, timeout = 30000) {
  let found = null;
  const ok = await waitFor(
    null,
    async () => {
      const windows = (await desktopWindows(desktop, { children: true })).filter((w) => w.pid === pid);
      found = find(windows);
      return !!found;
    },
    { timeout, interval: 250 },
  );
  if (!ok) throw new Error(`${what} never appeared`);
  return found;
}

// The program's form: a visible top-level window of a form's class that has a size.
const formOf = (windows) =>
  windows.find((w) => w.depth === 0 && w.visible && FORM_CLASS.test(w.class) && w.rect[2] > w.rect[0]);

// The window's picture, as the page shows it: `window.picture` sized and scaled.
const sampleShot = (p) => besideEachOther([p]);

// A button of the form, by its caption, left to right when several have it.
const buttonsOf = (windows, title) =>
  windows
    .filter((w) => w.depth === 1 && w.visible && w.class === "ThunderRT6CommandButton" && w.title === title)
    .sort((a, b) => a.rect[0] - b.rect[0]);

// A picture of the window that is not `before`, once it has stopped changing: what a click made.
async function pictureAfter(ctx, w, name, file, before) {
  let p = null;
  const ok = await waitFor(
    null,
    async () => {
      p = await sampleWindowPicture(ctx, w.hwnd, name, file);
      return !p.picture.rgba.equals(before.picture.rgba);
    },
    { timeout: 20000, interval: 250 },
  );
  if (!ok) throw new Error(`the window of ${name} did not change after the click`);
  return p;
}

// A message box of the sample, once its text starts as `text` says.
const messageBoxOf = (windows, text) => {
  const box = windows.find((w) => w.depth === 0 && w.visible && w.class === "#32770");
  return box && windows.some((w) => w.depth === 1 && w.class === "Static" && text.test(w.title)) ? box : null;
};

// The box in the state of a user of the mouse, then its picture. It is told to draw itself again: a
// box that showed the focus rectangle keeps it otherwise, and has its text drawn over itself.
async function boxShot(ctx, box, name, file) {
  // once it is drawn: a box still being made takes the state, and then sets its own
  await sampleWindowPicture(ctx, box.hwnd, name, file);
  await postWindowMessage(ctx.desktop, box.hwnd, WM_CHANGEUISTATE, MOUSE_USER_STATE, 0);
  await redrawWindow(ctx.desktop, box.hwnd);
  return sampleShot(await sampleWindowPicture(ctx, box.hwnd, name, file));
}

// The window's picture, cropped to its visible frame, its frame drawn as the active window's, as a
// window the user is working in has it: two equal captures in a row. A window of a program that is
// not DPI aware (a message box of Sample 1 or 17) is drawn by PrintWindow at 96 DPI in the top
// left of a bitmap the size of the window on a display at 150%, the desktop scaling it only when
// it shows it: the picture is that corner, the frame scaled down the same way.
async function sampleWindowPicture(ctx, hwnd, name, file, { desktop = ctx.desktop, once = false, blurring = [] } = {}) {
  let last = null;
  for (const end = Date.now() + 45000; Date.now() < end; ) {
    const { info, picture } = await stableWindow(desktop, hwnd, name, file, 2, {
      once: true,
      drawnActive: true,
      blurring,
    });
    const png = readFileSync(file);
    // equal but for where the caret is in either (stableWindow)
    const carets = caretsOfBoth(last?.carets, picture.carets);
    if (!once && !(last && sameOutside(last.png, png, carets))) {
      last = { png, carets: picture.carets };
      await sleep(STABLE_GAP);
      continue;
    }
    const f = Math.min(1, info.dpi / ctx.systemDpi);
    const [l, t, r, b] = info.frame;
    const box = [Math.floor(l * f), Math.floor(t * f), Math.ceil(r * f), Math.ceil(b * f)];
    return { picture: crop({ ...picture, carets }, box), dpi: info.dpi, frame: box, client: info.client };
  }
  throw new Error(`the window of ${name} did not stay active and unchanged`);
}

const sampleFile = (ctx, id) => {
  const dir = path.join(ctx.signals, `sample-${id}`);
  mkdirSync(dir, { recursive: true });
  return path.join(dir, "window.png");
};

// Sample 1, Sample 2 and Sample 17: the message box the program opens first. Sample 2's page
// already has a picture of its code as Sample_2.png, so its box is Sample_2_MessageBox.png.
const sampleBoxShot = (id, text, out = SAMPLE_OUT(id)) => ({
  out,
  setup: `smp-${id}`,
  once: true,
  window: true,
  take: (ctx) =>
    sampleProgram(ctx, async (program) => {
      const windows = await sampleWait(ctx.desktop, program.pid, `the box of Sample ${id}`, (ws) =>
        messageBoxOf(ws, text) ? ws : null,
      );
      return boxShot(ctx, messageBoxOf(windows, text), `Sample ${id}`, sampleFile(ctx, id));
    }),
});

// The form and its controls in the state of a user of the mouse, so that the button with the focus
// has no dotted rectangle. Windows gives a new window the state of whoever used the machine last:
// after a key pressed on the user's own desktop the rectangle shows, and after a click it does not.
// Each window is sent the state itself (WM_UPDATEUISTATE). The form is captured first, with
// `options` for sampleWindowPicture, so that it has stopped changing (with `once`, only so that it
// is drawn): one still being made sets its own state after. Excel's message box and the References
// dialog of its editor are put in the state the same way, underlined keys included.
async function mouseUser(ctx, hwnd, name, file, { desktop = ctx.desktop, ...options } = {}) {
  await sampleWindowPicture(ctx, hwnd, name, file, { desktop, ...options });
  const windows = await desktopWindows(desktop, { children: true });
  for (const w of [{ hwnd }, ...childrenOf(windows, hwnd)]) {
    await postWindowMessage(desktop, w.hwnd, WM_UPDATEUISTATE, MOUSE_USER_STATE, 0);
  }
  // a button takes the state and does not draw itself again for it
  await redrawWindow(desktop, hwnd);
}

// A sample whose first form is the picture, `actions` done to it first.
const sampleFormShot = (id, actions = async () => {}) => ({
  out: SAMPLE_OUT(id),
  setup: `smp-${id}`,
  once: true,
  window: true,
  take: (ctx) =>
    sampleProgram(ctx, async (program) => {
      const name = `Sample ${id}`;
      const form = await sampleWait(ctx.desktop, program.pid, `the form of ${name}`, formOf);
      const file = sampleFile(ctx, id);
      await mouseUser(ctx, form.hwnd, name, file, { once: actions === sampleClock });
      return sampleShot(await actions(ctx, program, form, file));
    }),
});
// the form as it opens
const sampleOpened = (ctx, program, form, file) => sampleWindowPicture(ctx, form.hwnd, `Sample ${program.pid}`, file);

// Sample 6's form shows the time and ticks every second, so no two captures are equal: it is taken
// once, at whatever second the capture finds. Nothing else on it changes.
const sampleClock = (ctx, _program, form, file) =>
  sampleWindowPicture(ctx, form.hwnd, "Sample 6", file, { once: true });

// Sample 20: both Populate buttons pressed, the tree and the list full of their data.
async function samplePopulate(ctx, program, form, file) {
  const name = "Sample 20";
  const populate = async (index, before) => {
    const windows = await sampleWait(ctx.desktop, program.pid, "the Populate buttons", (ws) =>
      buttonsOf(ws, "Populate with data").length === 2 ? ws : null,
    );
    await postWindowMessage(ctx.desktop, buttonsOf(windows, "Populate with data")[index].hwnd, BM_CLICK, 0, 0);
    return pictureAfter(ctx, form, name, file, before);
  };
  let p = await sampleWindowPicture(ctx, form.hwnd, name, file);
  p = await populate(0, p);
  return populate(1, p);
}

// Sample 19: the File menu's two items, as a keyboard user chooses them (Alt+F, Return; Alt+F,
// Down, Return), which add a red and a blue child window.
async function sampleMdiChildren(ctx, program, form, file) {
  const name = "Sample 19";
  const choose = async (down, child) => {
    await openFileMenu(ctx.desktop, { hwnd: form.hwnd, pid: program.pid }, name);
    if (down) await postWindowMessage(ctx.desktop, form.hwnd, WM_KEYDOWN, VK_DOWN, 0);
    await postWindowMessage(ctx.desktop, form.hwnd, WM_KEYDOWN, VK_RETURN, 0);
    await sampleWait(ctx.desktop, program.pid, `the ${child} window`, (ws) =>
      ws.find((w) => w.depth === 1 && w.visible && w.title === child),
    );
  };
  await choose(false, "ChildRed");
  await choose(true, "ChildBlue");
  return sampleWindowPicture(ctx, form.hwnd, name, file);
}

// Sample 22: run from the IDE; its form as it opens. The form's buttons are never pressed.
const sample22Shot = {
  out: SAMPLE_OUT("22"),
  setup: "smp-22",
  once: true,
  window: true,
  async take(ctx) {
    const { c } = ctx;
    await startRun(c);
    try {
      const form = await waitFor(
        null,
        async () => (await desktopWindows(ctx.ideDesktop)).find((w) => w.visible && w.class === "ThunderFormDC"),
        { timeout: 60000, interval: 250 },
      );
      if (!form) throw new Error("the form of Sample 22 never appeared");
      const file = sampleFile(ctx, "22");
      const desktop = ctx.ideDesktop;
      await mouseUser(ctx, form.hwnd, "Sample 22", file, { desktop });
      return sampleShot(await sampleWindowPicture(ctx, form.hwnd, "Sample 22", file, { desktop }));
    } finally {
      await stopRun(c);
    }
  },
};

// Sample 0: a report's preview window, opened by its button on the main form (BM_CLICK). The page
// header prints the time the report was opened, so a retake always shows another time.
const sampleReportShot = (name, button, title) => ({
  out: `Tutorials/Samples/Images/Sample_0_${name}.png`,
  setup: "smp-0",
  once: true,
  window: true,
  take: (ctx) =>
    sampleProgram(ctx, async (program) => {
      const windows = await sampleWait(ctx.desktop, program.pid, `the button ${button}`, (ws) =>
        buttonsOf(ws, button).length ? ws : null,
      );
      await postWindowMessage(ctx.desktop, buttonsOf(windows, button)[0].hwnd, BM_CLICK, 0, 0);
      const report = await sampleWait(ctx.desktop, program.pid, `the report ${title}`, (ws) =>
        ws.find((w) => w.depth === 0 && w.visible && w.title === title && w.rect[2] > w.rect[0]),
      );
      return sampleShot(await sampleWindowPicture(ctx, report.hwnd, `Sample 0 ${name}`, sampleFile(ctx, `0-${name}`)));
    }),
});

// Samples 1a and 1b: an example form, opened by its button on the main form ("Example <n>: ...",
// BM_CLICK). A box the example opens (Examples 2 and 3 tell, once the browser is ready, where
// they put the web files) is closed as it appears (WM_CLOSE, as OK). The form is taken once each
// of its browsers has a renderer window (Chrome_RenderWidgetHostHWND, a child of the form in
// both WebView2 and CEF) that shows more than one colour, no box is open, and its picture has not
// changed for SAMPLE_QUIET ms. Left out of that comparison, since they go on after the page is there:
// - Example 3's preview, the browser furthest right, animates a field of stars for ever
//   (`SAMPLE_MOVING`): it has to be moving instead, which says that its page runs. The picture
//   shows the stars wherever they are.
// - A blinking text cursor (`SAMPLE_CURSORS`, rectangles in the picture's pixels).
// The picture is one with the address bar's cursor shown, as it comes to rest. Example 1
// shows a live site and the times of its events, so every retake differs.
const SAMPLE_QUIET = 1500;
const SAMPLE_MOVING = { 3: "right" };
// The address bar's cursor, on Examples 1 to 3: `rest` is a pixel that is dark while it shows.
const ADDRESS_CURSOR = { x0: 181, y0: 62, x1: 189, y1: 102, rest: [184, 68] };
const SAMPLE_CURSORS = { 1: [ADDRESS_CURSOR], 2: [ADDRESS_CURSOR], 3: [ADDRESS_CURSOR] };
// How long a settled form is waited for to show its cursor.
const SAMPLE_REST = 2000;
// The examples whose page opens a box of its own over itself, closed as a visitor does, by
// Escape (owner, 2026-12-14: "We don't want that in a documentation screenshot"): twinbasic.com,
// Sample 1b's Example 1, shows a newsletter box 3 s after it loads, until 1 Feb 2027, once a day
// by its cookie, and closes it on Escape. Escape is pressed in the browser before each capture
// once the page is drawn (it stops one that is loading), so the box is closed whenever it opens. The picture of
// such a page, a live site, has to stay unchanged for SAMPLE_QUIET_LIVE ms, since a part of it can
// arrive late (the XYplorer logo, once).
const SAMPLE_ESCAPE = { "1b": [1] };
const SAMPLE_QUIET_LIVE = 3000;

const sampleExampleShot = (id, n) => ({
  out: `Tutorials/Samples/Images/Sample_${id}_Example${n}.png`,
  setup: `smp-${id}`,
  once: true,
  window: true,
  take: (ctx) =>
    sampleProgram(ctx, async (program) => {
      const name = `Sample ${id} Example ${n}`;
      const button = (ws) =>
        ws.find(
          (w) =>
            w.depth === 1 && w.visible && w.class === "ThunderRT6CommandButton" && w.title.startsWith(`Example ${n}:`),
        );
      const windows = await sampleWait(ctx.desktop, program.pid, `the button of Example ${n}`, (ws) =>
        button(ws) ? ws : null,
      );
      const main = formOf(windows);
      await postWindowMessage(ctx.desktop, button(windows).hwnd, BM_CLICK, 0, 0);
      const form = await sampleWait(ctx.desktop, program.pid, `the form of Example ${n}`, (ws) =>
        ws.find(
          (w) =>
            w.depth === 0 && w.visible && FORM_CLASS.test(w.class) && w.hwnd !== main.hwnd && w.rect[2] > w.rect[0],
        ),
      );
      const file = sampleFile(ctx, `${id}-${n}`);
      const pressEscape = SAMPLE_ESCAPE[id]?.includes(n) ?? false;
      const options = { moving: SAMPLE_MOVING[n], cursors: SAMPLE_CURSORS[n], pressEscape };
      // on the others the address bar has the focus, and no button
      if (!SAMPLE_CURSORS[n]) await mouseUser(ctx, form.hwnd, name, file, { once: true });
      return sampleShot(await sampleSettled(ctx, program, form, name, file, options));
    }),
});

// The child windows of the top-level window `hwnd`: desktopWindows lists each top-level window
// followed by its children.
function childrenOf(windows, hwnd) {
  const at = windows.findIndex((w) => w.hwnd === hwnd);
  const out = [];
  for (let i = at + 1; at >= 0 && i < windows.length && windows[i].depth > 0; i++) out.push(windows[i]);
  return out;
}

// Whether two pictures are equal outside `rects`, each {x0, y0, x1, y1}.
function equalOutside(a, b, rects) {
  if (a.width !== b.width || a.height !== b.height) return false;
  const row = a.width * 4;
  for (let y = 0; y < a.height; y++) {
    const at = y * row;
    if (a.rgba.compare(b.rgba, at, at + row, at, at + row) === 0) continue;
    for (let x = 0; x < a.width; x++) {
      const i = at + x * 4;
      if (a.rgba.readUInt32LE(i) !== b.rgba.readUInt32LE(i) && !inRects(rects, x, y)) return false;
    }
  }
  return true;
}

// Whether the picture is one colour all over `r`.
function oneColour({ rgba, width, height }, r) {
  const first = rgba.readUInt32LE((Math.max(0, r.y0) * width + Math.max(0, r.x0)) * 4);
  for (let y = Math.max(0, r.y0); y < Math.min(height, r.y1); y++)
    for (let x = Math.max(0, r.x0); x < Math.min(width, r.x1); x++)
      if (rgba.readUInt32LE((y * width + x) * 4) !== first) return false;
  return true;
}

// Whether the page in `r`, a light one, is darkened, as a page is behind a box it opens over itself:
// its mean level under half.
function dimmed({ rgba, width, height }, r) {
  let sum = 0;
  let n = 0;
  for (let y = Math.max(0, r.y0); y < Math.min(height, r.y1); y += 3)
    for (let x = Math.max(0, r.x0); x < Math.min(width, r.x1); x += 3) {
      const i = (y * width + x) * 4;
      sum += rgba[i] + rgba[i + 1] + rgba[i + 2];
      n += 3;
    }
  return sum / n < 128;
}

// `r` without `n` pixels at each side.
const insetBy = (r, n) => ({
  x0: Math.ceil(r.x0 + n),
  y0: Math.ceil(r.y0 + n),
  x1: Math.floor(r.x1 - n),
  y1: Math.floor(r.y1 - n),
});

const ONE_COLOUR = "a browser of it showed one colour";

// The example form `form` once settled (above); `moving` "right" says that the browser furthest
// right is animated, `cursors` are the rectangles of text cursors, and `pressEscape` presses Escape
// in each browser while the page stands still (SAMPLE_ESCAPE).
async function sampleSettled(
  ctx,
  program,
  form,
  name,
  file,
  { moving = null, cursors = [], pressEscape = false, timeout = 90000 } = {},
) {
  const quiet = pressEscape ? SAMPLE_QUIET_LIVE : SAMPLE_QUIET;
  const start = Date.now();
  let last = null;
  let since = 0;
  let moved = 0;
  let settled = 0;
  let state = "no browser of it had a renderer window";
  while (Date.now() - start < timeout) {
    const windows = await desktopWindows(ctx.desktop, { children: true });
    const box = windows.find((w) => w.pid === program.pid && w.depth === 0 && w.visible && w.class === "#32770");
    if (box) {
      await postWindowMessage(ctx.desktop, box.hwnd, WM_CLOSE);
      last = null;
      await sleep(100);
      continue;
    }
    const children = childrenOf(windows, form.hwnd).filter((w) => w.visible);
    const renderers = children.filter((w) => w.class === "Chrome_RenderWidgetHostHWND");
    if (renderers.length === 0) {
      await sleep(100);
      continue;
    }
    // not while the page loads, which Escape stops: once it is drawn and still for a second
    if (pressEscape && last && state !== ONE_COLOUR && Date.now() - since >= 1000) {
      // a key down and up, as a press: repeat count 1, the key's scan code 1. To the browser's own
      // window, which takes its keys, given the focus first: a page without it did not answer
      for (const w of children.filter((x) => x.class === "Chrome_WidgetWin_1")) {
        await activateWindow(ctx.desktop, w.hwnd);
        await postWindowMessage(ctx.desktop, w.hwnd, WM_KEYDOWN, VK_ESCAPE, 0x00010001);
        await postWindowMessage(ctx.desktop, w.hwnd, WM_KEYUP, VK_ESCAPE, 0xc0010001);
      }
    }
    const p = await sampleWindowPicture(ctx, form.hwnd, name, file, { once: true });
    const [dx, dy] = [form.rect[0] + p.frame[0], form.rect[1] + p.frame[1]];
    const placed = (w) => ({ x0: w.rect[0] - dx, y0: w.rect[1] - dy, x1: w.rect[2] - dx, y1: w.rect[3] - dy });
    const browsers = renderers.map(placed);
    const animated = moving === "right" ? browsers.reduce((a, b) => (b.x0 > a.x0 ? b : a)) : null;
    const skip = [...cursors, ...(animated ? [animated] : [])];
    if (animated && last) {
      const still = equalOutside(p.picture, last.picture, [
        { x0: 0, y0: 0, x1: animated.x0, y1: p.picture.height },
        { x0: animated.x1, y0: 0, x1: p.picture.width, y1: p.picture.height },
        { x0: 0, y0: 0, x1: p.picture.width, y1: animated.y0 },
        { x0: 0, y0: animated.y1, x1: p.picture.width, y1: p.picture.height },
      ]);
      moved = still ? 0 : moved + 1;
    }
    if (!last || !equalOutside(p.picture, last.picture, skip)) {
      since = Date.now();
      settled = 0;
      state = last
        ? `its picture kept changing, the last two: ${JSON.stringify(pixelsDiffering(last.picture, p.picture))}`
        : "its picture kept changing";
    } else if (browsers.some((b) => oneColour(p.picture, insetBy(b, BROWSER_INSET * (p.dpi / 96))))) {
      since = Date.now();
      state = ONE_COLOUR;
    } else if (pressEscape && Date.now() - since >= quiet && browsers.some((b) => dimmed(p.picture, b))) {
      state = "a box of the page's own stayed open over it";
    } else if (animated && moved < 3) {
      state = "its animated browser did not move";
    } else if (Date.now() - since >= quiet) {
      settled ||= Date.now();
      const pixel = (x, y) => [...p.picture.rgba.subarray((y * p.picture.width + x) * 4).subarray(0, 3)];
      const resting = cursors.every((c) => !c.rest || pixel(...c.rest)[0] < 128);
      if (resting || Date.now() - settled >= SAMPLE_REST) return p;
    }
    last = p;
    await sleep(100);
  }
  const shown = windowsShown(await desktopWindows(ctx.desktop, { children: true }), form.hwnd);
  throw new Error(`the form of ${name} did not settle in ${timeout / 1000} s: ${state}; ${shown}`);
}

// What the desktop shows besides the form `hwnd`, for a failure's message: each visible top-level
// window that has a size, with the texts of a box, and the classes of the form's own children. A
// browser's processes are not the program's, so a box of one (CEF's "unable to load") is found
// nowhere else.
function windowsShown(windows, hwnd) {
  const others = windows
    .filter((w) => w.depth === 0 && w.visible && w.hwnd !== hwnd && w.rect[2] > w.rect[0] && w.rect[3] > w.rect[1])
    .map((w) => {
      const texts = childrenOf(windows, w.hwnd).filter((x) => x.class === "Static" && x.title);
      return `${w.class} "${w.title}"${w.class === "#32770" ? ` (${texts.map((x) => x.title).join(" ")})` : ""}`;
    });
  const classes = [...new Set(childrenOf(windows, hwnd).map((w) => w.class))];
  return `the form's children are ${classes.join(", ") || "none"}; also shown: ${others.join(", ") || "nothing"}`;
}

const sampleProgramShots = [
  sampleFormShot("0", sampleOpened),
  ...["1a", "1b"].flatMap((id) => [1, 2, 3, 4].map((n) => sampleExampleShot(id, n))),
  sampleReportShot("CountryReport", "Show Country Population Report (ADODB)", "Country Populate Preview"),
  sampleReportShot("CustomReport", "Show Custom Recordset Report", "Custom Recordset Example"),
  sampleBoxShot("1", /^Hello world!/),
  sampleBoxShot("2", /^IPV4 addresses assigned/, "Tutorials/Samples/Images/Sample_2_MessageBox.png"),
  sampleFormShot("1a", sampleOpened),
  sampleFormShot("1b", sampleOpened),
  sampleFormShot("6", sampleClock),
  sampleFormShot("8", sampleOpened),
  sampleBoxShot("17", /^Read record: 1,/),
  sampleFormShot("19", sampleMdiChildren),
  sampleFormShot("20", samplePopulate),
  sample22Shot,
];

// ---- xcalendar: test/shots/xcalendar, XCalendarShots, the xCalendar section's pictures of an
// xCalendar on a form, one scene per picture, taken as sceneShot takes them. The fixture embeds
// the TWINSERV package xCalendar as vbflexgrid embeds VBFLXGRD18. The control's two lists are
// child windows of the form, so no popup is laid over it.

const XCALENDAR_SHOTS = path.join(REPO_ROOT, "test", "shots", "xcalendar");
const xCalendarShot = (name, scene) =>
  sceneShot(`Reference/Contributed/xCalendar/Images/${name}.png`, "xcalendar", scene, NO_POPUPS);
const xCalendarShots = [
  xCalendarShot("Areas", "areas"),
  xCalendarShot("Enabled", "enabled"),
  xCalendarShot("GridCellEffect", "effects"),
  xCalendarShot("Sample", "sample"),
];

// ---- vbccr: test/shots/vbccr, VBCCRShots, the VBCCR18 section's picture of each control, with
// the TWINSERV package VBCCR18 embedded as vbflexgrid embeds VBFLXGRD18. A scene is a sheet, a
// form of several controls, and each picture is one control cut out of it (clipShot), without
// the form's frame.

const VBCCR_SHOTS = path.join(REPO_ROOT, "test", "shots", "vbccr");
// The windows a scene shows besides its form: a combo box's dropped-down list.
const VBCCR_POPUPS = /^ComboLBox$/;
// The window of a date picker's dropped calendar.
const VBCCR_CALENDAR = /^DropDown$/;
const vbccrClip = (control, sheet) =>
  clipShot(`Reference/Contributed/VBCCR18/Images/${control}.png`, "vbccr", sheet, control);
const vbccrShots = [
  ...["CheckBoxW", "OptionButtonW", "CommandButtonW", "CommandLink"].map((c) => vbccrClip(c, "buttons")),
  ...["TextBoxW", "LabelW", "WindowedLabel", "LinkLabel", "FrameW"].map((c) => vbccrClip(c, "text")),
  ...["ListBoxW", "VListBox", "ComboBoxW", "VirtualCombo"].map((c) => vbccrClip(c, "lists")),
  vbccrClip("ProgressBar", "bars"),
  // the settings pictures of the shared enumerations (Common.md): a whole form each
  ...[
    ["CCAppearanceConstants", "appearance"],
    ["CCBorderStyleConstants", "borderstyle"],
    ["CCBackStyleConstants", "backstyle"],
    ["CCLeftRightAlignmentConstants", "alignment"],
    ["CCVerticalAlignmentConstants", "valignment"],
    ["CCMousePointerConstants", "mousepointer"],
  ].map(([e, scene]) => sceneShot(`Reference/Contributed/VBCCR18/Images/${e}.png`, "vbccr", scene, NO_POPUPS)),
  // the TreeView, whose pages are a folder of their own with its pictures beside them, as
  // VBFlexGrid's are: the control from the sheet views, and its settings a whole form each
  clipShot("Reference/Contributed/VBCCR18/TreeView/Images/TreeView.png", "vbccr", "views", "TreeView"),
  ...[
    ["TvwLineStyleConstants", "tvlinestyle"],
    ["TvwVisualThemeConstants", "tvtheme"],
    ["Checkboxes", "tvcheckboxes"],
    ["MultiSelect", "tvmultiselect"],
  ].map(([name, scene]) =>
    sceneShot(`Reference/Contributed/VBCCR18/TreeView/Images/${name}.png`, "vbccr", scene, NO_POPUPS),
  ),
  // ImageCombo, FontCombo and ListView from the sheet items; a scene with a dropped list has the
  // list's window (ComboLBox) laid over its form
  clipShot("Reference/Contributed/VBCCR18/ImageCombo/Images/ImageCombo.png", "vbccr", "items", "ImageCombo"),
  clipShot("Reference/Contributed/VBCCR18/Images/FontCombo.png", "vbccr", "items", "FontCombo"),
  clipShot("Reference/Contributed/VBCCR18/ListView/Images/ListView.png", "vbccr", "items", "ListView"),
  ...[
    ["ImageCombo/Images/DroppedDown", "imcdropped"],
    ["Images/FontCombo_Recent", "ftcrecent"],
    ["ListView/Images/Views", "lvviews"],
    ["ListView/Images/Groups", "lvgroups"],
  ].map(([name, scene]) => sceneShot(`Reference/Contributed/VBCCR18/${name}.png`, "vbccr", scene, VBCCR_POPUPS)),
  // ToolBar, CoolBar, StatusBar, TabStrip, Pager and RichTextBox from the sheet strips, and the
  // settings of ToolBar and TabStrip, a whole form each
  ...[
    ["ToolBar/Images/ToolBar", "ToolBar"],
    ["CoolBar/Images/CoolBar", "CoolBar"],
    ["StatusBar/Images/StatusBar", "StatusBar"],
    ["TabStrip/Images/TabStrip", "TabStrip"],
    ["Images/Pager", "Pager"],
    ["RichTextBox/Images/RichTextBox", "RichTextBox"],
  ].map(([name, control]) => clipShot(`Reference/Contributed/VBCCR18/${name}.png`, "vbccr", "strips", control)),
  ...[
    ["ToolBar/Images/TbrTextAlignConstants", "tbrtextalign"],
    ["TabStrip/Images/TbsStyleConstants", "tbsstyle"],
  ].map(([name, scene]) => sceneShot(`Reference/Contributed/VBCCR18/${name}.png`, "vbccr", scene, NO_POPUPS)),
  // DTPicker and MonthView from the sheet dates; UpDown (with its text box), SpinBox, Slider,
  // HotKey and IPAddress from spins; Animation and MCIWnd from media, each with a file the
  // program writes; and the settings of each, a whole form each. The dropped calendar of a
  // DTPicker is its window DropDown, laid over the form.
  ...["DTPicker", "MonthView"].map((c) => vbccrClip(c, "dates")),
  ...["UpDown", "SpinBox", "Slider", "HotKey", "IPAddress"].map((c) => vbccrClip(c, "spins")),
  ...["Animation", "MCIWnd"].map((c) => vbccrClip(c, "media")),
  ...[
    ["DTPicker_CheckBox", "dtpcheckbox"],
    ["DTPicker_Formats", "dtpformats"],
    ["MonthView_Months", "mvmonths"],
    ["MonthView_MultiSelect", "mvmultiselect"],
    ["MonthView_Views", "mvviews"],
    ["UdnOrientationConstants", "udorientation"],
    ["SpinBox_Styles", "spbstyles"],
    ["SldTickStyleConstants", "sldticks"],
    ["Slider_SelectRange", "sldselect"],
    ["HotKey_States", "hkstates"],
    ["IPAddress_States", "ipastates"],
    ["Animation_Look", "anilook"],
    ["MCIWnd_Look", "mcilook"],
  ].map(([name, scene]) => sceneShot(`Reference/Contributed/VBCCR18/Images/${name}.png`, "vbccr", scene, NO_POPUPS)),
  sceneShot("Reference/Contributed/VBCCR18/Images/DTPicker_DroppedDown.png", "vbccr", "dtpdropped", VBCCR_CALENDAR),
  // the settings of the buttons, the lists, the text boxes and labels, the frame, the link
  // label, the progress bar and the image list, a whole form each; a combo box's with its list
  // dropped down, laid over its form
  ...[
    ["Images/CheckBoxW_Value", "chkvalue"],
    ["Images/CheckBoxW_Styles", "chkstyles"],
    ["Images/OptionButtonW_Styles", "optstyles"],
    ["Images/CmdImageListAlignmentConstants", "cmdimlalign"],
    ["Images/CommandButtonW_SplitButton", "cmdsplit"],
    ["Images/CommandLink_Looks", "cllooks"],
    ["Images/ListBoxW_MultiSelect", "lstmulti"],
    ["Images/ListBoxW_MultiColumn", "lstcolumns"],
    ["Images/TextBoxW_Password", "txtpassword"],
    ["Images/TextBoxW_MultiLine", "txtmultiline"],
    ["Images/TextBoxW_CueBanner", "txtcue"],
    ["Images/LblEllipsisFormatConstants", "lblellipsis"],
    ["Images/LabelW_Lines", "lbllines"],
    ["Images/WindowedLabel_Transparent", "wlbtransparent"],
    ["Images/FrameW_Looks", "fralooks"],
    ["LinkLabel/Images/LinkLabel_Looks", "llblooks"],
    ["Images/PrbStateConstants", "prbstate"],
    ["Images/ProgressBar_Text", "prbtext"],
    ["ImageList/Images/ImlDrawConstants", "imldraw"],
    ["ImageList/Images/ImageList_Overlay", "imloverlay"],
    // Style is set through each control's property bag, the only way to set it
    ["ImageCombo/Images/ImcStyleConstants", "imcstyle"],
    ["Images/CboStyleConstants", "cbostyle"],
    ["Images/LstStyleConstants", "lststyle"],
  ].map(([name, scene]) => sceneShot(`Reference/Contributed/VBCCR18/${name}.png`, "vbccr", scene, NO_POPUPS)),
  ...[
    ["Images/ComboBoxW_DroppedDown", "cbodropped"],
    ["Images/VirtualCombo_DroppedDown", "vcbdropped"],
  ].map(([name, scene]) => sceneShot(`Reference/Contributed/VBCCR18/${name}.png`, "vbccr", scene, VBCCR_POPUPS)),
];

// ---- dialogs: test/shots/dialogs, DialogShots, the VBComDlg and AutoCompleteLib sections'
// pictures, with both TWINSERV packages embedded as vbflexgrid embeds VBFLXGRD18: the dialogs of a
// CommonDialog, each taken as the vb setup's MsgBox is (programDialogShot), and a text box served by an
// AutoComplete with "Ap" typed into it, its suggestion list laid over the form (sceneRuns).

const DIALOG_SHOTS = path.join(REPO_ROOT, "test", "shots", "dialogs");
const AUTOCOMPLETE_POPUPS = /^Auto-Suggest Dropdown$/;
const comDlgShot = (name, scenes) =>
  programDialogShot(`Reference/Contributed/VBComDlg/Images/${name}.png`, "dialogs", scenes);
const comDlgShots = [
  comDlgShot("ShowColor", ["color-basic", "color-full"]),
  comDlgShot("ShowFont", ["font"]),
  comDlgShot("ShowFolderBrowser", ["folder-old", "folder-new"]),
  comDlgShot("ShowFind", ["find", "replace"]),
  comDlgShot("ShowPageSetup", ["pagesetup"]),
  comDlgShot("ShowOpen", ["open", "save"]),
  sceneRuns(
    "Reference/Contributed/AutoCompleteLib/Images/Options.png",
    "dialogs",
    ["suggest", "append", "suggestappend"],
    AUTOCOMPLETE_POPUPS,
  ),
];

// ---- codelens: test/shots/codelens, CodeLensDemo, two modules whose procedures the editor's
// CodeLens bar runs (setup codelens): the editor above the DEBUG CONSOLE, in a layout set in
// the page, the procedure run by a real click on its bar. The console's line times are shown as
// every picture shows them (SHOWN_CONSOLE_TIME); the time the run took changes from run to run
// too, and is set in the page once the real one is shown, as the feature map's memory figures are.

const CODELENS = path.join(REPO_ROOT, "test", "shots", "codelens");
const CODELENS_LAYOUT = {
  type: "horizontal",
  variableSize: true,
  size: "0%",
  content: [
    { id: "TOOLBAR", variableSize: false, size: "fit-content" },
    { id: "EDITOR", variableSize: true, size: "0%" },
    { id: "DEBUG CONSOLE", variableSize: false, size: "20%" },
  ],
};

async function startCodeLens(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, CODELENS)}`);
  return run.lane.open(CODELENS);
}

// The text of the DEBUG CONSOLE.
const consoleText = (c) => c.evaluate(`document.querySelector(".debugConsoleOuter")?.innerText ?? ""`);

// The CodeLens bar of `file`, which runs `procedure` (as the bar names it), clicked, and the
// editor down to the end of the file with the DEBUG CONSOLE below it, once the console holds
// each of `lines` ([text, how many times], once by default) and the time taken. `size` is the page's; the picture is `width` wide from
// the editor's left edge.
function codeLensShot(out, file, procedure, lines, { size, width, taken }) {
  return {
    out,
    setup: "codelens",
    async take({ c }) {
      await resetUi(c);
      try {
        return await atSize(c, size.width, size.height, async () => {
          if (!(await c.evaluate(`restorePanelLayout(${JSON.stringify(JSON.stringify(CODELENS_LAYOUT))})`))) {
            throw new Error("the page refused the layout");
          }
          await openFile(c, `/CodeLensDemo/Sources/${file}`);
          const bar = await waitFor(
            c,
            () =>
              c.evaluate(`(() => {
  const w = [...document.querySelectorAll(".codeLensWidget")].find((e) => e.innerText.includes(${JSON.stringify(procedure)}));
  const t = w && [...w.querySelectorAll("*")].reverse().find((e) => e.innerText?.includes(${JSON.stringify(procedure)}));
  const r = (t ?? w)?.getBoundingClientRect();
  return r && r.width ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`),
            { timeout: 30000, interval: 200 },
          );
          if (!bar) throw new Error(`the editor shows no CodeLens bar for ${procedure}`);
          const clear = await rectOf(c, '[title="Clear Debug Console"]');
          if (!clear) throw new Error("the DEBUG CONSOLE has no Clear button");
          await clickAt(c, clear.x + clear.width / 2, clear.y + clear.height / 2);
          if (!(await waitFor(c, () => c.evaluate("debugConsoleContent.dataNodes.length === 0"), { timeout: 5000 }))) {
            throw new Error("the DEBUG CONSOLE was not cleared");
          }
          await clickAt(c, bar.x + Math.min(bar.width / 2, 40), bar.y + bar.height / 2);
          const done = await waitFor(
            c,
            async () => {
              const text = await consoleText(c);
              return /time taken: [\d.]+s/.test(text) && lines.every(([l, n = 1]) => text.split(l).length > n);
            },
            { timeout: 30000, interval: 200 },
          );
          if (!done) throw new Error(`the run of ${procedure} printed ${JSON.stringify(await consoleText(c))}`);
          // each line's time and the time taken, once the real ones are shown
          await fixTimeTaken(c, taken);
          await parkMouse(c);
          const area = await c.evaluate(`(() => {
  const m = document.querySelector(".monaco-editor .lines-content").closest(".monaco-editor").getBoundingClientRect();
  const dc = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "DEBUG CONSOLE").closest(".toolWindowContainer").getBoundingClientRect();
  return { x: m.x, y: m.y, width: ${width}, height: dc.bottom - m.y };
})()`);
          return capture(c, path.basename(out, ".png"), snapOut(area, size.width, size.height));
        });
      } finally {
        await closeTabs(c, [], { discard: true });
        await defaultLayout(c);
      }
    },
  };
}

const codeLensShots = [
  codeLensShot(
    "Features/Images/b0724fe2-636d-47db-a8fc-531a585ddaf9.png",
    "Vehicles.twin",
    "Garage.DoHonk",
    [["Executing 'CodeLensDemo.Garage.DoHonk'"], ["HONK!", 2]],
    { size: { width: 680, height: 860 }, width: 530, taken: "0.0000534s" },
  ),
  codeLensShot(
    "Features/Images/351d0147-cad3-4e16-89e5-0a9e43496740.png",
    "MyModule.twin",
    "MyModule.CheckScale",
    [["Executing 'CodeLensDemo.MyModule.CheckScale'"], ["Scale factor: "]],
    { size: { width: 800, height: 880 }, width: 640, taken: "0.0001564s" },
  ),
];

// ---- memory: test/shots/memory, MemoryDemo, whose Sub Main stops with s holding fifteen
// characters (setup memory): the MEMORY 1 pane at the stop, `s` typed into its box and
// entered, which the IDE turns into StrPtr(s). The pane is sized to two rows, which the
// characters and their terminating null fill exactly. The string's address changes from run
// to run: the address column is set in the page once the rows are read, as the CodeLens
// pictures' console times are. The run is started before the pane floats and ended after.

const MEMORY_PROJECT = path.join(REPO_ROOT, "test", "shots", "memory");
const MEMORY_ADDRESSES = ["&H0F423AC8", "&H0F423AD8"];
const MEMORY_TEXT = "H.e.l.l.o. .t.w.i.n.B.A.S.I.C...";

async function startMemory(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, MEMORY_PROJECT)}`);
  return run.lane.open(MEMORY_PROJECT);
}

// The pane's rows as the page shows them: their count, and the text column of each.
const memoryRows = (c) =>
  c.evaluate(`(() => {
  const rows = [...hexEditorPanel.outerDiv.querySelectorAll(".hexedr tbody tr")];
  return { count: rows.length, text: rows.map((r) => [...r.querySelectorAll("td.acell")].map((d) => d.textContent).join("")).join("") };
})()`);

const memoryShot = panelShot("Memory_String", "MEMORY 1", [696, 120], {
  setup: "memory",
  async before(c) {
    await startRun(c);
    if (!(await waitFor(c, () => c.evaluate("!!context.atBreakpoint?.value"), { timeout: 60000, interval: 100 }))) {
      throw new Error("the program did not stop at its Stop statement");
    }
  },
  async prepare(c) {
    // the pane's height for two rows: the rows follow the pane's size
    const sel = panelSel("MEMORY 1");
    for (let i = 0; i < 20; i++) {
      const { count } = await memoryRows(c);
      if (count === 2) break;
      await c.evaluate(`(() => {
  const p = document.querySelector(${JSON.stringify(sel)});
  p.style.height = (p.getBoundingClientRect().height + (${count} < 2 ? 4 : -4)) + "px";
})()`);
      await frames(c);
    }
    if ((await memoryRows(c)).count !== 2) throw new Error("the MEMORY 1 pane would not show two rows");
    await c.evaluate(
      `(() => { const i = hexEditorPanel.outerDiv.querySelector(".addr-input"); i.focus(); i.select(); })()`,
    );
    await typeText(c, "s");
    await pressKey(c, "Enter");
    // The rows are drawn again once the debugger answers, and the cell at the address then
    // takes the focus: the box can already read StrPtr(s) from the theme before.
    const read = await waitFor(
      c,
      async () =>
        (await c.evaluate(`hexEditorPanel.outerDiv.querySelector(".addr-input").value`)) === "StrPtr(s)" &&
        (await c.evaluate(`!!document.activeElement?.closest?.(".hexedr td.cell")`)) &&
        (await memoryRows(c)).text === MEMORY_TEXT,
      { timeout: 15000, interval: 100 },
    );
    if (!read) throw new Error(`the MEMORY 1 pane shows ${JSON.stringify(await memoryRows(c))}`);
    await c.evaluate(`(() => {
  const a = ${JSON.stringify(MEMORY_ADDRESSES)};
  hexEditorPanel.outerDiv.querySelectorAll(".hexedr tbody th.addr").forEach((t, i) => { t.textContent = a[i]; });
  document.activeElement?.blur();
})()`);
    await frames(c);
    const shown = await c.evaluate(
      `[...hexEditorPanel.outerDiv.querySelectorAll(".hexedr tbody th.addr")].map((t) => t.textContent)`,
    );
    if (JSON.stringify(shown) !== JSON.stringify(MEMORY_ADDRESSES)) {
      throw new Error(`the MEMORY 1 pane drew its addresses again: ${JSON.stringify(shown)}`);
    }
  },
  restore: (c) => stopRun(c),
});

// ---- package: the sample, a TWINPACK package, built (setup package), with its build path on a
// folder of the tool's own, PACKAGE_ROOT, which the page shows as SHOWN_ROOT: the DEBUG CONSOLE names
// the file the build creates, and the lane's own build path is the run's folder, which no page text
// is rewritten for. The folder is this run's alone, and removed at its end.

const PACKAGE_ROOT = TOOL_ROOT;
const PACKAGE_BUILD_PATH = path.join(PACKAGE_ROOT, "Build", "${ProjectName}_${Architecture}.${FileExtension}");

// Sets the time a run took, which the DEBUG CONSOLE's "time taken" line gives, to `taken`, in the
// page. Each shot gives a time of its own, so the page rewrite (SHOWN_TEXT) does not do it.
const fixTimeTaken = (c, taken) =>
  c.evaluate(`(() => {
  const walk = document.createTreeWalker(document.querySelector(".debugConsoleOuter"), NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    n.nodeValue = n.nodeValue.replace(/time taken: [\\d.]+s/, ${JSON.stringify(`time taken: ${taken}`)});
  }
})()`);

// ---- fusion: test/shots/fusion, FusionDemo, a Standard EXE referencing the 32-bit Microsoft
// Windows Common Controls 6.0 (MSCOMCTL.OCX, which has to be registered on the machine) with
// its Fusion mode fusionAllTo32: the compiler builds the Fusion host EXE as it loads the
// project. Its output path, the project's ActiveX Fusion Host EXE Output Path, is set in the
// staged copy to PACKAGE_ROOT, as the package's build path is.

const FUSION = path.join(REPO_ROOT, "test", "shots", "fusion");
const FUSION_LINE = "[BUILD] successfully built Fusion server file";

async function startFusion(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, FUSION)}, its Fusion host path ${PACKAGE_BUILD_PATH}`);
  const src = path.join(run.work, "fusion-src");
  cpSync(FUSION, src, { recursive: true });
  const file = path.join(src, "Settings");
  const settings = JSON.parse(readFileSync(file, "utf8"));
  settings["project.fusionBuildPath"] = PACKAGE_BUILD_PATH;
  writeFileSync(file, JSON.stringify(settings, null, "\t"));
  const { lane } = run;
  const c = await lane.open(src);
  // On BETA 1042 the first project an IDE opens empties the DEBUG CONSOLE twice, the second time
  // after the compiler has said that it built the host, whose line is then gone for good
  // (BUGS-TO-REPORT.md, console-cleared-at-open). A second project's open empties it once,
  // before its build, as on BETA 1034: the same project is opened again, from a copy beside it.
  const again = path.join(path.dirname(lane.project), "again", path.basename(lane.project));
  mkdirSync(path.dirname(again), { recursive: true });
  cpSync(lane.project, again);
  const r = await IDE_DRIVER.switchTo(c, again);
  if (r.asked !== 1) throw new Error("File > Open Project did not ask for the Fusion project's copy");
  lane.checkCompile(await waitForCompile(c, { project: again }), "the Fusion project's copy");
  return c;
}

// The DEBUG CONSOLE as the project's load leaves it, the line that says the host was built its
// only one, floated on its own. A line before it would name the lane's folder: the
// user's name is replaced in the console's text in the page, as for the LIMITED picture's
// restart line, and the panel is sized to show the last line, which the console scrolls to.
const fusionShot = {
  out: "Features/Images/569099635-bc9553a6-fcce-487d-a478-dbee557f33b1.png",
  setup: "fusion",
  async take({ c }) {
    await resetUi(c);
    try {
      // the panel's text is read once it shows: a hidden one has none
      const box = await floatPanel(c, "DEBUG CONSOLE", { width: 560, height: 116 });
      const text = await waitFor(
        c,
        async () => {
          const t = await consoleText(c);
          return (t.includes(FUSION_LINE) || /failed to build Fusion/.test(t)) && t;
        },
        { timeout: 60000, interval: 200 },
      );
      if (!text) throw new Error("the DEBUG CONSOLE said nothing of the Fusion host in 60 s");
      if (!text.includes(FUSION_LINE)) {
        throw new Error(`the compiler did not build the Fusion host: ${JSON.stringify(text.match(/.*Fusion.*/)?.[0])}`);
      }
      await nameUserAsUserIn(c, ".debugConsoleOuter");
      return await capture(c, "569099635", snapOut(box), { away: () => parkMouse(c) });
    } finally {
      await unfloatPanel(c, "DEBUG CONSOLE");
    }
  },
};

async function startPackage(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)}, its build path ${PACKAGE_BUILD_PATH}`);
  return run.lane.open(stageSample(run), { buildPath: PACKAGE_BUILD_PATH });
}

const packageBuildShot = {
  out: "Features/Packages/Images/8d74d820-9907-4e76-ac42-71d0233187f1.png",
  setup: "package",
  async take({ c }) {
    await resetUi(c);
    try {
      const box = await floatPanel(c, "DEBUG CONSOLE", { width: 560, height: 160 });
      const clear = await rectOf(c, '[title="Clear Debug Console"]');
      if (!clear) throw new Error("the DEBUG CONSOLE has no Clear button");
      await clickAt(c, clear.x + clear.width / 2, clear.y + clear.height / 2);
      if (!(await waitFor(c, () => c.evaluate("debugConsoleContent.dataNodes.length === 0"), { timeout: 5000 }))) {
        throw new Error("the DEBUG CONSOLE was not cleared");
      }
      const built = await buildProject(c);
      if (!built.ok || !/\.twinpack$/i.test(built.file ?? "")) {
        throw new Error(`the sample did not build a package: ${built.message ?? built.file}`);
      }
      return await capture(c, "8d74d820", snapOut(box), { away: () => parkMouse(c) });
    } finally {
      await unfloatPanel(c, "DEBUG CONSOLE");
    }
  },
};

// ---- package-server: the sample with test/shots/packages staged onto it (Greeting, a class to
// type a package's name into), signed out, with the network to TWINSERV: Project Settings' list
// of the packages TWINSERV serves, packages downloaded from it and embedded, and a package linked
// and the two questions the IDE then asks. The list is TWINSERV's live list, so the rows a
// picture shows change as packages are published. Every picture brings the project to its state
// itself and puts it back: what it ticks it unticks again before it leaves the dialog (the IDE
// deletes the project's copy of an embedded package at once), and the local packages folder is
// emptied, so each starts from the project as staged. packagesClean says when one did not.
// The IDE's APPDATA is a folder of the tool's own on PACKAGE_ROOT, PACKAGES_APPDATA: the
// questions about a linked copy name its path, and the lane's own APPDATA is under the user's
// profile. Publishing needs a publisher signed in (packagePublisherPublish opens the sign-in
// form first), so the confirmation box of a publish is not reachable and has no shot.
//
// settings-linked is the sample with a Settings file that links OLEGuids and an APPDATA with no
// copy of it, as a project opened on a machine that lacks the package; package-check is the
// sample with an older OLEGuids embedded, as the IDE embedded it when that was TWINSERV's newest:
// the tool downloads it from TWINSERV, by the address the IDE downloads from, and writes the
// reference the IDE writes for a package from TWINSERV. The IDE downloads only the newest build,
// and a package imported from a file has no publisher, which the check needs.

const PACKAGES = path.join(REPO_ROOT, "test", "shots", "packages");
const PACKAGES_APPDATA = path.join(PACKAGE_ROOT, "AppData", "Roaming");
const LOCAL_PACKAGES = path.join(PACKAGES_APPDATA, "twinBASIC", "packages");
const TWINSERV = "https://www.everythingaccess.com/twinbasic/packages";
// The package of the linked pictures and of the check, and the older build the check finds.
const OLEGUIDS = "OLE Guid and interface definitions";
const OLEGUIDS_ID = "{7E880520-9F56-45E1-9772-DF9FFE246715}";
const OUTDATED_VERSION = "1.0.0.9";
// The two packages of the import pictures, as the list names them.
const FORMATTER = "CSharpishStringFormater";
const FILE_PROPS = "FilePropertyExplorer";

async function startPackageServer(run) {
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)} with ${path.relative(REPO_ROOT, PACKAGES)}`);
  rmSync(PACKAGES_APPDATA, { recursive: true, force: true });
  mkdirSync(PACKAGES_APPDATA, { recursive: true });
  const src = stageSample(run);
  cpSync(PACKAGES, src, { recursive: true });
  return run.lane.open(src, { env: { APPDATA: PACKAGES_APPDATA } });
}

// The project's packages folder as staged, which every picture leaves as it found it.
const projectPackages = (c) =>
  c.evaluate(
    `Object.keys(fs.tree.resolvePath("twinbasic:${SAMPLE_FILE("Packages")}")?.entries ?? {}).sort().join(",")`,
  );

async function preparePackageServer(run) {
  const ctx = await prepareSample(run);
  return { ...ctx, lane: run.lane, packages: await projectPackages(run.c) };
}

// Throws when an earlier picture left a package in the project (its folder, or a reference that
// was applied), and empties the local packages folder (the IDE writes into it, and does not make it).
async function packagesClean({ c, packages }) {
  if (existsSync(LOCAL_PACKAGES)) {
    for (const f of readdirSync(LOCAL_PACKAGES)) rmSync(path.join(LOCAL_PACKAGES, f), { recursive: true, force: true });
  }
  const now = await projectPackages(c);
  const refs = await c.evaluate(
    `new Promise((done) => getProjectSettings((s) => done((s["project.references"] ?? []).filter((r) => !r.isCompilerPackage && String(r.path32).startsWith("/Packages/")).map((r) => r.name))))`,
    { awaitPromise: true },
  );
  if (now !== packages || refs.length) {
    throw new Error(
      `the project still holds a package from an earlier picture: its Packages folder holds ${now}, where ${packages} was staged${refs.length ? `, and it references ${refs.join(", ")}` : ""}`,
    );
  }
}

// Project > References, Cancel to close it.
const inReferences = (c, run) =>
  inDialog(c, { command: LIBRARY_REFERENCES, title: "Project Settings", close: "Cancel", still: 500 }, async () => {
    await noFlash(c);
    return run();
  });

const PE_SETTINGS = { css: '.panelHeaderIcon[title="Project Settings"]' };
// The IDE's completion list, its own box rather than Monaco's suggest widget.
const COMPLETIONS = ".debugConsoleEntryIntellisenseBox";
const REFERENCES_TAB = (name) => ({ css: ".referencesListChoiceOption", text: name });
// The list of the tab shown: the dialog holds one for each tab, the others hidden, and the
// list of Available COM References has the class of Available Packages' too.
const SHOWN_LIST = ".referencesListNewOuter:not(.referenceListHidden)";
const AVAILABLE_ROW = `${SHOWN_LIST} .referencesListNewAvailable .referencesListRow`;
const ENABLED_ROW = `${SHOWN_LIST} .referencesListNew .referencesListRow`;
const VERSION_HEADER = `${SHOWN_LIST} .referencesListRowHeader .referencesListColVersion`;
const IMPORT_BUTTON = { css: ".loadFromFile" };
const LOGIN_TIP = { css: ".warningNotLoggedIn" };
// The rows of a package in the list of Available Packages, by the start of the name the list
// shows, and the Enabled Libraries row of a reference, by a part of its name.
const AVAILABLE_ROW_OF = (name) => `${AVAILABLE_ROW}:has(.referencesListColName2[title^="${name}"])`;
const ENABLED_ROW_OF = (name) => `${ENABLED_ROW}:has(.referencesListColName[title*="${name}"])`;

// The tab of the dialog `name`, a real click, once it shows; for Available Packages, once the list
// holds TWINSERV's packages.
async function referencesTab(c, name) {
  await clickInModal(c, name);
  if (name === "Available Packages") {
    const listed = await waitFor(
      c,
      () => c.evaluate(`!!document.querySelector(${JSON.stringify(AVAILABLE_ROW_OF(OLEGUIDS))})`),
      { timeout: 30000, interval: 200 },
    );
    if (!listed) throw new Error("the Available Packages list never showed TWINSERV's packages");
  }
  await dialogStill(c, { ms: 500 });
}

// The visible box of the references list (the tab shown).
const referencesList = (c) => shownRect(c, SHOWN_LIST);

// The tick of each row of package `name` in Available Packages: `enabled`, `embedded`, each
// tickIcon2, tickIcon2empty or tickIconInProgress.
const packageRows = (c, name) =>
  c.evaluate(`[...document.querySelectorAll(${JSON.stringify(AVAILABLE_ROW_OF(name))})].map((r) => {
  const t = (e) => e?.innerHTML.match(/tickIcon\\w*/)?.[0] ?? null;
  return { enabled: t(r.querySelector(".referencesListColEnabled")), embedded: t(r.querySelector(".referencesListIsLocalPackage")) };
})`);

// A real click on `cell` (a class) of the first row of package `name` whose tick is `ticked`,
// the list scrolled first so that the row is `below` pixels under its header.
async function clickPackage(c, name, cell, { ticked, below = 56 }) {
  const row = `[...document.querySelectorAll(${JSON.stringify(AVAILABLE_ROW_OF(name))})].find((r) => r.querySelector(${JSON.stringify(`.referencesListColEnabled ${ticked ? ".tickIcon2" : ".tickIcon2empty"}`)}))`;
  const found = await c.evaluate(`(() => {
  const r = ${row};
  if (!r) return false;
  const list = r.closest(".referencesListNewOuter");
  const head = list.querySelector(".referencesListRowHeader").getBoundingClientRect();
  list.scrollTop += r.getBoundingClientRect().top - head.bottom - ${below};
  return true;
})()`);
  if (!found) throw new Error(`Available Packages has no ${ticked ? "ticked" : "unticked"} row of ${name}`);
  await frames(c);
  const p = await c.evaluate(`(() => {
  const b = ${row}.querySelector(${JSON.stringify(cell)}).getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
})()`);
  await clickAt(c, p.x, p.y);
}

// Ticks package `name` in Available Packages and waits for the IDE to download and embed it.
async function tickPackage(c, name) {
  await clickPackage(c, name, ".referencesListColEnabled", { ticked: false });
  const embedded = await waitFor(
    c,
    async () => (await packageRows(c, name)).some((r) => r.enabled === "tickIcon2" && r.embedded === "tickIcon2"),
    { timeout: 60000, interval: 200 },
  );
  if (!embedded)
    throw new Error(`${name} was not downloaded and embedded: ${JSON.stringify(await packageRows(c, name))}`);
  await dialogStill(c, { ms: 500 });
}

// Unticks package `name` in Available Packages, once no row of it is ticked; the IDE deletes the
// project's copy of it at once.
async function untickPackage(c, name) {
  await clickPackage(c, name, ".referencesListColEnabled", { ticked: true });
  const gone = await waitFor(c, async () => (await packageRows(c, name)).every((r) => r.enabled === "tickIcon2empty"), {
    timeout: 30000,
    interval: 200,
  });
  if (!gone) throw new Error(`${name} stayed ticked`);
  await dialogStill(c, { ms: 500 });
}

// Unticks a reference in Enabled Libraries, a real click, once its row has gone.
async function untickReference(c, name) {
  const t = await shownRect(c, `${ENABLED_ROW_OF(name)} .referencesListColEnabled`);
  if (!t) throw new Error(`Enabled Libraries has no row of ${name}`);
  await clickAt(c, t.x + t.width / 2, t.y + t.height / 2);
  if (!(await waitFor(c, async () => !(await shownRect(c, ENABLED_ROW_OF(name))), { timeout: 30000, interval: 200 }))) {
    throw new Error(`${name} stayed in Enabled Libraries`);
  }
  await dialogStill(c, { ms: 500 });
}

// Apply Changes, a real click; waits for the compiler the IDE restarts to compile the project.
async function applyChanges({ c, lane }) {
  const before = await compilerPid(c);
  // The IDE's own Clear, as its button does (the dialog covers the button): the crash count
  // checkCompile reads is the DEBUG CONSOLE's, so a crash an earlier Apply met is not counted
  // against this one. One does now and then: an ACCESS_VIOLATION in the compiler, BETA 1005.
  await c.evaluate("clearDebugConsole()");
  const since = c.wire?.mark();
  await clickInModal(c, "Apply Changes");
  await awaitNewCompiler(c, before, { why: "Apply Changes" });
  try {
    lane.checkCompile(await waitForCompile(c, { project: lane.project, since }), "the sample");
  } catch (e) {
    // the DEBUG CONSOLE's lines about a crash, which the message only counts
    const lines = await c.evaluate(
      `(debugConsoleContent.dataNodes ?? []).filter((l) => /NATIVE EXCEPTION|ParsingFileStart|crash/i.test(l)).map((l) => l.replace(/<[^>]*>/g, " ").slice(0, 300))`,
    );
    throw new Error(`${e.message}${lines.length ? `\n${lines.join("\n")}` : ""}`);
  }
  await parkMouse(c);
}

// Waits for the top dialog to be the IDE's question that starts with `text`, and to be still.
async function question(c, text) {
  const asked = await waitFor(
    c,
    () => c.evaluate(`(${TOP_MODAL})?.innerText.includes(${JSON.stringify(text)}) ?? false`),
    { timeout: 30000, interval: 200 },
  );
  if (!asked) throw new Error(`the IDE did not ask "${text}"`);
  await dialogStill(c, { ms: 500 });
}

// OLEGuids downloaded, embedded and then linked: the IDE writes the local copy into the packages
// folder and drops the project's own. Then unticked, which leaves the local copy, and ticked
// again: the IDE asks whether to use the local copy or download it again.
async function linkedThenTicked(c) {
  await tickPackage(c, OLEGUIDS);
  await clickPackage(c, OLEGUIDS, ".referencesListIsLocalPackage", { ticked: true });
  const linked = await waitFor(
    c,
    async () =>
      existsSync(path.join(LOCAL_PACKAGES, "OLEGuids.twinpack")) &&
      (await packageRows(c, OLEGUIDS)).some((r) => r.enabled === "tickIcon2" && r.embedded === "tickIcon2empty"),
    { timeout: 30000, interval: 200 },
  );
  if (!linked) throw new Error("OLEGuids was not linked: the packages folder holds no OLEGuids.twinpack");
  await untickPackage(c, OLEGUIDS);
  await clickPackage(c, OLEGUIDS, ".referencesListColEnabled", { ticked: false });
  await question(c, "Local Package exists");
}

const PACKAGE_IMAGE = (name) => `Features/Packages/Images/${name}.png`;

// A settingsShot taken once the compiler has said which references it could not load: the
// dialog marks them as it opens, and the compiler says so a little after the project has
// compiled.
// The first time Project Settings opens on a project whose linked package is missing, the IDE
// offers to download it, in a box over the dialog ("Linked Package is missing on this machine:
// ... Download it now from TWINSERV?"), a moment after the dialog has opened. It covered the
// row in the dark picture, from BETA 1033 to 1042, while the light one, taken on the dialog's
// second opening, had none, so that the two themes were refused as saying different things.
// Answered Cancel, as a reader who keeps the reference's error does; looked for on the first
// opening in an IDE only, since the IDE asks once.
const LINKED_PROMPT = "Linked Package is missing on this machine";
const linkedPromptSeen = new WeakSet();
async function cancelLinkedPrompt(c) {
  if (linkedPromptSeen.has(c)) return;
  linkedPromptSeen.add(c);
  const shown = () =>
    c.evaluate(
      `[...document.querySelectorAll(".modalDialogContainer")].filter((m) => m.getBoundingClientRect().width).pop()?.innerText.includes(${JSON.stringify(LINKED_PROMPT)}) ?? false`,
    );
  if (!(await waitFor(c, shown, { timeout: 5000, interval: 100 }))) return;
  await closeModal(c, "Cancel");
}

function missingLinkedShot(out, options) {
  const shot = settingsShot(out, options);
  return {
    ...shot,
    async take(ctx) {
      const said = await waitFor(ctx.c, () => ctx.c.evaluate("problemReferences.length > 0"), {
        timeout: 30000,
        interval: 200,
      });
      if (!said) throw new Error("the compiler reported no reference it could not load");
      return shot.take(ctx);
    },
  };
}
// A rectangle from the left and top of `a` to the right and bottom of `b`.
const span = (a, b) => ({ x: a.x, y: a.y, width: b.x + b.width - a.x, height: b.y + b.height - a.y });

// Project Settings opened by the Project Explorer's gear, a real click, its group Library
// References chosen in the rail, on Available Packages; the gear, the rail's Library References
// and the tab ringed and numbered, the steps a reader takes. The
// dialog is shown whole, from its title, with the gear beside it, which a smaller page does
// not make narrower: the dialog then covers the gear.
// BETA 1033's dialog is 1202 px wide, which covers the gear in a page 1280 wide: the page is made
// E749_WIDTH wide for this picture, the dialog then centred clear of the Project Explorer.
const E749_WIDTH = 1400;

async function takeE749(c) {
  await c.send("Emulation.setDeviceMetricsOverride", {
    ...IDE_SIZE,
    width: E749_WIDTH,
    deviceScaleFactor: SCALE,
    mobile: false,
  });
  try {
    await frames(c);
    return await takeE749Wide(c);
  } finally {
    await c.send("Emulation.setDeviceMetricsOverride", { ...IDE_SIZE, deviceScaleFactor: SCALE, mobile: false });
    await frames(c);
  }
}

async function takeE749Wide(c) {
  const gear = await rectOf(c, PE_SETTINGS.css);
  if (!gear) throw new Error("the Project Explorer has no Project Settings button");
  await clickAt(c, gear.x + gear.width / 2, gear.y + gear.height / 2);
  if (!(await waitModal(c, "Project Settings"))) throw new Error("Project Settings did not open");
  try {
    await dialogStill(c, { ms: 500 });
    const open = (await modals(c)).pop();
    if (open.x + open.width + 8 > gear.x) throw new Error("the dialog covers the Project Explorer's gear");
    await settingsGroup(c, "Library References");
    await referencesTab(c, "Available Packages");
    // The build path the lane stages the project with names the user's folder, and so do
    // libraries registered under it, in the list of Available COM References that the whole
    // dialog fills (hidden, its text still in the page's): once that list is filled.
    await waitFor(
      c,
      () =>
        c.evaluate(
          `[...document.querySelectorAll(".referencesListNewOuter.referenceListHidden .referencesListNewAvailable")].some((l) => l.children.length > 3)`,
        ),
      { timeout: 20000, interval: 250 },
    );
    await nameUserAsUser(c);
    const dialog = (await modals(c)).pop();
    const list = await referencesList(c);
    const x = dialog.x - 10;
    const y = dialog.y - 10;
    const area = { x, y, width: gear.x + gear.width + 30 - x, height: list.y + list.height + 12 - y };
    const heading = { css: ".tbps-navItem", text: "Library References" };
    const tab = REFERENCES_TAB("Available Packages");
    const png = await annotatedClip(
      c,
      "e749e10f",
      area,
      [
        { type: "ring", on: PE_SETTINGS },
        { type: "badge", n: 1, on: PE_SETTINGS, side: "below" },
        { type: "ring", on: heading },
        { type: "badge", n: 2, on: heading, side: "right" },
        { type: "ring", on: tab },
        { type: "badge", n: 3, on: tab, side: "right" },
      ],
      { view: { ...IDE_SIZE, width: E749_WIDTH } },
    );
    return png;
  } finally {
    await closeModal(c, "Cancel");
  }
}

const packageServerShots = [
  {
    // the dialog opened by the Project Explorer's gear, on Available Packages: the gear, the
    // Library References heading and the tab numbered in the order they are used
    out: PACKAGE_IMAGE("e749e10f-e361-4f15-a977-d756fcb3b5dd"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      await resetUi(c);
      return takeE749(c);
    },
  },
  {
    // the foot of the list, the Import from file... button numbered 4 and the TIP to sign in
    out: PACKAGE_IMAGE("e35d5955-9e70-4d6e-abd7-748558da75ba"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      return inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        await c.evaluate(
          `(() => { const l = document.querySelector(${JSON.stringify(SHOWN_LIST)}); l.scrollTop = l.scrollHeight; })()`,
        );
        await frames(c);
        const list = await referencesList(c);
        const button = await shownRect(c, IMPORT_BUTTON.css);
        const tip = await shownRect(c, LOGIN_TIP.css);
        const area = {
          x: list.x - 6,
          y: list.y + list.height - 74,
          width: list.width + 12,
          height: Math.max(button.y + button.height, tip.y + tip.height) + 14 - (list.y + list.height - 74),
        };
        return annotatedClip(c, "e35d5955", area, [
          { type: "ring", on: IMPORT_BUTTON },
          { type: "badge", n: 4, on: IMPORT_BUTTON, side: "right" },
        ]);
      });
    },
  },
  {
    // the TIP to sign in, below the list's lower right corner
    out: PACKAGE_IMAGE("0fa1272d-41d6-4d0f-b19c-f47f24a47c4d"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      return inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        const list = await referencesList(c);
        const tip = await shownRect(c, LOGIN_TIP.css);
        const x = tip.x - 280;
        const y = list.y + list.height - 80;
        return annotatedClip(c, "0fa1272d", {
          x,
          y,
          width: list.x + list.width + 6 - x,
          height: tip.y + tip.height + 14 - y,
        });
      });
    },
  },
  {
    // Project > References on Available Packages, the built-in packages first, an arrow at the tab
    out: "Features/Images/5951dab6-738e-4b63-83c4-3331ec6d36b9.png",
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      return inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        const heading = await shownRect(c, settingPart("project.references", "NAME"));
        const list = await referencesList(c);
        const tip = await shownRect(c, LOGIN_TIP.css);
        const x = heading.x - 12;
        const y = heading.y - 12;
        const tab = REFERENCES_TAB("Available Packages");
        return annotatedClip(
          c,
          "5951dab6",
          { x, y, width: list.x + list.width + 12 - x, height: tip.y + tip.height + 14 - y },
          [{ type: "arrow", from: { of: tab, at: "right", dx: 110 }, to: tab }],
        );
      });
    },
  },
  {
    // a package ticked for the first time on this machine: Embedded, the column and the row's tick
    out: PACKAGE_IMAGE("1f7e3574-f3c8-4aee-972a-ff161c0e51ac"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      return inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        await tickPackage(c, OLEGUIDS);
        try {
          const tabs = await shownRect(c, ".referencesListChoice");
          const list = await referencesList(c);
          const row = await shownRect(c, AVAILABLE_ROW_OF(OLEGUIDS));
          const symbol = await shownRect(c, `${AVAILABLE_ROW_OF(OLEGUIDS)} .referencesListColSymbol`);
          const header = { css: ".referencesListRowHeader .referencesListColLocation", text: "Embedded" };
          const tick = { css: `${AVAILABLE_ROW_OF(OLEGUIDS)} .referencesListIsLocalPackage .tickIcon2` };
          const area = span(
            { x: list.x - 4, y: tabs.y - 8 },
            { x: symbol.x + symbol.width, y: row.y, width: 0, height: row.height * 2 + 4 },
          );
          return await annotatedClip(c, "1f7e3574", area, [
            { type: "arrow", from: { of: header, at: "left", dx: -150 }, to: header },
            { type: "arrow", from: { of: header, at: "bottom", dy: 2 }, to: tick },
          ]);
        } finally {
          await untickPackage(c, OLEGUIDS);
        }
      });
    },
  },
  {
    // two packages downloaded and embedded: Enabled Libraries lists them
    out: PACKAGE_IMAGE("f2fd8374-fe46-40b0-8c66-2443df4dc5b3"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      return inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        await tickPackage(c, FORMATTER);
        await tickPackage(c, FILE_PROPS);
        try {
          await referencesTab(c, "Enabled Libraries");
          const heading = await shownRect(c, settingPart("project.references", "NAME"));
          const last = await shownRect(c, ENABLED_ROW_OF(FILE_PROPS));
          const version = await shownRect(c, VERSION_HEADER);
          const x = heading.x - 12;
          const y = heading.y - 12;
          return await annotatedClip(c, "f2fd8374", {
            x,
            y,
            width: version.x + version.width + 4 - x,
            height: last.y + last.height + 14 - y,
          });
        } finally {
          await untickReference(c, FORMATTER);
          await untickReference(c, FILE_PROPS);
        }
      });
    },
  },
  {
    // CSharpishStringFormater referenced and applied, and "fmt." typed in a method: the
    // completion list offers the package's members
    out: PACKAGE_IMAGE("e2a65dfe-4a9d-4524-b6d6-7a6d1bc35cdb"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      await inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        await tickPackage(c, FORMATTER);
        await applyChanges(ctx);
      });
      let was = null;
      try {
        await openFile(c, SAMPLE_FILE("Sources/Greeting.twin"), { line: 4, column: 1 });
        was = { text: await editorText(c), counts: await diagCounts(c) };
        await setCursor(c, 4, 1);
        await typeText(c, "        fmt");
        // The list shows each member's type as "..." until the compiler has given it. It asks for
        // the rows it draws by their lazy index, and its test of that index is false for 0, so
        // the row with index 0 is never asked for and keeps a variable's or a function's kind with
        // no type after it, in every list of this compile (bugs/completion-row-zero-no-type).
        // `askForRowZero` asks, and keeps the compiler's answer as the list keeps one.
        const listed = (resolved) =>
          c.evaluate(`(() => {
  const b = [...document.querySelectorAll(${JSON.stringify(COMPLETIONS)})].find((b) => b.getBoundingClientRect().width);
  const rows = b ? [...b.querySelectorAll(".listitem")] : [];
  if (!rows.some((r) => r.innerText.includes("AsciiEscapeBase"))) return false;
  return !${resolved} || rows.every((r) => [...(r.querySelector(".isenseType")?.childNodes ?? [])].every((n) => n.nodeType !== 3 || n.nodeValue !== "...") && !/(variable|returns)\\s*$/.test(r.innerText));
})()`);
        // A list opened by the name typed before the dot is placed where that name starts, and
        // the dot's list then opens where that one was: closed first, the dot's list opens at
        // the dot, the same in every run.
        const boxShown = () =>
          c.evaluate(
            `[...document.querySelectorAll(${JSON.stringify(COMPLETIONS)})].some((b) => b.getBoundingClientRect().width)`,
          );
        const noList = async () => {
          await sleep(400);
          for (let k = 0; k < 3 && (await boxShown()); k++) {
            await pressKey(c, "Escape");
            await waitFor(c, async () => !(await boxShown()), { timeout: 2000, interval: 100 });
          }
        };
        const askForRowZero = () =>
          c.evaluate(
            `new Promise((done) => {
  const list = debugConsoleEntryIntellisenseList;
  const x = list.dataNodesDATA.findIndex((o) => o.i === 0 && !o.gotData);
  if (x < 0) return done(false);
  lspSocket.request("textDocument/lazyCompletion", { lazyRequestId: list.lazyRequestId, requests: [{ x, i: 0 }] }, (e) => {
    for (const { x: row, ...answer } of e.results ?? []) {
      Object.assign(list.dataNodesDATA[row], answer, { gotData: true });
      list.notifyChangedItem(row);
    }
    list.repaint();
    done(true);
  });
})`,
            { awaitPromise: true },
          );
        await noList();
        await typeText(c, ".");
        if (!(await waitFor(c, () => listed(false), { timeout: 30000, interval: 200 }))) {
          throw new Error("typing fmt. opened no completion list of the package's members");
        }
        await askForRowZero();
        if (!(await waitFor(c, () => listed(true), { timeout: 10000, interval: 200 }))) {
          const rows = await c.evaluate(`[...document.querySelectorAll(${JSON.stringify(COMPLETIONS)})]
  .filter((b) => b.getBoundingClientRect().width)
  .flatMap((b) => [...b.querySelectorAll(".listitem")].map((r) => r.innerText.replace(/\\s+/g, " ").trim()))
  .filter((t) => /(\\.\\.\\.|variable|returns)$/.test(t))`);
          throw new Error(`the completion list never showed its members' types: ${JSON.stringify(rows)}`);
        }
        await sleep(500);
        // The IDE places the list at its text cursor's box as drawn when the list is asked for,
        // and that is at the dot or, now and then, already after it, 7 pixels to the right
        // (triggerIntellisense): the list is put where the cursor stood at the dot (owner).
        await c.evaluate(`(() => {
  const b = [...document.querySelectorAll(${JSON.stringify(COMPLETIONS)})].find((b) => b.getBoundingClientRect().width);
  const cursor = document.body.getElementsByClassName("cursor monaco-mouse-cursor-text")[0].getBoundingClientRect();
  const left = (column) => editor.getScrolledVisiblePosition({ lineNumber: 4, column }).left;
  const p = editor.getPosition();
  const x = cursor.left - (left(p.column) - left(editor.getModel().getLineContent(4).indexOf(".") + 1));
  b.style.left = x + "px";
})()`);
        await frames(c);
        const area = await c.evaluate(`(() => {
  const ed = editor.getDomNode().getBoundingClientRect();
  const left = ed.x + editor.getLayoutInfo().contentLeft;
  const top = ed.y + editor.getScrolledVisiblePosition({ lineNumber: 3, column: 1 }).top;
  const w = [...document.querySelectorAll(${JSON.stringify(COMPLETIONS)})].find((b) => b.getBoundingClientRect().width).getBoundingClientRect();
  return { x: left - 6, y: top - 6, width: w.right + 8 - (left - 6), height: w.bottom + 8 - (top - 6) };
})()`);
        return await capture(c, "e2a65dfe", snapOut(area));
      } finally {
        await pressKey(c, "Escape");
        if (was) {
          await c.evaluate(`editor.getModel().setValue(${JSON.stringify(was.text)})`);
          await waitCounts(c, was.counts);
        }
        await closeTabs(c, [], { discard: true });
        await inReferences(c, async () => {
          await untickReference(c, FORMATTER);
          await applyChanges(ctx);
        });
      }
    },
  },
  {
    // OLEGuids ticked again once a linked copy is on the machine: use it, or download it again
    out: PACKAGE_IMAGE("f48a7254-e5c9-48c5-8099-725c0951ae5f"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      return inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        await linkedThenTicked(c);
        try {
          const box = (await modals(c)).pop();
          const list = await referencesList(c);
          const tabs = await shownRect(c, ".referencesListChoice");
          // from the question's left edge: the row being ticked shows a spinning icon in the
          // list's tick column, an animated picture that no two captures hold alike
          const x = box.x - 2;
          const y = tabs.y - 8;
          return await annotatedClip(c, "f48a7254", {
            x,
            y,
            width: box.x + box.width + 16 - x,
            height: Math.max(list.y + list.height, box.y + box.height) + 4 - y,
          });
        } finally {
          await closeModal(c, "Cancel");
        }
      });
    },
  },
  {
    // the same package downloaded again and its Embedded unticked: the IDE asks before it
    // replaces the linked copy
    out: PACKAGE_IMAGE("8cf72685-1188-4607-a55a-df16d4280474"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      return inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        await linkedThenTicked(c);
        await closeModal(c, "Download it from TWINSERV (EMBED)");
        const embedded = await waitFor(
          c,
          async () =>
            (await packageRows(c, OLEGUIDS)).some((r) => r.enabled === "tickIcon2" && r.embedded === "tickIcon2"),
          { timeout: 60000, interval: 200 },
        );
        if (!embedded) throw new Error("OLEGuids was not downloaded again");
        await dialogStill(c, { ms: 500 });
        await clickPackage(c, OLEGUIDS, ".referencesListIsLocalPackage", { ticked: true });
        await question(c, "Local Package already exists");
        try {
          return await dialogShot(c, "8cf72685");
        } finally {
          await closeModal(c, "Cancel");
          await untickPackage(c, OLEGUIDS);
        }
      });
    },
  },
  {
    // an embedded package in Enabled Libraries, its tick ringed: unticking it deletes the
    // project's copy at once
    out: PACKAGE_IMAGE("a1331a0e-3ba3-45cf-8dc3-2e24f0fa1fe6"),
    setup: "package-server",
    async take(ctx) {
      const { c } = ctx;
      await packagesClean(ctx);
      return inReferences(c, async () => {
        await referencesTab(c, "Available Packages");
        await tickPackage(c, OLEGUIDS);
        try {
          await referencesTab(c, "Enabled Libraries");
          const tabs = await shownRect(c, ".referencesListChoice");
          const list = await referencesList(c);
          const row = await shownRect(c, ENABLED_ROW_OF(OLEGUIDS));
          const version = await shownRect(c, VERSION_HEADER);
          return await annotatedClip(
            c,
            "a1331a0e",
            span(
              { x: list.x - 4, y: tabs.y - 8 },
              { x: version.x + version.width + 4, y: row.y, width: 0, height: row.height + 30 },
            ),
            [{ type: "ring", on: { css: `${ENABLED_ROW_OF(OLEGUIDS)} .referencesListColEnabled .tickIcon2` } }],
          );
        } finally {
          await untickReference(c, OLEGUIDS);
        }
      });
    },
  },
  // a project that links OLEGuids, opened where there is no copy of it: the reference's error
  missingLinkedShot(PACKAGE_IMAGE("f66fb240-dcb7-46ee-896d-78c3789a7876"), {
    setup: "settings-linked",
    command: LIBRARY_REFERENCES,
    clipOf: async (_m, c) => {
      await cancelLinkedPrompt(c);
      const error = await waitFor(c, () => shownRect(c, `${ENABLED_ROW_OF(OLEGUIDS)} .referencesListError`), {
        timeout: 10000,
        interval: 200,
      });
      if (!error) throw new Error("the linked package's row shows no error");
      await dialogStill(c, { ms: 500 });
      const row = await shownRect(c, ENABLED_ROW_OF(OLEGUIDS));
      return { x: row.x, y: row.y, width: error.x + error.width + 12 - row.x, height: row.height };
    },
  }),
  {
    // the DEBUG CONSOLE as the project's load leaves it: the check of its packages against TWINSERV
    out: PACKAGE_IMAGE("db4636f6-d988-4e31-94a2-c4c170418e81"),
    setup: "package-check",
    async take({ c }) {
      await resetUi(c);
      try {
        const box = await floatPanel(c, "DEBUG CONSOLE", { width: 640, height: 72 });
        const line = `[PACKAGE CHECK] OLEGuids ${OUTDATED_VERSION}`;
        const text = await waitFor(
          c,
          async () => {
            const t = await consoleText(c);
            return /is available/.test(t) && t;
          },
          { timeout: 60000, interval: 200 },
        );
        if (!text?.includes(line)) throw new Error(`the DEBUG CONSOLE holds no "${line}": ${JSON.stringify(text)}`);
        return await capture(c, "db4636f6", snapOut(box), { away: () => parkMouse(c) });
      } finally {
        await unfloatPanel(c, "DEBUG CONSOLE");
      }
    },
  },
];

// The sample with OLEGuids OUTDATED_VERSION embedded: downloaded from TWINSERV, unpacked into the
// project's Packages folder and referenced as the IDE references a package from TWINSERV.
async function startPackageCheck(run) {
  run.step = "open";
  const list = await fetch(`${TWINSERV}/query?auth=`, { signal: AbortSignal.timeout(30000) });
  if (!list.ok) throw new Error(`TWINSERV's list of packages answered ${list.status}`);
  const pkg = (await list.json()).public.find((p) => p.projectId === OLEGUIDS_ID);
  const v = pkg?.versions.find(
    (x) => [x.versionMajor, x.versionMinor, x.versionBuild, x.versionRevision].join(".") === OUTDATED_VERSION,
  );
  if (!v) throw new Error(`TWINSERV no longer serves OLEGuids ${OUTDATED_VERSION}: keep the old picture`);
  const query = ["Major", "Minor", "Revision", "Build"].map((k) => `&version${k}=${v[`version${k}`]}`).join("");
  const res = await fetch(`${TWINSERV}/download?auth=&id=${OLEGUIDS_ID}${query}`, {
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`TWINSERV answered ${res.status} for OLEGuids ${OUTDATED_VERSION}`);
  const file = path.join(run.work, "OLEGuids.twinpack");
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)} with OLEGuids ${OUTDATED_VERSION} from TWINSERV embedded`);
  const src = stageSample(run);
  unpackProject(file, path.join(src, "Packages", v.symbol));
  const settingsFile = path.join(src, "Settings");
  const settings = JSON.parse(readFileSync(settingsFile, "utf8"));
  settings["project.references"].push({
    autoCtlExt: true,
    id: OLEGUIDS_ID,
    licence: v.licence,
    name: `[IMPORTED] ${v.description}`,
    path32: `/Packages/${v.symbol}`,
    path64: `/Packages/${v.symbol}`,
    publishedDate: v.publishedDate,
    publishedTime: v.publishedTime,
    publisher: pkg.publisher,
    symbolId: v.symbol,
    versionBuild: v.versionBuild,
    versionMajor: v.versionMajor,
    versionMinor: v.versionMinor,
    versionRevision: v.versionRevision,
  });
  writeFileSync(settingsFile, JSON.stringify(settings, null, "\t"));
  return run.lane.open(src);
}

// ---------------------------------------------------------------- pictures not of the IDE's own UI

// ---- import: the sample open, and a VB6 project, test/shots/vbp's ImportDemo, imported as the
// Add menu's Import imports a .vbp. The IDE's own Open dialog is a native window, so the take
// calls what the IDE calls with the file chosen in it (importFileByPath); the IDE then loads the
// project in a compiler of its own and shows the Import from twinproj dialog, its tree of what
// it found. The project is staged on PACKAGE_ROOT, a folder of the tool's own, since the dialog
// names the .vbp's path, which the page shows under SHOWN_ROOT: with CRLF line ends, as VB6
// writes its files, a module in a folder beside the project's (Shared), which the IDE puts
// under {PARENT-FOLDER}, and a resource file the tool writes (lib/res-file.mjs): three icons
// and the manifest test/shots/vbp/manifest.xml.

const VBP = path.join(REPO_ROOT, "test", "shots", "vbp");
const VBP_ROOT = path.join(PACKAGE_ROOT, "Projects");
const VBP_FILE = path.join(VBP_ROOT, "ImportDemo", "ImportDemo.vbp");

function stageVbp() {
  rmSync(VBP_ROOT, { recursive: true, force: true });
  for (const dir of ["ImportDemo", "Shared"]) {
    mkdirSync(path.join(VBP_ROOT, dir), { recursive: true });
    for (const f of readdirSync(path.join(VBP, dir))) {
      const text = readFileSync(path.join(VBP, dir, f), "utf8");
      writeFileSync(path.join(VBP_ROOT, dir, f), text.replace(/\r?\n/g, "\r\n"));
    }
  }
  writeFileSync(
    path.join(VBP_ROOT, "ImportDemo", "ImportDemo.res"),
    resFile([
      ...iconGroup("APPICON", 1, iconImage(32, [200, 40, 40], "square")),
      ...iconGroup("CIRCLE", 2, iconImage(32, [40, 90, 200], "circle")),
      ...iconGroup("SQUARE", 3, iconImage(32, [40, 160, 70], "square")),
      manifestResource(readFileSync(path.join(VBP, "manifest.xml"))),
    ]),
  );
}

async function startImport(run) {
  stageVbp();
  return startSample(run);
}

// A row of the import dialog's tree, by its name.
const importRow = (name) => `[...document.querySelectorAll(".objListImportItem")].find((r) =>
  r.querySelector(".objListText2")?.textContent.trim() === ${JSON.stringify(name)})`;
const IMPORT_TICKED = ["Form1.frm.tbform", "Form1.frm.twin"];

// The dialog with every folder open (the IDE opens all but Miscellaneous) and the form's two
// files ticked with real clicks, as the FAQ tells the reader to: the dialog's title bar and its
// tree, down to the last row and across to the end of the widest, as the page has always shown
// it, without the empty rest of the list and the buttons.
const importShot = {
  out: "Miscellaneous/Images/16833fae-4bd7-418f-bb16-691a611a5b01.png",
  setup: "import",
  async take({ c }) {
    await resetUi(c);
    await c.evaluate(`importFileByPath(${JSON.stringify(VBP_FILE)}, () => {})`);
    try {
      if (!(await waitModal(c, "Import from twinproj", { timeout: 60000 }))) {
        throw new Error("the Import from twinproj dialog did not open");
      }
      if (!(await waitFor(c, () => c.evaluate(`!!${importRow("Miscellaneous")}`), { timeout: 30000 }))) {
        throw new Error("the import dialog never listed the project's files");
      }
      for (const name of IMPORT_TICKED) {
        const box = await c.evaluate(`(() => {
  const r = ${importRow(name)}?.querySelector("#checkMark")?.getBoundingClientRect();
  return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
})()`);
        if (!box) throw new Error(`the import dialog has no ${name}`);
        await clickAt(c, box.x, box.y);
        const ticked = `${importRow(name)}?.querySelector("#checkMark")?.classList.contains("codicon-check")`;
        if (!(await waitFor(c, () => c.evaluate(ticked), { timeout: 3000, interval: 50 }))) {
          throw new Error(`${name} was not ticked`);
        }
      }
      await dialogStill(c);
      return await dialogShot(c, "import", async (m) => {
        const rows = await c.evaluate(`(() => {
  const rs = [...document.querySelectorAll(".objListImportItem")].filter((r) => r.getBoundingClientRect().width);
  const right = Math.max(...rs.flatMap((r) => [...r.children].map((k) => k.getBoundingClientRect().right)));
  return { right, bottom: Math.max(...rs.map((r) => r.getBoundingClientRect().bottom)) };
})()`);
        // the dialog is centred, so its box can start half a CSS pixel above its border, on
        // what is behind it
        const top = Math.ceil(m.y);
        return { x: m.x, y: top, width: rows.right + 16 - m.x, height: rows.bottom + 12 - top };
      });
    } finally {
      await cancelImport(c);
    }
  },
};

// The dialog cancelled. In BETA 1063 Cancel leaves the compiler as it was: the services badge
// stays on OPERATIONAL and the DEBUG CONSOLE gets no line, for 20 s after, in both themes. An
// earlier build restarted the compiler and wrote a line naming the work folder, under the user's;
// that is still waited for if it comes (the badge off OPERATIONAL), and the console is cleared
// of the user's name. A compiler that does not come back is said; a restart that starts after
// this returns fails the next picture's user-name check.
async function cancelImport(c) {
  if (!(await modals(c)).length) return;
  await closeModal(c, "Cancel");
  if (!(await waitFor(c, () => servicesAre(c, "servicesOK"), { timeout: 60000, interval: 250 }))) {
    complain(c.shot.name, "the compiler did not come back after the import was cancelled");
  }
  await clearUserFromConsole(c);
}

// ---- webpage: the demo open, and the Webpage pane on its own, floating, showing the
// documentation's home page at the IDE's default zoom, 70%. The pane's page is a second
// WebView2 that the IDE's host lays over the pane, so a capture of the IDE's page holds the
// pane's header and an empty body: the page is set from its own DevTools target (the
// host's WebView2s share the IDE's port) to the size of the pane's body at the same 2x,
// frozen (shot-freeze.mjs), and shown in a frame of the IDE's page where the host puts it,
// one pixel inside the pane's body (syncPosition), zoomed as the pane is, so that the
// picture and its SVG are both of the IDE's page. The pane's settings are the IDE's defaults with the
// documentation's address, in the page only (the IDE's call that saves them is one
// PAGE_DEFAULTS has made do nothing). The page follows the OS's light or dark preference,
// set to the theme of the picture in both pages.

const WEBPAGE_URL = "https://docs.twinbasic.com/";
const WEBPAGE_PANEL = "webpagePanel._this.sectionHeader.panelDiv";
const WEBPAGE_BOX = { left: 140, top: 120, width: 340, height: 500 };
// The pane's zoom, which its page is drawn at, and so the frame that shows the copy.
const WEBPAGE_ZOOM = 0.7;
const FROZEN_FRAME = `document.getElementById("tbShotFrozen")`;

// The pane's page's target once it shows `url` and has loaded, its fonts and images too.
async function paneTarget(port, url) {
  const p = await waitFor(
    null,
    async () => {
      try {
        return await attach(port, url);
      } catch {
        return null;
      }
    },
    { timeout: 30000, interval: 250 },
  );
  if (!p) throw new Error(`the Webpage pane never showed ${url}`);
  // the page is still being replaced when its target first has the address: an evaluation
  // then finds no document to run in
  const loaded = `location.href === ${JSON.stringify(url)} && document.readyState === "complete" && document.fonts.status === "loaded" && [...document.images].every((i) => i.complete)`;
  const ready = () => p.evaluate(loaded).catch(() => false);
  if (!(await waitFor(p, ready, { timeout: 30000, interval: 100 }))) {
    p.close();
    throw new Error(`${url} did not finish loading in the Webpage pane`);
  }
  return p;
}

async function prepareWebpage(run) {
  return { ...(await prepareProject(run)), port: run.lane.port };
}

const webpageShot = {
  out: "IDE/Images/Webpage.png",
  setup: "webpage",
  async take({ c, port }) {
    await resetUi(c);
    const dark = await pageIsDark(c);
    await c.evaluate(
      `liveWebpanelSettings = { zoom: ${WEBPAGE_ZOOM}, url: ${JSON.stringify(WEBPAGE_URL)}, mobileMode: false }`,
    );
    await command(c, "tbWebpage_ShowPanel");
    let p = null;
    try {
      if (
        !(await waitFor(c, () => c.evaluate(`!!${WEBPAGE_PANEL}?.getBoundingClientRect().width`), { timeout: 5000 }))
      ) {
        throw new Error("the Webpage pane did not appear");
      }
      await c.evaluate(`(() => {
  Object.assign(${WEBPAGE_PANEL}.style, ${JSON.stringify(Object.fromEntries(Object.entries(WEBPAGE_BOX).map(([k, v]) => [k, `${v}px`])))});
  webpagePanel.syncSettings();
  webpagePanel.syncPosition();
})()`);
      const url = () => c.evaluate("webpagePanel.webpagePanelHeaderUrl.value");
      if (!(await waitFor(c, async () => (await url()) === WEBPAGE_URL, { timeout: 30000 }))) {
        throw new Error(`the Webpage pane's address is ${await url()}, not ${WEBPAGE_URL}`);
      }
      p = await paneTarget(port, WEBPAGE_URL);
      const inner = await rectOf(c, ".webpagePanelInner");
      const view = { width: inner.width - 2, height: inner.height - 2 };
      if (!Number.isInteger(inner.x) || !Number.isInteger(inner.y) || !Number.isInteger(view.width)) {
        throw new Error(`the Webpage pane's body is not on whole pixels: ${JSON.stringify(inner)}`);
      }
      const scheme = { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] };
      await p.send("Emulation.setEmulatedMedia", scheme);
      await p.send("Emulation.setDeviceMetricsOverride", { ...view, deviceScaleFactor: SCALE, mobile: false });
      await p.evaluate("window.scrollTo(0, 0)");
      await frames(p);
      refuseUserName(await p.evaluate("document.body.innerText"), "Webpage", "the pane's page");
      const html = await freezePage(p, { css: QUIET_CSS });
      // Neither the IDE's style sheets nor the pane's own follow the OS's preference, so
      // setting it in the IDE's page changes only the frame's.
      await c.send("Emulation.setEmulatedMedia", scheme);
      // The frame is zoomed as the pane is, so that the copy is laid out as wide as the
      // pane's page and drawn at its size; a box around it puts it in the pane's place,
      // since a zoom scales the frame's own left and top too.
      await c.evaluate(`(() => {
  const box = document.createElement("div");
  box.id = "tbShotFrozenBox";
  box.style.cssText = "position:fixed;left:${inner.x + 1}px;top:${inner.y + 1}px;width:${view.width}px;height:${view.height}px;overflow:hidden;z-index:2147483647";
  const f = document.createElement("iframe");
  f.id = "tbShotFrozen";
  f.style.cssText = "display:block;border:0;margin:0;padding:0;zoom:${WEBPAGE_ZOOM};width:${view.width / WEBPAGE_ZOOM}px;height:${view.height / WEBPAGE_ZOOM}px";
  box.append(f);
  document.body.append(box);
})()`);
      await showFrozen(c, FROZEN_FRAME, html);
      const panel = await c.evaluate(
        `(() => { const r = ${WEBPAGE_PANEL}.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
      );
      return await capture(c, "Webpage", snapOut(panel), { away: () => parkMouse(c) });
    } finally {
      if (p) {
        await p.send("Emulation.clearDeviceMetricsOverride").catch(() => {});
        p.close();
      }
      await c.evaluate(`document.getElementById("tbShotFrozenBox")?.remove()`).catch(() => {});
      await c.send("Emulation.setEmulatedMedia", { media: "", features: [] }).catch(() => {});
      await command(c, "tbWebpage_HidePanel");
    }
  },
};

// ---- web: public web pages the FAQ shows, in a Chrome the tool starts on a private desktop
// of its own (puppeteer's, with a profile in the job's work folder), driven over DevTools as the
// IDE's page is. A page is no part of the IDE, so each picture is taken once, at 2x, in the
// page's light colours (the OS preference set to light). Their numbers are whatever the page
// says today: a release's size and age, a runtime's version.

async function startWeb(run) {
  run.step = "open";
  const exe = await puppeteer.executablePath();
  if (!existsSync(exe)) throw new Error(`no Chrome at ${exe}: run npm install`);
  say(run.name, "starting Chrome");
  // Port 0: Chrome binds one Windows picks and writes it to DevToolsActivePort in its
  // profile, which is this job's alone, as an IDE's WebView2 does (launchIde).
  const profile = path.join(run.work, "chrome");
  const portFile = path.join(profile, "DevToolsActivePort");
  rmSync(portFile, { force: true });
  const browser = await launchOnDesktop({
    exe,
    args: [
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--force-device-scale-factor=1",
      LCD_TEXT,
      NO_GPU,
      "--window-size=1400,1000",
      // a window on a desktop nobody sees counts as hidden, and Chrome then draws no frames:
      // the captures would wait for one, or hold a blank page
      "--disable-features=CalculateNativeWinOcclusion",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "about:blank",
    ],
    // the job's own desktop: no IDE runs in this setup
    desktop: run.slot.desktop,
    env: process.env,
  });
  // ended as an IDE is, by the lane: by its process id, with every process it started
  run.lane.run = browser;
  const c = await waitFor(
    null,
    async () => {
      try {
        const port = Number(readFileSync(portFile, "utf8").split(/\r?\n/)[0]);
        return port > 0 ? await attach(port, "about:blank") : null;
      } catch {
        return null;
      }
    },
    { timeout: 30000, interval: 250 },
  );
  if (!c) throw new Error("Chrome never offered its page on its DevTools port");
  c.dialogs = [];
  run.lane.c = c;
  await c.send("Page.enable");
  await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  return c;
}

async function prepareWeb(run) {
  run.step = "shoot";
  return { c: run.c };
}

// Loads `url` into the page at `width` by IDE_SIZE.height CSS pixels, and waits until it and
// its fonts and images have loaded.
async function webPage(c, url, width) {
  await c.send("Emulation.setDeviceMetricsOverride", {
    width,
    height: IDE_SIZE.height,
    deviceScaleFactor: SCALE,
    mobile: false,
  });
  // A navigation Chrome aborts is made again: the first, a moment after Chrome has started, was
  // aborted in some retakes (net::ERR_ABORTED), and the page stayed at about:blank (2026-11-11).
  let nav;
  for (let tries = 1; ; tries++) {
    nav = await c.send("Page.navigate", { url });
    if (nav?.errorText !== "net::ERR_ABORTED" || tries === 3) break;
    await sleep(1000);
  }
  if (nav?.errorText) throw new Error(`${url} could not be loaded: ${nav.errorText}`);
  const loaded = `document.readyState === "complete" && document.fonts.status === "loaded" && [...document.images].every((i) => i.complete)`;
  if (
    !(await waitFor(c, () => c.evaluate(`location.href !== "about:blank" && ${loaded}`), {
      timeout: 60000,
      interval: 250,
    }))
  ) {
    const state = await c
      .evaluate(
        `JSON.stringify({ href: location.href, ready: document.readyState, fonts: document.fonts.status, images: [...document.images].filter((i) => !i.complete).map((i) => (i.loading === "lazy" ? "lazy " : "") + (i.currentSrc || i.src)) })`,
      )
      .catch((e) => e.message);
    throw new Error(`${url} did not finish loading: ${state}`);
  }
  await quiet(c);
}

// The element the expression `find` gives, scrolled so that its top is `top` CSS pixels below
// the window's (out from under a page's fixed header), once what scrolling into view starts has
// settled; its box. A page that is still building itself after it has loaded (Microsoft's
// replaces its content, and the document's scroll goes back to the top) is waited for: the page
// is left until nothing in it has changed for a second, then scrolled, and that again until
// the element stays where it was put. An element too near the document's end to reach `top`
// (a release's Assets list on its own page) stays below it, with the document scrolled to its end.
async function scrolledTo(c, find, top) {
  const at = () =>
    c.evaluate(
      `(() => { const e = ${find}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
    );
  const atEnd = () => c.evaluate("scrollY + innerHeight >= document.documentElement.scrollHeight - 1");
  for (let i = 0; i < 6; i++) {
    await dialogStill(c, { ms: 1000, timeout: 15000, root: "document.body", what: "page" });
    const box = await waitFor(c, at, { timeout: 15000, interval: 200 });
    if (!box) throw new Error(`nothing on the page answers ${find}`);
    if (Math.abs(box.y - top) < 1) return box;
    if (box.y > top && (await atEnd())) return box;
    await c.evaluate(`window.scrollBy(0, ${Math.round(box.y - top)})`);
    await sleep(500);
  }
  throw new Error(`the page would not keep ${find} where it was scrolled to`);
}

// A capture's clip is in the document's coordinates, not the window's: the window's box `r`,
// inside a window `width` CSS pixels wide, snapped to whole device pixels and moved by how far
// the page is scrolled.
async function pageClip(c, r, width) {
  const clip = snapOut(r, width);
  const { x, y } = await c.evaluate("({ x: scrollX, y: scrollY })");
  return { ...clip, x: clip.x + x, y: clip.y + y };
}

// Microsoft's WebView2 download page, its three cards: the arrow and the ring point at the
// Evergreen Standalone Installer's x86 download. At the width of a desktop's window, where the
// cards are in one row and the Fixed Version's two lists side by side.
const WV2_HEADING = `[...document.querySelectorAll("h2")].find((h) => /Download the WebView2 Runtime/.test(h.textContent))`;
const WV2_CARD = { css: "h3", text: "Evergreen Standalone Installer" };
const WV2_WIDTH = 1280;
const WV2_ICONS = ["#version .px-dropdown__icon", "#architecture .px-dropdown__icon"];
const webView2Shot = {
  out: "Miscellaneous/Images/94490c87-fafe-4d5b-ae39-d3cedba1c21d.png",
  setup: "web",
  once: true,
  async take({ c }) {
    await webPage(c, "https://developer.microsoft.com/en-us/microsoft-edge/webview2", WV2_WIDTH);
    // The lists' arrows are not in the page as served: its scripts add them, after the load on a
    // busy machine, and the capture below names them (J-3666, 2026-12-21: "annotation finds no
    // element"). Awaited before the scroll, whose wait for a still page then covers their coming.
    if (
      !(await waitFor(c, () => c.evaluate(`${WV2_ICONS.map((s) => `!!document.querySelector("${s}")`).join(" && ")}`), {
        timeout: 30000,
        interval: 100,
      }))
    )
      throw new Error(`the page never showed ${WV2_ICONS.join(" and ")}`);
    const heading = await scrolledTo(c, WV2_HEADING, 100);
    const cards = await c.evaluate(`(() => {
  const r = document.querySelector(".block-webview2").getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
    const area = {
      x: cards.x - 8,
      y: heading.y - 24,
      width: cards.width + 16,
      height: cards.y + cards.height + 16 - heading.y + 24,
    };
    try {
      const { box } = await annotateOver(c, [
        { type: "arrow", from: { of: WV2_CARD, at: "left", dx: -44 }, to: { of: WV2_CARD, at: "left", dx: -2 } },
        { type: "ring", on: { css: "button", text: "x86" } },
      ]);
      // The Version and Architecture lists' arrows, 8 by 9 inline SVGs, change a pixel by more
      // than a capture's noise from frame to frame, with animations and transitions off (the
      // Architecture one too since 2026-11-11, when it alone failed every retake).
      return await capture(c, "webview2", await pageClip(c, union(area, box), WV2_WIDTH), {
        unsteady: WV2_ICONS.map((css) => ({ on: { css } })),
      });
    } finally {
      await unannotate(c);
    }
  },
};

// The twinBASIC release of the run's own build on GitHub, its Assets list opened with a real
// click, as the FAQ tells the reader to, in a window wide enough for the start of the file's
// SHA-256. The list, without the release's box around it. The release's own page, not the
// list of releases, whose first release is whichever was published last: a retake on the
// build the picture was taken on shows the same release.
const ASSETS = `[...document.querySelectorAll("summary")].find((s) => /^Assets/.test(s.textContent.trim()))`;
// A release's page has no side bar, so its list spans the window: at 949 CSS pixels the list is
// 891 wide, as the FAQ shows it, the width it had in the list of releases at 1280.
const RELEASE_WIDTH = 949;
// the widest the zip's time is drawn ("23 minutes ago"), in CSS pixels
const RELEASE_TIME_WIDTH = 104;
// A release's tag names its build in four digits: beta-x-0999, beta-x-1035.
const releaseUrl = (build) =>
  `https://github.com/twinbasic/twinbasic/releases/tag/beta-x-${String(build).padStart(4, "0")}`;
const releaseShot = {
  out: "Miscellaneous/Images/ac019c1a-dcef-4964-a730-bc5b86c644ba.png",
  setup: "web",
  once: true,
  async take({ c }) {
    if (BUILD == null) throw new Error("the IDE's build is not known, so neither is its release");
    await webPage(c, releaseUrl(BUILD), RELEASE_WIDTH);
    const summary = await scrolledTo(c, ASSETS, 120);
    const open = () => c.evaluate(`${ASSETS}.parentElement.open && /\\.zip/.test(${ASSETS}.parentElement.innerText)`);
    if (!(await open())) {
      await clickAt(c, summary.x + 20, summary.y + summary.height / 2);
      if (!(await waitFor(c, open, { timeout: 15000, interval: 200 }))) throw new Error("the Assets list did not open");
    }
    await dialogStill(c, { ms: 500, timeout: 10000, root: `${ASSETS}.parentElement`, what: "Assets list" });
    const list = await c.evaluate(
      `(() => { const r = ${ASSETS}.parentElement.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
    );
    // The zip's time ("8 hours ago", "yesterday") moves on by itself (owner: unsteady). It is
    // right-aligned and its width goes with its words, so the region reaches RELEASE_TIME_WIDTH
    // left of its right edge, short of the size before it.
    const time = await c.evaluate(`(() => {
  const t = ${ASSETS}.parentElement.querySelector("relative-time");
  if (!t) return null;
  const r = t.getBoundingClientRect();
  return { x: r.right - ${RELEASE_TIME_WIDTH}, y: r.y, width: ${RELEASE_TIME_WIDTH}, height: r.height };
})()`);
    if (!time) throw new Error("the Assets list shows no time");
    return capture(c, "release", await pageClip(c, grow(list, 12), RELEASE_WIDTH), {
      away: () => parkMouse(c),
      unsteady: [{ on: { rect: time } }],
    });
  },
};

const notIdeShots = [importShot, webpageShot, webView2Shot, releaseShot];

// ---------------------------------------------------------------- the shots of the help setup

function helpTakes(ctx) {
  const { c, origin, windowPort, addinLines, results } = ctx;
  const AT = helpPlaces();
  const HELP_PAGE = "/tB/Modules/Interaction/MsgBox";
  const takes = {};
  const shoot = (name, fn) => {
    takes[name] = fn;
  };
  // the mouse goes to the page's corner for a picture, unless it is of what the mouse rests on
  const snap = (conn, name, clip, { frame, resting = false } = {}) =>
    capture(conn, name, clip, { frame, away: conn === c && !resting ? () => mouseAway(c) : null });

  // ---- reading the pane
  const inPane = (body) =>
    c.evaluate(`(() => {
  const w = toolWindowsById[${JSON.stringify(PANE)}];
  if (!w) return null;
  const root = w.bodyElement.getRootNode();
  ${body}
})()`);
  const frameSrc = () => inPane(`return root.querySelector("#helpPage")?.getAttribute("src") ?? null;`);
  const searchValue = () => inPane(`return root.querySelector("#helpSearch")?.value ?? null;`);
  const summaryShown = () =>
    inPane(`const s = root.querySelector("#helpSummary"); return !!s && s.style.display !== "none";`);
  const settingsOpen = () =>
    inPane(`return root.querySelector("#helpSettings")?.getAttribute("aria-expanded") === "true";`);
  const paneRect = () =>
    c.evaluate(`(() => {
  const f = toolWindowsById[${JSON.stringify(PANE)}]?.shadowDom.host.closest(".floatingPanel");
  if (!f) return null;
  const r = f.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
  // The pane from its top to the last result row shown whole: the page under the
  // list is the one an earlier F1 left, and says nothing about the list.
  const listClip = async () => {
    const pane = await paneRect();
    // The list scrolls, and the page's frame under it covers the rows past its end.
    const { last, end, more } = await inPane(`const list = root.querySelector("#helpResults").getBoundingClientRect();
  const page = root.querySelector("#helpPage")?.getBoundingClientRect();
  const end = page && page.height && page.top > list.top ? Math.min(list.bottom, page.top) : list.bottom;
  const all = [...root.querySelectorAll("#helpResults .hit")].map((r) => r.getBoundingClientRect());
  const rows = all.filter((r) => r.bottom <= end + 0.5).map((r) => r.bottom);
  return { last: rows.length ? Math.max(...rows) : end, end, more: all.some((r) => r.bottom > end + 0.5) };`);
    // Rows have no gap between them: with more past the view, end at the last whole one.
    return inside({ ...pane, height: Math.min(last + (more ? 0 : 8), end) - pane.y });
  };
  // The floating pane covers the middle of the editor: against the window's right edge.
  const paneAside = () =>
    c.evaluate(`(() => {
  const s = toolWindowsById[${JSON.stringify(PANE)}]?.shadowDom.host.closest(".floatingPanel");
  if (!s) return;
  s.style.left = (innerWidth - s.getBoundingClientRect().width - 4) + "px";
})()`);
  const paneVisibility = (v) =>
    c.evaluate(`(() => {
  const s = toolWindowsById[${JSON.stringify(PANE)}]?.shadowDom.host.closest(".floatingPanel");
  if (s) s.style.visibility = ${JSON.stringify(v)};
})()`);
  const editorRect = () =>
    c.evaluate(
      `(() => { const r = editor.getDomNode().getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
    );
  const elementRect = (id) =>
    c.evaluate(`(() => {
  const e = document.getElementById(${JSON.stringify(id)});
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

  // ---- operating
  async function at({ line, column }) {
    await openFile(c, DEMO_FILE, { line, column });
    await setCursor(c, line, column);
    await c.evaluate("editor.setScrollTop(0)");
    await frames(c);
  }
  async function emptySearch() {
    if (!(await searchValue())) return;
    await click(c, { toolWindow: PANE, css: "#helpSearch" });
    await pressKey(c, "End");
    for (let n = (await searchValue()).length; n > 0; n--) await pressKey(c, "Backspace");
  }
  async function closeSettings() {
    if (await settingsOpen()) await click(c, { toolWindow: PANE, css: "#helpSettings" });
    await waitFor(c, async () => !(await settingsOpen()));
  }
  // F1 on a name of the demo.
  async function f1(target) {
    for (let attempt = 1; ; attempt++) {
      await at(target);
      await pressKey(c, "F1");
      // the pane is made and shown by the first one
      if (await waitFor(c, async () => (await paneRect()) && true, { timeout: 8000 })) return;
      if (attempt === 3) throw new Error("F1 did not show the pane");
    }
  }
  // The pane's page for the name, loaded: F1 on it, then wait for the frame's
  // document to be one made after the F1, complete, and the summary hidden.
  async function showPage(target, pagePath) {
    await closeSettings();
    await emptySearch();
    const markIt = () => frameEval(c, origin, "window.tbShotMark = true").catch(() => {});
    await markIt();
    await f1(target);
    const loaded = await waitFor(
      c,
      async () => {
        const src = await frameSrc();
        if (!src?.includes(pagePath) || (await summaryShown())) return false;
        const f = await frameOf(c, origin);
        if (!f || !f.url.includes(pagePath.replace(/\/$/, ""))) return false;
        const ready = await frameEval(c, origin, `document.readyState === "complete" && !window.tbShotMark`).catch(
          () => false,
        );
        return ready === true;
      },
      { timeout: 20000 },
    );
    if (!loaded) throw new Error(`the pane did not show ${pagePath}`);
    await pageDrawn(c);
    await paneAside();
  }
  // The docs page in the frame on `conn`'s page (`frame`, as inFrame takes it) drawn whole:
  // its fonts loaded, the images in its view loaded, its body unchanged for a quarter of a
  // second, and two frames on.
  async function pageDrawn(conn, frame = origin) {
    let last = null;
    let since = 0;
    const DRAWN = `document.fonts.status === "loaded" &&
  [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).every((i) => i.complete)
  ? document.body.innerHTML.length + ":" + document.body.scrollHeight : null`;
    let error = null;
    const drawn = await waitFor(
      conn,
      async () => {
        const now = await inFrame(conn, frame, DRAWN).catch((e) => {
          error = e;
          return null;
        });
        if (now !== last) [last, since] = [now, Date.now()];
        return now !== null && Date.now() - since >= 250;
      },
      { timeout: 20000, interval: 100 },
    );
    if (!drawn) throw new Error(`the docs page in the frame was never drawn whole${error ? `: ${error.message}` : ""}`);
    await frames(conn);
  }
  // The results list, once it has stopped changing for a second.
  async function settledResults() {
    let list = "";
    let since = 0;
    return waitFor(
      c,
      async () => {
        const r = await results();
        if (JSON.stringify(r) !== list) [list, since] = [JSON.stringify(r), Date.now()];
        return r.length > 0 && Date.now() - since >= 1000 && r;
      },
      { timeout: 20000 },
    );
  }

  // ---- the shots, in the order of the page

  // The pane with the page F1 found, and the code beside it.
  shoot("Pane", async () => {
    await showPage(AT.msgBox, HELP_PAGE);
    const ed = await editorRect();
    // The pane ends where the editor does, so that the DEBUG CONSOLE, whose lines
    // carry the time they were written, is not in the picture.
    const setHeight = (h) =>
      c.evaluate(`(() => {
  const s = toolWindowsById[${JSON.stringify(PANE)}]?.shadowDom.host.closest(".floatingPanel");
  if (s) s.style.height = ${JSON.stringify(h)};
})()`);
    const was = await paneRect();
    try {
      await setHeight(`${Math.floor(ed.y + ed.height - was.y - 4)}px`);
      await sleep(500);
      const pane = await paneRect();
      // From the editor's left edge, its gutter included, and from its tab row, to
      // the pane's right and bottom edges.
      const top = ed.y - 60;
      const clip = inside({ x: ed.x, y: top, width: pane.x + pane.width - ed.x, height: pane.y + pane.height - top });
      return await snap(c, "Pane", clip, { frame: origin });
    } finally {
      await setHeight("");
    }
  });

  // The IDE's own hover with the add-in's link, and a pointer resting on the name.
  shoot("Hover", async () => {
    await showPage(AT.msgBox, HELP_PAGE);
    // tick Hover help in the settings panel, if it is not
    const ticked = await inPane(`return root.querySelector("#helpHover").checked;`);
    if (!ticked) {
      await click(c, { toolWindow: PANE, css: "#helpSettings" });
      await waitFor(c, settingsOpen);
      await click(c, { toolWindow: PANE, css: "#helpHover" });
      await sleep(300);
      await closeSettings();
    }
    await paneVisibility("hidden");
    try {
      const link = "Help: Collection class";
      // The class's hover lists its members and is tall: with the editor scrolled
      // up by two lines it fits above the DEBUG CONSOLE, whose lines carry their time.
      await c.evaluate("editor.setScrollTop(44)");
      let shown = null;
      for (let attempt = 0; attempt < 3 && !shown; attempt++) {
        await restMouse(c, AT.hover.line, AT.hover.column);
        shown = await waitFor(c, async () => (await hoverText(c))?.includes(link) && true);
      }
      if (!shown) throw new Error("the hover with the add-in's link did not show");
      await sleep(500);
      const hover = await c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".monaco-hover")].find((e) => !e.classList.contains("hidden") && e.getBoundingClientRect().height > 0);
  const r = h.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
      // the mouse's place, as restMouse sent it last
      const p = await pointOf(c, AT.hover.line, AT.hover.column);
      const tip = { x: p.x + 1, y: p.y };
      // the code line the pointer rests on, from the editor's left edge
      const ed = await editorRect();
      const name = { x: ed.x, y: p.top, width: tip.x + 120 - ed.x, height: p.height + 24 };
      await c.evaluate(`(() => {
  const d = document.createElement("div");
  d.id = "tbShotPointer";
  d.style.cssText = "position:fixed;left:${tip.x}px;top:${tip.y}px;width:12px;height:19px;pointer-events:none;z-index:2147483647";
  d.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="19" viewBox="0 0 12 19"><path d="M0.5 0.5 V15.5 L4 12.3 L6.6 18.3 L9 17.3 L6.4 11.4 H11.4 Z" fill="#fff" stroke="#000" stroke-width="1" stroke-linejoin="round"/></svg>';
  document.body.appendChild(d);
})()`);
      // Never as far down as the DEBUG CONSOLE, whose lines carry their time.
      const area = grow(union(hover, name), 20);
      // less below than around: the next code line starts 8 pixels under the box
      area.height = Math.min(area.height - 14, ed.y + ed.height - area.y);
      const clip = clamp(area, IDE_SIZE.width, IDE_SIZE.height);
      const png = await snap(c, "Hover", clip, { resting: true });
      await c.evaluate(`document.getElementById("tbShotPointer")?.remove()`);
      return png;
    } finally {
      await c.evaluate(`document.getElementById("tbShotPointer")?.remove()`);
      await mouseAway(c);
      await paneVisibility("");
    }
  });

  // The pane with a query typed and the results listed.
  shoot("Search", async () => {
    await showPage(AT.msgBox, HELP_PAGE);
    await click(c, { toolWindow: PANE, css: "#helpSearch" });
    await typeText(c, "format");
    const items = await settledResults();
    if (!items) throw new Error("the search listed nothing");
    await paneAside();
    const png = await snap(c, "Search", await listClip(), { frame: origin });
    await emptySearch();
    return png;
  });

  // F1 on a member of a late-bound object lists the pages the member could be.
  shoot("Choices", async () => {
    await showPage(AT.msgBox, HELP_PAGE);
    await f1(AT.add);
    const items = await settledResults();
    if (!items || items.length < 2) throw new Error(`F1 on a late-bound member listed ${JSON.stringify(items)}`);
    await paneAside();
    const png = await snap(c, "Choices", await listClip(), { frame: origin });
    await emptySearch();
    return png;
  });

  // F1 on a procedure of the project with a [Description]: the summary, not a page.
  shoot("Description", async () => {
    await showPage(AT.msgBox, HELP_PAGE);
    await f1(AT.totalPrice);
    const shown = await waitFor(c, summaryShown, { timeout: 20000 });
    if (!shown) throw new Error("F1 on a procedure with a description did not show the summary");
    await sleep(500);
    await paneAside();
    // The summary is short, and the rest of the pane is empty: its top part.
    const pane = await paneRect();
    return snap(c, "Description", inside({ ...pane, height: 170 }), { frame: origin });
  });

  // The settings panel the gear opens, with the top of the page under it.
  shoot("Settings", async () => {
    await showPage(AT.msgBox, HELP_PAGE);
    await click(c, { toolWindow: PANE, css: "#helpSettings" });
    if (!(await waitFor(c, settingsOpen))) throw new Error("the gear did not open the settings panel");
    // the picture shows the defaults: Hover help and All packages unticked, the three
    // fixes ticked; the Hover picture ticks Hover help
    if (await inPane(`return root.querySelector("#helpHover").checked;`)) {
      await click(c, { toolWindow: PANE, css: "#helpHover" });
      await sleep(300);
    }
    await sleep(500);
    await paneAside();
    const pane = await paneRect();
    // Down to 8 CSS pixels under the panel, its last row and border included.
    const bottom = await inPane(`return root.querySelector("#helpSettingsPanel").getBoundingClientRect().bottom;`);
    if (typeof bottom !== "number") throw new Error("the settings panel has no box");
    const height = Math.ceil(bottom - pane.y + 8);
    const png = await snap(c, "Settings", inside({ ...pane, height }), { frame: origin });
    await closeSettings();
    return png;
  });

  // The toolbar's Help button.
  shoot("Toolbar", async () => {
    await mouseAway(c);
    const b = await elementRect("addinButton-tbDocsHelp");
    if (!b) throw new Error("the toolbar has no Help button");
    const clip = clamp(
      // The buttons before it too, so that a reader can find it on the toolbar.
      { x: b.x - 260, y: b.y - 10, width: b.width + 284, height: b.height + 20 },
      IDE_SIZE.width,
      IDE_SIZE.height,
    );
    return snap(c, "Toolbar", clip);
  });

  // The detached window with a page; attached again afterwards, as the other theme's pass
  // starts with the pane.
  shoot("Window", async () => {
    await showPage(AT.msgBox, HELP_PAGE);
    const mark = await consoleMark(c);
    await click(c, { toolWindow: PANE, css: "#helpDetach" });
    if (!(await waitFor(c, async () => (await addinLines(mark)).includes("detached"), { timeout: 30000 }))) {
      throw new Error(`the add-in did not detach: ${JSON.stringify(await addinLines(mark))}`);
    }
    let win = null;
    try {
      const attached = await waitFor(
        c,
        async () => {
          try {
            win = await attach(windowPort, "", { timeout: 30000 });
            win.shot = c.shot;
            return true;
          } catch {
            return false;
          }
        },
        { timeout: 30000 },
      );
      if (!attached) throw new Error(`no page on the window's DevTools port ${windowPort}`);
      await win.send("Emulation.setFocusEmulationEnabled", { enabled: true });
      await win.send("Emulation.setDeviceMetricsOverride", { ...WINDOW_SIZE, deviceScaleFactor: SCALE, mobile: false });
      if (
        !(await waitFor(c, async () => (await addinLines(mark)).some((l) => l.startsWith("window page ")), {
          timeout: 30000,
        }))
      ) {
        throw new Error("the window's page did not load");
      }
      // The window's page is a string the add-in loads, so its frame of the docs is on
      // another site, a target of its own, which the SVG cannot draw: the docs page is
      // frozen from that target and shown in the same frame by srcdoc, which is the
      // window page's own process (shot-freeze.mjs), and the frame's address comes back
      // after the picture.
      const frame = await waitFor(c, () => attach(windowPort, origin, { type: "iframe" }).catch(() => null), {
        timeout: 30000,
      });
      if (!frame) throw new Error(`no frame of ${origin} on the window's DevTools port ${windowPort}`);
      const HELP_FRAME = `document.getElementById("helpPage")`;
      let png;
      try {
        await pageDrawn(win, frame);
        refuseUserName(await frame.evaluate("document.body.innerText"), "Window", "the window's docs page");
        const html = await freezePage(frame, { css: QUIET_CSS });
        await showFrozen(win, HELP_FRAME, html);
        png = await snap(win, "Window", null);
      } finally {
        frame.close();
        await win.evaluate(`${HELP_FRAME}?.removeAttribute("srcdoc")`).catch(() => {});
      }
      // The help back in the pane, with the window's Attach button, for the pictures of the
      // next theme.
      const back = await consoleMark(c);
      await win.evaluate(`document.getElementById("helpAttach").click()`);
      if (!(await waitFor(c, async () => (await addinLines(back)).includes("attached"), { timeout: 30000 }))) {
        throw new Error(`the window's Attach did not attach: ${JSON.stringify(await addinLines(back))}`);
      }
      return png;
    } finally {
      win?.close();
    }
  });

  // The find box over the text of Manage Keyboard Shortcuts, after a search for ctrl: the
  // top of the text area, the box at its top right and the first match selected. The text
  // area keeps the focus for the capture (dialogShot would blur it), so the match shows as
  // selected.
  shoot("Find", () =>
    inDialog(
      c,
      { command: "tbKeyboardShortcuts_ShowManageKeyboardShortcuts", title: "Manage Keyboard", close: "Cancel" },
      async () => {
        const AREA = ".modalDialogContainer textarea.genericMonospaceTextArea";
        const onArea = (expr) =>
          c.evaluate(
            `(() => { const a = document.querySelector(${JSON.stringify(AREA)}); return a ? ${expr} : null; })()`,
          );
        // The add-in's keyboard shortcut editor shows the group as a table; its JSON button
        // shows the IDE's text area, where the find box works.
        await c.evaluate(`document.querySelector('.modalDialogContainer .tbKeFoot [data-view="json"]')?.click()`);
        if (!(await waitFor(c, () => onArea("a.getBoundingClientRect().height > 0")))) {
          throw new Error("the dialog's text area does not show");
        }
        if (!(await onArea("(a.focus(), a.setSelectionRange(0, 0), (a.scrollTop = 0), true)"))) {
          throw new Error("the dialog has no text area");
        }
        await pressKey(c, "f", { ctrl: true });
        const boxFocused = () =>
          c.evaluate(
            `document.activeElement !== null && document.activeElement === document.querySelector(".tbDocsFindBar input")`,
          );
        if (!(await waitFor(c, boxFocused))) throw new Error("Ctrl+F opened no find box");
        await typeText(c, "ctrl");
        await pressKey(c, "Enter");
        const found = () =>
          onArea(
            `document.activeElement === a && a.value.substring(a.selectionStart, a.selectionEnd).toLowerCase() === "ctrl"`,
          );
        if (!(await waitFor(c, found))) throw new Error("Enter in the find box selected no match");
        await dialogStill(c);
        // The text area's first LINES lines, whole: the find script's rect of the
        // selected match gives the line's height and, by the match's line, the first
        // line's top, in the text area's scrolling space (scrolled to its top).
        const LINES = 12;
        const { area, bar, end } = await onArea(`(() => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  const m = window.tbDocsTextFind.visible(a).rect;
  const line = a.value.substring(0, a.selectionStart).split("\\n").length - 1;
  const height = m.bottom - m.top;
  const first = m.top - line * height;
  return { area: box(a), bar: box(document.querySelector(".tbDocsFindBar")), end: a.getBoundingClientRect().y + a.clientTop + first + ${LINES} * height };
})()`);
        // The top of the text area, its border included, and the box.
        const top = grow({ ...area, height: end - area.y }, 1);
        return snap(c, "Find", snapOut(union(top, bar)));
      },
    ),
  );

  // The add-in's keyboard shortcut editor in Manage Keyboard Shortcuts: a group of four entries,
  // set in the page only (the IDE has --no-save-ide-settings), shown by Changed here, with the
  // editor of the command whose added Ctrl+D the built-in group gives another command.
  const KEY_GROUP = {
    tbEditor_ClipboardCut: ["{KEYDOWN}{CTRL}X"],
    "+tbEditor_ToggleWordWrap": ["{KEYDOWN}{CTRL}D"],
    "tbDebugConsole_ExecuteCode('? Now')": ["{KEYDOWN}{CTRL}{SHIFT}J"],
    tbDebug_Stop: ["{KEYDOWN}{SHIFT}F5"],
  };
  const setKeyGroups = (groups, active) =>
    c.evaluate(`(() => {
  customKeyboardShortcutGroups = ${JSON.stringify(groups)};
  activeKeyboardShortcutGroupNames = ${JSON.stringify(active)};
  syncActiveKeyboardShortcuts();
})()`);
  shoot("KeyEditor", async () => {
    await setKeyGroups({ Mine: { data: JSON.stringify(KEY_GROUP) } }, "|Mine|");
    try {
      return await inDialog(
        c,
        { command: "tbKeyboardShortcuts_ShowManageKeyboardShortcuts", title: "Manage Keyboard", close: "Cancel" },
        async () => {
          const clickIn = async (js, what) => {
            if (!(await c.evaluate(`(() => { const e = ${js}; if (!e) return false; e.click(); return true; })()`))) {
              throw new Error(`the key editor has no ${what}`);
            }
          };
          await clickIn(
            `[...document.querySelectorAll(".configEditorEntry")].find((e) => e.innerText.trim() === "Mine")`,
            "group Mine",
          );
          await clickIn(`document.querySelector('.tbKeChip[data-filter="changed"]')`, "Changed here filter");
          await clickIn(
            `document.querySelector('.tbKeRow[data-cmd="tbEditor_ToggleWordWrap"] .tbKeCmd')`,
            "row for tbEditor_ToggleWordWrap",
          );
          if (!(await waitFor(c, () => c.evaluate(`!!document.querySelector(".tbKeEditor .tbKeNote")`)))) {
            throw new Error("the editor shows no note of the shared key");
          }
          await dialogStill(c);
          // The dialog's rounded top corners show the IDE under them, which draws them a little
          // differently from capture to capture (the tool window's header there), so captures
          // never agree: the corners are left out of the comparison.
          const m = await c.evaluate(`(() => {
            const r = [...document.querySelectorAll(".modalDialogContainer")].pop().getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width };
          })()`);
          const corner = (x) => ({ on: { rect: { x, y: m.y, width: 5, height: 5 } }, pad: 1 });
          return dialogShot(c, "KeyEditor", undefined, null, {
            unsteady: [corner(m.x), corner(m.x + m.width - 5)],
          });
        },
      );
    } finally {
      await setKeyGroups({}, "");
    }
  });

  // The add-in's panel layout editor in Manage Panel Layouts: a layout set in the page only (the
  // IDE has --no-save-ide-settings), <DEFAULT> with the help pane docked under Properties and
  // Watches floating, with the Toolbox selected.
  shoot("LayoutEditor", async () => {
    const saved = await c.evaluate("JSON.stringify(customPanelLayouts)");
    await c.evaluate(`(() => {
  const d = JSON.parse(builtInPanelLayouts["<DEFAULT>"].layoutData);
  const column = d.content[1].content[1].content;
  column[0].size = "35%";
  column.push({ id: "ADDIN_tbDocsHelpPane", variableSize: false, size: "35%" });
  customPanelLayouts = {
    Mine: { layoutData: JSON.stringify(d), floatingData: JSON.stringify([{ id: "WATCHES", left: 560, top: 170, width: 320, height: 340 }]) },
  };
})()`);
    try {
      return await inDialog(
        c,
        { command: "tbPanels_ShowManagePanelLayouts", title: "Manage Panel Layouts", close: "Cancel" },
        async () => {
          const clickIn = async (js, what) => {
            if (!(await c.evaluate(`(() => { const e = ${js}; if (!e) return false; e.click(); return true; })()`))) {
              throw new Error(`the layout editor has no ${what}`);
            }
          };
          await clickIn(
            `[...document.querySelectorAll(".configEditorEntry")].find((e) => e.innerText.trim() === "Mine")`,
            "layout Mine",
          );
          await clickIn(`document.querySelector('.tbLeDock .tbLeTile[title="TOOLBOX"]')`, "Toolbox tile");
          if (!(await waitFor(c, () => c.evaluate(`!!document.querySelector('.tbLeInsp [data-act="pct"]')`)))) {
            throw new Error("the edit box does not show the Toolbox's share");
          }
          await dialogStill(c);
          // The dialog's rounded top corners, as for KeyEditor.
          const m = await c.evaluate(`(() => {
            const r = [...document.querySelectorAll(".modalDialogContainer")].pop().getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width };
          })()`);
          const corner = (x) => ({ on: { rect: { x, y: m.y, width: 5, height: 5 } }, pad: 1 });
          return dialogShot(c, "LayoutEditor", undefined, null, {
            unsteady: [corner(m.x), corner(m.x + m.width - 5)],
          });
        },
      );
    } finally {
      await c.evaluate(`customPanelLayouts = JSON.parse(${JSON.stringify(saved)})`);
    }
  });

  // The same layout with the help's panel selected and its box, With the Help Add-In, saying the
  // layout puts the help in its own window, which the picture draws over the IDE window. The
  // layout's record is a change in the open dialog (the add-in's layouts.js keeps those apart
  // from what the add-in has saved, and they win), so nothing is saved and Save Changes stays
  // greyed out. The place is in the add-in's pixels, which are physical (at 150% here): the
  // window is drawn over the Editor, clear of the help's selected tile. The add-in places it
  // against the IDE window's own place on the screen (screenX, screenY), and a test IDE opens
  // where the user's was last left: the page is told that it is at the screen's corner, as a
  // maximized window is.
  const HELP_RECORD = { detached: true, left: 600, top: 200, width: 540, height: 600 };
  shoot("LayoutHelp", async () => {
    const saved = await c.evaluate("JSON.stringify(customPanelLayouts)");
    await c.evaluate(`(() => {
  const d = JSON.parse(builtInPanelLayouts["<DEFAULT>"].layoutData);
  const column = d.content[1].content[1].content;
  column[0].size = "35%";
  column.push({ id: "ADDIN_tbDocsHelpPane", variableSize: false, size: "35%" });
  customPanelLayouts = { Mine: { layoutData: JSON.stringify(d), floatingData: "[]" } };
})()`);
    await c.evaluate(`for (const k of ["screenX", "screenY"]) {
  window["__shot_" + k] = Object.getOwnPropertyDescriptor(window, k);
  Object.defineProperty(window, k, { configurable: true, get: () => 0 });
}
true`);
    try {
      return await inDialog(
        c,
        { command: "tbPanels_ShowManagePanelLayouts", title: "Manage Panel Layouts", close: "Cancel" },
        async () => {
          const clickIn = async (js, what) => {
            if (!(await c.evaluate(`(() => { const e = ${js}; if (!e) return false; e.click(); return true; })()`))) {
              throw new Error(`the layout editor has no ${what}`);
            }
          };
          await clickIn(
            `[...document.querySelectorAll(".configEditorEntry")].find((e) => e.innerText.trim() === "Mine")`,
            "layout Mine",
          );
          const recorded = await c.evaluate(`(() => {
  const h = window.tbDocsHelpLayouts;
  if (!h || !h.dialog) return false;
  h.edit("Mine", ${JSON.stringify(HELP_RECORD)});
  return true;
})()`);
          if (!recorded) throw new Error("the add-in's layouts.js is not in the page, or not in the dialog");
          await clickIn(`document.querySelector('.tbLeDock .tbLeTile[title="ADDIN_tbDocsHelpPane"]')`, "help tile");
          const shows = () =>
            c.evaluate(
              `!!document.querySelector(".tbLeInsp .tbLeAddin [data-act=helpnum]") && !!document.querySelector(".tbLePic .tbLeOwn")`,
            );
          if (!(await waitFor(c, shows))) throw new Error("the help's box or its window does not show");
          await dialogStill(c);
          // The dialog's rounded top corners, as for KeyEditor.
          const m = await c.evaluate(`(() => {
            const r = [...document.querySelectorAll(".modalDialogContainer")].pop().getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width };
          })()`);
          const corner = (x) => ({ on: { rect: { x, y: m.y, width: 5, height: 5 } }, pad: 1 });
          return dialogShot(c, "LayoutHelp", undefined, null, {
            unsteady: [corner(m.x), corner(m.x + m.width - 5)],
          });
        },
      );
    } finally {
      await c.evaluate(`customPanelLayouts = JSON.parse(${JSON.stringify(saved)});
for (const k of ["screenX", "screenY"]) Object.defineProperty(window, k, window["__shot_" + k]);
true`);
    }
  });

  return takes;
}

// The code in the help pictures is test/addin/helpdemo, a small program that reads
// as a reader's own. The tool finds each name it presses F1 on by searching the
// source, so a change to the program does not move a case.
function helpPlaces() {
  const lines = demoLines();
  // A place in the demo's source: the line holding `inLine`, and the column
  // (1-based) `offset` characters into the first `token` in that line.
  const place = (inLine, token, offset) => {
    const line = lines.findIndex((l) => l.includes(inLine));
    if (line < 0) throw new Error(`${DEMO_SOURCE} has no line with ${JSON.stringify(inLine)}`);
    const at = lines[line].indexOf(token, lines[line].indexOf(inLine));
    if (at < 0) throw new Error(`${JSON.stringify(token)} is not in the line with ${JSON.stringify(inLine)}`);
    return { line: line + 1, column: at + 1 + offset };
  };
  // F1 and the hover work on any column of a name; the middle letters are safe.
  return {
    msgBox: place('MsgBox "Total', "MsgBox", 2),
    hover: place("As New Collection", "Collection", 3),
    add: place('prices.Add "Widget"', ".Add", 2),
    totalPrice: place("& TotalPrice(", "TotalPrice", 3),
  };
}

// ---------------------------------------------------------------- the "Starting a project" chapter

// The chapter's pictures are under docs/IDE/Starting/Images. Its fixtures are test/shots/starting:
// Ledger (a .vbp with a form, a module and a class, and no manifest) and Missing (a .vbp naming a
// file that is not there) are staged with CRLF line ends, as VB6 writes its files, and Throwaway
// (the Starting lanes' project) is packed and cut; each in a folder of the tool's own on
// PACKAGE_ROOT, so that no path names the user. Nothing there is ever saved over: the page's call
// that keeps a project's state in the registry is one these setups make do nothing, as they do
// the call that adds to the recent list, and the lists are the tool's own.
const ST_IMAGE = (name) => `IDE/Starting/Images/${name}.png`;
const STARTING = path.join(REPO_ROOT, "test", "shots", "starting");

// ---- starting-first-run: the three dialogs of a first start. Their page runs over the guard of
// lib/shot-first-run.mjs, which says why the flags and the hook do not protect the registry here.
// Each take makes a page of a first start, and leaves it for a page past those dialogs (SETTLED)
// however it goes, so that no such page runs on. The setup's `end` fails on any call that got past
// the guard, and on any change to the IDE's settings key.

async function startFirstRun(run) {
  run.settingsBefore = settingsHash();
  run.guard = { blocked: {}, through: [], script: null, gen: 0 };
  return startNoProject(run);
}

// What the page's guard has recorded, added to the setup's record and emptied in the page.
async function readGuard(c, guard) {
  const read = `(() => {
  const g = window.__shotGuard;
  if (!g) return "null";
  const seen = JSON.stringify({ blocked: g.blocked, through: g.through });
  g.blocked = {};
  g.through = [];
  return seen;
})()`;
  const seen = JSON.parse(await c.evaluate(read));
  if (!seen) return;
  for (const [k, n] of Object.entries(seen.blocked)) guard.blocked[k] = (guard.blocked[k] ?? 0) + n;
  guard.through.push(...seen.through);
  if (seen.through.length) throw new Error(`a call got past the guard: ${seen.through.join(", ")}`);
}

// The page again, from its document's start, over the guard, reading `settings`: the guard in
// front of the hook before anything else happens, or the page is left alone.
async function guardedPage(c, guard, settings) {
  await readGuard(c, guard);
  await c.send("Page.enable");
  if (guard.script) await c.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: guard.script });
  const gen = ++guard.gen;
  const { identifier } = await c.send("Page.addScriptToEvaluateOnNewDocument", { source: guardSource(settings, gen) });
  guard.script = identifier;
  await c.send("Page.reload", {});
  const up = () =>
    c
      .evaluate(`window.__shotGuard?.gen === ${gen} && window.__shotGuard.hook && window.__shotGuard.inFront`)
      .catch(() => false);
  if (!(await waitFor(c, up, { timeout: 30000, interval: 50 }))) {
    throw new Error("the page has no guard in front of the defaults hook");
  }
}

// A page past the first start's dialogs, reporting off, no dialog open.
async function settledPage(c, guard) {
  await guardedPage(c, guard, SETTLED);
  if (!(await waitModal(c, "New / Open", { timeout: 60000 }))) throw new Error("the IDE showed no New / Open dialog");
  if (await c.evaluate("g_ErrorReporting")) throw new Error("error reporting is on");
  await closeModal(c, "Cancel");
  await readGuard(c, guard);
}

async function prepareFirstRun(run) {
  const { c, guard } = run;
  run.step = "shoot";
  await fixPageSize(c);
  if (!(await waitModal(c, "New / Open", { timeout: 60000 }))) throw new Error("the IDE showed no New / Open dialog");
  await settledPage(c, guard);
  await ensureTheme(c, "dark");
  await parkMouse(c);
  return { c, guard };
}

// The record of the guard, once the IDE has ended, and the key it protects.
async function endFirstRun(run) {
  const { blocked, through } = run.guard;
  const stopped = Object.entries(blocked).map(([k, n]) => `${k} x${n}`);
  say(run.name, `the guard blocked ${stopped.join(", ") || "nothing"}; through it: ${through.join(", ") || "nothing"}`);
  const after = settingsHash();
  if (after !== run.settingsBefore) throw new Error("the IDE's settings key changed while the first-run pages ran");
  say(run.name, `the IDE's settings key is as it was found (${after})`);
  if (through.length) throw new Error(`a call got past the guard: ${through.join(", ")}`);
}

// The dialog titled `title`, over the banner the page shows until its start is over.
async function firstRunDialog(c, title) {
  const shown = await waitModal(c, title, { timeout: 30000 });
  if (!shown) throw new Error(`the first start showed no dialog titled ${title}`);
  if (!(await c.evaluate(`document.getElementById("root").classList.contains("invisible")`))) {
    throw new Error(`the dialog ${title} is not over the banner`);
  }
}

// How much of the banner shows round a first start's dialog.
const BANNER_MARGIN = 40;

// A first start up to the dialog `title`: `answers` the buttons pressed to get there, each with
// the title of the dialog it leads to. NO, not YES, on the reporting question: it leads to the
// same IDE Options, and reporting is never on, not for a moment. The theme is set at the first
// dialog, as the IDE Options read it when they open. The options a first start has are the dark
// theme's, so the Light pictures are that dialog with the theme switched by its own command.
const firstRunShot = (name, answers, themeWords = null) => ({
  out: ST_IMAGE(name),
  setup: "starting-first-run",
  themeWords,
  async take({ c, guard }) {
    const theme = c.shot.out.endsWith(".light.png") ? "light" : "dark";
    await guardedPage(c, guard, FIRST_RUN);
    try {
      await firstRunDialog(c, "Licence Agreement");
      const themed = `!!getComputedStyle(document.documentElement).getPropertyValue("--themeGeneralPanelBackColor")`;
      if (!(await c.evaluate(themed))) throw new Error("the first start's page has no theme");
      await ensureTheme(c, theme);
      for (const [caption, next] of answers) {
        await clickInModal(c, caption, ".msgBoxButton");
        await firstRunDialog(c, next);
      }
      await dialogStill(c);
      if (await c.evaluate("g_ErrorReporting")) throw new Error("error reporting is on");
      return await dialogShot(c, name, (m) => grow(m, BANNER_MARGIN));
    } finally {
      await settledPage(c, guard);
    }
  },
});

// ---- starting, starting-new, starting-boxes: an IDE with no project, its Recent lists the tool's
// own. The licence key is emptied in the page only, as in the community setup, so that a compiler
// these setups start answers COMMUNITY EDITION and the dialog that takes a key has nothing near it.

async function startStarting(run) {
  mkdirSync(runFolder(run, run.name), { recursive: true });
  return startNoProject(run);
}

async function prepareStarting(run) {
  const ctx = await prepareNoProject(run);
  await run.c.evaluate(`licenceKey = "";
currentDPI = window.devicePixelRatio;
window.__shotBlocked.add("AddRecentsList");
window.__shotBlocked.add("SaveProjectMetaState")`);
  return { ...ctx, run };
}

// A .vbp fixture in the setup's folder, its files with VB6's line ends: the .vbp's path.
function stageVb6(run, name) {
  const dir = path.join(run.buildingDir, name);
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(path.join(STARTING, name))) {
    const text = readFileSync(path.join(STARTING, name, f), "utf8");
    writeFileSync(path.join(dir, f), text.replace(/\r?\n/g, "\r\n"));
  }
  return path.join(dir, `${name}.vbp`);
}

// A real double-click at a point of the page.
async function doubleClickAt(c, { x, y }) {
  await mouseMove(c, x, y);
  for (const clickCount of [1, 2]) {
    for (const type of ["mousePressed", "mouseReleased"]) {
      await c.send("Input.dispatchMouseEvent", {
        type,
        x,
        y,
        button: "left",
        buttons: type === "mousePressed" ? 1 : 0,
        clickCount,
      });
    }
  }
}

// The middle of the card of the New / Open Project dialog whose item's name starts with `name`.
const cardCentre = (c, name) =>
  c.evaluate(`(() => {
  const e = [...document.querySelectorAll("#fp2root .fp2-card")].find((x) => x.getBoundingClientRect().width && x.fp2Item?.name.startsWith(${JSON.stringify(name)}));
  if (!e) return null;
  e.scrollIntoView({ block: "nearest" });
  const r = e.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);

// File > New Project..., and a double-click on the card `name`. `section`: the rail's section it
// is in, when that is not New.
async function openCard(c, name, section = null) {
  await command(c, "tbProject_New");
  if (!(await waitModal(c, "New / Open", { timeout: 10000 }))) throw new Error("New Project opened no dialog");
  await dialogStill(c);
  if (section) await dialogSection(c, section);
  const card = await cardCentre(c, name);
  if (!card) throw new Error(`the dialog has no card ${name}`);
  await doubleClickAt(c, card);
}

async function waitOptions(c) {
  if (!(await waitModal(c, "New Project Options", { timeout: 60000 }))) {
    throw new Error("the card did not show the New Project Options dialog");
  }
  await dialogStill(c);
}

// The card Import from VBP..., the native picker answered in the page with the fixture `name`.
async function importCard(c, run, name) {
  await c.evaluate(`window.__shotAnswers.OpenProjectVBP = ${JSON.stringify(stageVb6(run, name))}`);
  await openCard(c, "Import from VBP");
}

// Waits for the log's first line, which says when the import started: the page rewrite
// (SHOWN_TEXT) shows SHOWN_IMPORT_TIME there, or no two pictures would be alike.
async function importStarted(c) {
  const shown = `(() => {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.data.includes("Started:") && n.data.includes(${JSON.stringify(SHOWN_IMPORT_TIME)})) return true;
  }
  return false;
})()`;
  if (!(await waitFor(c, () => c.evaluate(shown), { timeout: 10000, interval: 100 }))) {
    throw new Error("the import log's first line did not show, or not with the time every picture shows");
  }
}

// PROPERTIES shows the form's FormDesignerId, which is a new GUID in each new project: an id of
// the tool's own, set in the page once the real one shows, or no two pictures would be alike.
async function fixDesignerId(c) {
  const set = `(() => {
  const guid = /\\{[0-9A-F]{8}(-[0-9A-F]{4}){3}-[0-9A-F]{12}\\}/i;
  const own = "{D0C5D0C5-3DAD-4000-8000-00000000D0C5}";
  let done = 0;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (guid.test(n.data)) {
      n.data = n.data.replace(guid, own);
      done++;
    }
  }
  for (const i of document.querySelectorAll("input")) {
    if (guid.test(i.value)) {
      i.value = i.value.replace(guid, own);
      done++;
    }
  }
  return done;
})()`;
  if (!(await waitFor(c, () => c.evaluate(set), { timeout: 10000, interval: 100 }))) {
    throw new Error("PROPERTIES shows no FormDesignerId");
  }
}

// The title bar's text, a little of the bar round it, as a part of a composite.
async function titlePart(c, name) {
  await parkMouse(c);
  await frames(c);
  const text = await rectOf(c, "#rootMenuText");
  if (!text) throw new Error("the page has no title bar text");
  const clip = snapOut({ x: text.x - 8, y: text.y, width: text.width + 16, height: text.height });
  return { png: await capture(c, name, clip, { away: () => parkMouse(c) }), clip };
}

// An import's Cancel leaves the page's g_IsLoadingVBP set (BETA 1034: only the box's Continue
// clears it), and every later New Project Options is then drawn as an import's until a Continue.
// A shot sets its own state and relies on no other: the card shows what it shows in a fresh page.
const forgetImport = (c) => c.evaluate("g_IsLoadingVBP = false");

// New Project Options reached by `open`, and Cancel, which leaves the IDE with no project: no
// project is made, and an ActiveX one is never built or registered.
const optionsShot = (name, open) => ({
  out: ST_IMAGE(name),
  setup: "starting",
  async take({ c, run }) {
    await resetUi(c);
    try {
      await open(c, run);
      await waitOptions(c);
      // the Project Name is selected: its caret at the end of the name
      await c.evaluate(`(() => {
  const i = [...document.querySelectorAll(".modalDialogContainer")].pop().querySelector("input[type=text], input:not([type])");
  if (i) i.setSelectionRange(i.value.length, i.value.length);
})()`);
      // the box is centred, so it can start half a CSS pixel into the progress box behind it
      const left = (m) => ({ ...m, x: Math.ceil(m.x), width: m.x + m.width - Math.ceil(m.x) });
      return await dialogShot(c, name, left);
    } finally {
      await cancelOptions(c);
    }
  },
});

// The last of a project's going, after it is no longer loaded: the compiler's badge goes to
// UNAVAILABLE (about 300 ms after New Project Options' Cancel) and the title bar's text is set
// empty and then to its no-project text again (up to 900 ms after the Cancel, 30 ms after a
// Close Project; BETA 1063). The text ends as it was, so the page is watched for the change
// itself: `watchTitle` before the project goes, then `titleBack` until it holds.
const watchTitle = (c) =>
  c.evaluate(`(() => {
  const t = document.getElementById("rootMenuText");
  window.__tbTitleObserver?.disconnect();
  window.__tbTitleSeen = [];
  window.__tbTitleObserver = new MutationObserver(() => window.__tbTitleSeen.push(t.innerText));
  window.__tbTitleObserver.observe(t, { subtree: true, childList: true, characterData: true });
})()`);
async function titleBack(c, what) {
  const back = `(() => {
  const seen = window.__tbTitleSeen ?? [];
  const i = seen.indexOf("");
  return i >= 0 && seen.slice(i + 1).some((s) => s !== "") && /UNAVAILABLE/.test(compilerStatusOuter.innerText);
})()`;
  const ok = await waitFor(c, () => c.evaluate(back), { timeout: 3000, interval: 20 });
  await c.evaluate("window.__tbTitleObserver?.disconnect()");
  if (!ok) complain(c.shot.name, `after ${what}, the title bar was not set again within 3 s`);
}

// Cancel on New Project Options, and what that leaves put right.
async function cancelOptions(c) {
  await watchTitle(c);
  await closeModal(c, "Cancel");
  await c.evaluate(`delete window.__shotAnswers.OpenProjectVBP`);
  await forgetImport(c);
  const gone = async () => !(await modals(c)).length && !(await c.evaluate("context.projectLoaded.value"));
  if (!(await waitFor(c, gone, { timeout: 15000, interval: 100 }))) throw new Error("Cancel left a project open");
  await titleBack(c, "New Project Options' Cancel");
}

// The page's expression that says the project is open and the IDE idle.
const PROJECT_READY_JS = `(() => { try {
  return Object.keys(fs.tree.rootFolder.entries).length > 0 && context.projectLoaded.value && licenceIsSet === true
    && !(lockUICount > 0) && /OPERATIONAL/.test(compilerStatusOuter.innerText);
} catch { return false; } })()`;

// The project open and the IDE idle, and still so a second later.
async function projectReady(c) {
  let since = null;
  for (const until = Date.now() + 90000; Date.now() < until; await sleep(100)) {
    if ((await c.evaluate(PROJECT_READY_JS)) && !(await modals(c)).length) {
      since ??= Date.now();
      if (Date.now() - since >= 1000) return;
    } else since = null;
  }
  const state =
    await c.evaluate(`(() => { const r = {}; const of = (k, f) => { try { r[k] = f(); } catch (e) { r[k] = "?" + e.message; } };
  of("entries", () => Object.keys(fs.tree.rootFolder.entries).length);
  of("loaded", () => context.projectLoaded.value);
  of("licence", () => licenceIsSet);
  of("lockUI", () => lockUICount);
  of("compiler", () => compilerStatusOuter.innerText.trim().slice(0, 60));
  return r; })()`);
  const shown = (await modals(c)).map((m) => m.title ?? m);
  throw new Error(`no project became ready: ${JSON.stringify({ ...state, modals: shown })}`);
}

// Back to no project: Close Project, and Discard Changes if it asks. Nothing is saved.
async function closeUnsaved(c) {
  await resetUi(c);
  if (!(await c.evaluate("context.projectLoaded.value"))) return;
  await watchTitle(c);
  await command(c, "tbProject_Close");
  if (await waitFor(c, () => modalHolding(c, "Save now"), { timeout: 1500, interval: 100 })) {
    await clickInModal(c, "Discard Changes", ".msgBoxButton");
  }
  const gone = async () => !(await modals(c)).length && !(await c.evaluate("context.projectLoaded.value"));
  if (!(await waitFor(c, gone, { timeout: 15000, interval: 100 }))) throw new Error("the project did not close");
  await titleBack(c, "Close Project");
}

// A new project from the Standard EXE card, as a person makes one: no file, and nothing changed.
async function newStandardExe(c) {
  await closeUnsaved(c);
  await openCard(c, "Standard EXE");
  await waitOptions(c);
  await closeModal(c, "Continue");
  await projectReady(c);
  if ((await c.evaluate("compilerLicence.innerText")) !== "COMMUNITY EDITION") {
    throw new Error("the new project's compiler does not say COMMUNITY EDITION");
  }
  await clearUserFromConsole(c);
  await parkMouse(c);
  await frames(c);
}

// The whole window.
const WINDOW = () => snapOut({ x: 0, y: 0, ...IDE_SIZE });

const VB6_RECENTS = ["C:\\Old\\Thing.vbp", "C:\\Old\\Other.VBP"];

// The compiler's own box titled `title` on `desktop`, with its child windows, or null. The
// compiler's MessageBox is no part of the page.
async function compilerBox(desktop, title) {
  const list = await desktopWindows(desktop, { children: true });
  const at = list.findIndex((w) => w.class === "#32770" && w.visible && w.title === title);
  if (at < 0) return null;
  const kids = [];
  for (let j = at + 1; j < list.length && list[j].depth === 1; j++) kids.push(list[j]);
  return { ...list[at], kids };
}

const BM_CLICK = 0xf5;
// WM_UPDATEUISTATE, UIS_SET with UISF_HIDEFOCUS: the box's button drew its dotted focus rectangle
// in some runs and not in others, and a box opened with the mouse draws none.
const WM_UPDATEUISTATE = 0x128;
const HIDE_FOCUS_CUES = 0x10001;

// The part of a capture of a DPI-unaware window that it drew. The compiler's boxes are unaware of
// the display's scaling: PrintWindow draws one at 96 DPI in the top left corner of a bitmap the
// size it has on the screen, and black where its invisible resize borders are, so the capture's
// frame, which is in the display's pixels, does not fit it. Its first row of pixels is its border.
function drawnPart(picture) {
  const { width, height, rgba } = picture;
  const lit = (x, y) => {
    const i = (y * width + x) * 4;
    return rgba[i + 3] && rgba[i] + rgba[i + 1] + rgba[i + 2];
  };
  let left = 0;
  while (left < width && !lit(left, 1)) left++;
  let right = left;
  while (right < width && lit(right, 1)) right++;
  let bottom = 0;
  while (bottom < height && lit(left, bottom)) bottom++;
  return crop(picture, [left, 0, right, bottom]);
}

// The window of the box titled `title` alone, as Windows draws it, once the box shows; then OK, by
// the message a button takes on a desktop that has no input. Not over the IDE: on a window the
// size of the screen the box stands on the text of the IDE's progress box, and a picture of the
// two would need this 96 DPI window stretched to the IDE's scale. `check(box)`, when given, fails
// the picture by throwing; the box then stays for the caller to close.
async function boxPicture(run, title, check = null) {
  const desktop = run.lane.desktop;
  const box = await waitFor(run.c, () => compilerBox(desktop, title), { timeout: 40000, interval: 200 });
  if (!box) {
    const shown = (await desktopWindows(desktop))
      .filter((w) => w.depth === 0 && w.visible)
      .map((w) => `${w.class} ${JSON.stringify(w.title)}`);
    throw new Error(`the compiler showed no box titled ${title}; the desktop's windows: ${shown.join(", ")}`);
  }
  check?.(box);
  const file = path.join(run.work, "box.png");
  await activated(desktop, box.hwnd, title);
  await postWindowMessage(desktop, box.hwnd, WM_UPDATEUISTATE, HIDE_FOCUS_CUES, 0);
  const { info, picture } = await stableWindow(desktop, box.hwnd, title, file, 2, { active: true });
  await postWindowMessage(desktop, box.kids.find((k) => k.class === "Button").hwnd, BM_CLICK, 0, 0);
  return besideEachOther([{ picture: drawnPart(picture), dpi: info.dpi }]);
}

// Throwaway, packed into the setup's folder and cut in the middle of its last source: past the
// Settings entry, so that the box shows once and goes. Large Address Aware on, as a new project
// has it, so that it does not load twice. The bytes it holds, for the check that it is never saved.
function damagedProject(run) {
  const dir = path.join(run.buildingDir, "Throwaway");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "Throwaway.twinproj");
  stageProject({
    src: path.join(STARTING, "Throwaway"),
    stage: path.join(run.work, "throwaway"),
    project: file,
    settings: {
      "project.name": "Throwaway",
      "project.appTitle": "Throwaway",
      "project.description": "Throwaway",
      "project.largeAddressAware": true,
      "project.id": DOCS_PROJECT_ID,
    },
  });
  // impexp writes Settings last and the IDE first: first, so that the cut leaves it whole
  const bytes = readFileSync(file);
  const packed = layout(bytes);
  const settings = packed.find((e) => e.full === "Settings");
  const body = packed[1].start;
  const moved = Buffer.concat([
    bytes.subarray(0, body),
    bytes.subarray(settings.start, settings.end),
    bytes.subarray(body, settings.start),
    bytes.subarray(settings.end),
  ]);
  const source = layout(moved).findLast((e) => e.file && e.full.startsWith("Sources/"));
  const cut = moved.subarray(0, source.contentAt + Math.floor(source.len / 2));
  writeFileSync(file, cut);
  return { file, cut };
}

// Close Project on what the compiler recovered: nothing changed, so nothing is saved, and the
// cut copy holds the bytes it was given.
async function leaveDamaged(c, file, cut) {
  await projectReady(c);
  await closeUnsaved(c);
  if (!readFileSync(file).equals(cut)) throw new Error("the cut copy of Throwaway changed");
}

const startingShots = [
  firstRunShot("Licence_Agreement", []),
  firstRunShot("Error_Reporting", [["I AGREE", "Automatic Error Reporting"]]),
  firstRunShot(
    "First_Run_Options",
    [
      ["I AGREE", "Automatic Error Reporting"],
      ["NO", "IDE Options"],
    ],
    SHOWS_ITS_THEME,
  ),
  {
    // Help > Enter Licence Key... with no project: the box empty, and Cancel
    out: ST_IMAGE("Licence_Key"),
    setup: "starting",
    take: ({ c }) =>
      inDialog(c, { command: "tbHelp_EnterLicenceKey", title: "twinBASIC", close: "Cancel" }, async () => {
        const typed = `[...document.querySelectorAll(".modalDialogContainer input")].map((i) => i.value).join("")`;
        if (await c.evaluate(typed)) throw new Error("the licence key's box is not empty");
        return dialogShot(c, "Licence_Key");
      }),
  },
  {
    // the dialog on New, "standard" typed into its search box with real keys
    out: ST_IMAGE("Search_Results"),
    setup: "starting",
    take: ({ c }) =>
      inNewProject(c, async () => {
        const box = await rectOf(c, "#fp2root .fp2-search");
        await clickAt(c, box.x + box.width / 2, box.y + box.height / 2);
        await typeText(c, "standard");
        const shown = () => c.evaluate(`document.querySelectorAll("#fp2root .fp2-group .fp2-rowPath").length`);
        if (!(await waitFor(c, shown, { timeout: 5000, interval: 50 })))
          throw new Error("the search listed no results");
        await dialogStill(c);
        return dialogShot(c, "Search_Results");
      }),
  },
  {
    // the rail's Recent (VB6), two made-up paths answered in the page; VB6's key is not read
    out: ST_IMAGE("Recent_VB6"),
    setup: "starting",
    async take({ c }) {
      await c.evaluate(`window.__tbVb6Recents = ${JSON.stringify(VB6_RECENTS.join("?"))}`);
      try {
        return await inNewProject(c, async () => {
          await dialogSection(c, "Recent (VB6)");
          return dialogShot(c, "Recent_VB6");
        });
      } finally {
        await c.evaluate(`window.__tbVb6Recents = ""`);
      }
    },
  },
  optionsShot("Options_ActiveX", (c) => openCard(c, "ActiveX DLL")),
  optionsShot("Options_Sample", (c) => openCard(c, "Sample 1.", "Samples")),
  optionsShot("Options_VBP", (c, run) => importCard(c, run, "Ledger")),
  {
    // a project just made from the Standard EXE card: the designer of Form1 in front
    out: ST_IMAGE("New_Standard_EXE"),
    setup: "starting-new",
    async take({ c }) {
      await newStandardExe(c);
      await fixDesignerId(c);
      return capture(c, "New_Standard_EXE", WINDOW(), { away: () => parkMouse(c) });
    },
  },
  {
    // the title bar of a new project, and of the same project after one edit, one over the other
    out: ST_IMAGE("Title_Unsaved"),
    setup: "starting-new",
    async take({ c }) {
      await newStandardExe(c);
      // the parts are not the picture: capture keeps the first two captures that agree
      const { reference, prefer, ignore } = c.shot;
      Object.assign(c.shot, { reference: null, prefer: null, ignore: null });
      const made = [];
      try {
        made.push(await titlePart(c, "Title_Unsaved-new"));
        const root = await c.evaluate("Object.keys(fs.tree.rootFolder.entries)[0]");
        await openFile(c, `/${root}/Sources/Form1.twin`, { line: 1, column: 1 });
        await typeText(c, "' x\n");
        if (!(await waitFor(c, () => c.evaluate("projectIsDirty"), { timeout: 5000, interval: 50 }))) {
          throw new Error("the edit did not mark the project as changed");
        }
        made.push(await titlePart(c, "Title_Unsaved-changed"));
      } finally {
        Object.assign(c.shot, { reference, prefer, ignore });
      }
      try {
        const { box } = await composite(c, made, [], { gap: 8, margin: 0 });
        return await capture(c, "Title_Unsaved", snapOut(box), { away: () => parkMouse(c) });
      } finally {
        await uncomposite(c);
      }
    },
  },
  {
    // Continue after an import: the log in its preview tab, and the title bar's dot
    out: ST_IMAGE("Import_Log"),
    setup: "starting-new",
    async take({ c, run }) {
      await closeUnsaved(c);
      await importCard(c, run, "Ledger");
      await waitOptions(c);
      await closeModal(c, "Continue");
      await c.evaluate(`delete window.__shotAnswers.OpenProjectVBP`);
      await projectReady(c);
      if (!(await c.evaluate("projectIsDirty"))) throw new Error("the import is not marked as changed");
      await clearUserFromConsole(c);
      await importStarted(c);
      await parkMouse(c);
      return capture(c, "Import_Log", WINDOW(), { away: () => parkMouse(c) });
    },
  },
  {
    // the compiler's box for a file the .vbp names and the disk lacks; OK, and Cancel
    out: ST_IMAGE("Missing_File_Box"),
    setup: "starting-boxes",
    once: true,
    window: true,
    async take({ c, run }) {
      await resetUi(c);
      await importCard(c, run, "Missing");
      let shot;
      try {
        shot = await boxPicture(run, "Error reading file.");
      } catch (e) {
        // the clean-up's own failure would hide why the picture failed
        await waitOptions(c)
          .then(() => cancelOptions(c))
          .catch(() => {});
        throw e;
      }
      await waitOptions(c);
      await cancelOptions(c);
      return shot;
    },
  },
  {
    // the compiler's box for a project cut in two, opened from Recent; OK, and Close Project:
    // the cut copy is never saved
    out: ST_IMAGE("Damaged_Box"),
    setup: "starting-boxes",
    once: true,
    window: true,
    async take({ c, run }) {
      await closeUnsaved(c);
      const { file, cut } = damagedProject(run);
      await setRecents(c, [file]);
      let shot;
      try {
        await command(c, "tbProject_OpenRecent");
        if (!(await waitModal(c, "New / Open", { timeout: 10000 }))) throw new Error("Open Recent opened no dialog");
        await dialogStill(c);
        const row = await recentRow(c, file);
        if (!row) throw new Error("the Recent tab does not list the project");
        await doubleClickAt(c, row);
        shot = await boxPicture(run, "bad file format");
      } catch (e) {
        // the clean-up's own failure would hide why the picture failed
        await setRecents(c, [])
          .then(() => leaveDamaged(c, file, cut))
          .catch(() => {});
        throw e;
      }
      await setRecents(c, []);
      await leaveDamaged(c, file, cut);
      return shot;
    },
  },
];

// ---- troubleshooting, troubleshooting-box: the "When something goes wrong" chapter.
// test/shots/troubleshooting/Trouble, the lanes' test/ide/probes/troubleshooting under a name for a
// picture: Sub Crash calls RtlMoveMemory with two bad addresses at line 10 of MainMod, the line the
// page quotes. A crash, a kill and Safe Mode each leave the IDE where a later take would see them, so
// each take that goes there comes back, and each theme's take reaches its state by itself.
//
// What these takes do on purpose and a tool's IDE never else does:
//   * The compiler is killed by the pid the page names, its own lane's, and no other process. A kill
//     leaves no NATIVE EXCEPTION line, so the lane's crash check does not count it.
//   * Native_Exception makes one native exception. Lane.close counts the console's NATIVE EXCEPTION
//     lines and throws, so the take asserts that there is exactly its own one and clears the console.
//     That is the allowance, and all of it: any other exception stays in the console, and `closing`
//     fails the setup on it.
//   * A JavaScript alert cannot be captured and no picture wants one, so a take fails on one.
//   * No report leaves: the defaults hook answers ALLOWERRORREPORTINGV3 no, so postError posts
//     nothing, and CDP stops any request for the report's address, which fails the setup.

const TS_IMAGE = (name) => `IDE/Troubleshooting/Images/${name}.png`;
const TROUBLESHOOTING = path.join(REPO_ROOT, "test", "shots", "troubleshooting");
const TROUBLE_FILE = "/Trouble/Sources/MainMod.twin";
const SAFE_MODE_TEXT = "SafeMode is designed";
const CRASH_LOOP_TEXT = "Compiler crash loop detected.";
// how much of the toolbar and the status bar Safe_Mode_Bar shows: to the end of the build box's
// group of buttons, and of the status bar's badges and links
const SAFE_BAR_WIDTH = 474;

async function startTroubleshooting(run) {
  run.step = "open";
  run.lane.includeProjects();
  const dir = runFolder(run, "Troubleshooting");
  say(run.name, `opening ${path.relative(REPO_ROOT, TROUBLESHOOTING)} in ${dir}`);
  return run.lane.open(path.join(TROUBLESHOOTING, "Trouble"), { folder: dir, buildPath: BD_BUILD_PATH });
}

async function prepareTroubleshooting(run) {
  const ctx = await prepareSample(run);
  const { c } = run;
  await c.evaluate(`window.__shotBlocked.add("AddRecentsList");
window.__shotBlocked.add("SaveProjectMetaState")`);
  run.reportsStopped = 0;
  await listen(c, "Fetch.requestPaused", ({ requestId }) => {
    run.reportsStopped++;
    c.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {});
  });
  await c.send("Fetch.enable", { patterns: [{ urlPattern: "*twinbasic.com/notify*" }] });
  await openFile(c, TROUBLE_FILE, { line: 1, column: 1 });
  await communityCompiler(run);
  // what Native_Exception's float ends with, which moves Light's panels a device pixel: from the
  // start, so that a picture does not depend on whether that take came before it
  await defaultLayout(c);
  await parkMouse(c);
  return { ...ctx, run };
}

// With its IDE still up: what only the page can say about what the takes left behind.
async function closingTroubleshooting(run) {
  const { c } = run;
  const crash = await readCrash(c);
  const { reports, reporting } = await c.evaluate("({ reports: __tbDefaults.reports, reporting: g_ErrorReporting })");
  say(
    run.name,
    `__tbDefaults.reports ${reports}; error reporting ${reporting ? "on" : "off"}; requests for the report's address stopped: ${run.reportsStopped}`,
  );
  if (run.reportsStopped) throw new Error(`${run.reportsStopped} requests for the error report's address went out`);
  if (reporting || reports) throw new Error(`with reporting off no exception posts, and the hook answered ${reports}`);
  if (crash) throw new Error(`the console holds ${crash.n} NATIVE EXCEPTION lines no take expected`);
  if (c.dialogs.length) throw new Error(`a JavaScript dialog opened: ${JSON.stringify(c.dialogs)}`);
}

// A take of these setups fails on a JavaScript dialog: tb-ide.mjs accepts each and keeps it.
const noAlert = (shot) => ({
  ...shot,
  async take(ctx) {
    const taken = await shot.take(ctx);
    if (ctx.c.dialogs.length) throw new Error(`a JavaScript dialog opened: ${JSON.stringify(ctx.c.dialogs)}`);
    return taken;
  },
});

// The licence badge, which every restart asks again: COMMUNITY EDITION, or the take fails.
async function communityBadge(c) {
  const shows = () => c.evaluate(`compilerLicence.innerText === "COMMUNITY EDITION"`);
  if (!(await waitFor(c, shows, { timeout: 30000, interval: 100 }))) {
    throw new Error(`the licence badge says ${JSON.stringify(await c.evaluate("compilerLicence.innerText"))}`);
  }
}

// Ends the lane's compiler from outside, as a crash does; its pid.
async function killCompiler(c) {
  const pid = await compilerPid(c);
  if (!(pid > 0)) throw new Error("the page names no compiler");
  killTree(pid);
  return pid;
}

// A compiler other than `pid` has the project, and nothing covers the IDE.
async function compilerBack(c, pid) {
  const replaced = async () => {
    const now = await compilerPid(c);
    return now && now !== pid;
  };
  if (!(await waitFor(c, replaced, { timeout: 30000, interval: 50 }))) throw new Error("no new compiler started");
  await projectReady(c);
}

// The floating boxes, as their X closes them.
const closeFloats = (c) =>
  c.evaluate(`for (const n of [3, 2, 1]) {
  if (document.getElementById("msgBoxInner" + n).style.display !== "none") window["msgBox" + n + "Close"]();
}`);
const floatTexts = (c) =>
  c.evaluate(`[1, 2, 3].map((n) => document.getElementById("msgBoxInner" + n))
  .filter((e) => e.style.display !== "none" && e.getBoundingClientRect().height)
  .map((e) => e.innerText.trim())`);

// Out of Safe Mode, with the box's OK and Ctrl+F2, about eleven seconds: win32, the project
// compiled, an empty console, no floating box. What each take that goes there ends with.
async function leaveSafeMode(c) {
  if (await modalHolding(c, SAFE_MODE_TEXT)) await closeModal(c, "OK");
  await closeFloats(c);
  if ((await configValue(c)) === "nocompile") {
    const before = await compilerPid(c);
    await pressKey(c, "F2", { ctrl: true });
    await configSettled(c, "win32", before);
  }
  await projectReady(c);
  await resetUi(c);
  await communityBadge(c);
  await clearConsole(c);
}

// TRACE mode on or off by Help's command, which restarts the compiler.
async function setTrace(c, on) {
  if ((await c.evaluate("g_TraceMode")) === on) return;
  const pid = await compilerPid(c);
  await command(c, "tbHelp_ToggleCompilerTraceMode");
  await compilerBack(c, pid);
  if ((await c.evaluate("g_TraceMode")) !== on) throw new Error(`TRACE mode did not go ${on ? "on" : "off"}`);
  await communityBadge(c);
  await clearConsole(c);
}

// The console's lines and what a native exception writes, as the page quotes them.
const NATIVE_TIME = "11:42:08.716";
const NATIVE_RED_TIME = "11:42:08.800";
const NATIVE_YELLOW_TIME = "11:42:08.814";
const NATIVE_ADDRESS = "[$773D8C3B:ntdll.dll+00088C3B]";
// wide enough for the red line, on one row with its time, and high enough for its three rows: a
// console grown row by row goes on growing until its list has drawn, a different height each time
const NATIVE_CONSOLE = { width: 1060, height: 124 };
const NATIVE_LINE =
  /^0001 \d\d:\d\d:\d\d\.\d{3} NATIVE EXCEPTION: ACCESS_VIOLATION \/MainMod\.twin; MainMod\.Crash LINE 000010 \[\$[0-9A-F]{8}:ntdll\.dll\+[0-9A-F]{8}\]$/m;
// from the console's list, which draws only the rows that show
const consoleLinesOf = (c, cls) =>
  c.evaluate(
    `debugConsoleContent.dataNodes.filter((l) => l.includes(${JSON.stringify(cls)})).map((l) => l.replace(/<[^>]*>/g, ""))`,
  );

// The time and the address of the line, which differ from run to run and from boot to boot, set to
// the page's once the real ones show, in the page only, and the console's own times of the three
// lines to as far after it as the IDE writes them.
const fixNativeLine = (c) =>
  c.evaluate(`(() => {
  const outer = document.querySelector(".debugConsoleOuter");
  const walk = document.createTreeWalker(outer, NodeFilter.SHOW_TEXT);
  let done = 0;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.nodeValue.includes("NATIVE EXCEPTION")) continue;
    n.nodeValue = n.nodeValue
      .replace(/^(\\d{4} )\\d\\d:\\d\\d:\\d\\d\\.\\d{3}/, "$1" + ${JSON.stringify(NATIVE_TIME)})
      .replace(/\\[\\$[0-9A-F]{8}:ntdll\\.dll\\+[0-9A-F]{8}\\]/, () => ${JSON.stringify(NATIVE_ADDRESS)});
    done++;
  }
  for (const e of outer.querySelectorAll(".debugConsoleOutputTextALERT .ts")) e.textContent = ${JSON.stringify(NATIVE_RED_TIME)};
  for (const e of outer.querySelectorAll(".debugConsoleOutputTextYELLOW .ts")) e.textContent = ${JSON.stringify(NATIVE_YELLOW_TIME)};
  return done;
})()`);

// Three messages the IDE gives, the middle one too long for a floating box's one line.
const FLOAT_MESSAGES = [
  "Invalid licence key.  Please try again.",
  "Backend compiler seems to be busy.  Check there isn't a modal dialog box open behind the IDE window.",
  "Compiler crash loop detected.  Restarting in SAFE mode.",
];

const troubleshootingShots = [
  noAlert({
    // a restart held at the page's LSP connection: FS connected, the two after it not, the
    // tooltip the badge's own title in a replica, as Services_Limited holds the call before it
    out: TS_IMAGE("Services_Limited_Tooltip"),
    setup: "troubleshooting",
    take: ({ c }) =>
      whileConnectHeld(
        c,
        "lspSocket",
        `compilerStatusOuter.classList.contains("servicesPARTIAL") && /^FS: OPERATIONAL$/m.test(compilerStatusOuter.title)`,
        "the restarted compiler never asked for its LSP connection, with the badge LIMITED and FS OPERATIONAL",
        async () => {
          const title = await c.evaluate("compilerStatusOuter.title");
          say(c.shot.name, `  the badge's title: ${JSON.stringify(title)}`);
          if (/^(LSP|DEBUGGER): OPERATIONAL$/m.test(title)) throw new Error(`the title is ${JSON.stringify(title)}`);
          await communityBadge(c);
          const { rect } = await tooltipOn(c, "#compilerStatusOuter");
          try {
            // the licence badge whole, which the tooltip stands over part of; the line of the
            // console above the tooltip left out
            const bar = union(await rectOf(c, "#compilerStatusOuter"), await rectOf(c, "#compilerLicenceOuter"));
            const all = grow(union(bar, rect), 8);
            const top = rect.y - 3;
            const clip = snapOut({ ...all, y: top, height: all.y + all.height - top });
            return await capture(c, "Services_Limited_Tooltip", clip, { away: () => parkMouse(c) });
          } finally {
            await tooltipOff(c);
          }
        },
      ),
  }),
  noAlert({
    // a restart held at the page's FS connection, the first of the three, which holds the box;
    // with enough of the editor and the panels round it to show that it covers them
    out: TS_IMAGE("Please_Wait"),
    setup: "troubleshooting",
    take: ({ c }) =>
      whileConnectHeld(
        c,
        "fs",
        `[...document.querySelectorAll(".modalDialogContainer")].some((m) => m.getBoundingClientRect().width && m.innerText.includes("Please wait"))`,
        "the restart showed no Please wait box",
        async () => {
          await dialogStill(c);
          const box = await modalHolding(c, "Please wait");
          say(c.shot.name, `  the box reads ${JSON.stringify(await c.evaluate(`${TOP_MODAL}.innerText`))}`);
          const editor = await dockedRect(c, "EDITOR 1");
          if (!editor) throw new Error("the page has no EDITOR 1 panel");
          const clip = snapOut({ ...grow(box, 190), x: editor.x, width: editor.width });
          return capture(c, "Please_Wait", clip, { away: () => parkMouse(c) });
        },
      ),
  }),
  noAlert({
    // three kills after a restart by the button, whose own close is the count's first entry: the
    // floating message and the Safe Mode box together; OK, and back to win32
    out: TS_IMAGE("Crash_Loop"),
    setup: "troubleshooting",
    async take({ c, run }) {
      await resetUi(c);
      await closeFloats(c);
      await run.lane.restartCompiler();
      await projectReady(c);
      await clearConsole(c);
      try {
        for (let n = 0; n < 2; n++) await compilerBack(c, await killCompiler(c));
        await killCompiler(c);
        const shown = async () =>
          (await modalHolding(c, SAFE_MODE_TEXT)) && (await floatTexts(c)).some((t) => t.startsWith(CRASH_LOOP_TEXT));
        if (!(await waitFor(c, shown, { timeout: 60000, interval: 100 }))) {
          throw new Error(`no crash loop: ${JSON.stringify(await floatTexts(c))}`);
        }
        await dialogStill(c, { ms: 500 });
        await communityBadge(c);
        return await capture(c, "Crash_Loop", WINDOW(), { away: () => parkMouse(c) });
      } finally {
        await leaveSafeMode(c);
      }
    },
  }),
  noAlert({
    // the box set to safeMode, OK, and the badge OPERATIONAL: the left of the toolbar over the left
    // of the status bar, since a whole window would shrink both on the page; back to win32
    out: TS_IMAGE("Safe_Mode_Bar"),
    setup: "troubleshooting",
    async take({ c }) {
      await resetUi(c);
      await clearConsole(c);
      try {
        await c.evaluate(`buildConfigSelector.value = "nocompile"; buildConfigSelector.onchange(); 0`);
        if (!(await waitFor(c, () => modalHolding(c, SAFE_MODE_TEXT), { timeout: 90000, interval: 250 }))) {
          throw new Error("safeMode showed no box");
        }
        await dialogStill(c, { ms: 500 });
        await closeModal(c, "OK");
        await configSettled(c, "nocompile");
        if (!(await waitFor(c, () => servicesAre(c, "servicesOK"), { timeout: 30000, interval: 100 }))) {
          throw new Error("the services badge does not say OPERATIONAL in Safe Mode");
        }
        await communityBadge(c);
        // the parts are not the picture: capture keeps the first two captures that agree
        const { reference, prefer, ignore } = c.shot;
        Object.assign(c.shot, { reference: null, prefer: null, ignore: null });
        const made = [];
        try {
          for (const [part, bar] of [
            ["toolbar", await toolbarRect(c)],
            ["status", await rectOf(c, "#rootStatusBar")],
          ]) {
            const clip = snapOut({ x: 0, y: bar.y, width: SAFE_BAR_WIDTH, height: bar.height });
            const png = await capture(c, `Safe_Mode_Bar-${part}`, clip, { away: () => parkMouse(c) });
            made.push({ png, clip });
          }
        } finally {
          Object.assign(c.shot, { reference, prefer, ignore });
        }
        try {
          const { box } = await composite(c, made, [], { gap: 8, margin: 0 });
          return await capture(c, "Safe_Mode_Bar", snapOut(box), { away: () => parkMouse(c) });
        } finally {
          await uncomposite(c);
        }
      } finally {
        await leaveSafeMode(c);
      }
    },
  }),
  noAlert({
    // Sub Crash run as a line of the console runs it, TRACE mode off: the red line and the two
    // yellow ones, which only the first exception with it off writes; then TRACE mode off again
    out: TS_IMAGE("Native_Exception"),
    setup: "troubleshooting",
    async take({ c }) {
      await resetUi(c);
      await setTrace(c, false);
      await floatPanel(c, "DEBUG CONSOLE", NATIVE_CONSOLE);
      try {
        await clearConsole(c);
        await c.evaluate(`debugSocket.request("evaluate", { expression: "Crash", context: "repl" }, () => {}); 0`);
        const written = async () => (await consoleLinesOf(c, "debugConsoleOutputTextYELLOW")).length >= 2;
        if (!(await waitFor(c, written, { timeout: 15000, interval: 100 }))) {
          throw new Error(`the yellow lines did not show: ${JSON.stringify(await consoleText(c))}`);
        }
        await waitFor(c, async () => !(await c.evaluate("!!context.codeExecuting.value")), { timeout: 10000 });
        const [red, yellow] = [
          await consoleLinesOf(c, "debugConsoleOutputTextALERT"),
          await consoleLinesOf(c, "debugConsoleOutputTextYELLOW"),
        ];
        say(c.shot.name, `  the console's lines: ${JSON.stringify({ red, yellow })}`);
        if (red.length !== 1 || !NATIVE_LINE.test(red[0].replace(/^\d\d:\d\d:\d\d\.\d{3}/, ""))) {
          throw new Error(`the red line is ${JSON.stringify(red)}`);
        }
        if (yellow.length !== 2) throw new Error(`the yellow lines are ${JSON.stringify(yellow)}`);
        if ((await readCrash(c))?.n !== 1) throw new Error("the console has another NATIVE EXCEPTION");
        // The list keeps each row's height from when it first measured it, in whatever width the
        // console had then, and fitConsole would grow a console whose rows are too tall by an
        // amount that differs from run to run. A resize makes the page call this: the rows
        // measured in this width, one line each. The list's last row, of X's, is its measure.
        await c.evaluate("debugConsoleOutput.contentDiv.recalcCachedItemHeights(); debugConsoleContent.repaint()");
        const rowsShow = () =>
          c.evaluate(`(() => {
  const p = document.querySelector(${JSON.stringify(panelSel("DEBUG CONSOLE"))});
  const box = p.querySelector(".listItems").getBoundingClientRect();
  const rows = [...p.querySelectorAll(".listItems .listitem")].filter((e) => !e.textContent.includes("XXXXXXXX")).map((e) => e.getBoundingClientRect()).filter((r) => r.height);
  return rows.length === 3 && rows.every((r) => r.height < 24 && r.top >= box.top && r.bottom <= box.bottom);
})()`);
        if (!(await waitFor(c, rowsShow, { timeout: 5000, interval: 50 }))) {
          throw new Error("the console did not draw its three rows, one line each");
        }
        const fix = async () => {
          if (!(await fixNativeLine(c))) throw new Error("the line was not found to set its time");
        };
        return await consolePicture(c, "Native_Exception", 3, fix);
      } finally {
        await clearConsole(c);
        await unfloatPanel(c, "DEBUG CONSOLE");
        await defaultLayout(c);
        await setTrace(c, false);
      }
    },
  }),
  noAlert(
    menuShot("Menu_Help_Trace", "Help", null, {
      setup: "troubleshooting",
      out: TS_IMAGE("Menu_Help_Trace"),
      before: (c) => setTrace(c, true),
      after: (c) => setTrace(c, false),
      async check(c) {
        const item = await c.evaluate(`(() => {
  const e = [...document.querySelectorAll("#contextMenu .contextMenuItem")].find((x) => x.textContent.includes("TRACE mode"));
  return e ? { text: e.innerText.trim(), tick: !!e.querySelector(".codicon-check") } : null;
})()`);
        if (!item?.tick || item.text !== "Compiler services TRACE mode: Enabled") {
          throw new Error(`the TRACE item is ${JSON.stringify(item)}`);
        }
      },
    }),
  ),
  noAlert({
    // three boxes the IDE gives, and a real click on the middle one, with the status bar under them
    out: TS_IMAGE("Floating_Boxes"),
    setup: "troubleshooting",
    async take({ c }) {
      await resetUi(c);
      await closeFloats(c);
      try {
        await c.evaluate(`${FLOAT_MESSAGES.map((m) => `msgBox(${JSON.stringify(m)});`).join(" ")} 0`);
        const boxes = await Promise.all([3, 2, 1].map((n) => rectOf(c, `#msgBoxInner${n}`)));
        if (!(boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y))
          throw new Error("the boxes are not stacked in order");
        if (!(await c.evaluate("msgBox2text.innerText")).startsWith("Backend")) {
          throw new Error("the middle box is not the long message");
        }
        const text = await rectOf(c, "#msgBox2text");
        await clickAt(c, text.x + 20, text.y + text.height / 2);
        const open = () => c.evaluate(`msgBox2Extra.style.display === "block"`);
        if (!(await waitFor(c, open, { timeout: 5000, interval: 50 }))) throw new Error("the click opened no box");
        await communityBadge(c);
        await parkMouse(c);
        await frames(c);
        const top = await rectOf(c, "#msgBoxInner3");
        const left = Math.min(top.x, (await rectOf(c, "#msgBoxInner2")).x);
        const clip = snapOut({
          x: left - 12,
          y: top.y - 12,
          width: IDE_SIZE.width - left + 12,
          height: IDE_SIZE.height - top.y + 12,
        });
        // CALL STACK, which shows left of the boxes, lists the main thread in some runs and not in
        // others
        const stack = await dockedRect(c, "CALL STACK");
        const strip = { x: clip.x, y: stack.y, width: left - clip.x, height: stack.height };
        return await capture(c, "Floating_Boxes", clip, {
          away: () => parkMouse(c),
          unsteady: [{ on: { rect: strip } }],
        });
      } finally {
        await closeFloats(c);
      }
    },
  }),
  {
    // the box of a copy of the install with its IDE DLL renamed, alone, once: there is no page.
    // It names another file, which is there; OK ends the process.
    out: TS_IMAGE("Missing_DLL_Box"),
    setup: "troubleshooting-box",
    once: true,
    window: true,
    async take({ run }) {
      try {
        return await boxPicture(run, "twinBASIC Compiler", (box) => {
          const text = box.kids.map((k) => k.title ?? "").join("\n");
          if (!text.includes(MISSING_DLL_TEXT)) throw new Error(`the box says ${JSON.stringify(text)}`);
        });
      } finally {
        await waitFor(run.c, () => run.exited, { timeout: 10000, interval: 100 });
        if (!run.exited) killTree(run.process.pid);
      }
    },
  },
];

const MISSING_DLL_TEXT =
  "ERROR: failed to load the twinBASIC DLL:\r\n    bin\\twinBASIC_win64.dll\r\n\r\nThe file could not be found.  See https://twinbasic.com/missing \r\n\r\nThe application will now exit.";

// The lane's own copy of the install with bin\twinBASIC_ide_win32.dll renamed, started as from its
// icon. There is no page to attach to: launchIde would wait a minute for one.
async function startMissingDll(run) {
  run.step = "open";
  const exe = run.lane.copy();
  const dll = path.join(path.dirname(exe), "bin", "twinBASIC_ide_win32.dll");
  renameSync(dll, `${dll}.gone`);
  say(run.name, "starting a copy of the install with bin\\twinBASIC_ide_win32.dll renamed");
  run.process = await launchOnDesktop({
    exe,
    desktop: run.lane.desktop,
    env: { ...process.env, APPDATA: run.lane.appdataDir(), TB_ADDIN_TEST: "1" },
    args: IDE_FLAGS,
  });
  run.process.exited.then(() => {
    run.exited = true;
  });
  return { dialogs: [] };
}

async function prepareMissingDll(run) {
  run.step = "shoot";
  return { c: run.c, run };
}

// The process, if it outlived the box, ended by its pid.
async function endMissingDll(run) {
  if (run.process && !run.exited) killTree(run.process.pid);
}

// ---- tbide: test/shots/tbide, MyAddIn, the add-in of the tbIDE package's pictures, built into
// the copy as global-search builds Sample 15 (never into the install, nor into %APPDATA%), with
// the sample open. Each part of it is the sample of the page its picture goes on: Toolbar.md's
// two buttons, ToolWindow.md's window (Action 1) and DebugConsole.md's two PrintText lines
// (Action 2). Its icon, Resources/ICONS/icon.png, is the install's Sample 10's button1.png,
// copied into the staged tree, as stageSample takes the template's icon. tbide-sample10 is
// Sample 10 itself built and loaded, for its tool window of styled DOM elements.

const TBIDE = path.join(REPO_ROOT, "test", "shots", "tbide");
const TBIDE_IMAGE = (name) => `Reference/Built-In/tbIDE/Images/${name}.png`;
const TBIDE_BUTTON = (n) => `addinButton-MyAddInButton${n}`;
const TBIDE_WINDOW = "MyAddIn.MyWindowPosition";
const S10_WINDOW = "WaynesWindowData";
// What the console prints when the compiler restarts with Shift held, and the floated console
// that shows it: wide enough for its two lines on one row each, and tall enough for both in
// either theme, so that fitConsole does not grow it (grown, it came out 19 px taller in dark).
const SHIFT_LINE = "[IDE] SHIFT KEY DETECTED: DISABLED LOADING OF ADDINS";
const SHIFT_CONSOLE = { width: 560, height: 110 };

async function startTbIde(run) {
  const { lane, work } = run;
  run.step = "build";
  const src = path.join(work, "tbide-src");
  cpSync(TBIDE, src, { recursive: true });
  const s10 = lane.exportSample("Sample 10");
  mkdirSync(path.join(src, "Resources", "ICONS"), { recursive: true });
  cpSync(path.join(s10, "Resources", "ICONS", "button1.png"), path.join(src, "Resources", "ICONS", "icon.png"));
  say(run.name, `building ${path.relative(REPO_ROOT, TBIDE)} into a copy of ${ide}`);
  await lane.addAddin(src);
  run.step = "open";
  // in a folder under the tool's own, shown as SHOWN_ROOT: a restart of the compiler prints the
  // project's path (Restart_Without_Addins)
  const dir = runFolder(run, "TbIde");
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)} in ${dir}`);
  return lane.open(stageSample(run), { folder: dir });
}

async function startTbIdeSample10(run) {
  run.step = "build";
  say(run.name, `building Sample 10 into a copy of ${ide}`);
  await run.lane.addSample("Sample 10");
  run.step = "open";
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)}`);
  return run.lane.open(stageSample(run));
}

// Waits for an add-in's button on the toolbar, which says it has loaded.
async function addinButtonShown(c, id, what) {
  if (!(await waitFor(c, () => rectOf(c, `#${id}`), { timeout: 30000, interval: 100 }))) {
    throw new Error(`${what} put no button ${id} on the toolbar`);
  }
}

async function prepareTbIde(run) {
  await addinButtonShown(run.c, TBIDE_BUTTON(2), "MyAddIn");
  return prepareSample(run);
}

// Sample 10 prints the project's path to the DEBUG CONSOLE as it loads, which is under the
// user's profile: the console is emptied with its own button once the last of its lines shows.
async function prepareTbIdeSample10(run) {
  const { c } = run;
  await addinButtonShown(c, "addinButton-ShowToolWindow", "Sample 10");
  if (
    !(await waitFor(c, async () => (await consoleText(c)).includes("[WaynesWorldAddin] ProjectName"), {
      timeout: 10000,
      interval: 100,
    }))
  ) {
    throw new Error(`Sample 10 printed no ProjectName line: ${JSON.stringify(await consoleText(c))}`);
  }
  await clearConsole(c);
  return prepareSample(run);
}

// The floating panel that holds an add-in's tool window, by the window's id.
const addinPanelRect = (c, id) =>
  c.evaluate(`(() => {
  const p = toolWindowsById[${JSON.stringify(id)}]?.shadowDom.host.closest(".floatingPanel");
  if (!p) return null;
  const r = p.getBoundingClientRect();
  return r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

// The add-in's window, shown with a real click on Action 1 when it is not showing, once it has
// stopped flashing: floating, where the IDE puts it (centred, at its suggested size).
async function tbIdeWindow(c) {
  if (!(await c.evaluate(`!!toolWindowsById[${JSON.stringify(TBIDE_WINDOW)}]?.isConnected`))) {
    await click(c, TBIDE_BUTTON(1));
  }
  if (!(await waitFor(c, () => addinPanelRect(c, TBIDE_WINDOW), { timeout: 5000, interval: 50 }))) {
    throw new Error("Action 1 showed no tool window");
  }
  await notFlashing(c, TBIDE_WINDOW);
}

// Ends the flashing of the floating or docked container of an add-in's window.
const notFlashing = (c, id) =>
  endFlash(
    c,
    `((h) => h?.closest(".floatingPanel") ?? h?.closest(".toolWindowContainer"))(toolWindowsById[${JSON.stringify(id)}]?.shadowDom.host)`,
  );

// Closes an add-in's window, floating or docked, with a real click on its own close button.
async function closeAddinWindow(c, id) {
  const x = await c.evaluate(`(() => {
  const w = toolWindowsById[${JSON.stringify(id)}];
  if (!w?.isConnected) return null;
  const e = w.shadowDom.host.closest(".toolWindowContainer")?.querySelector(".sectionHeader .codicon-close");
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
  if (x) {
    await clickAt(c, x.x, x.y);
    await waitFor(c, () => c.evaluate(`!toolWindowsById[${JSON.stringify(id)}]?.isConnected`), {
      timeout: 3000,
      interval: 50,
    });
  }
  await parkMouse(c);
}

// The docked panel headed `title`'s container (whose top edge takes a drop above it), as a box.
const dockedContainer = (c, title) =>
  c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent.trim() === ${JSON.stringify(title)});
  const t = h?.closest(".toolWindowContainer");
  if (!t) return null;
  const r = t.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);

// The floating window docked above PROPERTIES as a person docks it: its grip pressed and the
// mouse moved to near the top edge of PROPERTIES. The IDE starts the drag itself on the press
// (a dragstart of its own); Chromium's drag that the moves begin is intercepted
// (Input.setInterceptDrags) and delivered where the mouse is, as the browser would.
async function dockAboveProperties(c) {
  const grip = await c.evaluate(`(() => {
  const g = toolWindowsById[${JSON.stringify(TBIDE_WINDOW)}]?.shadowDom.host.closest(".floatingPanel")?.querySelector(".gripIcon");
  if (!g) return null;
  const r = g.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
  const props = await dockedContainer(c, "PROPERTIES");
  if (!grip || !props) throw new Error("no floating window to dock, or no docked PROPERTIES");
  const to = { x: props.x + props.width / 2, y: props.y + 12 };
  let data = null;
  const stopListening = await listen(c, "Input.dragIntercepted", (p) => {
    data ??= p.data;
  });
  let released = false;
  const mouse = (type, x, y, buttons) =>
    c.send("Input.dispatchMouseEvent", {
      type,
      x,
      y,
      button: "left",
      buttons,
      clickCount: type === "mouseMoved" ? 0 : 1,
    });
  await c.send("Input.setInterceptDrags", { enabled: true });
  try {
    await mouse("mouseMoved", grip.x, grip.y, 0);
    await mouse("mousePressed", grip.x, grip.y, 1);
    for (let i = 1; i <= 10; i++) {
      await mouse("mouseMoved", grip.x + ((to.x - grip.x) * i) / 10, grip.y + ((to.y - grip.y) * i) / 10, 1);
      await sleep(30);
    }
    if (!(await waitFor(c, async () => !!data, { timeout: 3000, interval: 50 }))) {
      throw new Error("the mouse's moves from the grip began no drag");
    }
    for (const type of ["dragEnter", "dragOver", "dragOver"]) {
      await c.send("Input.dispatchDragEvent", { type, x: to.x, y: to.y, data });
      await sleep(100);
    }
    await c.send("Input.dispatchDragEvent", { type: "drop", x: to.x, y: to.y, data });
    await mouse("mouseReleased", to.x, to.y, 0);
    released = true;
  } finally {
    // a drag that failed leaves no button held down for the pictures after it
    if (!released) await mouse("mouseReleased", grip.x, grip.y, 0).catch(() => {});
    await c.send("Input.setInterceptDrags", { enabled: false });
    await stopListening();
  }
  const docked = () =>
    c.evaluate(`(() => {
  const w = toolWindowsById[${JSON.stringify(TBIDE_WINDOW)}];
  return !!w?.isConnected && !w.shadowDom.host.closest(".floatingPanel");
})()`);
  if (!(await waitFor(c, docked, { timeout: 3000, interval: 50 }))) throw new Error("the drop did not dock the window");
  await notFlashing(c, TBIDE_WINDOW);
  await parkMouse(c);
}

const tbIdeShots = [
  {
    // Toolbar.md's sample: the add-in's splitter and two buttons after the IDE's own, from Preview
    out: TBIDE_IMAGE("Toolbar"),
    setup: "tbide",
    async take({ c }) {
      await resetUi(c);
      const bar = await toolbarRect(c);
      const from = await rectOf(c, "#toolbarPreviewBtn");
      const to = await rectOf(c, `#${TBIDE_BUTTON(2)}`);
      if (!from || !to) throw new Error("the toolbar has no Preview button or no Action 2");
      const x = from.x - 8;
      return capture(c, "Toolbar", snapOut({ x, y: bar.y, width: to.x + to.width + 10 - x, height: bar.height }), {
        away: () => parkMouse(c),
      });
    },
  },
  {
    // ToolWindow.md's sample: the window Action 1 adds, floating where the IDE shows it
    out: TBIDE_IMAGE("ToolWindow"),
    setup: "tbide",
    async take({ c }) {
      await resetUi(c);
      try {
        await tbIdeWindow(c);
        return await capture(c, "ToolWindow", snapOut(await addinPanelRect(c, TBIDE_WINDOW)), {
          away: () => parkMouse(c),
        });
      } finally {
        await closeAddinWindow(c, TBIDE_WINDOW);
      }
    },
  },
  {
    // the same window docked above PROPERTIES: the right-hand column of the layout
    out: TBIDE_IMAGE("ToolWindow_Docked"),
    setup: "tbide",
    async take({ c }) {
      await resetUi(c);
      try {
        await tbIdeWindow(c);
        await dockAboveProperties(c);
        const pe = await dockedContainer(c, "PROJECT EXPLORER");
        const props = await dockedContainer(c, "PROPERTIES");
        if (!pe || !props) throw new Error("no docked PROJECT EXPLORER or PROPERTIES");
        // down to the end of the PROPERTIES header
        const head = await c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent.trim() === "PROPERTIES");
  return h.closest(".sectionHeader").getBoundingClientRect().bottom;
})()`);
        const clip = { x: pe.x, y: pe.y, width: pe.width, height: head + 4 - pe.y };
        return await capture(c, "ToolWindow_Docked", snapOut(clip), { away: () => parkMouse(c) });
      } finally {
        await closeAddinWindow(c, TBIDE_WINDOW);
        await defaultLayout(c);
      }
    },
  },
  {
    // DebugConsole.md's PrintText sample, run by Action 2: a line in the console's own colour and
    // one in the colour given
    out: TBIDE_IMAGE("DebugConsole_PrintText"),
    setup: "tbide",
    async take({ c }) {
      await resetUi(c);
      try {
        await floatPanel(c, "DEBUG CONSOLE", { width: 420, height: 96 });
        await clearConsole(c);
        await click(c, TBIDE_BUTTON(2));
        const printed = await waitFor(c, async () => (await consoleText(c)).includes("Warning: something looks off"), {
          timeout: 5000,
          interval: 50,
        });
        if (!printed) throw new Error(`Action 2 printed no lines: ${JSON.stringify(await consoleText(c))}`);
        return await consolePicture(c, "DebugConsole_PrintText", 2);
      } finally {
        await clearConsole(c);
        await unfloatPanel(c, "DEBUG CONSOLE");
      }
    },
  },
  {
    // index.md's Rebuilding an addin the IDE has loaded: the toolbar's restart button, ringed,
    // "+ Shift" under it, and an arrow to the line the console prints when the compiler restarts
    // with Shift held. The restart is a real one, Shift held down in the page as a person holds
    // it (the page follows Shift by keydown and keyup since BETA 1045), and MyAddIn's buttons not
    // coming back says the add-in did not load. Then a restart without Shift loads it again.
    out: TBIDE_IMAGE("Restart_Without_Addins"),
    setup: "tbide",
    async take({ c }) {
      await resetUi(c);
      const shift = { key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16 };
      let held = false;
      try {
        await floatPanel(c, "DEBUG CONSOLE", SHIFT_CONSOLE);
        await clearConsole(c);
        const pid = await compilerPid(c);
        await c.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...shift, modifiers: 8 });
        held = true;
        await click(c, "restartIcon");
        await compilerBack(c, pid);
        const shown = await waitFor(c, async () => (await consoleText(c)).includes(SHIFT_LINE), {
          timeout: 15000,
          interval: 100,
        });
        await c.send("Input.dispatchKeyEvent", { type: "keyUp", ...shift });
        held = false;
        if (!shown) throw new Error(`the console has no ${SHIFT_LINE} line: ${JSON.stringify(await consoleText(c))}`);
        if (await rectOf(c, `#${TBIDE_BUTTON(2)}`)) throw new Error("MyAddIn loaded with Shift held");
        // what else the restart printed: the picture shows the console's lines since it was emptied
        const lines = await c.evaluate("debugConsoleContent.dataNodes.map((l) => l.replace(/<[^>]*>/g, ''))");
        say(c.shot.name, `  the console's lines: ${JSON.stringify(lines)}`);
        const { reference, prefer, ignore } = c.shot;
        Object.assign(c.shot, { reference: null, prefer: null, ignore: null });
        let made;
        try {
          await resetUi(c);
          // the button with the build target's box before it, by which a reader finds it
          const icon = await rectOf(c, "#restartIcon");
          const target = await rectOf(c, "#buildConfigSelector");
          const bar = await toolbarRect(c);
          if (!icon || !target || !bar) throw new Error("the toolbar has no restart button or no build target box");
          const left = target.x - 8;
          // on the right, short of the next button, which a wider clip shows a sliver of
          const iconClip = snapOut({ x: left, y: bar.y, width: icon.x + icon.width + 3 - left, height: bar.height });
          const iconPng = await capture(c, "Restart_Without_Addins-button", iconClip, { away: () => parkMouse(c) });
          const consolePng = await consolePicture(c, "Restart_Without_Addins-console", lines.length);
          const consoleClip = snapOut(await rectOf(c, panelSel("DEBUG CONSOLE")));
          const row = await c.evaluate(`(() => {
  const p = document.querySelector(${JSON.stringify(panelSel("DEBUG CONSOLE"))});
  const e = [...p.querySelectorAll(".listItems .listitem")].find((x) => x.textContent.includes(${JSON.stringify(SHIFT_LINE)}) && x.getBoundingClientRect().height);
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
          if (!row) throw new Error("the console draws no row with the line");
          made = [
            { png: iconPng, clip: iconClip, anchors: { restart: icon }, column: 0 },
            { png: consolePng, clip: consoleClip, anchors: { line: row }, column: 1 },
          ];
        } finally {
          Object.assign(c.shot, { reference, prefer, ignore });
        }
        try {
          const { box } = await composite(
            c,
            made,
            [
              { type: "ring", on: { ref: "restart" } },
              { type: "label", text: "+ Shift", on: { ref: "restart" }, side: "below", gap: 10 },
              {
                type: "arrow",
                from: { of: { ref: "restart" }, at: "right", dx: 12 },
                to: { of: { ref: "line" }, at: "left", dx: -4 },
              },
            ],
            { gap: 72, margin: 24, align: { from: "restart", to: "line", dy: 0 } },
          );
          return await capture(c, "Restart_Without_Addins", snapOut(box), { away: () => parkMouse(c) });
        } finally {
          await uncomposite(c);
        }
      } finally {
        if (held) await c.send("Input.dispatchKeyEvent", { type: "keyUp", ...shift });
        // the add-in loaded again by a restart without Shift; the console emptied while it is
        // floated, since docked its Clear button is not shown
        if (!(await rectOf(c, `#${TBIDE_BUTTON(2)}`))) {
          const pid = await compilerPid(c);
          await click(c, "restartIcon");
          await compilerBack(c, pid);
          await addinButtonShown(c, TBIDE_BUTTON(2), "MyAddIn");
        }
        await clearConsole(c);
        await unfloatPanel(c, "DEBUG CONSOLE");
      }
    },
  },
  {
    // Sample 10's tool window of styled div elements (HtmlElement.md), shown by its own button
    out: TBIDE_IMAGE("Sample10"),
    setup: "tbide-sample10",
    async take({ c }) {
      await resetUi(c);
      try {
        if (!(await addinPanelRect(c, S10_WINDOW))) await click(c, "addinButton-ShowToolWindow");
        if (!(await waitFor(c, () => addinPanelRect(c, S10_WINDOW), { timeout: 5000, interval: 50 }))) {
          throw new Error("Sample 10's button showed no tool window");
        }
        await notFlashing(c, S10_WINDOW);
        return await capture(c, "Sample10", snapOut(await addinPanelRect(c, S10_WINDOW)), {
          away: () => parkMouse(c),
        });
      } finally {
        await closeAddinWindow(c, S10_WINDOW);
      }
    },
  },
];

// ---- samples: IDE add-ins
// The pictures of Samples 11 to 16 (the tutorial pages under /Tutorials/Samples/), each sample
// built into the lane's copy with lane.addSample, unchanged, and loaded: one setup each, since
// Samples 10 to 14 all call their button ShowToolWindow. Samples 11 to 14 open the shots'
// sample project, 15 its own (its search finds what the sample declares), and 16 the shots'
// price modules with the TODO notes the add-in saves in a project, written as it writes them.

const SA_IMAGE = (n) => `Tutorials/Samples/Images/Sample_${n}.png`;
// each sample's tool window (the id is the second argument of ToolWindows.Add) and its button
const SA = {
  11: { window: "CPUMonitorWindowData", button: "addinButton-ShowToolWindow" },
  12: { window: "WaynesCustomMonacoEditorWindowData", button: "addinButton-ShowToolWindow" },
  13: { window: "WaynesListViewData", button: "addinButton-ShowToolWindow" },
  14: { window: "WaynesVirtualListViewData", button: "addinButton-ShowToolWindow" },
  15: { window: GS_WINDOW, button: GS_BUTTON },
  16: { window: "WaynesTodoListWindowData", button: "addinButton-ShowTodoItems" },
};
// Sample 16's notes: the file they are in, and, as the add-in writes a record, an ID, the
// path, the line, the date as a Double, the priority and the text. The dates are fixed, so
// that no two runs differ by what the widget and the list print.
const SA_TODO_FILE = "/SampleProject/Sources/Pricing/Prices2026.twin";
const SA_TODO_ITEMS = [
  [1, SA_TODO_FILE, 4, 46030.4, 2, "Confirm the free delivery limit with sales"],
  [2, SA_TODO_FILE, 7, 46031.5625, 1, "Confirm these prices with the supplier"],
  [3, "/SampleProject/Sources/Pricing/Prices2025.twin", 6, 46032.3125, 0, "Retire this module"],
];

function startSampleAddin(n) {
  return async (run) => {
    run.step = "build";
    say(run.name, `building Sample ${n} into a copy of ${ide}`);
    await run.lane.addSample(`Sample ${n}`);
    run.step = "open";
    if (n === 15) {
      say(run.name, "opening Sample 15");
      return run.lane.open(run.lane.exportSample("Sample 15"));
    }
    const src = stageSample(run);
    if (n === 16) {
      cpSync(ADDINS, src, { recursive: true });
      const data = SA_TODO_ITEMS.map(([id, file, line, date, priority, text]) =>
        [id, `twinbasic:${file}`, line, date, priority, text].join("\u{1F}"),
      ).join("\u{1E}");
      mkdirSync(path.join(src, ".addins"), { recursive: true });
      writeFileSync(path.join(src, ".addins", "WaynesTodoItemsData"), data);
      mkdirSync(path.join(src, ".metaAddins"), { recursive: true });
      writeFileSync(path.join(src, ".metaAddins", "WaynesTodoItemsData"), data);
    }
    say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)}`);
    return run.lane.open(src);
  };
}

function prepareSampleAddin(n) {
  return async (run) => {
    const { c } = run;
    await addinButtonShown(c, SA[n].button, `Sample ${n}`);
    // Sample 11 prints the project's path, under the user's profile, as it loads
    if (n === 11) {
      if (
        !(await waitFor(c, async () => (await consoleText(c)).includes("[WaynesWorldAddin] ProjectName"), {
          timeout: 10000,
          interval: 100,
        }))
      ) {
        throw new Error(`Sample 11 printed no ProjectName line: ${JSON.stringify(await consoleText(c))}`);
      }
      await clearConsole(c);
    }
    return prepareSample(run);
  };
}

// Sample `n`'s window, shown by the add-in's own button when it is not showing, once it has
// stopped flashing; returns its floating panel's rectangle.
async function saShow(c, n) {
  const id = SA[n].window;
  if (!(await addinPanelRect(c, id))) await click(c, SA[n].button);
  if (!(await waitFor(c, () => addinPanelRect(c, id), { timeout: 5000, interval: 50 }))) {
    throw new Error(`Sample ${n}'s button showed no tool window`);
  }
  await notFlashing(c, id);
  return addinPanelRect(c, id);
}

// A shot of sample `n`'s window; `act(c, panel)` brings it to the state the picture shows
// and returns the clip, by default the panel. `keep`: the window is left open after the dark
// pass, for the Light pass to take as it is (Sample 11's chart, whose data a new window would
// draw again, further on in the add-in's random numbers).
const sampleAddinShot = (n, act, { themeWords = null, keep = false } = {}) => ({
  out: SA_IMAGE(n),
  setup: `sample-addin-${n}`,
  themeWords,
  async take({ c }) {
    await resetUi(c);
    const light = c.shot.out.endsWith(".light.png");
    try {
      const panel = await saShow(c, n);
      await parkMouse(c);
      // `act` can return the clip, and the selectors of a cut-out with it
      const clip = (await act?.(c, panel)) ?? (await addinPanelRect(c, SA[n].window));
      return await capture(c, `Sample_${n}`, snapOut(clip), { away: () => parkMouse(c), keep: clip.keep });
    } finally {
      await untearMenu(c);
      if (!keep || light) await closeAddinWindow(c, SA[n].window);
    }
  },
});

// The chart of Sample 11 settled: its timer pushes a pair of random numbers every half second
// (Rnd, which the add-in never seeds: the same numbers each time the compiler starts). The
// chart's update is wrapped so that the update which makes its 30 places full is the last that
// draws; later pushes reach its data and not the canvas.
async function saSettleChart(c) {
  const state = () =>
    c.evaluate(`(() => {
  const ch = Chart.getChart(toolWindowsById.CPUMonitorWindowData.bodyElement.querySelector("canvas"));
  if (!ch) return "none";
  if (!ch.tbShotHooked) {
    ch.tbShotHooked = true;
    ch.tbShotUpdate = ch.update.bind(ch);
    ch.update = (...a) => {
      if (ch.tbShotFrozen) return;
      ch.tbShotUpdate(...a);
      if (ch.data.datasets[0].data.filter((v) => v !== null).length >= 30) {
        ch.tbShotFrozen = true;
        ch.tbShotSnap = ch.data.datasets.map((d) => d.data.slice());
      }
    };
  }
  return ch.tbShotFrozen ? "frozen" : "filling";
})()`);
  if (!(await waitFor(c, async () => (await state()) === "frozen", { timeout: 60000, interval: 100 }))) {
    throw new Error(`the CPU chart did not fill: ${await state()}`);
  }
  // drawn again from the data it froze with: a switch of theme clears the canvas, and the data
  // has gone on since
  await c.evaluate(`(() => {
  const ch = Chart.getChart(toolWindowsById.CPUMonitorWindowData.bodyElement.querySelector("canvas"));
  ch.data.datasets.forEach((d, i) => { d.data = ch.tbShotSnap[i].slice(); });
  ch.tbShotUpdate("none");
})()`);
  await frames(c);
}

// Sample `n`'s floating panel set to `width` by `height`, as gsShow sets Global Search's, where it is
// (its suggested size cuts off the line Sample 12 shows); returns its rectangle.
async function saResize(c, n, width, height) {
  await c.evaluate(`(() => {
  const p = toolWindowsById.${SA[n].window}.shadowDom.host.closest(".floatingPanel");
  Object.assign(p.style, { width: "${width}px", height: "${height}px" });
})()`);
  await notFlashing(c, SA[n].window);
  return addinPanelRect(c, SA[n].window);
}

// How many of sample `n`'s list rows in view are cut short, once its window's style sheets are
// in. A tool window's shadow root loads the IDE's styles.css through a <link>, which arrives
// after the add-in's rows now and then (one take in six or so under load), and the sample's
// icons have the IDE's class `icon`, whose 5 px margins that sheet sets. The listview measures
// each row as it is added and caps it at that height (max-height), and measures again only at
// another width, and only the rows it draws (createListView, main.js, BETA 1063): rows measured
// before the sheet came stay 10 px short, and the window shows three more of them (J-3471). A
// resize would measure the rows in view and leave the others' heights, and the scrollbar's
// thumb with them, as they were; the window opened again is the sample's own state.
async function saRowsShort(c, n) {
  const win = `toolWindowsById[${JSON.stringify(SA[n].window)}]`;
  const sheets = () =>
    c.evaluate(`[...${win}.shadowDom.querySelectorAll("link[rel=stylesheet]")].every((l) => l.sheet)`);
  if (!(await waitFor(c, sheets, { timeout: 10000, interval: 50 }))) {
    throw new Error(`the window of Sample ${n} never loaded its style sheets`);
  }
  return c.evaluate(`(() => {
  const b = ${win}.bodyElement, v = b.getBoundingClientRect();
  // a row is cut short when it is lower than its tallest child's margin box and its own padding
  // and border: scrollHeight does not count a flex item's margins
  const range = document.createRange();
  const need = (e) => {
    const s = getComputedStyle(e);
    const edge = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((t, k) => t + parseFloat(s[k]), 0);
    const kids = [...e.childNodes].map((k) => {
      if (k.nodeType === 1) {
        const ks = getComputedStyle(k);
        return k.getBoundingClientRect().height + parseFloat(ks.marginTop) + parseFloat(ks.marginBottom);
      }
      range.selectNodeContents(k);
      return range.getBoundingClientRect().height;
    });
    return edge + Math.max(0, ...kids);
  };
  return [...b.querySelectorAll(".listitem")].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.height > 0 && r.bottom > v.top && r.top < v.bottom && r.height < need(e) - 0.5;
  }).length;
})()`);
}

// Sample `n`'s window with its rows at their full height (saRowsShort): opened again by the
// add-in's button while they are not, at most three times.
async function saRowsMeasured(c, n) {
  for (let attempt = 1; ; attempt++) {
    const short = await saRowsShort(c, n);
    if (!short) return undefined;
    if (attempt === 3) throw new Error(`Sample ${n}'s window drew ${short} rows cut short in three tries`);
    say(
      c.shot.name,
      `Sample ${n}: ${short} rows measured before the IDE's styles.css came: the window is opened again`,
    );
    await closeAddinWindow(c, SA[n].window);
    await saShow(c, n);
    await parkMouse(c);
  }
}

// The text of sample `n`'s window once it has not changed for `ms`.
async function saTextStill(c, n, ms = 1500) {
  const text = () => c.evaluate(`toolWindowsById[${JSON.stringify(SA[n].window)}].bodyElement.innerText`);
  let last = null;
  let since = 0;
  const ok = await waitFor(
    c,
    async () => {
      const t = await text();
      if (t !== last) [last, since] = [t, Date.now()];
      return t.length > 0 && Date.now() - since >= ms;
    },
    { timeout: 30000, interval: 100 },
  );
  if (!ok) throw new Error(`the window of Sample ${n} never stopped changing`);
  return last;
}

// Sample 14: scrolled with the mouse wheel far into its 5 million items, and one clicked. Every row
// reads "[object Promise]" for now (WIP.SampleBugs.md), and the picture shows it, as the page's
// warning says (owner, 2026-12-16). The run's log says which text the rows have, so that the
// take which first shows the sample's own text is noticed, and the warning taken off the page.
// The window is torn off a few rows below the one clicked (owner, 2026-12-16): the rows are alike.
async function saVirtualList(c, panel) {
  const body = "toolWindowsById.WaynesVirtualListViewData.bodyElement";
  await saTextStill(c, 14);
  await c.send("Input.dispatchMouseEvent", {
    type: "mouseWheel",
    x: panel.x + panel.width / 2,
    y: panel.y + panel.height / 2,
    deltaX: 0,
    deltaY: 30000,
  });
  await sleep(500);
  await saTextStill(c, 14);
  // the fifth row in view. The marks of a selected row are in the HTML the sample answers with, so
  // rows that read [object Promise] have none, and the click is seen in the console instead.
  const rowInView = (i) =>
    c.evaluate(`(() => {
  const v = ${body}.getBoundingClientRect();
  const rows = [...${body}.querySelectorAll(".listitem")].map((e) => e.getBoundingClientRect())
    .filter((r) => r.height > 0 && r.y >= v.y && r.bottom <= v.bottom).sort((p, q) => p.y - q.y);
  const r = rows[${i}];
  return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
})()`);
  const at = await rowInView(4);
  if (!at) throw new Error("Sample 14 shows no item to click");
  const clicks = () =>
    c.evaluate(`(document.querySelector(".debugConsoleOuter")?.textContent.match(/ClickedItem: \\d+/g) ?? []).length`);
  const before = await clicks();
  await clickAt(c, at.x, at.y);
  if (!(await waitFor(c, async () => (await clicks()) > before, { timeout: 5000, interval: 100 }))) {
    throw new Error("Sample 14 was not told of the click: no new ClickedItem line in the console");
  }
  await parkMouse(c);
  const text = await saTextStill(c, 14);
  if (!text.includes("[object Promise]") && !(await c.evaluate(`!!${body}.querySelector(".selectedItem")`))) {
    throw new Error("Sample 14 marked no item as selected");
  }
  say(
    c.shot.name,
    text.includes("[object Promise]")
      ? "  the rows read [object Promise], as the page's warning says"
      : `  the rows no longer read [object Promise]: take the warning off the page; they read ${JSON.stringify(text.slice(0, 200))}`,
  );
  const torn = await rowInView(8);
  if (!torn) throw new Error("Sample 14 shows too few rows to tear its window");
  const { x, y, width } = await addinPanelRect(c, SA[14].window);
  const bottom = await tearBelow(c, { x0: x, x1: x + width, y: torn.y + 3 });
  // the panel is marked for the cut-out, an attribute that draws nothing
  await c.evaluate(
    `toolWindowsById.${SA[14].window}.shadowDom.host.closest(".floatingPanel").setAttribute("${PANEL_MARK}", "")`,
  );
  return { x, y, width, height: bottom - y, keep: [`[${PANEL_MARK}]`] };
}

// Sample 15: a search for "Click" in its own project and its packages.
async function saSearch(c) {
  const body = `toolWindowsById.${SA[15].window}.bodyElement`;
  if (!(await c.evaluate(`${body}.querySelector("#searchBarInsidePackages").checked`))) {
    await click(c, { toolWindow: SA[15].window, css: "#searchBarInsidePackages" });
  }
  if ((await c.evaluate(`${body}.querySelector("#searchBarInput").value`)) !== "Click") {
    await click(c, { toolWindow: SA[15].window, css: "#searchBarInput" });
    const focused = await waitFor(c, () => c.evaluate(`${body}.getRootNode().activeElement?.id === "searchBarInput"`), {
      timeout: 3000,
      interval: 50,
    });
    if (!focused) throw new Error("the search box did not take the focus");
    await typeText(c, "Click", { delay: 150 });
  }
  const typed = await c.evaluate(`${body}.querySelector("#searchBarInput").value`);
  if (typed !== "Click") throw new Error(`the search box holds ${JSON.stringify(typed)}`);
  await saTextStill(c, 15, 2000);
  await c.evaluate(`${body}.getRootNode().activeElement?.blur()`);
  await frames(c);
  say(c.shot.name, `  the window reads ${JSON.stringify((await saTextStill(c, 15, 500)).slice(0, 200))}`);
}

// Sample 16: the notes of the project's file as widgets in the editor, and the list of every
// note in the add-in's window, over the editor's lower right.
async function saTodos(c) {
  say(c.shot.name, `  the list reads ${JSON.stringify(await saTextStill(c, 16, 1000))}`);
  await openFile(c, SA_TODO_FILE);
  const widgets = () =>
    c.evaluate(`(() => {
  let n = 0;
  const walk = (root) => {
    n += root.querySelectorAll("#todoWidget").length;
    for (const e of root.querySelectorAll("*")) if (e.shadowRoot) walk(e.shadowRoot);
  };
  walk(document);
  return n;
})()`);
  const want = SA_TODO_ITEMS.filter((i) => i[1] === SA_TODO_FILE).length;
  if (!(await waitFor(c, async () => (await widgets()) === want, { timeout: 15000, interval: 100 }))) {
    throw new Error(`the editor shows ${await widgets()} TODO widgets, not ${want}`);
  }
  await saTextStill(c, 16, 1000);
  const ed = await rectOf(c, ".monaco-editor");
  if (!ed) throw new Error("no code editor");
  // the clip is the editor's top left at a size of its own, since the editor is a few pixels
  // wider in the Light theme (its scrollbar), and the window's corner is in the clip's
  const clip = { x: Math.round(ed.x), y: Math.round(ed.y), width: 870, height: 486 };
  const w = 520;
  const h = 270;
  await c.evaluate(`(() => {
  const p = toolWindowsById.WaynesTodoListWindowData.shadowDom.host.closest(".floatingPanel");
  Object.assign(p.style, { left: "${clip.x + clip.width - w - 24}px", top: "${clip.y + clip.height - h - 8}px", width: "${w}px", height: "${h}px" });
})()`);
  await notFlashing(c, SA[16].window);
  await parkMouse(c);
  return clip;
}

const sampleAddinShots = [
  sampleAddinShot(11, saSettleChart, { keep: true }),
  sampleAddinShot(12, (c) => saResize(c, 12, 640, 130)),
  sampleAddinShot(13, (c) => saRowsMeasured(c, 13)),
  sampleAddinShot(14, saVirtualList),
  sampleAddinShot(15, saSearch),
  sampleAddinShot(16, saTodos),
];

// ---- addins: the add-ins that ship with the IDE, the install's own DLLs (Samples 15 and 24 to
// 27, never built here) put into the lane's copy of the install, as an install has them in
// its addins folders, with the sample open and test/shots/addins staged onto it: two modules of
// prices for Diff Compare (modules, not text files: on BETA 1045 Select for compare on a .txt
// file shows "Unable to publish comparison: Automation error"). What the pictures need besides
// is written as the setup starts: a
// small binary file for the Hex Editor, an icon of three sizes for the ICO Designer (both
// binary, so not in the fixture), and a .tbdata file whose connection string reads a CSV file
// through the Jet text driver, which every Windows has for a 32-bit compiler. The CSV file is
// in a folder of the tool's own, ADDINS_DATA under PACKAGE_ROOT, so that the connection
// settings show SHOWN_ROOT and never the user's profile.
//
// Diff Compare's Select for compare offers the file to every IDE of the same Windows user
// through a named pipe, the user's own IDE included if one is open with the add-in, until the
// IDE that offered it closes: the offer names SampleProject and a price list, and changes
// nothing. The pictures never open Compare With, which lists the other IDEs' offers.

const ADDINS = path.join(REPO_ROOT, "test", "shots", "addins");
const ADDINS_IMAGE = (name) => `IDE/AddIns/Images/${name}.png`;
const ADDINS_DATA = path.join(PACKAGE_ROOT, "AddinData");
const SHIPPED_ADDINS = [
  "tbGlobalSearchAddIn1.dll",
  "tbHexEditorAddin.dll",
  "tbIcoDesignerAddIn.dll",
  "tbDiffCompareAddin.dll",
  "tbDataExplorerAddin.dll",
];
// The names the Add-Ins menu lists them by, once each has loaded.
const SHIPPED_NAMES = ["Hex Editor", "ICO Editor", "Diff Compare", "Data Explorer"];

// The products the Data Explorer shows, and schema.ini's types for them: InStock is a Yes/No
// column, which the grid shows as tick boxes.
const PRODUCTS = [
  ["Code", "Name", "Category", "Price", "InStock"],
  [101, "Widget, small", "Widgets", "4.75", 1],
  [102, "Widget, large", "Widgets", "7.25", 1],
  [103, "Bracket", "Fittings", "3.40", 0],
  [104, "Hinge", "Fittings", "2.80", 1],
  [105, "Spring", "Springs", "0.95", 1],
  [106, "Spring, heavy", "Springs", "1.60", 1],
  [107, "Washer", "Fittings", "0.15", 1],
  [108, "Bolt, M6", "Fixings", "0.40", 1],
  [109, "Bolt, M8", "Fixings", "0.55", 0],
  [110, "Nut, M6", "Fixings", "0.10", 1],
  [111, "Nut, M8", "Fixings", "0.12", 1],
  [112, "Gear wheel", "Gears", "12.90", 0],
];
const PRODUCTS_SCHEMA =
  "[Products.csv]\r\nFormat=CSVDelimited\r\nColNameHeader=True\r\nCol1=Code Long\r\n" +
  "Col2=Name Text Width 40\r\nCol3=Category Text Width 20\r\nCol4=Price Currency\r\nCol5=InStock Bit\r\n";
const productsCsv = () =>
  PRODUCTS.map((r) => r.map((v) => (/[,"]/.test(String(v)) ? `"${v}"` : v)).join(",")).join("\r\n") + "\r\n";

// Header.bin: a made-up file header of 176 bytes, a magic, a version, a count and a size, a
// name in UTF-16, and text, among bytes that are not text.
function headerBin() {
  const b = Buffer.alloc(176);
  Buffer.from("TBDATA01", "ascii").copy(b, 0);
  b.writeUInt16LE(3, 8);
  b.writeUInt16LE(12, 10);
  b.writeUInt32LE(0x00012c00, 12);
  Buffer.from("Widget, small\0", "utf16le").copy(b, 16);
  for (let i = 48; i < b.length; i++) b[i] = (i * 37 + 11) & 0xff;
  Buffer.from("Price list, 2026", "ascii").copy(b, 96);
  return b;
}

// Badge.ico: one 32-bit picture, with its mask, at each of 16, 32 and 48 pixels: a blue disc
// with a white ring and an orange centre, drawn at 4 by 4 samples a pixel.
function badgeIcon() {
  const sizes = [16, 32, 48];
  const colourAt = (u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5);
    if (r > 0.47) return null;
    if (r < 0.16) return [0xf2, 0x8c, 0x28];
    if (r > 0.27 && r < 0.35) return [0xff, 0xff, 0xff];
    const t = v;
    return [Math.round(0x2a + 0x20 * (1 - t)), Math.round(0x6c + 0x40 * (1 - t)), 0xd8];
  };
  const pictures = sizes.map((n) => {
    const xor = Buffer.alloc(n * n * 4);
    const stride = Math.ceil(n / 32) * 4;
    const and = Buffer.alloc(stride * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let [r, g, bl, a] = [0, 0, 0, 0];
        for (let sy = 0; sy < 4; sy++) {
          for (let sx = 0; sx < 4; sx++) {
            const c = colourAt((x + (sx + 0.5) / 4) / n, (y + (sy + 0.5) / 4) / n);
            if (!c) continue;
            r += c[0];
            g += c[1];
            bl += c[2];
            a++;
          }
        }
        // rows bottom up, BGRA, colour not premultiplied
        const p = ((n - 1 - y) * n + x) * 4;
        if (a) {
          xor[p] = Math.round(bl / a);
          xor[p + 1] = Math.round(g / a);
          xor[p + 2] = Math.round(r / a);
        }
        xor[p + 3] = Math.round((a / 16) * 255);
        if (!a) and[(n - 1 - y) * stride + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
    const dib = Buffer.alloc(40);
    dib.writeUInt32LE(40, 0);
    dib.writeInt32LE(n, 4);
    dib.writeInt32LE(n * 2, 8);
    dib.writeUInt16LE(1, 12);
    dib.writeUInt16LE(32, 14);
    dib.writeUInt32LE(xor.length + and.length, 20);
    return { n, data: Buffer.concat([dib, xor, and]) };
  });
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pictures.length, 4);
  let offset = head.length;
  pictures.forEach(({ n, data }, i) => {
    const e = 6 + 16 * i;
    head[e] = n;
    head[e + 1] = n;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(data.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pictures.map((p) => p.data)]);
}

async function startAddins(run) {
  const { lane } = run;
  run.step = "open";
  for (const dll of SHIPPED_ADDINS) lane.placeAddin(path.join(path.dirname(ide), "addins", "win32", dll));
  say(run.name, `opening ${path.relative(REPO_ROOT, SAMPLE)} with ${path.relative(REPO_ROOT, ADDINS)}`);
  const src = stageSample(run);
  cpSync(ADDINS, src, { recursive: true });
  const data = path.join(src, "Sources", "Data");
  mkdirSync(data, { recursive: true });
  writeFileSync(path.join(data, "Header.bin"), headerBin());
  writeFileSync(path.join(src, "Resources", "ICON", "Badge.ico"), badgeIcon());
  mkdirSync(ADDINS_DATA, { recursive: true });
  writeFileSync(path.join(ADDINS_DATA, "Products.csv"), productsCsv());
  writeFileSync(path.join(ADDINS_DATA, "schema.ini"), PRODUCTS_SCHEMA);
  const connection = `Provider=Microsoft.Jet.OLEDB.4.0;Data Source=${ADDINS_DATA};Extended Properties="text;HDR=Yes;FMT=Delimited"`;
  writeFileSync(
    path.join(data, "Products.tbdata"),
    `${JSON.stringify({ connection, source: "SELECT * FROM [Products.csv]", timeoutSeconds: 60 }, null, 2)}\n`,
  );
  return lane.open(src);
}

// Every shipped add-in loaded: Global Search's button, and the others in the Add-Ins menu's list.
async function prepareAddins(run) {
  const { c } = run;
  await globalSearchLoaded(c);
  const loaded = await waitFor(
    c,
    async () => {
      const names = (await loadedAddins(c)).map((a) => a.name);
      return SHIPPED_NAMES.every((n) => names.includes(n));
    },
    { timeout: 30000, interval: 250 },
  );
  if (!loaded) throw new Error(`not every shipped add-in loaded: ${JSON.stringify(await loadedAddins(c))}`);
  return prepareSample(run);
}

const ADDIN_FILE = (rest) => SAMPLE_FILE(rest);
// The designer showing: its container's shadow root, as `root` in `js`.
const inDesigner = (c, js) =>
  c.evaluate(`(() => {
  const host = [...document.querySelectorAll(".testDesignerContainer")].find((e) => e.getBoundingClientRect().width);
  const root = host && host.shadowRoot;
  if (!root) return null;
  return (${js})(root);
})()`);
const designerBox = `(e) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null; }`;
// A rectangle of an element in the designer's shadow root, by selector.
const designerRect = (c, sel) =>
  inDesigner(c, `(root) => (${designerBox})(root.querySelector(${JSON.stringify(sel)}))`);

// The designer and the editor's tab strip above it.
async function designerWithTabs(c) {
  const d = await c.evaluate(`(() => {
  const host = [...document.querySelectorAll(".testDesignerContainer")].find((e) => e.getBoundingClientRect().width);
  const tab = [...document.querySelectorAll(".tabItem")].find((t) => t.getBoundingClientRect().width);
  if (!host || !tab) return null;
  const h = host.getBoundingClientRect();
  const strip = tab.parentElement.getBoundingClientRect();
  return { x: h.x, y: strip.y, width: h.width, height: h.bottom - strip.y };
})()`);
  if (!d) throw new Error("no designer is showing");
  return d;
}

// Opens a file of the project as a double-click in the Project Explorer does, and waits for its
// designer to say it is ready (`ready`, a function of the shadow root).
async function openInDesigner(c, rest, ready, what) {
  const r = await c.evaluate(`(() => {
  const n = fs.tree.resolvePath("twinbasic:" + ${JSON.stringify(ADDIN_FILE(rest))});
  if (!n) return "missing";
  openEditors.openFile(n, false, false, false);
  return "ok";
})()`);
  if (r !== "ok") throw new Error(`the project has no file ${rest}`);
  if (!(await waitFor(c, () => inDesigner(c, ready), { timeout: 30000, interval: 200 }))) {
    const shown = await inDesigner(c, `(root) => (${DEEP_TEXT})(root).replace(/\\s+/g, " ").slice(0, 400)`);
    throw new Error(`${rest} opened in no ${what}; the designer shows: ${JSON.stringify(shown)}`);
  }
  await quiet(c);
  await frames(c);
}

// A real click with Shift held.
async function shiftClickAt(c, x, y) {
  await c.send("Input.dispatchKeyEvent", {
    type: "rawKeyDown",
    key: "Shift",
    code: "ShiftLeft",
    windowsVirtualKeyCode: 16,
    modifiers: 8,
  });
  await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, modifiers: 8 });
  for (const type of ["mousePressed", "mouseReleased"]) {
    await c.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, modifiers: 8 });
  }
  await c.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16 });
}

const HEX_READY = `(root) => !!root.querySelector("#hex-byte-0")`;
const hexByte = (c, i) => designerRect(c, `#hex-byte-${i}`);
const hexStatus = (c) =>
  inDesigner(c, `(root) => root.querySelector("#hex-status, .hex-status")?.textContent ?? root.textContent`);

const ICO_READY = `(root) => /Imported ICO/.test(root.textContent)`;
// The text of a shadow root and of every shadow root inside it.
const DEEP_TEXT = `(root) => { let t = ""; const walk = (r) => { t += r.textContent + "\\n"; for (const e of r.querySelectorAll("*")) if (e.shadowRoot) walk(e.shadowRoot); }; walk(root); return t; }`;
// The grid draws its rows on a canvas: the bar at the bottom says they are read, and a frame or
// two later they are drawn.
const DATA_READY = `(root) => /of 12 records/.test((${DEEP_TEXT})(root))`;

// The grid's canvases, in the designer and the shadow roots inside it, drawn the same at three
// readings in a row, 200 ms apart: the grid goes on drawing rows for a while after the bar says
// they are read, and a capture taken meanwhile never settles.
async function gridStill(c) {
  const drawn = () =>
    inDesigner(
      c,
      `(root) => { const out = []; const walk = (r) => { for (const e of r.querySelectorAll("*")) { if (e.tagName === "CANVAS" && e.width) out.push(e.toDataURL()); if (e.shadowRoot) walk(e.shadowRoot); } }; walk(root); return out.join("|"); }`,
    );
  let last = await drawn();
  let same = 0;
  const still = await waitFor(
    c,
    async () => {
      const now = await drawn();
      same = now && now === last ? same + 1 : 0;
      last = now;
      return same >= 2;
    },
    { timeout: 20000, interval: 200 },
  );
  if (!still) throw new Error("the Data Explorer's grid kept drawing for 20 s");
}

// The Project Explorer with Sources and Pricing open, and a price list's right-click menu, the
// row selected first with a left click.
async function priceListMenu(c, file) {
  await peFolders(c, { Resources: false, Sources: true });
  await peOpen(c, "Pricing", true);
  await peSelect(c, file);
  await peRightClick(c, file);
}

// A real click on the item of the open menu whose text starts with `text`.
async function chooseMenuItem(c, text) {
  const it = (await menuItems(c)).find((i) => i.text.startsWith(text));
  if (!it)
    throw new Error(`the menu has no item "${text}": ${JSON.stringify((await menuItems(c)).map((i) => i.text))}`);
  await mouseMove(c, it.x + 20, it.y + it.height / 2);
  await frames(c);
  await clickAt(c, it.x + 20, it.y + it.height / 2);
}

// Prices2025.twin selected for compare, and the menu of Prices2026.twin open. A dialog the add-in
// shows (it says so when it cannot offer the file) fails the picture.
async function compareMenu(c) {
  await priceListMenu(c, "Prices2025.twin");
  await chooseMenuItem(c, "Select for compare");
  await sleep(500);
  const box = (await modals(c)).pop();
  if (box)
    throw new Error(
      `Select for compare showed a dialog: ${await c.evaluate(`${TOP_MODAL}?.innerText.replace(/\\s+/g, " ")`)}`,
    );
  await closeMenus(c);
  await priceListMenu(c, "Prices2026.twin");
  const has = await waitFor(
    c,
    async () => (await menuItems(c)).some((i) => i.text.startsWith("Compare with selected")),
    {
      timeout: 5000,
      interval: 100,
    },
  );
  if (!has)
    throw new Error(
      `the menu of Prices2026.twin has no Compare with selected: ${JSON.stringify((await menuItems(c)).map((i) => i.text))}`,
    );
}

// The Hex Editor's toolbar drop-downs (<select>) each laid out again, as wide as their widest
// option. The page now and then sizes the group drop-down before its last option, LongLong, has
// its text, and never again: 60 CSS px wide with all four options, against 76, and the buttons
// left of it 32 device px further right (seen in about one dark take in three, 2026-12-21; a
// HEX_PROBE that read the widths and options). Hidden and shown again, each takes the width of
// its options. Nothing is left changed: the style is put back as it was.
async function hexToolbarSized(c) {
  const widths = await inDesigner(
    c,
    `(root) => [...root.querySelectorAll(".hex-actions select")].map((e) => { const was = e.style.display; e.style.display = "none"; void e.offsetWidth; e.style.display = was; return e.getBoundingClientRect().width; })`,
  );
  if (!widths?.length || widths.some((w) => !w))
    throw new Error(`the Hex Editor's toolbar has no drop-downs: ${widths}`);
  await frames(c);
}

const addinsReset = async (c) => {
  await resetUi(c);
  await closeTabs(c, [], { discard: true });
};

const shippedAddinShots = [
  menuShot("AddIns_Menu", "Add-Ins", null, { setup: "addins", out: ADDINS_IMAGE("AddIns_Menu") }),
  {
    // Header.bin in the Hex Editor: the version at 08h typed over, 04 for 03, and the name in
    // UTF-16 selected
    out: ADDINS_IMAGE("HexEditor"),
    setup: "addins",
    async take({ c }) {
      await addinsReset(c);
      await openInDesigner(c, "Sources/Data/Header.bin", HEX_READY, "Hex Editor");
      const b8 = await hexByte(c, 8);
      if (!b8) throw new Error("the Hex Editor shows no byte 8");
      await clickAt(c, b8.x + 3, b8.y + b8.height / 2);
      await typeText(c, "04");
      if (
        !(await waitFor(c, () => inDesigner(c, `(root) => root.querySelector("#hex-byte-8")?.textContent === "04"`)))
      ) {
        throw new Error("typing 04 over byte 8 did not change it");
      }
      const from = await hexByte(c, 16);
      // a Shift+click selects up to the byte before the one clicked
      const to = await hexByte(c, 42);
      await clickAt(c, from.x + 3, from.y + from.height / 2);
      await shiftClickAt(c, to.x + to.width - 3, to.y + to.height / 2);
      if (!(await waitFor(c, async () => /Selected 26\b/.test(await hexStatus(c))))) {
        throw new Error(`the Hex Editor did not select 26 bytes: ${await hexStatus(c)}`);
      }
      await parkMouse(c);
      await hexToolbarSized(c);
      return capture(c, "HexEditor", snapOut(await designerWithTabs(c)), {});
    },
  },
  {
    // Badge.ico in the ICO Designer, the Pencil chosen in the TOOLBOX beside it
    out: ADDINS_IMAGE("IcoEditor"),
    setup: "addins",
    async take({ c }) {
      await addinsReset(c);
      await openInDesigner(c, "Resources/ICON/Badge.ico", ICO_READY, "ICO Designer");
      const toolbox = await dockedRect(c, "TOOLBOX");
      if (!toolbox) throw new Error("the TOOLBOX is not docked");
      const pencil = await c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "TOOLBOX");
  const p = h?.closest(".toolWindowContainer");
  const e = p && [...p.querySelectorAll("*")].find((e) => e.children.length === 0 && e.textContent.trim() === "Pencil");
  const r = e && e.getBoundingClientRect();
  return r && r.width ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);
      if (!pencil) throw new Error("the TOOLBOX shows no Pencil");
      await clickAt(c, pencil.x + pencil.width / 2, pencil.y + pencil.height / 2);
      if (!(await waitFor(c, () => inDesigner(c, `(root) => /Tool: Pencil/.test(root.textContent)`)))) {
        throw new Error("a click on the Pencil did not choose it");
      }
      await parkMouse(c);
      return capture(c, "IcoEditor", snapOut(union(toolbox, await designerWithTabs(c))), {});
    },
  },
  {
    // the right-click menu of Prices2026.twin once Prices2025.twin is selected for compare, as a
    // cut-out
    out: ADDINS_IMAGE("DiffCompare_Menu"),
    setup: "addins",
    async take({ c }) {
      await addinsReset(c);
      try {
        await compareMenu(c);
        await parkMouse(c);
        await frames(c);
        return await capture(c, "DiffCompare_Menu", snapOut(grow(await rectOf(c, "#contextMenu"), OUTLINE)), {
          keep: ["#contextMenu"],
        });
      } finally {
        await closeMenus(c);
      }
    },
  },
  {
    // the two price lists compared: Prices2025.twin on the left, Prices2026.twin on the right
    out: ADDINS_IMAGE("DiffCompare"),
    setup: "addins",
    async take({ c }) {
      await addinsReset(c);
      await compareMenu(c);
      await chooseMenuItem(c, "Compare with selected");
      const shown = await waitFor(
        c,
        async () => {
          const tab = (await editorTabs(c)).some(
            (t) => t.name.includes("Prices2025.twin") && t.name.includes("Prices2026.twin"),
          );
          // the side-by-side editor is in the designer's own children, beside its shadow root; it
          // draws a space as a no-break space, which \s matches
          const lines = await inDesigner(
            c,
            `(root) => [...root.host.querySelectorAll(".modified .view-line")].some((e) => /Spring,\\s+heavy/.test(e.textContent))`,
          );
          return tab && lines;
        },
        { timeout: 20000, interval: 200 },
      );
      if (!shown)
        throw new Error(
          `Compare with selected opened no comparison: ${JSON.stringify((await editorTabs(c)).map((t) => t.name))}`,
        );
      await sleep(500);
      await quiet(c);
      await parkMouse(c);
      return capture(c, "DiffCompare", snapOut(await designerWithTabs(c)), {});
    },
  },
  {
    // Products.tbdata: twelve products from a CSV file, read through the Jet text driver
    out: ADDINS_IMAGE("DataExplorer"),
    setup: "addins",
    async take({ c }) {
      await addinsReset(c);
      await openInDesigner(c, "Sources/Data/Products.tbdata", DATA_READY, "Data Explorer");
      await parkMouse(c);
      await gridStill(c);
      return capture(c, "DataExplorer", snapOut(await designerWithTabs(c)), {});
    },
  },
  {
    // the same file's connection settings, opened from the header's button
    out: ADDINS_IMAGE("DataExplorer_Settings"),
    setup: "addins",
    async take({ c }) {
      await addinsReset(c);
      await openInDesigner(c, "Sources/Data/Products.tbdata", DATA_READY, "Data Explorer");
      const b = await designerRect(c, "#DataExplorerSettings");
      if (!b) throw new Error("the Data Explorer has no settings button");
      await clickAt(c, b.x + b.width / 2, b.y + b.height / 2);
      const shown = await waitFor(
        c,
        () =>
          inDesigner(
            c,
            `(root) => { const p = root.querySelector("#DataExplorerSettingsPanel"); const t = root.querySelector("#DESettingsBody textarea, #DESettingsBody input"); return !!p && p.style.display !== "none" && !!t && /Jet/.test(t.value); }`,
          ),
        { timeout: 10000, interval: 100 },
      );
      if (!shown) throw new Error("the settings button showed no connection settings");
      await frames(c);
      await parkMouse(c);
      return capture(c, "DataExplorer_Settings", snapOut(await designerWithTabs(c)), {});
    },
  },
];

// ---------------------------------------------------------------- the table of shots

// Each shot is a picture: `out` its path under the output folder, `setup` the IDE
// it is taken in, `take(ctx)` which brings that IDE to the state it shows and
// returns the picture's bytes. Within a setup they run in the order here. `once`
// takes it in the dark pass only, and `window` says that it is of a program's
// window (its take returns {window: true}), which --list reports: a shot whose take
// and table disagree fails.
const helpShot = (name) => ({
  out: `IDE/AddIns/Images/Help_${name}.png`,
  setup: "help",
  take: (ctx) => ctx.help[name](),
});

const SHOTS = [
  ...[
    "Pane",
    "Hover",
    "Search",
    "Choices",
    "Description",
    "Settings",
    "Toolbar",
    "Window",
    "Find",
    "KeyEditor",
    "LayoutEditor",
    "LayoutHelp",
  ].map(helpShot),
  aboutShot,
  servicesShot,
  servicesTooltipShot,
  communityShot,
  limitedShot,
  unavailableShot,
  unavailableTooltipShot,
  splashShot,
  menuBarShot,
  menuShot("Menu_File", "File"),
  menuShot("Menu_Project", "Project"),
  menuShot("Menu_Format", "Format"),
  // the Debug menu while a program is paused, the Run menu while one runs
  menuShot("Menu_Debug", "Debug", null, { setup: "debugging", before: pausedForMenu, after: debugReset }),
  menuShot("Menu_Run", "Run", null, { setup: "debugging", before: runningForMenu, after: debugReset }),
  menuShot("Menu_Tools", "Tools"),
  menuShot("Menu_Add-Ins", "Add-Ins"),
  menuShot("Menu_Window", "Window"),
  menuShot("Menu_Help", "Help"),
  menuShot("Menu_Debug_DebuggerOptions", "Debug", "Debugger Options"),
  menuShot("Menu_Debug_DebuggerOptions_2", "Debug", "Debugger Options", { subOnly: true }),
  menuShot("Menu_Window_Theme", "Window", "Theme"),
  menuShot("Menu_Window_Language", "Window", "Language"),
  menuShot("Menu_Window_PanelLayouts", "Window", "Panel Layouts"),
  menuShot("Menu_Window_PanelFeatures", "Window", "Panel Features"),
  menuShot("Menu_Window_KeyboardShortcuts", "Window", "Keyboard Shortcuts"),
  ...dialogShots,
  // after the dialogs: the panels' pictures change the layout
  ...panelShots,
  ...sampleShots,
  ...settingsShots,
  ...glyphShots,
  ...globalSearchShots,
  ...sampleAddinShots,
  ...sample6Shots,
  ...designerShots,
  ...formShots,
  ...formsChapterShots,
  ...toolboxIconShots,
  ...projectsShots,
  ...buildingShots,
  ...startingShots,
  ...troubleshootingShots,
  ...customControlsShots,
  ...customControlsCodeShots,
  ...codeShots,
  ...sample9Shots,
  ...sampleIdeShots,
  sample9AccessShot,
  ...sample5ExcelShots,
  ...sample4AccessShots,
  ...sample3ExcelShots,
  featureMapShot,
  tourShot,
  ...codeChapterShots,
  ...debuggingShots,
  assertFailedShot,
  newProjectOptionsShot,
  ...programShots,
  ...flexGridShots,
  ...vbShots,
  ...commonCtlsShots,
  ...webView2Shots,
  ...cefShots,
  ...waynesShots,
  ...sampleProgramShots,
  ...xCalendarShots,
  ...vbccrShots,
  ...comDlgShots,
  ...tbIdeShots,
  ...shippedAddinShots,
  ...codeLensShots,
  memoryShot,
  packageBuildShot,
  fusionShot,
  ...packageServerShots,
  ...notIdeShots,
];

// --list: the table's pictures, as the screenshot review tool's page of every picture reads them.
if (values.list) {
  const listed = SHOTS.filter((s) => !only || THEMES.some((theme) => only.test(themedOut(s.out, theme))));
  const row = (s) => ({ out: s.out, setup: s.setup, once: !!s.once, window: !!s.window });
  // written at once: the process ends before an asynchronous write to a pipe would be done
  writeSync(1, `${JSON.stringify(listed.map(row))}\n`);
  process.exit(0);
}

// ---------------------------------------------------------------- the jobs

// The long setups, cut where a part can start from the IDE's first state: `from` the path
// of the part's first picture, `suffix` its job's name. A shot that shows state an earlier
// shot of its setup leaves (the layout behind 9eeffbcf, the Project Explorer's selection in
// packLicenceFiles) brings the IDE to it itself, so that it comes out the same in a part.
const PARTS = {
  "no-project": [
    { suffix: "-2", from: "IDE/Images/New_Project.png" },
    { suffix: "-3", from: "IDE/Images/IDE.png" },
  ],
  sample: [
    { suffix: "-2", from: "IDE/Images/OpenEditors_1.png" },
    { suffix: "-3", from: "IDE/Images/PackagePublishing_1.png" },
  ],
  "code-chapter": [
    { suffix: "-2", from: "IDE/Code/Images/Combos.png" },
    { suffix: "-3", from: "IDE/Code/Images/Paste_As_Comment.png" },
  ],
  debugging: [
    { suffix: "-2", from: "IDE/Debugging/Images/Variables_Expanded.png" },
    { suffix: "-3", from: "IDE/Debugging/Images/CallStack_Frames.png" },
  ],
  customcontrols: [
    { suffix: "-2", from: "Tutorials/CustomControls/Images/ccMyFieldClass.png" },
    { suffix: "-3", from: "Tutorials/CustomControls/Images/ccCustomControlAttribute.png" },
  ],
};

// About how long each job takes, in seconds, for queuing the longest first. They also decide
// which IDEs run side by side, and that can move a few anti-aliased pixels: with sample
// started after no-project, Diagnostics came out with 34 pixels of one arrow's edge a grey
// level or two off, twice. Rerun twice after changing them. Under --drover they are each unit's
// expected time and set its wall limit. Measured 2026-12-13 on BETA 1052 with --svg and --jobs 6,
// under Drover (WIP.Screenshots.md, Jobs), rounded to 5 s; starting-boxes is from the full run of
// 2026-12-04, which it passed, and sample9-access, which did not run, is unchanged.
const JOB_SECONDS = {
  help: 335,
  project: 75,
  community: 25,
  splash: 30,
  sample: 125,
  "sample-2": 285,
  "sample-3": 230,
  settings: 390,
  "settings-symbols": 40,
  "settings-version": 35,
  "settings-webview2": 65,
  "settings-fusion": 25,
  glyphs: 150,
  "global-search": 155,
  "sample-addin-11": 30,
  "sample-addin-12": 15,
  "sample-addin-13": 15,
  "sample-addin-14": 15,
  "sample-addin-15": 85,
  "sample-addin-16": 75,
  sample6: 25,
  designer: 140,
  forms: 155,
  "forms-chapter": 470,
  "toolbox-icons": 415,
  projects: 265,
  "projects-refs": 40,
  "projects-start": 25,
  building: 140,
  "building-new": 35,
  "building-ax": 30,
  "building-hklm": 90,
  "building-llvm": 25,
  "building-pkg": 120,
  "starting-first-run": 60,
  starting: 105,
  "starting-new": 125,
  "starting-boxes": 25,
  troubleshooting: 205,
  "troubleshooting-box": 10,
  customcontrols: 180,
  "customcontrols-2": 200,
  "customcontrols-3": 75,
  code: 110,
  sample9: 15,
  "sample9-access": 90,
  "sample5-excel": 45,
  "sample4-access": 35,
  "sample3-excel": 60,
  sample2: 40,
  sample3: 15,
  sample4: 55,
  sample5: 70,
  sample7: 35,
  sample18: 65,
  sample21: 15,
  sample23: 65,
  featuremap: 50,
  tour: 25,
  "code-chapter": 220,
  "code-chapter-2": 95,
  "code-chapter-3": 205,
  debugging: 255,
  assert: 50,
  "debugging-2": 130,
  "debugging-3": 125,
  "no-project": 205,
  "no-project-2": 425,
  "no-project-3": 305,
  programs: 120,
  vbflexgrid: 85,
  vb: 245,
  commonctls: 55,
  webview2: 20,
  cef: 15,
  waynes: 210,
  "smp-0": 30,
  "smp-1": 10,
  "smp-1a": 100,
  "smp-1b": 190,
  "smp-2": 30,
  "smp-6": 30,
  "smp-8": 25,
  "smp-17": 10,
  "smp-19": 45,
  "smp-20": 30,
  "smp-22": 15,
  xcalendar: 35,
  vbccr: 340,
  dialogs: 70,
  tbide: 110,
  "tbide-sample10": 25,
  addins: 115,
  codelens: 40,
  memory: 25,
  package: 20,
  fusion: 25,
  "package-server": 295,
  "settings-linked": 25,
  "package-check": 15,
  import: 65,
  webpage: 15,
  web: 40,
};

// ---------------------------------------------------------------- run

// --only selects a shot by its dark picture's path or its light one's, and a shot is taken in both.
const selected = SHOTS.filter((s) => !only || THEMES.some((theme) => only.test(themedOut(s.out, theme))));
const wanted = Object.keys(SETUPS).filter((name) => selected.some((s) => s.setup === name));
if (!selected.length) die(2, `no picture's path matches ${values.only}`);

// The pictures as the revision has them (--against, HEAD by default), each capture's first
// reference, read in one git process for every selected picture in both themes. With the
// default, an output folder outside git has none, and a capture is compared with the file only.
let revision = null;
if (!values.againstDisk) {
  try {
    revision = openRevision(outRoot, AGAINST);
    revision.read(selected.flatMap((s) => THEMES.map((theme) => themedOut(s.out, theme))));
    console.log(`each capture is compared with ${AGAINST} (${revision.short}) first, then with its file`);
  } catch (e) {
    if (values.against !== undefined) die(2, e.message);
    revision = null;
    console.log(`each capture is compared with its file only: ${e.message}`);
  }
}
if (wanted.includes("help") && !existsSync(path.join(SITE, "tB", "symbols.json"))) {
  die(2, `no built site in ${SITE}: run build.bat first`);
}

// A job is one IDE: a setup started for some of its shots, in the table's order. With
// --jobs 1 every setup is one job. With more, a setup that has PARTS is cut into one job
// per part, so that the long ones do not decide how long the run takes.
function planJobs() {
  const jobs = [];
  for (const name of wanted) {
    const parts = jobCount > 1 ? (PARTS[name] ?? []) : [];
    let part = { suffix: "" };
    const byPart = new Map([[part, []]]);
    for (const shot of SHOTS.filter((s) => s.setup === name)) {
      const next = parts.find((p) => p.from === shot.out);
      if (next) byPart.set((part = next), []);
      if (selected.includes(shot)) byPart.get(part).push(shot);
    }
    for (const [p, shots] of byPart) {
      if (!shots.length) continue;
      jobs.push({
        name: name + p.suffix,
        setup: name,
        shots,
        weight: JOB_SECONDS[name + p.suffix] ?? shots.length * 10,
      });
    }
  }
  const all = shareIde ? shareJobs(jobs) : jobs;
  // the longest first, so that the last to start is a short one; one at a time, in the
  // table's order
  return jobCount > 1 ? all.sort((a, b) => b.weight - a.weight) : all;
}

// Why a setup of SHARED cannot share an IDE after all, or null: the table changed under it.
function sharedRefusal(name) {
  const s = SETUPS[name];
  if (!s) return "is no setup";
  for (const key of ["closing", "end", "port", "noPage"]) if (s[key]) return `has \`${key}\``;
  if (PORT_ONLY.has(name)) return "reaches a page other than the IDE's own";
  if (STATUS_BAR_FREE.has(name)) return "leaves the status bar as the IDE draws it, which every IDE's start decides";
  if (ADDIN_SETTINGS[name]) return "empties an add-in's saved settings";
  if (OFFICE_SETUPS.has(name)) return "hosts a sample in Office";
  return null;
}

// --share-ide: the jobs of the setups that can share an IDE, whole setups only, packed in the
// table's order into groups expected to take at most SHARE_SECONDS. A group of two or more is one
// job of `members`, named for them; one alone stays the job it was.
function shareJobs(jobs) {
  const out = [];
  let group = null;
  for (const job of jobs) {
    const whole = job.name === job.setup && !(jobCount > 1 && PARTS[job.setup]);
    if (!whole || !SHARED.has(job.setup)) {
      out.push(job);
      continue;
    }
    if (!group || group.weight + job.weight > SHARE_SECONDS) {
      group = { members: [], weight: 0 };
      out.push(group);
    }
    group.members.push(job);
    group.weight += job.weight;
  }
  return out.map((j) => {
    if (!j.members) return j;
    if (j.members.length === 1) return j.members[0];
    return {
      ...j,
      name: j.members.map((m) => m.name).join("+"),
      shots: j.members.flatMap((m) => m.shots),
    };
  });
}

// The SaveSetting application names of the add-ins a setup loads. What they have saved is
// the user's (an installed copy of the add-in reads the same key): such a setup starts from none,
// and puts it back when its IDE has ended. The keys are the machine's, not the run's, so one
// setup at a time has them: in this run by a turn (takeSettings), and against other runs and the
// add-in tests by SETTINGS_RESOURCE, which its unit asks Warden for.
const ADDIN_SETTINGS = {
  help: SETTINGS,
  "global-search": GS_SETTINGS,
  designer: GS_SETTINGS,
  addins: GS_SETTINGS,
  "projects-addins": GS_SETTINGS,
  "sample-addin-15": GS_SETTINGS,
};
// The setups that host a sample in Office, and building-ax, which registers a class as they do
// (OFFICE_HOST, below).
const OFFICE_SETUPS = new Set(["sample9-access", "sample5-excel", "sample4-access", "sample3-excel", "building-ax"]);
// What --share-ide needs of the table, checked before anything starts.
if (shareIde) {
  for (const name of SHARED) {
    const why = sharedRefusal(name);
    if (why) die(2, `--share-ide: the setup ${name} ${why}, so it cannot share an IDE: take it out of SHARED`);
  }
}
const jobs = planJobs();
// A job's own jobs: a group's members, or the job itself.
const membersOf = (job) => job.members ?? [job];

// The pictures a job takes in each theme: a `once` shot in the dark pass only.
const passes = (job) => THEMES.map((theme) => [theme, theme === "dark" ? job.shots : job.shots.filter((s) => !s.once)]);
if (stageRoot) console.log(`staging every picture in ${stageRoot}: nothing is written under ${outRoot}`);
event("run", {
  tool: "shoot_docs",
  build: BUILD,
  against: revision ? revision.short : null,
  svg: values.svg,
  stage: stageRoot,
  // a group's members, each as it would be a job of its own: its events are under its own name
  jobs: jobs.flatMap(membersOf).map((job) => ({
    name: job.name,
    setup: job.setup,
    pictures: passes(job).flatMap(([theme, shots]) => shots.map((s) => themedOut(s.out, theme))),
  })),
});

// --events: a line "stop" on stdin stops the run (lib/record-lines.mjs). No further picture
// is taken and no further job started; each job's IDE ends as at the run's normal end.
let stopping = false;
// Under Drover stdin is Droverish's: Drover stops a job itself, and a unit it cuts short is told
// by its signal (runJob).
if (values.events && !droverServe)
  onStop(process.stdin, () => {
    stopping = true;
    console.log("stopping: no further picture is taken");
    event("stopping");
  });
// A picture a stopped run does not take.
const notTaken = (name, out, theme) => {
  count(theme, "not taken: the run was stopped");
  event("skipped", { job: name, out });
};

// The run's folder is named for this process, so that runs at once never share one; each job
// takes its slot from tbbroker as it starts (runJob). A folder an earlier run left, whose
// process has ended, goes.
const runs = path.join(tmpdir(), "tbshoot-docs");
for (const name of existsSync(runs) ? readdirSync(runs) : []) {
  if (!/^\d+$/.test(name) || alive(Number(name))) continue;
  try {
    removeTree(path.join(runs, name));
  } catch {
    // still in use: a later run tries again
  }
}
const root = RUN_ROOT;
mkdirSync(root, { recursive: true });
// What a killed run left is put back before this run records anything (lib/shot-journal.mjs):
// recorded first, a killed run's add-in settings would be taken for the user's and put back at
// this run's end, and its folders for ones that were there before this run.
recoverKilled();
const journal = openJournal();
const tidy = startTidy({ prefixes: [root, PACKAGE_ROOT] });
if (!tidy) die(2, "could not record the registry, so it could not be put back afterwards");
// A program's window draws in the session's system colours, and a program can set those without
// saving them: the menu highlight of Preview_Window was 51,153,255 for days while the profile said
// 0,120,215, until Windows loaded the saved ones again on a wake (the owner, 2026-12-21: put the
// defaults back). The colours the profile has saved are set again for the session, and said.
try {
  const colours = await sessionColors({ putBack: true });
  for (const d of colours.differed) {
    console.log(
      `the system colour ${d.name} was ${d.now.join(",")} in this session: put back to the saved ${d.saved.join(",")}`,
    );
  }
} catch (e) {
  die(2, `${e.message}, so a program's window could be drawn in colours the profile does not have`);
}
// ADDIN_SETTINGS (above) names the add-ins' saved settings.
const savedApps = [...new Set(wanted.filter((name) => ADDIN_SETTINGS[name]).map((name) => ADDIN_SETTINGS[name]))];
let settingsHeld = null; // what the setup that has the turn put by: { app, keys, before, entry }
let settingsTurn = Promise.resolve();
const settingsProblems = [];
/** Takes the turn and empties what the add-in `app` has saved; returns what ends the turn. */
async function takeSettings(app) {
  const previous = settingsTurn;
  let release;
  settingsTurn = new Promise((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    const keys = [settingsKey(app)];
    const before = snapshotKeys(keys);
    // in the journal before they are emptied, so that a killed run's are put back by the next
    settingsHeld = { app, keys, before, entry: journal.note({ kind: "settings", snapshot: before }) };
    deleteSettings([app]);
  } catch (e) {
    release();
    throw e;
  }
  return () => {
    try {
      restoreSettings();
    } catch (e) {
      settingsProblems.push(`the ${app} settings could not be put back: ${e.message}`);
    }
    release();
  };
}

// The folder the setups keep their projects, builds and packages in, removed at the end. It is in
// the journal first, so that a killed run's goes too; one of this name is a dead process's.
const packageRootEntry = journal.note({ kind: "remove", path: PACKAGE_ROOT });
rmSync(PACKAGE_ROOT, { recursive: true, force: true });
function removePackageRoot() {
  rmSync(PACKAGE_ROOT, { recursive: true, force: true });
  journal.done(packageRootEntry);
}

const running = new Set(); // the jobs with an IDE open: { lane, server }

// What the setup that has the turn emptied, put back. When that fails, its entry stays in the
// journal with what the keys hold now, so that the next run can put them back.
function restoreSettings() {
  if (!settingsHeld) return;
  const { keys, before, entry } = settingsHeld;
  settingsHeld = null;
  try {
    restoreKeys(before);
    journal.done(entry);
  } catch (e) {
    try {
      journal.update(entry, { left: snapshotKeys(keys) });
    } catch (e2) {
      complain("journal", `what the add-ins' settings hold now could not be recorded: ${e2.message}`);
    }
    throw e;
  }
}

exitOnCrash(() => {
  console.error("putting the registry back after the crash");
  for (const run of running) if (run.lane.run) shutdownIde(run.lane.run);
  finishTidy(tidy);
  restoreSettings();
  removePackageRoot();
  journal.close();
});

// How many pictures of each theme came out in each state, for the run's last lines.
const tally = { dark: {}, light: {} };
const count = (theme, state) => {
  tally[theme][state] = (tally[theme][state] ?? 0) + 1;
};
// Writes a picture when its bytes differ from the file's; says which. `out` is the dark
// picture's path. What becomes of it is decidePicture's (lib/shot-policy.mjs): a light picture
// is compared with the dark one (`dark`, this run's, or the file's), and one with the same
// pixels, but for a capture's noise (`nearly`), is not kept, and a light file there already is
// removed, since the page shows X.png in both themes then; one more than SIZE_SLACK off its
// size fails. A picture within a capture's noise of the revision's (--against) leaves the file
// as the revision has it, with its SVG (pictureFate, lib/shot-revision.mjs); one within a
// capture's noise of its file is not written either. The picture's entry in the manifest
// can change the noise rule, and a review's decision about these bytes takes its place. The
// verdict is written by applyPicture (lib/shot-apply.mjs), and the manifest records the
// build of a capture written; with --stage nothing is written but the stage (reportPicture),
// and the lines say what was decided. Returns {kept, holds}: `kept` whether the picture was
// written, "restored" for one put back as the revision has it, or null for a light picture
// that is the dark one; `holds` the bytes the file holds once the verdict is applied.
function keep(name, out, png, theme, dark, scale = SCALE, carets = null) {
  const themed = themedOut(out, theme);
  const file = path.join(outRoot, themed);
  // judged as a program window's capture is: its title text and its caret left out (entryAtScale,
  // entryWithCarets); the verdict carries the carets for a review's judging again
  const entry = entryWithCarets(entryAtScale(entryOf(themed), scale), carets);
  // The picture as the revision has it comes first (--against): a capture within a capture's
  // noise of it puts the file back as the revision has it, so that a picture does not drift
  // from the repository's over several runs, each within noise of the file before it.
  const was = existsSync(file) ? readFileSync(file) : null;
  const atRevision = revision ? revision.bytes(themed) : null;
  const fate = decidePicture({
    png,
    theme,
    dark,
    revision: atRevision,
    disk: was,
    near: nearly,
    entry,
  });
  const review =
    fate.by === "decision"
      ? "; as a review decided"
      : fate.earlier
        ? `; a review decided "${fate.earlier}" about another capture, and this one is judged by the rule`
        : "";
  const { w, h } = fate.size;
  if (fate.state === "too-far") {
    writeDiff(name, themed, dark, png, {
      suffix: ".size",
      labels: { before: "DARK", after: "LIGHT" },
    });
    throw new Error(
      `the light picture is ${w}x${h} px and the dark one ${fate.dark.w}x${fate.dark.h} px: more than the theme's layout moves`,
    );
  }
  // the picture the capture was judged against, which its regions of change are measured on
  const reference = { revision: atRevision, disk: was, dark }[fate.against] ?? null;
  const dryRun = !!stageRoot;
  let other = "";
  if (fate.dark) {
    count(theme, "of another size than the dark picture");
    other = `; the dark picture is ${fate.dark.w}x${fate.dark.h} px`;
  }
  if (fate.state === "dark") {
    // its SVG and bundle go with it
    const { removed } = applyPicture(outRoot, themed, fate, revision, { dryRun, svg: values.svg, bundlesRoot });
    if (removed) recordBuild(themed, null);
    count(theme, "the same as the dark picture");
    say(
      name,
      `${themed}: the dark picture's pixels, but for a capture's noise: ${removed ? "removed" : "not written"}${review}`,
    );
    reportPicture(name, themed, png, fate, reference, [], null, { scale, entry, carets });
    return { kept: null, holds: null };
  }
  // a run now and then settles on the other version of a capture's noise for every
  // capture of a state (WIP.Screenshots.md, Capture): the file then stays as it is
  const STATES = {
    new: "new",
    updated: "updated",
    unchanged: "unchanged",
    noise: "unchanged but for a capture's noise",
    restored: `restored as ${AGAINST} has it`,
  };
  const state = STATES[fate.state];
  const diffs = [];
  if (fate.state === "noise") diffs.push(writeDiff(name, themed, was ?? atRevision, png, { suffix: ".noise" }));
  if (fate.state === "updated") diffs.push(writeDiff(name, themed, was, png));
  if (fate.state === "restored" && was)
    diffs.push(
      writeDiff(name, themed, was, atRevision, {
        suffix: ".restored",
        labels: { before: "FILE", after: AGAINST.toUpperCase() },
      }),
    );
  // A picture put back as the revision has it takes the revision's SVG with it, or loses its
  // SVG when the revision has none, so that the pair stays matched.
  const applied = applyPicture(outRoot, themed, fate, revision, { dryRun });
  if (fate.state === "new" || fate.state === "updated") recordBuild(themed, BUILD, scale);
  if (!dryRun && theme === "dark" && (fate.state === "new" || fate.state === "updated" || fate.state === "restored"))
    resized.add(themed);
  count(theme, state);
  say(
    name,
    `${themed}: ${state} (${w}x${h} px, ${png.length} bytes; shown at {:width="${Math.round(w / scale)}" height="${Math.round(h / scale)}"}${other}${review})`,
  );
  reportPicture(name, themed, png, fate, reference, diffs.filter(Boolean), applied.svg, { scale, entry, carets });
  const holds = fate.write ?? was;
  if (fate.state === "restored") {
    const text = {
      keep: `as ${AGAINST} has it`,
      write: `restored as ${AGAINST} has it`,
      remove: `removed, as ${AGAINST} has none`,
    };
    const { fate: svg, atRevision: svgAtRevision } = applied.svg;
    if (svg !== "keep" || svgAtRevision) say(name, `${svgOf(themed)}: ${text[svg]}`);
    return { kept: "restored", holds };
  }
  return { kept: fate.write !== null, holds };
}

// With --stage or --events, the verdict on the capture `png` of the picture `themed`
// (decidePicture's `fate`): its regions of change against `reference`, the picture it was
// judged against, and why it needs a look (reviewPicture, lib/shot-queue.mjs); with --stage
// the capture and its strength map are staged and the verdict written (lib/shot-stage.mjs).
// `diffs` names the difference pictures written, and `restoredSvg` is what becomes of the SVG
// of a picture put back as the revision has it (restorePictures); `scale` the capture's, which
// the review tool records with the build; `entry` the one it was judged with (keep's), and
// `carets` where a program window's caret was in it, which the verdict carries.
function reportPicture(
  name,
  themed,
  png,
  fate,
  reference,
  diffs,
  restoredSvg = null,
  { scale = SCALE, entry = entryOf(themed), carets = null } = {},
) {
  if (!stageRoot && !values.events) return;
  const review = reviewPicture(fate, png, reference, entry);
  const files = stageRoot ? stageCapture(stageRoot, themed, png, review.strength) : null;
  const part = {
    ...pngVerdict({ decision: fate, review, build: BUILD, scale, carets, diffs, staged: files }),
    restoredSvg,
  };
  if (stageRoot) writeVerdict(stageRoot, themed, "png", part);
  event("picture", { job: name, out: themed, ...part });
}

// The manifest's record of the build a picture's file was taken on: `build` for a capture
// written, null for a file removed. A picture whose file stays (unchanged, noise, restored)
// keeps the build it has. Saved at once: the jobs share the manifest, and keep is synchronous.
// With --stage the verdict carries the build, and the review tool records it. `scale` is the
// capture's (keep's), which the manifest records when it is not SCALE.
function recordBuild(out, build, scale = undefined) {
  if (!manifest || stageRoot) return;
  if (build === null) manifest.clearBuild(out);
  else manifest.setBuild(out, build, scale);
  manifest.save();
}

// The dark pictures this run wrote under docs/, or put back as the revision has them: the pages
// that show them are given their sizes at the run's end (syncPageSizes). With --stage the review
// tool does it as it applies each verdict.
const resized = new Set();

// Sets the declared size of every reference to the pictures `outs` from their files and their
// scales (lib/shot-sizes.mjs), and says which pages changed. Only for the pictures under docs/,
// whose pages are there too (the manifest is read only then).
function syncPageSizes(outs, { dryRun = false } = {}) {
  if (!manifest || !outs.length) return;
  for (const { page, outs: shown } of syncSizes(outRoot, outs, entryOf, { dryRun }))
    console.log(`${page}: the size of ${shown.join(", ")} ${dryRun ? "would be set" : "set"} from its pixels`);
}

// A `once` picture has no light file: one left from before is removed, and its SVG. With
// --stage it is left, and the verdict "once" says it goes.
function dropLight(name, out) {
  const light = themedOut(out, "light");
  if (!dropPicture(outRoot, light, bundlesRoot, { dryRun: !!stageRoot })) return;
  recordBuild(light, null);
  say(name, `${light}: removed (the picture is taken once, in no theme)`);
  if (!stageRoot && !values.events) return;
  const decision = { state: "once", write: null, against: null, size: null, dark: null, by: "rule", earlier: null };
  const part = pngVerdict({ decision, review: null, build: null });
  if (stageRoot) writeVerdict(stageRoot, light, "png", part);
  event("picture", { job: name, out: light, ...part });
}

// With --svg: one headless browser for the whole run, which renders each SVG to
// compare it with its PNG; and a line per picture for the summary.
let svgBrowser = null;
const svgResults = [];

// Writes a picture's SVG beside its PNG when it is faithful to the PNG it was
// taken with (keep.mjs) and its bytes differ from the file's, refused when it
// holds the user name; an SVG that is not faithful is not written, and one
// written before is removed. Says how much of it differs from the PNG. The
// picture's bundle goes to the bundle cache whether or not its SVG is written,
// so that replay.mjs can draw it again once the converter draws it better. `holds` is
// the PNG the file holds once its verdict is applied, which the bundle names. `kept` is
// keep's: whether the PNG was written, "restored", or null for a light picture that is the
// dark one. With --stage the SVG, its strength map and its bundle go to the stage, whether or
// not it is faithful, and nothing else is written; an SVG that stays with its PNG, or goes
// with it, is judged and staged all the same, its verdict "unchanged", for the review tool,
// which writes it when a review takes the capture. `window` says the picture is of program
// windows (besideEachOther), of which no SVG is drawn: its verdict is marked so.
async function keepSvg(name, out, png, picture, kept, holds, window = false) {
  const svgOut = svgOf(out);
  const file = path.join(outRoot, svgOut);
  const dryRun = !!stageRoot;
  const report = (part) => {
    if (stageRoot) writeVerdict(stageRoot, out, "svg", part);
    event("svg", { job: name, out, ...part });
  };
  // The SVG of a picture whose PNG was not written stays as it is, with its bundle unless the
  // SVG drawn is the same, unless a review accepted this one or the cache's bundle cannot draw
  // it again (svgFollowsPng, lib/shot-policy.mjs); one whose PNG went back to
  // the revision's, or is the dark one's, went with it (keep).
  const byPng =
    kept === null ? "the light picture is the dark one" : kept === "restored" ? `its PNG is ${AGAINST}'s` : null;
  const svgOnDisk = existsSync(file);
  const accepted = !byPng && !!picture && svgDecision(entryOf(out), picture.svg, png) === true;
  const stale = !byPng && !!picture && !kept && svgOnDisk && !accepted ? cacheStale(out) : null;
  const follows = !byPng && svgFollowsPng({ written: kept, svgOnDisk, accepted, stale });
  if (stale)
    say(name, `${svgOut}: judged though its PNG stays (its cached bundle cannot draw it again: ${stale.retake})`);
  let staysWhy = null;
  // The baseline's SVG, which an SVG the same picture as it, to the pixel, goes back to
  // (keep.mjs's sameSvgAs); and what a run says of one found so.
  const baseText = revision?.bytes(svgOut)?.toString("utf8") ?? null;
  const reportSame = (same, fileText, judged = {}) => {
    const why = sameWhy(same, AGAINST);
    const state = same === "baseline" ? restoreSvg(outRoot, revision, svgOut, { dryRun }) : "unchanged";
    say(name, `${svgOut}: ${state} (${why})`);
    report(
      svgVerdict({
        ...judged,
        state,
        why,
        same:
          same === "baseline" ? { as: "baseline", baseline: revision.hash } : { as: "file", file: hashOf(fileText) },
      }),
    );
  };
  if (!follows && !byPng && svgOnDisk && baseText !== null) {
    // the file's SVG stays with its PNG, but when it is the baseline's picture its bytes go back
    const fileText = readFileSync(file, "utf8");
    svgBrowser ??= launchBrowser();
    if ((await sameSvgAs(await svgBrowser, { file: fileText, baseline: baseText })) === "baseline") {
      reportSame("baseline", fileText);
      return;
    }
  }
  if (!follows) {
    staysWhy = byPng ?? "its PNG is not written";
    // the same SVG as the file's: its bundle goes into the cache all the same (bundleFollowsSvg);
    // with --stage the review tool decides that, as it writes the cache
    const refresh =
      !byPng &&
      !stageRoot &&
      !!picture &&
      !!bundlesRoot &&
      bundleFollowsSvg({ svg: picture.svg, svgOnDisk: readFileSync(file, "utf8") });
    if (refresh) writeBundle(bundlesRoot, out, picture.bundle, holds ?? png, picture.misses);
    if (!byPng) say(name, `${svgOut}: unchanged, as its PNG is${refresh ? "; the same SVG, its bundle cached" : ""}`);
    if (!stageRoot || !picture) {
      report(svgVerdict({ state: "unchanged", why: staysWhy }));
      return;
    }
  }
  const drop = (why, judged = {}) => {
    const state = applySvg(outRoot, svgOut, null, { dryRun });
    say(name, `${svgOut}: ${state}, the PNG is kept (${why})`);
    report(svgVerdict({ state, why, ...judged }));
  };
  if (!picture) {
    // a picture of program windows is marked, for the review tool's group of them
    const why = window ? WINDOW_WHY : "its shot draws no SVG of it";
    const state = applySvg(outRoot, svgOut, null, { dryRun });
    say(name, `${svgOut}: ${state}, the PNG is kept (${why})`);
    report(svgVerdict({ state, why, window }));
    return;
  }
  const { svg, stats, misses, bundle } = picture;
  if (holdsUserName(svg, USER)) throw new Error(`the SVG of ${out} holds the Windows user name`);
  refuseRoot(svg, out, "the SVG");
  // The bundle names the PNG as the file holds it: a capture within the noise of the file
  // leaves the file as it was, and that file is what replay.mjs compares with.
  if (bundlesRoot) writeBundle(bundlesRoot, out, bundle, holds ?? png, misses);
  svgBrowser ??= launchBrowser();
  const entry = entryOf(out);
  const { diff, verdict, faithful, by, measures } = await judgeSvg(await svgBrowser, svg, png, stats, entry);
  const how = by === "decision" ? `; ${faithful ? "accepted" : "refused"} by a review` : "";
  // To see what went wrong, an SVG not written goes beside its difference map.
  const diffs =
    diffsRoot && !staysWhy ? Object.values(writeJudged(diffsRoot, out, diff, { svg: faithful ? null : svg })) : [];
  const judged = {
    verdict,
    review: stageRoot || values.events ? reviewSvg(verdict, diff.strength, entry) : null,
    stats: diff.stats,
    measures,
    diffs,
    staged: stageRoot ? stageSvg(stageRoot, out, svg, diff.strength) : null,
  };
  if (staysWhy) {
    // what stays with its PNG needs no look until a review takes the capture
    report(svgVerdict({ state: "unchanged", why: staysWhy, ...judged, review: { ...judged.review, look: null } }));
    return;
  }
  const bytes = Buffer.byteLength(svg);
  svgResults.push({ out: svgOut, bytes, png: png.length, faithful, ...diff.stats });
  if (!faithful) {
    drop(`${measures}${how}`, judged);
    return;
  }
  // the same picture as the baseline's SVG or the file's, to the pixel: those bytes stay
  const fileText = existsSync(file) ? readFileSync(file, "utf8") : null;
  const same = await sameSvgAs(await svgBrowser, { svg, file: fileText, baseline: baseText });
  if (same) {
    reportSame(same, fileText, judged);
    return;
  }
  const state = applySvg(outRoot, svgOut, svg, { dryRun });
  say(
    name,
    `${svgOut}: ${state} (${(bytes / 1024).toFixed(0)} KB against the PNG's ${(png.length / 1024).toFixed(0)} KB; ${measures}${how})`,
  );
  report(svgVerdict({ state, ...judged }));
}

// Why the cache's bundle of `out` cannot draw the picture again (redraw.mjs's staleBundle), or
// null; a bundle that cannot be read cannot either. The cache itself, with --stage too.
function cacheStale(out) {
  try {
    return staleBundle({ bundlesRoot: bundleCache, docsRoot: outRoot, out });
  } catch (e) {
    return { retake: `its bundle cannot be read: ${e.message}` };
  }
}

// Ends a job's IDE and what it served.
async function endRun(run) {
  running.delete(run);
  try {
    await run.lane.close();
  } catch (e) {
    complain(run.name, e.message);
  }
  run.server?.close();
  for (const slot of [run.slot, ...run.more]) await slot.release();
}

// The History's entries are objects of the page: those a setup was prepared with are kept on
// the page, and the entries added since are removed as the page's own truncateHistoryBeforeAddition
// removes one (main.js BETA 1063): its bookmark, its row, and the entry.
const HISTORY_KEEP_JS = `typeof editorHistoryLinks === "undefined" ? false : (window.tbShotHistory = [...editorHistoryLinks], true)`;
const HISTORY_BACK_JS = `(() => {
  const added = editorHistoryLinks.filter((e) => !window.tbShotHistory.includes(e));
  for (const e of added) {
    if (e.bookmark) e.bookmark = deltaDecorationsSafe(editor, e.bookmark, []);
    if (e.domNode) {
      historyPanel.tree.rootFolder.removeItem(e.domNode);
      e.domNode.historyNode = undefined;
      e.domNode = undefined;
    }
  }
  editorHistoryLinks = editorHistoryLinks.filter((e) => window.tbShotHistory.includes(e));
  return added.length;
})()`;

// The title's "• ", the project's modified mark (syncTitleBar, main.js BETA 1063), worked out
// again by the page's own resyncProjectDirtyState: a tab closed with Discard Changes
// (closeFileNow) leaves the mark set with no modified tab open and no change kept
// (WIP.BugHunt.md, "The IDE's modified mark").
const DIRTY_BACK_JS = `typeof resyncProjectDirtyState === "function" && resyncProjectDirtyState()`;

// What a setup's page holds once it is prepared and that its shots change: the editor's
// tabs, the Tabs List's Recently Closed, the Project Explorer's folders, the History's entries
// (kept on the page), and the context's own keys (a take that does something once records it
// there, as closedResources does). Not the panels' places: putting them back as backToStart
// does drops an add-in's tool window (the help add-in's pane came back untitled).
async function setupState(c, ctx) {
  return {
    tabs: (await editorTabs(c)).map((t) => t.name),
    recent: await c.evaluate("typeof g_RecentlyClosedTabs === 'undefined' ? null : [...g_RecentlyClosedTabs]"),
    folders: await peFolderStates(c),
    history: await c.evaluate(HISTORY_KEEP_JS),
    keys: Object.keys(ctx),
  };
}

// Between the two themes' passes: the setup back to the state it was prepared in, as near
// as the page allows, so that the second pass's shots start where the first's did. Nothing
// open; the tabs opened since closed with their changes discarded (the page's own: nothing
// is saved), Recently Closed, the Project Explorer's folders and the History as they were, the title's modified mark worked out again, and what the takes recorded in the
// context dropped. A shot later in the table that folds a folder (packLicenceFiles) or edits a
// file (the History has an entry at the run's own time, the title its "• ") otherwise shows in
// the light pass of a shot before it, when the setup is taken whole (--timing, --jobs 1).
async function backToPrepared(c, ctx, was) {
  await resetUi(c);
  await closeTabs(c, was.tabs, { discard: true });
  if (was.recent) await c.evaluate(`g_RecentlyClosedTabs = ${JSON.stringify(was.recent)}`);
  await peFolderStatesBack(c, was.folders);
  if (was.history) await c.evaluate(HISTORY_BACK_JS);
  await c.evaluate(DIRTY_BACK_JS);
  for (const k of Object.keys(ctx)) if (!was.keys.includes(k)) delete ctx[k];
  await parkMouse(c);
}

// The exit code for an error from one step: 1 when it is the add-in's or the
// project's own fault, 2 when the tool failed.
let failed = 0;
const t0 = Date.now();

// Runs one job, and returns whether every picture of it came out and its setup ended cleanly.
// `unit`, under --drover, is its Droverish unit, told how far the job is.
async function runJob(job, unit = null) {
  const members = membersOf(job);
  const shared = members.length > 1;
  const total = members.reduce((n, m) => n + passes(m).reduce((k, [, shots]) => k + shots.length, 0), 0);
  let shotsDone = 0;
  const progress = (out) => unit?.progress(++shotsDone, total, out);
  unit?.progress(0, total);
  // Drover is ending the process (a limit, a stop that ends at once, a lost Warden: job-file.md
  // section 6h): no further picture is taken, in this job or another, and the IDEs end and the
  // registry is put back within the job file's `leave`, as at a stopped run's end
  unit?.signal?.addEventListener("abort", () => {
    if (stopping) return;
    stopping = true;
    console.log("Drover is ending the run: no further picture is taken");
  });
  const first = members[0];
  if (shared)
    say(job.name, `one IDE for ${members.length} setups, one after another: ${members.map((m) => m.name).join(", ")}`);
  // What the job's setups share: the slot (the IDE's private desktop, and a port when the setup
  // needs one), the lane, and so its IDE. Each setup has a work folder of its own (runMember).
  const base = {
    name: job.name,
    slot: await leaseSlot({ tag: `shoot_docs ${job.name}`, port: !!SETUPS[first.setup].port }),
    // any more slots a setup takes (endRun gives them back)
    more: [],
    lane: null,
    server: null,
    // a shared IDE's page as it was when the IDE started, for the next setup (pageAtStart)
    start: null,
  };
  base.lane = new Lane({
    name: `shoot-${job.name}`,
    slot: base.slot.slot,
    desktop: base.slot.desktop,
    work: path.join(root, first.name),
    ide,
    show: false,
    browserArgs: BROWSER_ARGS,
    projectId: DOCS_PROJECT_ID,
    pipeLauncher: PORT_ONLY.has(first.setup) ? null : pipeLauncher,
    share: shared,
    // before the project loads, not at the first capture: the IDE and the shots measure what it
    // draws, and the console's first lines are the load's. Once an IDE: a group's setups are
    // none of STATUS_BAR_FREE (sharedRefusal).
    onAttach: async (c) => {
      await waitFor(c, () => c.evaluate(`typeof TEXTtoHTML === "function"`), { timeout: 30000, interval: 20 });
      await showRootText(c);
      if (!STATUS_BAR_FREE.has(first.setup)) await addPageStyle(c, "tbShotStatusBar", STATUS_BAR_CSS);
      await addPageStyle(c, "tbShotTooltipFade", TOOLTIP_FADE_CSS);
      await c.send("Page.addScriptToEvaluateOnNewDocument", { source: TOOLTIP_ONE_TIMER_JS });
      await c.evaluate(TOOLTIP_ONE_TIMER_JS);
    },
  });
  running.add(base);
  let ok = true;
  for (const member of members) {
    if (stopping && member !== first) {
      for (const [theme, shots] of passes(member))
        for (const s of shots) notTaken(member.name, themedOut(s.out, theme), theme);
      continue;
    }
    ok = (await runMember(member, base, { shared, progress })) && ok;
  }
  if (shared) {
    await endRun(base);
    say(job.name, `${base.lane.switches} of ${members.length} setups opened in an IDE already open`);
  }
  return ok;
}

// What a shared IDE's page holds as it starts that a setup can change and a new IDE would not
// have: the panels' places, the Tabs List's Recently Closed, and the theme's properties on the
// document's root. A theme sets a --theme<Key> property there for each key its file has, and the
// switch to another never removes those the other's file has not: DialogNavBarBackColor, which
// only Light.theme has, stays Light's in the dark theme after a switch back (BETA 1063), and Project
// Settings' navigation column is drawn lighter than a new IDE draws it (WIP.BugHunt.md).
const PAGE_AT_START_JS = `JSON.stringify({
  rootStyle: document.documentElement.getAttribute("style"),
  panels: getPanelsConfiguration(),
  recent: typeof g_RecentlyClosedTabs === "undefined" ? null : [...g_RecentlyClosedTabs],
})`;
const pageAtStart = async (c) => JSON.parse(await c.evaluate(PAGE_AT_START_JS));

// Before the next setup's project opens in a shared IDE: the page back to how it was when the IDE
// started, as far as the tool knows how. Nothing open, the dark theme, and the panels and Recently
// Closed as they were; the project itself closes with the switch (Lane.open), its tabs with it.
// The IDE's options, the page's size and the rest of the prepared state are each setup's own
// prepare's (PAGE_DEFAULTS, fixPageSize). Says what differed.
async function backToStart(run, start) {
  const { c } = run.lane;
  await resetUi(c);
  await ensureTheme(c, "dark");
  const now = await pageAtStart(c);
  const differed = [];
  // in the dark theme a new IDE starts in, so the root's properties are the theme's
  if (now.rootStyle !== start.rootStyle) {
    differed.push("the theme's properties");
    await c.evaluate(`document.documentElement.setAttribute("style", ${JSON.stringify(start.rootStyle ?? "")})`);
    await frames(c);
  }
  if (JSON.stringify(now.panels) !== JSON.stringify(start.panels)) {
    differed.push("the panels");
    // as the page's own setActivePanelLayoutName does it
    const ok = await c.evaluate(
      `removeAllFloatingPanels(), restorePanelLayout(${JSON.stringify(JSON.stringify(start.panels.docked[0]))}) && restoreFloatingLayout(${JSON.stringify(JSON.stringify(start.panels.floating))})`,
    );
    if (!ok) throw new Error("the page refused the panels' places it started with");
  }
  if (start.recent && JSON.stringify(now.recent) !== JSON.stringify(start.recent)) {
    differed.push("Recently Closed");
    await c.evaluate(`g_RecentlyClosedTabs = ${JSON.stringify(start.recent)}`);
  }
  await parkMouse(c);
  if (differed.length) say(run.name, `put back as the IDE started: ${differed.join(", ")}`);
}

// One setup's job, in the IDE of `base.lane`: a new one, or with `shared`, the one the job's last
// setup left open. Returns whether every picture of it came out and its setup ended cleanly.
async function runMember(job, base, { shared, progress }) {
  const setup = SETUPS[job.setup];
  const started = Date.now();
  let bad = false;
  say(job.name, `starting (${job.shots.length} pictures)`);
  event("job", { job: job.name, state: "started" });
  let giveSettings = null;
  const run = {
    name: job.name,
    step: "start",
    slot: base.slot,
    more: base.more,
    work: path.join(root, job.name),
    lane: base.lane,
    server: null,
    c: null,
  };
  mkdirSync(run.work, { recursive: true });
  // the setup's projects are staged in its own folder, as in an IDE of its own
  run.lane.work = run.work;
  const state = newShotState(job.name);
  if (!shared) running.add(run);
  try {
    if (ADDIN_SETTINGS[job.setup]) giveSettings = await takeSettings(ADDIN_SETTINGS[job.setup]);
    if (shared && run.lane.c) {
      run.step = "switch";
      await backToStart(run, base.start);
    }
    const before = run.lane.run;
    run.c = await setup.start(run);
    if (shared && run.lane.run !== before) base.start = await pageAtStart(run.c);
    else if (shared) say(job.name, "opened in the IDE the setup before it left open");
    // only the pipe launcher's connection has its greeting
    if (run.c?.hello) say(job.name, `the IDE is reached through the pipe launcher (process ${run.c.hello.pid})`);
    run.c.shot = state;
    const ctx = await setup.prepare(run);
    if (run.defaults) {
      say(
        job.name,
        `page settings put to their defaults (in the page only, saved nowhere): ${run.defaults.join("; ") || "none differed"}`,
      );
    }
    // Each picture in dark, then the IDE in Light and each again, in the same IDE: a shot sets
    // the state it shows, and backToPrepared puts back what the shots leave behind that a
    // later one sees (tabs, Recently Closed, a take's done-once marks). A light picture
    // with no file yet prefers a capture equal to the dark picture, so that one the theme
    // does not change comes out identical to it rather than a capture's noise away.
    // A `once` shot, a picture the IDE's theme has no part in (a running program's window), is
    // taken in the dark pass only; a job of them has no light pass.
    // A run stopped (--events) takes no further picture, and switches no theme.
    const darks = new Map();
    const darkTexts = new Map();
    const prepared = setup.noPage ? null : await setupState(run.c, ctx);
    for (const [theme, shots] of passes(job)) {
      if (!shots.length) continue;
      if (theme !== "dark" && !stopping) {
        await backToPrepared(run.c, ctx, prepared);
        await ensureTheme(run.c, theme);
        say(job.name, `the IDE in its ${THEME_NAME[theme]} theme`);
      }
      for (const shot of shots) {
        const out = themedOut(shot.out, theme);
        if (stopping) {
          notTaken(job.name, out, theme);
          continue;
        }
        const file = path.join(outRoot, out);
        const darkFile = path.join(outRoot, shot.out);
        const dark =
          theme === "dark" ? null : (darks.get(shot.out) ?? (existsSync(darkFile) ? readFileSync(darkFile) : null));
        state.reference = [revision?.bytes(out), existsSync(file) ? readFileSync(file) : null].filter(Boolean);
        state.prefer = dark;
        state.noise = pngRule(entryOf(out));
        state.ignore = state.noise.rects;
        state.out = out;
        state.svg = null;
        state.text = { whole: [], cut: [] };
        try {
          // a take returns the PNG's bytes, or { png, scale } for a picture not at SCALE
          const taken = await shot.take(ctx);
          // the table says which shots are of a program's window, for --list: it must say so truly
          const window = !Buffer.isBuffer(taken) && !!taken.window;
          if (window !== !!shot.window)
            throw new Error(
              `the shot ${window ? "took a program's window" : "is marked window: true"} and ${window ? "is not marked window: true" : "took no program's window"} in the table`,
            );
          const png = Buffer.isBuffer(taken) ? taken : taken.png;
          // a blur hides a part of a PNG only: an SVG holds its text as text (lib/shot-blur.mjs)
          if (!Buffer.isBuffer(taken) && taken.blurred && state.svg)
            throw new Error(
              "the picture is blurred, and a blurred picture has no SVG: its SVG would hold what the blur hides",
            );
          if (theme === "dark") {
            darks.set(shot.out, png);
            darkTexts.set(shot.out, state.text);
          } else if (darkTexts.has(shot.out)) {
            // a shot's two themes show one state: other text is a wrong state, as another size is
            const other = themeTextDifference(darkTexts.get(shot.out), state.text, shot.themeWords);
            if (other) {
              writeDiff(job.name, out, dark, png, { suffix: ".text", labels: { before: "DARK", after: "LIGHT" } });
              throw new Error(
                `the two themes say different things: only the dark picture has ${JSON.stringify(other.dark)}, only the light one ${JSON.stringify(other.light)}`,
              );
            }
          }
          const { kept, holds } = keep(
            job.name,
            shot.out,
            png,
            theme,
            dark,
            Buffer.isBuffer(taken) ? SCALE : taken.scale,
            Buffer.isBuffer(taken) ? null : taken.carets,
          );
          if (shot.once) dropLight(job.name, shot.out);
          // A light picture that is the dark one is not kept, and neither is its SVG or bundle
          // (keep). One put back as the revision has it has had its SVG put back with it. With
          // --stage their SVGs are judged and staged all the same (keepSvg).
          if (values.svg && ((kept !== null && kept !== "restored") || stageRoot))
            await keepSvg(job.name, out, png, state.svg, kept, holds, window);
        } catch (e) {
          complain(job.name, `${out}: FAILED: ${e.message}`);
          count(theme, "failed");
          failed = 1;
          bad = true;
          if (stageRoot) writeVerdict(stageRoot, out, "png", { state: "failed", error: e.message });
          event("failed", { job: job.name, out, error: e.message });
        } finally {
          state.reference = null;
          state.prefer = null;
          state.ignore = null;
          state.noise = null;
          state.out = null;
          progress(out);
        }
      }
    }
  } catch (e) {
    complain(job.name, e.message);
    // buildAddin's exitCode is tbbuild's: 1 compile errors, 4 the compiler
    // crashed. Lane.open says "does not compile" for a project with errors.
    const own =
      (run.step === "build" && (e.exitCode === 1 || e.exitCode === 4)) ||
      (run.step === "open" && / does not compile\n/.test(e.message)) ||
      run.step === "shoot";
    failed = Math.max(failed, own ? 1 : 2);
    bad = true;
    event("job", { job: job.name, state: "failed", error: e.message });
  }
  // what a setup reads from its IDE before that ends
  if (setup.closing && run.c) {
    try {
      await setup.closing(run);
    } catch (e) {
      complain(job.name, e.message);
      failed = Math.max(failed, 1);
      bad = true;
    }
  }
  if (!shared) await endRun(run);
  else if (bad) {
    // the next setup in an IDE of its own: what this one left in the page is not known
    say(job.name, "its IDE is ended: the next setup starts a new one");
    await run.lane.closeProject().catch((e) => complain(job.name, e.message));
  } else if (run.lane.c?.dialogs.length) {
    // what closeProject says of an IDE that ends, said of the setup that saw it
    const dialogs = run.lane.c.dialogs.splice(0);
    complain(
      job.name,
      `the IDE opened ${dialogs.length} javascript dialog(s): ` +
        dialogs.map((d) => `${d.type} ${JSON.stringify(d.message)}`).join("; "),
    );
  }
  giveSettings?.();
  // what a setup checks or gives back once its IDE has ended
  if (setup.end) {
    try {
      await setup.end(run);
    } catch (e) {
      complain(job.name, e.message);
      failed = Math.max(failed, 1);
      bad = true;
    }
  }
  const seconds = (Date.now() - started) / 1000;
  say(job.name, `done in ${seconds.toFixed(1)} s`);
  event("job", { job: job.name, state: "done", seconds });
  return !bad;
}

// --jobs IDEs at a time, each taking the next of the queue when its job ends. Once the run is
// stopped, a job not started starts no IDE, and its pictures are not taken.
// Under --drover the jobs are Droverish units instead (modules/Warden/node/drover.mjs, `serve`
// with `slots`): Drover names each when Warden gives it a lane, up to --jobs at once, and a unit's
// lines are its own log. A unit expects its JOB_SECONDS until Warden has times of its own. The
// setups that host a sample in Office, and building-ax, which registers a class as they do, ask for
// OFFICE_HOST, and those that empty an add-in's saved settings for SETTINGS_RESOURCE: resources of
// the machine's that the job file declares, so that Warden runs them one at a time, in this run and
// beside any other. Their in-process turns (officeTurn, settingsTurn) would hold a lane idle while
// they wait, and know nothing of another run.
const OFFICE_HOST = "tbdocs-office-host";
const needsOf = (setup) => [
  ...(OFFICE_SETUPS.has(setup) ? [OFFICE_HOST] : []),
  ...(ADDIN_SETTINGS[setup] ? [SETTINGS_RESOURCE] : []),
];
let droverCode = 0;
if (droverServe) {
  const byName = new Map(jobs.map((job) => [job.name, job]));
  // A unit's wall limit is generous: a job's time can grow several times over between builds (the
  // figures before 2026-12-13 were BETA 1010's, some a tenth of the time measured then;
  // WIP.Screenshots.md), and a unit cut short costs every IDE of the process its pictures in hand.
  const units = jobs.map((job) => ({
    name: job.name,
    expect: job.weight,
    wall: Math.max(600, 6 * job.weight),
    ...(needsOf(job.setup).length ? { needs: needsOf(job.setup) } : {}), // a group has none (sharedRefusal)
  }));
  droverCode = await droverServe(units, (name, unit) => runJob(byName.get(name), unit), { slots: jobCount });
} else {
  const queue = [...jobs];
  // the next job, one whose add-in settings another has only when there is nothing else
  const next = () => {
    const at = settingsHeld ? queue.findIndex((job) => !ADDIN_SETTINGS[job.setup]) : 0;
    return queue.splice(Math.max(0, at), 1)[0];
  };
  const worker = async () => {
    for (let job = next(); job; job = next()) {
      if (!stopping) await runJob(job);
      else
        for (const member of membersOf(job))
          for (const [theme, shots] of passes(member))
            for (const s of shots) notTaken(member.name, themedOut(s.out, theme), theme);
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobCount, jobs.length) }, worker));
}
try {
  syncPageSizes([...resized]);
} catch (e) {
  complain("sizes", `the pages' picture sizes could not be set: ${e.message}`);
  failed = Math.max(failed, 1);
}
console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
for (const theme of THEMES) {
  const states = Object.entries(tally[theme]).map(([state, n]) => `${n} ${state}`);
  console.log(`${THEME_NAME[theme]}: ${states.join(", ") || "none taken"}`);
}
if (svgBrowser) {
  await (await svgBrowser).close();
  const kept = svgResults.filter((r) => r.faithful);
  const sum = (k) => kept.reduce((n, r) => n + r[k], 0);
  console.log(
    `SVG: ${kept.length} pictures, ${(sum("bytes") / 1048576).toFixed(1)} MB against their PNGs' ${(sum("png") / 1048576).toFixed(1)} MB; ` +
      `${svgResults.length - kept.length} left as PNG, more than ${SVG_FAITHFUL}% of their pixels strongly off. The furthest from their PNGs:`,
  );
  for (const r of svgResults.toSorted((a, b) => b.pct96 - a.pct96 || b.pct32 - a.pct32).slice(0, 15))
    console.log(
      `  ${r.pct32.toFixed(2).padStart(6)}% ${r.pct96.toFixed(2).padStart(6)}%  ${r.out}${r.faithful ? "" : "  (PNG kept)"}`,
    );
}

const problems = [];
if (!finishTidy(tidy)) problems.push("the IDE's registry entries could not be put back (see the warning above)");
problems.push(...settingsProblems);
try {
  removeTree(root);
} catch (e) {
  problems.push(`${root} could not be removed (${e.code})`);
}
try {
  removePackageRoot();
} catch (e) {
  problems.push(`${PACKAGE_ROOT} could not be removed (${e.code})`);
}
// gone when everything went back; else kept, and the next run puts back what is left in it
journal.close();
const exitCode = problems.length ? 3 : failed;
event("summary", {
  tally,
  svg: { written: svgResults.filter((r) => r.faithful).length, left: svgResults.filter((r) => !r.faithful).length },
  seconds: (Date.now() - t0) / 1000,
  stopped: stopping,
  problems,
  exit: exitCode,
});
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(3);
}
console.log(
  `the registry${savedApps.length ? ` and the ${savedApps.join(" and ")} settings are` : " is"} as ${savedApps.length ? "they were" : "it was"} found`,
);
// Under --drover each unit has said its own result, and the process exits as serve says, 0 once
// every unit named is reported (droverish.md section 4); a registry not put back is 3 above.
process.exit(droverServe ? droverCode : failed);
