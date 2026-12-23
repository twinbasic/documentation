---
title: RuntimeBase64Decode
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeBase64Decode
---
# RuntimeBase64Decode
{: .no_toc }

Decodes Base64 text to the data it encodes.

Syntax: **RuntimeBase64Decode**(*Value*) **As String**

*Value*
: *required* **String**. The Base64 text to decode.

twinBASIC's own CEF package passes it Base64 text converted with [**StrConv**](../Strings/StrConv) and `vbFromUnicode`, and assigns the result to a **Byte** array. [**RuntimeBase64Encode**](RuntimeBase64Encode) produces the text it expects.

### See Also

- [RuntimeBase64Encode](RuntimeBase64Encode) function
- [RuntimeReadFileDataBase64](RuntimeReadFileDataBase64) function
