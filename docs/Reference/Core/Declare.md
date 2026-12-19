---
title: Declare
parent: Statements
permalink: /tB/Core/Declare
vba_attribution: true
---

# Declare
{: .no_toc }

Declares references to external procedures in a dynamic-link library (DLL) at the module level.

> [!NOTE]
>
> **Declare** statements with the PtrSafe keyword is the recommended syntax. **Declare** statements that include **PtrSafe** work correctly in twinBASIC and VBA version 7 development environment on both 32-bit and 64-bit platforms only after all data types in the **Declare** statement (parameters and return values) that need to store 64-bit quantities are updated to use LongLong for 64-bit integrals or LongPtr for pointers and handles.

To ensure backwards compatibility with VBA version 6 and earlier, use the following construct:

```tb inert=skeleton
#If VBA7 Then 
Declare PtrSafe Sub... 
#Else 
Declare Sub... 
#EndIf
```

> [!NOTE]
>
> For code to run when built for 64-bit targets, all **Declare** statements must include the **PtrSafe** keyword, and all data types in the **Declare** statement (parameters and return values) that need to store 64-bit quantities must be updated to use **LongLong** for 64-bit integrals or **LongPtr** for pointers and handles.

Syntax:

- > [ *attributes* ]  
  > [ **Public** \| **Private** ] **Declare** [ **PtrSafe** ] **Sub** *name* [ *callconv* ] **Lib** "*libname*" [ **(** [ *arglist* ] **)** ]
- > [ *attributes* ]  
  > [ **Public** \| **Private** ] **Declare** [ **PtrSafe** ] **Sub** *name* [ *callconv* ] **Lib** "*libname*" **Alias** "*aliasname*" [ **(** [ *arglist* ] **)** ]
- > [ *attributes* ]  
  > [ **Public** \| **Private** ] **Declare** [ **PtrSafe** ] **Function** *name* [ *callconv* ] **Lib** "*libname*" [ **(** [ *arglist* ] **)** ] [ **As** *type* ]
- > [ *attributes* ]  
  > [ **Public** \| **Private** ] **Declare** [ **PtrSafe** ] **Function** *name* [ *callconv* ] **Lib** "*libname*" **Alias** "*aliasname*" [ **(** [ *arglist* ] **)** ] [ **As** *type* ]


