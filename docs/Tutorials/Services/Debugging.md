---
title: Debugging a service
parent: Windows Services
grand_parent: Tutorials
nav_order: 2
permalink: /Tutorials/Services/Debugging
---

# Debugging a service
{: .no_toc }

A service runs in a process that the Service Control Manager (SCM) starts, under the service's own account, with no window that anybody can see. The IDE cannot start a program that way, so a service is debugged in two parts: its work in the IDE, where breakpoints and the DEBUG CONSOLE work, and the installed service from outside, through what it reports and what it writes.

This page uses the service of [A first service](First-Service), and the two service samples.

- TOC
{:toc}

## What runs in the IDE

Anything that does not need the SCM runs in the IDE as in any other program. In [A first service](First-Service), that is the whole of the work: `Main` sees that it runs in the IDE, creates the service class itself, and calls `DoWork 2`. Breakpoints in `DoWork` and in `WriteHeartbeat` stop there, and you can step through the code and inspect its variables as usual. [Debugging](../../tB/IDE/Debugging/) describes the IDE's tools.

The same holds for any service. Write the work in procedures that do not take the **ServiceManager**, and call them from **EntryPoint**. **EntryPoint** then only reports the state and calls the work, and **ChangeState** only asks the work to stop. The work can then run in the IDE, and in a test.

