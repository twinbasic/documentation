// The recorded cases scripts/check_cli.mjs runs: invocations that stop while
// a tool reads its command line, each with the exit code and the text printed
// on each stream. check_cli.mjs's opening comment says what a case asserts and
// which invocations belong here, and cli-case-kit.mjs what each table holds.
//
// The tables here are the engine's own tools. A new tool goes into helpTools and
// refusals; building the list throws if the two disagree. The site's tools are in
// the module its twindocs.site.mjs names as `cliCases`.

import path from "node:path";
import { pathToFileURL } from "node:url";
import { ENGINE_ROOT, REPO_ROOT, engineRel } from "../../lib/repo-paths.mjs";
import {
  badValueTable,
  buildCases,
  thenUsage,
  NOT_COUNT,
  NOT_WHOLE,
  NOT_ABOVE_ZERO,
  NOT_URL,
} from "./cli-case-kit.mjs";
import { SITE } from "./site.mjs";

// A site whose one plug-in has options on tbdocs's command line.
const PLUGIN_SITE = {
  "_config.yml": "plugins: [plug.mjs]\n",
  "plug.mjs": `export default { name: "demo", options: {
    gaps: { type: "string", value: "path", help: "list\\nthe gaps" },
    redo: { type: "boolean", help: "do it again" },
  } };`,
};

