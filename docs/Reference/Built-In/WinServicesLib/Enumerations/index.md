---
title: Enumerations
parent: WinServicesLib Package
permalink: /tB/Packages/WinServicesLib/Enumerations/
has_toc: false
---

# Enumerations

The user-facing enumerations the **WinServicesLib** package exposes. All of them come from the public `ServicesConstantsPublic` module in the package source; the larger set of internal `SERVICE_*` constants the source uses to call into `advapi32.dll` lives in a `Private Module` and is not part of the public API.

| Enumeration | Used by |
|-------------|---------|
| [ServiceTypeConstants](ServiceTypeConstants) | [**ServiceManager.Type**](../ServiceManager#type), [**ServiceState.Type**](../ServiceState#type) |
| [ServiceStartConstants](ServiceStartConstants) | [**ServiceManager.InstallStartMode**](../ServiceManager#installstartmode) |
| [ServiceControlCodeConstants](ServiceControlCodeConstants) | [**Services.ControlService**](../Services#controlservice), the *dwControl* parameter of [**ITbService.ChangeState**](../ITbService#changestate) |
| [ServiceStatusConstants](ServiceStatusConstants) | [**ServiceManager.ReportStatus**](../ServiceManager#reportstatus) |

The member names carry two prefixes: `tb…` on the *configuration* enums ([**ServiceTypeConstants**](ServiceTypeConstants), [**ServiceStartConstants**](ServiceStartConstants)) and `vb…` on the *runtime* enums ([**ServiceControlCodeConstants**](ServiceControlCodeConstants), [**ServiceStatusConstants**](ServiceStatusConstants)). The prefix is part of each member's name.
