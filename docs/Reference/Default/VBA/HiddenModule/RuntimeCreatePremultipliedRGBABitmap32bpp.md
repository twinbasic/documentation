---
title: RuntimeCreatePremultipliedRGBABitmap32bpp
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeCreatePremultipliedRGBABitmap32bpp
---
# RuntimeCreatePremultipliedRGBABitmap32bpp
{: .no_toc }

Returns a picture made from a 32-bit bitmap, for drawing with alpha.

Syntax: **RuntimeCreatePremultipliedRGBABitmap32bpp(** *Bitmap32*, *test*, *test2* **)** **As IPictureDisp**

*Bitmap32*
: *required* **LongPtr**. The handle of a 32-bit-per-pixel bitmap.

*test*
: *required* **IPicture**. Declared with this name.

*test2*
: *required* **IPicture**. Declared with this name.

The result is an **IPictureDisp**.

The **VB** package's picture drawing code calls it for a bitmap picture that has 32 bits per pixel and a pixel-data pointer, and that is not marked transparent. It passes the picture's handle as *Bitmap32* and the same picture as both *test* and *test2*. It converts the result to an **IPicture**, takes its **Handle** and draws it as a picture that has alpha.

### See Also

- [RuntimeCreateScaledPicture](RuntimeCreateScaledPicture) function
- [CreateStdPictureFromHandle](CreateStdPictureFromHandle) function
