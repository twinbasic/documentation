---
title: RuntimeFusionCancelLinkedChannel
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeFusionCancelLinkedChannel
---
# RuntimeFusionCancelLinkedChannel
{: .no_toc }

Cancels a linked channel of a Fusion portal, identified by its ID, and passes an error code with the cancellation.

Syntax: **RuntimeFusionCancelLinkedChannel** *Portal*, *ID*, *errorCode*

*Portal*
: *required* A **LongPtr**: the handle of the portal that holds the channel.

*ID*
: *required* A **String**: the ID of the linked channel.

*errorCode*
: *required* A **Long**: the error code that goes with the cancellation.

Fusion is the runtime's mechanism for communication between processes. A portal is its connection point, and a linked channel is a link made through a portal. This procedure belongs to the set of **RuntimeFusion** members that the twinBASIC packages use internally, and application code has no need to call it.

The CEF package calls it in its start-up code. When CEF fails to initialize in the browser process, the package opens a portal with **RuntimeFusionCreatePortalClient**, passes the ID of the main UI thread and an error code built from CEF's exit code, and then ends the process. **RuntimeFusionCreatePortalClient** is declared **Hidden** and **Restricted**, so it has no page.

### See Also

- [RuntimeFusionClosePortal](RuntimeFusionClosePortal) function
- [RuntimeFusionCreateExplicitLinkedChannelCallback](RuntimeFusionCreateExplicitLinkedChannelCallback) function
