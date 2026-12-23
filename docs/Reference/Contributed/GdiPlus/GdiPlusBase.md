---
title: GdiPlusBase
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/GdiPlusBase
has_toc: false
---

# GdiPlusBase class
{: .no_toc }

The base class of the classes of the package. It keeps the result of the last GDI+ call and carries out the error handling.

A program does not create a **GdiPlusBase**. Every other class of the package inherits from it: [**GdiPlusUser**](GdiPlusUser), [**Graphics**](Graphics), [**Pen**](Pen), [**Bitmap**](Bitmap) and the rest, so the members below are members of all of them. A variable of the type **GdiPlusBase** holds any one of them.

Almost every method and constructor of the package calls GDI+, and GDI+ reports a failure as a status code, a [**GpStatus**](Enumerations/GpStatus). The package records it in **LastResult** and raises a run-time error, unless the program chooses [another way](#error-handling). Most methods that return no value of their own return the status, which is **Ok** when the call worked. The others, such as the **SetAlignment...** methods of [**StringFormat**](StringFormat), leave it in **LastResult**.

## Creating

<!-- test: compile GrNewBaseCompiles, compile GrBaseHasNoFunction -->
A **GdiPlusBase** is not meant to be created. The package has no function **GdiPlusBase**, and `New GdiPlusBase` makes an object that holds no GDI+ object. Create one of the classes that inherit from it, such as [**GdiPlusUser**](GdiPlusUser#creating), [**Graphics**](Graphics#creating) or [**Pen**](Pen#creating).
<!-- /test -->

## Last result

<!-- test: Gr_BaseTests.LastResult_AfterAFailedCall_IsTheStatus, Gr_BaseTests.LastResult_ASuccessfulCall_DoesNotClearIt, Gr_BaseTests.GetLastResult_ReturnsTheStatusAndClearsIt -->
### LastResult

Syntax: *object*.**LastResult** As **GpStatus**

Read-only. Returns the status of the most recent call on the object that failed. **Ok**, the value 0, means that none has failed.

A successful call does not set **LastResult** back to **Ok**. Clear it with **ClearResult** or **GetLastResult** before a call whose result is to be read.

### Status, StatusNL

Syntax: *object*.**Status** As **String** \
Syntax: *object*.**StatusNL** As **String**

Read-only. Return the text of **LastResult**, such as `Ok`, `Invalid Parameter` or `Out of Memory`. **StatusNL** ends the text with a carriage return and a line feed. The text of any status is also returned by [**AsText**](Helpers#astext).

### ClearResult, GetLastResult

Syntax: *object*.**ClearResult**( ) As **GpStatus** \
Syntax: *object*.**GetLastResult**( ) As **GpStatus**

Both set **LastResult** back to **Ok** and return the value it had. They are the same function.

```tb check_build check_run
GdipErrorHandlingStrategy = IgnoreErrors   ' so that a failure is recorded and raises no error
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(8, 8)
Debug.Print bmp.LastResult                                       ' 0
Debug.Print bmp.Status                                           ' Ok
Dim c As Color = bmp.Pixel(100, 100)       ' outside the bitmap
Debug.Print bmp.LastResult                                       ' 2
Debug.Print bmp.Status                                           ' Invalid Parameter
c = bmp.Pixel(1, 1)
Debug.Print bmp.LastResult                                       ' 2 -- a good call does not clear it
Debug.Print bmp.GetLastResult()                                  ' 2
Debug.Print bmp.LastResult                                       ' 0
GdipErrorHandlingStrategy = RaiseErrors
```
<!-- /test -->

## Memory

### Alloc, Free

Syntax: *object*.**Alloc**( *size* As **LongPtr** ) As **LongPtr** \
Syntax: *object*.**Free**( *ptr* As **LongPtr** )

**Alloc** reserves a block of *size* bytes with the allocator of GDI+ and returns its address, or 0. **Free** releases a block that **Alloc** returned. They are for the buffers that GDI+ itself passes to a program or takes from it. Neither uses the object it is called on.

<!-- test: compile GrBaseAllocIsNotRecognised, compile GrUserAllocCompiles, Gr_LibraryTests.Alloc_ThroughAClass_ReturnsABlock, Gr_LibraryTests.Alloc_OnAnObject_ReturnsABlock -->
They are methods of every object, not of the class: the source declares them `Static Function` and `Static Sub`, and in twinBASIC, as in VBA, **Static** there means only that their local variables keep their values. So `GdiPlusBase.Alloc(64)` does not compile. `GdiPlusUser.Alloc(64)` compiles because **GdiPlusUser** is also the name of a function: it creates a new [**GdiPlusUser**](GdiPlusUser#creating), which starts GDI+, and calls **Alloc** on it.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim block As LongPtr = user.Alloc(64)
Debug.Print block <> 0                                           ' True
user.Free block
```

## Error handling

<!-- test: Gr_BaseTests.GdipErrorHandlingStrategy_Default_RaisesErrors, Gr_BaseTests.IgnoreErrors_AFailedCall_RaisesNothing, Gr_BaseTests.RaiseErrors_AFailedCall_RaisesTheStatusPlusTheBase, Gr_BaseTests.RaiseErrors_ACodeBase_IsAddedToTheStatus, Gr_BaseTests.RaiseErrors_AGoodCallAfterARaisedError_RaisesNothing, Gr_BaseTests.HandleErrors_AFailedCall_CallsTheHandler -->
By default a call that fails raises a run-time error. The variables **GdipErrorHandlingStrategy**, **GdipErrorCodeBase** and **GdipErrorHandler** of the package, shared by all objects, choose another behaviour.

A method goes by the status of its own call only. An earlier failure that is still in **LastResult** does not make a later call fail.

A constructor that fails raises the error too, and the variable it was meant for stays **Nothing**. With the other strategies the constructor returns an object that cannot be used, whose **LastResult** says why.

### GdipErrorHandlingStrategy

Syntax: **GdipErrorHandlingStrategy** [ = *strategy* ] As [**GpErrorHandlingStrategy**](Enumerations/GpErrorHandlingStrategy)

What happens, after the status has been recorded, when a call fails:

| Strategy | Behaviour |
|---|---|
| **IgnoreErrors** | Nothing more. |
| **RaiseErrors** | The default. A run-time error is raised with the number **GdipErrorCodeBase** plus the status, the source `GdiPlus:` followed by the type name of the object (such as `GdiPlus:Bitmap`) and the status number as its description. |
| **HandleErrors** | The function in **GdipErrorHandler** is called, when it is set. |
| **StopOnErrors** | A `Stop` statement runs, which acts as a breakpoint in the debugger. |

### GdipErrorCodeBase

Syntax: **GdipErrorCodeBase** [ = *value* ] As **Long**

The number that is added to the status to make the error number under **RaiseErrors**. The default is 3300, so a status 2 is error 3302.

### GdipErrorHandler

Syntax: **GdipErrorHandler** [ = *function* ] As **GdipErrorHandler**

Under **HandleErrors**, the function that is called with the object that failed. Its **LastResult** has been set to the status. The delegate type has the signature **Function**( **ByVal** *obj* As **GdiPlusBase** ) As **Variant**. The variable is 0 until a function is assigned.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(8, 8)
On Error Resume Next
Dim c As Color = bmp.Pixel(100, 100)       ' outside the bitmap
Debug.Print Err.Number                                           ' 3302
Debug.Print Err.Source                                           ' GdiPlus:Bitmap
Debug.Print Err.Description                                      ' 2
```

A handler is a function in a module, assigned with **CType** and **AddressOf**.

```tb check_build projname=gdiplusbase-handler
Public LastFailure As String

Function OnGdiPlusError(ByVal obj As GdiPlusBase) As Variant
    LastFailure = TypeName(obj) & " " & obj.LastResult
End Function
```

```tb check_build check_run projname=gdiplusbase-handler
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(8, 8)
GdipErrorHandlingStrategy = HandleErrors
GdipErrorHandler = CType(Of GdipErrorHandler)(AddressOf OnGdiPlusError)
Dim c As Color = bmp.Pixel(100, 100)       ' outside the bitmap
Debug.Print LastFailure                                          ' Bitmap 2
GdipErrorHandlingStrategy = RaiseErrors
```
<!-- /test -->

## Protected members

### SetStatus

Syntax: **SetStatus**( *status* As **GpStatus** ) As **GpStatus**

For the classes of the package. Called by essentially every method after a GDI+ call, it does nothing when *status* is **Ok**. Otherwise it records the status in **LastResult**, applies the error-handling strategy, and returns the status.

## See Also

- [GdiPlusUser](GdiPlusUser) class -- starts GDI+; the first object every program creates
- [GpStatus](Enumerations/GpStatus) enumeration -- the status codes
- [GpErrorHandlingStrategy](Enumerations/GpErrorHandlingStrategy) enumeration -- the strategies
- [Helpers](Helpers) -- **AsText** and the other module functions
