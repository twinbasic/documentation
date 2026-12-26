Filed as [twinbasic/twinbasic#2646](https://github.com/twinbasic/twinbasic/issues/2646).

## A CefBrowser given a user data folder that another process has locked never returns from its start

**Describe the bug**
When `EnvironmentOptions.UserDataFolder` names a folder that a `CefBrowser` of another process is using, the call that starts the browser never returns: the form's `Show`, since the control starts at its first layout, or `Initialize` when `CreateInitialized` is `False`. The program stops answering. It gets no run-time error and no `Error` event.

`CreateCEFBrowser` (`CefControl.twin`) has code for this case: `Err.Raise 5, , "CEF initialization failed with error code: 24 (CEF cache path already locked by another process)"`. The program never gets it. In the browser process, `InitializeCef` (`CEF/Initialize.twin`) calls `RuntimeFusionCancelLinkedChannel` and then `End` when `cef_initialize` fails, and after that `End` the browser process runs the program's own `Sub Main` (see the entry above on `End` in a `[RunBeforeStartupObject]` procedure).

**To Reproduce**
Steps to reproduce the behavior:
1. Open `cef-locked-user-data-folder-hangs.twinproj` (attached as `cef-locked-user-data-folder-hangs.zip`), build it, and run the exe. Run from the IDE, it shows "Please build the project before trying to run it in the IDE." and ends. It uses the CEF runtime in the folder the `TB_CEF_RUNTIME` environment variable names, or else the package's default folder.
2. The exe starts itself a second time. That process shows a `CefBrowser` with a user data folder of its own and keeps it for 20 seconds. The first process then shows a `CefBrowser` with the same folder.
3. See the exe write to `out.txt` in the current folder:

   ```
   first: Ready True, Error event False, events Create Ready
   locked: showing the form
   the browser process ran Sub Main
   ```

   It never prints `locked: Show returned`, and has to be ended. The third line is printed by `Sub Main` when its command line holds `--browser=`.

What decides it:
- The folder: a second process whose control has a folder of its own raises `Ready` while the first runs.
- Not the first layout: with `CreateInitialized` set to `False` in the `Create` event, `Show` returns, and the program's own call of `Initialize` never does.

**Expected behavior**
The call returns, and the program is told: run-time error 5 with the text the package has for it, or the `Error` event.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1064, cefPackage v145, with the CEF runtime 145.0.7632.160 (`cefRuntime145_win32.zip` of the twinbasic/cef-runtimes release v1.0.0)

**Additional context**
Severity: high for a program that sets its own `UserDataFolder` and can be started twice: the second copy hangs with no window that answers. A program whose `Sub Main` shows its main form whatever the command line is also shows that form again from the browser process, whose `CefBrowser` starts another browser process with the same folder, and so on. Left at its default, the folder is not affected: the control tries the next `instance-<N>` folder. Checked as a 32-bit exe only; the calls had not returned after 150 seconds.

<!-- Reproducer: bugs/cef-locked-user-data-folder-hangs/ (mode run, exe: "still running after", the three lines, and no "locked: Show returned"). Run on BETA 1064, win32, under drover_one, 2026-12-23; `verify` says it reproduces. The two "what decides it" cases come from an earlier form of the reproducer, which ran each case in a process of its own (cases other, locked, locked-init; not kept): other raised Ready, locked printed nothing after "showing the form" for 150 s, locked-init printed "Show returned" and "calling Initialize" and nothing more. Not run as win64. Not known: whether the host's wait ever ends, and why the cancelled channel does not raise in the host. docs/Reference/Built-In/CEF/CefBrowser/EnvironmentOptions.md (UserDataFolder) and docs/Tutorials/CEF/Customize the UserDataFolder.md carry a WARNING labelled BETA 1064 for it; when a fixed build is released, the WARNINGs go and the pages say what the program gets. Found in the package reviews of 2026-12, settling whether the host sees error 5. -->
