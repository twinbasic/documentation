---
title: ServiceControlCodeConstants
parent: Enumerations
grand_parent: WinServicesLib Package
permalink: /tB/Packages/WinServicesLib/Enumerations/ServiceControlCodeConstants
---
# ServiceControlCodeConstants
{: .no_toc }

The Win32 service control codes. Used as the *dwControl* parameter of [**ITbService.ChangeState**](../ITbService#changestate) (where the service reacts to the request) and as the *ControlCode* parameter of [**Services.ControlService**](../Services#controlservice) (where the consumer issues the request to a service running elsewhere).

The values are those of the Win32 `SERVICE_CONTROL_*` constants.

The SCM delivers a code only to a service that has declared it accepts that code. [**ServiceManager.ReportStatus**](../ServiceManager#reportstatus) declares *Stop* and, when [**ServiceManager.SupportsPausing**](../ServiceManager#supportspausing) is **True**, *Pause* / *Continue*, and nothing else. A service built with this package therefore receives only [**vbServiceControlStop**](#vbServiceControlStop), [**vbServiceControlInterrogate**](#vbServiceControlInterrogate), the pause / continue pair, and user-defined codes. The table marks the other codes *not delivered*.

| Constant | Value | Description |
|----------|-------|-------------|
| **vbServiceControlStop**{: #vbServiceControlStop }                                   | 0x01 | Request the service stop. The standard shutdown signal --- every service should handle this in [**ChangeState**](../ITbService#changestate). |
| **vbServiceControlPause**{: #vbServiceControlPause }                                 | 0x02 | Pause the service. Only delivered if [**ServiceManager.SupportsPausing**](../ServiceManager#supportspausing) is **True**. |
| **vbServiceControlContinue**{: #vbServiceControlContinue }                           | 0x03 | Resume a paused service. Paired with [**vbServiceControlPause**](#vbServiceControlPause). |
| **vbServiceControlInterrogate**{: #vbServiceControlInterrogate }                     | 0x04 | The SCM is asking the service to re-report its current state via [**ReportStatus**](../ServiceManager#reportstatus). A bare-minimum handler can ignore it --- the SCM already has the most recent status from the previous call. |
| **vbServiceControlShutdown**{: #vbServiceControlShutdown }                           | 0x05 | The OS is shutting down. Not delivered: the package does not accept `SERVICE_ACCEPT_SHUTDOWN`. |
| **vbServiceControlParamChange**{: #vbServiceControlParamChange }                     | 0x06 | An admin has changed the service's configuration via `sc.exe config`. Not delivered: the package does not accept `SERVICE_ACCEPT_PARAMCHANGE`. |
| **vbServiceControlNetBindAdd**{: #vbServiceControlNetBindAdd }                       | 0x07 | A new network binding is available. Not delivered, as the other three network-binding codes are not: the package does not accept `SERVICE_ACCEPT_NETBINDCHANGE`. |
| **vbServiceControlNetBindRemove**{: #vbServiceControlNetBindRemove }                 | 0x08 | A network binding has been removed. |
| **vbServiceControlNetBindEnable**{: #vbServiceControlNetBindEnable }                 | 0x09 | A previously disabled network binding has been enabled. |
| **vbServiceControlNetBindDisable**{: #vbServiceControlNetBindDisable }               | 0x0A | A network binding has been disabled. |
| **vbServiceControlDeviceEvent**{: #vbServiceControlDeviceEvent }                     | 0x0B | A device-arrival / -removal event. The *dwEventType* and *lpEventData* parameters of [**ChangeState**](../ITbService#changestate) hold the `DBT_*` sub-code and `DEV_BROADCAST_HDR` data. Not delivered: Windows sends it only to a service that has called `RegisterDeviceNotification` with its service status handle, which the package does not expose. |
| **vbServiceControlHardwareProfileChange**{: #vbServiceControlHardwareProfileChange } | 0x0C | A hardware-profile change (laptop docking, …). Not delivered: the package does not accept `SERVICE_ACCEPT_HARDWAREPROFILECHANGE`. |
| **vbServiceControlPowerEvent**{: #vbServiceControlPowerEvent }                       | 0x0D | A system power event (suspend, resume, battery low, …). The *dwEventType* parameter holds the `PBT_*` sub-code. Not delivered: the package does not accept `SERVICE_ACCEPT_POWEREVENT`. |
| **vbServiceControlSessionChange**{: #vbServiceControlSessionChange }                 | 0x0E | A session-change event (user logon, RDP connect / disconnect, …). The *dwEventType* parameter holds the `WTS_*` sub-code. Not delivered: the package does not accept `SERVICE_ACCEPT_SESSIONCHANGE`. |
| **vbServiceControlPreShutdown**{: #vbServiceControlPreShutdown }                     | 0x0F | The OS is about to shut down --- sent before [**vbServiceControlShutdown**](#vbServiceControlShutdown) to services that have registered for the longer pre-shutdown notification window. Not delivered: the package does not accept `SERVICE_ACCEPT_PRESHUTDOWN`. |
| **vbServiceControlTimeChange**{: #vbServiceControlTimeChange }                       | 0x10 | The system time has changed. Not delivered: the package does not accept `SERVICE_ACCEPT_TIMECHANGE`. |
| **vbServiceControlTriggerEvent**{: #vbServiceControlTriggerEvent }                   | 0x20 | A registered trigger event has fired (typically used by trigger-started services). Not delivered: the package does not accept `SERVICE_ACCEPT_TRIGGEREVENT`. |
| **vbServiceControlLowResources**{: #vbServiceControlLowResources }                   | 0x60 | The service should reduce its memory / CPU footprint. Not delivered, as [**vbServiceControlSystemLowResources**](#vbServiceControlSystemLowResources) is not: the package accepts neither. |
| **vbServiceControlSystemLowResources**{: #vbServiceControlSystemLowResources }       | 0x61 | The whole system is low on resources. |

Control codes in the range **128--255** are reserved for user-defined codes; pass any value in that range to [**Services.ControlService**](../Services#controlservice) and the package will request the matching `SERVICE_USER_DEFINED_CONTROL` SCM permission. Most services only need to handle [**vbServiceControlStop**](#vbServiceControlStop) and optionally the pause / continue pair.
