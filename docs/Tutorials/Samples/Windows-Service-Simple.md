---
title: "Sample 21: Windows Service Simple Example"
parent: Samples
grand_parent: Tutorials
nav_order: 24
permalink: /Tutorials/Samples/Windows-Service-Simple
---

# Sample 21: Windows Service Simple Example
{: .no_toc }

Sample 21 is the smallest Windows service the IDE ships: one EXE that installs itself as a service, and a service that runs for 15 seconds and stops. It teaches the parts every service made with the **WinServicesLib** package has --- describing a service to the system, telling the EXE whether it was started as a service, the **ITbService** interface, and the two threads a service runs on.

![The message box the sample shows when it runs in the IDE: "This is a service EXE. To install, compile and run as admin."](Images/Sample_21.png){:width="337" height="144"}

The sample's folder is [Sample 21. Windows Service Simple Example](https://github.com/twinbasic/samples/tree/main/Sample%2021.%20%20%20%20Windows%20Service%20Simple%20Example) in the samples repository. In the IDE, open it from **New / Open Project** > **Samples** ([Samples](../../tB/IDE/Starting/Samples)).

- TOC
{:toc}

## What it needs and how to run it

The sample is a Standard EXE project that references the [**WinServicesLib**](../../tB/Packages/WinServicesLib/) package. It has three source files: `Startup.twin` with `Sub Main`, `TBSERVICE000.twin` with the service, and `APIs.twin` with one API declaration, `Sleep`. Its resources include an application manifest that asks for administrator rights.

Registering a service changes the system's service database, so it needs administrator rights, and it works only from a built EXE:

1. Save the project, so that a `Build` folder can exist beside it, and build it.
2. Start the built EXE with **Run as administrator**.
3. When the message box asks *This is a service EXE. Self-install now?*, answer **Yes**. The EXE registers the service `TBSERVICE000`.
4. Start the service from the **Services** application (`services.msc`) or with `sc start TBSERVICE000` in a command prompt started as administrator. The service reports that it is running, waits 15 seconds, and stops by itself. Stopping it earlier from the same tools works too.

Started with **Start** in the IDE, the sample shows only a message box that says to compile and run as administrator, and ends. The IDE is not a service host, and it is rarely elevated.

The sample has no command that removes the service. To remove it, run `sc delete TBSERVICE000` from a command prompt started as administrator. `Startup.twin` does declare a `Sub UninstallServices` that calls **Services.UninstallAll**, but nothing in the sample calls it.

## One EXE, two roles

A Windows service is a program that the *Service Control Manager* (SCM) starts and supervises. With twinBASIC the same EXE plays two roles: the SCM starts it as a service host, and a person starts it to install the service. `Sub Main` has to tell the two apart, and the sample does so with a command-line switch.

```tb check_build
Public Sub Main()
    With Services.ConfigureNew
        .Name = "TBSERVICE000"
        ' ...
    End With

    If InStr(Command, "-startService") > 0 Then
        Services.RunServiceDispatcher()
    Else
        If App.IsInIDE Then
            MsgBox "This is a service EXE.  To install, compile and run as admin."
        Else
            If MsgBox("This is a service EXE.  Self-install now?", vbYesNo) = vbYes Then
                InstallServices()
            End If
        End If
    End If
End Sub
```

