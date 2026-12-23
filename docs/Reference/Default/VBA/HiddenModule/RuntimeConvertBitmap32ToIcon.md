---
title: RuntimeConvertBitmap32ToIcon
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeConvertBitmap32ToIcon
---
# RuntimeConvertBitmap32ToIcon
{: .no_toc }

Converts a 32-bit GDI bitmap to an icon and returns the icon's handle through a variable.

Syntax: **RuntimeConvertBitmap32ToIcon** *hBitmap*, *hIcon*

*hBitmap*
: *required* **LongPtr**. The handle of the bitmap to convert.

*hIcon*
: *required* **LongPtr**, passed by reference. Receives the handle of the icon.

[RuntimeConvertBitmapToIcon](RuntimeConvertBitmapToIcon) has the same parameters. The procedure is declared without a description.

### See Also

- [RuntimeConvertBitmapToIcon](RuntimeConvertBitmapToIcon) procedure
- [CreateStdPictureFromHandle](CreateStdPictureFromHandle) function
- [ConvertIconToBitmap](ConvertIconToBitmap) function
