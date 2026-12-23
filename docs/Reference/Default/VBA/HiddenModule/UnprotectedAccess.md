---
title: UnprotectedAccess
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/UnprotectedAccess
---
# UnprotectedAccess
{: .no_toc }

Lets one member access on an object reach a member that its access level would otherwise hide from the calling code.

Syntax: **UnprotectedAccess(** *Variable* **).** *member*

*Variable*
: *required* An object variable or expression whose declared type is a class. It is taken **As Any**.

*member*
: *required* A member of *Variable*'s class: a field, method or property, of any access level.

The compiler resolves *member* against *Variable*'s declared class as usual, but lets **Private**, **Protected** and **Friend** members through as well as **Public** ones. The member can be read, assigned and called: `UnprotectedAccess(Obj).Count = 7` sets the **Private** field `Count`. A name the class does not declare is still refused when the code is compiled.

The check is relaxed only for a member access written directly after the call. **UnprotectedAccess** returns *Variable*'s object itself, so a result stored in an **Object** variable and used later is late-bound, and reaching a **Private** member through it raises error 438, *Object doesn't support this property or method*. The same happens when *Variable* is declared **As Object**.

Code that bypasses access protection depends on the target class's private members, which can change without notice. Use this function only where no public member does the job. twinBASIC's own CEF package uses it to reach the **Protected** members of its browser object from its handler classes.

### Example

This example reads and assigns a **Private** field of a class, and calls a **Private** method of it.

```tb check_build projname=unprotected-counter slot=file
Class UnprotectedCounter
    Private Count As Long

    Private Sub Class_Initialize()
        Count = 1
    End Sub

    Private Function Doubled() As Long
        Return Count * 2
    End Function
End Class
```

```tb check_run projname=unprotected-counter
Dim Counter As New UnprotectedCounter
Debug.Print UnprotectedAccess(Counter).Count       ' 1
UnprotectedAccess(Counter).Count = 7
Debug.Print UnprotectedAccess(Counter).Doubled()   ' 14
```

### See Also

- [GetDeclaredTypeIid](GetDeclaredTypeIid) function
