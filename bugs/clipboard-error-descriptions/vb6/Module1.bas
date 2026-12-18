Attribute VB_Name = "Module1"
Option Explicit

' The VB6 side of clipboard-error-descriptions: the same steps as the twinBASIC project.
' Build and run it with:  node scripts/bug_repro.mjs vb6 clipboard-error-descriptions

Private Declare Function OpenClipboard Lib "user32" (ByVal hWndNewOwner As Long) As Long
Private Declare Function CloseClipboard Lib "user32" () As Long

Private Function OnePixelBitmap() As Object
    Dim Hex As String, Bytes() As Byte, i As Long, Path As String, f As Integer
    Hex = "424D3A000000000000003600000028000000010000000100000001001800000000000400000000000000000000000000000000000000FF000000"
    ReDim Bytes(Len(Hex) \ 2 - 1)
    For i = 0 To UBound(Bytes)
        Bytes(i) = CByte("&H" & Mid$(Hex, i * 2 + 1, 2))
    Next
    Path = Environ("TEMP") & "\clipboard-error-descriptions.bmp"
    f = FreeFile
    Open Path For Binary Access Write As #f
    Put #f, , Bytes
    Close #f
    Set OnePixelBitmap = LoadPicture(Path)
    Kill Path
End Function

Sub Main()
    On Error GoTo Fail
    Dim Pic As Object
    Open App.Path & "\out.txt" For Output As #9
    Set Pic = OnePixelBitmap()
    On Error Resume Next
    Clipboard.SetData Pic, vbCFText
    Print #9, "SetData Pic, vbCFText: " & Err.Number & " " & Err.Description
    Err.Clear
    Print #9, "OpenClipboard: " & OpenClipboard(0)
    Clipboard.Clear
    Print #9, "Clear while the clipboard is open: " & Err.Number & " " & Err.Description
    Err.Clear
    CloseClipboard
    On Error GoTo Fail
    Print #9, "Error$(461): " & Error$(461)
    Print #9, "Error$(521): " & Error$(521)
    Close #9
    Exit Sub
Fail:
    Dim Number As Long, Description As String
    Number = Err.Number: Description = Err.Description
    On Error Resume Next
    Print #9, "unhandled error " & Number & ": " & Description
    Close #9
End Sub
