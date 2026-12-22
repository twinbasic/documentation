---
title: RuntimeGetBitmapBits
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeGetBitmapBits
---
# RuntimeGetBitmapBits
{: .no_toc }

Reads a value for a GDI bitmap handle into a **LongPtr** variable that the caller supplies.

Syntax: **RuntimeGetBitmapBits** *hBitmap*, *Out*

*hBitmap*
: *required* **LongPtr**. The handle of a GDI bitmap (`HBITMAP`).

*Out*
: *required* **LongPtr**, passed by reference. Receives the result.

The procedure is a runtime entry point, declared in the (Default) module without a description. Its counterpart is [RuntimeSetBitmapBits](RuntimeSetBitmapBits), which takes a bitmap handle and a pointer.

### See Also

- [RuntimeSetBitmapBits](RuntimeSetBitmapBits) procedure
- [CreateStdPictureFromHandle](CreateStdPictureFromHandle) function
