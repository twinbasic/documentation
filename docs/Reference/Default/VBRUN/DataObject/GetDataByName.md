---
title: GetDataByName
parent: DataObject
permalink: /tB/Packages/VBRUN/DataObject/GetDataByName
---
# GetDataByName
{: .no_toc }

Returns the value previously stored in the **DataObject** under a format identified by name, as a **Variant**.

Syntax: *object*.**GetDataByName(** *Format* **)**

*object*
: *required* An object expression that evaluates to a **DataObject**.

*Format*
: *required* A **String** giving the name of the format to read back --- typically the name a custom clipboard format was registered under with `RegisterClipboardFormat`. The name is compared with the [**Name**](DataObjectFormat#name) of each format the **DataObject** holds, so a built-in format is found only under a name such as `"[1_TEXT]"`, not `"Text"`. If none matches, error 5 (*Invalid procedure call or argument*) is raised; test first with [**GetFormatByName**](GetFormatByName) when the format may not be present.

The data is returned as [**GetData**](GetData) returns it for the matching format. **GetDataByName** is available only on the **DataObject** that a drop target receives; on the one a drag source receives, it raises error 425 (*Invalid object use*).

> [!NOTE]
> **GetDataByName** is a twinBASIC addition; it has no equivalent in VB6. Use it when the consumer side knows the format only by its registered name and does not have the corresponding numeric identifier available. For the standard built-in formats, [**GetData**](GetData) with a **ClipboardConstants** value is more direct.

### Example

```tb check_build
If Data.GetFormatByName("HTML Format") Then
    Dim Html As String
    Html = Data.GetDataByName("HTML Format")
End If
```

### See Also

- [GetData](GetData) method
- [GetFormatByName](GetFormatByName) method
- [AvailableFormats](AvailableFormats) method
