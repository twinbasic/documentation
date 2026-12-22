---
title: Objects
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Objects
has_toc: false
libgit2_attribution: true
---

# Objects
{: .no_toc }

Object ids, looking objects up, and the kind of each object.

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

## Object ids

Git names each object by the SHA-1 hash of its content, usually written as 40 hexadecimal digits. libgit2 holds the hash itself, its 20 bytes, in a **git_oid**, and converts it to text and back:

```tb check_build projname=libgit2tb-samples-objects
' Text to an id.
Dim sha() As Byte = Utf8("4a202b346bb0fb0db7eff3cffeb3c70babbd2045")
Dim oid As git_oid
Dim code As Long = git_oid_fromstr(oid, VarPtr(sha(0)))

' An id to text, shortened to its first 9 digits and a zero byte.
Dim shortsha(0 To 9) As Byte
Debug.Print FromUtf8(git_oid_tostr(VarPtr(shortsha(0)), 10, oid))

' An id to text, all 40 digits.
Debug.Print FromUtf8(git_oid_tostr_s(oid))
```

**git_oid_tostr** writes the text into the program's own bytes, and returns their address. **git_oid_tostr_s** writes it into a buffer of libgit2's own, one for each thread, and `FromUtf8` copies it from there.

See [**git_oid_fromstr**](../git2_oid#git_oid_fromstr), [**git_oid_tostr**](../git2_oid#git_oid_tostr) and [**git_oid_tostr_s**](../git2_oid#git_oid_tostr_s).

## Looking objects up

A Git repository holds four kinds of object: commits, trees, blobs and annotated tags. Each kind has a function that looks an object up by its id, and a function that frees it:

```tb check_build projname=libgit2tb-samples-objects
' The ids, from git_oid_fromstr or from other objects.
Dim commitId As git_oid, treeId As git_oid, blobId As git_oid, tagId As git_oid
Dim code As Long

Dim commit As git_commit
code = git_commit_lookup(commit, repo, commitId)

Dim tree As git_tree
code = git_tree_lookup(tree, repo, treeId)

Dim blob As git_blob
code = git_blob_lookup(blob, repo, blobId)

Dim tag As git_tag
code = git_tag_lookup(tag, repo, tagId)

' ...
git_commit_free commit
git_tree_free tree
git_blob_free blob
git_tag_free tag
```

See [**git_commit_lookup**](../git2_commit#git_commit_lookup), [**git_tree_lookup**](../git2_tree#git_tree_lookup), [**git_blob_lookup**](../git2_blob#git_blob_lookup) and [**git_tag_lookup**](../git2_tag#git_tag_lookup).

## Objects of any kind

A **git_object** is an object of any of the four kinds. **git_object_lookup** looks up an object whose kind the program does not know, and **git_object_type** gives the kind, a **git_object_t** value. C casts the pointer of a **git_object** that is a commit to a `git_commit *`. In twinBASIC both handles are a **LongPtr**, so the program assigns the one to the other:

```tb check_build projname=libgit2tb-samples-objects
Dim oid As git_oid   ' the id of an object
Dim obj As git_object
Dim code As Long = git_object_lookup(obj, repo, oid, GIT_OBJECT_ANY)
If code = 0 Then
    Debug.Print FromUtf8(git_object_type2string(git_object_type(obj)))   ' "commit", "tree", "blob" or "tag"
    If git_object_type(obj) = GIT_OBJECT_COMMIT Then
        Dim commit As git_commit = obj
        Debug.Print FromUtf8(git_commit_summary(commit))
    End If
    git_object_free obj   ' the commit is the same object, so it is not freed again
End If
```

In the same way, a **git_commit**, **git_tree**, **git_blob** or **git_tag** is passed to the functions of [git2_object](../git2_object) that take a **git_object**.

See [**git_object_lookup**](../git2_object#git_object_lookup), [**git_object_type**](../git2_object#git_object_type), [**git_object_t**](../git2_types#git_object_t) and [**git_object_type2string**](../git2_object#git_object_type2string).

## See Also

- [git2_oid](../git2_oid) module
- [git2_object](../git2_object) module
- [git2_commit](../git2_commit) module
- [git2_tree](../git2_tree) module
- [git2_blob](../git2_blob) module
- [git2_tag](../git2_tag) module
- [libgit2tB Samples](.) -- the other subjects
