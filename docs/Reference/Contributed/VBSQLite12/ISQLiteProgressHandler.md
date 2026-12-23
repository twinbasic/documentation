---
title: ISQLiteProgressHandler
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/ISQLiteProgressHandler
has_toc: false
---

# ISQLiteProgressHandler interface
{: .no_toc }

**ISQLiteProgressHandler** is the interface of an object that a [**SQLiteConnection**](SQLiteConnection) calls at regular steps while it runs a statement. A class implements it with **Implements**, and [**SetProgressHandler**](SQLiteConnection#setprogresshandler) gives an object of the class to the connection.

This class owns a connection, and stops any query of its own that runs longer than five seconds. It keeps the program's windows responsive while a query runs, and removes the handler when it ends, since the connection holds no reference to it:

```tb check_build slot=file
Class ProductSearch
    Implements ISQLiteProgressHandler

    Private mDB As New SQLiteConnection
    Private mStarted As Double

    Public Sub Init(ByVal FileName As String)
        mDB.OpenDB FileName, SQLiteReadOnly
        mDB.SetProgressHandler Me, 1000
    End Sub

    Public Function Run(ByVal SQL As String) As SQLiteDataSet
        mStarted = Timer
        Set Run = mDB.OpenDataSet(SQL)
    End Function

    Private Sub ISQLiteProgressHandler_Callback(ByRef Cancel As Boolean)
        DoEvents
        If Timer - mStarted > 5 Then Cancel = True
    End Sub

    Private Sub Class_Terminate()
        If mDB.hDB <> 0 Then mDB.SetProgressHandler Nothing
    End Sub
End Class
```

A query that the handler stops raises `vbObjectError + 9` (`SQLITE_INTERRUPT`) in the member that ran it, here **OpenDataSet**, and so in **Run**.

The handler must not use its connection: SQLite does not allow a progress handler to run statements on the connection, or close it, while that connection runs one. **DoEvents** lets the program's other code run, such as a button's **Click** event, so that code must not use the connection either while a query runs. A program can disable such buttons before the query and enable them after it.

## Methods

### Callback
{: .no_toc }

Called by the connection while a statement runs, every so many instructions of SQLite's virtual machine, as [**SetProgressHandler**](SQLiteConnection#setprogresshandler) set.

Syntax: *object*.**Callback** *Cancel*

*Cancel*
: A **Boolean**, `ByRef`, that is **False** on entry. Set it to **True** to stop the statement.

The method runs on the thread that runs the statement, inside the call of the member that ran it. A statement that takes few steps may end before the first call.

## See Also

- [SetProgressHandler](SQLiteConnection#setprogresshandler) method
- [Implements](../../../Core/Implements) statement
- [VBSQLite12](./) package
