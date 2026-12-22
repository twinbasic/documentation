---
title: RuntimeOpenSharedMemData
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeOpenSharedMemData
---
# RuntimeOpenSharedMemData
{: .no_toc }

Opens an existing named block of shared memory and returns a handle to it.

Syntax: **RuntimeOpenSharedMemData**(*Name*) **As LongPtr**

*Name*
: *required* **String**. The name of the shared-memory block, as given to [**RuntimeCreateSharedMemData**](RuntimeCreateSharedMemData).

The return value is a handle of type **LongPtr**. Pass it to [**RuntimeAccessSharedMemData**](RuntimeAccessSharedMemData) to get a pointer to the memory.

twinBASIC's own CEF package compares the result with `vbNullPtr` and treats a null handle as a failure to open the block.

### See Also

- [RuntimeCreateSharedMemData](RuntimeCreateSharedMemData) function
- [RuntimeAccessSharedMemData](RuntimeAccessSharedMemData) function
- [RuntimeUnaccessSharedMemData](RuntimeUnaccessSharedMemData) function
- [RuntimeCloseSharedMemData](RuntimeCloseSharedMemData) function