[**Command**](../../tB/Modules/Interaction/Command) returns the command line. When it holds `-startService`, the SCM started the EXE, and `Main` calls [**Services.RunServiceDispatcher**](../../tB/Packages/WinServicesLib/Services#runservicedispatcher). That call blocks until the system ends the service host. It hands the main thread to the SCM, which starts the service when asked and delivers its control codes. Without the switch, a person started the EXE, and `Main` offers to install.

Two rules follow from this structure, and both hold for every service:

- The configuration, the call to **ConfigureNew**, runs before the `If`. Both roles need it: the installer reads it to register the service, and the dispatcher reads it to find the class to create.
- [**App.IsInIDE**](../../tB/Packages/AppGlobalClassObject/_App/IsInIDE) keeps the installation from being attempted inside the IDE.

## Describing the service

[**Services.ConfigureNew**](../../tB/Packages/WinServicesLib/Services#configurenew) returns a [**ServiceManager**](../../tB/Packages/WinServicesLib/ServiceManager) that holds the description of one service. The sample fills it in a [**With**](../../tB/Core/With) block:

```tb check_build
With Services.ConfigureNew
    .Name = "TBSERVICE000"
    .Description = "TWINBASIC Test Service 0"
    .Type = tbServiceTypeOwnProcess
    .InstallStartMode = tbServiceStartOnDemand
    .InstallCmdLine = """" & App.ModulePath & """ -startService"
    .InstanceCreator = New ServiceCreator(Of TBSERVICE000)
End With
```

Each line sets one property:

- [**Name**](../../tB/Packages/WinServicesLib/ServiceManager#name) and [**Description**](../../tB/Packages/WinServicesLib/ServiceManager#description) are what the Services application lists.
- [**Type**](../../tB/Packages/WinServicesLib/ServiceManager#type) is [**tbServiceTypeOwnProcess**](../../tB/Packages/WinServicesLib/Enumerations/ServiceTypeConstants#tbServiceTypeOwnProcess): the service has an EXE process to itself. [Sample 22](Windows-Service-Complex) shares one process between two services.
- [**InstallStartMode**](../../tB/Packages/WinServicesLib/ServiceManager#installstartmode) set to [**tbServiceStartOnDemand**](../../tB/Packages/WinServicesLib/Enumerations/ServiceStartConstants#tbServiceStartOnDemand) means the system does not start the service by itself. Somebody starts it, as step 4 above does.
- [**InstallCmdLine**](../../tB/Packages/WinServicesLib/ServiceManager#installcmdline) is the command line that the system stores with the service, and uses each time it starts the EXE. The sample adds the `-startService` switch that `Main` tests for. The quotes are doubled so that a path with spaces in [**App.ModulePath**](../../tB/Packages/AppGlobalClassObject/_App/ModulePath) stays one argument.
- [**InstanceCreator**](../../tB/Packages/WinServicesLib/ServiceManager#instancecreator) tells the dispatcher which class to create. [**ServiceCreator(Of T)**](../../tB/Packages/WinServicesLib/ServiceCreator) is a generic class, and its type argument is the class that implements the service.

Nothing in the configuration contacts the system. It describes the service in memory, and the later calls use it.

## Installing the service

`InstallServices` calls [**Services.InstallAll**](../../tB/Packages/WinServicesLib/Services#installall), which calls [**ServiceManager.Install**](../../tB/Packages/WinServicesLib/ServiceManager#install) for every configured service:

```tb check_build
Public Sub InstallServices()
    Services.InstallAll()
End Sub
```

**Install** registers the service under the configured name. It raises run-time error 5 when the process has no administrator rights, which is why the sample never offers the installation inside the IDE. A service with the same name that exists already is replaced, so installing twice is safe.

## The service class

The class named in **ServiceCreator(Of T)** implements [**ITbService**](../../tB/Packages/WinServicesLib/ITbService) with [**Implements**](../../tB/Core/Implements). The interface has three methods, and the sample's class supplies all of them:

```tb check_build
[COMCreatable(False)]
Class TBSERVICE000
    Implements ITbService

    Public StopMe As Boolean

    Sub EntryPoint(ByVal ServiceManager As ServiceManager) _
            Implements ITbService.EntryPoint
        ' ...
    End Sub

    Sub StartupFailed(ByVal ServiceManager As ServiceManager) _
            Implements ITbService.StartupFailed
        ' log the error
    End Sub

    Sub ChangeState(ByVal ServiceManager As ServiceManager, _
            ByVal dwControl As ServiceControlCodeConstants, _
            ByVal dwEventType As Long, ByVal lpEventData As LongPtr) _
            Implements ITbService.ChangeState
        ' ...
    End Sub
End Class
```

The [**COMCreatable(False)**](../../tB/Core/Attributes) attribute keeps the class from being created from outside the project. Only the dispatcher creates it, through the **ServiceCreator**.

[**EntryPoint**](../../tB/Packages/WinServicesLib/ITbService#entrypoint) is the service's body. The service is running while it runs. [**StartupFailed**](../../tB/Packages/WinServicesLib/ITbService#startupfailed) is called when the package cannot connect the service to the SCM. The sample leaves it empty, with a comment, and [Sample 22](Windows-Service-Complex) writes an event-log entry there. [**ChangeState**](../../tB/Packages/WinServicesLib/ITbService#changestate) receives the control codes that the SCM sends.

## Reporting the state

The SCM does not know what the service is doing. The service tells it with [**ServiceManager.ReportStatus**](../../tB/Packages/WinServicesLib/ServiceManager#reportstatus), and `EntryPoint` is responsible for two reports:

```tb inert=excerpt
Sub EntryPoint(ByVal ServiceManager As ServiceManager) _
        Implements ITbService.EntryPoint

    ServiceManager.ReportStatus(vbServiceStatusRunning)

    Dim count As Long
    For count = 1 To 15
        If StopMe = True Then Exit For
        Sleep(1000)
    Next

    ServiceManager.ReportStatus(vbServiceStatusStopped)
End Sub
```

The package reports [**vbServiceStatusStartPending**](../../tB/Packages/WinServicesLib/Enumerations/ServiceStatusConstants#vbServiceStatusStartPending) itself, just before it calls `EntryPoint`. The method then reports [**vbServiceStatusRunning**](../../tB/Packages/WinServicesLib/Enumerations/ServiceStatusConstants#vbServiceStatusRunning) when the service is ready, and [**vbServiceStatusStopped**](../../tB/Packages/WinServicesLib/Enumerations/ServiceStatusConstants#vbServiceStatusStopped) as its last act. The service ends when `EntryPoint` returns.

The loop stands for the service's real work. This one does nothing but wait: it counts to 15 in one-second steps, which is why the service stops by itself after 15 seconds.

## Two threads

The most important fact about a service is that its two main methods run on different threads. `EntryPoint` runs on the *service thread*. `ChangeState` runs on the EXE's main thread, the one blocked in **RunServiceDispatcher**, because that is the thread the SCM talks to. A stop request therefore arrives while `EntryPoint` is busy, and the two methods have to communicate through something both can see. The sample uses a public field of the class:

```tb inert=excerpt
Sub ChangeState(ByVal ServiceManager As ServiceManager, _
        ByVal dwControl As ServiceControlCodeConstants, _
        ByVal dwEventType As Long, ByVal lpEventData As LongPtr) _
        Implements ITbService.ChangeState

    ' WARNING: this request comes through on the main thread, not the service thread
    Select Case dwControl
        Case vbServiceControlStop, vbServiceControlShutdown
            StopMe = True

        Case vbServiceControlInterrogate
    End Select
End Sub
```

A [**Select Case**](../../tB/Core/Select-Case) on *dwControl*, a [**ServiceControlCodeConstants**](../../tB/Packages/WinServicesLib/Enumerations/ServiceControlCodeConstants) value, picks the request. For *stop* and *shutdown* the method sets `StopMe`, and the `For` loop in `EntryPoint` sees it at its next pass and exits. *Interrogate* asks the service to report its state again. The SCM already holds the last report, so the sample lets the empty `Case` ignore it.

[Two threads](../../tB/Packages/WinServicesLib/#two-thread-split) describes the split in the package reference.

### A shortcut to avoid

The sample's own comment says what it does not show: *In a real world implementation, you'll probably use a Windows event (e.g. CreateEvent + WaitForSingleObject in the service thread)*. The `StopMe` flag works, but it has two weaknesses:

- The service notices a stop request only when the loop next looks at the flag, up to one second later. A service whose work blocks for longer, in a read or a wait, notices it even later.
- The service thread keeps running and sleeping while it waits, instead of resting until there is something to do.

A Windows *event object* removes both. The service thread waits on the event, and `ChangeState` signals it. The wait ends the moment the event is signalled, or after 15 seconds, whichever comes first:

```tb check_build
Private Declare PtrSafe Function CreateEventW Lib "kernel32" ( _
    ByVal lpEventAttributes As LongPtr, ByVal bManualReset As Long, _
    ByVal bInitialState As Long, ByVal lpName As LongPtr) As LongPtr
Private Declare PtrSafe Function SetEvent Lib "kernel32" (ByVal hEvent As LongPtr) As Long
Private Declare PtrSafe Function WaitForSingleObject Lib "kernel32" ( _
    ByVal hHandle As LongPtr, ByVal dwMilliseconds As Long) As Long
Private Declare PtrSafe Function CloseHandle Lib "kernel32" (ByVal hObject As LongPtr) As Long

Private StopEvent As LongPtr

Private Sub Class_Initialize()
    StopEvent = CreateEventW(0, 1, 0, 0)    ' manual reset, not signalled
End Sub

Private Sub Class_Terminate()
    CloseHandle(StopEvent)
End Sub

Sub EntryPoint(ByVal ServiceManager As ServiceManager) _
        Implements ITbService.EntryPoint
    ServiceManager.ReportStatus(vbServiceStatusRunning)
    Call WaitForSingleObject(StopEvent, 15000)
    ServiceManager.ReportStatus(vbServiceStatusStopped)
End Sub

' in ChangeState:
'     Case vbServiceControlStop, vbServiceControlShutdown
'         Call SetEvent(StopEvent)
```

The event is created in `Class_Initialize`, so a stop request that arrives early finds it. [Windows API](../Windows-API) and the [API declarations](../../Features/Advanced/API-Declarations) page explain the `Declare` lines.

A service that reports a long start-up passes a wait hint with [**vbServiceStatusStartPending**](../../tB/Packages/WinServicesLib/Enumerations/ServiceStatusConstants#vbServiceStatusStartPending), and one that takes time to stop reports [**vbServiceStatusStopPending**](../../tB/Packages/WinServicesLib/Enumerations/ServiceStatusConstants#vbServiceStatusStopPending) from `ChangeState` first, as Sample 22 does.

## Calling the API with `Sleep`

`APIs.twin` declares the one API function the sample calls:

```tb check_build
Public DeclareWide PtrSafe Sub Sleep Lib "kernel32.dll" (ByVal dwMilliseconds As Long)
```

[**DeclareWide**](../../Features/Advanced/API-Declarations#declarewide) stands in place of **Declare** and turns off the conversion of strings between ANSI and Unicode. **Sleep** takes no string, so it makes no difference here.

## Where to go next

- [Sample 22: Windows Service Complex Example](Windows-Service-Complex) --- two services in one process, event logging, and named pipes.
- [A first service](../Services/First-Service) --- a service built from an empty project, with switches that install and remove it, and [Debugging a service](../Services/Debugging) --- what runs in the IDE, and how to examine a service that runs.
- The [**WinServicesLib**](../../tB/Packages/WinServicesLib/) package: its overview, the lifecycle of a service, and the reference pages for [**Services**](../../tB/Packages/WinServicesLib/Services), [**ServiceManager**](../../tB/Packages/WinServicesLib/ServiceManager), [**ITbService**](../../tB/Packages/WinServicesLib/ITbService), [**ServiceState**](../../tB/Packages/WinServicesLib/ServiceState) and the [enumerations](../../tB/Packages/WinServicesLib/Enumerations/).
- [Samples](../../tB/IDE/Starting/Samples) --- what each sample needs before it runs.
