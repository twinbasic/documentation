Filed as [twinbasic/twinbasic#2650](https://github.com/twinbasic/twinbasic/issues/2650).

## In the Memory pane, the name of a Double, Boolean or user-defined type variable throws an uncaught BigInt error, and the box is not marked invalid

**Describe the bug**
The Memory pane's box sends the expression to the debugger and turns the result into an address: a String gives `StrPtr`, an object `ObjPtr`, an array `VarPtr`, and any other result is read as a whole number with `BigInt`. A result that is not a whole number --- a **Double** such as `1.5`, a **Boolean** (`True`), a variable of a user-defined type (`{user defined type, 8 bytes}`) --- makes `BigInt` throw. The exception is not caught: the DEBUG CONSOLE prints `IDE internal error: Uncaught SyntaxError: Cannot convert 1.5 to a BigInt`, the box is not turned red, and the rows stay as they were. It was observed by typing the names into the box in an IDE started with an `APPDATA` of its own, at a `Stop`.

**To Reproduce**
Steps to reproduce the behavior:
1. Run a project with:
   ```
   Module Startup
       Private Type Rec
           A As Long
           B As Integer
           C As Integer
       End Type

       Public Sub Main()
           Dim d As Double, flag As Boolean, udt As Rec
           d = 1.5: flag = True: udt.A = 5
           Stop
       End Sub
   End Module
   ```
2. At the `Stop`, choose View > MEMORY 1, type `d` in the box and press Enter. The DEBUG CONSOLE prints `IDE internal error: Uncaught SyntaxError: Cannot convert 1.5 to a BigInt`; the box keeps `d`, is not red, and the rows do not move.
3. The same with `flag` (`Cannot convert True to a BigInt`) and `udt` (`Cannot convert {user defined type, 8 bytes} to a BigInt`).

**Expected behavior**
The box turned red, as it is for an expression the debugger cannot evaluate, since the value is not an address; or, for a variable, the pane showing the variable itself (its `VarPtr`), as it does for an array.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
The throw is in the box's `evaluate` callback (`BigInt(a)` in `createHexEditor`, `ide/main.js`).

Severity: low. `VarPtr(d)`, `VarPtr(flag)` and `VarPtr(udt)` show the variables.

<!-- Reproducer: bugs/memory-bigint-throw/ (mode lane: asserted by `ide-test.bat --only memory` (test/ide/memory.test.mjs), the three tests "the name d throws ...", "the name flag throws ..." and "the name udt throws ...", which pass on BETA 1005; the control "a name the debugger cannot evaluate turns the box red and leaves the rows" passes too). No project and no zip: the steps give the code. docs/IDE/Memory.md carries a NOTE for it, under "What to enter in the expression box", after the list of what each result becomes; when a fixed build is released, that NOTE goes. Found 2026-10-11 in the trials for the Memory page (its fact sheet's defect 1). -->
