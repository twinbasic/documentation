---
title: libgit2tB Samples
parent: libgit2tB Package
nav_order: 5
permalink: /tB/Packages/Contributed/libgit2tB/Samples/
has_toc: false
libgit2_attribution: true
---

# libgit2tB Samples
{: .no_toc }

Short twinBASIC programs for the common tasks of libgit2, adapted from libgit2's guide *101 Libgit2 Samples*.

Each page holds the samples of one subject. They call libgit2 by the rules of [Calling libgit2](../Calling), and use two functions of a program's own, `Utf8` and `FromUtf8`, from [Strings](../Calling#strings). Most start from `repo`, a **git_repository** the program has opened as [Repositories](Repositories#open) shows, and leave out checking each result, which a program does as [Errors](#errors) shows.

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

## Starting libgit2

libgit2 keeps a global state, which it sets up when it starts. A program starts it before any other call:

```tb check_build projname=libgit2tb-samples-index
git_libgit2_init
```

When the program ends, Windows frees what libgit2 holds, so most programs never shut it down. A program that uses libgit2 for a while and then no more can free its global state:

```tb check_build projname=libgit2tb-samples-index
git_libgit2_shutdown
```

libgit2 frees it once **git_libgit2_shutdown** has been called as many times as **git_libgit2_init**.

## Errors

A function's result says whether it failed, and libgit2 keeps the details of the last error for each thread:

```tb check_build projname=libgit2tb-samples-index
Dim path() As Byte = Utf8("C:\Projects\MyApp")
Dim code As Long = git_repository_open(repo, VarPtr(path(0)))
If code < 0 Then
    Dim e As git_error = CType(Of git_error)(git_error_last())
    Debug.Print "Error " & code & "/" & e.klass & ": " & FromUtf8(e.message)
End If
```

See [**git_error_last**](../git2_errors#git_error_last).

## Freeing

Each object that libgit2 creates for a program, in a parameter such as *out*, is freed by the program with the `_free` function of its kind once it no longer needs it. An object that a function returns by its address, such as the author of a commit, belongs to libgit2, and the program does not free it.

```tb check_build projname=libgit2tb-samples-index
Dim newRepo As git_repository
Dim path() As Byte = Utf8("C:\Projects\NewRepository")
git_repository_init newRepo, VarPtr(path(0)), 0
' ...
git_repository_free newRepo
```

## Subjects

- [Repositories](Repositories) -- creating, cloning, opening and finding a repository
- [Objects](Objects) -- object ids, looking objects up, and their types
- [Blobs](Blobs) -- the contents of files
- [Trees](Trees) -- the contents of folders
- [Commits](Commits) -- reading and creating commits
- [References](References) -- looking up, listing and creating references
- [Tags](Tags) -- reading, listing and creating tags
- [The Index](The-Index) -- the index and its entries
- [Status](Status) -- the status of the files of the working folder
- [Diff](Diff) -- differences, and the patches that show them
- [Config](Config) -- configuration files and their values
- [Revwalk](Revwalk) -- going through the history of commits
- [Checkout](Checkout) -- checking out files into the working folder
- [Remotes](Remotes) -- remotes, fetching and their callbacks
- [Authentication](Authentication) -- giving credentials to a server

## See Also

- [Calling libgit2](../Calling) -- the rules every sample follows
- [libgit2tB Package](..) -- the modules
- [101 Libgit2 Samples](https://libgit2.org/docs/guides/101-samples/) -- the C original
