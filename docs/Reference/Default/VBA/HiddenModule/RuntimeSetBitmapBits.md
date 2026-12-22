---
title: RuntimeSetBitmapBits
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeSetBitmapBits
---
# RuntimeSetBitmapBits
{: .no_toc }

Sets the data of a GDI bitmap from a pointer.

Syntax: **RuntimeSetBitmapBits** *hBitmap*, *Data*

*hBitmap*
: *required* **LongPtr**. The handle of a GDI bitmap (`HBITMAP`).

*Data*
: *required* **LongPtr**. A pointer to the data.

The procedure is a runtime entry point, declared in the (Default) module without a description. Its counterpart is [RuntimeGetBitmapBits](RuntimeGetBitmapBits).

### See Also

- [RuntimeGetBitmapBits](RuntimeGetBitmapBits) procedure
- [CreateStdPictureFromHandle](CreateStdPictureFromHandle) function
