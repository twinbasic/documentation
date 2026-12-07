Attribute VB_Name = "ExportForms"
Option Compare Database
Option Explicit

' Lists the forms of the open database and writes each one's text, as SaveAsText gives it, to
' form-<name>.txt in the folder of the file it is given. Out.txt gets the names. In a database
' of the host test (its file name starts with Sample9Host) it first makes a form by
' CreateControl, frmCC, so that the text of one can be compared with the others.

Private Sub Log(ByVal outFile As String, ByVal s As String)
    Dim f As Integer
    f = FreeFile
    Open outFile For Append As #f
    Print #f, s
    Close #f
End Sub

Public Function ExportAll(ByVal outFile As String) As String
    Dim dir As String, o As Object, names() As String, n As Long, i As Long, frm As Form, ctl As Control, nm As String
    dir = Left$(outFile, InStrRev(outFile, "\"))
    If Application.CurrentProject.Name Like "Sample9Host*" Then
        On Error Resume Next
        Set frm = CreateForm()
        nm = frm.Name
        Set ctl = CreateControl(nm, acCustomControl, acDetail, , , 100, 100, 9000, 5000)
        ctl.Class = "NewProject.myMonacoControl"
        If Err.Number <> 0 Then Log outFile, "CreateControl: " & Err.Number & " " & Err.Description: Err.Clear
        DoCmd.Close acForm, nm, acSaveYes
        DoCmd.Rename "frmCC", acForm, nm
        Err.Clear
        On Error GoTo 0
    End If
    n = Application.CurrentProject.AllForms.Count
    ReDim names(0 To n)
    For i = 0 To n - 1
        names(i) = Application.CurrentProject.AllForms(i).Name
        Log outFile, "form " & names(i)
    Next
    For i = 0 To n - 1
        Application.SaveAsText acForm, names(i), dir & "form-" & names(i) & ".txt"
    Next
    ExportAll = "exported " & n
End Function
