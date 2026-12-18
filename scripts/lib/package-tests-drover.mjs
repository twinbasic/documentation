// package_tests.mjs under Drover (WIP.md, Lanes): what the process started by hand, which stands in
// for the run, and the process Drover starts from jobs/package-tests.job.json share.
//
// Started by hand with --drover, package_tests.mjs writes what it writes in the checkout
// (RunAll.twin, and expect.json with --update), starts Drover on the job file and relays what the
// run prints. Started by Drover, it is the run: it speaks Droverish, runs the units Drover names,
// and writes its verdicts to the file the stand-in named, which the stand-in then reads. The
// command line goes to it in PACKAGE_TESTS_ARGS, not as the job's parameters, which would key
// Warden's history of every unit by the run's selection.

/** The variable the inner process finds its command line in, a JSON array. */
export const ARGS_VARIABLE = "PACKAGE_TESTS_ARGS";
/** The folder the stand-in was started in, against which the inner process resolves a path. */
export const CWD_VARIABLE = "PACKAGE_TESTS_CWD";
/** The file the inner process writes its verdicts to, for the stand-in. */
export const REPORT_VARIABLE = "PACKAGE_TESTS_REPORT";
/** The job's own folder, {jobdir}, which the job file puts here: what the units share. */
export const JOBDIR_VARIABLE = "PACKAGE_TESTS_JOBDIR";
/** The job file, in jobs/. */
export const JOB_FILE = "package-tests.job.json";

/** A unit's name as a file name: what is not a letter, a digit, `-`, `_` or `.` is `_`. */
export const fileSafe = (name) => name.replace(/[^\w.-]/g, "_");

/**
 * The exit code of a run under Drover: the verdicts' own (`own`: 0 every case as documented, 1 a
 * case fixed or changed; null when no report was written) against Drover's `code`: 0 all passed,
 * 1 a unit failed or was not run, 5 stopped on request, anything else a fault of the job or its
 * Warden. A run with no report, or one Drover found at fault, is 2.
 */
export function exitOf(code, own) {
  if (own === null) return 2;
  if (code === 0 || code === 1) return own;
  if (code === 5) return Math.max(own, 1);
  return 2;
}
