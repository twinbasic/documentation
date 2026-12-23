---
title: git2_stdint
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_stdint
has_toc: false
---

# git2_stdint module
{: .no_toc }

The limits of C's integer types, from `stdint.h`, which libgit2's headers use.

The declarations of libgit2's header `git2/stdint.h`. libgit2's reference has no page for `git2/stdint.h`.

* TOC
{:toc}

## Constants

| Name | Value | Description |
|------|-------|-------------|
| **INT_FAST16_MAX**{: #INT_FAST16_MAX } | `2147483647` | The largest value of C's `int_fast16_t`, the fastest signed type of at least 16 bits, which is 32 bits wide on Windows. |
| **INT_FAST16_MIN**{: #INT_FAST16_MIN } | `&H80000000` | The smallest value of C's `int_fast16_t`, the fastest signed type of at least 16 bits, which is 32 bits wide on Windows. |
| **INT_FAST32_MAX**{: #INT_FAST32_MAX } | `2147483647` | The largest value of C's `int_fast32_t`, the fastest signed type of at least 32 bits. |
| **INT_FAST32_MIN**{: #INT_FAST32_MIN } | `&H80000000` | The smallest value of C's `int_fast32_t`, the fastest signed type of at least 32 bits. |
| **INT_FAST64_MAX**{: #INT_FAST64_MAX } | `9223372036854775807^` | The largest value of C's `int_fast64_t`, the fastest signed type of at least 64 bits. |
| **INT_FAST64_MIN**{: #INT_FAST64_MIN } | `&H8000000000000000^` | The smallest value of C's `int_fast64_t`, the fastest signed type of at least 64 bits. |
| **INT_FAST8_MAX**{: #INT_FAST8_MAX } | `127` | The largest value of C's `int_fast8_t`, the fastest signed type of at least 8 bits. |
| **INT_FAST8_MIN**{: #INT_FAST8_MIN } | `-128` | The smallest value of C's `int_fast8_t`, the fastest signed type of at least 8 bits. |
| **INT_LEAST16_MAX**{: #INT_LEAST16_MAX } | `32767` | The largest value of C's `int_least16_t`, the smallest signed type of at least 16 bits. |
| **INT_LEAST16_MIN**{: #INT_LEAST16_MIN } | `-32768` | The smallest value of C's `int_least16_t`, the smallest signed type of at least 16 bits. |
| **INT_LEAST32_MAX**{: #INT_LEAST32_MAX } | `2147483647` | The largest value of C's `int_least32_t`, the smallest signed type of at least 32 bits. |
| **INT_LEAST32_MIN**{: #INT_LEAST32_MIN } | `&H80000000` | The smallest value of C's `int_least32_t`, the smallest signed type of at least 32 bits. |
| **INT_LEAST64_MAX**{: #INT_LEAST64_MAX } | `9223372036854775807^` | The largest value of C's `int_least64_t`, the smallest signed type of at least 64 bits. |
| **INT_LEAST64_MIN**{: #INT_LEAST64_MIN } | `&H8000000000000000^` | The smallest value of C's `int_least64_t`, the smallest signed type of at least 64 bits. |
| **INT_LEAST8_MAX**{: #INT_LEAST8_MAX } | `127` | The largest value of C's `int_least8_t`, the smallest signed type of at least 8 bits. |
| **INT_LEAST8_MIN**{: #INT_LEAST8_MIN } | `-128` | The smallest value of C's `int_least8_t`, the smallest signed type of at least 8 bits. |
| **INT16_MAX**{: #INT16_MAX } | `32767` | The largest value of a signed 16-bit integer. |
| **INT16_MIN**{: #INT16_MIN } | `-32768` | The smallest value of a signed 16-bit integer. |
| **INT32_MAX**{: #INT32_MAX } | `2147483647` | The largest value of a signed 32-bit integer. |
| **INT32_MIN**{: #INT32_MIN } | `&H80000000` | The smallest value of a signed 32-bit integer, -2147483648. |
| **INT64_MAX**{: #INT64_MAX } | `9223372036854775807^` | The largest value of a signed 64-bit integer. |
| **INT64_MIN**{: #INT64_MIN } | `&H8000000000000000^` | The smallest value of a signed 64-bit integer, -9223372036854775808. |
| **INT8_MAX**{: #INT8_MAX } | `127` | The largest value of a signed 8-bit integer. |
| **INT8_MIN**{: #INT8_MIN } | `-128` | The smallest value of a signed 8-bit integer. |
| **INTMAX_MAX**{: #INTMAX_MAX } | `9223372036854775807^` | The largest value of C's `intmax_t`, the widest signed integer type, 64 bits. |
| **INTMAX_MIN**{: #INTMAX_MIN } | `&H8000000000000000^` | The smallest value of C's `intmax_t`, the widest signed integer type, 64 bits. |
| **INTPTR_MAX**{: #INTPTR_MAX } | `9223372036854775807^` (64-bit), `2147483647` (32-bit) | The largest value of C's `intptr_t`, a signed integer the size of a pointer, as a **LongPtr** is. |
| **INTPTR_MIN**{: #INTPTR_MIN } | `&H8000000000000000^` (64-bit), `&H80000000` (32-bit) | The smallest value of C's `intptr_t`, a signed integer the size of a pointer, as a **LongPtr** is. |
| **PTRDIFF_MAX**{: #PTRDIFF_MAX } | `9223372036854775807^` (64-bit), `2147483647` (32-bit) | The largest value of C's `ptrdiff_t`, the signed difference of two pointers, the size of a **LongPtr**. |
| **PTRDIFF_MIN**{: #PTRDIFF_MIN } | `&H8000000000000000^` (64-bit), `&H80000000` (32-bit) | The smallest value of C's `ptrdiff_t`, the signed difference of two pointers, the size of a **LongPtr**. |
| **SIG_ATOMIC_MAX**{: #SIG_ATOMIC_MAX } | `2147483647` | The largest value of C's `sig_atomic_t`, an integer that a signal handler can read or write in one step. |
| **SIG_ATOMIC_MIN**{: #SIG_ATOMIC_MIN } | `&H80000000` | The smallest value of C's `sig_atomic_t`, an integer that a signal handler can read or write in one step. |
| **SIZE_MAX**{: #SIZE_MAX } | `-1^` (64-bit), `&HFFFFFFFF` (32-bit) | The largest value of C's `size_t`, the unsigned type of a size in memory, which the package declares as **LongPtr**: all its bits set, which read as -1. |
| **UINT_FAST16_MAX**{: #UINT_FAST16_MAX } | `&HFFFFFFFF` | The largest value of C's `uint_fast16_t`, the fastest unsigned type of at least 16 bits, which is 32 bits wide on Windows: all 32 bits set, which read as -1 in a **Long**. |
| **UINT_FAST32_MAX**{: #UINT_FAST32_MAX } | `&HFFFFFFFF` | The largest value of C's `uint_fast32_t`, the fastest unsigned type of at least 32 bits: all 32 bits set, which read as -1 in a **Long**. |
| **UINT_FAST64_MAX**{: #UINT_FAST64_MAX } | `-1^` | The largest value of C's `uint_fast64_t`, the fastest unsigned type of at least 64 bits: all 64 bits set, which read as -1 in a **LongLong**. |
| **UINT_FAST8_MAX**{: #UINT_FAST8_MAX } | `255` | The largest value of C's `uint_fast8_t`, the fastest unsigned type of at least 8 bits. |
| **UINT_LEAST16_MAX**{: #UINT_LEAST16_MAX } | `65535` | The largest value of C's `uint_least16_t`, the smallest unsigned type of at least 16 bits. |
| **UINT_LEAST32_MAX**{: #UINT_LEAST32_MAX } | `&HFFFFFFFF` | The largest value of C's `uint_least32_t`, the smallest unsigned type of at least 32 bits: all 32 bits set, which read as -1 in a **Long**. |
| **UINT_LEAST64_MAX**{: #UINT_LEAST64_MAX } | `-1^` | The largest value of C's `uint_least64_t`, the smallest unsigned type of at least 64 bits: all 64 bits set, which read as -1 in a **LongLong**. |
| **UINT_LEAST8_MAX**{: #UINT_LEAST8_MAX } | `255` | The largest value of C's `uint_least8_t`, the smallest unsigned type of at least 8 bits. |
| **UINT16_MAX**{: #UINT16_MAX } | `65535` | The largest value of an unsigned 16-bit integer. |
| **UINT32_MAX**{: #UINT32_MAX } | `&HFFFFFFFF` | The largest value of an unsigned 32-bit integer: all 32 bits set, which read as -1 in a **Long**. |
| **UINT64_MAX**{: #UINT64_MAX } | `-1^` | The largest value of an unsigned 64-bit integer: all 64 bits set, which read as -1 in a **LongLong**. |
| **UINT8_MAX**{: #UINT8_MAX } | `255` | The largest value of an unsigned 8-bit integer. |
| **UINTMAX_MAX**{: #UINTMAX_MAX } | `-1^` | The largest value of C's `uintmax_t`, the widest unsigned integer type: all 64 bits set, which read as -1 in a **LongLong**. |
| **UINTPTR_MAX**{: #UINTPTR_MAX } | `-1^` (64-bit), `&HFFFFFFFF` (32-bit) | The largest value of C's `uintptr_t`, an unsigned integer the size of a pointer: all its bits set, which read as -1 in a **LongPtr**. |
| **WCHAR_MAX**{: #WCHAR_MAX } | `65535` | The largest value of C's `wchar_t`, the unsigned 16-bit character type of Windows. |
| **WCHAR_MIN**{: #WCHAR_MIN } | `0` | The smallest value of C's `wchar_t`, the unsigned 16-bit character type of Windows. |
| **WINT_MAX**{: #WINT_MAX } | `65535` | The largest value of C's `wint_t`, a type that holds any `wchar_t`, 16 bits wide on Windows. |
| **WINT_MIN**{: #WINT_MIN } | `0` | The smallest value of C's `wint_t`, a type that holds any `wchar_t`, 16 bits wide on Windows. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
