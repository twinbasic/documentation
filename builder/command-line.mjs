// tbdocs's command line: the option table, the defaults, and the parse.
//
// parseCommandLine(argv) returns the options runBuild() and runServe() read,
// or throws a CliError whose message is what tbdocs prints before it exits 2.
// The table is lib/cli.mjs's strict one: an unknown option, a positional, a
// boolean given a value, a value flag given none (or one that starts with a
// dash) and an empty value, except --baseurl's, are all refused. Flags are
// then applied in the order they were given, because --no-check undoes the
// check flags before it and not the ones after. -h and --help end the parse
// where they stand: nothing after them is read, and the options returned say
// only `help`.
//
// A plug-in adds options of its own (builder/plugins.mjs, options). Which
// plug-ins there are is in the _config.yml of the source tree that --src names,
// so main() asks needsPlugins() first, and only a command line that asks for
// help or has an option the engine does not know waits for them to load
// (sourceRootOf).

import { parseArgs } from "node:util";
import { camelCase, numberOption, parseCli, urlOption } from "../lib/cli.mjs";

export const OPTIONS = {
  src: { type: "string" },
  dest: { type: "string" },
  baseurl: { type: "string", empty: true },
  url: { type: "string" },
  "dry-run": { type: "boolean" },
  "no-offline": { type: "boolean" },
  "no-pdf": { type: "boolean" },
  "no-book": { type: "boolean" },
  "book-html": { type: "boolean" },
  "no-help-archive": { type: "boolean" },
  "tolerate-missing-images": { type: "boolean" },
  "fetch-assets": { type: "boolean" },
  "no-fetch-assets": { type: "boolean" },
  "profile-offline": { type: "boolean" },
  check: { type: "boolean" },
  "no-check": { type: "boolean" },
  "check-audit-index": { type: "boolean" },
  "check-findings": { type: "string" },
  "update-page-baseline": { type: "boolean" },
  serve: { type: "boolean" },
  "serve-book": { type: "boolean" },
  port: { type: "string" },
  "stall-timeout": { type: "string" },
  help: { type: "boolean", short: "h" },
};

// What -h and --help print of the engine; usageOf adds the plug-ins' options.
// The flags are listed in the order of OPTIONS.
const USAGE = `usage: node builder/tbdocs.mjs [options]

Builds the documentation site into three trees: the online copy, a file://
browsable copy and the PDF tree, which holds the PDF book's volumes and the
book.html they are set from. Flags are read in the order given, and a flag
that takes a value takes it as the next argument or as --flag=value.

  --src <path>                 source root (default docs)
  --dest <path>                online-tree destination (default <src>/_site, or
                               <src>/_serve with --serve); the offline tree is
                               <dest>-offline, the PDF tree <dest>-pdf
  --baseurl <prefix>           override _config.yml's baseurl; an empty value is the
                               site root
  --url <origin>               override _config.yml's url
  --dry-run                    build without writing the trees; the check does not
                               run, and a baseline update still writes its file
  --no-offline                 skip the offline tree
  --no-pdf                     skip the PDF tree, and so the book
  --no-book                    assemble the book but do not set its volumes (also
                               _config.yml's also_build_book: false)
  --book-html                  also write book.html and its pictures into the PDF
                               tree, and check its links with --check
  --no-help-archive            do not write the IDE help add-in's archive of the
                               offline tree, add-in/Resources/HELP/site.zip, which
                               a build of the documentation writes as its last step
  --tolerate-missing-images    downgrade a missing book image from an error to a warning
  --fetch-assets               download missing remote assets, even when $CI is set
  --no-fetch-assets            never download; a missing remote asset is an error
  --profile-offline            print per-substep timing for the offline tree
  --check                      run the link and integrity check over the built HTML
  --no-check                   turn off the check flags given before it
  --check-audit-index          implies --check; also diff the derived tree index
                               against the files written
  --check-findings <path>      implies --check; write the findings to a JSON file
  --update-page-baseline       record this build's page and static-file counts as
                               the new baseline
  --serve                      start the dev server: watch, rebuild, live-reload
  --serve-book                 with --serve, also write the PDF tree (<dest>-pdf) and
                               set the book's volumes on each rebuild; without it
                               --serve never does
  --port <N>                   port for --serve (default 4000)
  --stall-timeout <seconds>    give up when no task completes for this long
                               (default 120; 0 disables)
  -h, --help                   print this text and exit

Exit codes:
  0  nothing to report; with --serve, the server was stopped with Ctrl+C
  1  the build or its check found a problem: a link or integrity failure, a failed
     build step, a fall in the page count, a plug-in's check, or a book its
     typesetter refused or reported a problem in
  2  a refused command line (a --dest the build refuses included), a build stopped by
     the stall watchdog, with --serve a failed first build or a port in use, or a crash`;

// fetchAssets is left out: absent, the build downloads unless $CI is set.
export const DEFAULTS = Object.freeze({
  src: "docs",
  dest: null,
  baseurl: null,
  url: null,
  dryRun: false,
  skipOffline: null,
  skipPdf: null,
  skipBook: null,
  bookHtml: false,
  skipHelpArchive: false,
  tolerateMissingImages: false,
  profileOffline: false,
  check: false,
  auditIndex: false,
  updatePageBaseline: false,
  checkFindings: null,
  serve: false,
  serveBook: false,
  port: 4000,
  // Wall-clock with no task completing before the build gives up and
  // reports what was outstanding. Generous on purpose: the longest
  // single task here is worker cold boot at ~1.6 s, and a loaded CI
  // box is allowed to be an order of magnitude slower than that
  // without being called stalled. 0 disables the watchdog.
  stallTimeoutMs: 120000,
});

