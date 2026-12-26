Filed as [twinbasic/samples#13](https://github.com/twinbasic/samples/issues/13).

## Sample 22: the Uninstall button of TBSERVICE001 registers the event log of TBSERVICE002

**Describe the bug**
In Sample 22, *Windows Service Complex Example*, the event log of the second service is registered by the wrong button. `btnInstall001_Click` installs TBSERVICE001 and registers its event log. `btnInstall002_Click` installs TBSERVICE002 and registers none. `btnUninstall001_Click` uninstalls TBSERVICE001 and then calls `RegisterEventLog("Application\TBSERVICE002")`, so the line looks as if it belongs in `btnInstall002_Click`.

**To Reproduce**
Steps to reproduce the behavior:
1. Open Sample 22.
2. Open `Sources/FORMS/MainForm.twin`.
3. Read `btnInstall001_Click`, `btnInstall002_Click` and `btnUninstall001_Click`.

**Expected behavior**
`btnInstall002_Click` registers the event log of TBSERVICE002, as `btnInstall001_Click` does for TBSERVICE001, and `btnUninstall001_Click` registers nothing.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1034

**Additional context**
Read from the sample's source only. It has not been run, because that needs the sample's services installed on the machine with administrator rights, so what the Event Viewer shows for TBSERVICE002 is not known.

Severity: low. It is a sample, but a reader copies a sample's pattern.

<!-- Reproducer: bugs/sample22-event-log-wrong-button/ (mode lane: asserted by `ide-test.bat --only "^samples$"` (test/ide/samples.test.mjs), the test "Sample 22's Uninstall button of service 1 registers the event log of service 2", which reads the sample in the install). No page carries a callout (owner). -->
