---
title: WinNamedPipesLib Package
parent: Built-In Packages
nav_order: 9
permalink: /tB/Packages/WinNamedPipesLib/
has_toc: false
indexed_from: beta-x-1063
---

# WinNamedPipesLib Package
{: .no_toc }

The **WinNamedPipesLib** built-in package exposes Windows named pipes as twinBASIC objects with an asynchronous, IOCP-based I/O model. One process hosts a [**NamedPipeServer**](NamedPipeServer); other processes use a [**NamedPipeClientManager**](NamedPipeClientManager) to open one or more [**NamedPipeClientConnection**](NamedPipeClientConnection) instances to it. Writes complete in the background; messages and connection-lifecycle changes are delivered as events.

The package is a built-in package shipped with twinBASIC. Add it through Project → References... (**Ctrl-T**) → the **Available Packages** tab.

[Sample 22: Windows Service Complex Example](../../../Tutorials/Samples/Windows-Service-Complex) uses the package in two Windows services and in a form that talks to them, and its page explains the server, the client and the messages. The [Windows Services](../../../Tutorials/Services/) tutorials cover the services themselves.

* TOC
{:toc}

## Architecture

Two halves, each one user-instantiated coordinator class plus one per-connection class:

| Side    | Coordinator                                            | Per-connection                                                 |
|---------|--------------------------------------------------------|----------------------------------------------------------------|
| Server  | [**NamedPipeServer**](NamedPipeServer)                 | [**NamedPipeServerConnection**](NamedPipeServerConnection)     |
| Client  | [**NamedPipeClientManager**](NamedPipeClientManager)   | [**NamedPipeClientConnection**](NamedPipeClientConnection)     |

