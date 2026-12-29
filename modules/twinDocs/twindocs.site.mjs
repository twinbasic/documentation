// What the engine's gates and tools need to know of the engine's own site, the one
// in docs/, when the engine is a repository of its own. scripts/lib/site.mjs says
// what each part is. Where the engine is a folder of a site's repository, that
// site's module is read in place of this one (siteRootOf in lib/repo-paths.mjs).

import { ENGINE_GATES } from "./scripts/lib/gates.mjs";

// Every gate of the engine's, and no other: a new one goes into scripts/lib/gates.mjs,
// with its line in docs/Tools.md.
const gates = {
  test: [...ENGINE_GATES.test],
  check: [...ENGINE_GATES.check, ...ENGINE_GATES.scan],
  longest: [],
};

const a11y = {
  // The last three are what scripts/pick_a11y_sample.mjs --propose names: the largest page,
  // the chart, and the page with every other construct the site uses.
  samplePages: [
    "/index.html",
    "/404.html",
    "/Documentation/Development/Pipeline-Stages.html",
    "/Documentation/Development/BuildInfo.html",
    "/Documentation/Development/Extending.html",
  ],
  stateAudits: [],
  // At the deepest level of the nav, so that the inserted tree has its own branch open.
  fullNavPage: "/Documentation/Development/Extending.html",
  families: {},
  anchors: {
    "/index.html": "the landing page",
    "/404.html": "the error page",
  },
};

// The build of this site reads docs/ and the engine, which check_tree_fresh.mjs
// watches already.
const freshness = { sources: [], ignoredFiles: [], ignoredPaths: [] };

const workflows = {
  job: "build",
  files: ["checks.yml"],
  allowed: {
    localOnly: {},
    ciOnly: [
      {
        script: "check_links_diff.mjs",
        args: "--case fixture --a script --b index",
        workflows: ["checks.yml"],
        why: "the standalone link checker against its fixture; no wrapper runs it",
      },
      {
        script: "check_links_diff.mjs",
        args: "--case fixture-built --case fixture-built-offline --a script --b fused",
        workflows: ["checks.yml"],
        why: "the build's own link checker against the standalone one, over a site it builds; no wrapper runs it",
      },
    ],
    buildFlags: {},
    requiredBuildFlags: {
      "--no-fetch-assets": "CI must never download an asset (vendor-assets.mjs)",
    },
    forbiddenBuildFlags: {},
    requiredJobEnv: {
      NODE_OPTIONS: {
        value: "--test-reporter=dot",
        why: "node --test writes TAP, some twenty lines for each test that passed, when its output is not a terminal",
      },
    },
  },
};

const gateLists = { page: "docs/Tools.md", folders: ["docs", "docs/Documentation"], also: ["README.md"] };

const tooling = ["*.mjs"];

export default { gates, a11y, freshness, workflows, gateLists, tooling };
