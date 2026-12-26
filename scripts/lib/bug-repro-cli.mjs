// What each command of scripts/bug_repro.mjs takes on its command line, and so which of them its
// --drover runs as the wide job.
//
// Only `verify` runs several IDEs at once, and only it takes --jobs. Its --drover is therefore
// jobs/one-wide.job.json, whose width caps its --jobs (lib/drover-one.mjs); every other command
// runs one IDE or none, and its --drover is the one unit of jobs/one.job.json, given the command
// line as it was. Run as the wide job, a `run` was handed a --jobs it refuses.

/** What each command takes besides -h; anything else given is refused. Keyed as parseCli keys an option. */
export const APPLIES = {
  new: ["template", "withVb6", "withImages"],
  pack: [],
  compile: ["ide", "port", "arch", "timeout", "keep", "show", "hide"],
  build: ["ide", "port", "arch", "timeout", "keep", "show", "hide", "llvm"],
  run: ["ide", "port", "arch", "timeout", "keep", "show", "hide", "llvm", "exe"],
  vb6: ["vb6", "timeout", "keep"],
  verify: ["ide", "timeout", "jobs", "show", "hide"],
  file: ["existing", "marked"],
};

// Which repository a filed reproducer's number belongs to (owner, 2026-12-26). A number below
// SAMPLES_BELOW is an item of twinbasic/samples, where a defect of a sample's own code is filed
// (WIP.SampleBugs.md), usually as a pull request; any other is an issue of twinbasic/twinbasic.
// GitHub numbers a repository's issues and pull requests in one sequence, and /issues/<n> opens
// either, so the number alone says what was filed. An existing issue that covers a bug
// (`existing`, from --existing or a CAPTURED mark) stays twinbasic/twinbasic whatever its number:
// twinbasic/twinbasic#841 covers two filed reproducers, and new twinbasic/twinbasic issues have long
// been above SAMPLES_BELOW.
export const SAMPLES_BELOW = 1000;

/**
 * The repository, `owner/name#n` and URL of a filed reproducer's issue or pull request `n`;
 * `existing` when an issue that was already open covers the bug.
 */
export function filedItem(n, existing = false) {
  const repo = n < SAMPLES_BELOW && !existing ? "twinbasic/samples" : "twinbasic/twinbasic";
  return { repo, name: `${repo}#${n}`, url: `https://github.com/${repo}/issues/${n}` };
}

/**
 * The `jobs` of `command`'s --drover (lib/drover-one.mjs): `{option, default}` for a command that
 * takes --jobs, which runs as the wide job; undefined for any other, which runs as the one unit.
 */
export function droverJobs(command) {
  return Object.hasOwn(APPLIES, command) && APPLIES[command].includes("jobs")
    ? { option: "--jobs", default: 1 }
    : undefined;
}
