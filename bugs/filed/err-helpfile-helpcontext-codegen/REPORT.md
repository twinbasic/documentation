Filed as [twinbasic/twinbasic#2589](https://github.com/twinbasic/twinbasic/issues/2589).

## Assigning `Err.HelpFile` or `Err.HelpContext`, or `Err.ReturnHResult` in a module, compiles but fails the build with a codegen error

**Describe the bug**
A statement that assigns `Err.HelpFile` or `Err.HelpContext` compiles with no diagnostic, but the build fails with a code-generation error in the procedure that holds it:
```
[LINKER] compilation (codegen) error detected in 'Startup.Mainrootmain' at line #3
[LINKER] FAILED due to compilation errors '...\ErrHelpfileHelpcontextCodegen_win32.exe'
[BUILD] failed
```
The same happens through `With Err`, `VBA.Err` and a variable declared `As ErrObject`, for a constant or a variable value, and for `Err.ReturnHResult` assigned in a procedure of a module. In the compiler's test mode, which builds nothing, each such procedure ends at once as *aborted*.

**To Reproduce**
Steps to reproduce the behavior:
1. Create a project whose only module is:
   ```vb
   Module Startup
       Public Sub Main()
           Err.HelpFile = "x"
           Debug.Print Err.HelpFile
       End Sub
   End Module
   ```
2. Compile it: no diagnostic. Build it: the build fails with the error above, naming the line of the assignment.
3. Or open `err-helpfile-helpcontext-codegen.twinproj` (attached as `err-helpfile-helpcontext-codegen.zip`) and run its test cases, the module below, with the class `Thing` it calls. On BETA 1010 the five controls pass and the other four end as *aborted*.

The module is meant to be adapted as a regression test. Each case assigns a property of `Err` and reads it back; the attached VB6 project (`err-helpfile-helpcontext-codegen-vb6.zip`) makes the same assignments and prints `HelpFile: [x]`, `HelpContext: 5` and `HelpFile through ErrObject: [y]`.
```vb
' The issue's regression tests. Each assigns one property of Err and reads it back.
' The controls (Description, Source, Number, HelpFile and HelpContext through an
' Object variable, and ReturnHResult in a class method) pass; HelpFile and
' HelpContext assigned through Err itself, or through a variable declared As
' ErrObject, and ReturnHResult in a module procedure, do not build.
[TestFixture]
Module RegressionTests

    [TestCase]
    Public Sub Control_SetDescription()
        Err.Description = "x"
        Assert.Strict.AreEqual "x", Err.Description
    End Sub

    [TestCase]
    Public Sub Control_SetSource()
        Err.Source = "x"
        Assert.Strict.AreEqual "x", Err.Source
    End Sub

    [TestCase]
    Public Sub Control_SetNumber()
        Err.Number = 5
        Assert.Strict.AreEqual 5&, Err.Number
        Err.Clear
    End Sub

    [TestCase]
    Public Sub Control_LateBoundHelpFileAndContext()
        Dim o As Object
        Set o = Err
        o.HelpFile = "x"
        o.HelpContext = 5
        Assert.Strict.AreEqual "x", Err.HelpFile
        Assert.Strict.AreEqual 5&, Err.HelpContext
    End Sub

    [TestCase]
    Public Sub SetHelpFile()
        Err.HelpFile = "x"
        Assert.Strict.AreEqual "x", Err.HelpFile
    End Sub

    [TestCase]
    Public Sub SetHelpContext()
        Err.HelpContext = 5
        Assert.Strict.AreEqual 5&, Err.HelpContext
    End Sub

    [TestCase]
    Public Sub SetHelpFileThroughErrObjectVariable()
        Dim e As ErrObject
        Set e = Err
        e.HelpFile = "x"
        Assert.Strict.AreEqual "x", Err.HelpFile
    End Sub

    [TestCase]
    Public Sub Control_SetReturnHResultInClassMethod()
        Dim t As New Thing
        t.Status
        Assert.Strict.AreEqual 1&, Err.LastHresult
    End Sub

    [TestCase]
    Public Sub SetReturnHResultInModule()
        Err.ReturnHResult = 1
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

End Module
```
```vb
' A class whose method sets the HRESULT it returns, as the ReturnHResult page shows.
Class Thing

    Public Function Status() As Long
        Err.ReturnHResult = 1
    End Function

End Class
```

**Expected behavior**
The assignments build and set the property, as in VB6 and 64-bit VBA, which assign `HelpFile` and `HelpContext` like any other property of `Err`. If assigning `ReturnHResult` outside a method of a class is meant to be refused, a diagnostic that says so at compile time, rather than a failed build.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: low. The build fails, so nothing is lost, and there are ways round it: `Err.Raise` sets both properties through its *helpfile* and *helpcontext* arguments, and an assignment through a variable declared `As Object` that holds `Err` works.

A 64-bit build fails the same way.

What does not reproduce it: assigning `Err.Description`, `Err.Source` or `Err.Number`; reading `Err.HelpFile` or `Err.HelpContext`; assigning them late-bound, through an `Object` variable; assigning `Err.ReturnHResult` in a method of a class, which builds and gives the caller its value in `Err.LastHresult`.

<!-- Reproducer: bugs/err-helpfile-helpcontext-codegen/ (mode test: `tbrun --tests`; expect lists the five PASS and four FAIL lines, each FAIL "aborted"); verified on BETA 1010, and in a 64-bit run (`run --arch win64`). The build failure of step 2 was checked with `tbbuild --build` on a one-line project. VB6 side in vb6/ (VB6 6.0). Stated in NOTEs on docs/Reference/Default/VBA/ErrObject/HelpFile.md, HelpContext.md and ReturnHResult.md; when fixed, the NOTEs go and errors/VBA.ErrObject.yml gets the HelpFile and HelpContext pages' cases (`Err.HelpFile = Null` and `Err.HelpContext = Null`, which raise 94 in VB6 and 64-bit VBA). Found 2026-10-27 by batch 8 of WIP.Errors.md, where the probe's build failed. -->
