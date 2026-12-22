---
title: OLEGuids Package
parent: Contributed Packages
has_toc: false
indexed_from: 1.0.0.11
permalink: /tB/Packages/Contributed/OLEGuids/
---

# OLEGuids Package
{: .no_toc }

**Author:** Krool. **Version:** 1.0.0.11. **On GitHub:** [Kr00l/VBCCR](https://github.com/Kr00l/VBCCR/tree/master/twinBASIC%20Package/OLEGuids), in the folder *twinBASIC Package/OLEGuids*.

A twinBASIC package that declares OLE and COM interfaces and structures in twinBASIC source, so that a 32-bit or 64-bit project can call or implement them without a type library.

The package is a twinBASIC implementation of `OLEGuids.tlb`, the type library of OLE interface and type definitions that Krool's VBCCR and VBFLXGRD controls (`VBCCRxx.OCX` and `VBFLXGRDxx.OCX`) use. It replaces `OLEGuids.tlb` in projects that build 64-bit programs, and works in 32-bit projects as well. This section documents version 1.0.0.11, published under the MIT licence.

## Using the package

Add the package in Project → References... (Ctrl-T) → the **Available Packages** tab. The interfaces and structures are then visible to the whole project. Two things can be done with an interface:

- **Call it.** Declare a variable of the interface type and assign an object to it. The assignment asks the object for that interface, and a call through the variable runs the object's method.
- **Implement it.** Name it in an [**Implements**](../../../Core/Implements) statement in a class, and write each method. A class cannot implement an interface that has a `[PreserveSig]` member (see [How the declarations differ from Windows](#how-the-declarations-differ-from-windows)).

<!-- test: TypeLayoutTests.QualifiedName_NamesTheTypeThroughTheModule, ImplementTests.Function_ResultTakesThePlaceOfTheOutputParameter -->
A name can be written bare (`IOleWindow`, `OLERECT`) or qualified with the package name (`OLEGuids.IOleWindow`, `OLEGuids.OLERECT`). The structures are declared in a module named `OLEGuids`, which is why the qualified form works for them; the module has no page of its own.

```tb check_build
Private Function InPlaceWindow(ByVal Obj As Object) As LongPtr
    Dim w As IOleWindow = Obj
    Return w.GetWindow()
End Function
```
<!-- /test -->

<!-- test: DispatchTests.StdoleIDispatch_CallIsLateBoundAndDoesNotReachTheMethods, DispatchTests.Assign_ObjectVariableToIDispatchUnrestricted, DispatchTests.Assign_StdoleIDispatchVariableToIDispatchUnrestricted, compile NoIDispatchInThePackage -->
> [!NOTE] 1.0.0.11
> The package has no declaration named **IDispatch**. In a project that references **stdole**, as every default project does, the name is **stdole**'s declaration. A call through it is late-bound by name, and its four methods are not reached (see [IDispatch](../../../../Reference/COM-Interfaces/IDispatch#the-stdole-declaration)). The package's [IDispatchUnrestricted](IDispatchUnrestricted) declares the four methods, and an object is assigned to a variable of that type like any other interface.

```tb check_build
Private Function HasTypeInfo(ByVal Obj As Object) As Boolean
    Dim d As IDispatchUnrestricted = Obj
    Dim count As Long
    d.GetTypeInfoCount count
    Return count > 0
End Function
```

## How the declarations differ from Windows

The interfaces that exist in Windows have their original interface identifiers, so an object written in another language can be called through them. The declarations differ from the C headers in these ways:

<!-- test: ImplementTests.Sub_SuccessCodeRaisesNoErrorAndIsReadWithLastHresult, ImplementTests.Sub_FailureCodeRaisesAnError, ImplementTests.Function_ResultTakesThePlaceOfTheOutputParameter, ImplementTests.VBInterface_ClassCanBeCalledThroughIt, compile ImplementIUnknownUnrestricted, compile ImplementIOleObject, compile ImplementIOleInPlaceObject, compile ImplementIOleInPlaceObjectWindowless, compile ImplementIOleControl, compile ImplementIOleControlSite, compile ImplementIOleInPlaceActiveObject, compile ImplementIOleInPlaceSite, compile ImplementIPerPropertyBrowsing, compile ImplementIRichEditOle, EnumVariantTests.Next_CallsTheSlotAfterIUnknown, EnumVariantTests.Skip_CallsTheSlotAfterNext, EnumVariantTests.Reset_CallsTheSlotAfterSkip, EnumVariantTests.Clone_CallsTheLastSlot -->
- **The HRESULT is hidden.** A **Sub**, and a **Function** that is not marked `[PreserveSig]`, returns nothing of the Windows method's HRESULT. A failure code raises a run-time error, and a success code other than `S_OK` is read with [**Err.LastHresult**](../../../Modules/ErrObject/LastHresult). Where the Windows method has an output parameter for its result, the **Function**'s result takes its place.
- **`[PreserveSig]` members return the raw HRESULT** as a **Long**. A twinBASIC class cannot implement a member marked [**[PreserveSig]**](../../../Core/Attributes#preservesig): the compiler reports TB5004, *unable to match this implementation to its interface member*. The interfaces with such a member are for calling, not for implementing: [IUnknownUnrestricted](IUnknownUnrestricted), [IOleObject](IOleObject), [IOleInPlaceObject](IOleInPlaceObject), [IOleInPlaceObjectWindowless](IOleInPlaceObjectWindowless), [IOleControl](IOleControl), [IOleControlSite](IOleControlSite), [IOleInPlaceActiveObject](IOleInPlaceActiveObject), [IOleInPlaceSite](IOleInPlaceSite), [IPerPropertyBrowsing](IPerPropertyBrowsing) and [IRichEditOle](IRichEditOle). A class sets [**Err.ReturnHResult**](../../../Modules/ErrObject/ReturnHResult) to return a specific HRESULT from a **Sub** it implements.
- **Pointers are `LongPtr`.** A parameter that is a pointer to a structure or to an interface the package does not declare (a `RECT*`, a `MSG*`, an `IMoniker*`) is a **LongPtr**. Pass the address of a variable with [**VarPtr**](../../../Modules/Information/VarPtr), or `StrPtr` for a string.
- **Some declarations are partial.** [IOleObject](IOleObject) declares the first nine of the 21 methods of the Windows interface. The stub interfaces --- [IOleClientSite](IOleClientSite), [IOleInPlaceFrame](IOleInPlaceFrame), [IStorage](IStorage) and [IDataObject](IDataObject) --- declare no methods; their description says to use the tbShellLib package for the full version. A stub is useful for naming the type of a parameter or a variable, not for calling.
- **Some declarations are variants of a Windows interface.** [IUnknownUnrestricted](IUnknownUnrestricted) has no base interface, which makes the three methods of **IUnknown** callable. [IDispatchUnrestricted](IDispatchUnrestricted) declares the four methods of **IDispatch**, which the **stdole** declaration does not reach. [IEnumVARIANTUnrestricted](IEnumVARIANTUnrestricted) declares the **IEnumVARIANT** enumerator with **Long** counts. It extends **stdole.IDispatch**, so its methods are not in the places of the table where a real enumerator has them, and they cannot be called on one (see its page). [IOleInPlaceActiveObjectVB](IOleInPlaceActiveObjectVB), [IOleControlVB](IOleControlVB), [IPerPropertyBrowsingVB](IPerPropertyBrowsingVB) and [IOleInPlaceObjectWindowlessVB](IOleInPlaceObjectWindowlessVB) are not Windows interfaces: they have Visual Basic-style signatures that a class can implement.

<!-- /test -->

Every interface except the `VB` variants is declared `[OleAutomation(False)]`, so it is not marked as an Automation interface. The contract of each method is that of the Windows interface, which Microsoft Learn documents; each interface page links to it.

## Interfaces

- [IDataObject](IDataObject) -- stub for the interface that transfers data between applications
- [IDispatchUnrestricted](IDispatchUnrestricted) -- finds and calls members of an automation object by name or dispatch identifier
- [IEnumVARIANTUnrestricted](IEnumVARIANTUnrestricted) -- enumerator of **Variant** values with **Long** counts
- [IObjectSafety](IObjectSafety) -- reports and sets an object's safety options for untrusted callers and data
- [IOleClientSite](IOleClientSite) -- stub for the container-side site of an embedded object
- [IOleControl](IOleControl) -- keyboard mnemonics, ambient property changes and event freezing of a control
- [IOleControlSite](IOleControlSite) -- the container-side site of a control
- [IOleControlVB](IOleControlVB) -- Visual Basic-style **GetControlInfo** and **OnMnemonic**
- [IOleInPlaceActiveObject](IOleInPlaceActiveObject) -- messages, activation and border changes for an in-place active object
- [IOleInPlaceActiveObjectVB](IOleInPlaceActiveObjectVB) -- Visual Basic-style **TranslateAccelerator**
- [IOleInPlaceFrame](IOleInPlaceFrame) -- stub for the container's frame window in in-place activation
- [IOleInPlaceObject](IOleInPlaceObject) -- activates and deactivates an object in place
- [IOleInPlaceObjectWindowless](IOleInPlaceObjectWindowless) -- window messages and drop target of an object that is active in place and has no window
- [IOleInPlaceObjectWindowlessVB](IOleInPlaceObjectWindowlessVB) -- Visual Basic-style **OnWindowMessage**
- [IOleInPlaceSite](IOleInPlaceSite) -- the container-side site for in-place activation
- [IOleInPlaceUIWindow](IOleInPlaceUIWindow) -- border space in a frame or document window
- [IOleObject](IOleObject) -- connects an embedded object to its site and performs its verbs
- [IOleWindow](IOleWindow) -- returns the window handle of an OLE object
- [IPerPropertyBrowsing](IPerPropertyBrowsing) -- display strings, property pages and predefined values of an object's properties
- [IPerPropertyBrowsingVB](IPerPropertyBrowsingVB) -- Visual Basic-style versions of three **IPerPropertyBrowsing** methods
- [IRichEditOle](IRichEditOle) -- the OLE objects in a Rich Edit control
- [IRichEditOleCallback](IRichEditOleCallback) -- what a Rich Edit control asks its container
- [ISpecifyPropertyPages](ISpecifyPropertyPages) -- lists the property pages of an object
- [IStorage](IStorage) -- stub for the structured-storage interface
- [IUnknownUnrestricted](IUnknownUnrestricted) -- the three methods of **IUnknown**, callable

## Types

- [OLEACCELMSG](OLEACCELMSG) -- a window message, with the layout of the Windows **MSG** structure
- [OLECADWORD](OLECADWORD) -- a counted array of **DWORD** values
- [OLECALPOLESTR](OLECALPOLESTR) -- a counted array of Unicode string pointers
- [OLECAUUID](OLECAUUID) -- a counted array of GUIDs
- [OLECLSID](OLECLSID) -- a class or interface identifier, with the layout of the Windows **GUID** structure
- [OLECONTROLINFO](OLECONTROLINFO) -- the keyboard mnemonic table of a control
- [OLEDISPPARAMS](OLEDISPPARAMS) -- the arguments of an **IDispatch.Invoke** call, with the layout of the Windows **DISPPARAMS** structure
- [OLEINPLACEFRAMEINFO](OLEINPLACEFRAMEINFO) -- accelerator information of an in-place frame
- [OLEPOINT](OLEPOINT) -- a point, with the layout of the Windows **POINT** structure
- [OLERECT](OLERECT) -- a rectangle, with the layout of the Windows **RECT** structure
- [OLESIZE](OLESIZE) -- a width and a height, with the layout of the Windows **SIZE** structure

## Test cases

The notes and warnings of this section are checked by the test cases in [OLEGuids-tests.twinproj](OLEGuids-tests.twinproj), a twinBASIC project. It uses OLEGuids as a [linked package](../../../../Features/Packages/Linked#manual-management): put the package's `.twinpack` in `%APPDATA%\twinBASIC\packages`, then run the project, and each case prints whether it passes.
