Attribute VB_Name = "ClassProbe"
Option Compare Database
Option Explicit

' Makes a form for each way of giving a control its class, in Design view, and for each writes
' what Access accepted and what it read back, saves the form, and writes its SaveAsText to
' form-<name>.txt beside the output file. The control's class is the ProgID given in PROGID.

Private Declare PtrSafe Sub Sleep Lib "kernel32" (ByVal ms As Long)
Private Const PROGID As String = "NewProject.myMonacoControl"

Private mOut As String

Private Sub Log(ByVal s As String)
    Dim f As Integer
    f = FreeFile
    Open mOut For Append As #f
    Print #f, s
    Close #f
End Sub

Private Function Obj(ByVal c As Control) As String
    On Error Resume Next
    Dim o As Object
    Set o = c.Object
    If Err.Number <> 0 Then Obj = "no object (" & Err.Number & ")" Else Obj = "object " & TypeName(o)
End Function

Private Function Props(ByVal c As Control) As String
    Dim v As Variant
    On Error Resume Next
    Props = "Class='" & c.Class & "'"
    If Err.Number <> 0 Then Props = "Class: " & Err.Number: Err.Clear
    v = c.Properties("OLEClass")
    If Err.Number <> 0 Then Props = Props & " OLEClass: error " & Err.Number: Err.Clear Else Props = Props & " OLEClass='" & v & "'"
    v = c.Properties("ControlSource")
    If Err.Number <> 0 Then Props = Props & " ControlSource: error " & Err.Number: Err.Clear Else Props = Props & " ControlSource='" & v & "'"
End Function

' how: 5 a saved form reopened in Design view first, 6 a pause (DoEvents) between the two calls; 1 Class property, 2 OLEClass property, 3 ControlSource argument (the mistake), 4 Class property with Microsoft's Web Browser control
Private Sub TryHow(ByVal how As Long, ByVal formName As String)
    Dim frm As Form, ctl As Control, nm As String, tag As String
    tag = "V" & how & ": "
    On Error Resume Next
    Set frm = CreateForm()
    nm = frm.Name
    If how = 5 Then
        DoCmd.Close acForm, nm, acSaveYes
        DoCmd.OpenForm nm, acDesign
        Set frm = Forms(nm)
    End If
    If how = 3 Then
        Set ctl = CreateControl(nm, acCustomControl, acDetail, , PROGID, 100, 100, 9000, 5000)
    Else
        Set ctl = CreateControl(nm, acCustomControl, acDetail, , , 100, 100, 9000, 5000)
    End If
    If Err.Number <> 0 Then Log tag & "CreateControl: " & Err.Number & " " & Err.Description: Err.Clear
    If ctl Is Nothing Then Exit Sub
    If how = 6 Then
        Dim k As Long
        For k = 1 To 50
            DoEvents
            Sleep 100
        Next
    End If
    Log tag & "created: " & Props(ctl) & ", " & Obj(ctl)
    Select Case how
        Case 1, 5, 6
            ctl.Class = PROGID
            If Err.Number <> 0 Then Log tag & "Class set: " & Err.Number & " " & Err.Description: Err.Clear Else Log tag & "Class set: accepted"
        Case 4
            ctl.Class = "Shell.Explorer.2"
            If Err.Number <> 0 Then Log tag & "Class set: " & Err.Number & " " & Err.Description: Err.Clear Else Log tag & "Class set: accepted"
        Case 2
            ctl.Properties("OLEClass") = PROGID
            If Err.Number <> 0 Then Log tag & "OLEClass set: " & Err.Number & " " & Err.Description: Err.Clear Else Log tag & "OLEClass set: accepted"
    End Select
    Log tag & "after: " & Props(ctl) & ", " & Obj(ctl)
    DoCmd.Close acForm, nm, acSaveYes
    If Err.Number <> 0 Then Log tag & "close: " & Err.Number & " " & Err.Description: Err.Clear
    DoCmd.Rename formName, acForm, nm
    If Err.Number <> 0 Then Log tag & "rename: " & Err.Number & " " & Err.Description: Err.Clear
    ' Reopened in Design view, as the saved form is.
    DoCmd.OpenForm formName, acDesign
    Set ctl = Forms(formName).Controls(0)
    Log tag & "reopened: " & Props(ctl) & ", " & Obj(ctl)
    DoCmd.Close acForm, formName, acSaveNo
    Err.Clear
End Sub

Public Function ProbeClass(ByVal outFile As String) As String
    Dim dir As String, i As Long
    mOut = outFile
    Log "Application.Visible=" & Application.Visible & " " & Application.Version
    dir = Left$(outFile, InStrRev(outFile, "\"))
    For i = 1 To 6
        TryHow i, "frmV" & i
    Next
    For i = 1 To 6
        On Error Resume Next
        Application.SaveAsText acForm, "frmV" & i, dir & "form-frmV" & i & ".txt"
        If Err.Number <> 0 Then Log "V" & i & ": SaveAsText " & Err.Number & " " & Err.Description: Err.Clear
        On Error GoTo 0
    Next
    ProbeClass = "probed"
End Function
