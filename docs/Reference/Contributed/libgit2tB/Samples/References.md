---
title: References
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/References
has_toc: false
libgit2_attribution: true
---

# References
{: .no_toc }

Looking up, listing and creating references with libgit2.

The samples use `Utf8` and `FromUtf8` from [Strings](../Calling#strings), and `repo`, a repository opened as [Repositories](Repositories#open) shows.

A reference is a name that points to an object, usually a commit: a branch such as `refs/heads/main`, a tag, or `HEAD`. A direct reference holds the id of the object, and a symbolic reference holds the name of another reference.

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

## Looking up a reference

By its full name:

```tb check_build projname=libgit2tb-samples-references
Dim ref As git_reference
Dim name() As Byte = Utf8("refs/heads/main")
Dim code As Long = git_reference_lookup(ref, repo, VarPtr(name(0)))
' ...
git_reference_free ref
```

See [**git_reference_lookup**](../git2_refs#git_reference_lookup).

### By its short name

**git_reference_dwim** finds the reference that Git finds for a short name, by Git's rules of precedence: `main` finds the branch `refs/heads/main`, unless there is also a tag `main`, which comes first.

```tb check_build projname=libgit2tb-samples-references
Dim ref As git_reference
Dim shorthand() As Byte = Utf8("main")
Dim code As Long = git_reference_dwim(ref, repo, VarPtr(shorthand(0)))
Debug.Print FromUtf8(git_reference_name(ref))    ' refs/heads/main
git_reference_free ref
```

See [**git_reference_dwim**](../git2_refs#git_reference_dwim) and [**git_reference_name**](../git2_refs#git_reference_name).

### The object it points to

**git_reference_name_to_id** follows symbolic references to the end, and gives the id of the object there. `HEAD` points to the current branch, which points to a commit: this gives the id of that commit.

```tb check_build projname=libgit2tb-samples-references
Dim id As git_oid
Dim name() As Byte = Utf8("HEAD")
Dim code As Long = git_reference_name_to_id(id, repo, VarPtr(name(0)))
Debug.Print FromUtf8(git_oid_tostr_s(id))
```

See [**git_reference_name_to_id**](../git2_refs#git_reference_name_to_id) and [**git_oid_tostr_s**](../git2_oid#git_oid_tostr_s).

## Listing the references

**git_reference_list** fills a **git_strarray** with the full name of each reference. [Buffers and lists](../Calling#buffers-and-lists) says how its names are read.

```tb check_build projname=libgit2tb-samples-references
Dim refs As git_strarray
Dim code As Long = git_reference_list(refs, repo)
Dim i As LongPtr, s As LongPtr
For i = 0 To refs.count - 1
    GetMemPtr refs.strings + i * LenB(s), s    ' the address of the name
    Debug.Print FromUtf8(s)
Next
git_strarray_dispose refs
```

See [**git_reference_list**](../git2_refs#git_reference_list), [**git_strarray**](../git2_strarray#git_strarray) and [**git_strarray_dispose**](../git2_strarray#git_strarray_dispose).

## A callback for each reference

**git_reference_foreach** calls a callback with each reference. The callback frees each reference it receives. Its *payload* is the address of data of the program's own, here a count.

```tb check_build projname=libgit2tb-samples-references slot=file
Module EachReference
    Public Type ReferenceData
        Count As Long
    End Type

    ' A git_reference_foreach_cb.
    Public Function OnReference CDecl(ByVal reference As git_reference, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Debug.Print FromUtf8(git_reference_name(reference))
        CType(Of ReferenceData)(payload).Count += 1
        git_reference_free reference
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-references
Dim d As ReferenceData
Dim code As Long = git_reference_foreach(repo, AddressOf EachReference.OnReference, VarPtr(d))
Debug.Print d.Count & " references"
```

See [**git_reference_foreach**](../git2_refs#git_reference_foreach) and [**git_reference_foreach_cb**](../git2_refs#git_reference_foreach_cb).

### Each name

**git_reference_foreach_name** calls a callback with the full name of each reference, and creates no **git_reference**:

```tb check_build projname=libgit2tb-samples-references slot=file
Module EachName
    ' A git_reference_foreach_name_cb.
    Public Function OnName CDecl(ByVal name As LongPtr, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Debug.Print FromUtf8(name)
        CType(Of ReferenceData)(payload).Count += 1
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-references
Dim d As ReferenceData
Dim code As Long = git_reference_foreach_name(repo, AddressOf EachName.OnName, VarPtr(d))
```

See [**git_reference_foreach_name**](../git2_refs#git_reference_foreach_name) and [**git_reference_foreach_name_cb**](../git2_refs#git_reference_foreach_name_cb).

### Each name that matches a pattern

**git_reference_foreach_glob** calls the same kind of callback, only with the names that match a pattern. In the pattern, `*` stands for any text and `?` for any one character.

```tb check_build projname=libgit2tb-samples-references
Dim d As ReferenceData
Dim glob() As Byte = Utf8("refs/remotes/*")
Dim code As Long = git_reference_foreach_glob(repo, VarPtr(glob(0)), AddressOf EachName.OnName, VarPtr(d))
```

See [**git_reference_foreach_glob**](../git2_refs#git_reference_foreach_glob).

## An iterator over the references

An iterator gives the references one at a time, to a loop of the program's own. **git_reference_iterator_new** gives the address of a [**git_reference_iterator**](../git2_sys_refdb_backend#git_reference_iterator), a structure that libgit2 allocated. The program passes it with **ByVal**, as [Structures](../Calling#structures) says.

```tb check_build projname=libgit2tb-samples-references
Dim iter As LongPtr    ' the address of a git_reference_iterator
Dim code As Long = git_reference_iterator_new(iter, repo)

Dim ref As git_reference
Do
    code = git_reference_next(ref, ByVal iter)
    If code <> 0 Then Exit Do
    Debug.Print FromUtf8(git_reference_name(ref))
    git_reference_free ref
Loop
If code <> GIT_ITEROVER Then
    ' an error
End If
git_reference_iterator_free ByVal iter
```

**git_reference_next** returns **GIT_ITEROVER** after the last reference. A result other than 0 and **GIT_ITEROVER** is an error. The program frees each reference that **git_reference_next** gives.

See [**git_reference_iterator_new**](../git2_refs#git_reference_iterator_new), [**git_reference_next**](../git2_refs#git_reference_next) and [**git_reference_iterator_free**](../git2_refs#git_reference_iterator_free).

### Names that match a pattern

**git_reference_iterator_glob_new** creates an iterator over the references whose names match a pattern. **git_reference_next_name** gives only the next name, and creates no **git_reference**. The name belongs to the iterator, and `FromUtf8` copies it.

```tb check_build projname=libgit2tb-samples-references
Dim iter As LongPtr
Dim glob() As Byte = Utf8("refs/heads/*")
Dim code As Long = git_reference_iterator_glob_new(iter, repo, VarPtr(glob(0)))

Dim name As LongPtr
Do
    code = git_reference_next_name(name, ByVal iter)
    If code <> 0 Then Exit Do
    Debug.Print FromUtf8(name)
Loop
If code <> GIT_ITEROVER Then
    ' an error
End If
git_reference_iterator_free ByVal iter
```

See [**git_reference_iterator_glob_new**](../git2_refs#git_reference_iterator_glob_new) and [**git_reference_next_name**](../git2_refs#git_reference_next_name).

## Creating a reference

### A direct reference

A direct reference points to an object by its id. This creates the branch `refs/heads/direct` at the commit of `HEAD`:

```tb check_build projname=libgit2tb-samples-references
Dim id As git_oid
Dim head() As Byte = Utf8("HEAD")
Dim code As Long = git_reference_name_to_id(id, repo, VarPtr(head(0)))

Dim ref As git_reference
Dim name() As Byte = Utf8("refs/heads/direct")
code = git_reference_create(ref, repo, VarPtr(name(0)), id, 1, 0)
' ...
git_reference_free ref
```

The fifth argument, 1, replaces a reference of the same name. With 0 there, the call returns **GIT_EEXISTS** when such a reference exists. The last argument is the message of the entry in the reflog, here 0 for none.

See [**git_reference_create**](../git2_refs#git_reference_create).

### A symbolic reference

A symbolic reference points to another reference by its name, as `HEAD` points to the current branch. When the other reference moves, the symbolic reference follows it.

```tb check_build projname=libgit2tb-samples-references
Dim ref As git_reference
Dim name() As Byte = Utf8("refs/heads/symbolic")
Dim target() As Byte = Utf8("refs/heads/main")
Dim code As Long = git_reference_symbolic_create(ref, repo, VarPtr(name(0)), VarPtr(target(0)), 1, 0)
' ...
git_reference_free ref
```

See [**git_reference_symbolic_create**](../git2_refs#git_reference_symbolic_create).

## See Also

- [git2_refs](../git2_refs) module
- [git2_strarray](../git2_strarray) module
- [libgit2tB Samples](.) -- the other subjects
