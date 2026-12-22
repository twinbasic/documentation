---
title: RuntimeCloseSharedMemData
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeCloseSharedMemData
---
# RuntimeCloseSharedMemData
{: .no_toc }

Closes a handle to a shared-memory block.

Syntax: **RuntimeCloseSharedMemData** *handle*

*handle*
: *required* **LongPtr**. A handle returned by [**RuntimeCreateSharedMemData**](RuntimeCreateSharedMemData) or [**RuntimeOpenSharedMemData**](RuntimeOpenSharedMemData).

Call it after [**RuntimeUnaccessSharedMemData**](RuntimeUnaccessSharedMemData) has released every pointer obtained from the handle.

### See Also

- [RuntimeCreateSharedMemData](RuntimeCreateSharedMemData) function
- [RuntimeOpenSharedMemData](RuntimeOpenSharedMemData) function
- [RuntimeAccessSharedMemData](RuntimeAccessSharedMemData) function
- [RuntimeUnaccessSharedMemData](RuntimeUnaccessSharedMemData) function
