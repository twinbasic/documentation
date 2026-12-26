Filed as [twinbasic/twinbasic#2629](https://github.com/twinbasic/twinbasic/issues/2629).

## Assigning `Nothing` without `Set` to a variable that is not an object, or comparing with `Nothing` by `=`, compiles, where VB6 and VBA refuse it

**Describe the bug**
`Nothing` is an object reference: it is assigned with `Set` and compared with `Is`. VB6 and 64-bit VBA refuse, when they compile, a Let of `Nothing` to a variable that is neither an object nor a `Variant` (`Count = Nothing` for a `Long`, a `String` or a `Boolean`), and `Nothing` as an operand of `=` or `<>` (`If Obj = Nothing`, `Count <> Nothing`), each with *Invalid use of object*. twinBASIC compiles every one of them with no diagnostic, and each raises 91, *Object variable or With block variable not set*, when it runs. An error the compiler could report is put off until the line runs, so a mistake on a path that rarely runs is found late or not at all.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `nothing-let-compiles.twinproj` (attached as `nothing-let-compiles.zip`).
2. Compile it. On BETA 1010 it compiles with no error. The module's five lines marked `error` are each one of the forms above; the three marked `none` are the forms VB6 and VBA compile too (`Set Items = Nothing`, `Items Is Nothing`, `Set Value = Nothing`).
3. The same lines in VB6 6.0 and in 64-bit VBA each stop the compile with *Compile error: Invalid use of object*.

The module is meant to be adapted as a regression test, as compile cases.
```vb
Module NothingLetTests

    Private Sub Uses()
        Dim Count As Long, Text As String, Flag As Boolean, Items As Collection, Value As Variant, Obj As Object
        Count = Nothing  ' CASE LetLong_Nothing: error
        Text = Nothing  ' CASE LetString_Nothing: error
        Flag = Nothing  ' CASE LetBoolean_Nothing: error
        If Obj = Nothing Then Count = 1  ' CASE EqualsComparison_Nothing: error
        Flag = (Count <> Nothing)  ' CASE NotEqualsComparison_Nothing: error
        Set Items = Nothing  ' CASE Control_SetObject: none
        If Items Is Nothing Then Count = 1  ' CASE Control_IsNothing: none
        Set Value = Nothing  ' CASE Control_SetVariant: none
    End Sub

End Module
```

**Expected behavior**
A compile error on each of the five lines, as VB6 and 64-bit VBA give (*Invalid use of object*); no change to the three controls.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: low: the code is wrong in every runtime, and twinBASIC does report it, but only when the line runs, as error 91.

A 64-bit build gives the same results. VBA was 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: a Let of `Nothing` to a variable declared `As Object` (`Obj = Nothing`), which VB6 and VBA compile too and which raises 91 in all three, and to a `Variant`, which VB6 and VBA also compile (#2602 is about what twinBASIC does with it). `Items = Nothing` for a `Collection` is refused by twinBASIC as well, with TB5092, *Missing argument 'Index'*, from the collection's default member.

<!-- Reproducer: bugs/nothing-let-compiles/ (mode test: `tbrun --tests`, compile cases; expect lists the three PASS and five FAIL lines); run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`. No VB6 side: VB6 refuses the project at compile, checked with scripts/vb6run.mjs on each line; 64-bit VBA checked with VbaSession, one module per line. Stated in a NOTE (BETA 1010) under Nothing on docs/Reference/Literal-Keywords.md; when fixed, the NOTE goes. Found 2026-10-29 writing that page; owner, 2026-10-29: a bug. -->
