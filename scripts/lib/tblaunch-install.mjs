// The installed pipe launcher (tblaunch) and its client module, for a tool that reaches the IDE
// through the pipe (tb-ide-control.mjs) without being told where they are.
//
// tblaunch is built and installed by the launcher work, in a checkout of its own under the main
// checkout's .claude/ (gitignored, the owner's machine only): its out/launcher/ holds the
// programs and installed.json, which says the version and the contract, and its
// tools/tb-control.mjs is the client module (PIPE_CLIENT_ENV). The program and the client change
// together, so both come from one checkout, never mixed. There is no stable place for the install
// yet (the launcher session, 2026-12-21): this looks in every folder directly under .claude/ and
// takes the install of the newest contract. A worktree has none of its own; the main checkout's
// is used.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../../lib/repo-paths.mjs";

// The oldest contract the tools use (the launcher session, 2026-12-21: 50 is the first with
// unsubscribe, which `listen` in tb-cdp.mjs gives its events back with).
export const MIN_CONTRACT = 50;

// The main checkout's folder, the parent of git's common directory; null outside git.
function mainCheckout() {
  try {
    const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      windowsHide: true,
    }).trim();
    return path.dirname(common);
  } catch {
    return null;
  }
}

/**
 * Every launcher install found under `roots`' .claude/ folders (default this checkout and the main
 * one), as {exe, exe32, client, version, contract, dir}, newest contract first. An install whose
 * installed.json cannot be read, or whose 64-bit program or client module is missing, is left out.
 *
 * @param {string[]} [roots]
 */
export function tblaunchInstalls(roots = [...new Set([REPO_ROOT, mainCheckout()].filter(Boolean))]) {
  const found = [];
  for (const root of roots) {
    const claude = path.join(root, ".claude");
    let names;
    try {
      names = readdirSync(claude, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name);
    } catch {
      continue;
    }
    for (const name of names) {
      const dir = path.join(claude, name, "out", "launcher");
      let record;
      try {
        record = JSON.parse(readFileSync(path.join(dir, "installed.json"), "utf8"));
      } catch {
        continue;
      }
      const exe = path.join(dir, "tblaunch64.exe");
      const client = path.join(claude, name, "tools", "tb-control.mjs");
      if (!Number.isInteger(record.contract) || !existsSync(exe) || !existsSync(client)) continue;
      const exe32 = path.join(dir, "tblaunch.exe");
      found.push({
        exe,
        exe32: existsSync(exe32) ? exe32 : null,
        client,
        version: String(record.version ?? record.contract),
        contract: record.contract,
        dir,
      });
    }
  }
  return found.sort((a, b) => b.contract - a.contract);
}

/**
 * The install to use: the newest contract found, at MIN_CONTRACT or later, as tblaunchInstalls
 * gives it, or {refusal}, a sentence for a person saying why there is none.
 */
export function findTblaunch(roots) {
  const all = tblaunchInstalls(roots);
  if (!all.length) return { refusal: "no installed tblaunch was found under .claude/*/out/launcher" };
  if (all[0].contract < MIN_CONTRACT)
    return {
      refusal: `the newest installed tblaunch, ${all[0].version} in ${all[0].dir}, is older than contract ${MIN_CONTRACT}`,
    };
  return all[0];
}
