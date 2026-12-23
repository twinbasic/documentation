---
title: RuntimeOverrideFusionIpcNoWait
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeOverrideFusionIpcNoWait
---
# RuntimeOverrideFusionIpcNoWait
{: .no_toc }

Turns on or off an override of how Fusion inter-process calls wait.

Syntax: **RuntimeOverrideFusionIpcNoWait** *value*

*value*
: *required* A **Boolean**: **True** turns the override on, and **False** turns it off.

Fusion is the runtime's mechanism for communication between processes. This procedure belongs to the set of **RuntimeFusion** members that the twinBASIC packages use internally, and application code has no need to call it.

The CEF package calls it in the procedures that forward an event from another process to the control. Each one calls the procedure with **True**, raises the event, and calls it with **False**. The one procedure that forwards an event with a **ByRef** result argument, **NavigationStarting**, leaves the call out, and a comment in the source gives that argument as the reason.

### See Also

- [RuntimeFusionInteruptPendingIPC_UIThread](RuntimeFusionInteruptPendingIPC_UIThread) function
- [RuntimeFusionSetPortalTimeout](RuntimeFusionSetPortalTimeout) function