/**
 * Throws when a plug-in's `options` are not of the form builder/plugins.mjs
 * describes, or one has a name, or a key in the options returned, that the
 * engine or a plug-in before it has. loadPlugins calls it, so a clash fails
 * every build and not only the one whose command line has the option.
 */
export function checkPluginOptions(plugins) {
  const names = new Set(Object.keys(OPTIONS));
  const keys = new Set([...Object.keys(DEFAULTS), ...[...names].map(camelCase)]);
  for (const plugin of plugins) {
    for (const [name, { type, value, help } = {}] of Object.entries(plugin.options ?? {})) {
      const refuse = (why) => {
        throw new Error(`plug-in ${plugin.name}: option --${name} ${why}`);
      };
      if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) refuse("is not lower-case words with dashes between them");
      if (names.has(name) || keys.has(camelCase(name))) refuse("already has a meaning");
      if (type !== "boolean" && type !== "string") refuse("is neither a boolean nor a string");
      if (typeof help !== "string" || !help) refuse("has no help");
      if ((type === "string") !== (typeof value === "string")) refuse("names its value if and only if it takes one");
      names.add(name);
      keys.add(camelCase(name));
    }
  }
}

// The plug-ins' options in OPTIONS' form.
const pluginOptions = (plugins) =>
  Object.fromEntries(plugins.flatMap((p) => Object.entries(p.options ?? {}).map(([n, { type }]) => [n, { type }])));

// The column the options' descriptions start in.
const HELP_COLUMN = 31;

/** What -h and --help print: the engine's options, then each plug-in's, then the exit codes. */
export function usageOf(plugins = []) {
  let own = "";
  for (const plugin of plugins) {
    const options = Object.entries(plugin.options ?? {});
    if (!options.length) continue;
    own += `\nOptions of the site's ${plugin.name} plug-in:\n\n`;
    for (const [name, { value, help }] of options) {
      const flag = `  --${name}${value ? ` <${value}>` : ""}`;
      own += `${flag.padEnd(HELP_COLUMN - 1)} ${help.replaceAll("\n", `\n${" ".repeat(HELP_COLUMN)}`)}\n`;
    }
  }
  return USAGE.replace("\nExit codes:\n", () => `${own}\nExit codes:\n`);
}

/** Whether `argv` cannot be answered without the plug-ins: it asks for help, or has an option the engine lacks. */
export function needsPlugins(argv) {
  try {
    return parseCommandLine(argv).help === true;
  } catch (err) {
    return err?.code === "unknown-option";
  }
}

/** The --src `argv` gives, whatever else is in it, or the default. */
export function sourceRootOf(argv) {
  const { values } = parseArgs({ args: argv, options: { src: OPTIONS.src }, strict: false, allowPositionals: true });
  return typeof values.src === "string" && values.src ? values.src : DEFAULTS.src;
}

/**
 * The options `argv` gives, over DEFAULTS. An option of one of `plugins` is
 * there under its own key, only when it was given: `true`, or its value.
 */
export function parseCommandLine(argv, plugins = []) {
  const args = { ...DEFAULTS };
  const own = pluginOptions(plugins);
  const cli = parseCli(argv, { options: { ...OPTIONS, ...own }, stopAt: ["help"] });
  // -h and --help are answered before any value is read, so a bad --port
  // before one does not stop it. `help` is present only then, which keeps the
  // options of every other command line equal to DEFAULTS.
  if (cli.stopped === "help") return { ...args, help: true };
  for (const t of cli.tokens) {
    if (t.kind !== "option") continue;
    if (Object.hasOwn(own, t.name)) {
      args[t.key] = cli.values[t.key];
      continue;
    }
    switch (t.key) {
      case "src":
        args.src = t.value;
        break;
      case "dest":
        args.dest = t.value;
        break;
      case "baseurl":
        args.baseurl = t.value;
        break;
      case "url":
        urlOption(t.value, { option: "--url" });
        args.url = t.value;
        break;
      case "dryRun":
        args.dryRun = true;
        break;
      case "noOffline":
        args.skipOffline = true;
        break;
      case "noPdf":
        args.skipPdf = true;
        break;
      case "noBook":
        args.skipBook = true;
        break;
      case "noHelpArchive":
        args.skipHelpArchive = true;
        break;
      case "bookHtml":
        args.bookHtml = true;
        break;
      case "tolerateMissingImages":
        args.tolerateMissingImages = true;
        break;
      case "fetchAssets":
        args.fetchAssets = true;
        break;
      case "noFetchAssets":
        args.fetchAssets = false;
        break;
      case "profileOffline":
        args.profileOffline = true;
        break;
      case "check":
        args.check = true;
        break;
      case "noCheck":
        // build.bat bakes in --check; this is how to ask for a plain build
        // without editing it. A later --check flag turns it back on.
        args.check = false;
        args.auditIndex = false;
        args.checkFindings = null;
        break;
      case "checkAuditIndex":
        args.check = true;
        args.auditIndex = true;
        break;
      case "checkFindings":
        args.check = true;
        args.checkFindings = t.value;
        break;
      case "updatePageBaseline":
        // Record the current inventory as the drift guard's new baseline,
        // whichever direction it moved. The build only ever raises it on its
        // own; lowering it is a deliberate act, so it takes a deliberate flag.
        args.updatePageBaseline = true;
        break;
      case "serve":
        args.serve = true;
        break;
      case "serveBook":
        args.serveBook = true;
        break;
      case "port":
        args.port = numberOption(t.value, { option: "--port", integer: true, min: 1, max: 65535 });
        break;
      case "stallTimeout":
        // Seconds, fractions included; 0 disables the watchdog.
        args.stallTimeoutMs = numberOption(t.value, { option: "--stall-timeout", min: 0 }) * 1000;
        break;
    }
  }
  return args;
}