The server publishes a name (`PipeName = "MyService"` → Win32 path `\\.\pipe\MyService`) and returns a [**NamedPipeServerConnection**](NamedPipeServerConnection) for every client that connects. The client manager dials by the same name (with [**Connect**](NamedPipeClientManager#connect)) and returns a [**NamedPipeClientConnection**](NamedPipeClientConnection). The two ends are symmetric thereafter --- both expose `AsyncRead`, `AsyncWrite`, and `AsyncClose` with the same signatures.

Reads, writes, and connection completion all run through the same Windows I/O Completion Port (IOCP) infrastructure. Each coordinator class owns its own completion port, a configurable pool of worker threads ([**NumThreadsIOCP**](NamedPipeServer#numthreadsiocp)), and a hidden window used to marshal events back to the UI thread.

## Event delivery --- marshalled vs free-threaded

By default events fire on the main UI thread. The IOCP worker threads receive each completion, package the buffer, and `PostMessage` the result to a hidden `STATIC`-class window owned by the coordinator. The window's subclassed `WndProc` then raises the BASIC event from the message loop. This means the consuming process **must be pumping a Win32 message loop** for events to be delivered. Forms-based hosts already are; console hosts and Windows services are not. A host of that kind that runs a server needs either [**NamedPipeServer.ManualMessageLoopEnter**](NamedPipeServer#manualmessageloopenter) (and the matching `ManualMessageLoopLeave`) or `FreeThreadingEvents = True`. The [**NamedPipeClientManager**](NamedPipeClientManager) has no manual loop: a client-only host of that kind sets `FreeThreadingEvents = True`, or runs a message loop of its own on the thread that created the manager.

Setting [**FreeThreadingEvents**](NamedPipeServer#freethreadingevents) to **True** skips the marshalling round-trip and raises events directly from the IOCP worker thread. Performance is higher and there is no message-loop requirement, but the consumer's event handlers must be thread-safe --- multiple `ClientMessageReceived` events from different clients can fire concurrently, and global / class state touched from the handler is **not** protected by the implicit UI-thread serialisation that the default mode provides.

Set the flag before [**Start**](NamedPipeServer#start) (server side) or before [**Connect**](NamedPipeClientManager#connect) (client side). The server reads it again for every completion, so a change after **Start** applies to later completions and can race with completions already in progress. The client manager copies it to each connection that **Connect** creates, so a later change affects only connections opened after it.

## Hosting inside a Windows service
{: #service-host-idiom }

Windows services hosted through the [**WinServicesLib**](../WinServicesLib/) package run into the message-loop dependency described above when they also host a [**NamedPipeServer**](NamedPipeServer): the [**ITbService.EntryPoint**](../WinServicesLib/ITbService#entrypoint) thread is not pumping messages by default, so the marshalled-event delivery has nothing to dispatch through. The package provides [**NamedPipeServer.ManualMessageLoopEnter**](NamedPipeServer#manualmessageloopenter) / [**ManualMessageLoopLeave**](NamedPipeServer#manualmessageloopleave) for exactly this case.

The canonical pattern: [**ITbService.EntryPoint**](../WinServicesLib/ITbService#entrypoint) opens the server, transitions the service to `Running`, blocks inside [**ManualMessageLoopEnter**](NamedPipeServer#manualmessageloopenter), and only leaves the loop when [**ITbService.ChangeState**](../WinServicesLib/ITbService#changestate) --- running on the *other* (dispatcher) thread --- calls [**ManualMessageLoopLeave**](NamedPipeServer#manualmessageloopleave) on the same server instance.

```tb hidden concat_group=pipe-service-host
' Context for the sample below: the service class its two methods belong to.
[COMCreatable(False)]
Class PipeHostService
    Implements ITbService
```

```tb check_build concat_group=pipe-service-host
Private NamedPipeServer As NamedPipeServer     ' shared by the two threads

' On the service-entry-point thread:
Sub EntryPoint(ByVal ServiceManager As ServiceManager) _
        Implements ITbService.EntryPoint
    Set NamedPipeServer = New NamedPipeServer
    NamedPipeServer.PipeName = "MyServicePipe"

    ' (tell the SCM the service is running, then block on the message loop)
    ServiceManager.ReportStatus vbServiceStatusRunning
    NamedPipeServer.Start
    NamedPipeServer.ManualMessageLoopEnter      ' blocks until ManualMessageLoopLeave
    NamedPipeServer.Stop

    ServiceManager.ReportStatus vbServiceStatusStopped
End Sub

' On the dispatcher thread:
Sub ChangeState(ByVal ServiceManager As ServiceManager, _
                ByVal dwControl As ServiceControlCodeConstants, _
                ByVal dwEventType As Long, _
                ByVal lpEventData As LongPtr) _
        Implements ITbService.ChangeState
    Select Case dwControl
        Case vbServiceControlStop
            ServiceManager.ReportStatus vbServiceStatusStopPending
            NamedPipeServer.ManualMessageLoopLeave   ' wakes the service thread out of ManualMessageLoopEnter
    End Select
End Sub
```

```tb hidden concat_group=pipe-service-host
    ' The interface's third member.
    Sub StartupFailed(ByVal ServiceManager As ServiceManager) _
            Implements ITbService.StartupFailed
    End Sub
End Class
```

Three facts worth pulling out:

- The service entry-point and the control-code handler run on **different threads**. The shared [**NamedPipeServer**](NamedPipeServer) member field is what they coordinate through; the handler calls [**ManualMessageLoopLeave**](NamedPipeServer#manualmessageloopleave) on it to wake the entry-point.
- [**ManualMessageLoopLeave**](NamedPipeServer#manualmessageloopleave) is the only way to exit [**ManualMessageLoopEnter**](NamedPipeServer#manualmessageloopenter) cleanly. There is no timeout and no second blocking primitive. Services that need to react to other wake-up sources (e.g. a *Pause* control code) set a shared `Public` flag *then* call [**ManualMessageLoopLeave**](NamedPipeServer#manualmessageloopleave) to break out, inspect the flag, and run the loop again or proceed to shutdown. Running the loop again needs [**Stop**](NamedPipeServer#stop) and then [**Start**](NamedPipeServer#start) first: only **Start** clears the quit request that **ManualMessageLoopLeave** posted, so without them the second **ManualMessageLoopEnter** returns after the first message it dispatches. Sample 22 calls both on every pass of its outer loop.
- [**FreeThreadingEvents**](NamedPipeServer#freethreadingevents) = **False** (the default) is **required** for this pattern. Setting it to **True** would deliver events directly on the IOCP worker thread and bypass the manual loop entirely -- the pipe still works, but `ManualMessageLoopEnter` / `Leave` become irrelevant. Pick one mode and stay with it.

The non-service equivalent --- hosting the same [**NamedPipeServer**](NamedPipeServer) inside a Form --- is simpler: the Form's regular message loop pumps the marshalling window automatically, so the Form calls [**Start**](NamedPipeServer#start) in `Form_Load`, [**Stop**](NamedPipeServer#stop) in `Form_Unload`, and never touches [**ManualMessageLoopEnter**](NamedPipeServer#manualmessageloopenter) / [**ManualMessageLoopLeave**](NamedPipeServer#manualmessageloopleave). Either pattern works; the service-host pattern is the one that needs the manual pump.

Sample 22 has both: [A pipe server inside a service](../../../Tutorials/Samples/Windows-Service-Complex#a-pipe-server-inside-a-service) and [The same server in a form](../../../Tutorials/Samples/Windows-Service-Complex#the-same-server-in-a-form) explain them, and [Pause and continue](../../../Tutorials/Samples/Windows-Service-Complex#pause-and-continue) the flags that break out of the loop.

## Asynchronous reads

When [**ContinuouslyReadFromPipe**](NamedPipeServer#continuouslyreadfrompipe) is **True** (the default), the package keeps a read pending against every connection at all times --- the IOCP thread issues the next `AsyncRead` for a connection before it raises or posts each [**ClientMessageReceived**](NamedPipeServer#clientmessagereceived) / [**MessageReceived**](NamedPipeClientConnection#messagereceived) event. Set the flag to **False** to handle reads one-at-a-time: each event handler must then call [**NamedPipeServerConnection.AsyncRead**](NamedPipeServerConnection#asyncread) / [**NamedPipeClientConnection.AsyncRead**](NamedPipeClientConnection#asyncread) to receive the next message. This is useful for back-pressure when the consumer can't process messages as fast as they arrive.

## The cookie correlation pattern

Every [**AsyncRead**](NamedPipeServerConnection#asyncread) and [**AsyncWrite**](NamedPipeServerConnection#asyncwrite) accepts an optional *Cookie* of type **Variant**. Whatever value the caller passes in is round-tripped through the IOCP completion and re-emitted as the *Cookie* parameter of the matching [**ClientMessageReceived**](NamedPipeServer#clientmessagereceived) / [**ClientMessageSent**](NamedPipeServer#clientmessagesent) (or client-side [**MessageReceived**](NamedPipeClientConnection#messagereceived) / [**MessageSent**](NamedPipeClientConnection#messagesent)) event. Use this to correlate event callbacks with the calls that initiated them --- a per-request sequence number, a callback object, a key into a pending-replies dictionary.

```tb hidden concat_group=cookie-correlation
' Context for the sample below: the reply callback it stores, and the class it
' belongs to.
Interface IReplyHandler Extends stdole.IUnknown
    Sub HandleReply(ByVal Reply As String)
End Interface

[COMCreatable(False)]
Class RequestTracker
```

```tb check_build concat_group=cookie-correlation
Private WithEvents connection As NamedPipeClientConnection
Private pending As New Collection

Private Sub SendRequest(text As String, replyHandler As IReplyHandler)
    Dim cookie As Long = NextCookie()
    pending.Add replyHandler, CStr(cookie)
    connection.AsyncWrite Encode(text), cookie
End Sub

Private Sub connection_MessageReceived(ByRef Cookie As Variant, ByRef Data() As Byte)
    Dim handler As IReplyHandler = pending(CStr(Cookie))
    pending.Remove CStr(Cookie)
    handler.HandleReply Decode(Data)
End Sub
```

```tb hidden concat_group=cookie-correlation
    ' The three helpers the sample calls, which are the reader's own.
    Private Function NextCookie() As Long
    End Function

    Private Function Encode(ByVal Text As String) As Byte()
    End Function

    Private Function Decode(ByRef Data() As Byte) As String
    End Function
End Class
```

## Working with `Data() As Byte` in events

The *Data* parameter on [**ClientMessageReceived**](NamedPipeServer#clientmessagereceived) and [**MessageReceived**](NamedPipeClientConnection#messagereceived) is **not** a normal heap-allocated **Byte** array. The package constructs a custom `SAFEARRAY` whose backing memory points at the IOCP read buffer, then clears the array pointer at the end of the event handler so the buffer can be recycled. The values are valid *only* while the handler is on the stack.

> [!IMPORTANT]
> Copy the bytes out before the event handler returns if they are needed later. Storing the array reference in a module-level variable, a **Collection**, or a class field leaves a dangling pointer once the IOCP loop reuses the buffer for the next message.

For a fresh **Byte()** copy:

```tb check_build
Dim Data() As Byte     ' the event handler's own ByRef parameter
Dim Stored() As Byte
ReDim Stored(UBound(Data))
[_HiddenModule].vbaCopyBytes UBound(Data) + 1, VarPtr(Stored(0)), VarPtr(Data(0))
```

For a text payload, `StrConv(Data, vbUnicode)` (text in the system code page) or `StrConv(Data, vbFromUTF8)` (UTF-8 text) reads the bytes immediately and returns a new **String**.

## Recommended payload encoding: `PropertyBag`
{: #propertybag-carrier }

The package transports raw bytes; it is agnostic about what is inside them. For non-trivial protocols the recommended carrier is [**PropertyBag**](../VBRUN/PropertyBag/) --- twinBASIC's built-in keyed-property serialiser. Two reasons:

1. **`PropertyBag.Contents` deep-copies the bytes**, which is the simplest answer to the transient-`Data()` lifetime caveat above. Assigning *Data* to a fresh **PropertyBag**'s **Contents** captures the buffer in one step; the copy is safe to retain past the event handler.
2. **`PropertyBag` provides typed multi-field payloads** without the consumer having to design a wire protocol. Both sides agree on property names (e.g. `"CommandID"`, `"ResponseCommandID"`, `"Data"`) and **PropertyBag** handles the byte-level encoding.

```tb check_build
' Sender -- the client:
Private Sub AskForTheTime(ByVal connection As NamedPipeClientConnection)
    Dim request As New PropertyBag
    request.WriteProperty "CommandID", "WHAT_TIME_IS_IT"
    connection.AsyncWrite request.Contents
End Sub
```

```tb check_build
' Receiver -- the server:
Private Sub server_ClientMessageReceived( _
        Connection As NamedPipeServerConnection, _
        ByRef Cookie As Variant, _
        ByRef Data() As Byte)
    Dim incoming As New PropertyBag
    incoming.Contents = Data        ' deep-copies the bytes; safe to use past the handler

    Dim cmd As String = incoming.ReadProperty("CommandID")
    Select Case cmd
        Case "WHAT_TIME_IS_IT"
            Dim reply As New PropertyBag
            reply.WriteProperty "ResponseCommandID", cmd
            reply.WriteProperty "ResponseData", Time()
            Connection.AsyncWrite reply.Contents
    End Select
End Sub
```

Nothing in the package mandates **PropertyBag** --- raw `Byte()` works too, and a custom wire format may be the right answer for very high-throughput scenarios. The everyday case is well served by the **PropertyBag** convention, and it solves the transient-`Data()` problem without extra effort. [Answering requests with a PropertyBag](../../../Tutorials/Samples/Windows-Service-Complex#answering-requests-with-a-propertybag) and [Finding and talking to a pipe](../../../Tutorials/Samples/Windows-Service-Complex#finding-and-talking-to-a-pipe) show both ends in Sample 22.

## Closing a client connection

> [!IMPORTANT]
> The **`_README.txt`** states: *"you MUST call **AsyncClose** on the client side, otherwise the connection is left alive when the object goes out of scope"*.

Call [**AsyncClose**](NamedPipeClientConnection#asyncclose) before dropping the last reference to a [**NamedPipeClientConnection**](NamedPipeClientConnection). The [**NamedPipeClientManager**](NamedPipeClientManager) holds a reference of its own to every connection that [**Connect**](NamedPipeClientManager#connect) returns, and releases it only when the connection disconnects: [**Stop**](NamedPipeClientManager#stop) raises error 13 before it releases anything. Releasing the consumer's variable therefore does not terminate the object, and the pipe handle stays open.

## Discovering pipes

[**NamedPipeClientManager.FindNamedPipes**](NamedPipeClientManager#findnamedpipes) enumerates the named pipes published on the local machine, returning a **Collection** of **String** names that match an optional `*`/`?` wildcard pattern. The implementation is `FindFirstFileW("\\.\pipe\<Pattern>")` --- the package adds the `\\.\pipe\` prefix itself, so pass just the pipe name (`"MyService*"`, not `"\\.\pipe\MyService*"`).

Named pipes can appear and disappear at any time as their server processes start and stop, and the package does not publish an event for this. The canonical discovery loop is a low-frequency [**Timer**](../VB/Timer/) that repopulates a list and preserves the user's current selection --- a few seconds between polls is the typical interval; the underlying `FindFirstFileW` is cheap enough that nothing finer is required:

```tb check_build
Private manager As NamedPipeClientManager

Private Sub timerRefreshNamedPipes_Timer()
    Dim previousSelection As String = lstNamedPipes.List(lstNamedPipes.ListIndex)
    lstNamedPipes.Clear
    Dim restoredIndex As Long = -1
    Dim index As Long = 0
    Dim pipeName As Variant
    For Each pipeName In manager.FindNamedPipes("MyService_*")
        If pipeName = previousSelection Then restoredIndex = index
        lstNamedPipes.AddItem pipeName
        index = index + 1
    Next
    If restoredIndex <> -1 Then lstNamedPipes.ListIndex = restoredIndex
End Sub
```

## Known limitations

- **No `Error` event is raised.** None of the four classes raises an `Error` event. Recognised IOCP failures (`ERROR_BROKEN_PIPE`, `ERROR_OPERATION_ABORTED`) drop the connection silently through the normal [**ClientDisconnected**](NamedPipeServer#clientdisconnected) / [**Disconnected**](NamedPipeClientConnection#disconnected) path --- the consumer cannot distinguish a deliberate close from a transport failure. Worse, the client-side IOCP loop (`IOCPThreadClient` in `NamedPipeClientManager.twin`) contains a literal **Stop** statement on the branch for *unrecognised* error codes, which halts execution rather than reporting the error to consumer code.
- **A failed client connect raises no event.** [**Connect**](NamedPipeClientManager#connect) returns before the pipe is opened; an IOCP worker thread opens it afterwards. When the pipe does not exist, or all its instances are busy, that worker thread raises run-time error 5. Neither [**Connected**](NamedPipeClientConnection#connected) nor [**Disconnected**](NamedPipeClientConnection#disconnected) fires, and an error handler around the **Connect** call does not see the error. Check that the pipe is there with [**FindNamedPipes**](NamedPipeClientManager#findnamedpipes) before connecting.
- **Send is hard-capped at** [**MessageBufferSize**](NamedPipeServer#messagebuffersize) **bytes.** The receive path grows its buffer dynamically on `ERROR_MORE_DATA`, so reads of arbitrary size work. The send path does not: [**AsyncWrite**](NamedPipeServerConnection#asyncwrite) (and the client-side [**AsyncWrite**](NamedPipeClientConnection#asyncwrite)) copies the caller's `Byte()` *without a bounds-check* into a per-completion buffer sized at [**MessageBufferSize**](NamedPipeServer#messagebuffersize) (default **131072** bytes); the same applies to [**AsyncBroadcast**](NamedPipeServer#asyncbroadcast). A larger message overruns the buffer --- likely a crash or heap corruption rather than a clean error. Raise [**MessageBufferSize**](NamedPipeServer#messagebuffersize) above the largest expected message *before* the first [**Start**](NamedPipeServer#start) (server) or [**Connect**](NamedPipeClientManager#connect) (client). The value is read each time a buffer is allocated, so a change made later applies only to buffers allocated after it.

## Classes

- [NamedPipeServer](NamedPipeServer) -- the server: publishes a pipe name, hosts an IOCP loop, raises events for the lifecycle of every accepted client
  - *Fields:* [ContinuouslyReadFromPipe](NamedPipeServer#continuouslyreadfrompipe) -- whether a read is kept pending automatically after each received message; [FreeThreadingEvents](NamedPipeServer#freethreadingevents) -- whether events fire on the IOCP worker thread instead of the UI thread; [MessageBufferSize](NamedPipeServer#messagebuffersize) -- per-completion read / write buffer size in bytes; [NumThreadsIOCP](NamedPipeServer#numthreadsiocp) -- number of IOCP worker threads created by Start; [PipeName](NamedPipeServer#pipename) -- the leaf name the pipe is published under
  - *Events:* [ClientConnected](NamedPipeServer#clientconnected) -- fires when a client's ConnectNamedPipe completes; [ClientDisconnected](NamedPipeServer#clientdisconnected) -- fires when a client has dropped and all outstanding I/O has returned; [ClientMessageReceived](NamedPipeServer#clientmessagereceived) -- fires when a complete message has been read from a client; [ClientMessageSent](NamedPipeServer#clientmessagesent) -- fires when an AsyncWrite or AsyncBroadcast write has completed for a client; [ServerReady](NamedPipeServer#serverready) -- fires once, after Start, when all IOCP worker threads are ready and the first listener is published
  - *Methods:* [AsyncBroadcast](NamedPipeServer#asyncbroadcast) -- issues an AsyncWrite against every currently-connected client; [ManualMessageLoopEnter](NamedPipeServer#manualmessageloopenter) -- runs a Win32 message loop on the calling thread until ManualMessageLoopLeave is called; [ManualMessageLoopLeave](NamedPipeServer#manualmessageloopleave) -- posts a quit message to wake the ManualMessageLoopEnter loop from another thread; [New](NamedPipeServer#new) -- constructs the server in the not-yet-started state; [Start](NamedPipeServer#start) -- creates the IOCP port, starts worker threads, and publishes the pipe; [Stop](NamedPipeServer#stop) -- shuts down the server, cancels all I/O, and releases all resources
- [NamedPipeServerConnection](NamedPipeServerConnection) -- one server-side per-client connection; the **Connection** parameter of every `NamedPipeServer` event, with its own `AsyncRead` / `AsyncWrite` / `AsyncClose`
  - *Fields:* [CustomData](NamedPipeServerConnection#customdata) -- opaque per-connection slot for consumer-defined state; [Handle](NamedPipeServerConnection#handle) -- the underlying Win32 pipe handle for this connection; [IsConnected](NamedPipeServerConnection#isconnected) -- True while the client is connected; [IsOpening](NamedPipeServerConnection#isopening) -- True from the object's creation until its pipe instance is created and ConnectNamedPipe is issued
  - *Methods:* [AsyncClose](NamedPipeServerConnection#asyncclose) -- cancels all outstanding I/O and closes the pipe handle; [AsyncRead](NamedPipeServerConnection#asyncread) -- issues an asynchronous read against this connection; [AsyncWrite](NamedPipeServerConnection#asyncwrite) -- sends a message to this specific client; [New](NamedPipeServerConnection#new) -- constructs a connection object bound to the parent server's IOCP infrastructure (package-private)
- [NamedPipeClientManager](NamedPipeClientManager) -- the client-side coordinator; owns the IOCP loop and the [**Connect**](NamedPipeClientManager#connect) / [**Stop**](NamedPipeClientManager#stop) / [**FindNamedPipes**](NamedPipeClientManager#findnamedpipes) methods
  - *Fields:* [ContinuouslyReadFromPipe](NamedPipeClientManager#continuouslyreadfrompipe) -- whether each connection keeps a read pending automatically after every received message; [FreeThreadingEvents](NamedPipeClientManager#freethreadingevents) -- whether events fire on the IOCP worker thread instead of the UI thread; [MessageBufferSize](NamedPipeClientManager#messagebuffersize) -- per-completion read / write buffer size in bytes; [NumThreadsIOCP](NamedPipeClientManager#numthreadsiocp) -- number of IOCP worker threads created on the first Connect call
  - *Methods:* [Connect](NamedPipeClientManager#connect) -- opens an asynchronous connection to a named pipe and returns a NamedPipeClientConnection; [FindNamedPipes](NamedPipeClientManager#findnamedpipes) -- enumerates named pipes published on the local machine matching an optional wildcard pattern; [New](NamedPipeClientManager#new) -- constructs the manager and its hidden marshalling window in the not-yet-connected state; [Stop](NamedPipeClientManager#stop) -- meant to cancel all I/O, shut down the worker threads and release all resources; raises error 13 at its first statement instead
- [NamedPipeClientConnection](NamedPipeClientConnection) -- one client-side connection; exposes the `Connected` / `Disconnected` / `MessageReceived` / `MessageSent` events and the matching `AsyncRead` / `AsyncWrite` / `AsyncClose` methods
  - *Fields:* [CustomData](NamedPipeClientConnection#customdata) -- opaque per-connection slot for consumer-defined state; [Handle](NamedPipeClientConnection#handle) -- the underlying Win32 pipe handle for this connection; [PipeName](NamedPipeClientConnection#pipename) -- the leaf pipe name this connection was opened against
  - *Events:* [Connected](NamedPipeClientConnection#connected) -- fires once the asynchronous CreateFileW has succeeded and the pipe is ready; [Disconnected](NamedPipeClientConnection#disconnected) -- fires when the pipe has dropped and all outstanding I/O has returned; [MessageReceived](NamedPipeClientConnection#messagereceived) -- fires when a complete message has been read from the pipe; [MessageSent](NamedPipeClientConnection#messagesent) -- fires when a previously-issued AsyncWrite has completed
  - *Methods:* [AsyncClose](NamedPipeClientConnection#asyncclose) -- cancels all outstanding I/O and closes the pipe handle; [AsyncRead](NamedPipeClientConnection#asyncread) -- manually issues an asynchronous read against this connection; [AsyncWrite](NamedPipeClientConnection#asyncwrite) -- sends a message to the server; [New](NamedPipeClientConnection#new) -- constructs a connection object bound to the parent manager's IOCP infrastructure (package-private)
