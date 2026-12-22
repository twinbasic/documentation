---
title: RuntimeCreateScaledPicture
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeCreateScaledPicture
---
# RuntimeCreateScaledPicture
{: .no_toc }

Returns a picture scaled to a given width and height.

Syntax: **RuntimeCreateScaledPicture(** *Picture*, *ImageWidth*, *ImageHeight*, *ConvertToIcon*, *CreatedMaskedIcon* **)** **As IPicture**

*Picture*
: *required* **IPicture**. The source picture.

*ImageWidth*
: *required* **Long**. The width of the result.

*ImageHeight*
: *required* **Long**. The height of the result.

*ConvertToIcon*
: *required* **Boolean**. Selects whether the result may be an icon.

*CreatedMaskedIcon*
: *required* **Boolean**. Used together with *ConvertToIcon*.

The result is a new **IPicture**.

The **WinNativeCommonCtls** package's **ImageList** calls it with the image list's **ImageWidth** and **ImageHeight**, *ConvertToIcon* **True**, and *CreatedMaskedIcon* **True** when the list's **ColorDepth** is not 32 bits. It then reads the result's **Type** and handles a bitmap and an icon in separate branches. The image list's property page calls it with *ConvertToIcon* and *CreatedMaskedIcon* both **False**, to make a thumbnail, and assigns the result to a **StdPicture**.

### See Also

- [CreateStdPictureFromHandle](CreateStdPictureFromHandle) function
- [RuntimeCreateResampledBitmap](RuntimeCreateResampledBitmap) function
