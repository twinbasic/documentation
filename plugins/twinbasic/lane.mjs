// The twinBASIC plug-in's lane handlers (builder/plugins.mjs, lane): what its
// tasks run on a lane. A lane imports this module the first time it runs one,
// so it imports nothing heavy until a handler needs it.

import { unpackShared } from "../../modules/twinDocs/builder/sab-broadcast.mjs";

export default {
  // The contributed packages' test projects and published tools, packed in
  // memory (package-tests.mjs) from the package_tests entry the plug-in
  // broadcast (plugin.mjs, broadcast). The bytes go back to the main thread,
  // where downloadSizes reads their sizes and packageTests writes them. A
  // failure goes back too, for packageTests to report: it fails the build
  // without stopping it. The module is imported here, by the one lane that
  // packs.
  async packTests(_taskIdx, { ctx, taskData }) {
    const { packAllPackageTests, packageTestsOf } = await import("./package-tests.mjs");
    const cfg = packageTestsOf({ package_tests: unpackShared(await taskData("packageTests")) }, ctx.srcRoot);
    if (!cfg) return {};
    try {
      return await packAllPackageTests(cfg);
    } catch (err) {
      return { failed: true, error: err.message };
    }
  },
};
