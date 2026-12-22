---
title: RuntimePrinterGetFonts
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimePrinterGetFonts
---
# RuntimePrinterGetFonts
{: .no_toc }

Fills a string array with the font names for a device context.

Syntax: **RuntimePrinterGetFonts** *hDC*, *Out()*

*hDC*
: *required* **LongPtr**. A device context handle.

*Out()*
: *required* **String** array, passed by reference. Receives the font names.

The **VB** package's [**Printer**](../../Packages/VB/Printer/) object calls it with its device context handle and a **String** array that it keeps, the first time its **FontCount** or **Fonts** property is read. **FontCount** is then the array's upper bound plus 1, and **Fonts** returns the element at the given index.

### See Also

- [Printer](../../Packages/VB/Printer/) class
- [RuntimePatchGetClipBoxForHdc](RuntimePatchGetClipBoxForHdc) procedure
