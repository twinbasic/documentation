---
title: (Default) Module
parent: VBA Package
permalink: /tB/Modules/HiddenModule/
redirect_from:
  - /tB/Modules/_HiddenModule
has_toc: false
symbols: [_HiddenModule]
---

# (Default) module

The **(Default)** module --- known internally as **\_HiddenModule** --- gathers together the unqualified intrinsic procedures that the compiler emits calls into and that are also callable directly: raw-memory helpers, atomic operations, compile-time reflection, codegen and stack-inspection primitives, and a long tail of runtime utilities. Members of this module are referenced without a qualifier, the same way **MsgBox** and **CStr** are.

Most of these procedures are deliberately hidden from IntelliSense and exist for advanced or low-level use; use them only when the higher-level alternatives in **[Math](../Math/)**, **[Strings](../Strings/)**, **[Information](../Information/)**, or **[Interaction](../Interaction/)** don't cover the case. Several have additional internal-only members that are not listed here at all.

The pointer functions [**ObjPtr**](../Information/ObjPtr), [**StrPtr**](../Information/StrPtr), and [**VarPtr**](../Information/VarPtr) and the [**Array**](../Information/Array) constructor are documented under the [**Information**](../Information/) module; [**Input**](../FileSystem/Input), [**InputB**](../FileSystem/InputB), and [**Width**](../FileSystem/Width) under [**FileSystem**](../FileSystem/).

## Reading and writing memory

Memory at a known address is read and written one machine word at a time with the **GetMem*** / **PutMem*** family --- [**GetMem1**](GetMem1), [**GetMem2**](GetMem2), [**GetMem4**](GetMem4), [**GetMem8**](GetMem8), and [**GetMemPtr**](GetMemPtr) for reads, with matching [**PutMem1**](PutMem1), [**PutMem2**](PutMem2), [**PutMem4**](PutMem4), [**PutMem8**](PutMem8), and [**PutMemPtr**](PutMemPtr). [**vbaCopyBytes**](vbaCopyBytes) and [**vbaCopyBytesZero**](vbaCopyBytesZero) move blocks; [**AllocMem**](AllocMem) and [**FreeMem**](FreeMem) manage heap allocations. The pointer constructors that feed these helpers --- [**ObjPtr**](../Information/ObjPtr), [**StrPtr**](../Information/StrPtr), [**VarPtr**](../Information/VarPtr) --- live in [**Information**](../Information/).

```tb check_build
Dim Buffer As LongPtr = AllocMem(16)
PutMem4 Buffer, &HDEADBEEF
Dim Magic As Long
GetMem4 Buffer, Magic
FreeMem Buffer
```

[**vbaRefVarAry**](vbaRefVarAry) and [**vbaAryMove**](vbaAryMove) are lower-level helpers used when interfacing with C-side array layouts.

## Object references and casting

[**vbaObjAddref**](vbaObjAddref), [**vbaObjRelease**](vbaObjRelease), [**vbaObjSet**](vbaObjSet), and [**vbaObjSetAddref**](vbaObjSetAddref) manipulate COM reference counts directly. [**vbaCastObj**](vbaCastObj) returns the object reinterpreted as another COM interface, given its IID. [**CreateGUID**](CreateGUID) generates a fresh GUID and returns it as a string.

## Atomic operations

The **Interlocked*** family wraps the corresponding Windows kernel atomics --- building blocks for lock-free counters and pointer swaps: [**InterlockedExchangePointer**](InterlockedExchangePointer), [**InterlockedCompareExchangePointer**](InterlockedCompareExchangePointer), [**InterlockedCompareExchange32**](InterlockedCompareExchange32), [**InterlockedCompareExchange64**](InterlockedCompareExchange64), [**InterlockedIncrement32**](InterlockedIncrement32), [**InterlockedDecrement32**](InterlockedDecrement32), [**InterlockedIncrement64**](InterlockedIncrement64), and [**InterlockedDecrement64**](InterlockedDecrement64).

## Compile-time reflection

