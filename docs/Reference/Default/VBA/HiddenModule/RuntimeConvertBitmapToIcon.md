---
title: RuntimeConvertBitmapToIcon
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeConvertBitmapToIcon
---
# RuntimeConvertBitmapToIcon
{: .no_toc }

Converts a GDI bitmap to an icon and returns the icon's handle through a variable.

Syntax: **RuntimeConvertBitmapToIcon** *hBitmap*, *hIcon*

*hBitmap*
: *required* **LongPtr**. The handle of the bitmap to convert.

*hIcon*
: *required* **LongPtr**, passed by reference. Receives the handle of the icon.

[RuntimeConvertBitmap32ToIcon](RuntimeConvertBitmap32ToIcon) has the same parameters and is the variant named for 32-bit bitmaps. The procedure is declared without a description.

### See Also

- [RuntimeConvertBitmap32ToIcon](RuntimeConvertBitmap32ToIcon) procedure
- [CreateStdPictureFromHandle](CreateStdPictureFromHandle) function
- [ConvertIconToBitmap](ConvertIconToBitmap) function
