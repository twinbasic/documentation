Attribute VB_Name = "Module1"
Option Explicit

' The VB6 side. CallWindowProcA calls Received with the arguments it was given, so Received reads
' what a DLL would read through its two ByRef parameters. One Variant holding 5 is passed for both.

Private Declare Function PassDoubleLong Lib "user32" Alias "CallWindowProcA" (ByVal Proc As Long, ByVal hWnd As Long, ByVal Msg As Long, ByRef A As Double, ByRef B As Long) As Long
Private Declare Function PassLongDouble Lib "user32" Alias "CallWindowProcA" (ByVal Proc As Long, ByVal hWnd As Long, ByVal Msg As Long, ByRef A As Long, ByRef B As Double) As Long
Private Declare Sub CopyMemory Lib "kernel32" Alias "RtlMoveMemory" (ByVal Destination As Long, ByVal Source As Long, ByVal Length As Long)

Private Function Received(ByVal hWnd As Long, ByVal Msg As Long, ByVal wParam As Long, ByVal lParam As Long) As Long
    Dim l As Long, d As Double
    If Msg = 1024 Then
        CopyMemory VarPtr(d), wParam, 8
        CopyMemory VarPtr(l), lParam, 4
    Else
        CopyMemory VarPtr(l), wParam, 4
        CopyMemory VarPtr(d), lParam, 8
    End If
    Print #9, "  Double parameter: " & d & ", Long parameter: " & l & ", same address: " & (wParam = lParam)
End Function

Public Sub Main()
    Dim v As Variant
    On Error GoTo Fail
    Open App.Path & "\out.txt" For Output As #9
    v = 5
    Print #9, "Double, then Long"
    PassDoubleLong AddressOf Received, 0, 1024, v, v
    Print #9, "  after the call: " & TypeName(v) & " " & v
    v = -5
    Print #9, "Long, then Double"
    PassLongDouble AddressOf Received, 0, 1025, v, v
    Print #9, "  after the call: " & TypeName(v) & " " & v
    Close #9
    Exit Sub
Fail:
    Print #9, "unhandled error " & Err.Number & ": " & Err.Description
    Close #9
End Sub