A few intrinsics ask questions about the surrounding type without running anything; they are resolved by the compiler and embedded as constants. [**GetDeclaredTypeProgId**](GetDeclaredTypeProgId), [**GetDeclaredTypeClsid**](GetDeclaredTypeClsid), [**GetDeclaredTypeIid**](GetDeclaredTypeIid), and [**GetDeclaredTypeEventIid**](GetDeclaredTypeEventIid) report a type's COM identifiers. [**GetDeclaredMinEnumValue**](GetDeclaredMinEnumValue) and [**GetDeclaredMaxEnumValue**](GetDeclaredMaxEnumValue) return the minimum and maximum value of a declared enumeration.

## Codegen injection and stack inspection

[**Emit**](Emit) and [**EmitAny**](EmitAny) splice raw bytes or typed literals into the codegen output of the enclosing procedure --- the vehicle for inline assembly. [**StackOffset**](StackOffset) and [**StackArgsSize**](StackArgsSize) report layout information at the current call site; [**UnprotectedAccess**](UnprotectedAccess) lets the member access written after it reach the **Private**, **Protected** and **Friend** members of a class.

## Runtime expression evaluation

[**Eval**](Eval) compiles and evaluates a twinBASIC expression supplied as a string, using a freshly built [**TbExpressionService**](../TbExpressionService/) configured with the standard library binder. [**RuntimeCreateExpressionService**](RuntimeCreateExpressionService) creates a new expression service.

## Pictures, bitmaps, and icons

[**PictureToByteArray**](PictureToByteArray) serialises an **IPicture** to a byte array; [**CreateStdPictureFromHandle**](CreateStdPictureFromHandle) wraps a GDI handle in an **stdole.StdPicture**; [**ConvertIconToBitmap**](ConvertIconToBitmap) draws an icon onto a solid background and returns it as a bitmap picture.

The runtime has lower-level picture helpers too: [**RuntimeCreateScaledPicture**](RuntimeCreateScaledPicture), [**RuntimeCreateResampledBitmap**](RuntimeCreateResampledBitmap) and [**RuntimeCreatePremultipliedRGBABitmap32bpp**](RuntimeCreatePremultipliedRGBABitmap32bpp) make a new picture or bitmap from an existing one; [**RuntimeConvertBitmapToIcon**](RuntimeConvertBitmapToIcon) and [**RuntimeConvertBitmap32ToIcon**](RuntimeConvertBitmap32ToIcon) make an icon from a bitmap; [**RuntimeGetBitmapBits**](RuntimeGetBitmapBits) and [**RuntimeSetBitmapBits**](RuntimeSetBitmapBits) each take a bitmap handle and a pointer. [**RuntimePatchGetClipBoxForHdc**](RuntimePatchGetClipBoxForHdc) and [**RuntimePrinterGetFonts**](RuntimePrinterGetFonts) work on a device context.

## Shared memory and Base64

[**RuntimeCreateSharedMemData**](RuntimeCreateSharedMemData) creates a named block of shared memory, and [**RuntimeOpenSharedMemData**](RuntimeOpenSharedMemData) opens one by its name. [**RuntimeAccessSharedMemData**](RuntimeAccessSharedMemData) returns a pointer into the block, [**RuntimeUnaccessSharedMemData**](RuntimeUnaccessSharedMemData) releases the pointer, and [**RuntimeCloseSharedMemData**](RuntimeCloseSharedMemData) closes the handle. [**RuntimeBase64Encode**](RuntimeBase64Encode) and [**RuntimeBase64Decode**](RuntimeBase64Decode) convert data to and from Base64 text, and [**RuntimeReadFileDataBase64**](RuntimeReadFileDataBase64) returns a file's contents as Base64 text.

## Calls between processes

twinBASIC's own CEF package carries calls between its processes through Fusion portals and linked channels. The members it uses that are not hidden are [**RuntimeFusionClosePortal**](RuntimeFusionClosePortal), [**RuntimeFusionSetPortalTimeout**](RuntimeFusionSetPortalTimeout), [**RuntimeFusionCreateExplicitLinkedChannelCallback**](RuntimeFusionCreateExplicitLinkedChannelCallback), [**RuntimeFusionCancelLinkedChannel**](RuntimeFusionCancelLinkedChannel), [**RuntimeFusionInteruptPendingIPC_UIThread**](RuntimeFusionInteruptPendingIPC_UIThread) and [**RuntimeOverrideFusionIpcNoWait**](RuntimeOverrideFusionIpcNoWait).

## Controls, events and property pages

