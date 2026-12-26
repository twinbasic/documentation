Filed as [twinbasic/twinbasic#2596](https://github.com/twinbasic/twinbasic/issues/2596).

## Assigning an object that a function returns to a `Variant` without `Set` stores the object when its default member cannot be read, where VB6 raises error 450 or 438

**Describe the bug**
An assignment of an object to a `Variant` without `Set` assigns the value of the object's default member. When the default member needs an argument, as a `Collection`'s `Item` does, VB6 raises error 450, *Wrong number of arguments or invalid property assignment*, and when the class has no default member, error 438, *Object doesn't support this property or method*; the `Variant` keeps its old value. twinBASIC raises an error when the object comes from a variable or from `New` of a twinBASIC class. When it comes from a function's result, from `New Collection` or from `CreateObject`, it raises no error and stores the object itself in the `Variant`, as `Set` would: after `v = NewCollection()`, where `NewCollection` returns a `Collection`, `TypeName(v)` is `Collection`. Observed in IDE runs and in built exes, 32-bit and 64-bit.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `let-object-result-stored.twinproj` (attached as `let-object-result-stored.zip`). Its `Sub Main` makes each assignment under `On Error Resume Next` and prints `Err.Number` and `TypeName(v)`, for example:
   ```
   v = Empty: Err.Clear: v = NewCollection(): Show "v = NewCollection()        ", Err.Number, v
   ```
   `NoDefault` is a class with no default member, `WithDefault` one whose default member, `Value`, returns 42, and `c` is a `Collection` variable.
2. Run it (F5) and read the DEBUG CONSOLE:
   ```
   v = New Collection          Err=0 Collection
   v = NewCollection()         Err=0 Collection
   v = CreateObject(Dict)      Err=0 Dictionary
   v = NewNoDefault()          Err=0 NoDefault
   v = c (a Collection)        Err=-2147352561 Empty
   v = New NoDefault           Err=438 Empty
   v = NewWithDefault()        Err=0 Long
   ```

**Expected behavior**
Error 450 for each `Collection` and the `Dictionary`, and error 438 for `NoDefault` however it is made, with the `Variant` left `Empty`, as in VB6. The VB6 project (attached as `let-object-result-stored-vb6.zip`) prints:
```
v = New Collection          Err=450 Empty
v = NewCollection()         Err=450 Empty
v = CreateObject(Dict)      Err=450 Empty
v = NewNoDefault()          Err=438 Empty
v = c (a Collection)        Err=450 Empty
v = New NoDefault           Err=438 Empty
v = NewWithDefault()        Err=0 Long
```
64-bit VBA raises 450 for `New Collection`, a function's `Collection`, a `Collection` variable and `CreateObject("Scripting.Dictionary")` as well.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1034

**Additional context**
BETA 1010 gives the same results. What matches VB6: a default member that needs no argument is read from a function's result as from a variable (`v = NewWithDefault()` assigns the `Long` 42), and `New` of a twinBASIC class with no default member raises 438. The same assignment to a `Long` or a `String` (`l = c`), or to a `Variant` from a parenthesised variable (`v = (c)`), is refused at compile time with TB5092, *Missing argument 'Index'*, where VB6 refuses it with *Argument not optional*.

Where the object is read but the error differs: a `Collection` in a variable raises -2147352561 (`&H8002000F`, `DISP_E_PARAMNOTOPTIONAL`), *Parameter not optional.*, where VB6 raises 450, and a `Scripting.Dictionary` in an `Object` variable -2147352562 (`DISP_E_BADPARAMCOUNT`). An element of a `Variant` array as the target, `va(0) = NewCollection()`, raises -2147352561 rather than storing the object; VB6 raises 450. `New` of a twinBASIC class whose default member needs an argument raises -2147352561, and the same object returned by a function is stored.

Severity: a silent different result. A missing `Set` that VB6 reports at once goes unnoticed: the `Variant` holds the object, and code that used it as a value fails later, far from the mistake, or works by accident. The same assignment also behaves differently depending on whether the object comes from a variable or a function.

<!-- Reproducer: bugs/let-object-result-stored/ (mode run; expect is the four stored-object lines, the New NoDefault 438 control and the NewWithDefault Long control; the v = c line is left out of expect, because its number is also latebound-hresult-mapping's kind of defect and may be fixed apart); verify reproduces on BETA 1034, and run reproduces it with --ide on BETA 1010, with --arch win64, and in an exe (tbrun --exe on a copy that prints with TbRun.Out). VB6 side in vb6/ (Module1.bas, NoDefault.cls, WithDefault.cls): `bug_repro.mjs vb6` prints the expected block. The compile-time cases, the array element, the Object variables and the class whose default member needs an argument come from scratch probes (twinBASIC with tbrun, VB6 with vb6run.mjs), not kept; 64-bit VBA was run through scripts/lib/vba.mjs in a scratch module, not kept. docs/Reference/Core/Let.md carries a WARNING (BETA 1034) for it; when a fixed build is released, the WARNING goes and the page states which error each case raises. Related: latebound-hresult-mapping (the number a failed late-bound call raises). Found 2026-11-03 in item 12 of the BETA 1034 relabel pass (#2482's object case was such an assignment), narrowed in item 17. -->
