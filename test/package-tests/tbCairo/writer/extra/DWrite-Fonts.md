## DirectWrite Types

The package declares Cairo's DirectWrite functions by hand, since Cairo's `cairo-dwrite.h` can be read only as C++. A DirectWrite object, such as an **IDWriteFontFace** or an **IDWriteRenderingParams**, is a **LongPtr**: the program passes `ObjPtr` of its reference to the object's interface, which it declares itself. The package declares one type of DirectWrite's own:

### DWRITE_MEASURING_MODE
{: #DWRITE_MEASURING_MODE }

How DirectWrite measures the glyphs of a text: [**DWRITE_MEASURING_MODE**](https://learn.microsoft.com/en-us/windows/win32/api/dcommon/ne-dcommon-dwrite_measuring_mode), from the Windows SDK's `dcommon.h`.

| Member | Value | Description |
|:-------|------:|:------------|
| **DWRITE_MEASURING_MODE_NATURAL**{: #DWRITE_MEASURING_MODE_NATURAL } | 0 | The glyphs' ideal metrics, independent of the resolution of the device. |
| **DWRITE_MEASURING_MODE_GDI_CLASSIC**{: #DWRITE_MEASURING_MODE_GDI_CLASSIC } | 1 | The metrics that GDI gives the glyphs with the font's hinting, at the resolution of the device. |
| **DWRITE_MEASURING_MODE_GDI_NATURAL**{: #DWRITE_MEASURING_MODE_GDI_NATURAL } | 2 | The metrics that GDI gives the glyphs with ClearType's natural widths, at the resolution of the device. |