[**RuntimeGetChildControlsList**](RuntimeGetChildControlsList) returns the child controls of a container control, and [**RuntimeGetTypeInfoPropertyList**](RuntimeGetTypeInfoPropertyList) a list of an object's property names. [**RuntimeGetPropertyPageClsidByName**](RuntimeGetPropertyPageClsidByName) and [**RuntimeMapDispIdToPropertyPageClsid**](RuntimeMapDispIdToPropertyPageClsid) look up the CLSID of a property page. [**RuntimeRaisePropertyNotifySinkChangedEvent**](RuntimeRaisePropertyNotifySinkChangedEvent) raises the **IPropertyNotifySink** *OnChanged* notification for a property, and [**RuntimeSetWithEvents**](RuntimeSetWithEvents) sets the object held in a **WithEvents** variable by address. [**RuntimeCreateRecurseProtectedObjectWrapper**](RuntimeCreateRecurseProtectedObjectWrapper) wraps an object to protect calls through it against recursion, and [**RuntimeSetActiveXInitializationOverride**](RuntimeSetActiveXInitializationOverride) sets an override for the initialization of an ActiveX control. [**RuntimeGetProjectConditionalCompilationArgValue**](RuntimeGetProjectConditionalCompilationArgValue) returns the value of one of the project's conditional compilation arguments.

## Other helpers

[**GetInheritedOwner**](GetInheritedOwner) returns the inherited owner object of a control. [**GetShortcutTextByEnum**](GetShortcutTextByEnum) returns the localised display text for a built-in keyboard shortcut. [**SetThreadGlobalErrorTrap**](SetThreadGlobalErrorTrap) registers a callback that fires when an unhandled run-time error escapes the active error handler chain on the calling thread.

Some members are declared **Hidden** and **Restricted**, so IntelliSense lists leave them out; twinBASIC's own packages call them. [**AddClassInstanceFlag**](AddClassInstanceFlag) and [**RemoveClassInstanceFlag**](AddClassInstanceFlag#removeclassinstanceflag) set and clear a flag on a class instance, and [**InternalGetReturnAddress**](AddClassInstanceFlag#internalgetreturnaddress) returns the return address of the calling procedure. [**GetNameFromDispID**](GetNameFromDispID) returns the name of the member that has a given dispatch ID, and [**ShowPropertyPageEditor**](GetNameFromDispID#showpropertypageeditor) shows the property page that edits one property of a control. [**RuntimeInstallSVGRendererCallback**](RuntimeInstallSVGRendererCallback) installs the function that draws an SVG document.

## Members

