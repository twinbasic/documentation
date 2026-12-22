---
title: RuntimeBase64Encode
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeBase64Encode
---
# RuntimeBase64Encode
{: .no_toc }

Encodes data as Base64 text.

Syntax: **RuntimeBase64Encode**(*Value*) **As String**

*Value*
: *required* **String**. The data to encode.

twinBASIC's own CEF package passes it a byte array, or a string converted to UTF-8 bytes with [**StrConv**](../Strings/StrConv) and `vbUTF8`, and converts the result back with `StrConv(..., vbUnicode)` before using it as text. [**RuntimeBase64Decode**](RuntimeBase64Decode) reverses the encoding.

### See Also

- [RuntimeBase64Decode](RuntimeBase64Decode) function
- [RuntimeReadFileDataBase64](RuntimeReadFileDataBase64) function
