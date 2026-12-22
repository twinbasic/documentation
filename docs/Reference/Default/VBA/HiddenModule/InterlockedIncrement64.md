---
title: InterlockedIncrement64
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/InterlockedIncrement64
---
# InterlockedIncrement64
{: .no_toc }

Atomically increments a 64-bit value by one and returns the new value.

Syntax: **InterlockedIncrement64(** *Target* **)** **As LongLong**

*Target*
: *required* **LongLong**. The 64-bit variable to increment, passed by reference.

The read, add, and write happen as one atomic operation. The return value is the post-increment value of *Target*. twinBASIC's own CEF package uses it to give each new task object a unique token from a shared **LongLong** counter.

### See Also

- [InterlockedDecrement64](InterlockedDecrement64) function
- [InterlockedIncrement32](InterlockedIncrement32) function
- [InterlockedCompareExchange64](InterlockedCompareExchange64) function
