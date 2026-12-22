---
title: Commits
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Commits
has_toc: false
libgit2_attribution: true
---

# Commits
{: .no_toc }

Reading and creating commits with libgit2.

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

## Looking up a commit

A commit is looked up by its id, here made from its 40 hexadecimal digits:

```tb check_build projname=libgit2tb-samples-commits
Dim id As git_oid
Dim sha() As Byte = Utf8("4a202b346bb0fb0db7eff3cffeb3c70babbd2045")
git_oid_fromstr id, VarPtr(sha(0))

Dim commit As git_commit
Dim code As Long = git_commit_lookup(commit, repo, id)
' ...
git_commit_free commit
```

See [**git_commit_lookup**](../git2_commit#git_commit_lookup) and [**git_oid_fromstr**](../git2_oid#git_oid_fromstr).

## Properties

A commit holds its message, its author and its committer, the time of each, and the id of its tree. A function that returns text or a structure returns its address, which `FromUtf8` and `CType(Of` *type* `)` read. The text and the structures belong to the commit, so the program reads them before it frees the commit.

```tb check_build projname=libgit2tb-samples-commits
Dim commit As git_commit    ' looked up as above

Dim id As git_oid = CType(Of git_oid)(git_commit_id(commit))
Dim encoding As String = FromUtf8(git_commit_message_encoding(commit))   ' "" when the commit names none
Dim message As String = FromUtf8(git_commit_message(commit))
Dim summary As String = FromUtf8(git_commit_summary(commit))
Dim commitTime As git_time_t = git_commit_time(commit)
Dim offsetInMinutes As Long = git_commit_time_offset(commit)
Dim committer As git_signature = CType(Of git_signature)(git_commit_committer(commit))
Dim author As git_signature = CType(Of git_signature)(git_commit_author(commit))
Dim header As String = FromUtf8(git_commit_raw_header(commit))
Dim treeId As git_oid = CType(Of git_oid)(git_commit_tree_id(commit))

Debug.Print FromUtf8(author.name) & " <" & FromUtf8(author.email) & ">"
Debug.Print DateAdd("s", commitTime + offsetInMinutes * 60, #1/1/1970#)   ' the committer's local time
```

The message is in the encoding that **git_commit_message_encoding** names, and in UTF-8 when it names none. **git_commit_summary** is the first paragraph of the message, on one line. **git_commit_time** is the time of the commit, in seconds since 1 January 1970 UTC, and **git_commit_time_offset** is the committer's time zone, in minutes from UTC. The **name** and **email** of a [**git_signature**](../git2_types#git_signature) are addresses of UTF-8 text, and its **when** holds the time of the signature.

See [**git_commit_id**](../git2_commit#git_commit_id), [**git_commit_message_encoding**](../git2_commit#git_commit_message_encoding), [**git_commit_message**](../git2_commit#git_commit_message), [**git_commit_summary**](../git2_commit#git_commit_summary), [**git_commit_time**](../git2_commit#git_commit_time), [**git_commit_time_offset**](../git2_commit#git_commit_time_offset), [**git_commit_committer**](../git2_commit#git_commit_committer), [**git_commit_author**](../git2_commit#git_commit_author), [**git_commit_raw_header**](../git2_commit#git_commit_raw_header) and [**git_commit_tree_id**](../git2_commit#git_commit_tree_id).

## Parents

A commit has one parent, or two or more when it is a merge. The first commit of a repository has none.

```tb check_build projname=libgit2tb-samples-commits
Dim commit As git_commit    ' looked up as above
Dim parentId As git_oid
Dim parent As git_commit
Dim count As Long = git_commit_parentcount(commit)
Dim i As Long
For i = 0 To count - 1
    parentId = CType(Of git_oid)(git_commit_parent_id(commit, i))
    If git_commit_parent(parent, commit, i) = 0 Then
        ' ...
        git_commit_free parent
    End If
Next

Dim ancestor As git_commit
If git_commit_nth_gen_ancestor(ancestor, commit, 7) = 0 Then
    ' ...
    git_commit_free ancestor
End If
```

**git_commit_parent_id** gives the id of a parent without loading it, and **git_commit_parent** loads it. A call that fails leaves the variable as it was, so the program frees it only after a call that succeeds. **git_commit_nth_gen_ancestor** follows the first parent of each commit: with 7, it gives the seventh commit before this one, and returns **GIT_ENOTFOUND** when the history is shorter.

See [**git_commit_parentcount**](../git2_commit#git_commit_parentcount), [**git_commit_parent_id**](../git2_commit#git_commit_parent_id), [**git_commit_parent**](../git2_commit#git_commit_parent) and [**git_commit_nth_gen_ancestor**](../git2_commit#git_commit_nth_gen_ancestor).

## Creating a commit

**git_signature_now** makes a signature, the name and email of a person with the current time, for the author and the committer. It gives the address of a **git_signature** that libgit2 allocated: the program passes it with **ByVal**, as [Structures](../Calling#structures) says, and frees it with **git_signature_free**. [**git_signature_default**](../git2_signature#git_signature_default) makes one from the repository's settings `user.name` and `user.email`.

```tb check_build projname=libgit2tb-samples-commits
Dim sig As LongPtr    ' the address of a git_signature
Dim name() As Byte = Utf8("Jane Doe")
Dim email() As Byte = Utf8("jane@example.com")
Dim code As Long = git_signature_now(sig, VarPtr(name(0)), VarPtr(email(0)))

Dim tree As git_tree                 ' the root tree of the new commit
Dim parents(0 To 1) As git_commit    ' its two parents, looked up as above

Dim newId As git_oid
Dim updateRef() As Byte = Utf8("HEAD")
Dim encoding() As Byte = Utf8("UTF-8")
Dim message() As Byte = Utf8("Merge the changes to the parser")
code = git_commit_create(newId, repo, VarPtr(updateRef(0)), ByVal sig, ByVal sig, _
    VarPtr(encoding(0)), VarPtr(message(0)), tree, 2, parents(0))

git_signature_free ByVal sig
```

`tree` is the root tree of the new commit, such as a tree written from the index (see [The Index](The-Index)) and looked up with [**git_tree_lookup**](../git2_tree#git_tree_lookup). The parents are an array of handles, passed by its first element, `parents(0)`.

The third argument names the reference that moves to the new commit: `HEAD` moves the current branch. When that reference exists, the first parent must be the commit it points to. 0 in its place leaves every reference as it is. 0 in place of the encoding means UTF-8.

See [**git_signature_now**](../git2_signature#git_signature_now), [**git_commit_create**](../git2_commit#git_commit_create) and [**git_signature_free**](../git2_signature#git_signature_free).

## See Also

- [git2_commit](../git2_commit) module
- [git2_signature](../git2_signature) module
- [git2_oid](../git2_oid) module
- [libgit2tB Samples](.) -- the other subjects
