---
title: "Sample 2: GetIPAddresses"
parent: Samples
grand_parent: Tutorials
nav_order: 5
permalink: /Tutorials/Samples/GetIPAddresses
---

# Sample 2: GetIPAddresses
{: .no_toc }

GetIPAddresses lists the IPv4 addresses of the machine in a message box. It does this by calling the Windows API function `GetIpAddrTable`, which fills a block of memory that the program must size, read and decode itself. The sample shows the whole pattern of an API call that returns a table: the `Declare` statement, a `Type` that mirrors a C structure, the call that asks for the size, the call that gets the data, and `CopyMemory` to read it.

![Sample 2 in the code editor: the Declare statements of CopyMemory and GetIpAddrTable, the IPINFO type, and the code that asks for the buffer size, allocates the buffer and reads the table.](Images/Sample_2.png){:width="1004" height="508"}

The sample is in [the samples repository](https://github.com/twinbasic/samples/tree/main/Sample%202.%20%20%20%20GetIPAddresses). To open it in the IDE, choose **New / Open Project**, then the **Samples** section, and open the card **GetIPAddresses**; [Samples](../../tB/IDE/Starting/Samples) describes how a sample opens. The [Calling the Windows API](../Windows-API) tutorial covers the basics of `Declare` first, with a simpler function. A program can also call native code by linking it into the EXE, as [Sample 17](Static-Library-SQLite) and [Sample 18](Static-Library-libdeflate) do.

- TOC
{:toc}

## What you need and how to run it

Nothing beyond the IDE. Press **Start** (<kbd>F5</kbd>). The program runs `Main`, and a message box lists the addresses in ascending order, separated by semicolons. The loopback address, `127.0.0.1`, is one of them. The addresses depend on the machine and its network adapters. The program only reads the address table, and changes nothing.

![The message box of Sample 2, titled IPAddresses project: "IPV4 addresses assigned to this machine:", then 127.0.0.1 and 192.168.1.20, each followed by a semicolon.](Images/Sample_2_MessageBox.png){:width="257" height="154"}

The addresses in the picture are examples. The semicolon after the last address is one of the [shortcuts in the sample](#shortcuts-in-the-sample).

The code is old: its comment says it comes from a VBA tutorial of 2005. It runs in twinBASIC as it is, in a 32-bit build and in a 64-bit build.

## Declaring the two API functions

The module starts with the two `Declare` statements:

```tb check_build
Private Declare PtrSafe Sub CopyMemory Lib "kernel32" Alias "RtlMoveMemory" (Destination As Any, Source As Any, ByVal Length As LongPtr)
Private Declare PtrSafe Function GetIpAddrTable Lib "Iphlpapi" (pIPAdrTable As Byte, pdwSize As Long, ByVal Sort As Long) As Long
```

A [**Declare**](../../tB/Core/Declare) statement names a function in a DLL and gives it a signature, and after that the program calls it like a procedure of its own. Each part has a purpose:

- **PtrSafe** says that the declaration is correct for 64-bit programs too. It is the form to write in all new code.
- **Lib** names the DLL. `GetIpAddrTable` is in `Iphlpapi.dll`, and `RtlMoveMemory` in `kernel32.dll`.
- **Alias** gives the name that the DLL exports. Windows exports the memory-copy function as `RtlMoveMemory`, and the program calls it `CopyMemory`.
- **ByVal Length As LongPtr**. The size of a block of memory is as wide as a pointer: 4 bytes in a 32-bit build and 8 bytes in a 64-bit one. [**LongPtr**](../../tB/Core/LongPtr) has the right width in both. The 64-bit page says which Windows types need it: [64bit Compilation](../../Features/64bit).
- **As Any** on `CopyMemory` accepts a variable of any type, passed by reference. A copy routine must take any block, but the compiler cannot check the types it is given. A call that passes a wrong variable or a wrong length compiles, and overwrites memory when it runs. Use **As Any** only for a function of this kind, and keep the calls to it few and small.

[Enhanced API Declarations](../../Features/Advanced/API-Declarations) describes what twinBASIC adds to **Declare**.

## A Type that matches a C structure

`GetIpAddrTable` returns rows of the Windows structure `MIB_IPADDRROW`. The sample declares the same layout as a [**Type**](../../tB/Core/Type), with the field names it prefers:

```tb check_build
Type IPINFO
    dwAddr As Long          ' IP address
    dwIndex As Long         ' interface index
    dwMask As Long          ' subnet mask
    dwBCastAddr As Long     ' broadcast address
    dwReasmSize  As Long    ' assembly size
    Reserved1 As Integer
    Reserved2 As Integer
End Type
```

The fields must have the same types, in the same order, as the C structure, because the program copies raw bytes from the API's buffer into it. Five **Long** fields and two **Integer** fields make 24 bytes, and none of them is a pointer, so the structure has the same size in 32-bit and 64-bit builds. The sample reads that size with [**LenB**](../../tB/Modules/Strings/Len), which gives the in-memory size of a Type.

## Two calls: the size, then the table

The function cannot know how large the table is, so it asks Windows first:

```tb
Call GetIpAddrTable(ByVal 0&, BufferRequired, 1)

If BufferRequired > 0 Then
    ReDim Buffer(0 To BufferRequired - 1) As Byte

    If GetIpAddrTable(Buffer(0), BufferRequired, 1) = 0 Then
```

The first call passes `ByVal 0&`, a null pointer, instead of a buffer. Windows fails the call and writes the size it needs into `BufferRequired`. The function then makes a byte array of that size with [**ReDim**](../../tB/Core/ReDim) and calls again with the first byte of the array, `Buffer(0)`, which passes the array's address. A return value of 0 means success. The third argument, `1`, asks for the rows sorted by address.

This two-call pattern is common in the Windows API: one call to measure, one to fill. Many functions that return a list of unknown length work this way.

## Reading the buffer with CopyMemory

The buffer holds a 4-byte count, then the rows one after another. The function reads the count into a **Long** with `CopyMemory`, and then copies each row into a variable of the Type:

```tb
StructSize = LenB(IPTableRow)
CopyMemory NumIPAddresses, Buffer(0), 4

While Count < NumIPAddresses
    CopyMemory IPTableRow, Buffer(4 + (Count * StructSize)), StructSize
    IPAddress = IPAddressToString(IPTableRow.dwAddr)
    ...
    Count = Count + 1
Wend
```

Row number `Count` starts at byte `4 + Count * StructSize`: 4 bytes of count, then one row for each earlier entry. The loop is a [**While...Wend**](../../tB/Core/While-Wend) loop that adds 1 to `Count` itself. A [**For...Next**](../../tB/Core/For-Next) loop would count by itself, and is the more usual choice for a number of passes that is known in advance.

The address field, `dwAddr`, is a **Long** that holds four bytes in network order. `IPAddressToString` copies the **Long** into an array of four bytes, and joins them with dots:

```tb inert=excerpt
Dim IPBytes(3) As Byte
CopyMemory IPBytes(0), EncodedAddress, 4

While Count < 4
    IPAddressToString = IPAddressToString & CStr(IPBytes(Count)) & IIf(Count < 3, ".", "")
    Count = Count + 1
Wend
```

The function's own name works as its result variable. A comment in the sample notes that the API function `inet_ntoa` does the same job. The results are joined with the `&=` operator, which twinBASIC adds: `GetIPAddresses &= IPAddress & ";     "` is the same as assigning `GetIPAddresses & IPAddress & ";     "` to the function's result. [Operators](../../Features/Language/Operators) lists the compound assignments.

## Error handling

The function sets up a handler with [**On Error**](../../tB/Core/On-Error). If anything raises an error, the code at the label shows a message box, and names the place with two compile-time values of twinBASIC:

```tb
On Error GoTo ErrorHandler:
...
ErrorHandler:
    MsgBox "An error has occured in " & CurrentComponentName & "." & CurrentProcedureName & ":" & _
            vbCrLf & vbCrLf & Err.Description & " (" & CStr(Err.Number) & ")"
```

[**CurrentComponentName**](../../tB/Modules/Compilation/CurrentComponentName) and [**CurrentProcedureName**](../../tB/Modules/Compilation/CurrentProcedureName) give the names of the module and the procedure where they are written, so the message stays right when the procedure is renamed. [**Err**](../../tB/Modules/Information/Err) describes the error.

## Shortcuts in the sample

The sample is a demonstration, and it takes three shortcuts that real code should not.

- **A failed call returns an empty string with no word of it.** The first call's result is dropped, and when the second call fails, the `If` simply does not run. The caller gets `""` and cannot tell "no addresses" from "the API failed". Check the results. The first call must return error 122, `ERROR_INSUFFICIENT_BUFFER`, and the second must return 0.
- **The function shows a message box.** A reusable function should not decide how its error is reported. A caller might be a service with no user, or might want to try something else. Raise the error with [**Err.Raise**](../../tB/Modules/ErrObject/Raise) and let the caller show it.
- **The result has a stray separator.** Each address is followed by `";     "`, including the last, and the caller gets one long string. An array of strings is easier to use: the caller can count it, show it as it likes, or join it with the separator it wants.
Here is the same job with those points dealt with:

```tb check_build
Private Declare PtrSafe Sub CopyMemory Lib "kernel32" Alias "RtlMoveMemory" _
    (Destination As Any, Source As Any, ByVal Length As LongPtr)
Private Declare PtrSafe Function GetIpAddrTable Lib "Iphlpapi" _
    (pIpAddrTable As Byte, pdwSize As Long, ByVal bOrder As Long) As Long

Private Const NO_ERROR As Long = 0
Private Const ERROR_INSUFFICIENT_BUFFER As Long = 122

Private Type MIB_IPADDRROW
    dwAddr As Long
    dwIndex As Long
    dwMask As Long
    dwBCastAddr As Long
    dwReasmSize As Long
    unused1 As Integer
    wType As Integer
End Type

Public Function GetIPv4Addresses() As String()
    Dim size As Long
    If GetIpAddrTable(ByVal 0&, size, 1) <> ERROR_INSUFFICIENT_BUFFER Then
        Err.Raise 5, , "GetIpAddrTable did not report the size it needs"
    End If

    Dim buffer() As Byte
    ReDim buffer(0 To size - 1)
    Dim rc As Long = GetIpAddrTable(buffer(0), size, 1)
    If rc <> NO_ERROR Then Err.Raise 5, , "GetIpAddrTable failed, error " & rc

    Dim count As Long
    CopyMemory count, buffer(0), 4
    Dim result() As String
    If count = 0 Then Return result
    ReDim result(0 To count - 1)

    Dim row As MIB_IPADDRROW
    Dim b(0 To 3) As Byte
    Dim i As Long
    For i = 0 To count - 1
        CopyMemory row, buffer(4 + i * LenB(row)), LenB(row)
        CopyMemory b(0), row.dwAddr, 4
        result(i) = b(0) & "." & b(1) & "." & b(2) & "." & b(3)
    Next i
    Return result
End Function
```

The function raises an error when a call fails, returns one string for each address, and uses [**Return**](../../tB/Core/Return) to hand back the array. A caller that wants the sample's message box writes `MsgBox Join(GetIPv4Addresses(), vbCrLf)` and puts its own error handler around it.

## Where to go next

- [Calling the Windows API](../Windows-API) -- a tutorial on `Declare` that builds a form which tracks the mouse.
- [Enhanced API Declarations](../../Features/Advanced/API-Declarations) -- calling conventions, callbacks and the other additions to **Declare**.
- [Enhanced Pointer Functionality](../../Features/Language/Pointers) -- `vbNullPtr` for a null pointer, and `CType` to read a structure through a pointer without `CopyMemory`.
- [64bit Compilation](../../Features/64bit) -- which Windows types change width in a 64-bit build.
- [Declare](../../tB/Core/Declare) -- the statement's full reference.
