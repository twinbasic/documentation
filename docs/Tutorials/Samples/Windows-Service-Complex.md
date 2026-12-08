---
title: "Sample 22: Windows Service Complex Example (inc Event Logging and IPC)"
parent: Samples
grand_parent: Tutorials
nav_order: 25
permalink: /Tutorials/Samples/Windows-Service-Complex
---

# Sample 22: Windows Service Complex Example (inc Event Logging and IPC)
{: .no_toc }

Sample 22 is a Windows service EXE that hosts two services in one process, writes to the Windows event log, and answers requests over named pipes, together with a form that installs, starts, stops and queries the services and talks to them through the pipes. It shows how the three packages **WinServicesLib**, **WinEventLogLib** and **WinNamedPipesLib** fit together: a message table for the event log, a pipe server that lives inside a service, pause and continue, and a pipe client in an ordinary form.

![The service test form: two services, each reported as not installed on this system, each with Install, Uninstall, Start and Stop buttons, and an empty list of discovered named pipes.](Images/Sample_22.png){:width="811" height="481"}

The sample's folder is [Sample 22. Windows Service Complex Example (inc Event Logging and IPC)](https://github.com/twinbasic/samples/tree/main/Sample%2022.%20%20%20%20Windows%20Service%20Complex%20Example%20%28inc%20Event%20Logging%20and%20IPC%29) in the samples repository. In the IDE, open it from **New / Open Project** > **Samples** ([Samples](../../tB/IDE/Starting/Samples)). [Sample 21](Windows-Service-Simple) shows the service basics on their own, and this page assumes them.

- TOC
{:toc}

## What it needs and how to run it

The sample is a Standard EXE project that references [**WinServicesLib**](../../tB/Packages/WinServicesLib/), [**WinEventLogLib**](../../tB/Packages/WinEventLogLib/) and [**WinNamedPipesLib**](../../tB/Packages/WinNamedPipesLib/). It holds these files:

- `Startup.twin`, with `Sub Main`.
- `SERVICES\TBSERVICE001.twin` and `SERVICES\TBSERVICE002.twin`, the two services.
- `MISC\MESSAGETABLE.twin` with `Resources\MESSAGETABLE\Strings.json`, the event-log messages.
- `FORMS\MainForm`, the control form, and `FORMS\InProcessNamedPipeServerForm`, a pipe server in a form.
- `MISC\MD5.twin`, a small MD5 routine that the services use to answer one request, and `MISC\APIs.twin`, the `Sleep` declaration.

Registering a service needs administrator rights, so the services install only from a built EXE:

