---
title: Revwalk
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Revwalk
has_toc: false
libgit2_attribution: true
---

# Revwalk
{: .no_toc }

Going through the history of commits with a revision walker, a **git_revwalk**.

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

## A range of commits

A range is written as git writes it, `<commit>..<commit>`: the walker returns the commits that the second commit can reach and the first cannot. Here they are the commits after `HEAD~20`, up to HEAD.

```tb check_build projname=libgit2tb-samples-revwalk
Dim walker As git_revwalk
Dim code As Long = git_revwalk_new(walker, repo)
Dim range() As Byte = Utf8("HEAD~20..HEAD")
code = git_revwalk_push_range(walker, VarPtr(range(0)))

Dim id As git_oid
Do While git_revwalk_next(id, walker) = 0
    Debug.Print FromUtf8(git_oid_tostr_s(id))
Loop
git_revwalk_free walker
```

**git_revwalk_next** returns 0 for each commit, and **GIT_ITEROVER** after the last one. See [**git_revwalk_new**](../git2_revwalk#git_revwalk_new), [**git_revwalk_push_range**](../git2_revwalk#git_revwalk_push_range), [**git_revwalk_next**](../git2_revwalk#git_revwalk_next) and [**git_oid_tostr_s**](../git2_oid#git_oid_tostr_s).

## Pushing and hiding

Pushing a commit makes the walker start from it. Hiding a commit makes the walker stop there: it returns neither that commit nor any of its ancestors. A glob such as `tags/*` names the references that match it under `refs/`.

```tb check_build projname=libgit2tb-samples-revwalk
Dim walker As git_revwalk
Dim code As Long = git_revwalk_new(walker, repo)

' Pushing marks the commits to start from.
code = git_revwalk_push_head(walker)
Dim refname() As Byte = Utf8("HEAD")
code = git_revwalk_push_ref(walker, VarPtr(refname(0)))
Dim tags() As Byte = Utf8("tags/*")
code = git_revwalk_push_glob(walker, VarPtr(tags(0)))

' Hiding marks the commits to stop at.
Dim id As git_oid
Dim branch() As Byte = Utf8("refs/heads/main")
code = git_reference_name_to_id(id, repo, VarPtr(branch(0)))
code = git_revwalk_hide(walker, id)
Dim oldTags() As Byte = Utf8("tags/v0.*")
code = git_revwalk_hide_glob(walker, VarPtr(oldTags(0)))
' ...
git_revwalk_free walker
```

See [**git_revwalk_push_head**](../git2_revwalk#git_revwalk_push_head), [**git_revwalk_push_ref**](../git2_revwalk#git_revwalk_push_ref), [**git_revwalk_push_glob**](../git2_revwalk#git_revwalk_push_glob), [**git_revwalk_hide**](../git2_revwalk#git_revwalk_hide), [**git_revwalk_hide_glob**](../git2_revwalk#git_revwalk_hide_glob) and [**git_reference_name_to_id**](../git2_refs#git_reference_name_to_id).

## With options

```tb check_build projname=libgit2tb-samples-revwalk
Dim walker As git_revwalk
Dim code As Long = git_revwalk_new(walker, repo)

' The order of the commits: by time, the oldest first.
code = git_revwalk_sorting(walker, GIT_SORT_TIME Or GIT_SORT_REVERSE)

' Only the first parent of each commit.
code = git_revwalk_simplify_first_parent(walker)

' ...then push and hide commits, and call git_revwalk_next, as above.
git_revwalk_free walker
```

See [**git_revwalk_sorting**](../git2_revwalk#git_revwalk_sorting), [**git_sort_t**](../git2_revwalk#git_sort_t) and [**git_revwalk_simplify_first_parent**](../git2_revwalk#git_revwalk_simplify_first_parent).

## See Also

- [git2_revwalk](../git2_revwalk) module
- [git2_oid](../git2_oid) module
- [git2_refs](../git2_refs) module
- [libgit2tB Samples](.) -- the other subjects
