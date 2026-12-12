Filed as [twinbasic/twinbasic#2571](https://github.com/twinbasic/twinbasic/issues/2571).

## The Import from twinproj box ends the IDE's own compiler, not the one that read the file

**Describe the bug**
Add > Import... of a `.twinproj` or `.vbp` starts a second compiler, which reads the chosen file and serves the *Import from twinproj...* box. Both of the box's buttons then end the IDE's own compiler instead of that second one. The IDE restarts its compiler, and the second compiler keeps running, also after the project is closed: one more compiler process for every such import. It was observed in an IDE started with an `APPDATA` of its own, reading the page's calls to the host's `Shell` and the compiler processes the IDE started.

**To Reproduce**
Steps to reproduce the behavior:
1. Open any project. Note the IDE's compiler process (`twinBASIC_win32.exe`, a child of `twinBASIC.exe`).
2. Right-click `Sources/Startup.twin` > Add > Import..., and pick a `.twinproj`. A second compiler process starts, and the *Import from twinproj...* box opens.
3. Tick a file and press Import, or press Cancel.
4. The IDE's compiler from step 1 ends (`taskkill /PID <its id> /F`), the Debug Console prints `restarting from FILE`, and a new compiler starts. The compiler from step 2 is still running, and stays so when the project is closed and another opened.

**Expected behavior**
The second compiler ended, the one the box was served by, and the IDE's own compiler left running, with no restart.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1055

**Additional context**
`doImportNow` (Import) and the box's Cancel both call `forceTerminate()` on the box's own `_RootConnection`. `forceTerminate` ends `g_CurrentCompilerProcessId`, whichever connection it is called on, and `onConnected` records a compiler's id there only for a main connection (`!this.isNotMainProject`), so the id is always the IDE's own compiler's. The connection's own socket is then closed, and the IDE treats the loss of its compiler as a crash and restarts it. This is the restart the entry "Cancel in the Import from twinproj box saves the project and restarts the compiler" describes, and the one after Import in "Importing a project's file over one with unsaved edits replaces it with no question, and the edits are lost". An import of ordinary files (Add > Import... of a `.twin`) uses no second compiler and is not affected.

Severity: medium. Nothing is lost, but each import restarts the compiler and leaves one more compiler process running, with its memory.

**Fix shape**

`_RootConnection.onConnected` in `ide/main.js`, BETA 1055, in a readable form. The local names are ours, not twinBASIC's (`packagesText`, `packageName`, `userPackageId`, `preInitCode`, `preInitReply`, `pidView`, `initCode`, `initReply`, `ports`, `debugModeCode`, `debugModeReply`); the build calls them `e`, `t`, `t`, `t`, `o`, `n`, `e`, `t`, `o`, `e`, `t`.

```diff
@@ -30,8 +30,9 @@
         licenceKey,
       (preInitCode, preInitReply) => {
         let pidView = new DataView(preInitReply);
-        if (!this.isNotMainProject) {
-          g_CurrentCompilerProcessId = pidView.getInt32(0, true);
+        this.compilerProcessId = pidView.getInt32(0, true);
+        if (!this.isNotMainProject) {
+          g_CurrentCompilerProcessId = this.compilerProcessId;
         }
         this.webSocket.request2a(
           RequestInitialize,
```

`_RootConnection.forceTerminate` in `ide/main.js`, BETA 1055, in a readable form. The local names are ours, not twinBASIC's (`closeError`); the build calls them `e`.

```diff
@@ -1,8 +1,8 @@
 class _RootConnection {
   forceTerminate() {
     if (this.webSocket) {
-      if (g_CurrentCompilerProcessId) {
-        hostAppObject.Shell("taskkill /PID " + g_CurrentCompilerProcessId + " /F", 0);
+      if (this.compilerProcessId) {
+        hostAppObject.Shell("taskkill /PID " + this.compilerProcessId + " /F", 0);
       }
       try {
         this.webSocket.close();
```

Every root connection keeps the id of its own compiler, from the PreInitialize answer, and `forceTerminate` ends that one. The main connection still sets `g_CurrentCompilerProcessId` as before, so the IDE's other uses of it are unchanged, and its own `forceTerminate` ends the same process as before. A connection that never reached PreInitialize has no id and ends nothing, where it ended the IDE's compiler.

On a copy of BETA 1055 patched with it, both tests above fail as a fixed build should: the page ends the box's compiler, the IDE's own keeps running, and no restart follows. The test of "Cancel in the Import from twinproj box saves the project and restarts the compiler" then finds the save but no restart, and the test of "Importing a project's file over one with unsaved edits replaces it with no question, and the edits are lost", which fails on the unpatched BETA 1055 (the IDE's copy of the imported file reads as null after the restart), passes again.

<!-- Reproducer: bugs/import-ends-own-compiler/ (mode lane: asserted by `ide-test.bat --only projects-loss` (test/ide/projects-loss.test.mjs), the tests "Import in the Import from twinproj box ends the IDE's own compiler, not the one that read the file, which keeps running" and "Cancel in the Import from twinproj box ends the IDE's own compiler, not the one that read the file, which keeps running", which pass on BETA 1055, importing test/ide/probes/projects-import packed into the lane's work folder). Fix: bugs/import-ends-own-compiler/fix.js. No project and no zip. docs/IDE/Projects/Adding-Files.md, under Import > Projects and packages, carries a NOTE for it; when a fixed build is released, that NOTE goes, and the NOTE under The project is saved loses its restart. Found 2026-12-12 reading the IDE's import code (WIP.BugHunt.md's lead, now this entry). -->
