---
title: RuntimeFusionCreateExplicitLinkedChannelCallback
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeFusionCreateExplicitLinkedChannelCallback
---
# RuntimeFusionCreateExplicitLinkedChannelCallback
{: .no_toc }

Sets the function that a Fusion portal calls for a linked channel that another process creates explicitly.

Syntax: **RuntimeFusionCreateExplicitLinkedChannelCallback** *Portal*, *Callback*

*Portal*
: *required* A **LongPtr**: the handle of the portal.

*Callback*
: *required* A **LongPtr**: the address of the callback function, obtained with **AddressOf**.

Fusion is the runtime's mechanism for communication between processes. A portal is its connection point, and a linked channel is a link made through a portal. This procedure belongs to the set of **RuntimeFusion** members that the twinBASIC packages use internally, and application code has no need to call it.

The CEF package calls it for each portal that it creates with **RuntimeFusionCreatePortalHost**, which is declared **Hidden** and **Restricted** and so has no page. The callback it passes is a procedure with no parameters, named for the connection of the renderer process. The callback starts work on the user-interface thread that replaces the control's earlier portal with the new one.

### See Also

- [RuntimeFusionCancelLinkedChannel](RuntimeFusionCancelLinkedChannel) function
- [RuntimeFusionClosePortal](RuntimeFusionClosePortal) function
