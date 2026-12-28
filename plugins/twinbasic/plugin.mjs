// The twinBASIC plug-in of twinDocs (WIP.Engine.md, phase 4): what the build does
// for the twinBASIC documentation alone, behind the plug-in interface of
// builder/plugins.mjs. docs/_config.yml's plugins: names this module.
//
// Its parts move here from the engine one at a time; for now it holds the IDE
// help add-in's project file (builder/addin-project.mjs).

import path from "node:path";
import { addinProjectOf, formatAddinProject, listAddinFiles, writeAddinProject } from "../../builder/addin-project.mjs";
import { chartProcess } from "../../builder/gantt.mjs";
import { PROJECT_ROOT } from "../../builder/project-root.mjs";

export default {
  name: "twinbasic",
  tasks: {
    // Starts the git process that lists the help add-in's files, and does not
    // wait for it: addinProject does, at the end of the build, where the listing
    // used to take a few tenths of a second on Windows with nothing else left to
    // run. A rejection is addinProject's to report, so it is marked as handled
    // here.
    addinFiles: {
      expected: ["dispatch"],
      runOnMain: true,
      ganttSection: "Seeds",
      execute(_, ctx, state) {
        const addin = addinProjectOf(state.site.config);
        state.addinListing = null;
        if (!addin || ctx.opts.dryRun) return null;
        const started = Date.now();
        state.addinListing = listAddinFiles(path.resolve(ctx.srcRoot, addin.src));
        state.addinListing.catch(() => {});
        return { started };
      },
      // The chart's "git ls-files" bar.
      submit(out, state, scheduler) {
        if (out) chartProcess(scheduler, "git:ls-files", state.addinListing, out.started);
      },
    },

    // Write the help add-in's project file, packed from add-in/, into the online
    // tree at the path _config.yml's addin_project names -- see
    // builder/addin-project.mjs. After symbolIndex because the project carries the
    // index this build wrote, and after helpArchive because it carries the archive
    // that task wrote (none when it wrote none). dispatch put the path in both
    // trees' indexes, so checkReport waits for this task (beforeCheck). --dry-run
    // writes nothing, and a build of a tree whose config declares no addin_project
    // packs nothing. A failure is reported and fails the build; the trees are
    // still written.
    addinProject: {
      expected: ["symbolIndex", "prepDest", "helpArchive", "addinFiles"],
      runOnMain: true,
      ganttSection: "Write",
      beforeCheck: true,
      async execute({ symbolIndex, helpArchive }, ctx, state) {
        const addin = addinProjectOf(state.site.config);
        if (!addin || ctx.opts.dryRun) return null;
        try {
          return await writeAddinProject({
            dir: path.resolve(ctx.srcRoot, addin.src),
            symbols: symbolIndex.json,
            archive: helpArchive?.zip ?? null,
            roots: [ctx.destRoot],
            rel: addin.dest,
            listing: state.addinListing,
          });
        } catch (err) {
          return { failed: true, rel: addin.dest, error: err.message };
        }
      },
      submit() {},
    },
  },

  // The add-in project's lines of the summary; true when it failed.
  report({ results, config, srcRoot }) {
    const result = results.get("addinProject");
    if (!result) return false;
    const dir = path.resolve(srcRoot, addinProjectOf(config).src);
    const label = `${path.relative(PROJECT_ROOT, dir).replaceAll(path.sep, "/")}/`;
    process.stdout.write(formatAddinProject(result, label, "  "));
    return !!result.failed;
  },
};
