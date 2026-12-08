// One Office program, Excel or Access, started by automation on a private desktop and driven a
// step at a time, for the pictures of a sample hosted in Office: the `sample5-excel`,
// `sample4-access` and `sample3-excel` setups of scripts/shoot_docs.mjs.
//
// ----------------------------------------------------- what had to be learned
//
//  1. A POWERSHELL DRIVER, AS FOR ACCESS (lib/vba.mjs). Node cannot call COM, so a driver
//     is started by -EncodedCommand (7) through launchOnDesktop: the program, a local server
//     DCOM starts for it, opens its windows on the driver's desktop, never on the user's.
//  2. EXCEL STARTED BY AUTOMATION LOADS THE COM ADD-INS whose LoadBehavior is 3: the add-in's
//     Connect is True as soon as the workbook is open (Sample 5, BETA 1052). `open` checks it
//     and connects the add-in when it is not. A VBA editor add-in (Sample 4) is loaded when the
//     editor is first shown: in Access, VBE.Addins lists it with Connect False until then.
//  3. THE RIBBON IS DRAWN BY THE PROGRAM ITSELF, with no window for a tab or a button, so the
//     driver finds them through UI Automation, which reaches every element of a window on its
//     own desktop: a tab is selected with SelectionItemPattern.Select, a button pressed with
//     InvokePattern.Invoke, a menu opened with ExpandCollapsePattern.Expand. The title bar is
//     one row of the same element, above the tabs, and holds the signed-in account's name
//     (MeControlWidget): `tab` reports each part's rectangle, so that a picture can start below it.
//  4. A CALLBACK THAT OPENS A MODAL BOX DOES NOT RETURN UNTIL THE BOX IS CLOSED, and neither
//     does ExecuteMso of a dialog or the expanding of a menu, so `invoke`, `mso` and `expand` run
//     on a thread of their own (a second runspace) and answer at once; the caller closes what
//     they open.
//  5. AN SDM DIALOG (Office's own, class bosa_sdm_*) DRAWS ITS LABELS ITSELF: no window holds
//     their text, and UI Automation sees only the scroll bar. `measure` gives the width GDI
//     draws a text at on the dialog, so that the caller can find a part of a line in its picture.
//  6. NO BACKTICK IN THE DRIVER: it is a JavaScript template string. And PowerShell's variable
//     names ignore case, so the driver's names for types ($AE, $Scope) are none that a loop
//     variable could take.
//  8. THE PROGRAM QUITS ONLY ONCE NOTHING OUTSIDE HOLDS IT. Quit leaves Excel running while the
//     driver still holds one of its objects (a VBProject, a Reference, a command-bar control), and
//     the driver's variables keep them from the GC. So every COM object a variable holds is
//     released before the driver waits for the program to end. A program the driver has to end
//     by force is relaunched by Office with /restore ON THE USER'S DESKTOP (measured: Excel, two
//     seconds after, Sample 3, 2026-12-08), so `close` reports `forced`, and a setup fails on it.
//  7. THE DRIVER OUTGREW THE COMMAND LINE: -EncodedCommand doubles each character and then
//     encodes it in base64, and CreateProcess refuses a line over 32,767 characters ("The
//     filename or extension is too long"). So the command line is a bootstrap that reads the
//     driver's text from the session's folder and dot-sources it as a script block: still no
//     script file runs, so the execution policy does not come into it.
//
// The protocol: the caller writes cmd-<n>.json ({op, ...}) in the session's folder, the driver
// answers with res-<n>.json ({ok, ...} or {ok: false, error}). Every step is a line of driver.log.

import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { killTree, launchOnDesktop, sleep } from "./tb-ide.mjs";
import { findOffice64 } from "./vba.mjs";

/** The 64-bit EXCEL.EXE that automation starts, or null. */
export const findExcel64 = () => findOffice64("Excel.Application");

const POWERSHELL = path.join(
  process.env.SystemRoot ?? "C:\\Windows",
  "System32",
  "WindowsPowerShell",
  "v1.0",
  "powershell.exe",
);

