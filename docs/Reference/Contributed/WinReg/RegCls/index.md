---
title: RegCls
parent: WinReg Package
permalink: /tB/Packages/Contributed/WinReg/RegCls/
has_toc: false
---

# RegCls class
{: .no_toc }

A Windows Registry helper class that reads, writes, deletes, and enumerates registry keys and values through the Win32 `advapi32` API.

**RegCls** wraps the most common registry operations---reading and writing string and DWORD values, creating and deleting keys, checking whether a key or value exists, and enumerating all values under a key---into a single class. It declares the [**RegKeyspace**](../RegKeyspace) and [**enumRegSzType**](../enumRegSzType) enumerations and its own copies of the `advapi32` declarations it uses, and takes `RegOpenKeyEx`, `RegSetValueEx` and the types **BOOL** and **REGTYPES** from the **WinDevLib** package. A comment in the source recommends the declarations of **WinDevLib** over the class's own.

```tb check_build
Dim reg As New RegCls

' Write a value
reg.WriteString HKEY_CURRENT_USER, "Software\MyApp", "UserName", "Alice"

' Read it back
Dim name As String
name = reg.ReadString(HKEY_CURRENT_USER, "Software\MyApp", "UserName", "DefaultUser")
name = Split(name, vbNullChar)(0)   ' ReadString pads the text with NUL characters
Debug.Print name   ' Alice

' Check for the key
If reg.KeyExists(HKEY_CURRENT_USER, "Software\MyApp") Then
    Debug.Print "Key exists."
End If
```

* TOC
{:toc}

## Methods

Each method has a page of its own.

- [ConvertValueToString](ConvertValueToString) -- converts a registry value, from an open key handle or from a byte array, to a **String**
- [CreateKey](CreateKey) -- creates a key, with any intermediate keys that do not exist
- [DeleteKey](DeleteKey) -- deletes a key that has no subkeys
- [DeleteKeyEx](DeleteKeyEx) -- deletes a key together with all its subkeys and values
- [DeleteValue](DeleteValue) -- deletes a named value from a key
- [EnumValues](EnumValues) -- returns a **Dictionary** of the names and the string forms of all values under a key
- [GetRegistryValueType](GetRegistryValueType) -- returns the type code of a named value
- [KeyExists](KeyExists) -- returns whether a key exists
- [ReadDWORD](ReadDWORD) -- reads a `REG_DWORD` value as a **Long**
- [ReadString](ReadString) -- reads a `REG_SZ` value as a **String**
- [ValueExists](ValueExists) -- returns whether a named value exists under a key
- [WriteDWORD](WriteDWORD) -- writes a `REG_DWORD` value, creating the key if needed
- [WriteString](WriteString) -- writes a `REG_SZ` value, creating the key if needed

## Remarks

**RegCls** requires the **WinDevLib** package. The class declares the enumerations [**RegKeyspace**](../RegKeyspace) and [**enumRegSzType**](../enumRegSzType), its own copies of `RegCreateKeyEx`, `RegQueryValueEx`, `RegDeleteValue`, `RegDeleteKey`, `RegCloseKey`, `RegEnumKeyEx` and `RegEnumValue`, and the constants `ERROR_SUCCESS` and `KEY_*` that it uses. The code relies on **WinDevLib** for `RegOpenKeyEx`, `RegSetValueEx`, the types `REGTYPES` and `BOOL`, and the types that its own declarations use (`RegOptions`, `REGSAM`, `SECURITY_ATTRIBUTES`, `FILETIME` and `RegistryCreateDispositions`). The package embeds **WinDevLib**; a project that names those types or calls those functions itself references **WinDevLib** as well.

The `BOOL` return type used by the create, write and delete methods is declared by WinDevLib. The methods assign it a **Boolean** result, so it can be tested directly in an `If` statement.

All methods use `On Error Resume Next` internally. A failure in a Win32 API call causes the method to return its failure indicator (**False**, the default value, `REG_NONE` or **Nothing**, depending on the method) rather than raising an error to the caller.

Registry handles are closed with `RegCloseKey` in every code path where `RegOpenKeyEx` or `RegCreateKeyEx` succeeded. Most methods skip the call when the open fails, because no valid handle exists then; **KeyExists**, **CreateKey** and **DeleteKeyEx** call `RegCloseKey` unconditionally.

## Example

This example stores and retrieves application settings.

```tb check_build
Dim reg As New RegCls
Const AppKey As String = "Software\MyApp"

' First run: write defaults
If Not reg.KeyExists(HKEY_CURRENT_USER, AppKey) Then
    reg.WriteString  HKEY_CURRENT_USER, AppKey, "UserName", "DefaultUser"
    reg.WriteDWORD   HKEY_CURRENT_USER, AppKey, "RunCount",  0
End If

' Read settings
Dim userName As String
Dim runCount As Long
userName = reg.ReadString(HKEY_CURRENT_USER, AppKey, "UserName", "DefaultUser")
runCount  = reg.ReadDWORD( HKEY_CURRENT_USER, AppKey, "RunCount",  0)

' Increment the run counter
reg.WriteDWORD HKEY_CURRENT_USER, AppKey, "RunCount", runCount + 1

' Enumerate all values in the key
Dim d As Dictionary
Set d = reg.EnumValues(HKEY_CURRENT_USER, AppKey)
If Not d Is Nothing Then
    Dim k As Variant
    For Each k In d.Keys
        Debug.Print k & " = " & d(k)
    Next
End If

' Clean up on uninstall
reg.DeleteKeyEx HKEY_CURRENT_USER, AppKey
```

## See Also

- [WinReg](../) package -- overview and installation
