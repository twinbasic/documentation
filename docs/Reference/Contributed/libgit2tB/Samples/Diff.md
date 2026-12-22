---
title: Diff
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Diff
has_toc: false
libgit2_attribution: true
---

# Diff
{: .no_toc }

Comparing trees, the index and the working folder, and reading the differences file by file, hunk by hunk and line by line.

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

## The index and the working folder

How the working folder differs from the index, as `git diff` shows it:

```tb check_build projname=libgit2tb-samples-diff
Dim diff As git_diff
Dim code As Long = git_diff_index_to_workdir(diff, repo, 0, ByVal vbNullPtr)
' ...
git_diff_free diff
```

0 in place of the index uses the repository's own index, and `ByVal vbNullPtr` in place of the options makes the diff with libgit2's defaults. See [**git_diff_index_to_workdir**](../git2_diff#git_diff_index_to_workdir).

## HEAD and the index

How the index differs from the tree of HEAD, as `git diff --cached` shows it:

```tb check_build projname=libgit2tb-samples-diff
Dim obj As git_object
Dim spec() As Byte = Utf8("HEAD^{tree}")
Dim code As Long = git_revparse_single_(obj, repo, VarPtr(spec(0)))

Dim tree As git_tree
code = git_tree_lookup(tree, repo, ByVal git_object_id(obj))

Dim diff As git_diff
code = git_diff_tree_to_index(diff, repo, tree, 0, ByVal vbNullPtr)
' ...
git_diff_free diff
git_tree_free tree
git_object_free obj
```

C's **git_revparse_single** is **git_revparse_single_** in the package. **git_object_id** returns the address of the object's id, which `ByVal` passes on to **git_tree_lookup**. See [**git_revparse_single_**](../git2_revparse#git_revparse_single_), [**git_tree_lookup**](../git2_tree#git_tree_lookup) and [**git_diff_tree_to_index**](../git2_diff#git_diff_tree_to_index).

## HEAD and the working folder

How the working folder differs from the tree of HEAD, as `git diff HEAD` shows it:

```tb check_build projname=libgit2tb-samples-diff
Dim obj As git_object
Dim spec() As Byte = Utf8("HEAD^{tree}")
Dim code As Long = git_revparse_single_(obj, repo, VarPtr(spec(0)))

Dim tree As git_tree
code = git_tree_lookup(tree, repo, ByVal git_object_id(obj))

Dim diff As git_diff
code = git_diff_tree_to_workdir_with_index(diff, repo, tree, ByVal vbNullPtr)
' ...
git_diff_free diff
git_tree_free tree
git_object_free obj
```

**git_diff_tree_to_workdir_with_index** uses the index as well, as git does. [**git_diff_tree_to_workdir**](../git2_diff#git_diff_tree_to_workdir) compares the tree with the files alone. See [**git_diff_tree_to_workdir_with_index**](../git2_diff#git_diff_tree_to_workdir_with_index).

## A commit and its parent

The changes that a commit made, as `git show` shows them:

```tb check_build projname=libgit2tb-samples-diff
' Any text that names a commit, such as a branch, a tag or HEAD~2.
Dim obj As git_object
Dim spec() As Byte = Utf8("HEAD")
Dim code As Long = git_revparse_single_(obj, repo, VarPtr(spec(0)))

Dim commit As git_commit
code = git_commit_lookup(commit, repo, ByVal git_object_id(obj))

Dim parent As git_commit
code = git_commit_parent(parent, commit, 0)

Dim commitTree As git_tree, parentTree As git_tree
code = git_commit_tree(commitTree, commit)
code = git_commit_tree(parentTree, parent)

Dim diff As git_diff
code = git_diff_tree_to_tree(diff, repo, parentTree, commitTree, ByVal vbNullPtr)
' ...
git_diff_free diff
git_tree_free parentTree
git_tree_free commitTree
git_commit_free parent
git_commit_free commit
git_object_free obj
```

See [**git_commit_lookup**](../git2_commit#git_commit_lookup), [**git_commit_parent**](../git2_commit#git_commit_parent), [**git_commit_tree**](../git2_commit#git_commit_tree) and [**git_diff_tree_to_tree**](../git2_diff#git_diff_tree_to_tree).

## Finding renames and copies

**git_diff_find_similar** changes the deltas of a diff to show the files that were renamed or copied. **GIT_DIFF_FIND_FOR_UNTRACKED** looks for them among the files that are not tracked, which a diff holds only when it is made with **GIT_DIFF_INCLUDE_UNTRACKED**:

```tb check_build projname=libgit2tb-samples-diff
' The changes of the working folder, with the files that are not tracked.
Dim diffOpts As git_diff_options
git_diff_options_init diffOpts, GIT_DIFF_OPTIONS_VERSION
diffOpts.flags = GIT_DIFF_INCLUDE_UNTRACKED
Dim diff As git_diff
Dim code As Long = git_diff_index_to_workdir(diff, repo, 0, diffOpts)

Dim opts As git_diff_find_options
git_diff_find_options_init opts, GIT_DIFF_FIND_OPTIONS_VERSION
opts.flags = GIT_DIFF_FIND_RENAMES Or GIT_DIFF_FIND_COPIES Or GIT_DIFF_FIND_FOR_UNTRACKED
code = git_diff_find_similar(diff, opts)
' ...
git_diff_free diff
```

See [**git_diff_find_similar**](../git2_diff#git_diff_find_similar), [**git_diff_find_options**](../git2_diff#git_diff_find_options) and [**git_diff_find_t**](../git2_diff#git_diff_find_t).

## Going through the changes

**git_diff_foreach** takes four callbacks, in this order: one for each file of a diff, one for a file of binary content, one for each hunk --- a group of changed lines with the lines around them --- and one for each line. `vbNullPtr` in place of a callback leaves it out. Each receives the *payload* the program gave, here the address of counters of its own.

The content of a line is **content_len** bytes at the address **content**, with no zero byte after them, so the line callback copies exactly that many:

```tb check_build projname=libgit2tb-samples-diff slot=file
Module DiffCallbacks
    Public Type DiffCounts
        Files As Long
        Hunks As Long
        Lines As Long
    End Type

    ' A git_diff_file_cb.
    Public Function OnFile CDecl(ByRef delta As git_diff_delta, ByVal progress As Single, ByVal payload As LongPtr) As Long
        On Error Resume Next
        CType(Of DiffCounts)(payload).Files += 1
        Debug.Print FromUtf8(delta.old_file.path) & " -> " & FromUtf8(delta.new_file.path)
        Return 0
    End Function

    ' A git_diff_hunk_cb.
    Public Function OnHunk CDecl(ByRef delta As git_diff_delta, ByRef hunk As git_diff_hunk, ByVal payload As LongPtr) As Long
        On Error Resume Next
        CType(Of DiffCounts)(payload).Hunks += 1
        Debug.Print "@@ -" & hunk.old_start & "," & hunk.old_lines & " +" & hunk.new_start & "," & hunk.new_lines & " @@"
        Return 0
    End Function

    ' A git_diff_line_cb.
    Public Function OnLine CDecl(ByRef delta As git_diff_delta, ByRef hunk As git_diff_hunk, ByRef line As git_diff_line, ByVal payload As LongPtr) As Long
        On Error Resume Next
        CType(Of DiffCounts)(payload).Lines += 1
        Dim content As String
        Dim n As Long = CLng(line.content_len)
        If n > 0 Then
            Dim b() As Byte
            ReDim b(0 To n - 1)
            vbaCopyBytes n, VarPtr(b(0)), line.content
            content = StrConv(b, vbFromUTF8)
        End If
        ' The line ends with its own line break, which Debug.Print adds again.
        If Right$(content, 1) = vbLf Then content = Left$(content, Len(content) - 1)
        Debug.Print Chr$(line.origin) & content    ' origin: "+", "-" or " "
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-diff
' The changes of the working folder, as above.
Dim diff As git_diff
Dim code As Long = git_diff_index_to_workdir(diff, repo, 0, ByVal vbNullPtr)

Dim counts As DiffCounts
code = git_diff_foreach(diff, AddressOf DiffCallbacks.OnFile, vbNullPtr, AddressOf DiffCallbacks.OnHunk, _
                        AddressOf DiffCallbacks.OnLine, VarPtr(counts))
Debug.Print counts.Files & " files, " & counts.Hunks & " hunks, " & counts.Lines & " lines"
git_diff_free diff
```

See [**git_diff_foreach**](../git2_diff#git_diff_foreach), [**git_diff_file_cb**](../git2_diff#git_diff_file_cb), [**git_diff_hunk_cb**](../git2_diff#git_diff_hunk_cb), [**git_diff_line_cb**](../git2_diff#git_diff_line_cb) and [**git_diff_line**](../git2_diff#git_diff_line).

## A patch

A patch holds the changes of one file of a diff as text. **git_patch_from_diff** makes the patch of the file at a position of the diff, counted from 0. It gives 0 in place of a patch for a file that the diff's options leave out, such as one that has not changed. The patch of a file whose content is binary has no hunks.

```tb check_build projname=libgit2tb-samples-diff
' The changes of the working folder, as above.
Dim diff As git_diff
Dim code As Long = git_diff_index_to_workdir(diff, repo, 0, ByVal vbNullPtr)

Dim patch As git_patch
code = git_patch_from_diff(patch, diff, 0)    ' the first file of the diff
If patch <> 0 Then
    Dim buf As git_buf
    code = git_patch_to_buf(buf, patch)
    Debug.Print FromUtf8(buf.ptr)
    git_buf_dispose buf
    git_patch_free patch
End If
git_diff_free diff
```

See [**git_patch_from_diff**](../git2_patch#git_patch_from_diff) and [**git_patch_to_buf**](../git2_patch#git_patch_to_buf).

## See Also

- [git2_diff](../git2_diff) module
- [git2_patch](../git2_patch) module
- [git2_revparse](../git2_revparse) module
- [git2_commit](../git2_commit) module
- [git2_tree](../git2_tree) module
- [libgit2tB Samples](.) -- the other subjects
