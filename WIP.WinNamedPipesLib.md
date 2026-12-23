# WinNamedPipesLib Package — Working Notes

Sister packages: [WinServicesLib](WIP.WinServicesLib.md), [WinEventLogLib](WIP.WinEventLogLib.md). The pages, which are the source of truth for members and defaults, are under `docs/Reference/Built-In/WinNamedPipesLib/`.

An IOCP-based async pipe framework: `NamedPipeServer` and `NamedPipeServerConnection`, `NamedPipeClientManager` and `NamedPipeClientConnection`. The Win32 wrappers, `OverlappedTypeConstants`, the IOCP helper module and the `Private` `INamedPipe*Internal` interfaces are plumbing and get no page. Every class is `[COMCreatable(False)]`; only the server and the client manager can be instantiated by user code (with `New`). The two `Connection` classes are constructed internally, passed back through events and return values, and their `Sub New(...)` is never called by user code. The server connection has no events of its own (notifications come through `NamedPipeServer`); the client manager has none either (per-connection events live on `NamedPipeClientConnection`).

## Rules for the pages

- **`NamedPipeClientConnection.AsyncClose` must be called by the client** (README: *"you MUST call AsyncClose on the client side, otherwise the connection is left alive when the object goes out of scope"*). Surface it on every relevant page.
- **`Data() As Byte` in `MessageReceived` / `ClientMessageReceived` is transient.** It is a hand-built `SAFEARRAY` whose `pvData` points into the IOCP buffer, returned to a free-list when the handler ends. State the caveat on every event entry that has *Data*: copy the bytes out to keep them.
- **`PropertyBag` is the recommended carrier** (every worked example uses it; the package does not mandate it, raw `Byte()` works). `PropertyBag.Contents = Data` deep-copies, which answers "how do I keep the data past the handler?": say so on each message-received entry, and link the [`PropertyBag` reference](docs/Reference/Default/VBRUN/PropertyBag/index.md) from the index landing.
- **The hidden message window.** Each `NamedPipeServer` and `NamedPipeClientManager` creates an invisible `STATIC` window with a subclassed `WndProc` that marshals IOCP completions to the UI thread when `FreeThreadingEvents = False`. Say so in each class's intro: it is why the process must pump messages, and why `ManualMessageLoopEnter` / `Leave` exist for service and console hosts. `FreeThreadingEvents = True` delivers on the IOCP worker thread and bypasses the loop.
- **The Cookie** on every `AsyncRead` / `AsyncWrite` flows through the IOCP buffer and comes back on the matching `MessageReceived` / `MessageSent`: it correlates writes with completions.
- **Set the settings before `Start()` / the first `Connect()`, but only `NumThreadsIOCP` is read once** (the in-source `FIXME` says the fields should become read-only once started). The server's IOCP threads read `FreeThreadingEvents`, `ContinuouslyReadFromPipe` and `PipeName` again for every completion or listener, and `MessageBufferSize` each time a buffer is allocated, so a change after `Start()` applies to later work and can race. The manager's `FreeThreadingEvents` and `ContinuouslyReadFromPipe` are copied to each connection in its `New`, so each `Connect()` reads them and existing connections keep theirs (source: *"set it in NamedPipeClientConnections before Connect()"*); its `MessageBufferSize` is read at each buffer allocation. Do not write "read once ... no effect" for anything but `NumThreadsIOCP`. `FreeThreadingEvents = True` skips a message-loop round trip but fires events on the IOCP threads; the default marshals them to the UI thread, which is safer. `ManualMessageLoopEnter` / `Leave` are rarely needed: only when the host does not pump messages itself, e.g. an unattended service wanting marshalled rather than free-threaded events.
- **`AsyncRead`** (server and client connection) is called only when `ContinuouslyReadFromPipe = False`; otherwise the read pump is fed automatically; with it `False` the consumer calls `AsyncRead` after each message. `PipeName` unset makes `Start()` raise error 5. The default 131072-byte `MessageBufferSize` is not a limit: `ERROR_MORE_DATA` allocates an overflow buffer.
- **`FindNamedPipes(Pattern)`** (`FindFirstFileW("\\.\pipe\<Pattern>")`) is polled: sample `tbServiceTest2`'s `MainForm` calls it from a multi-second timer, repopulates a `ListBox` and keeps the selection. Show it as the loop on `NamedPipeClientManager.md`; say "polling is the documented approach", not that no faster API exists.

