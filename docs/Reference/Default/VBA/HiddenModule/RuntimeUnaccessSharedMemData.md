---
title: RuntimeUnaccessSharedMemData
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeUnaccessSharedMemData
---
# RuntimeUnaccessSharedMemData
{: .no_toc }

Releases a pointer previously returned by [**RuntimeAccessSharedMemData**](RuntimeAccessSharedMemData).

Syntax: **RuntimeUnaccessSharedMemData** *dataPtr*

*dataPtr*
: *required* **LongPtr**. The pointer returned by [**RuntimeAccessSharedMemData**](RuntimeAccessSharedMemData). It is the pointer, not the block's handle.

twinBASIC's own CEF package calls it once it has finished reading or writing the memory. When it also created the block, it then calls [**RuntimeCloseSharedMemData**](RuntimeCloseSharedMemData) with the handle.

### See Also

- [RuntimeAccessSharedMemData](RuntimeAccessSharedMemData) function
- [RuntimeCloseSharedMemData](RuntimeCloseSharedMemData) function