1. Save the project and build it. Start the built EXE with **Run as administrator**. The form `MainForm` opens, because the EXE was not started as a service.
2. Choose **Install** for TBSERVICE001 and for TBSERVICE002. Each registers a service and, for TBSERVICE001, an event-log source.
3. Choose **Start** for each service. The label beside the buttons shows the live state, which the form refreshes on a timer.
4. A service that runs shows its pipe, `WaynesPipe_TBSERVICE001` or `WaynesPipe_TBSERVICE002`, in the list of discovered named pipes. Select a pipe to connect to it, and use the **Ask** buttons to send a request. The log under the list shows each step.
5. **Stop** ends a service. **Uninstall** removes it.
6. **Uninstall** leaves the event-log registrations in the registry, which point the Event Viewer at the built EXE. To remove them, run these two commands from a command prompt started as administrator:

   ```batch
   reg delete HKLM\SYSTEM\CurrentControlSet\Services\EventLog\Application\TBSERVICE001 /f
   reg delete HKLM\SYSTEM\CurrentControlSet\Services\EventLog\Application\TBSERVICE002 /f
   ```

   The second key exists only after **Uninstall** for TBSERVICE001, for a reason shown [below](#where-the-sample-is-loose). A command for a key that does not exist reports an error and changes nothing. The entries that the services wrote to the Application log stay: Event Viewer's **Clear Log** removes them, with every other entry of that log.

Started with **Start** in the IDE, the sample opens the same form, but **Install** refuses there with the message *Can't install from within the IDE*. The **Uninstall** buttons are not guarded. **Launch in-process named pipe server (for testing)** needs no service: it opens a second form that runs a pipe server inside the form's own process, and its pipe appears in the list too. That makes the pipe half of the sample usable without installing anything.

TBSERVICE002 can also be started, stopped, paused and continued from the **Services** application (`services.msc`) and with `sc`. TBSERVICE001 starts only when it is given a password as its start argument, which the form does: see [Refusing to start without a password](#refusing-to-start-without-a-password).

## Two services in one EXE

`Sub Main` configures two services. The configuration is the one of [Sample 21](Windows-Service-Simple#describing-the-service), repeated, with one change:

```tb inert=excerpt
With Services.ConfigureNew
    .Name = "TBSERVICE001"
    .Description = "TWINBASIC Test Service 1"
    .Type = tbServiceTypeShareProcess
    .InstallStartMode = tbServiceStartOnDemand
    .InstallCmdLine = """" & App.ModulePath & """ -startService"
    .InstanceCreator = New ServiceCreator(Of TBSERVICE001)
End With
```

[**tbServiceTypeShareProcess**](../../tB/Packages/WinServicesLib/Enumerations/ServiceTypeConstants#tbServiceTypeShareProcess) tells the system that several services of this EXE may run in one process. With it, TBSERVICE001 and TBSERVICE002 start and stop on their own, and each has its own **ServiceManager**, its own class instance and its own service thread. The second block has the same shape, with `TBSERVICE002` in the three places.

The sample shows the property that makes the system start another service first, commented out:

```tb
'.DependentServices = Array("TBSERVICE001")
```

[**DependentServices**](../../tB/Packages/WinServicesLib/ServiceManager#dependentservices) names services that must be running before this one starts, and the system starts them itself.

The branch at the end of `Main` is the one of Sample 21: a command line with `-startService` calls [**Services.RunServiceDispatcher**](../../tB/Packages/WinServicesLib/Services#runservicedispatcher), and any other start shows `MainForm`. The form is the interactive role of the EXE.

## A message table for the event log

The Windows event log stores a number for each event, and the text of the event comes from a message table in an EXE or DLL. The sample keeps the numbers and the texts in one JSON file, `Resources\MESSAGETABLE\Strings.json`:

```json resource=/Resources/MESSAGETABLE/Strings.json
{
    "events": [
        { "id": -1073610751, "name": "service_started",
          "LCID_0000": "%1 service started" },
        { "id": -1073610750, "name": "service_startup_failed",
          "LCID_0000": "%1 service startup failed" }
    ],
    "categories": [
        { "id": 1, "name": "status_changed", "LCID_0000": "Status Changed" }
    ]
}
```

(The file has three more events: `service_ended`, `service_stopping` and `service_paused_waiting`.) `MESSAGETABLE.twin` declares two enumerations with the [**PopulateFrom**](../../tB/Core/Attributes#populatefrom) attribute, and leaves their bodies empty:

```tb check_build projname=sample22-messagetable
[PopulateFrom("json", "/Resources/MESSAGETABLE/Strings.json", "events", "name", "id")]
Enum EVENTS
End Enum

[PopulateFrom("json", "/Resources/MESSAGETABLE/Strings.json", "categories", "name", "id")]
Enum CATEGORIES
End Enum
```

The compiler fills each enumeration from the file when it compiles: after that, `EVENTS` has the members `service_started`, `service_startup_failed` and the rest, with the values of their `id` fields. The same file also becomes the message table in the EXE, so the names, the numbers and the texts cannot drift apart. [Message resources](../../tB/Packages/WinEventLogLib/#message-resources) in the package reference explains the convention. The `%1` in a text receives the first extra string of the call that writes the event.

The module also holds the helper that the form calls when it installs a service:

```tb check_build projname=sample22-messagetable
Public Sub RegisterEventLog(ByVal LogPath As String)
    RegisterEventLogInternal(LogPath, GetDeclaredMaxEnumValue(Of CATEGORIES))
End Sub
```

[**RegisterEventLogInternal**](../../tB/Packages/WinEventLogLib/EventLogHelperPublic#registereventloginternal) writes the registry entries that point the Event Viewer at this EXE for the events of one source. [**GetDeclaredMaxEnumValue**](../../tB/Modules/HiddenModule/GetDeclaredMaxEnumValue) gives it the number of categories, as a compile-time value. The registration needs administrator rights, and it happens once, at installation. The Event Viewer shows no text for the events of a source that was never registered.

## The event log inside a service class

Each service class mixes the event log in, instead of holding an object and calling through it:

```tb
Class TBSERVICE001
    Implements ITbService
    Implements EventLog(Of MESSAGETABLE.EVENTS, MESSAGETABLE.CATEGORIES) Via EventLog = New EventLog(Of MESSAGETABLE.EVENTS, MESSAGETABLE.CATEGORIES)("Application\" & CurrentComponentName)
```

The second **Implements** line, with **Via**, is *composition delegation*. The class gets a private field named `EventLog` that holds a new [**EventLog**](../../tB/Packages/WinEventLogLib/EventLog), and the compiler forwards the members of **EventLog** to it. [**LogSuccess**](../../tB/Packages/WinEventLogLib/EventLog#logsuccess), [**LogFailure**](../../tB/Packages/WinEventLogLib/EventLog#logfailure) and [**Register**](../../tB/Packages/WinEventLogLib/EventLog#register) then read as the class's own methods. The event source is `Application\` followed by `CurrentComponentName`, the name of the class, so the source follows the class if it is renamed. The [composition-delegation idiom](../../tB/Packages/WinEventLogLib/#composition-delegation-idiom) and [**Implements**](../../tB/Core/Implements) describe the syntax; [Inheritance](../../Features/Language/Inheritance) describes composition in general.

A write is one line, with the event, the category, and the strings for the `%1` of the text:

```tb inert=excerpt
LogSuccess(service_started, status_changed, CurrentComponentName)
```

The method is called **LogSuccess** because the Windows constant for this entry type is `EVENTLOG_SUCCESS`, which the Event Viewer shows as *Information*. **LogFailure** writes an *Error* entry.

TBSERVICE002 makes the same declaration with `CurrentComponentName` alone as the source. A name without a backslash is placed under `Application` by the package, so the two are the same kind of source.

### Where the sample is loose

- **One event for everything.** The handlers of the pipe events, such as `NamedPipeServer_ClientConnected`, log `service_started` with a string that names the handler. The numbers and texts exist so that each event has a message of its own. Real code adds an entry to `Strings.json` for each thing it reports, such as `client_connected`, and logs that.
- **Only one source is registered.** The form calls `RegisterEventLog("Application\TBSERVICE001")` after installing TBSERVICE001. Nothing registers the source of TBSERVICE002, and the registration is what points the Event Viewer at the EXE's message strings. The handler of **Uninstall** for TBSERVICE001 calls `RegisterEventLog("Application\TBSERVICE002")`, which registers a source and removes none. A service that logs registers its source when it installs, and the installer for each service does so.
- **Nothing removes a registration.** The sample's **Uninstall** removes the service, and the event-log entries in the registry stay. Step 6 of [What it needs and how to run it](#what-it-needs-and-how-to-run-it) removes them by hand. An uninstaller deletes the source's key under `HKLM\SYSTEM\CurrentControlSet\Services\EventLog\`, which the package has no method for.

## A pipe server inside a service

Both services answer requests over a named pipe, so each declares a server with events:

```tb check_build
Public WithEvents NamedPipeServer As NamedPipeServer
```

A [**NamedPipeServer**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer) fires its events from a hidden window, on the thread that runs a Windows message loop. A service thread runs none. The package therefore offers a loop to enter by hand, and TBSERVICE001's `EntryPoint` uses it:

```tb inert=excerpt
Set NamedPipeServer = New NamedPipeServer
NamedPipeServer.PipeName = "WaynesPipe_" & CurrentComponentName

' Inform the OS that the service is now running
ServiceManager.ReportStatus(vbServiceStatusRunning)
LogSuccess(service_started, status_changed, CurrentComponentName)

NamedPipeServer.Start()
NamedPipeServer.ManualMessageLoopEnter()
NamedPipeServer.Stop()

ServiceManager.ReportStatus(vbServiceStatusStopped)
LogSuccess(service_ended, status_changed, CurrentComponentName)
```

The steps in order:

1. [**PipeName**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer#pipename) is the name that clients use. The prefix `WaynesPipe_` is how the form finds the pipes of this sample.
2. **ReportStatus** tells the system the service runs.
3. [**Start**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer#start) opens the pipe and starts the threads that serve it.
4. [**ManualMessageLoopEnter**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer#manualmessageloopenter) runs a message loop on the service thread, so the server's events can fire. It blocks until somebody calls **ManualMessageLoopLeave**. While it blocks, `EntryPoint` does nothing else, and every request is answered from inside the loop.
5. [**Stop**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer#stop) closes the pipe once the loop has ended.
6. The last **ReportStatus** reports the service as stopped, and `EntryPoint` returns.

The loop ends from the other thread. `ChangeState` runs on the dispatcher thread, and it sends the loop its end:

```tb inert=excerpt
Select Case dwControl
    Case vbServiceControlStop, vbServiceControlShutdown
        ServiceManager.ReportStatus(vbServiceStatusStopPending)
        NamedPipeServer.ManualMessageLoopLeave()
End Select
```

[**ManualMessageLoopLeave**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer#manualmessageloopleave) is the only call that ends the loop. The stop request is reported as pending first, because the service needs a moment to shut down, and `EntryPoint` reports *stopped* when it is done. The `NamedPipeServer` field is the shared object that lets the two threads meet, the same role that the `StopMe` flag has in Sample 21. [Hosting inside a Windows service](../../tB/Packages/WinNamedPipesLib/#service-host-idiom) is the package's description of this pattern.

> [!NOTE]
> The default [**FreeThreadingEvents**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer#freethreadingevents) value, **False**, is what this pattern depends on. With **True**, the events fire on the server's own worker threads and there is no need for the manual loop.

### A stop request can arrive early

`ChangeState` uses the `NamedPipeServer` field without looking at it. The field is set in `EntryPoint`, so a stop request that reaches the service before `EntryPoint` has set it, or after the start-up check described below failed, finds `Nothing`, and a call on `Nothing` raises an error. The sample works because that window is short. Real code guards the call:

```tb inert=excerpt
Case vbServiceControlStop, vbServiceControlShutdown
    ServiceManager.ReportStatus(vbServiceStatusStopPending)
    If NamedPipeServer IsNot Nothing Then
        NamedPipeServer.ManualMessageLoopLeave()
    End If
```

A stop request that arrives before the loop starts then has to be remembered by a flag that `EntryPoint` checks, or the service never leaves the loop. TBSERVICE002's `IsStopping` is that flag.

## Refusing to start without a password

TBSERVICE001 checks its start arguments before it does anything else:

```tb inert=excerpt
If Join(ServiceManager.LaunchArgs) <> "MySecretPassword" Then
    LogFailure(service_startup_failed, status_changed, "Incorrect password")
    Const MyErrorCode As Long = &H12345678
    ServiceManager.ReportStatus(vbServiceStatusStopped, MyErrorCode)
    Exit Sub
End If
```

[**LaunchArgs**](../../tB/Packages/WinServicesLib/ServiceManager#launchargs) holds the arguments that the start call passed. The form passes the password with [**Services.LaunchService**](../../tB/Packages/WinServicesLib/Services#launchservice), which takes the arguments after the service's name:

```tb check_build
Services.LaunchService("TBSERVICE001", "MySecretPassword")
```

A start with no arguments, such as **Start** in the Services application or `sc start TBSERVICE001`, ends at once with an error entry in the event log. The second argument of **ReportStatus**, here `&H12345678`, is the exit code that the system records for the stopped service: `sc query TBSERVICE001` shows it as `WIN32_EXIT_CODE`. The other ways to start a service pass arguments too: `sc start TBSERVICE001 MySecretPassword` starts it, and so does the **Start parameters** box on the service's **Properties** page in the Services application.

This is a demonstration of how arguments reach a service, and not a protection. The text is in the EXE, and anybody who can start the service can also pass it. Real code keeps unauthorised users from starting the service with the permissions of the service itself, or does not accept any request from the arguments at all. The sample makes the point that a service can read its arguments, and nothing more.

## Pause and continue

TBSERVICE002 supports *Pause* and *Continue*, and shows the longer form of the pattern. It sets one property at the top of `EntryPoint`:

```tb inert=excerpt
ServiceManager.SupportsPausing = True   ' in order to receive Pause/Continue events
```

[**SupportsPausing**](../../tB/Packages/WinServicesLib/ServiceManager#supportspausing) makes the system offer the Pause and Continue commands for the service, in the Services application and to [**Services.ControlService**](../../tB/Packages/WinServicesLib/Services#controlservice). The service class has two public flags that the threads share, and `EntryPoint` runs the message loop inside an outer loop:

```tb inert=excerpt
Public IsPaused As Boolean
Public IsStopping As Boolean

While IsStopping = False
    ServiceManager.ReportStatus(vbServiceStatusRunning)
    LogSuccess(service_started, status_changed, CurrentComponentName)

    NamedPipeServer.Start()
    NamedPipeServer.ManualMessageLoopEnter()
    NamedPipeServer.Stop()

    If IsPaused = True Then
        ServiceManager.ReportStatus(vbServiceStatusPaused)
        LogSuccess(service_paused_waiting, status_changed, CurrentComponentName)
        Do While IsPaused
            Sleep(500)
        Loop
    End If
End While
```

`ChangeState` sets the flags and wakes the loop:

```tb inert=excerpt
Case vbServiceControlPause
    If IsPaused = False Then
        ServiceManager.ReportStatus(vbServiceStatusPausePending)
        IsPaused = True
        NamedPipeServer.ManualMessageLoopLeave()
    End If

Case vbServiceControlContinue
    If IsPaused = True Then
        ServiceManager.ReportStatus(vbServiceStatusContinuePending)
        IsPaused = False
    End If
```

The rules are these:

- **ManualMessageLoopLeave** is the only way out of the loop, so a pause has to use it too. The flag says *why* the loop ended, and `EntryPoint` reads it after the loop and chooses between pausing and stopping.
- A pause stops the server. `Stop` runs, the service answers no request while it is paused, and `Start` runs again after *Continue*.
- *Continue* sets only the flag. The inner `Do While IsPaused` loop sees it, and the outer loop reports *running* and starts the server again.
- Stop clears `IsPaused` as well as setting `IsStopping`, so that a service that is paused ends too.

The pause loop is the sample's weak part, and it says so in a comment: *You wouldn't do it like this in a real application. You'd likely use OS provided events (CreateEvent/WaitForSingleObject etc)*. The loop wakes every half second to look at a flag. The event technique of [Sample 21](Windows-Service-Simple#a-shortcut-to-avoid) replaces it with a wait that ends when `ChangeState` signals the event for *Continue* or *Stop*.

## Answering requests with a PropertyBag

A pipe carries bytes. The sample puts a request in a [**PropertyBag**](../../tB/Packages/VBRUN/PropertyBag/) and sends the bag's bytes, so that a message can hold several named values without a format of the sample's own. The server's reply to a request begins in the [**ClientMessageReceived**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer#clientmessagereceived) event:

```tb inert=excerpt
Private Sub NamedPipeServer_ClientMessageReceived(Connection As NamedPipeServerConnection, Cookie As Variant, Data() As Byte)
    Dim propertyBag As New PropertyBag
    propertyBag.Contents = Data

    Dim responseString As String
    Dim requestCommandID As String = propertyBag.ReadProperty("CommandID")

    Select Case requestCommandID
        Case "WHAT_IS_YOUR_NAME"
            responseString = "TBSERVICE001"
        Case "WHAT_TIME_IS_IT"
            responseString = Time()
        Case "CALCULATE_MD5"
            responseString = CryptoMd5Text(propertyBag.ReadProperty("Data"))
        Case "QUIT"
            NamedPipeServer.ManualMessageLoopLeave()
            Exit Sub
        Case Else
            responseString = "Unknown CommandID"
    End Select

    Dim propertyBagResponse As New PropertyBag
    propertyBagResponse.WriteProperty("ResponseCommandID", requestCommandID)
    propertyBagResponse.WriteProperty("ResponseData", responseString)
    Connection.AsyncWrite(propertyBagResponse.Contents)
End Sub
```

Three details matter.

- **The first statement copies the data.** *Data* is not an ordinary array. It points into a buffer that the server reuses as soon as the event returns, so its bytes are valid only inside the handler. Assigning it to [**Contents**](../../tB/Packages/VBRUN/PropertyBag/#contents) makes a copy that stays valid. This is the reason the package recommends **PropertyBag** as a carrier: see [Working with `Data() As Byte` in events](../../tB/Packages/WinNamedPipesLib/#working-with-data-as-byte-in-events) and [Recommended payload encoding](../../tB/Packages/WinNamedPipesLib/#propertybag-carrier).
- **A reply goes back to the connection that asked.** The *Connection* argument is the [**NamedPipeServerConnection**](../../tB/Packages/WinNamedPipesLib/NamedPipeServerConnection) of one client, and [**AsyncWrite**](../../tB/Packages/WinNamedPipesLib/NamedPipeServerConnection#asyncwrite) sends to it and returns at once. The [**ClientMessageSent**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer#clientmessagesent) event reports that the write is done.
- **The commands are the sample's own.** `WHAT_IS_YOUR_NAME`, `WHAT_TIME_IS_IT` and `CALCULATE_MD5` are strings that the sample's server and form agree on, and `CryptoMd5Text` is a routine in the sample's `MD5.twin`, not part of any package. `QUIT` lets a client end the service's message loop: TBSERVICE001 then stops, and TBSERVICE002 stops too. Any client that connects can send it, which is fine for a demonstration and wrong for a service whose pipe is open to other programs.

`CryptoMd5Text` does not return the MD5 of its text: for `Hello` it returns `bd18c1af56d5ab9fe86c9a48114aae58`, where the MD5 is `8b1a9953c4611296a827abf8c47804d7`. Its rotation, `(lE << lS) Or (lE >> (32 - lS))`, assumes that `>>` fills with zeros, and on a **Long** [**>>**](../../tB/Core/RightShift) copies the sign bit. [**ShiftUnsignedRight**](../../tB/Modules/Math/ShiftUnsignedRight) fills with zeros. The request and the reply are correct; only the digest is wrong.

## The control form

`MainForm` is a pipe client and a service controller in one form. Its two jobs use different parts of the packages.

### Finding and talking to a pipe

A timer calls [**FindNamedPipes**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientManager#findnamedpipes) every second and fills a list box with the pipes that match `WaynesPipe_*`. It keeps the user's selection across the refresh. The pipe names are not announced by any event, so the form polls: see [Discovering pipes](../../tB/Packages/WinNamedPipesLib/#discovering-pipes).

Choosing a pipe connects to it:

```tb inert=excerpt
Private NamePipeClients As New NamedPipeClientManager
Public WithEvents SelectedNamedPipe As NamedPipeClientConnection

Set SelectedNamedPipe = NamePipeClients.Connect(namedPipe)
```

[**Connect**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientManager#connect) returns a [**NamedPipeClientConnection**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientConnection). The variable is declared **WithEvents**, so the form's handlers for [**Connected**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientConnection#connected), [**Disconnected**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientConnection#disconnected), [**MessageReceived**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientConnection#messagereceived) and [**MessageSent**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientConnection#messagesent) write the log under the list. A form pumps messages by itself, so the client needs no manual loop.

Each **Ask** button builds a request the same way the server reads it, and sends it:

```tb inert=excerpt
Dim propertyBag As New PropertyBag
propertyBag.WriteProperty("CommandID", "CALCULATE_MD5")
propertyBag.WriteProperty("Data", "Hello")
SelectedNamedPipe.AsyncWrite propertyBag.Contents
```

The reply arrives in `SelectedNamedPipe_MessageReceived`, where the form copies *Data* into a **PropertyBag** as the server does and reads `ResponseCommandID` and `ResponseData`.

**Disconnect** calls [**AsyncClose**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientConnection#asyncclose). A client closes its connection when it is done, and `lstNamedPipes_Click` closes the previous connection before it opens a new one.

### Controlling the services

The form uses four calls of the **Services** object:

```tb check_build
Services.LaunchService("TBSERVICE002")
Services.ControlService("TBSERVICE002", vbServiceControlStop)
Services.GetConfiguredService("TBSERVICE002").Install
Services.GetConfiguredService("TBSERVICE002").Uninstall
```

[**LaunchService**](../../tB/Packages/WinServicesLib/Services#launchservice) and [**ControlService**](../../tB/Packages/WinServicesLib/Services#controlservice) talk to the system's service database. They start a service and send it a control code by its name, without the form having started the process. [**GetConfiguredService**](../../tB/Packages/WinServicesLib/Services#getconfiguredservice) finds the **ServiceManager** that `Main` configured, and **Install** and **Uninstall** act on it. Inside the IDE the install handlers raise error 5 with their own message before they call **Install**.

The live state comes from [**QueryStateOfService**](../../tB/Packages/WinServicesLib/Services#querystateofservice):

```tb inert=excerpt
With Services.QueryStateOfService(ServiceName)
    ButtonStart.Enabled = .CurrentState = vbServiceStatusStopped
    ButtonStop.Enabled = .CurrentState <> vbServiceStatusStopped

    Return .CurrentStateText & If(.ProcessId <> 0, " (ProcessId " & .ProcessId & ")", "")
End With
```

The call returns a [**ServiceState**](../../tB/Packages/WinServicesLib/ServiceState), a snapshot of the state at that moment. The form asks again on each tick of a timer instead of holding the object. A service that is not installed raises error 5, and the function's `On Error` handler turns that into the text *ERROR* and disables both buttons, so a service not installed shows no live state.

## The same server in a form

`InProcessNamedPipeServerForm` is the same server, in an ordinary form. It starts the server when the form loads, and stops it when the form unloads:

```tb inert=excerpt
Private Sub Form_Load()
    Randomize
    Dim pipeName As String = "WaynesPipe_INPROC_WAYNE" & Int(Rnd() * 9999)
    Set Server = New NamedPipeServer
    Server.PipeName = pipeName
    Server.Start()
End Sub

Private Sub Form_Unload(Cancel As Integer)
    If Server IsNot Nothing Then
        Server.Stop
        Set Server = Nothing
    End If
End Sub
```

There is no `ManualMessageLoopEnter`. The form's own message loop delivers the events, which is why this half of the sample works in the IDE. A random pipe name keeps several forms from taking the same name. The handler of `QUIT` here calls [**AsyncClose**](../../tB/Packages/WinNamedPipesLib/NamedPipeServerConnection#asyncclose) on the connection, which drops that one client, and `Server_ClientDisconnected` unloads the form.

The form and the service answer the same commands in the same words, so one client works against both. Comparing the two handlers shows what the service adds: it needs the manual loop, the two-thread coordination, and the status reports around the server, and the handlers themselves are the same.

## Where to go next

- [Sample 21: Windows Service Simple Example](Windows-Service-Simple) --- the smallest service, and the event-object technique for waiting.
- [A first service](../Services/First-Service) --- a service built from an empty project, and [Debugging a service](../Services/Debugging) --- what runs in the IDE, and how to examine a service that runs.
- The packages: [**WinServicesLib**](../../tB/Packages/WinServicesLib/), [**WinEventLogLib**](../../tB/Packages/WinEventLogLib/) and [**WinNamedPipesLib**](../../tB/Packages/WinNamedPipesLib/). Each one's overview has the pattern that this sample uses: the [service-host idiom](../../tB/Packages/WinNamedPipesLib/#service-host-idiom), the [composition-delegation idiom](../../tB/Packages/WinEventLogLib/#composition-delegation-idiom) and the [two-thread split](../../tB/Packages/WinServicesLib/#two-thread-split).
- [**EventLog**](../../tB/Packages/WinEventLogLib/EventLog), [**NamedPipeServer**](../../tB/Packages/WinNamedPipesLib/NamedPipeServer) and [**NamedPipeClientManager**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientManager) for the members used above.
- [Samples](../../tB/IDE/Starting/Samples) --- what each sample needs before it runs.
