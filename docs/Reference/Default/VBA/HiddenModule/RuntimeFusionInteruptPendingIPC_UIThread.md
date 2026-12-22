---
title: RuntimeFusionInteruptPendingIPC_UIThread
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeFusionInteruptPendingIPC_UIThread
---
# RuntimeFusionInteruptPendingIPC_UIThread
{: .no_toc }

Asks the main thread, while it waits on Fusion inter-process communication, to run a function.

Syntax: **RuntimeFusionInteruptPendingIPC_UIThread(** *FuncAddress*, *FuncArgs* **)** **As Boolean**

*FuncAddress*
: *required* A **LongPtr**: the address of the function to run, obtained with **AddressOf**.

*FuncArgs*
: *required* A **LongPtr**: the address of the data that the runtime passes to the function.

Fusion is the runtime's mechanism for communication between processes. This function belongs to the set of **RuntimeFusion** members that the twinBASIC packages use internally, and application code has no need to call it. The spelling *Interupt* is the declared name.

The function returns **True** when the function ran on the main thread through the interrupt in the wait routines of the inter-process communication. It returns **False** otherwise.

The CEF package calls it from a thread other than the main one, when the main thread is waiting on the connection to the renderer process. The package passes the address of a procedure that raises the control's **NavigationStarting** event and the address of the event's arguments in a variable (**VarPtr**), and repeats the call until it returns **True**.

### See Also

- [RuntimeFusionSetPortalTimeout](RuntimeFusionSetPortalTimeout) function
- [RuntimeOverrideFusionIpcNoWait](RuntimeOverrideFusionIpcNoWait) function
