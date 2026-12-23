---
title: RuntimeSetActiveXInitializationOverride
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeSetActiveXInitializationOverride
---
# RuntimeSetActiveXInitializationOverride
{: .no_toc }

Sets an override for the initialization of an ActiveX control.

Syntax: **RuntimeSetActiveXInitializationOverride** *axData*, *IsPropertyBagData*, *IsDesignMode*, *ControlName*, *parentHwnd*

*axData*
: *required* A **String**: the initialization data of the control.

*IsPropertyBagData*
: *required* A **Boolean**: whether *axData* is property-bag data.

*IsDesignMode*
: *required* A **Boolean**: whether the control is initialized in design mode.

*ControlName*
: *required* A **String**: the name of the control.

*parentHwnd*
: *required* A **LongPtr**: the window handle of the parent window.

No package that ships with twinBASIC calls this procedure, and application code has no need to call it.
