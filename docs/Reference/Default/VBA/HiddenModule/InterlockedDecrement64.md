---
title: InterlockedDecrement64
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/InterlockedDecrement64
---
# InterlockedDecrement64
{: .no_toc }

Atomically decrements a 64-bit value by one and returns the new value.

Syntax: **InterlockedDecrement64(** *Target* **)** **As LongLong**

*Target*
: *required* **LongLong**. The 64-bit variable to decrement, passed by reference.

The read, subtract, and write happen as one atomic operation. The return value is the post-decrement value of *Target*. No overflow error is raised, in a 32-bit or a 64-bit build: decrementing -9,223,372,036,854,775,808 gives 9,223,372,036,854,775,807.

### See Also

- [InterlockedIncrement64](InterlockedIncrement64) function
- [InterlockedDecrement32](InterlockedDecrement32) function
- [InterlockedCompareExchange64](InterlockedCompareExchange64) function
