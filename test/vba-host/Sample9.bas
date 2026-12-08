Attribute VB_Name = "HostTest"
Option Compare Database
Option Explicit

' Hosts Sample 9's control (NewProject.myMonacoControl, a WebView2 with the Monaco editor) on an
' Access form made by code, and reports what happened, a line at a time, to the file RunTest is
' given. The lines the caller reads are the ones that start with "RESULT". The code the form
' runs is the one the tutorial page "Hosting the control in Access" shows, plus counters.

Private Declare PtrSafe Sub Sleep Lib "kernel32" (ByVal ms As Long)
Private Declare PtrSafe Function SetWindowPos Lib "user32" (ByVal hWnd As LongPtr, ByVal hAfter As LongPtr, ByVal x As Long, ByVal y As Long, ByVal cx As Long, ByVal cy As Long, ByVal flags As Long) As Long

Public gReady As Boolean
Public gChanged As Long
Public gOut As String
Private gViaText As Boolean
Private gNoObject As Boolean

Private Const FORM_NAME As String = "frmHostTest"
Private Const CTL_NAME As String = "myMonacoControl1"
Private Const PROGID As String = "NewProject.myMonacoControl"

Public Sub HostLog(ByVal s As String)
    Dim f As Integer
    f = FreeFile
    Open gOut For Append As #f
    Print #f, s
    Close #f
End Sub

' Pumps the message queue until the flag is set, or the time is up.
Private Function PumpUntil(ByVal secs As Double, ByVal waitReady As Boolean, ByVal baseline As Long) As Boolean
    Dim t As Double
    t = Timer
    Do While Timer - t < secs
        If waitReady Then
            If gReady Then PumpUntil = True: Exit Function
        ElseIf gChanged > baseline Then
            PumpUntil = True: Exit Function
        End If
        DoEvents
        Sleep 20
    Loop
End Function

Private Sub CloseForm(ByVal nm As String, ByVal save As Long)
    On Error Resume Next
    DoCmd.Close acForm, nm, save
    Err.Clear
End Sub