- [AddClassInstanceFlag](AddClassInstanceFlag) -- sets a flag on a class instance
- [AllocMem](AllocMem) -- allocates a block of native memory and returns its address
- [ConvertIconToBitmap](ConvertIconToBitmap) -- converts an icon picture to a bitmap picture
- [CreateGUID](CreateGUID) -- generates a fresh GUID and returns it as a string
- [CreateStdPictureFromHandle](CreateStdPictureFromHandle) -- wraps a GDI bitmap or icon handle in an **stdole.StdPicture**
- [Emit](Emit) -- injects custom **Byte** values into the codegen stream of the enclosing procedure
- [EmitAny](EmitAny) -- injects custom typed values into the codegen stream of the enclosing procedure
- [Eval](Eval) -- compiles and evaluates a twinBASIC expression supplied as a string
- [FreeMem](FreeMem) -- frees memory allocated with [**AllocMem**](AllocMem)
- [GetDeclaredMaxEnumValue](GetDeclaredMaxEnumValue) -- returns the maximum value of a declared enumeration type, resolved at compile time
- [GetDeclaredMinEnumValue](GetDeclaredMinEnumValue) -- returns the minimum value of a declared enumeration type, resolved at compile time
- [GetDeclaredTypeClsid](GetDeclaredTypeClsid) -- returns the COM CLSID associated with the declared type, resolved at compile time
- [GetDeclaredTypeEventIid](GetDeclaredTypeEventIid) -- returns the COM event-interface IID associated with the declared type, resolved at compile time
- [GetDeclaredTypeIid](GetDeclaredTypeIid) -- returns the COM interface IID associated with the declared type, resolved at compile time
- [GetDeclaredTypeProgId](GetDeclaredTypeProgId) -- returns the COM ProgID associated with the declared type, resolved at compile time
- [GetInheritedOwner](GetInheritedOwner) -- returns the inherited owner object of a control
- [GetMem1](GetMem1) -- reads one byte from a memory address into a **Byte** variable
- [GetMem2](GetMem2) -- reads two bytes from a memory address into an **Integer** variable
- [GetMem4](GetMem4) -- reads four bytes from a memory address into a **Long** variable
- [GetMem8](GetMem8) -- reads eight bytes from a memory address into a **Currency** variable
- [GetMemPtr](GetMemPtr) -- reads a pointer-sized value from a memory address into a **LongPtr** variable
- [GetNameFromDispID](GetNameFromDispID) -- returns the name of the member that has a given dispatch ID
- [GetShortcutTextByEnum](GetShortcutTextByEnum) -- returns the localized text for a built-in keyboard shortcut by its enumeration ID
- [InterlockedCompareExchange32](InterlockedCompareExchange32) -- atomically compares and exchanges a 32-bit value
- [InterlockedCompareExchange64](InterlockedCompareExchange64) -- atomically compares and exchanges a 64-bit value
- [InterlockedCompareExchangePointer](InterlockedCompareExchangePointer) -- atomically compares and exchanges a pointer-sized value
- [InterlockedDecrement32](InterlockedDecrement32) -- atomically decrements a 32-bit value and returns the new value
- [InterlockedDecrement64](InterlockedDecrement64) -- atomically decrements a 64-bit value and returns the new value
- [InterlockedExchangePointer](InterlockedExchangePointer) -- atomically exchanges a pointer-sized value and returns the previous value
- [InterlockedIncrement32](InterlockedIncrement32) -- atomically increments a 32-bit value and returns the new value
- [InterlockedIncrement64](InterlockedIncrement64) -- atomically increments a 64-bit value and returns the new value
- [InternalGetReturnAddress](AddClassInstanceFlag#internalgetreturnaddress) -- returns the return address of the calling procedure
- [PictureToByteArray](PictureToByteArray) -- serialises an **IPicture** into a **Byte** array
- [PutMem1](PutMem1) -- writes one byte to a memory address
- [PutMem2](PutMem2) -- writes two bytes to a memory address
- [PutMem4](PutMem4) -- writes four bytes to a memory address
- [PutMem8](PutMem8) -- writes eight bytes to a memory address
- [PutMemPtr](PutMemPtr) -- writes a pointer-sized value to a memory address
- [RemoveClassInstanceFlag](AddClassInstanceFlag#removeclassinstanceflag) -- clears a flag on a class instance
- [RuntimeAccessSharedMemData](RuntimeAccessSharedMemData) -- returns a pointer to a range of bytes inside a shared-memory block
- [RuntimeBase64Decode](RuntimeBase64Decode) -- decodes Base64 text to the data it encodes
- [RuntimeBase64Encode](RuntimeBase64Encode) -- encodes data as Base64 text
- [RuntimeCloseSharedMemData](RuntimeCloseSharedMemData) -- closes a handle to a shared-memory block
- [RuntimeConvertBitmap32ToIcon](RuntimeConvertBitmap32ToIcon) -- converts a 32-bit GDI bitmap to an icon and returns the icon's handle
- [RuntimeConvertBitmapToIcon](RuntimeConvertBitmapToIcon) -- converts a GDI bitmap to an icon and returns the icon's handle
- [RuntimeCreateExpressionService](RuntimeCreateExpressionService) -- creates a new expression service
- [RuntimeCreateGetMessageHook](RuntimeCreateGetMessageHook) -- creates an [**IGetMessageHook**](./#igetmessagehook-interface) for filtering window messages
- [RuntimeCreatePremultipliedRGBABitmap32bpp](RuntimeCreatePremultipliedRGBABitmap32bpp) -- returns a picture made from a 32-bit bitmap, for drawing with alpha
- [RuntimeCreateRecurseProtectedObjectWrapper](RuntimeCreateRecurseProtectedObjectWrapper) -- wraps an object so that calls through it are protected against recursion
- [RuntimeCreateResampledBitmap](RuntimeCreateResampledBitmap) -- returns the handle of a bitmap resampled to a given size
- [RuntimeCreateScaledPicture](RuntimeCreateScaledPicture) -- returns a picture scaled to a given width and height
- [RuntimeCreateSharedMemData](RuntimeCreateSharedMemData) -- creates a named shared-memory block of a given size and returns its handle
- [RuntimeFusionCancelLinkedChannel](RuntimeFusionCancelLinkedChannel) -- cancels a linked channel of a Fusion portal, with an error code
- [RuntimeFusionClosePortal](RuntimeFusionClosePortal) -- closes a Fusion portal
- [RuntimeFusionCreateExplicitLinkedChannelCallback](RuntimeFusionCreateExplicitLinkedChannelCallback) -- sets the function a Fusion portal calls for an explicitly created linked channel
- [RuntimeFusionInteruptPendingIPC_UIThread](RuntimeFusionInteruptPendingIPC_UIThread) -- asks the main thread, while it waits on a call between processes, to run a function
- [RuntimeFusionSetPortalTimeout](RuntimeFusionSetPortalTimeout) -- sets the timeout of a Fusion portal, in milliseconds
- [RuntimeGetBitmapBits](RuntimeGetBitmapBits) -- reads a value for a GDI bitmap handle into a **LongPtr** variable
- [RuntimeGetChildControlsList](RuntimeGetChildControlsList) -- returns an array of the child controls of a container control
- [RuntimeGetProjectConditionalCompilationArgValue](RuntimeGetProjectConditionalCompilationArgValue) -- returns the value of one of the project's conditional compilation arguments
- [RuntimeGetPropertyPageClsidByName](RuntimeGetPropertyPageClsidByName) -- returns the CLSID of a property page, given its name
- [RuntimeGetTypeInfoPropertyList](RuntimeGetTypeInfoPropertyList) -- returns a list of property names of an object, built from its type information
- [RuntimeInstallSVGRendererCallback](RuntimeInstallSVGRendererCallback) -- installs the function that the runtime draws an SVG document with
- [RuntimeMapDispIdToPropertyPageClsid](RuntimeMapDispIdToPropertyPageClsid) -- looks up the property page assigned to a property, given its dispatch ID
- [RuntimeOpenSharedMemData](RuntimeOpenSharedMemData) -- opens an existing named shared-memory block and returns its handle
- [RuntimeOverrideFusionIpcNoWait](RuntimeOverrideFusionIpcNoWait) -- turns on or off an override of how Fusion calls between processes wait
- [RuntimePatchGetClipBoxForHdc](RuntimePatchGetClipBoxForHdc) -- applies a runtime patch to the clip-box query of a device context, and removes it again
- [RuntimePrinterGetFonts](RuntimePrinterGetFonts) -- fills a **String** array with the font names for a device context
- [RuntimeRaisePropertyNotifySinkChangedEvent](RuntimeRaisePropertyNotifySinkChangedEvent) -- raises the **IPropertyNotifySink** *OnChanged* notification for a property
- [RuntimeReadFileDataBase64](RuntimeReadFileDataBase64) -- reads a file and returns its contents as Base64 text
- [RuntimeSetActiveXInitializationOverride](RuntimeSetActiveXInitializationOverride) -- sets an override for the initialization of an ActiveX control
- [RuntimeSetBitmapBits](RuntimeSetBitmapBits) -- sets the data of a GDI bitmap from a pointer
- [RuntimeSetWithEvents](RuntimeSetWithEvents) -- sets, by address, the object held in a **WithEvents** variable
- [RuntimeUnaccessSharedMemData](RuntimeUnaccessSharedMemData) -- releases a pointer returned by [**RuntimeAccessSharedMemData**](RuntimeAccessSharedMemData)
- [SetThreadGlobalErrorTrap](SetThreadGlobalErrorTrap) -- registers a global callback invoked when an unhandled error is raised on the calling thread
- [ShowPropertyPageEditor](GetNameFromDispID#showpropertypageeditor) -- shows the property page that edits one property of a control
- [StackArgsSize](StackArgsSize) -- returns the total size, in bytes, of the arguments on the current procedure's stack frame
- [StackOffset](StackOffset) -- returns the stack-frame offset of a variable
- [UnprotectedAccess](UnprotectedAccess) -- lets a member access reach the private members of a class
- [vbaAryMove](vbaAryMove) -- moves the contents of one array variable into another
- [vbaCastObj](vbaCastObj) -- returns an object reinterpreted as another COM interface
- [vbaCopyBytes](vbaCopyBytes) -- copies a block of bytes from one address to another
- [vbaCopyBytesZero](vbaCopyBytesZero) -- copies a block of bytes from one address to another, then zeros the source
- [vbaObjAddref](vbaObjAddref) -- increments the COM reference count of an object at a given address
- [vbaObjRelease](vbaObjRelease) -- releases one COM reference to an object at a given address
- [vbaObjSet](vbaObjSet) -- assigns an object pointer to an object variable, releasing any prior reference
- [vbaObjSetAddref](vbaObjSetAddref) -- assigns an object pointer to an object variable, adding a reference and releasing any prior reference
- [vbaRefVarAry](vbaRefVarAry) -- returns a pointer to the **SAFEARRAY** descriptor inside a **Variant** array

## IGetMessageHook interface

The **IGetMessageHook** interface hooks into the Windows message stream for a chosen window --- and optionally its descendants --- and forwards messages of a chosen type to a user-supplied callback. Obtain an instance with [**RuntimeCreateGetMessageHook**](RuntimeCreateGetMessageHook); connect callbacks with [**RegisterMessage**](RegisterMessage); then call [**Start**](Start) to activate every registered subscription, and [**Stop**](Stop) to deactivate them.

The interface inherits directly from **stdole.IUnknown** (it is not dispatch-based), and the callbacks supplied to **RegisterMessage** are typed as [**GetMessageHookHelper.GetMessageHandler**](#getmessagehandler).

```tb check_build inherits=Form
Const WM_LBUTTONDOWN = &H201

Sub Demo()
    Dim Hook As IGetMessageHook = RuntimeCreateGetMessageHook
    Hook.RegisterMessage Me.hWnd, AllDescendants, _
                         WM_LBUTTONDOWN, AddressOf OnLButtonDown
    Hook.Start
End Sub

Function OnLButtonDown(ByRef msg As GetMessageHookHelper.HookMSG) As LongPtr
    Debug.Print "Click at"; msg.pt.x, msg.pt.y
    ' Return zero to let the message continue normal processing.
End Function
```

### Members

- [RegisterMessage](RegisterMessage) -- subscribes a callback to a single message type for a window and a chosen descendant scope
- [Start](Start) -- activates every registered subscription
- [Stop](Stop) -- deactivates every registered subscription

### EnumDescendantsModeFlags

Selects the window scope passed to [**RegisterMessage**](RegisterMessage):

| Constant                                 | Value | Description |
|------------------------------------------|-------|-------------|
| **ExactWindow**{: #ExactWindow }         | 1     | Hook only the specified window. |
| **AllDescendants**{: #AllDescendants }   | 2     | Hook the specified window and every descendant --- children, grandchildren, and so on. |
| **DirectChildren**{: #DirectChildren }   | 4     | Hook the specified window and its immediate children only. |

## GetMessageHookHelper module

The **GetMessageHookHelper** module is a small companion to [**IGetMessageHook**](#igetmessagehook-interface) that holds the structures and the delegate type used by its callback. There is nothing to construct; the names exist only for use in declarations.

### HookMSG

A copy of the Windows `MSG` structure, passed by reference into a [**GetMessageHandler**](#getmessagehandler) callback.

```tb check_build
Type HookMSG
    hwnd As LongPtr             ' Window the message is destined for.
    message As Long             ' The WM_* identifier.
    wParam As LongPtr           ' Message-specific parameter.
    lParam As LongPtr           ' Message-specific parameter.
    time As Long                ' Time the message was posted, in milliseconds since system start.
    pt As HookPOINT             ' Cursor position when the message was posted.
End Type
```

### HookPOINT

A 2D point with **Long** coordinates, used by [**HookMSG**](#hookmsg) to hold the cursor position.

```tb check_build
Type HookPOINT
    x As Long
    y As Long
End Type
```

### GetMessageHandler

The callback signature accepted by [**IGetMessageHook.RegisterMessage**](RegisterMessage). Returning zero generally lets the message continue normal processing.

```tb check_build
Public Delegate Function GetMessageHandler (ByRef msg As HookMSG) As LongPtr
```