**Documented gaps from `_README.txt`** (surface on the landing page as "see the TODO list in `_README.txt`"):

- No way to close one client from the server (`Stop` drops the whole pipe).
- Internal IOCP errors raise as run-time errors on worker threads; no class has an `Error` event.
- "remove max size 131072 of messages": make no stronger claim than that.
- The "duplicate code in server + client" note is an internal refactor; **not** surfaced.

## Hosting the server in a Windows service

`tbServiceTest2`'s `Sources\SERVICES\TBSERVICE001.twin` is the canonical pattern; surface it on `NamedPipeServer.md` under "Hosting inside a Windows service" and on the index landing:

```tb
' On the service thread (ITbService.EntryPoint):
Set NamedPipeServer = New NamedPipeServer
NamedPipeServer.PipeName = "WaynesPipe_" & CurrentComponentName
ServiceManager.ReportStatus(vbServiceStatusRunning)

NamedPipeServer.Start()
NamedPipeServer.ManualMessageLoopEnter()    ' blocks until ManualMessageLoopLeave
NamedPipeServer.Stop()

ServiceManager.ReportStatus(vbServiceStatusStopped)

' On the dispatcher thread (ITbService.ChangeState):
Select Case dwControl
    Case vbServiceControlStop, vbServiceControlShutdown
        ServiceManager.ReportStatus(vbServiceStatusStopPending)
        NamedPipeServer.ManualMessageLoopLeave()    ' wakes the service thread
End Select
```

- `EntryPoint` and `ChangeState` run on **different threads** sharing the `NamedPipeServer` field; `ChangeState` calls `ManualMessageLoopLeave` to wake the service thread.
- `ManualMessageLoopLeave` is the **only** way out of `ManualMessageLoopEnter` (no timeout). For pause/continue or custom codes, set a shared flag, then `Leave`, inspect the flag, and run the loop again or shut down (`TBSERVICE002`'s `IsPaused` / `IsStopping`). Running it again needs `Stop()` then `Start()` first, as `TBSERVICE002` does on every pass: only `Start()` on a stopped server clears `Quitting`, so a bare second `ManualMessageLoopEnter` returns after one message.
- **The client manager has no `ManualMessageLoopEnter` / `Leave`**: a client-only console or service host has `FreeThreadingEvents = True` or a message loop of its own.
- **The manager and the server each hold a reference to every connection** (their linked lists), released on disconnect or `Stop`. So a connection's `Class_Terminate` does not run when the consumer drops its reference: never write "or let it go out of scope" as an alternative to `AsyncClose`.
- **`NamedPipeClientManager.Stop` raises error 13 at its first line on BETA 1064, connected or not**: `Log "Clients-Stop.0"` binds to VBA's `Log` (no `Log` exists in the package), so the manager's `Stop` releases nothing and its `Class_Terminate` ends there, leaving the hidden window subclassed (`tbrun`, win32 and win64, IDE and exe). The pages say so in plain prose; the server's `Stop` has no `Log` call and works. A labelled callout waits for the reproducer (deferred-work report `Default-BuiltIn.BuiltIn.deferred.md`). Samples do not call the manager's `Stop`.
- `FreeThreadingEvents = False` (the default) is **required** for this pattern: events marshal to the thread inside `ManualMessageLoopEnter`.
- In a Form (`Sources\FORMS\InProcessNamedPipeServerForm.twin`) the form's own loop pumps the window: `Start()` in `Form_Load`, `Stop` in `Form_Unload`. Cross-reference both on `NamedPipeServer.md` so the reader sees the choice.
