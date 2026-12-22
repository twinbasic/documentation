---
title: Status
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Status
has_toc: false
libgit2_attribution: true
---

# Status
{: .no_toc }

Reading the status of the files: how the index differs from HEAD, and how the working folder differs from the index.

The samples use `Utf8` and `FromUtf8` from [Strings](../Calling#strings), and `repo`, a repository opened as [Repositories](Repositories#open) shows.

* TOC
{:toc}

```tb hidden slot=file
Module SampleContext
    Public repo As git_repository
    Private Declare PtrSafe Function lstrlenA Lib "kernel32" (ByVal lpString As LongPtr) As Long
    Public Function Utf8(ByVal s As String) As Byte()
        Return StrConv(s & vbNullChar, vbUTF8)
    End Function
    Public Function FromUtf8(ByVal p As LongPtr) As String
        If p = 0 Then Return ""
        Dim n As Long = lstrlenA(p)
        If n = 0 Then Return ""
        Dim b() As Byte
        ReDim b(0 To n - 1)
        vbaCopyBytes n, VarPtr(b(0)), p
        Return StrConv(b, vbFromUTF8)
    End Function
End Module
```

## A callback for each file

**git_status_foreach** calls a procedure of the program for each file that has changed, is not tracked or is ignored. The procedure receives the path of the file, its status as a combination of [**git_status_t**](../git2_status#git_status_t) flags, and the *payload* the program gave, here the address of counters of its own.

```tb check_build projname=libgit2tb-samples-status slot=file
Module StatusCallbacks
    Public Type StatusCounts
        Files As Long
        Untracked As Long
    End Type

    ' A git_status_cb.
    Public Function OnStatus CDecl(ByVal path As LongPtr, ByVal status_flags As Long, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Debug.Print FromUtf8(path)
        CType(Of StatusCounts)(payload).Files += 1
        If (status_flags And GIT_STATUS_WT_NEW) <> 0 Then
            CType(Of StatusCounts)(payload).Untracked += 1
        End If
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-status
Dim counts As StatusCounts
Dim code As Long = git_status_foreach(repo, AddressOf StatusCallbacks.OnStatus, VarPtr(counts))
Debug.Print counts.Files & " files, of which " & counts.Untracked & " are not tracked"
```

See [**git_status_foreach**](../git2_status#git_status_foreach) and [**git_status_cb**](../git2_status#git_status_cb).

### With options

**git_status_foreach_ext** takes options, which choose the files to report and the comparisons to make. **git_status_options_init** sets **flags** to 0, which reports neither the files that are not tracked nor the ignored ones. **GIT_STATUS_OPT_DEFAULTS** reports both, as **git_status_foreach** does.

```tb check_build projname=libgit2tb-samples-status
Dim opts As git_status_options
git_status_options_init opts, GIT_STATUS_OPTIONS_VERSION
' The files that are not tracked, also those inside a folder that is not tracked.
opts.flags = GIT_STATUS_OPT_INCLUDE_UNTRACKED Or GIT_STATUS_OPT_RECURSE_UNTRACKED_DIRS
' The files renamed in the index.
opts.flags = opts.flags Or GIT_STATUS_OPT_RENAMES_HEAD_TO_INDEX

Dim counts As StatusCounts
Dim code As Long = git_status_foreach_ext(repo, opts, AddressOf StatusCallbacks.OnStatus, VarPtr(counts))
```

See [**git_status_foreach_ext**](../git2_status#git_status_foreach_ext), [**git_status_options**](../git2_status#git_status_options) and [**git_status_opt_t**](../git2_status#git_status_opt_t).

## A list of the statuses

**git_status_list_new** gives the statuses as a list, which the program reads one entry at a time, with no callback. **git_status_byindex** returns the address of an entry, a [**git_status_entry**](../git2_status#git_status_entry): its **status** flags, and **head_to_index** and **index_to_workdir**, the addresses of the [**git_diff_delta**](../git2_diff#git_diff_delta) of each comparison, or 0 when that comparison has no entry for the file.

```tb check_build projname=libgit2tb-samples-status
Dim opts As git_status_options
git_status_options_init opts, GIT_STATUS_OPTIONS_VERSION
opts.flags = GIT_STATUS_OPT_DEFAULTS
Dim statuses As git_status_list
Dim code As Long = git_status_list_new(statuses, repo, opts)

Dim count As LongPtr = git_status_list_entrycount(statuses)
Dim i As LongPtr
For i = 0 To count - 1
    Dim entry As git_status_entry = CType(Of git_status_entry)(git_status_byindex(statuses, i))
    If (entry.status And GIT_STATUS_WT_MODIFIED) <> 0 Then
        Debug.Print "modified: " & FromUtf8(CType(Of git_diff_delta)(entry.index_to_workdir).new_file.path)
    End If
Next
git_status_list_free statuses    ' the entries belong to the list
```

See [**git_status_list_new**](../git2_status#git_status_list_new), [**git_status_list_entrycount**](../git2_status#git_status_list_entrycount) and [**git_status_byindex**](../git2_status#git_status_byindex).

## See Also

- [git2_status](../git2_status) module
- [git2_diff](../git2_diff) module
- [libgit2tB Samples](.) -- the other subjects
