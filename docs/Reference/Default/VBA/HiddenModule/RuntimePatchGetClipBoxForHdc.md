---
title: RuntimePatchGetClipBoxForHdc
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimePatchGetClipBoxForHdc
---
# RuntimePatchGetClipBoxForHdc
{: .no_toc }

Applies a runtime patch to the clip-box query of a device context, and removes it again.

Syntax: **RuntimePatchGetClipBoxForHdc** *hDC*

*hDC*
: *required* **LongPtr**. A device context handle, or `vbNullPtr`.

The **VB** package's **Report** control calls it with its device context just before it plays an enhanced metafile into that context, and again with `vbNullPtr` just after. The procedure is declared without a description.

### See Also

- [RuntimePrinterGetFonts](RuntimePrinterGetFonts) procedure
