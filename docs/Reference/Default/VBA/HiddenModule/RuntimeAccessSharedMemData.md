---
title: RuntimeAccessSharedMemData
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeAccessSharedMemData
---
# RuntimeAccessSharedMemData
{: .no_toc }

Returns a pointer to a range of bytes inside a shared-memory block.

Syntax: **RuntimeAccessSharedMemData**(*handle*, *offsetStart*, *size*) **As LongPtr**

*handle*
: *required* **LongPtr**. A handle returned by [**RuntimeCreateSharedMemData**](RuntimeCreateSharedMemData) or [**RuntimeOpenSharedMemData**](RuntimeOpenSharedMemData).

*offsetStart*
: *required* **LongLong**. The offset, in bytes, of the start of the range from the start of the block. twinBASIC's own packages pass 0.

*size*
: *required* **LongPtr**. The size of the range, in bytes.

The return value is the address of the first byte of the range. Code can read and write the memory through it, for example with [**PutMem1**](PutMem1) or [**vbaCopyBytes**](vbaCopyBytes). Release the pointer with [**RuntimeUnaccessSharedMemData**](RuntimeUnaccessSharedMemData) when finished.

twinBASIC's own CEF package compares the result with `vbNullPtr` and treats a null pointer as a failure.

### See Also

- [RuntimeCreateSharedMemData](RuntimeCreateSharedMemData) function
- [RuntimeOpenSharedMemData](RuntimeOpenSharedMemData) function
- [RuntimeUnaccessSharedMemData](RuntimeUnaccessSharedMemData) function
- [RuntimeCloseSharedMemData](RuntimeCloseSharedMemData) function
