// Fix for import-ends-own-compiler: every root connection keeps the id of its own compiler, from the
// PreInitialize answer, and forceTerminate ends that process. Before, only a main connection recorded
// its compiler's id (in g_CurrentCompilerProcessId), and forceTerminate ended g_CurrentCompilerProcessId
// whichever connection it was called on: the Import from twinproj box's connection, whose compiler
// reads the chosen file, ended the IDE's own compiler and left its own running.
// Written on BETA 1055; the local names are ours (scripts/ide-js/names.json), not twinBASIC's.
// Applied with `node scripts/ide_js.mjs patch bugs/import-ends-own-compiler/fix.js --copy-to <dir>`.
class _RootConnection {
  onConnected() {
    var packagesText = "";
    hostAppObject_packagesList.forEach((packageName) => {
      if (packageName && packageName.length > 0) packagesText += packageName + "?";
    });
    Object.keys(g_UserPackagesInfo).forEach((userPackageId) => {
      packagesText += "!" + userPackageId + "?";
    });
    lastCompilerStart_showAdvancedHoverInfo = liveIDEOptions["showAdvancedHoverInfo"];
    lastCompilerStart_showHiddenMembers = liveIDEOptions["showHiddenMembers"];
    lastCompilerStart_useHandlesImplementsSyntax = liveIDEOptions["useHandlesImplementsSyntax"];
    lastCompilerStart_showDebuggerMemUsage = liveIDEOptions["showDebuggerMemUsage"];
    lastCompilerStart_refreshExplorerIconCache = liveIDEOptions["refreshExplorerIconCache"];
    lastCompilerStart_llvmThreadCount = liveIDEOptions["llvmThreadCount"];
    lastCompilerStart_llvmSlowThresholdMs = liveIDEOptions["llvmSlowThresholdMs"];
    lastCompilerStart_llvmKeepCacheAlive = liveIDEOptions["llvmKeepCacheAlive"];
    lastCompilerStart_aiModels = liveIDEOptions["aiModels"];
    this.webSocket.request1a(
      RequestPreInitialize,
      currentDPI * 96,
      (g_TraceMode ? "1" : "0") +
        "," +
        (liveIDEOptions["llvmThreadCount"] ? liveIDEOptions["llvmThreadCount"] : 1) +
        "," +
        (liveIDEOptions["llvmSlowThresholdMs"] ? liveIDEOptions["llvmSlowThresholdMs"] : 1e4) +
        "," +
        (liveIDEOptions["llvmKeepCacheAlive"] ? 1 : 0) +
        "," +
        licenceKey,
      (preInitCode, preInitReply) => {
        let pidView = new DataView(preInitReply);
        this.compilerProcessId = pidView.getInt32(0, true);
        if (!this.isNotMainProject) {
          g_CurrentCompilerProcessId = this.compilerProcessId;
        }
        this.webSocket.request2a(
          RequestInitialize,
          (liveIDEOptions["showAdvancedHoverInfo"] ? 1 : 0) +
            (liveIDEOptions["showHiddenMembers"] ? 2 : 0) +
            (liveIDEOptions["useHandlesImplementsSyntax"] ? 4 : 0) +
            (liveIDEOptions["showDebuggerMemUsage"] ? 8 : 0) +
            (liveIDEOptions["refreshExplorerIconCache"] ? 16 : 0),
          0,
          packagesText,
          JSON.stringify(activeLanguageData),
          (initCode, initReply) => {
            if (debugMode) {
              this.webSocket.request1a(
                RequestSetDebugMode,
                debugMode,
                "",
                (debugModeCode, debugModeReply) => {},
              );
            }
            var ports = new Int32Array(initReply, 0, 5);
            this.fileSystemPort = ports[0];
            this.debuggerPort = ports[1];
            this.lspPort = ports[2];
            this.formImageServerPort = ports[3];
            this.liveBackupPort = ports[4];
            this.serverID = new TextDecoder().decode(initReply.slice(20));
            if (this.callbackOnWebsocketConnected) {
              this.callbackOnWebsocketConnected();
              delete this.callbackOnWebsocketConnected;
            }
          },
        );
      },
    );
  }
  forceTerminate() {
    if (this.webSocket) {
      if (this.compilerProcessId) {
        hostAppObject.Shell("taskkill /PID " + this.compilerProcessId + " /F", 0);
      }
      try {
        this.webSocket.close();
      } catch (closeError) {}
    } else {
      projectClosed();
    }
  }
}