const DRIVER = String.raw`
$ErrorActionPreference = 'Stop'
$dir = $env:OFFICE_DRIVER_DIR
$log = Join-Path $dir 'driver.log'
function L($s) { Add-Content -LiteralPath $log -Value $s }
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -Namespace OfficeDriver -Name U -MemberDefinition @'
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr h, out uint pid);
[DllImport("user32.dll")] public static extern bool SetWindowPos(System.IntPtr h, System.IntPtr after, int x, int y, int cx, int cy, uint flags);
[DllImport("user32.dll")] public static extern bool ShowWindow(System.IntPtr h, int show);
'@
Add-Type -Namespace OfficeDriver -Name G -MemberDefinition @'
[DllImport("user32.dll")] public static extern System.IntPtr GetDC(System.IntPtr h);
[DllImport("user32.dll")] public static extern int ReleaseDC(System.IntPtr h, System.IntPtr dc);
[DllImport("user32.dll")] public static extern uint GetDpiForWindow(System.IntPtr h);
[DllImport("gdi32.dll", CharSet = CharSet.Unicode)] public static extern System.IntPtr CreateFontW(int h, int w, int e, int o, int weight, uint i, uint u, uint s, uint cs, uint op, uint cp, uint q, uint pf, string face);
[DllImport("gdi32.dll")] public static extern System.IntPtr SelectObject(System.IntPtr dc, System.IntPtr o);
[DllImport("gdi32.dll")] public static extern bool DeleteObject(System.IntPtr o);
[StructLayout(LayoutKind.Sequential)] public struct SIZE { public int cx; public int cy; }
[DllImport("gdi32.dll", CharSet = CharSet.Unicode)] public static extern bool GetTextExtentPoint32W(System.IntPtr dc, string s, int n, out SIZE size);
public static int[] Widths(System.IntPtr hwnd, string face, int pixels, string[] texts) {
  System.IntPtr dc = GetDC(hwnd);
  System.IntPtr font = CreateFontW(-pixels, 0, 0, 0, 400, 0, 0, 0, 1, 0, 0, 5, 0, face);
  System.IntPtr old = SelectObject(dc, font);
  int[] widths = new int[texts.Length];
  for (int k = 0; k < texts.Length; k++) { SIZE size; GetTextExtentPoint32W(dc, texts[k], texts[k].Length, out size); widths[k] = size.cx; }
  SelectObject(dc, old);
  DeleteObject(font);
  ReleaseDC(hwnd, dc);
  return widths;
}
[DllImport("user32.dll")] public static extern System.IntPtr SendMessageW(System.IntPtr h, uint msg, System.IntPtr w, System.IntPtr l);
public static int[] WindowFontWidths(System.IntPtr hwnd, string[] texts) {
  System.IntPtr font = SendMessageW(hwnd, 0x31, System.IntPtr.Zero, System.IntPtr.Zero);
  System.IntPtr dc = GetDC(hwnd);
  System.IntPtr old = SelectObject(dc, font);
  int[] widths = new int[texts.Length];
  for (int k = 0; k < texts.Length; k++) { SIZE size; GetTextExtentPoint32W(dc, texts[k], texts[k].Length, out size); widths[k] = size.cx; }
  SelectObject(dc, old);
  ReleaseDC(hwnd, dc);
  return widths;
}
'@
$AE = [System.Windows.Automation.AutomationElement]
$Scope = [System.Windows.Automation.TreeScope]
$CT = [System.Windows.Automation.ControlType]
function ByName($name) { New-Object System.Windows.Automation.PropertyCondition($AE::NameProperty, $name) }
function ById($id) { New-Object System.Windows.Automation.PropertyCondition($AE::AutomationIdProperty, $id) }
function ByNameType($name, $type) { New-Object System.Windows.Automation.AndCondition((ByName $name), (New-Object System.Windows.Automation.PropertyCondition($AE::ControlTypeProperty, $type))) }
function Rect($e) { if (-not $e) { return $null }; $r = $e.Current.BoundingRectangle; if ($r.IsEmpty) { return $null }; @([int][math]::Round($r.Left), [int][math]::Round($r.Top), [int][math]::Round($r.Right), [int][math]::Round($r.Bottom)) }
function Answer($n, $obj) {
  $tmp = Join-Path $dir "res-$n.tmp"
  Set-Content -LiteralPath $tmp -Value ($obj | ConvertTo-Json -Depth 6 -Compress)
  Move-Item -LiteralPath $tmp -Destination (Join-Path $dir "res-$n.json")
}
function Await($what, $seconds, $find) {
  $found = $null
  $deadline = (Get-Date).AddSeconds($seconds)
  while (-not $found -and (Get-Date) -lt $deadline) {
    $found = & $find
    if (-not $found) { Start-Sleep -Milliseconds 250 }
  }
  if (-not $found) { throw $what }
  $found
}
function OnThread($script, $arguments) {
  $ps = [powershell]::Create()
  [void]$ps.AddScript($script)
  foreach ($a in $arguments) { [void]$ps.AddArgument($a) }
  $script:threads += @{ ps = $ps; handle = $ps.BeginInvoke() }
}
$app = $null; $kind = ''; $wb = $null; $root = $null; $appPid = 0; $threads = @()
$n = 0
try {
  while ($true) {
    $n++
    $cmdFile = Join-Path $dir "cmd-$n.json"
    while (-not (Test-Path -LiteralPath $cmdFile)) { Start-Sleep -Milliseconds 50 }
    $cmd = Get-Content -LiteralPath $cmdFile -Raw | ConvertFrom-Json
    L "cmd $n $($cmd.op)"
    try {
      switch ($cmd.op) {
        'open' {
          $kind = [string]$cmd.app
          if ($kind -eq 'Excel') {
            $app = New-Object -ComObject Excel.Application
            $hwnd = $app.Hwnd
            [void][OfficeDriver.U]::GetWindowThreadProcessId([IntPtr]$hwnd, [ref]$appPid)
            L "excel $appPid"
            $app.Visible = $true
            $wb = $app.Workbooks.Add()
            $connected = $true
            if ($cmd.addin) {
              $addin = $app.COMAddIns.Item([string]$cmd.addin)
              if (-not $addin.Connect) { $addin.Connect = $true }
              $connected = $addin.Connect
            }
            $root = $AE::FromHandle([IntPtr]$hwnd)
            Answer $n @{ ok = $true; pid = $appPid; hwnd = $hwnd; connected = $connected }
          } elseif ($kind -eq 'Access') {
            $app = New-Object -ComObject Access.Application
            $hwnd = $app.hWndAccessApp()
            [void][OfficeDriver.U]::GetWindowThreadProcessId([IntPtr]$hwnd, [ref]$appPid)
            L "access $appPid"
            $app.Visible = $true
            $app.NewCurrentDatabase([string]$cmd.database)
            $root = $AE::FromHandle([IntPtr]$hwnd)
            Answer $n @{ ok = $true; pid = $appPid; hwnd = $hwnd; connected = $true }
          } else { throw "no program $kind" }
        }
        'vbe' {
          $vbe = $app.VBE
          $vbe.MainWindow.Visible = $true
          $main = [IntPtr][long]$vbe.MainWindow.HWnd
          # restored, then placed and sized: SW_RESTORE, then SWP_NOZORDER | SWP_NOACTIVATE
          [void][OfficeDriver.U]::ShowWindow($main, 9)
          [void][OfficeDriver.U]::SetWindowPos($main, [IntPtr]::Zero, 0, 0, [int]$cmd.width, [int]$cmd.height, 0x14)
          $root = $AE::FromHandle($main)
          if (-not $cmd.addin) {
            Answer $n @{ ok = $true; hwnd = [long]$main; connected = $true; docked = $false }
          } else {
            $addin = $vbe.Addins.Item([string]$cmd.addin)
            $tool = Await "the VBA editor shows no window $($cmd.window)" 30 { foreach ($w in $vbe.Windows) { if ($w.Caption -eq [string]$cmd.window -and $w.Visible) { $w } } }
            $docked = $false
            if ($cmd.dock) {
              try { $vbe.MainWindow.LinkedWindows.Add($tool); $docked = $true } catch { L "dock: $($_.Exception.Message)" }
            }
            Answer $n @{ ok = $true; hwnd = [long]$main; connected = $addin.Connect; docked = $docked; tool = @{ left = $tool.Left; top = $tool.Top; width = $tool.Width; height = $tool.Height } }
          }
        }
        'project' {
          $project = $app.VBE.ActiveVBProject
          $added = @()
          foreach ($r in @($cmd.references)) {
            $ref = $project.References.AddFromGuid([string]$r.guid, [int]$r.major, [int]$r.minor)
            $added += @{ name = $ref.Name; description = $ref.Description; path = $ref.FullPath; guid = $ref.Guid }
          }
          foreach ($m in @($cmd.modules)) { [void]$project.VBComponents.Import([string]$m) }
          $refs = @()
          foreach ($ref in $project.References) { $refs += $ref.Name }
          Answer $n @{ ok = $true; added = $added; references = $refs }
        }
        'run' {
          OnThread { param($x, $name) $x.Run($name) } @($app, [string]$cmd.name)
          Answer $n @{ ok = $true }
        }
        'command' {
          $bar = $app.VBE.CommandBars.Item('Menu Bar')
          $control = $null
          foreach ($c in $bar.Controls) { if (($c.Caption -replace '&', '') -eq [string]$cmd.menu) { $control = $c } }
          if (-not $control) { throw "the VBA editor's menu bar has no menu $($cmd.menu)" }
          $item = $null
          foreach ($c in $control.Controls) { if (($c.Caption -replace '&', '') -eq [string]$cmd.item) { $item = $c } }
          if (-not $item) { throw "the menu $($cmd.menu) has no item $($cmd.item)" }
          OnThread { param($c) $c.Execute() } @($item)
          Answer $n @{ ok = $true }
        }
        'codeSelect' {
          $module = $app.VBE.ActiveVBProject.VBComponents.Item([string]$cmd.module).CodeModule
          $line = 0; $col = 0
          for ($k = 1; $k -le $module.CountOfLines -and -not $line; $k++) {
            $at = $module.Lines($k, 1).IndexOf([string]$cmd.text)
            if ($at -ge 0) { $line = $k; $col = $at + 1 }
          }
          if (-not $line) { throw "the module $($cmd.module) holds no $($cmd.text)" }
          $module.CodePane.Show()
          $module.CodePane.SetSelection($line, $col, $line, $col + ([string]$cmd.text).Length)
          Answer $n @{ ok = $true; line = $line; column = $col }
        }
        'focus' {
          $AE::FromHandle([IntPtr][long]$cmd.hwnd).SetFocus()
          Answer $n @{ ok = $true }
        }
        'text' {
          $e = $AE::FromHandle([IntPtr][long]$cmd.hwnd)
          $text = $null
          $pattern = $null
          if ($e.TryGetCurrentPattern([System.Windows.Automation.TextPattern]::Pattern, [ref]$pattern)) { $text = $pattern.DocumentRange.GetText(-1) }
          elseif ($e.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern, [ref]$pattern)) { $text = $pattern.Current.Value }
          else { $text = $e.Current.Name }
          Answer $n @{ ok = $true; text = [string]$text }
        }
        'textWidths' {
          Answer $n @{ ok = $true; widths = @([OfficeDriver.G]::WindowFontWidths([IntPtr][long]$cmd.hwnd, [string[]]@($cmd.texts))); dpi = [OfficeDriver.G]::GetDpiForWindow([IntPtr][long]$cmd.hwnd) }
        }
        'tab' {
          $tab = Await "the ribbon has no tab $($cmd.name)" 30 { $root.FindFirst($Scope::Descendants, (ByNameType ([string]$cmd.name) $CT::TabItem)) }
          $tab.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select()
          $group = Await "the tab $($cmd.name) shows no group $($cmd.group)" 30 { $root.FindFirst($Scope::Descendants, (ByName ([string]$cmd.group))) }
          $tabsRow = $root.FindFirst($Scope::Descendants, (ByNameType 'Ribbon Tabs' $CT::Tab))
          $tabs = @()
          foreach ($item in $tabsRow.FindAll($Scope::Children, [System.Windows.Automation.Condition]::TrueCondition)) { $tabs += @{ name = $item.Current.Name; type = $item.Current.ControlType.ProgrammaticName; rect = (Rect $item) } }
          $fileTab = $root.FindFirst($Scope::Descendants, (ById 'FileTabButton'))
          $lower = $root.FindFirst($Scope::Descendants, (ByName 'Lower Ribbon'))
          $me = $root.FindFirst($Scope::Descendants, (ById 'MeControlWidget'))
          $selected = $tab.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Current.IsSelected
          Answer $n @{ ok = $true; tabs = $tabs; file = (Rect $fileTab); row = (Rect $tabsRow); lower = (Rect $lower); group = (Rect $group); account = (Rect $me); selected = $selected }
        }
        'invoke' {
          $btn = $root.FindFirst($Scope::Descendants, (ByNameType ([string]$cmd.name) $CT::Button))
          if (-not $btn) { throw "the ribbon shows no button $($cmd.name)" }
          OnThread { param($b) $b.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke() } @($btn)
          Answer $n @{ ok = $true }
        }
        'expand' {
          $item = $null
          try { $item = Await "no menu item $($cmd.name)" 15 { $root.FindFirst($Scope::Descendants, (ByNameType ([string]$cmd.name) $CT::MenuItem)) } } catch {
            $seen = @()
            foreach ($e in $root.FindAll($Scope::Descendants, [System.Windows.Automation.Condition]::TrueCondition)) {
              $t = $e.Current.ControlType.ProgrammaticName
              if ($t -match 'Menu|Button') { $seen += "$t '$($e.Current.Name)'" }
            }
            throw "no menu item $($cmd.name); the menu items and buttons are: $($seen -join ', ')"
          }
          $rect = Rect $item
          OnThread { param($m) $m.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern).Expand() } @($item)
          Answer $n @{ ok = $true; rect = $rect }
        }
        'mso' {
          OnThread { param($x, $id) $x.CommandBars.ExecuteMso($id) } @($app, [string]$cmd.id)
          Answer $n @{ ok = $true }
        }
        'measure' {
          $fonts = @()
          foreach ($face in @($cmd.faces)) {
            foreach ($px in @($cmd.pixels)) {
              $fonts += @{ face = [string]$face; pixels = [int]$px; widths = @([OfficeDriver.G]::Widths([IntPtr][long]$cmd.hwnd, [string]$face, [int]$px, [string[]]@($cmd.texts))) }
            }
          }
          Answer $n @{ ok = $true; fonts = $fonts; dpi = [OfficeDriver.G]::GetDpiForWindow([IntPtr][long]$cmd.hwnd) }
        }
        'quit' {
          if ($kind -eq 'Excel') {
            if ($wb) { $wb.Close($false); $wb = $null }
            $app.Quit()
          } else {
            try { $app.CloseCurrentDatabase() } catch { L "close: $($_.Exception.Message)" }
            # acQuitSaveNone
            $app.Quit(2)
          }
          Answer $n @{ ok = $true }
        }
        default { throw "no op $($cmd.op)" }
      }
    } catch {
      $msg = ($_.Exception.Message -replace '\s+', ' ').Trim()
      L "error: $msg"
      Answer $n @{ ok = $false; error = $msg }
    }
    if ($cmd.op -eq 'quit') { break }
  }
} catch {
  L "driver error: $($_.Exception.Message)"
}
foreach ($thread in $threads) { try { $thread.ps.Stop(); $thread.ps.Dispose() } catch {} }
$threads = @()
# Every COM object a variable still holds is released (8), the program's last
$held = @(Get-Variable | Where-Object { $_.Value -is [System.__ComObject] -and $_.Name -ne 'app' })
foreach ($v in $held) { try { [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($v.Value) } catch {}; Set-Variable -Name $v.Name -Value $null }
L "released $($held.Count) objects: $(($held | ForEach-Object { $_.Name }) -join ', ')"
if ($app) { try { [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($app) } catch {} }
$app = $null; $wb = $null
[GC]::Collect(); [GC]::WaitForPendingFinalizers()
if ($appPid) {
  $p = Get-Process -Id $appPid -ErrorAction SilentlyContinue
  if ($p -and -not $p.WaitForExit(15000)) { Stop-Process -Id $appPid -Force -ErrorAction SilentlyContinue; L "ended the program" }
}
L "end"
`;

