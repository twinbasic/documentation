---
title: A first service
parent: Windows Services
grand_parent: Tutorials
nav_order: 1
permalink: /Tutorials/Services/First-Service
---

# A first service
{: .no_toc }

This tutorial builds a Windows service from an empty Standard EXE project. The service writes a line to a log file every five seconds until it is stopped. You install it, start it, stop it and remove it, all with a few commands. The code is in three files, and it has every part that a twinBASIC service needs.

- TOC
{:toc}

## What you need

- twinBASIC, and the **WinServicesLib** package that ships with it.
- Administrator rights on the computer. Installing a service, starting it and removing it change the system's service database, and Windows allows that only to a program that runs as administrator. Writing and building the project needs no such rights.

A Windows service is a program that the *Service Control Manager* (SCM) starts and supervises. It has no window, it runs whether or not anybody is logged on, and it runs under its own account: here, the built-in *LocalSystem* account. The SCM starts and stops it when a person or a program asks it to, or when Windows starts.

## Create the project

1. Choose **File → New Project...**, select the **Standard EXE** card and press **Open**. In the **New Project Options** box, type `FirstService` as the **Project Name**, and press **Continue**. [New Project](../../tB/IDE/Starting/New-Project#new-project-options) describes the box.
2. A service has no form. In the Project Explorer, right-click `Form1.tbform`, choose **Delete Permanently**, and choose **Delete Both** in the box that asks, so that `Form1.twin` goes too. [Delete](../../tB/IDE/Projects/Files-and-Folders#delete) describes the box.
3. Add the package. Open **Project → References...** (<kbd>Ctrl</kbd>+<kbd>T</kbd>), select the **Available Packages** tab, tick **twinBASIC - WinServicesLib**, the row whose library symbol is **WinServicesLib**, and press **Apply Changes**. [References and packages](../../tB/IDE/Projects/References-and-Packages#available-packages) describes the tab.
4. Add the files. Right-click the `Sources` folder and choose **Add → Add Module (.TWIN supporting Unicode)** twice, naming the modules `Startup` and `Heartbeat`, then **Add → Add Class (.TWIN supporting Unicode)**, naming the class `HeartbeatService`. [Adding files](../../tB/IDE/Projects/Adding-Files) describes the menu.

   Do not give the class the project's name. The project's name is a namespace in the code, and a class named `FirstService` in the project `FirstService` does not compile: the compiler reports *TB5139 [FirstService] is a project or library, not a datatype*.
5. Open the project's settings, and set [*Startup Object*](../../tB/IDE/Project-Settings#startup-object) to **Sub Main**. The program now starts in the `Main` procedure that the next section writes.
6. Save the project as `FirstService.twinproj` in a folder of its own. A project has to be saved before it can be built.

Replace the contents of each new file with the code below.

## The program's start: `Startup`

The same EXE has four jobs. The SCM starts it to run the service, a person starts it to install or remove the service, and the IDE runs it while you work on it. A command-line switch tells `Main` which job it has:

```tb check_build projname=first-service
Module Startup

    Public Sub Main()
        With Services.ConfigureNew
            .Name = "tbFirstService"
            .Description = "twinBASIC tutorial: writes a line to heartbeat.log every five seconds"
            .Type = tbServiceTypeOwnProcess
            .InstallStartMode = tbServiceStartOnDemand
            .InstallCmdLine = """" & App.ModulePath & """ -service"
            .InstanceCreator = New ServiceCreator(Of HeartbeatService)
        End With

        On Error GoTo Failed
        Select Case Trim$(Command$)
            Case "-service"
                Services.RunServiceDispatcher()
            Case "-install"
                Services.InstallAll()
            Case "-uninstall"
                Services.UninstallAll()
            Case Else
                If App.IsInIDE Then
                    Dim service As New HeartbeatService
                    service.DoWork 2
                Else
                    MsgBox "Run this program from a command prompt started as administrator:" & vbCrLf & _
                           App.EXEName & " -install" & vbCrLf & App.EXEName & " -uninstall", vbInformation
                End If
        End Select
        Exit Sub

    Failed:
        MsgBox Err.Description, vbCritical
    End Sub

End Module
```

The [**With**](../../tB/Core/With) block describes the service. [**Services.ConfigureNew**](../../tB/Packages/WinServicesLib/Services#configurenew) returns a [**ServiceManager**](../../tB/Packages/WinServicesLib/ServiceManager), and each line sets one of its properties:

- **Name** is the name that the SCM knows the service by, and that the commands below use. **Description** is the text that the Services application shows beside it.
- **Type** is [**tbServiceTypeOwnProcess**](../../tB/Packages/WinServicesLib/Enumerations/ServiceTypeConstants#tbServiceTypeOwnProcess): the service has a process to itself.
- **InstallStartMode** is [**tbServiceStartOnDemand**](../../tB/Packages/WinServicesLib/Enumerations/ServiceStartConstants#tbServiceStartOnDemand): the service starts only when somebody starts it. [**tbServiceStartAuto**](../../tB/Packages/WinServicesLib/Enumerations/ServiceStartConstants#tbServiceStartAuto) would start it with Windows.
- **InstallCmdLine** is the command line that the SCM runs to start the service. It is the EXE's own path, in quotes so that a path with spaces stays one argument, followed by the `-service` switch.
- **InstanceCreator** names the class that implements the service: [**ServiceCreator(Of HeartbeatService)**](../../tB/Packages/WinServicesLib/ServiceCreator) creates a `HeartbeatService` when the SCM starts the service.

The configuration runs before the [**Select Case**](../../tB/Core/Select-Case), because every job needs it. Nothing in it contacts the system: it describes the service in memory.

The four cases are the four jobs:

- **`-service`**: the SCM started the EXE. [**Services.RunServiceDispatcher**](../../tB/Packages/WinServicesLib/Services#runservicedispatcher) connects the EXE to the SCM and does not return until the service has stopped.
- **`-install`**: [**Services.InstallAll**](../../tB/Packages/WinServicesLib/Services#installall) registers the service with the SCM, with the settings above.
- **`-uninstall`**: [**Services.UninstallAll**](../../tB/Packages/WinServicesLib/Services#uninstallall) removes it.
- **anything else**: in the IDE, the program runs the service's work twice and ends, without the SCM. [Debugging a service](Debugging) explains why that is useful. Started any other way, the program says how to use it.

Each of the calls raises run-time error 5 when it fails, with a description that says why: for example, *Unable to open the Service manager (OpenSCManagerW failed).  Check permissions.* when **InstallAll** runs without administrator rights. The [**On Error**](../../tB/Core/On-Error) handler shows the description.

## The work: `Heartbeat`

The service's work is to append a line to a file. The file is `heartbeat.log`, in the folder that holds the EXE:

```tb check_build projname=first-service
Module Heartbeat

    Public Sub WriteHeartbeat(ByVal Text As String)
        Dim file As Integer = FreeFile
        Open App.Path & "\heartbeat.log" For Append As #file
        Print #file, Format$(Now, "yyyy-mm-dd hh:nn:ss") & "  " & Text
        Close #file
    End Sub

End Module
```

A service has no window and no console, so a file is the simplest way to see that it runs. [**App.Path**](../../tB/Packages/AppGlobalClassObject/_App/Path) is the EXE's folder, and the file goes there rather than into the current folder: the SCM starts a service in the Windows `System32` folder.

## The service: `HeartbeatService`

The class implements the [**ITbService**](../../tB/Packages/WinServicesLib/ITbService) interface, which the package calls when the SCM starts the service and when it sends a request:

```tb check_build projname=first-service
[COMCreatable(False)]
Class HeartbeatService
    Implements ITbService

    Private Declare PtrSafe Function CreateEventW Lib "kernel32" ( _
        ByVal lpEventAttributes As LongPtr, ByVal bManualReset As Long, _
        ByVal bInitialState As Long, ByVal lpName As LongPtr) As LongPtr
    Private Declare PtrSafe Function SetEvent Lib "kernel32" (ByVal hEvent As LongPtr) As Long
    Private Declare PtrSafe Function WaitForSingleObject Lib "kernel32" ( _
        ByVal hHandle As LongPtr, ByVal dwMilliseconds As Long) As Long
    Private Declare PtrSafe Function CloseHandle Lib "kernel32" (ByVal hObject As LongPtr) As Long

    Private Const WAIT_TIMEOUT As Long = 258
    Private StopEvent As LongPtr

    Private Sub Class_Initialize()
        StopEvent = CreateEventW(0, 1, 0, 0)    ' manual reset, not signalled
    End Sub

    Private Sub Class_Terminate()
        CloseHandle StopEvent
    End Sub

    ' Writes a line every five seconds until RequestStop is called,
    ' or until MaxBeats lines are written when MaxBeats is not 0.
    Public Sub DoWork(Optional ByVal MaxBeats As Long = 0)
        Dim beats As Long
        WriteHeartbeat "started"
        Do While WaitForSingleObject(StopEvent, 5000) = WAIT_TIMEOUT
            beats += 1
            WriteHeartbeat "beat " & beats
            If beats = MaxBeats Then Exit Do
        Loop
        WriteHeartbeat "stopped"
    End Sub

    Public Sub RequestStop()
        SetEvent StopEvent
    End Sub

    Sub EntryPoint(ByVal ServiceManager As ServiceManager) _
            Implements ITbService.EntryPoint
        ServiceManager.ReportStatus(vbServiceStatusRunning)
        DoWork
        ServiceManager.ReportStatus(vbServiceStatusStopped)
    End Sub

    Sub StartupFailed(ByVal ServiceManager As ServiceManager) _
            Implements ITbService.StartupFailed
        WriteHeartbeat "the service could not connect to the SCM"
    End Sub

    Sub ChangeState(ByVal ServiceManager As ServiceManager, _
            ByVal dwControl As ServiceControlCodeConstants, _
            ByVal dwEventType As Long, ByVal lpEventData As LongPtr) _
            Implements ITbService.ChangeState
        Select Case dwControl
            Case vbServiceControlStop, vbServiceControlShutdown
                ServiceManager.ReportStatus(vbServiceStatusStopPending)
                RequestStop
        End Select
    End Sub

End Class
```

The three methods of **ITbService** are the service's side of the conversation with the SCM:

- [**EntryPoint**](../../tB/Packages/WinServicesLib/ITbService#entrypoint) is the service. It reports to the SCM that the service runs, does the work, and reports that it has stopped. The service ends when **EntryPoint** returns.
- [**ChangeState**](../../tB/Packages/WinServicesLib/ITbService#changestate) receives the SCM's requests. For *stop*, and for *shutdown* when Windows shuts down, it reports that the service is stopping and asks the work to end.
- [**StartupFailed**](../../tB/Packages/WinServicesLib/ITbService#startupfailed) is called instead of **EntryPoint** when the package cannot connect the service to the SCM. It writes a line, so that the failure leaves a trace.

[**ServiceManager.ReportStatus**](../../tB/Packages/WinServicesLib/ServiceManager#reportstatus) tells the SCM the service's state. The SCM knows nothing else about what the service does, and the Services application and `sc query` show the last state reported.

**EntryPoint** and **ChangeState** run on different threads. **EntryPoint** runs on a thread of its own, the *service thread*, and **ChangeState** runs on the EXE's main thread, the one that waits in **RunServiceDispatcher**. A stop request therefore arrives while **DoWork** is in the middle of its loop. The two threads meet at a Windows *event object*, `StopEvent`:

- `Class_Initialize` creates it, not signalled. It is created with the object, before the SCM can send any request.
- **DoWork** waits on it for five seconds at a time with `WaitForSingleObject`. A wait that ends with `WAIT_TIMEOUT` means that nobody asked the work to stop, so the loop writes a line and waits again.
- **RequestStop** signals it with `SetEvent`. The wait in **DoWork** ends at once, the loop ends, and **EntryPoint** reports *stopped*.

A **Boolean** field that the loop reads between waits works too, and [Sample 21](../Samples/Windows-Service-Simple#two-threads) does that. The event ends the wait the moment a stop arrives, and the thread uses no time while it waits. [Lifecycle](../../tB/Packages/WinServicesLib/#lifecycle) and [The two-thread split](../../tB/Packages/WinServicesLib/#two-thread-split) in the package reference describe the same steps, and [Calling the Windows API](../Windows-API) explains the `Declare` lines.

The [**COMCreatable(False)**](../../tB/Core/Attributes#comcreatable) attribute keeps the class from being created from outside the project. Inside it, the package creates the class through the **ServiceCreator**, and `Main` creates one in the IDE.

## Build it

Press **Build** on the toolbar. The DEBUG CONSOLE shows the path of the new EXE, `Build\FirstService_win32.exe` in the project's folder. [Build and Clean](../../tB/IDE/Building/Build-and-Clean) describes the build.

Started by a double-click, the EXE only shows its message box: it is not running as a service, and it has no switch.

## Install and start the service

Start a command prompt as administrator: in the Start menu, type `cmd`, right-click **Command Prompt**, and choose **Run as administrator**. Change to the `Build` folder, and install the service:

```batch
cd /d "C:\path\to\the\project\Build"
FirstService_win32.exe -install
```

The program says nothing when it succeeds. `sc qc` shows what the SCM now holds:

```batch
sc qc tbFirstService
```

The `BINARY_PATH_NAME` line is the **InstallCmdLine** of the configuration, with the `-service` switch, and `START_TYPE` is `DEMAND_START`. The Services application (`services.msc`) lists the service with its description.

Start the service:

```batch
sc start tbFirstService
```

After a few seconds, `heartbeat.log` appears beside the EXE, and a line is added every five seconds:

```text
2026-12-09 10:15:00  started
2026-12-09 10:15:05  beat 1
2026-12-09 10:15:10  beat 2
```

`sc query tbFirstService` shows the state, `RUNNING`.

## Stop it

```batch
sc stop tbFirstService
```

`sc stop` returns while the service is still stopping, so its output can show `STOP_PENDING`. The service stops within a moment, and the log ends with `stopped`. **Stop** in the Services application does the same.

## Remove it

Remove the service from the same administrator prompt:

```batch
FirstService_win32.exe -uninstall
```

`sc query tbFirstService` then answers that the service does not exist (error 1060). Delete `heartbeat.log` by hand: nothing else that the tutorial made is left on the computer.

> [!IMPORTANT]
> Stop the service before you remove it. A service that is removed while it runs is only *marked for deletion*: it keeps running, `sc qc` shows its start type as `DISABLED`, and the SCM deletes it when it stops. Until then, `-install` says nothing but installs nothing: the service is still gone after it stops. Install it again then.

## Run it in the IDE

Press **Start** (<kbd>F5</kbd>) in the IDE. `Main` finds no switch and [**App.IsInIDE**](../../tB/Packages/AppGlobalClassObject/_App/IsInIDE) is **True**, so it creates a `HeartbeatService` itself and calls `DoWork 2`. The work runs for ten seconds, writes four lines to `heartbeat.log`, and the program ends. In the IDE, **App.Path** is the folder of the `.twinproj` file, so the log is there rather than in `Build`. You can set breakpoints in `DoWork` and step through it.

The rest of the service cannot run in the IDE: **RunServiceDispatcher**, **ReportStatus** and the installation all need the SCM. [Debugging a service](Debugging) says what can be tried where.

## Where to go next

- [Debugging a service](Debugging) --- what runs in the IDE, and how to find out what an installed service does.
- [Sample 21: Windows Service Simple Example](../Samples/Windows-Service-Simple) --- the sample that ships with the IDE, with the same structure and a few differences.
- [Sample 22: Windows Service Complex Example](../Samples/Windows-Service-Complex) --- two services in one EXE, the event log, named pipes, pause and continue, and a form that controls the services.
- The [**WinServicesLib**](../../tB/Packages/WinServicesLib/) package --- every class, method and constant used above.
