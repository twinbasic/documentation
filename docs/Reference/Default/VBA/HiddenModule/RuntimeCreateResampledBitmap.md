---
title: RuntimeCreateResampledBitmap
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeCreateResampledBitmap
---
# RuntimeCreateResampledBitmap
{: .no_toc }

Returns the handle of a bitmap resampled to a given width and height.

Syntax: **RuntimeCreateResampledBitmap(** *hDC*, *hBmp*, *Width*, *Height*, *FilterIdx* **)** **As LongPtr**

*hDC*
: *required* **LongPtr**. A device context handle.

*hBmp*
: *required* **LongPtr**. The handle of the source bitmap.

*Width*
: *required* **Long**. The width of the result.

*Height*
: *required* **Long**. The height of the result.

*FilterIdx*
: *required* **Long**. Selects the resampling filter.

The result is the handle of a new bitmap.

The **VB** package's **Image** control calls it when it paints a bitmap picture at a size other than the picture's own and its **StretchMode** is above **vbStretchColorOnColor**. It passes the paint device context, the picture's **Handle**, the size to draw, and `StretchMode - 2` as *FilterIdx*. It then wraps the result with [CreateStdPictureFromHandle](CreateStdPictureFromHandle), passing **True** for *TakeOwnership*, and draws that picture.

### See Also

- [CreateStdPictureFromHandle](CreateStdPictureFromHandle) function
- [RuntimeCreateScaledPicture](RuntimeCreateScaledPicture) function