*attributes*
: *optional* One or more of:  
[Description](Attributes#description), [DLLStackCheck](Attributes#dllstackcheck), [PreserveSig](Attributes#preservesig), [SetDllDirectory](Attributes#setdlldirectory), [UseGetLastError](Attributes#usegetlasterror)

**Public**
: *optional* Used to declare procedures that are available to all other procedures in all modules.

**Private**
: *optional* Used to declare procedures that are available only within the module where the declaration is made.

**PtrSafe**
: *required in 64-bits* Asserts that the declaration has been reviewed for pointer-width correctness and is safe to use in a 64-bit process. It has no effect on a 32-bit build, so it is good practice to use it everywhere.

**Sub / Function**
: Indicates whether the procedure returns a value (**Function**) or not (**Sub**).

*name*
: Any valid procedure name. Note that DLL entry points are case-sensitive.

*callconv*
: *optional* The calling convention of the DLL procedure: **CDecl**, **ThisCall** or **FastCall**. The default is stdcall, the convention of nearly all Windows API functions. A twinBASIC extension; see [Calling Conventions](../../Features/Advanced/API-Declarations#calling-conventions).

*libname*
: Name of the DLL or code resource that contains the declared procedure. In twinBASIC it can also be, without quotes, the namespace of a statically linked library that an **Import Library** statement names; see [Static Linking](../../Features/Advanced/Static-Linking).

**Alias** *aliasname*
: *optional* Indicates that the procedure being called has another name in the DLL. This is useful when the external procedure name is the same as a keyword. Alias also applies when a DLL procedure has the same name as a public variable, constant, or any other procedure in the same scope. Alias is also useful when any characters in the DLL procedure name aren't allowed by the DLL naming convention.  
*aliasname* names the procedure in the DLL or code resource. If the first character is not a number sign (**#**), *aliasname* is the name of the procedure's entry point in the DLL. If (**#**) is the first character, all characters that follow must indicate the ordinal number of the procedure's entry point.

*arglist* 
: *optional* List of variables representing arguments that are passed to the procedure when it is called.

*type*
: *optional* Data type of the value returned by a **Function** procedure; may be Byte, Boolean, Integer, Long, LongLong, LongPtr, Currency, Single, Double, Decimal, Date, String (variable length only), Variant, a user-defined type (UDT), or an object type.

### arglist

The *arglist* argument has the following syntax and parts:

Syntax: [ **Optional** ] [ **ByVal** \| **ByRef** ] [ **ParamArray** ] *varname* [ **( )** ] [ **As** *type* ]

**Optional**
: *optional* Indicates that an argument is not required. If used, all subsequent arguments in *arglist* must also be optional and declared by using the **Optional** keyword. **Optional** can't be used for any argument if **ParamArray** is used.

**ByVal**
: *optional* Indicates that the argument is passed by value.

**ByRef**
: *optional* Indicates that the argument is passed by reference. **ByRef** is the default unlike in Visual Basic .NET.

**ParamArray**
: *optional* Used only as the last argument in arglist to indicate that the final argument is an **Optional** array of **Variant** elements. The **ParamArray** keyword permits passing an arbitrary number of arguments. The ParamArray keyword can't be used with **ByVal**, **ByRef**, or **Optional**.

*varname*
: Name of the variable representing the argument being passed to the procedure; follows standard variable naming conventions.

**( )**
: Required for array variables. Indicates that *varname* is an array.

*type*
: *optional* Data type of the argument passed to the procedure; may be **Byte**, **Boolean**, **Integer**, **Long**, **LongLong**, **LongPtr**, **Currency**, **Single**, **Double**, **Decimal**, **Date**, **String** (variable length only), **Object**, **Variant**, a user-defined type (UDT), or an object type.

When an argument list is included, the number and type of arguments are checked each time the procedure is called, except that a **Variant** is accepted for most **ByRef** parameters; see [Variant arguments for ByRef parameters](#variant-arguments). The First sub in the following example takes one **Long** argument, whereas the Second sub takes no arguments:

```tb check_build
Declare Sub First Lib "MyLib" (X As Long)
Declare Sub Second Lib "MyLib" ()
```

> [!NOTE]
>
> - Fixed-length strings cannot appear in the argument list of a **Declare** statement; only variable-length strings can be passed to procedures. Fixed-length strings can appear as procedure arguments, but they are converted to variable-length strings before being passed.
> - The **vbNullString** constant is used when calling external procedures, where the external procedure requires a string whose value is zero. This is not the same thing as a zero-length string ("").

<!-- test: bug llvm64-byval-to-byref-declare-crash -->
> [!WARNING] BETA 1063
> In a 64-bit build with [LLVM](../../LLVM/Getting-Started), a call that passes `ByVal 0&` for the eighth parameter, declared `ByRef` with a 32-bit type such as **Long**, to give the procedure a NULL pointer, can end with an access violation (0xC0000005) and no message box. The eighth parameter of **WideCharToMultiByte** is one such case. Whether the call fails depends on what the stack held before it. The same override for the first to seventh parameters is right. Declare the parameter `ByVal ... As LongPtr` instead. A 32-bit build and a build without LLVM are not affected.

<!-- test: bug declare-dll-stack-not-checked -->
> [!WARNING] BETA 1063
> In a 32-bit build, a call of a DLL procedure whose **Declare** names the wrong calling convention, or the wrong number of parameters, raises no error. The call returns, with a wrong value when a parameter is missing, and the procedure that made the call ends with an access violation as it returns; in an IDE run the compiler's process ends with it and restarts. VB6 raises error 49, *Bad DLL calling convention*, at the call in its IDE and in a P-Code exe. A call of a statically linked function raises an error instead; see [Calling Conventions](../../Features/Advanced/API-Declarations#calling-conventions). [**[DLLStackCheck(False)]**](Attributes#dllstackcheck) on the **Declare** turns the same check on for its calls.

### Variant arguments for ByRef parameters
{: #variant-arguments }

**Do not pass a Variant variable to a ByRef parameter that has another type. Declare the variable with the exact type of the parameter.**

A call of a **Declare** procedure accepts a **Variant** variable for a **ByRef** parameter declared with an integer type, **Single**, **Double**, **Currency**, **Boolean** or **Date**. The compiler reports no error and no warning. A procedure written in twinBASIC refuses the same argument with TB5001; a **Declare** accepts it only for compatibility with VBA and VB6.

**The DLL does not receive the address of the Variant, which VarPtr returns.** Before the call, twinBASIC converts the **Variant** itself to the type of the parameter. The DLL then receives the address of the value inside the **Variant**:

```tb check_build projname=declare-variant slot=module
Public Declare PtrSafe Sub CopyLong Lib "kernel32" Alias "RtlMoveMemory" _
    (Destination As Long, Source As Long, ByVal Length As LongPtr)
```

```tb check_run projname=declare-variant
Dim Result As Long, v As Variant
v = 5.5
Debug.Print TypeName(v)            ' Double
CopyLong Result, v, 4
Debug.Print Result                 ' 6
Debug.Print TypeName(v)            ' Long -- the call changed the Variant
Debug.Print v                      ' 6 -- the fraction is lost
```

<!-- test: sample declare-variant-rules -->
- **The conversion is permanent.** The **Variant** keeps the new type and the converted value after the call, even when the DLL only reads the parameter.
- **A value that cannot be converted raises an error, and the DLL is not called.** A value too large for the type raises error 6, *Overflow*. **Null**, an object, an array, or text that is not a number raises error 13, *Type mismatch*. The **Variant** is then unchanged. **Empty** is converted to 0.
- **A parameter declared As Any or As Variant receives the address of the Variant itself.** There is no conversion, so a DLL that expects a **Long** reads the **Variant**'s type code instead of its value.
- **A ByVal parameter receives a converted copy of the value.** The **Variant** is unchanged.
- **A ByRef parameter declared As String or As Object refuses a Variant**, with TB5001.
<!-- /test -->

```tb hidden projname=declare-variant slot=module
Public Declare PtrSafe Sub CopyAny Lib "kernel32" Alias "RtlMoveMemory" _
    (Destination As Integer, Source As Any, ByVal Length As LongPtr)
Public Declare PtrSafe Function MulDiv Lib "kernel32" _
    (ByVal Number As Long, ByVal Numerator As Long, ByVal Denominator As Long) As Long
```

```tb probe check_run projname=declare-variant id=declare-variant-rules
Dim n As Long, i As Integer, v As Variant
n = 1
v = Empty
CopyLong n, v, 4
Debug.Print n & " " & TypeName(v)                      ' 0 Long
n = 1
On Error Resume Next
v = 1E+10
CopyLong n, v, 4
Debug.Print Err.Number & " " & TypeName(v) & " " & n   ' 6 Double 1
Err.Clear
v = Null
CopyLong n, v, 4
Debug.Print Err.Number & " " & TypeName(v) & " " & n   ' 13 Null 1
Err.Clear
v = "abc"
CopyLong n, v, 4
Debug.Print Err.Number & " " & TypeName(v) & " " & n   ' 13 String 1
Err.Clear
Set v = New Collection
CopyLong n, v, 4
Debug.Print Err.Number & " " & TypeName(v) & " " & n   ' 13 Collection 1
Err.Clear
v = Array(1, 2)
CopyLong n, v, 4
Debug.Print Err.Number & " " & TypeName(v) & " " & n   ' 13 Variant() 1
Err.Clear
v = 7.25
CopyAny i, v, 2
Debug.Print i & " " & TypeName(v) & " " & v            ' 5 Double 7.25
v = "12"
Debug.Print MulDiv(v, 1, 1) & " " & TypeName(v)        ' 12 String
```

> [!NOTE]
>
> VBA and VB6 pass the address of a converted copy, and copy the value back to the **Variant** after the call. The **Variant** ends with the type of the parameter there too. Passing **Null** raises error 94, *Invalid use of Null*, in VBA and VB6.

<!-- test: bug win64-variant-byref-declare-truncated -->
> [!WARNING] BETA 1063
> In a 64-bit build, the DLL receives only the low 32 bits of the address, for each of these parameter types. The DLL then reads or writes at a wrong address, which usually ends the program with an access violation. A 32-bit build is not affected, and 64-bit VBA passes the whole address. A variable declared with the type of the parameter is passed correctly.

<!-- test: bug variant-two-byref-declare-parameters -->
> [!WARNING] BETA 1063
> When one **Variant** is passed for two **ByRef** parameters of different types in the same call, both receive the same address, and the **Variant** holds only one of the two types. The DLL reads a wrong value through the other parameter, with no error: a **Variant** holding 5, passed for a **Double** and then a **Long** parameter, gives the DLL 5 and 0. VBA and VB6 give it 5 and 5, because each parameter has a copy of its own. Use a separate variable for each parameter.

### Example

This example shows how the **Declare** statement is used at the module level of a standard module to declare a reference to an external procedure in a dynamic-link library (DLL). **Declare** statements can be placed in class modules when they are **Private**.

```tb check_build
' In 32-bit Microsoft Windows systems, specify the library USER32.DLL.
Declare Sub MessageBeep Lib "User32" (ByVal N As Long)
 
' 64-bit Declare statement example:
Declare PtrSafe Function GetActiveWindow Lib "User32" () As LongPtr
 
' Conditional Compilation Example 
#If Vba7 Then
     ' Code is running in 32-bit or 64-bit twinBASIC or VBA7
     #If Win64 Then
          ' Code is running in 64-bit twinBASIC or VBA7.
     #Else
          ' Code is not running in 64-bit twinBASIC or VBA7.
     #End If
#Else
     ' Code is NOT running in 32-bit or 64-bit twinBASIC or VBA7.
#End If 
```
