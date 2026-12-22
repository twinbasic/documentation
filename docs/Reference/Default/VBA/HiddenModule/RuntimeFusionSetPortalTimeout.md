---
title: RuntimeFusionSetPortalTimeout
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeFusionSetPortalTimeout
---
# RuntimeFusionSetPortalTimeout
{: .no_toc }

Sets the timeout, in milliseconds, of a Fusion portal.

Syntax: **RuntimeFusionSetPortalTimeout** *Portal*, *TimeoutMs*

*Portal*
: *required* A **LongPtr**: the handle of the portal.

*TimeoutMs*
: *required* A **Long**: the timeout, in milliseconds.

Fusion is the runtime's mechanism for communication between processes. A portal is its connection point. This procedure belongs to the set of **RuntimeFusion** members that the twinBASIC packages use internally, and application code has no need to call it.

The CEF package sets a timeout of 5000 around the calls that make its first requests to the renderer process through a portal, and sets 0 again afterwards.

### See Also

- [RuntimeFusionClosePortal](RuntimeFusionClosePortal) function
- [RuntimeFusionInteruptPendingIPC_UIThread](RuntimeFusionInteruptPendingIPC_UIThread) function
