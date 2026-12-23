# TBMANLIB --- working notes

The contributed TBMANLIB package, documented at `docs/Reference/Contributed/TBMANLIB/`. This file
holds what its section decided and what is known about the package beyond its pages; the rules for
every contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

**Listed under Experimental Packages** (owner): TBMANLIB 1.0.29.0 does not compile in a 64-bit build (TB5001 in cSubClass, where the window procedure is passed as a Long) and has many members that fail or give wrong results.

## Unreproduced leads

Package defects read from the 1.0.29.0 source and not yet taken to a case, so no page states them.

- **cLogs.WebView replaces its request object on every call** (`Libs/Logs/cLogs.twin` 87--97).
  `Static HttpClient As Object` is followed by `Set HttpClient = CreateObject("WinHttp.WinHttpRequest.5.1")`
  on every call, and the request is sent with `.Open "POST", ..., True` (asynchronous). The next
  call releases the object of the previous one, which may still be sending, so a burst of log
  calls may deliver only the last. No case: the request goes to the package's own web address
  (`WEB_URL`), and a case posts nothing outside the machine.
- **UnHook after a Hook that raised error 457 removes the other object's entry**
  (`Libs/SubClass/cSubClass.twin` 17--33). Hook sets `mHWnd` and calls `SetWindowLong` before
  `ClassPool.Add Me, CStr(hWnd)`, which raises 457 when another **cSubClass** has hooked the same
  window. A later **UnHook** of the failed object calls `SetWindowLong` with its `OrgWinRet` (the
  package's own procedure, installed by the first object) and then
  `ClassPool.Remove ClassPoolKey`, the same key, so it removes the first object's entry while that
  object still has the window hooked. Its messages then find no object in the collection. Not run;
  the case `SubClassTests.Hook_AfterAFailedHook_HooksAnotherWindow` covers only the stuck `mHWnd`.
