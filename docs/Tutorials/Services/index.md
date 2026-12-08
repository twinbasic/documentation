---
title: Windows Services
parent: Tutorials
permalink: /Tutorials/Services/
has_toc: false
---

# Windows Services

A Windows service is a program that Windows starts and supervises: it has no window, it can run before anybody logs on, and it is started, stopped and paused through the *Service Control Manager* (SCM). twinBASIC builds services with the [**WinServicesLib**](../../tB/Packages/WinServicesLib/) package. Two more packages are often used with it: [**WinEventLogLib**](../../tB/Packages/WinEventLogLib/) writes to the Windows event log, and [**WinNamedPipesLib**](../../tB/Packages/WinNamedPipesLib/) lets other programs talk to the service over named pipes.

These tutorials build a service step by step:

- [A first service](First-Service) -- a service from an empty Standard EXE project: the class that implements it, the program that installs and runs it, and the commands that install, start, stop and remove it.
- [Debugging a service](Debugging) -- what runs in the IDE and what does not, how to find out what an installed service does, and what an error that nothing handles does to it.

Two sample projects that ship with the IDE are services, and each has a page that explains its code:

- [Sample 21: Windows Service Simple Example](../Samples/Windows-Service-Simple) -- one service that runs for 15 seconds, in an EXE that installs itself.
- [Sample 22: Windows Service Complex Example](../Samples/Windows-Service-Complex) -- two services in one EXE, which write to the event log and answer requests over named pipes, with pause and continue, and a form that installs, starts, stops and queries them.

Installing a service changes the system's service database, so it needs a built EXE started as administrator. Each page says how to remove what it installs.