Private Function FixturePath() As String
    FixturePath = Left$(gOut, InStrRev(gOut, "\")) & "form-fixture.txt"
End Function

Private Function HasFixture() As Boolean
    HasFixture = (Dir(FixturePath()) <> "")
End Function

' Tries to make the form: first with CreateControl, then from a form definition.
Private Function MakeForm() As Boolean
    Dim frm As Form, ctl As Control, nm As String, f As Integer, p As String, how As String
    If HasFixture() Then
        ' A form definition saved by Access (form-fixture.txt beside the output file) is loaded as it is.
        On Error Resume Next
        Application.LoadFromText acForm, FORM_NAME, FixturePath()
        If Err.Number <> 0 Then
            HostLog "LoadFromText of the fixture failed: " & Err.Number & " " & Err.Description
            Err.Clear
            Exit Function
        End If
        HostLog "form made by LoadFromText of the fixture"
        MakeForm = True
        Exit Function
    End If
    On Error Resume Next
    Set frm = CreateForm()
    nm = frm.Name
    Set ctl = CreateControl(nm, acCustomControl, acDetail, , , 100, 100, 9000, 5000)
    If Err.Number <> 0 Then
        HostLog "CreateControl failed: " & Err.Number & " " & Err.Description
        Err.Clear
    ElseIf Not ctl Is Nothing Then
        ' The class is the control's Class property; the fifth argument of CreateControl is its ControlSource.
        ctl.Class = PROGID
        If Err.Number <> 0 Then HostLog "Class property: " & Err.Number & " " & Err.Description: Err.Clear
    End If
    If ctl Is Nothing Or gViaText Then
        CloseForm nm, acSaveNo
        p = Environ("TEMP") & "\vba-host-form.txt"
        f = FreeFile
        Open p For Output As #f
        Print #f, "Version =21"
        Print #f, "VersionRequired =20"
        Print #f, "Begin Form"
        Print #f, "    Width =9360"
        Print #f, "    Begin"
        Print #f, "        Begin Section"
        Print #f, "            Height =5400"
        Print #f, "            Name =""Detail"""
        Print #f, "            Begin"
        Print #f, "                Begin CustomControl"
        Print #f, "                    Left =100"
        Print #f, "                    Top =100"
        Print #f, "                    Width =9000"
        Print #f, "                    Height =5000"
        Print #f, "                    Name =""" & CTL_NAME & """"
        Print #f, "                    Class =""" & PROGID & """"
        Print #f, "                End"
        Print #f, "            End"
        Print #f, "        End"
        Print #f, "    End"
        Print #f, "End"
        Close #f
        Application.LoadFromText acForm, FORM_NAME, p
        If Err.Number <> 0 Then
            HostLog "LoadFromText failed: " & Err.Number & " " & Err.Description
            Err.Clear
            Exit Function
        End If
        how = "LoadFromText"
    Else
        ctl.Name = CTL_NAME
        DoCmd.Close acForm, nm, acSaveYes
        DoCmd.Rename FORM_NAME, acForm, nm
        If Err.Number <> 0 Then
            HostLog "form save failed: " & Err.Number & " " & Err.Description
            Err.Clear
            Exit Function
        End If
        how = "CreateControl"
    End If
    HostLog "form made by " & how
    MakeForm = True
End Function

Private Sub AddHandlers()
    Dim frm As Form, ctl As Control, code As String, pr As Property
    DoCmd.OpenForm FORM_NAME, acDesign
    Set frm = Forms(FORM_NAME)
    frm.HasModule = True
    If frm.Module.CountOfLines > 0 Then frm.Module.DeleteLines 1, frm.Module.CountOfLines
    frm.Module.InsertText "Option Compare Database" & vbCrLf & "Option Explicit" & vbCrLf
    code = vbCrLf & _
        "Private Sub " & CTL_NAME & "_MonacoReady()" & vbCrLf & _
        "    HostTest.gReady = True" & vbCrLf & _
        "    HostTest.HostLog ""event MonacoReady""" & vbCrLf & _
        "End Sub" & vbCrLf & vbCrLf & _
        "Private Sub " & CTL_NAME & "_MonacoContentChanged()" & vbCrLf & _
        "    HostTest.gChanged = HostTest.gChanged + 1" & vbCrLf & _
        "    HostTest.HostLog ""event MonacoContentChanged""" & vbCrLf & _
        "End Sub" & vbCrLf
    frm.Module.InsertText code
    On Error Resume Next
    Set ctl = frm.Controls(CTL_NAME)
    For Each pr In ctl.Properties
        If pr.Name Like "*Monaco*" Then HostLog "property " & pr.Name
    Next
    ctl.Properties("OnMonacoReady") = "[Event Procedure]"
    If Err.Number <> 0 Then HostLog "property OnMonacoReady: " & Err.Number & " " & Err.Description
    Err.Clear
    ctl.Properties("OnMonacoContentChanged") = "[Event Procedure]"
    If Err.Number <> 0 Then HostLog "property OnMonacoContentChanged: " & Err.Number & " " & Err.Description
    Err.Clear
    On Error GoTo 0
    DoCmd.Close acForm, FORM_NAME, acSaveYes
End Sub

' Makes the form by CreateControl; when the control has no object, again from a form definition.
Public Function RunTest(ByVal outFile As String) As String
    gViaText = False
    gNoObject = False
    RunTest = RunOnce(outFile)
    If gNoObject And Not HasFixture() Then
        HostLog "retry: the form from LoadFromText"
        On Error Resume Next
        DoCmd.DeleteObject acForm, FORM_NAME
        Err.Clear
        On Error GoTo 0
        gViaText = True
        gNoObject = False
        RunTest = RunOnce(outFile)
    End If
End Function

' hold.txt may hold "width height" in pixels: the Access window is restored and set to that size,
' at the top left of the desktop, so that a picture of it is the same size every run.
Private Sub SizeAccessWindow(ByVal holdFile As String)
    Dim f As Integer, line As String, parts() As String
    On Error Resume Next
    f = FreeFile
    Open holdFile For Input As #f
    If Not EOF(f) Then Line Input #f, line
    Close #f
    parts = Split(Trim$(line), " ")
    If UBound(parts) < 1 Then Exit Sub
    DoCmd.RunCommand acCmdAppRestore
    SetWindowPos Application.hWndAccessApp, 0, 0, 0, CLng(parts(0)), CLng(parts(1)), &H14
End Sub

' The names the navigation pane lists: every object of the database, which is all it shows.
Private Function NavigationNames() As String
    Dim o As Object, r As String
    On Error Resume Next
    For Each o In CurrentData.AllTables: r = r & o.Name & "; ": Next
    For Each o In CurrentData.AllQueries: r = r & o.Name & "; ": Next
    For Each o In CurrentProject.AllForms: r = r & o.Name & "; ": Next
    For Each o In CurrentProject.AllReports: r = r & o.Name & "; ": Next
    For Each o In CurrentProject.AllMacros: r = r & o.Name & "; ": Next
    For Each o In CurrentProject.AllModules: r = r & o.Name & "; ": Next
    NavigationNames = r
End Function

Private Function RunOnce(ByVal outFile As String) As String
    Dim c As Object, base As Long, text As String, got As String, t As Double
    Dim okReady As Boolean, okSetGet As Boolean, okChange As Boolean, okChange2 As Boolean
    gOut = outFile
    gReady = False
    gChanged = 0
    On Error GoTo Fail
    #If Win64 Then
        HostLog "access " & Application.Version & " 64-bit"
    #Else
        HostLog "access " & Application.Version & " 32-bit"
    #End If
    If Not MakeForm() Then
        HostLog "RESULT form: FAIL"
        RunOnce = "no form"
        Exit Function
    End If
    HostLog "RESULT form: PASS"
    AddHandlers
    DoCmd.OpenForm FORM_NAME, acNormal
    okReady = PumpUntil(60, True, 0)
    HostLog "RESULT MonacoReady: " & IIf(okReady, "PASS", "FAIL")
    On Error Resume Next
    Set c = Forms(FORM_NAME).Controls(CTL_NAME).Object
    If Err.Number <> 0 Then HostLog "control .Object: " & Err.Number & " " & Err.Description: Err.Clear
    If Not c Is Nothing Then HostLog "control .Object is " & TypeName(c)
    On Error GoTo Fail
    If c Is Nothing Then gNoObject = True: GoTo Done
    If Not okReady Then
        ' The event did not reach the form: say whether the editor exists all the same.
        t = Timer
        On Error Resume Next
        Do While Timer - t < 30
            Err.Clear
            c.SetMonacoData "sql", "SELECT 0"
            If Err.Number = 0 Then Exit Do
            DoEvents
            Sleep 200
        Loop
        HostLog "editor without the event: " & IIf(Err.Number = 0, "SetMonacoData works", "SetMonacoData: " & Err.Number & " " & Err.Description)
        Err.Clear
        On Error GoTo Fail
    End If
    base = gChanged
    text = "SELECT * FROM customers"
    c.SetMonacoData "sql", text
    t = Timer
    Do While Timer - t < 20
        got = c.GetMonacoData()
        If got = text Then Exit Do
        DoEvents
        Sleep 100
    Loop
    okSetGet = (got = text)
    HostLog "RESULT SetMonacoData/GetMonacoData: " & IIf(okSetGet, "PASS", "FAIL (got '" & got & "')")
    okChange = PumpUntil(10, False, base)
    HostLog "RESULT MonacoContentChanged after SetMonacoData: " & IIf(okChange, "PASS", "FAIL") & " (count " & (gChanged - base) & ")"
    ' A caller that wants a picture of the form puts hold.txt beside the output file: the form stays
    ' as it is until release.txt appears (scripts/shoot_docs.mjs, setup sample9-access).
    If Dir(Left$(gOut, InStrRev(gOut, "\")) & "hold.txt") <> "" Then
        SizeAccessWindow Left$(gOut, InStrRev(gOut, "\")) & "hold.txt"
        DoEvents
        Sleep 500
        DoEvents
        HostLog "SHOT nav: " & NavigationNames()
        HostLog "SHOT status: " & IIf(Forms(FORM_NAME).CurrentView = 1, "Form View", "view " & Forms(FORM_NAME).CurrentView)
        HostLog "SHOT held"
        t = Timer
        Do While Dir(Left$(gOut, InStrRev(gOut, "\")) & "release.txt") = "" And Timer - t < 180
            DoEvents
            Sleep 100
        Loop
    End If
    base = gChanged
    c.SetMonacoData "sql", "SELECT 2"
    okChange2 = PumpUntil(10, False, base)
    HostLog "RESULT MonacoContentChanged after a second SetMonacoData: " & IIf(okChange2, "PASS", "FAIL") & " (count " & (gChanged - base) & ")"
Done:
    Set c = Nothing
    CloseForm FORM_NAME, acSaveNo
    RunOnce = "done"
    Exit Function
Fail:
    HostLog "RESULT error: " & Err.Number & " " & Err.Description
    Set c = Nothing
    CloseForm FORM_NAME, acSaveNo
    RunOnce = "error"
End Function