[Sample 22](../Samples/Windows-Service-Complex#the-same-server-in-a-form) does the same for its named pipes. `InProcessNamedPipeServerForm` runs the services' pipe server in a form, and the button **Launch in-process named pipe server (for testing)** opens it. The control form then talks to it as to a service, so the requests, the replies and the client can all be debugged in the IDE, with nothing installed.

## What does not run in the IDE

Three parts of a service need the SCM, or the rights to change it. In the IDE, each raises run-time error 5:

| Call | Its error in the IDE |
|---|---|
| [**Services.RunServiceDispatcher**](../../tB/Packages/WinServicesLib/Services#runservicedispatcher) | *Unable to start the service dispatcher, error code 1063* |
| [**ServiceManager.ReportStatus**](../../tB/Packages/WinServicesLib/ServiceManager#reportstatus), and setting [**SupportsPausing**](../../tB/Packages/WinServicesLib/ServiceManager#supportspausing) | *Can't update the service state until the service has started* |
| [**Install**](../../tB/Packages/WinServicesLib/ServiceManager#install), [**Uninstall**](../../tB/Packages/WinServicesLib/ServiceManager#uninstall), [**Services.InstallAll**](../../tB/Packages/WinServicesLib/Services#installall) and [**Services.UninstallAll**](../../tB/Packages/WinServicesLib/Services#uninstallall), when the IDE does not run as administrator | *Unable to open the Service manager (OpenSCManagerW failed).  Check permissions.* |

Error code 1063 is the Windows error `ERROR_FAILED_SERVICE_CONTROLLER_CONNECT`: the process was not started by the SCM, so it has no SCM to connect to. A built EXE started by a person with the service's switch, such as `FirstService_win32.exe -service`, fails the same way. Setting the switch in [*Runtime Command Line Args*](../../tB/IDE/Project-Settings#runtime-command-line-args) therefore does not make the IDE run the service: `Main` takes the service's branch, and **RunServiceDispatcher** raises the error.

**ReportStatus** needs the handle that the SCM gives a service when it starts, and outside a service there is none. That is why the tutorial's `Main` calls `DoWork` in the IDE, and not **EntryPoint**: **EntryPoint** begins with **ReportStatus**.

## Examining an installed service

An installed service is examined from outside: what the SCM says about it, and what it writes.

### Its state

`sc query` shows the state that the service last reported, and `sc queryex` adds the process that runs it:

```batch
sc queryex tbFirstService
```

`STATE` is the state, such as `RUNNING` or `STOPPED`. `WIN32_EXIT_CODE` is the exit code that the service reported with its last **ReportStatus**: 0 after a normal stop, or the second argument of **ReportStatus**, such as Sample 22's `&H12345678` (305419896) when TBSERVICE001 refuses to start. `PID` is the process, or 0 when the service is not running. [**Services.QueryStateOfService**](../../tB/Packages/WinServicesLib/Services#querystateofservice) returns the same values to a program, as Sample 22's form shows.

### What it writes

A service has no console, and [**Debug.Print**](../../tB/Modules/Debug#print) writes nothing outside the IDE. To see what a service does, it has to write it somewhere:

- **A file.** The tutorial's `heartbeat.log` is the simplest. Build the path from [**App.Path**](../../tB/Packages/AppGlobalClassObject/_App/Path), the EXE's folder: the SCM starts a service in the Windows `System32` folder, so a file named without a folder goes there. The service runs as *LocalSystem*, so it can write into folders that your own account cannot.
- **The event log.** The [**WinEventLogLib**](../../tB/Packages/WinEventLogLib/) package writes entries that Event Viewer (`eventvwr.msc`) shows under **Windows Logs → Application**, as [Sample 22](../Samples/Windows-Service-Complex#the-event-log-inside-a-service-class) does. The source has to be registered once, as administrator, or Event Viewer shows each entry without its text.

### What the SCM writes

The SCM writes its own entries to Event Viewer's **Windows Logs → System**, with **Service Control Manager** as the source. Two of them concern a twinBASIC service:

- **7045**, *A service was installed in the system*, each time **Install** registers a service. It gives the service's name, its command line, its start type and its account.
- **7023**, *The* name *service terminated with the following error*, when a service reports **vbServiceStatusStopped** with an exit code other than 0. For a Windows error code, the entry gives the error's text. For any other number, such as Sample 22's `&H12345678`, it gives the number as `%%305419896`.

An ordinary start or stop adds no entry. Neither does a service whose work has ended without a report, as the next section shows.

## An error that nothing handles

An error that nothing handles in **EntryPoint** does not end the service. The service thread does not go on: no line after the error runs, and the service does not report *stopped*. Nothing reports the error either: the SCM keeps showing the state that the service last reported, such as `RUNNING`, the process keeps running, and nothing is written to the System log.

**ChangeState** still runs, on the other thread, so a stop request reaches it. Whether the service then stops depends on who reports *stopped*. A **ChangeState** that reports **vbServiceStatusStopped** itself ends the service. A **ChangeState** that only asks **EntryPoint** to finish, as the tutorial's does, waits for a report that never comes, because **EntryPoint** no longer runs.

So handle the errors in **EntryPoint**: write the error where you can read it, and report *stopped* with an exit code. The tutorial's **EntryPoint** with a handler:

```tb hidden concat_group=entrypoint
[COMCreatable(False)]
Class HeartbeatService
    Implements ITbService

    Public Sub DoWork(Optional ByVal MaxBeats As Long = 0)
    End Sub

    Sub StartupFailed(ByVal ServiceManager As ServiceManager) _
            Implements ITbService.StartupFailed
    End Sub

    Sub ChangeState(ByVal ServiceManager As ServiceManager, _
            ByVal dwControl As ServiceControlCodeConstants, _
            ByVal dwEventType As Long, ByVal lpEventData As LongPtr) _
            Implements ITbService.ChangeState
    End Sub

    Private Sub WriteHeartbeat(ByVal Text As String)
    End Sub

```

```tb check_build concat_group=entrypoint
    Sub EntryPoint(ByVal ServiceManager As ServiceManager) _
            Implements ITbService.EntryPoint
        On Error GoTo Failed
        ServiceManager.ReportStatus(vbServiceStatusRunning)
        DoWork
        ServiceManager.ReportStatus(vbServiceStatusStopped)
        Exit Sub

    Failed:
        WriteHeartbeat "error " & Err.Number & ": " & Err.Description
        Const ERROR_EXCEPTION_IN_SERVICE As Long = 1064
        ServiceManager.ReportStatus(vbServiceStatusStopped, ERROR_EXCEPTION_IN_SERVICE)
    End Sub
```

```tb hidden concat_group=entrypoint
End Class
```

The handler writes the error to `heartbeat.log` and reports *stopped* with a Windows error code. `sc query` then shows the code as `WIN32_EXIT_CODE`, and the SCM writes entry 7023 with its text. An error in **ChangeState** needs a handler of its own, since it runs on the other thread.

## Where to go next

- [A first service](First-Service) --- the service this page debugs.
- [Sample 22: Windows Service Complex Example](../Samples/Windows-Service-Complex) --- the event log, and a pipe server that runs in the IDE as well as in a service.
- [Debugging](../../tB/IDE/Debugging/) --- the IDE's breakpoints, stepping and DEBUG CONSOLE.
- The [**WinServicesLib**](../../tB/Packages/WinServicesLib/) package.
