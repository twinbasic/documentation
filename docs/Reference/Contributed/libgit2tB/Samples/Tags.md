---
title: Tags
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Tags
has_toc: false
libgit2_attribution: true
---

# Tags
{: .no_toc }

Looking up, listing and creating tags with libgit2.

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

Git has two kinds of tag. A lightweight tag is only a reference under `refs/tags/`, which points to an object, usually a commit. An annotated tag is an object of its own, which holds the name of the tag, the object it points to, a tagger and a message; its reference under `refs/tags/` points to that tag object.

## Looking up a tag

**git_tag_lookup** finds an annotated tag by the id of its tag object:

```tb check_build projname=libgit2tb-samples-tags
Dim idText() As Byte = Utf8("4a202b346bb0fb0db7eff3cffeb3c70babbd2045")
Dim id As git_oid
git_oid_fromstr id, VarPtr(idText(0))

Dim tag As git_tag
Dim code As Long = git_tag_lookup(tag, repo, id)
' ...
git_tag_free tag
```

See [**git_tag_lookup**](../git2_tag#git_tag_lookup) and [**git_oid_fromstr**](../git2_oid#git_oid_fromstr).

## Listing tags

**git_tag_list** gives the names of every tag of the repository, without `refs/tags/` in front of them:

```tb check_build projname=libgit2tb-samples-tags
Dim tags As git_strarray
Dim code As Long = git_tag_list(tags, repo)
Dim i As LongPtr, s As LongPtr
For i = 0 To tags.count - 1
    GetMemPtr tags.strings + i * LenB(s), s
    Debug.Print FromUtf8(s)
Next
git_strarray_dispose tags
```

See [**git_tag_list**](../git2_tag#git_tag_list), [**git_strarray**](../git2_strarray#git_strarray) and [**git_strarray_dispose**](../git2_strarray#git_strarray_dispose).

### Matching a pattern

**git_tag_list_match** gives only the names that match a pattern, in which `*` stands for any text:

```tb check_build projname=libgit2tb-samples-tags
Dim tags As git_strarray
Dim pattern() As Byte = Utf8("v0.*")
Dim code As Long = git_tag_list_match(tags, VarPtr(pattern(0)), repo)
' ...
git_strarray_dispose tags
```

See [**git_tag_list_match**](../git2_tag#git_tag_list_match).

## Going through each tag

**git_tag_foreach** calls a callback for each tag. The callback receives the full name of the tag's reference, such as `refs/tags/v1.0`, and the id it points to: for an annotated tag the id of the tag object, and for a lightweight tag the id of the object it tags. Its *payload* is here the address of a structure of the program's own.

```tb check_build projname=libgit2tb-samples-tags slot=file
Module TagList
    Public Type TagData
        Count As Long
    End Type

    ' A git_tag_foreach_cb.
    Public Function OnTag CDecl(ByVal name As LongPtr, ByRef oid As git_oid, ByVal payload As LongPtr) As Long
        On Error Resume Next
        CType(Of TagData)(payload).Count += 1
        Debug.Print FromUtf8(name), FromUtf8(git_oid_tostr_s(oid))
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-tags
Dim d As TagData
Dim code As Long = git_tag_foreach(repo, AddressOf TagList.OnTag, VarPtr(d))
```

See [**git_tag_foreach**](../git2_tag#git_tag_foreach) and [**git_tag_foreach_cb**](../git2_tag#git_tag_foreach_cb).

## The properties of an annotated tag

The text and the structures that these functions return belong to the tag: the program copies them before it frees the tag.

```tb check_build projname=libgit2tb-samples-tags
Dim tag As git_tag    ' an annotated tag, from git_tag_lookup
Dim targetId As git_oid = CType(Of git_oid)(git_tag_target_id(tag))
Dim targetType As git_object_t = git_tag_target_type(tag)
Dim tagName As String = FromUtf8(git_tag_name(tag))
Dim message As String = FromUtf8(git_tag_message(tag))    ' "" when the tag has no message
Debug.Print tagName, FromUtf8(git_object_type2string(targetType)), FromUtf8(git_oid_tostr_s(targetId))

Dim taggerAddress As LongPtr = git_tag_tagger(tag)
If taggerAddress <> 0 Then    ' 0 when the tag has no tagger
    Dim tagger As git_signature = CType(Of git_signature)(taggerAddress)
    Debug.Print FromUtf8(tagger.name) & " <" & FromUtf8(tagger.email) & ">"
End If
```

See [**git_tag_target_id**](../git2_tag#git_tag_target_id), [**git_tag_target_type**](../git2_tag#git_tag_target_type), [**git_tag_name**](../git2_tag#git_tag_name), [**git_tag_tagger**](../git2_tag#git_tag_tagger), [**git_tag_message**](../git2_tag#git_tag_message) and [**git_signature**](../git2_types#git_signature).

## Creating a lightweight tag

The revision `HEAD^{commit}` is the commit that `HEAD` points to. **git_tag_create_lightweight** sets *oid* to the id of that commit.

```tb check_build projname=libgit2tb-samples-tags
Dim target As git_object
Dim spec() As Byte = Utf8("HEAD^{commit}")
Dim code As Long = git_revparse_single_(target, repo, VarPtr(spec(0)))

Dim id As git_oid
Dim name() As Byte = Utf8("v2.3.4")
code = git_tag_create_lightweight(id, repo, VarPtr(name(0)), target, 0)
git_object_free target
```

With 0 as its last argument, *force*, the function returns **GIT_EEXISTS** when a tag of that name exists; with 1 it replaces that tag. See [**git_revparse_single_**](../git2_revparse#git_revparse_single_) and [**git_tag_create_lightweight**](../git2_tag#git_tag_create_lightweight).

## Creating an annotated tag

**git_signature_now** creates the tagger's signature, with the time of the call, and gives its address. **git_tag_create** and **git_signature_free** take that address with **ByVal** in front of it. **git_tag_create** sets *oid* to the id of the new tag object.

```tb check_build projname=libgit2tb-samples-tags
Dim target As git_object
Dim spec() As Byte = Utf8("HEAD^{commit}")
Dim code As Long = git_revparse_single_(target, repo, VarPtr(spec(0)))

Dim tagger As LongPtr
Dim taggerName() As Byte = Utf8("Jane Doe")
Dim email() As Byte = Utf8("jane.doe@example.com")
code = git_signature_now(tagger, VarPtr(taggerName(0)), VarPtr(email(0)))

Dim id As git_oid
Dim name() As Byte = Utf8("v2.3.4")
Dim message() As Byte = Utf8("Release 2.3.4")
code = git_tag_create(id, repo, VarPtr(name(0)), target, ByVal tagger, VarPtr(message(0)), 0)

git_signature_free ByVal tagger
git_object_free target
```

See [**git_signature_now**](../git2_signature#git_signature_now), [**git_tag_create**](../git2_tag#git_tag_create) and [**git_signature_free**](../git2_signature#git_signature_free).

## Peeling a tag

An annotated tag can point to another tag. **git_tag_peel** follows the tag, and each tag it leads to, until it reaches an object that is not a tag:

```tb check_build projname=libgit2tb-samples-tags
Dim tag As git_tag    ' an annotated tag, from git_tag_lookup
Dim target As git_object
Dim code As Long = git_tag_peel(target, tag)
' ...
git_object_free target
```

See [**git_tag_peel**](../git2_tag#git_tag_peel).

## See Also

- [git2_tag](../git2_tag) module
- [git2_revparse](../git2_revparse) module
- [git2_signature](../git2_signature) module
- [git2_strarray](../git2_strarray) module
- [libgit2tB Samples](.) -- the other subjects
