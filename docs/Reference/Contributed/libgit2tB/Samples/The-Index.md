---
title: The Index
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/The-Index
has_toc: false
libgit2_attribution: true
---

# The Index
{: .no_toc }

Loading the index of a repository, reading its entries and conflicts, and adding and removing files with libgit2.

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

The index is the list of files that the next commit is made from: the path of each file, the id of its contents, and the size and times that the file had when it was added. A path in the index is relative to the working folder, with `/` between its folders.

## Loading the index

Each repository has an index, and an index file can also be opened by its path:

```tb check_build projname=libgit2tb-samples-index-file
' The index of the repository.
Dim idx As git_index
Dim code As Long = git_repository_index(idx, repo)

' An index file, opened by its path.
Dim fileIdx As git_index
Dim path() As Byte = Utf8("C:\Projects\MyApp\.git\index")
code = git_index_open(fileIdx, VarPtr(path(0)))
' ...
git_index_free fileIdx
git_index_free idx
```

An index opened by its path has no repository behind it, so the functions that read the files of a working folder, such as **git_index_add_bypath**, fail with it. Each index is freed with **git_index_free**. See [**git_repository_index**](../git2_repository#git_repository_index), [**git_index_open**](../git2_index#git_index_open) and [**git_index_free**](../git2_index#git_index_free).

## Creating an index in memory

An index in memory has no file, so it cannot be written to disk. It can be used to create trees.

```tb check_build projname=libgit2tb-samples-index-file
Dim idx As git_index
Dim code As Long = git_index_new(idx)
' ...
git_index_free idx
```

See [**git_index_new**](../git2_index#git_index_new).

## Reading and writing the file

```tb check_build projname=libgit2tb-samples-index-file
Dim idx As git_index
git_repository_index idx, repo

' Make the index in memory match the file on disk.
Dim code As Long = git_index_read(idx, 1)

' Write the index in memory to the file on disk.
code = git_index_write(idx)
git_index_free idx
```

With 1 as *force*, **git_index_read** reads the file even if it has not changed, and discards the changes made in memory. With 0 it reads the file only if the file has changed since it was last read. See [**git_index_read**](../git2_index#git_index_read) and [**git_index_write**](../git2_index#git_index_write).

## Trees

Each of these works on a whole tree, with its subfolders: **git_index_read_tree** replaces the entries of the root folder and those of every folder below it. The revision `HEAD~^{tree}` is the tree of the commit before `HEAD`.

```tb check_build projname=libgit2tb-samples-index-file
Dim idx As git_index
git_repository_index idx, repo

' Replace the entries of the index with those of a tree.
Dim tree As git_tree
Dim spec() As Byte = Utf8("HEAD~^{tree}")
Dim code As Long = git_revparse_single_(tree, repo, VarPtr(spec(0)))
code = git_index_read_tree(idx, tree)
git_tree_free tree

' Write the entries of the index to the object database, as a tree.
Dim newTreeId As git_oid
code = git_index_write_tree(newTreeId, idx)

' An index in memory can write its tree to any repository.
Dim memIdx As git_index
git_index_new memIdx
' ...entries added to memIdx...
Dim otherRepo As git_repository
Dim otherPath() As Byte = Utf8("C:\Projects\Other")
code = git_repository_open(otherRepo, VarPtr(otherPath(0)))
code = git_index_write_tree_to(newTreeId, memIdx, otherRepo)
git_repository_free otherRepo
git_index_free memIdx
git_index_free idx
```

See [**git_revparse_single_**](../git2_revparse#git_revparse_single_), [**git_index_read_tree**](../git2_index#git_index_read_tree), [**git_index_write_tree**](../git2_index#git_index_write_tree) and [**git_index_write_tree_to**](../git2_index#git_index_write_tree_to).

## Entries

An entry is read by its position or by its path. Each function returns the address of a **git_index_entry**, which `CType(Of git_index_entry)` reads, or 0 when there is no such entry. The entry belongs to the index, and the program does not free it.

```tb check_build projname=libgit2tb-samples-index-file
Dim idx As git_index
git_repository_index idx, repo

' By position
Dim count As LongPtr = git_index_entrycount(idx)
Dim i As LongPtr
Dim entry As git_index_entry
For i = 0 To count - 1
    entry = CType(Of git_index_entry)(git_index_get_byindex(idx, i))
    Debug.Print FromUtf8(entry.path)
Next

' By path
Dim path() As Byte = Utf8("src/MainModule.twin")
Dim address As LongPtr = git_index_get_bypath(idx, VarPtr(path(0)), GIT_INDEX_STAGE_NORMAL)
If address <> 0 Then
    entry = CType(Of git_index_entry)(address)
    Debug.Print FromUtf8(git_oid_tostr_s(entry.id))
End If
git_index_free idx
```

See [**git_index_entrycount**](../git2_index#git_index_entrycount), [**git_index_get_byindex**](../git2_index#git_index_get_byindex), [**git_index_get_bypath**](../git2_index#git_index_get_bypath), [**git_index_entry**](../git2_index#git_index_entry) and [**git_index_stage_t**](../git2_index#git_index_stage_t).

## Conflicts

After a merge that has conflicts, the index holds up to three entries for each file in conflict: the common ancestor's, ours and theirs. An entry the file does not have, such as the ancestor's of a file that both sides added, is 0.

The index must not change while an iterator goes through its conflicts. So this sample keeps the paths, and marks each conflict as resolved once it has freed the iterator.

```tb check_build projname=libgit2tb-samples-index-file
Dim idx As git_index
git_repository_index idx, repo

If git_index_has_conflicts(idx) <> 0 Then
    ' The conflict of a file whose path is known.
    Dim ancestor As LongPtr, ours As LongPtr, theirs As LongPtr
    Dim path() As Byte = Utf8("src/Form1.twin")
    Dim code As Long = git_index_conflict_get(ancestor, ours, theirs, idx, VarPtr(path(0)))

    ' Each conflict in turn, up to GIT_ITEROVER.
    Dim paths As New Collection
    Dim side As LongPtr
    Dim iter As git_index_conflict_iterator
    code = git_index_conflict_iterator_new(iter, idx)
    Do While git_index_conflict_next(ancestor, ours, theirs, iter) = 0
        side = ours
        If side = 0 Then side = theirs    ' a file that our side deleted
        paths.Add FromUtf8(CType(Of git_index_entry)(side).path)
    Loop
    git_index_conflict_iterator_free iter

    ' Mark each conflict as resolved.
    Dim p As Variant
    For Each p In paths
        Dim conflictPath() As Byte = Utf8(p)
        code = git_index_conflict_remove(idx, VarPtr(conflictPath(0)))
    Next
End If
git_index_free idx
```

See [**git_index_has_conflicts**](../git2_index#git_index_has_conflicts), [**git_index_conflict_get**](../git2_index#git_index_conflict_get), [**git_index_conflict_iterator_new**](../git2_index#git_index_conflict_iterator_new), [**git_index_conflict_next**](../git2_index#git_index_conflict_next), [**git_index_conflict_iterator_free**](../git2_index#git_index_conflict_iterator_free) and [**git_index_conflict_remove**](../git2_index#git_index_conflict_remove).

## Adding and removing files

**git_index_add_bypath** adds one file of the working folder, or updates its entry, even when the repository's ignore rules leave it out. **git_index_remove_bypath** removes its entry.

```tb check_build projname=libgit2tb-samples-index-file
Dim idx As git_index
git_repository_index idx, repo

Dim path() As Byte = Utf8("src/MainModule.twin")
Dim code As Long = git_index_add_bypath(idx, VarPtr(path(0)))
' ...or:
code = git_index_remove_bypath(idx, VarPtr(path(0)))
git_index_free idx
```

See [**git_index_add_bypath**](../git2_index#git_index_add_bypath) and [**git_index_remove_bypath**](../git2_index#git_index_remove_bypath).

### The files that match patterns

Three functions take a list of patterns, a **git_strarray**, and call a callback for each path that matches one, before they change its entry. The callback's result decides: 0 goes on with the path, a number above 0 leaves the path out, and a number below 0 stops the function, which returns that number.

```tb check_build projname=libgit2tb-samples-index-file slot=file
Module IndexMatch
    Public Type MatchData
        Count As Long
    End Type

    ' A git_index_matched_path_cb.
    Public Function OnMatch CDecl(ByVal path As LongPtr, ByVal matched_pathspec As LongPtr, ByVal payload As LongPtr) As Long
        On Error Resume Next
        CType(Of MatchData)(payload).Count += 1
        Return 0
    End Function
End Module
```

The program builds the **git_strarray** itself: **strings** is the address of an array of addresses, one for each pattern in UTF-8. The structure belongs to the program, so it is not given to **git_strarray_dispose**.

```tb check_build projname=libgit2tb-samples-index-file
Dim idx As git_index
git_repository_index idx, repo

Dim pattern1() As Byte = Utf8("src/*")
Dim pattern2() As Byte = Utf8("test/*")
Dim addresses(0 To 1) As LongPtr
addresses(0) = VarPtr(pattern1(0))
addresses(1) = VarPtr(pattern2(0))
Dim patterns As git_strarray
patterns.strings = VarPtr(addresses(0))
patterns.count = 2

Dim d As MatchData
' Add the files that match, except those the ignore rules leave out...
Dim code As Long = git_index_add_all(idx, patterns, GIT_INDEX_ADD_DEFAULT, AddressOf IndexMatch.OnMatch, VarPtr(d))
' ...or remove their entries.
code = git_index_remove_all(idx, patterns, AddressOf IndexMatch.OnMatch, VarPtr(d))

' Update the entries that match to the files of the working folder, as "git add -u" does.
code = git_index_update_all(idx, patterns, AddressOf IndexMatch.OnMatch, VarPtr(d))
git_index_free idx
```

**git_index_update_all** adds no file: it updates the entries of the files that changed, and removes the entries of the files that no longer exist. The changes are in memory until **git_index_write** writes them to the file. See [**git_index_add_all**](../git2_index#git_index_add_all), [**git_index_remove_all**](../git2_index#git_index_remove_all), [**git_index_update_all**](../git2_index#git_index_update_all), [**git_index_matched_path_cb**](../git2_index#git_index_matched_path_cb) and [**git_index_add_option_t**](../git2_index#git_index_add_option_t).

## See Also

- [git2_index](../git2_index) module
- [git2_repository](../git2_repository) module
- [git2_revparse](../git2_revparse) module
- [git2_strarray](../git2_strarray) module
- [libgit2tB Samples](.) -- the other subjects