// The command line that starts the driver (1, 7): its text read from the session's folder and run
// as a script block in the command's own scope, so that $script: in the driver is its own.
const BOOTSTRAP = ". ([ScriptBlock]::Create([IO.File]::ReadAllText($env:OFFICE_DRIVER_SCRIPT)))";

/** One Excel or Access on `desktop`, driven a step at a time (above). */
export class OfficeSession {
  constructor({ desktop }) {
    this.desktop = desktop;
    this.dir = null;
    this.run = null;
    this.n = 0;
    this.pid = null;
    this.exited = false;
  }

  get log() {
    try {
      return readFileSync(path.join(this.dir, "driver.log"), "utf8");
    } catch {
      return this.lastLog ?? "";
    }
  }

  async #ask(cmd, timeoutMs = 60000) {
    if (!this.run || this.exited) throw new Error(`the Office driver has ended:\n${this.log}`);
    const n = ++this.n;
    const tmp = path.join(this.dir, `cmd-${n}.tmp`);
    writeFileSync(tmp, JSON.stringify(cmd));
    renameSync(tmp, path.join(this.dir, `cmd-${n}.json`));
    const res = path.join(this.dir, `res-${n}.json`);
    const start = Date.now();
    while (!existsSync(res)) {
      if (this.exited) throw new Error(`the Office driver ended during ${cmd.op}:\n${this.log}`);
      if (Date.now() - start > timeoutMs)
        throw new Error(`the Office driver did not answer ${cmd.op} in ${timeoutMs / 1000} s`);
      await sleep(100);
    }
    const answer = JSON.parse(readFileSync(res, "utf8").replace(/^\uFEFF/, ""));
    if (!answer.ok) throw new Error(`${this.app} ${cmd.op}: ${answer.error}`);
    return answer;
  }

  /**
   * Starts `app`: Excel with a new workbook and the COM add-in `addin` (its ProgID) connected, or
   * Access with a new database at `database`.
   */
  async open(app, { addin = null, database = null } = {}) {
    this.app = app;
    this.dir = mkdtempSync(path.join(tmpdir(), "office-driver-"));
    const driver = path.join(this.dir, "driver.txt");
    writeFileSync(driver, DRIVER);
    this.run = await launchOnDesktop({
      exe: POWERSHELL,
      args: ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(BOOTSTRAP, "utf16le").toString("base64")],
      tag: `${app.toLowerCase()} driver`,
      desktop: this.desktop,
      env: { ...process.env, OFFICE_DRIVER_DIR: this.dir, OFFICE_DRIVER_SCRIPT: driver },
    });
    this.run.exited.then(() => {
      this.exited = true;
    });
    const answer = await this.#ask({ op: "open", app, addin, database }, 120000);
    this.pid = answer.pid;
    this.hwnd = answer.hwnd;
    if (addin && !answer.connected) throw new Error(`${app} did not connect the add-in ${addin}`);
    return answer;
  }

  /**
   * Shows the VBA editor, restored and `width` by `height` pixels at the desktop's top left, once
   * it shows the add-in `addin`'s tool window `window`; with `dock`, docks that window. Answers
   * `{hwnd, connected, docked}`; later steps look for their elements in the editor.
   */
  vbe({ addin, window, width, height, dock = false }) {
    return this.#ask({ op: "vbe", addin, window, width, height, dock });
  }

  /**
   * Adds to the active VBA project each of `references` ({guid, major, minor}, from the registry,
   * as the References dialog adds one) and imports each of the `modules` (paths of .bas files).
   * Excel allows it only with "Trust access to the VBA project object model" on (AccessVBOM).
   * Answers `{added: [{name, description, path, guid}], references: [name]}`.
   */
  project({ references = [], modules = [] }) {
    return this.#ask({ op: "project", references, modules });
  }

  /** Application.Run(`name`), on a thread of its own: the caller closes the box it opens. */
  runMacro(name) {
    return this.#ask({ op: "run", name });
  }

  /**
   * Chooses `item` on the VBA editor's menu `menu` (captions without their &), on a thread of its
   * own: the caller closes the dialog it opens.
   */
  command(menu, item) {
    return this.#ask({ op: "command", menu, item });
  }

  /**
   * Shows the code of the module `module` and selects the first `text` in it, as a person who
   * double-clicks a word does. Answers its `line` and `column`.
   */
  codeSelect(module, text) {
    return this.#ask({ op: "codeSelect", module, text });
  }

  /** Gives the window `hwnd` the focus, through UI Automation. */
  focus(hwnd) {
    return this.#ask({ op: "focus", hwnd });
  }

  /** The text of the control `hwnd`, through UI Automation (its text, value or name). */
  async text(hwnd) {
    return (await this.#ask({ op: "text", hwnd })).text;
  }

  /**
   * The widths in pixels GDI gives `texts` in the font of the window `hwnd` (WM_GETFONT): what
   * part of a label's line a part of its text takes up. Answers `{widths, dpi}`.
   */
  textWidths(hwnd, texts) {
    return this.#ask({ op: "textWidths", hwnd, texts });
  }

  /** Selects the ribbon's tab `name`, once it shows `group`; the rectangles of the ribbon's parts. */
  tab(name, group) {
    return this.#ask({ op: "tab", name, group });
  }

  /** Presses the ribbon's button `name`, on a thread of its own: the caller closes what it opens. */
  invoke(name) {
    return this.#ask({ op: "invoke", name });
  }

  /** Opens the menu `name`, on a thread of its own: the caller closes it. Answers its item's `rect`. */
  expand(name) {
    return this.#ask({ op: "expand", name });
  }

  /** ExecuteMso(`id`), on a thread of its own: the caller closes the dialog it opens. */
  mso(id) {
    return this.#ask({ op: "mso", id });
  }

  /**
   * The widths in pixels that GDI gives `texts` on the window `hwnd` in each of the fonts `faces`
   * at each of the heights `pixels` (an em, in pixels): where a dialog draws its text itself
   * (Office's SDM dialogs have no child window for a label), what a part of a line takes up.
   * Answers `{fonts: [{face, pixels, widths}], dpi}`, `dpi` the window's.
   */
  measure(hwnd, faces, pixels, texts) {
    return this.#ask({ op: "measure", hwnd, faces, pixels, texts });
  }

  /**
   * Quits the program unsaved; ends it and the driver by their pids if they do not end. Answers
   * `{forced}`: whether the program was ended by force, after which Office may start it again on
   * the user's desktop (8).
   */
  async close() {
    if (!this.run) return { forced: false };
    let forced = false;
    try {
      if (!this.exited) await this.#ask({ op: "quit" }, 30000);
    } catch {
      // ended below
    }
    const ended = await Promise.race([this.run.finished.then(() => true), sleep(30000).then(() => false)]);
    if (!ended) {
      forced = true;
      if (this.pid) killTree(this.pid);
      killTree(this.run.pid);
      this.run.launcher.kill();
      await this.run.finished;
    }
    this.lastLog = this.log;
    // the driver's own line when it had to end the program (Stop-Process)
    if (/^ended the program$/m.test(this.lastLog)) forced = true;
    rmSync(this.dir, { recursive: true, force: true });
    this.run = null;
    return { forced };
  }
}