// biome-ignore format: a table, one entry per line
const cases = [
  // A command-line error in tbdocs and check_links exits 2, as in every tool,
  // and never reads as a finding, which exits 1. A value flag has no
  // value at the end of the list or before another flag, and --port is a whole
  // number from 1 to 65535. check_links prints its errors on stderr, after
  // "error: ".
  { tool: "builder/tbdocs.mjs", args: ["--port"], exit: 2, stderr: "--port needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--dest", "--no-pdf"], exit: 2, stderr: "--dest needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--port=0"], exit: 2, stderr: "--port expects a whole number from 1 to 65535, got: 0\n" },
  { tool: "builder/tbdocs.mjs", args: ["--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "scripts/check_links.mjs", args: ["no-such-tree", "--root-dir"], exit: 2, stderr: "error: --root-dir needs a value\n" },
  { tool: "scripts/check_links.mjs", args: ["no-such-tree", "--forbid"], exit: 2, stderr: "error: --forbid needs a value\n" },
  { tool: "scripts/check_links.mjs", args: ["--offline", "--online-root", "no-such-tree", "no-such-tree"], exit: 2, stderr: "error: --online-root is not a directory: no-such-tree\n" },

  // The a11y and diagram tools. A value flag given
  // nothing, at the end or as "", or followed by another flag, is refused.
  // Each of them answers --help on stdout with exit 0.
  // --theme and --viewport are checked against their lists.
  // check_dot_fit and build_dot_metrics take one flag of their own besides
  // --help and -h, and neither has a case beyond those and the generated ones.
  { tool: "scripts/check_a11y.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/check_a11y\.mjs / },
  { tool: "scripts/check_a11y.mjs", args: ["--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "scripts/check_a11y.mjs", args: ["--root-dir"], exit: 2, stderr: "--root-dir needs a value\n" },
  { tool: "scripts/check_a11y.mjs", args: ["--root-dir", "--theme", "dark"], exit: 2, stderr: "--root-dir needs a value\n" },
  { tool: "scripts/check_a11y.mjs", args: ["--theme", ""], exit: 2, stderr: "--theme needs a non-empty value\n" },
  { tool: "scripts/check_a11y.mjs", args: ["--theme", "drak"], exit: 2, stderr: 'unknown --theme "drak"; expected one of light, dark or both\n' },
  { tool: "scripts/check_a11y.mjs", args: ["--viewport", "huge"], exit: 2, stderr: 'unknown --viewport "huge"; expected one of desktop, mobile or both\n' },
  { tool: "scripts/check_a11y.mjs", args: ["--workers", "0"], exit: 2, stderr: "--workers expects a whole number of at least 1, got: 0\n" },
  { tool: "scripts/check_a11y.mjs", args: ["--workers", "1.5"], exit: 2, stderr: "--workers expects a whole number of at least 1, got: 1.5\n" },
  { tool: "scripts/check_a11y_fingerprint.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/check_a11y_fingerprint\.mjs / },
  { tool: "scripts/check_a11y_fingerprint.mjs", args: ["--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "scripts/check_a11y_fingerprint.mjs", args: ["--pages"], exit: 2, stderr: "--pages needs a value\n" },
  { tool: "scripts/check_a11y_fingerprint.mjs", args: ["--out"], exit: 2, stderr: "--out needs a value\n" },
  { tool: "scripts/check_a11y_fingerprint.mjs", args: ["--json", "x"], exit: 2, stderr: "unknown option: --json\n" },
  { tool: "scripts/check_a11y_fingerprint.mjs", args: ["--theme", "drak"], exit: 2, stderr: 'unknown --theme "drak"; expected one of light, dark or both\n' },
  { tool: "scripts/check_axe_patch_equiv.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/check_axe_patch_equiv\.mjs / },
  { tool: "scripts/check_axe_patch_equiv.mjs", args: ["--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "scripts/check_axe_patch_equiv.mjs", args: ["--patch"], exit: 2, stderr: "--patch needs a value\n" },
  { tool: "scripts/check_tree_fresh.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/check_tree_fresh\.mjs / },
  { tool: "scripts/check_tree_fresh.mjs", args: ["--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "scripts/check_tree_fresh.mjs", args: ["--source"], exit: 2, stderr: "--source needs a value\n" },
  { tool: "scripts/check_tree_fresh.mjs", args: ["--tree"], exit: 2, stderr: "--tree needs a value\n" },
  { tool: "scripts/pick_a11y_sample.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/pick_a11y_sample\.mjs / },
  { tool: "scripts/pick_a11y_sample.mjs", args: ["--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "scripts/pick_a11y_sample.mjs", args: ["--budget"], exit: 2, stderr: "--budget needs a value\n" },
  { tool: "scripts/sweep_a11y.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/sweep_a11y\.mjs / },
  { tool: "scripts/sweep_a11y.mjs", args: ["--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "scripts/sweep_a11y.mjs", args: ["--limit"], exit: 2, stderr: "--limit needs a value\n" },
  { tool: "scripts/sweep_a11y.mjs", args: ["--theme", "drak"], exit: 2, stderr: 'unknown --theme "drak"; expected one of light, dark or both\n' },
  { tool: "scripts/sweep_a11y.mjs", args: ["--viewport", "huge"], exit: 2, stderr: 'unknown --viewport "huge"; expected one of desktop, mobile or both\n' },

  // The gates and link tools. check_links prints its
  // errors on stderr, after "error: ", and exits 2. Every one of them refuses
  // an unknown option, a stray argument, a value given to a flag that takes
  // none, and a value flag with no value, and crawl_check, compare_trees and
  // survey_tooling follow the message with their usage. check_lint prints its
  // name, the message and its usage line. check_regex_safety,
  // check_code_regions, check_gate_lists and convert_em_dash_separators take
  // only flags of their own, and none has a case beyond --help, -h and the
  // generated ones below.
  { tool: "scripts/check_links.mjs", args: ["--help"], exit: 0, stdout: /^Usage: node scripts\/check_links\.mjs \[options\] <inputs\.\.\.>\n/ },
  { tool: "scripts/check_links.mjs", args: ["no-such-tree"], exit: 2, stderr: "error: --offline is required. Online (network) checking is not implemented by this tool.\n" },
  { tool: "scripts/check_links.mjs", args: ["--offline"], exit: 2, stderr: "error: at least one input file or directory is required\n" },
  { tool: "scripts/check_links.mjs", args: ["--offline", "--bogus", "no-such-tree"], exit: 2, stderr: "error: unknown option: --bogus\n" },
  { tool: "scripts/check_links.mjs", args: ["--offline", "-x", "--bogus=1"], exit: 2, stderr: "error: unknown option: -x\n" },
  { tool: "scripts/check_links.mjs", args: ["--offline", "--root-dir", "--forbid"], exit: 2, stderr: "error: --root-dir needs a value\n" },
  { tool: "scripts/check_links_diff.mjs", args: ["--help"], exit: 0, stdout: /^Usage: node scripts\/check_links_diff\.mjs \[options\]\n/ },
  { tool: "scripts/check_links_diff.mjs", args: [], exit: 2, stderr: /^error: --a and --b are both 'script', which compares nothing\.\n/ },
  { tool: "scripts/check_links_diff.mjs", args: ["--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "scripts/check_links_diff.mjs", args: ["stray"], exit: 2, stderr: "unexpected argument: stray\n" },
  { tool: "scripts/check_links_diff.mjs", args: ["--list=1"], exit: 2, stderr: "--list takes no value\n" },
  { tool: "scripts/crawl_check.mjs", args: [], exit: 2, stderr: /^usage: node scripts\/crawl_check\.mjs <start-url> / },
  { tool: "scripts/crawl_check.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/crawl_check\.mjs <start-url> / },
  { tool: "scripts/crawl_check.mjs", args: ["--bogus", "http://127.0.0.1:9/"], exit: 2, stderr: /^unknown option: --bogus\nusage: node scripts\/crawl_check\.mjs <start-url> / },
  { tool: "scripts/crawl_check.mjs", args: ["--timeout", "5", "-x"], exit: 2, stderr: /^unknown option: -x\nusage: node scripts\/crawl_check\.mjs <start-url> / },
  { tool: "scripts/crawl_check.mjs", args: ["--skip-external=1"], exit: 2, stderr: /^--skip-external takes no value\nusage: node scripts\/crawl_check\.mjs <start-url> / },
  { tool: "scripts/crawl_check.mjs", args: ["--concurrency", "--bogus"], exit: 2, stderr: /^--concurrency needs a value\nusage: node scripts\/crawl_check\.mjs <start-url> / },
  { tool: "scripts/check_publish_policy.mjs", args: ["--src"], exit: 2, stderr: "--src needs a value\n" },
  { tool: "scripts/survey_tooling.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/survey_tooling\.mjs \[--root DIR\] / },
  { tool: "scripts/survey_tooling.mjs", args: ["--bogus"], exit: 2, stderr: /^unknown option: --bogus\nusage: node scripts\/survey_tooling\.mjs \[--root DIR\] / },
  { tool: "scripts/survey_tooling.mjs", args: ["stray"], exit: 2, stderr: /^unexpected argument: stray\nusage: node scripts\/survey_tooling\.mjs \[--root DIR\] / },
  { tool: "scripts/survey_tooling.mjs", args: ["--root"], exit: 2, stderr: /^--root needs a value\nusage: node scripts\/survey_tooling\.mjs \[--root DIR\] / },
  { tool: "scripts/survey_tooling.mjs", args: ["--window", "0"], exit: 2, stderr: /^--window expects a whole number of at least 1, got: 0\nusage: node scripts\/survey_tooling\.mjs / },
  { tool: "scripts/survey_tooling.mjs", args: ["--top", "1.5"], exit: 2, stderr: /^--top expects a whole number of at least 1, got: 1\.5\nusage: node scripts\/survey_tooling\.mjs / },
  { tool: "scripts/survey_tooling.mjs", args: ["--window", "0", "--help"], exit: 0, stdout: /^usage: node scripts\/survey_tooling\.mjs \[--root DIR\] / },
  { tool: "scripts/check_lint.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/check_lint\.mjs \[--staged\]\n/ },
  { tool: "scripts/check_lint.mjs", args: ["--staged", "--staged"], exit: 2, stderr: "check_lint: --staged given more than once\nusage: node scripts/check_lint.mjs [--staged]\n" },
  { tool: "scripts/check_lint.mjs", args: ["--staged", "x"], exit: 2, stderr: "check_lint: unexpected argument: x\nusage: node scripts/check_lint.mjs [--staged]\n" },
  { tool: "scripts/check_lint.mjs", args: ["--"], exit: 2, stderr: "check_lint: unexpected argument: --\nusage: node scripts/check_lint.mjs [--staged]\n" },
  { tool: "scripts/check_lint.mjs", args: ["--staged=1"], exit: 2, stderr: "check_lint: --staged takes no value\nusage: node scripts/check_lint.mjs [--staged]\n" },
  { tool: "scripts/check_lint.mjs", args: ["--bogus"], exit: 2, stderr: "check_lint: unknown option: --bogus\nusage: node scripts/check_lint.mjs [--staged]\n" },
  { tool: "scripts/compare_trees.mjs", args: ["--help"], exit: 0, stdout: /^usage: node scripts\/compare_trees\.mjs \[--before <ref> \| --before-tree <dir>\] / },
  { tool: "scripts/compare_trees.mjs", args: ["--before", "HEAD", "--before-tree", "x"], exit: 2, stderr: /^compare_trees: --before and --before-tree cannot be given together\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["--before-tree", "no-such-tree"], exit: 2, stderr: /^compare_trees: --before-tree: .*no-such-tree does not exist\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["--bogus"], exit: 2, stderr: /^compare_trees: unknown option: --bogus\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["stray"], exit: 2, stderr: /^compare_trees: unexpected argument: stray\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["--before"], exit: 2, stderr: /^compare_trees: --before needs a value\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["--max", "--keep"], exit: 2, stderr: /^compare_trees: --max needs a value\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["--max", "1.5"], exit: 2, stderr: /^compare_trees: --max expects a whole number of at least 0, got: 1\.5\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["--bogus", "--help"], exit: 2, stderr: /^compare_trees: unknown option: --bogus\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["--before", "--", "x"], exit: 2, stderr: /^compare_trees: --before needs a value\n\nusage: node scripts\/compare_trees\.mjs / },
  { tool: "scripts/compare_trees.mjs", args: ["--keep=1"], exit: 2, stderr: /^compare_trees: --keep takes no value\n\nusage: node scripts\/compare_trees\.mjs / },

  // tbdocs, beyond the cases above. Every command-line
  // error exits 2. A value flag refuses a missing value and one that starts
  // with a dash, "--" included; an unknown option is refused as given, as is a
  // positional, and a boolean given a value. Each --port and --stall-timeout
  // is checked where it stands, so a bad one fails even when a later one is
  // good. A --dest the build refuses exits 2 too, after the command line has
  // been read. --baseurl takes an empty value, meaning the site root; the
  // other value flags refuse one.
  { tool: "builder/tbdocs.mjs", args: ["--src"], exit: 2, stderr: "--src needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--url"], exit: 2, stderr: "--url needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--check-findings"], exit: 2, stderr: "--check-findings needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--dest", "--"], exit: 2, stderr: "--dest needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--stall-timeout"], exit: 2, stderr: "--stall-timeout needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--stall-timeout", "-1"], exit: 2, stderr: "--stall-timeout needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["foo"], exit: 2, stderr: "unexpected argument: foo\n" },
  { tool: "builder/tbdocs.mjs", args: ["-"], exit: 2, stderr: "unexpected argument: -\n" },
  { tool: "builder/tbdocs.mjs", args: ["-x"], exit: 2, stderr: "unknown option: -x\n" },
  { tool: "builder/tbdocs.mjs", args: ["-xy"], exit: 2, stderr: "unknown option: -xy\n" },
  { tool: "builder/tbdocs.mjs", args: ["-h"], exit: 0, stdout: /^usage: node builder\/tbdocs\.mjs \[options\]\n/ },
  { tool: "builder/tbdocs.mjs", args: ["--help"], exit: 0, stdout: /^usage: node builder\/tbdocs\.mjs \[options\]\n/ },
  { tool: "builder/tbdocs.mjs", args: ["--dry-run=1"], exit: 2, stderr: "--dry-run takes no value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--no-check=1"], exit: 2, stderr: "--no-check takes no value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--no-check", "--bogus"], exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "builder/tbdocs.mjs", args: ["--port", "abc"], exit: 2, stderr: "--port expects a whole number from 1 to 65535, got: abc\n" },
  { tool: "builder/tbdocs.mjs", args: ["--port="], exit: 2, stderr: "--port needs a non-empty value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--stall-timeout="], exit: 2, stderr: "--stall-timeout needs a non-empty value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--port=65536"], exit: 2, stderr: "--port expects a whole number from 1 to 65535, got: 65536\n" },
  { tool: "builder/tbdocs.mjs", args: ["--port=1.5"], exit: 2, stderr: "--port expects a whole number from 1 to 65535, got: 1.5\n" },
  { tool: "builder/tbdocs.mjs", args: ["--port=80", "--port=0"], exit: 2, stderr: "--port expects a whole number from 1 to 65535, got: 0\n" },
  { tool: "builder/tbdocs.mjs", args: ["--port=abc", "--port=80"], exit: 2, stderr: "--port expects a whole number from 1 to 65535, got: abc\n" },
  { tool: "builder/tbdocs.mjs", args: ["--stall-timeout=-1"], exit: 2, stderr: "--stall-timeout expects a number of at least 0, got: -1\n" },
  { tool: "builder/tbdocs.mjs", args: ["--stall-timeout=abc"], exit: 2, stderr: "--stall-timeout expects a number of at least 0, got: abc\n" },
  { tool: "builder/tbdocs.mjs", args: ["--src", ".", "--dest", "."], exit: 2,
    stderr: /^refusing --dest (.+): it is or contains the source tree \1, which cleaning it would delete\n$/ },
  { tool: "builder/tbdocs.mjs", args: ["--src=.", "--dest=sub"], exit: 2,
    stderr: /^refusing --dest (.+)[\\/]sub: it is inside the source tree, so a build would read its output back as source, or serve would rebuild on its own writes\. Use a folder directly under \1 whose name starts with _site, _serve, _pdf, or one inside such a folder, or one outside \1\.\n$/ },
  // The options of a site's plug-in, which are known only once --src's _config.yml is read.
  { tool: "builder/tbdocs.mjs", args: ["--src", ".", "--gaps", "--serve"], files: PLUGIN_SITE, exit: 2, stderr: "--gaps needs a value\n" },
  { tool: "builder/tbdocs.mjs", args: ["--gaps=x", "--src=.", "--bogus"], files: PLUGIN_SITE, exit: 2, stderr: "unknown option: --bogus\n" },
  { tool: "builder/tbdocs.mjs", args: ["--gaps=x"], files: PLUGIN_SITE, exit: 2, stderr: "unknown option: --gaps=x\n" },
  { tool: "builder/tbdocs.mjs", args: ["--src=.", "--help"], files: PLUGIN_SITE, exit: 0, exitCodes: true,
    stdout: /\n\nOptions of the site's demo plug-in:\n\n {2}--gaps <path> {16}list\n {31}the gaps\n {2}--redo {23}do it again\n\nExit codes:\n/ },
  { tool: "builder/tbdocs.mjs", args: ["--src=.", "--help"], files: { ...PLUGIN_SITE, "plug.mjs": 'export default { name: "demo", options: { port: { type: "boolean", help: "x" } } };' },
    exit: 2, stderr: /plug-in demo: option --port already has a meaning/ },
];

// biome-ignore format: a table, one entry per line
const helpTools = {
  "builder/tbdocs.mjs": null,
  "scripts/build_dot_metrics.mjs": null,
  "scripts/check_a11y.mjs": null,
  "scripts/check_a11y_fingerprint.mjs": null,
  "scripts/check_axe_patch_equiv.mjs": null,
  "scripts/check_book_coverage.mjs": null,
  "scripts/check_ci_workflows.mjs": null,
  "scripts/check_cli.mjs": null,
  "scripts/check_code_regions.mjs": null,
  "scripts/check_dot_fit.mjs": null,
  "scripts/check_gate_lists.mjs": null,
  "scripts/check_links.mjs": "Usage: node scripts/check_links.mjs [options] <inputs...>\n",
  "scripts/check_links_diff.mjs": "Usage: node scripts/check_links_diff.mjs [options]\n",
  "scripts/check_lint.mjs": null,
  "scripts/check_page_baseline.mjs": null,
  "scripts/check_publish_policy.mjs": null,
  "scripts/check_regex_safety.mjs": null,
  "scripts/check_tree_fresh.mjs": null,
  "scripts/compare_trees.mjs": null,
  "scripts/convert_em_dash_separators.mjs": null,
  "scripts/crawl_check.mjs": null,
  "scripts/pick_a11y_sample.mjs": null,
  "scripts/run_gates.mjs": null,
  "scripts/survey_tooling.mjs": null,
  "scripts/sweep_a11y.mjs": null,
};

// biome-ignore format: a table, one entry per line
const refusals = {
  "builder/tbdocs.mjs": ["src"],
  "scripts/build_dot_metrics.mjs": [null],
  "scripts/check_a11y.mjs": ["root-dir"],
  "scripts/check_a11y_fingerprint.mjs": ["pages"],
  "scripts/check_axe_patch_equiv.mjs": ["patch"],
  "scripts/check_book_coverage.mjs": [null],
  "scripts/check_ci_workflows.mjs": [null],
  "scripts/check_cli.mjs": [null],
  "scripts/check_code_regions.mjs": [null],
  "scripts/check_dot_fit.mjs": [null],
  "scripts/check_gate_lists.mjs": [null],
  "scripts/check_links.mjs": ["root-dir", { prefix: "error: " }],
  "scripts/check_links_diff.mjs": ["a"],
  "scripts/check_lint.mjs": [null, { prefix: "check_lint: " }],
  "scripts/check_page_baseline.mjs": [null],
  "scripts/check_publish_policy.mjs": ["src"],
  "scripts/check_regex_safety.mjs": [null],
  "scripts/check_tree_fresh.mjs": ["tree"],
  "scripts/compare_trees.mjs": ["before", { prefix: "compare_trees: " }],
  // Without --check it would rewrite docs/.
  "scripts/convert_em_dash_separators.mjs": [null, { args: ["--check", "--bogus"] }],
  "scripts/crawl_check.mjs": ["timeout"],
  "scripts/pick_a11y_sample.mjs": ["sweep"],
  "scripts/run_gates.mjs": ["jobs"],
  "scripts/survey_tooling.mjs": ["root"],
  "scripts/sweep_a11y.mjs": ["out"],
};

const { badValues, bad } = badValueTable();
const START = "http://127.0.0.1:9/";

// tbdocs prints the message alone, check_links after `error: `.
bad("builder/tbdocs.mjs", ["--url", "foo"], NOT_URL("--url", "foo") + "\n");
bad("builder/tbdocs.mjs", ["--url=mailto:x"], NOT_URL("--url", "mailto:x") + "\n");
bad("builder/tbdocs.mjs", ["--stall-timeout", "abc"], "--stall-timeout expects a number of at least 0, got: abc\n");
bad(
  "scripts/check_links.mjs",
  ["--offline", "--oracle", "x", "no-such-tree"],
  "error: --oracle expects fs or index, got: x\n",
);
bad("scripts/check_links.mjs", ["--offline", "--oracle=", "no-such-tree"], "error: --oracle needs a non-empty value\n");
bad("scripts/run_gates.mjs", ["--jobs", "0"], "--jobs expects a whole number of at least 1, got: 0\n");
bad("scripts/run_gates.mjs", ["--timeout", "0"], "--timeout expects a number greater than 0, got: 0\n");
bad("scripts/run_gates.mjs", ["--set", "tests"], "--set expects test, check or all, got: tests\n");

bad(
  "scripts/survey_tooling.mjs",
  ["--window", "abc"],
  thenUsage(NOT_COUNT("--window", "abc"), "scripts/survey_tooling.mjs"),
);
bad("scripts/survey_tooling.mjs", ["--top=-1"], thenUsage(NOT_COUNT("--top", -1), "scripts/survey_tooling.mjs"));
bad(
  "scripts/compare_trees.mjs",
  ["--max=-1"],
  thenUsage(`compare_trees: ${NOT_WHOLE("--max", -1)}`, "scripts/compare_trees.mjs", true),
);
bad(
  "scripts/compare_trees.mjs",
  ["--max", "abc"],
  thenUsage(`compare_trees: ${NOT_WHOLE("--max", "abc")}`, "scripts/compare_trees.mjs", true),
);

{
  const tool = "scripts/crawl_check.mjs";
  bad(tool, ["--concurrency", "0", START], thenUsage(NOT_COUNT("--concurrency", 0), tool));
  bad(tool, ["--concurrency=1.5", START], thenUsage(NOT_COUNT("--concurrency", 1.5), tool));
  bad(
    tool,
    ["--timeout", "0", START],
    thenUsage("--timeout expects a whole number from 1 to 2147483647, got: 0", tool),
  );
  bad(
    tool,
    ["--timeout", "2147483648", START],
    thenUsage("--timeout expects a whole number from 1 to 2147483647, got: 2147483648", tool),
  );
  bad(
    tool,
    ["--timeout", "abc", START],
    thenUsage("--timeout expects a whole number from 1 to 2147483647, got: abc", tool),
  );
  bad(tool, ["foo"], thenUsage(NOT_URL("<start-url>", "foo"), tool));
  bad(tool, ["mailto:x"], thenUsage(NOT_URL("<start-url>", "mailto:x"), tool));
}

bad("scripts/sweep_a11y.mjs", ["--limit", "0"], NOT_COUNT("--limit", 0) + "\n");
bad("scripts/sweep_a11y.mjs", ["--limit=1.5"], NOT_COUNT("--limit", 1.5) + "\n");
bad("scripts/sweep_a11y.mjs", ["--recycle-every", "0"], NOT_COUNT("--recycle-every", 0) + "\n");
bad("scripts/sweep_a11y.mjs", ["--recycle-every", "abc"], NOT_COUNT("--recycle-every", "abc") + "\n");
bad("scripts/pick_a11y_sample.mjs", ["--budget", "0"], NOT_ABOVE_ZERO("--budget", 0) + "\n");
bad("scripts/pick_a11y_sample.mjs", ["--budget=-1"], NOT_ABOVE_ZERO("--budget", -1) + "\n");
bad("scripts/pick_a11y_sample.mjs", ["--check", "--propose"], "--check and --propose cannot be given together\n");
bad("scripts/pick_a11y_sample.mjs", ["--propose", "--census"], "--propose and --census cannot be given together\n");
bad(
  "scripts/pick_a11y_sample.mjs",
  ["--check", "--propose", "--census"],
  "--check, --propose and --census cannot be given together\n",
);
bad("scripts/check_a11y_fingerprint.mjs", ["--baseline", "nope"], /^--baseline expects production, .+, got: nope\n$/);
bad("scripts/check_a11y_fingerprint.mjs", ["--candidate", "nope"], /^--candidate expects production, .+, got: nope\n$/);
bad("scripts/check_a11y_fingerprint.mjs", ["--patches", "nope"], /^--patches expects .+, got: nope\n$/);
bad("scripts/check_a11y_fingerprint.mjs", ["--patches=plain-color-fields,nope"], /^--patches expects .+, got: nope\n$/);
bad(
  "scripts/check_a11y_fingerprint.mjs",
  ["--root-dir", ".", "--pages", "404.html"],
  '--pages expects each page to start with "/", got: 404.html\n',
);
bad(
  "scripts/check_a11y_fingerprint.mjs",
  ["--root-dir", ".", "--pages", " , "],
  "--pages expects a comma-separated list of pages, got:  , \n",
);
bad(
  "scripts/check_a11y_fingerprint.mjs",
  ["--root-dir", ".", "--pages", "/nope.html"],
  /^--pages expects pages that exist under .+, got: \/nope\.html\n$/,
);
bad("scripts/check_axe_patch_equiv.mjs", ["--patch", "nope"], /^--patch expects .+, got: nope\n$/);
bad("scripts/check_links_diff.mjs", ["--max-lines", "abc"], NOT_WHOLE("--max-lines", "abc") + "\n");
bad("scripts/check_links_diff.mjs", ["--max-lines=-1"], NOT_WHOLE("--max-lines", -1) + "\n");
bad("scripts/check_links_diff.mjs", ["--max-lines=1.5"], NOT_WHOLE("--max-lines", 1.5) + "\n");

const site = SITE.cliCases ? (await import(pathToFileURL(path.join(REPO_ROOT, SITE.cliCases)).href)).default : null;

const folder = engineRel("");
export const { CASES, LEAVES_EMPTY, rootOf, prefixOf } = buildCases([
  { root: ENGINE_ROOT, prefix: folder && `${folder}/`, cases, helpTools, refusals, badValues },
  ...(site ? [{ root: REPO_ROOT, ...site }] : []),
]);
