---
title: RuntimeFusionClosePortal
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeFusionClosePortal
---
# RuntimeFusionClosePortal
{: .no_toc }

Closes a Fusion portal.

Syntax: **RuntimeFusionClosePortal** *Portal*

*Portal*
: *required* A **LongPtr**: the handle of the portal to close.

Fusion is the runtime's mechanism for communication between processes. A portal is its connection point. This procedure belongs to the set of **RuntimeFusion** members that the twinBASIC packages use internally, and application code has no need to call it.

The CEF package closes every portal it creates with this procedure, once the portal's link to the renderer process is replaced or the control is released. It tests the handle against **vbNullPtr** first and calls the procedure only for a handle that is not null. The package obtains its portal handles from **RuntimeFusionCreatePortalHost**, which is declared **Hidden** and **Restricted** and so has no page.

### See Also

- [RuntimeFusionCancelLinkedChannel](RuntimeFusionCancelLinkedChannel) function
- [RuntimeFusionCreateExplicitLinkedChannelCallback](RuntimeFusionCreateExplicitLinkedChannelCallback) function
- [RuntimeFusionSetPortalTimeout](RuntimeFusionSetPortalTimeout) function
