---
title: RuntimeCreateSharedMemData
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeCreateSharedMemData
---
# RuntimeCreateSharedMemData
{: .no_toc }

Creates a named block of shared memory of a given size and returns a handle to it.

Syntax: **RuntimeCreateSharedMemData**(*Name*, *Size*) **As LongPtr**

*Name*
: *required* **String**. The name of the shared-memory block. Another call to [**RuntimeOpenSharedMemData**](RuntimeOpenSharedMemData) with the same name opens the block.

*Size*
: *required* **LongLong**. The size of the block, in bytes.

The return value is a handle of type **LongPtr**. Pass it to [**RuntimeAccessSharedMemData**](RuntimeAccessSharedMemData) to get a pointer to the memory, and to [**RuntimeCloseSharedMemData**](RuntimeCloseSharedMemData) when the block is no longer needed.

twinBASIC's own CEF package calls it to create the block that its browser process and its renderer processes both use to exchange data. The creating side passes a name it builds, and the other side opens the block by that name.

### See Also

- [RuntimeOpenSharedMemData](RuntimeOpenSharedMemData) function
- [RuntimeAccessSharedMemData](RuntimeAccessSharedMemData) function
- [RuntimeUnaccessSharedMemData](RuntimeUnaccessSharedMemData) function
- [RuntimeCloseSharedMemData](RuntimeCloseSharedMemData) function
