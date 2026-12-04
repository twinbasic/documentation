// Which processes hold a file open, from Windows' Restart Manager (RmStartSession,
// RmRegisterResources, RmGetList), the API an installer asks before it replaces a file in use.
// The screenshot review tool names them when it cannot write a picture
// (shot-verdicts.mjs, holderText): a write that fails every time in one process and works at
// once in a fresh one means something keeps the file open, and the error should say what.
//
// It runs one PowerShell, with the C# of the three calls compiled by Add-Type, the path given
// as JSON on stdin (no quoting of a path on a command line), and its answer JSON on stdout, as
// tb-registry.mjs runs its PowerShell. A few hundred milliseconds: it is for an error path only.

import { execFileSync } from "node:child_process";

const SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
try {
  $req = [Console]::In.ReadToEnd() | ConvertFrom-Json
  Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class TbFileHolders {
  [StructLayout(LayoutKind.Sequential)]
  struct RM_UNIQUE_PROCESS { public int dwProcessId; public System.Runtime.InteropServices.ComTypes.FILETIME ProcessStartTime; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  struct RM_PROCESS_INFO {
    public RM_UNIQUE_PROCESS Process;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string strAppName;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 64)] public string strServiceShortName;
    public int ApplicationType; public uint AppStatus; public uint TSSessionId;
    [MarshalAs(UnmanagedType.Bool)] public bool bRestartable;
  }
  [DllImport("rstrtmgr.dll", CharSet = CharSet.Unicode)]
  static extern int RmStartSession(out uint pSessionHandle, int dwSessionFlags, string strSessionKey);
  [DllImport("rstrtmgr.dll")]
  static extern int RmEndSession(uint pSessionHandle);
  [DllImport("rstrtmgr.dll", CharSet = CharSet.Unicode)]
  static extern int RmRegisterResources(uint pSessionHandle, uint nFiles, string[] rgsFilenames, uint nApplications, IntPtr rgApplications, uint nServices, string[] rgsServiceNames);
  [DllImport("rstrtmgr.dll")]
  static extern int RmGetList(uint dwSessionHandle, out uint pnProcInfoNeeded, ref uint pnProcInfo, [In, Out] RM_PROCESS_INFO[] rgAffectedApps, ref uint lpdwRebootReasons);
  public static List<object[]> Holders(string path) {
    uint h; string key = Guid.NewGuid().ToString();
    int rc = RmStartSession(out h, 0, key);
    if (rc != 0) throw new Exception("RmStartSession: " + rc);
    try {
      rc = RmRegisterResources(h, 1, new string[] { path }, 0, IntPtr.Zero, 0, null);
      if (rc != 0) throw new Exception("RmRegisterResources: " + rc);
      uint needed = 0, count = 0, reasons = 0;
      rc = RmGetList(h, out needed, ref count, null, ref reasons);
      var list = new List<object[]>();
      if (rc == 0) return list;
      if (rc != 234) throw new Exception("RmGetList: " + rc);
      var info = new RM_PROCESS_INFO[needed];
      count = needed;
      rc = RmGetList(h, out needed, ref count, info, ref reasons);
      if (rc != 0) throw new Exception("RmGetList: " + rc);
      for (int i = 0; i < count; i++) list.Add(new object[] { info[i].Process.dwProcessId, info[i].strAppName });
      return list;
    } finally { RmEndSession(h); }
  }
}
'@
  $result = @(foreach ($p in [TbFileHolders]::Holders([string]$req.path)) {
    $pid0 = [int]$p[0]
    $proc = Get-Process -Id $pid0 -ErrorAction SilentlyContinue
    [ordered]@{ pid = $pid0; app = [string]$p[1]; name = if ($proc) { $proc.ProcessName } else { $null } }
  })
  ConvertTo-Json -InputObject ([ordered]@{ result = $result }) -Depth 4 -Compress
} catch {
  ConvertTo-Json -InputObject ([ordered]@{ error = $_.Exception.Message }) -Compress
}
`;

const ENCODED = Buffer.from(SCRIPT, "utf16le").toString("base64");

/**
 * The processes that hold `file` open: [{pid, app, name}], `app` the name Windows gives the
 * application, `name` its process's image name (null when it has ended since). Throws when the
 * question cannot be asked: not Windows, PowerShell missing, or the Restart Manager refusing.
 *
 * @param {string} file  an absolute path
 * @param {object} [o]
 * @param {(cmd: string, args: string[], options: object) => string} [o.run]  execFileSync, for a test
 */
export function fileHolders(file, { run = execFileSync } = {}) {
  if (process.platform !== "win32" && run === execFileSync) throw new Error("only Windows can say");
  const out = run("powershell", ["-NoProfile", "-NonInteractive", "-EncodedCommand", ENCODED], {
    input: JSON.stringify({ path: file }),
    encoding: "utf8",
    windowsHide: true,
    stdio: ["pipe", "pipe", "pipe"],
    timeout: 30 * 1000,
  });
  const answer = JSON.parse(out.replace(/^\u{FEFF}/u, ""));
  if (answer.error !== undefined) throw new Error(answer.error);
  return answer.result ?? [];
}

// The codes a write or a removal fails with when another process keeps the file open:
// UNKNOWN is how libuv reports some of them, a file mapped into memory among them
// (ERROR_USER_MAPPED_FILE).
const HELD = new Set(["UNKNOWN", "EBUSY", "EPERM", "EACCES"]);

/**
 * The text of an error `e` of the fs module, with, when its code says another process may
 * hold its file, which processes the Restart Manager says hold it: "...; held by
 * node.exe (pid 1234)", "...; no process holds it now", or "...; who holds it could not be
 * asked: <why>". Any other error's message as it is.
 *
 * @param {Error & {code?: string, path?: string}} e
 * @param {{holders?: (file: string) => {pid: number, app: string, name: string | null}[]}} [o]
 */
export function holderText(e, { holders = fileHolders } = {}) {
  if (!e?.path || !HELD.has(e.code)) return e?.message ?? String(e);
  try {
    const list = holders(e.path);
    if (!list.length) return `${e.message}; no process holds it now`;
    const named = list.map((h) => `${h.name ? `${h.name}.exe` : h.app || "a process"} (pid ${h.pid})`);
    return `${e.message}; held by ${named.join(", ")}`;
  } catch (why) {
    return `${e.message}; who holds it could not be asked: ${why.message.split(/\r?\n/)[0]}`;
  }
}
