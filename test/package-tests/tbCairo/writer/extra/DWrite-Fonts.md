## DirectWrite Types

The package declares Cairo's DirectWrite functions by hand, since Cairo's `cairo-dwrite.h` can be read only as C++. A DirectWrite object, such as an **IDWriteFontFace** or an **IDWriteRenderingParams**, is a **LongPtr**: the program passes `ObjPtr` of its reference to the object's interface, which it declares itself.

Cairo takes a reference of its own to each object it is given, so the program may release its own reference afterwards. The pointer that [**cairo_dwrite_font_face_get_rendering_params**](#cairo_dwrite_font_face_get_rendering_params) returns carries no reference: a program that keeps the object in a variable of its interface adds a reference first.

The package also declares a type of DirectWrite's own:

### DWRITE_MEASURING_MODE
{: #DWRITE_MEASURING_MODE }

How DirectWrite measures the glyphs of a text: [**DWRITE_MEASURING_MODE**](https://learn.microsoft.com/en-us/windows/win32/api/dcommon/ne-dcommon-dwrite_measuring_mode), from the Windows SDK's `dcommon.h`.

| Member | Value | Description |
|:-------|------:|:------------|
| **DWRITE_MEASURING_MODE_NATURAL**{: #DWRITE_MEASURING_MODE_NATURAL } | 0 | The glyphs' ideal metrics, independent of the resolution of the device. |
| **DWRITE_MEASURING_MODE_GDI_CLASSIC**{: #DWRITE_MEASURING_MODE_GDI_CLASSIC } | 1 | Metrics compatible with the display, tuned for the resolution of the device. |
| **DWRITE_MEASURING_MODE_GDI_NATURAL**{: #DWRITE_MEASURING_MODE_GDI_NATURAL } | 2 | The metrics that GDI gives the glyphs with ClearType's natural widths, at the resolution of the device. |
