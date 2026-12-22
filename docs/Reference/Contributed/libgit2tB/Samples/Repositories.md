---
title: Repositories
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Repositories
has_toc: false
libgit2_attribution: true
---

# Repositories
{: .no_toc }

Creating, cloning, opening and finding a repository with libgit2.

The samples use `Utf8` and `FromUtf8` from [Strings](../Calling#strings).

* TOC
{:toc}

```tb hidden slot=file
Module SampleContext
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

## Creating a repository

With a working folder, or bare, without one:

```tb check_build projname=libgit2tb-samples-repositories
Dim repo As git_repository
Dim path() As Byte = Utf8("C:\Projects\NewRepository")
Dim code As Long = git_repository_init(repo, VarPtr(path(0)), 0)   ' with a working folder
' ...or bare:
' code = git_repository_init(repo, VarPtr(path(0)), 1)
' ...
git_repository_free repo
```

See [**git_repository_init**](../git2_repository#git_repository_init).

### With options

```tb check_build projname=libgit2tb-samples-repositories
Dim repo As git_repository
Dim opts As git_repository_init_options
git_repository_init_options_init opts, GIT_REPOSITORY_INIT_OPTIONS_VERSION

' Make the folders of the path that do not exist yet.
opts.flags = opts.flags Or GIT_REPOSITORY_INIT_MKPATH
' The text must stay alive until git_repository_init_ext returns.
Dim description() As Byte = Utf8("My repository has a description of its own")
opts.description = VarPtr(description(0))

Dim path() As Byte = Utf8("C:\Projects\NewRepository")
Dim code As Long = git_repository_init_ext(repo, VarPtr(path(0)), opts)
' ...
git_repository_free repo
```

See [**git_repository_init_ext**](../git2_repository#git_repository_init_ext) and [**git_repository_init_options**](../git2_repository#git_repository_init_options).

## Cloning a repository

```tb check_build projname=libgit2tb-samples-repositories
Dim repo As git_repository
Dim url() As Byte = Utf8("https://github.com/libgit2/libgit2.git")
Dim path() As Byte = Utf8("C:\Projects\libgit2")
Dim code As Long = git_clone(repo, VarPtr(url(0)), VarPtr(path(0)), ByVal vbNullPtr)
' ...
git_repository_free repo
```

`ByVal vbNullPtr` in place of the options clones with libgit2's defaults. See [**git_clone**](../git2_clone#git_clone).

### With progress

Two callbacks report the progress: one while the objects are received, one while the files are checked out. Each receives the *payload* the program gave, here the address of a counter of its own.

```tb check_build projname=libgit2tb-samples-repositories slot=file
Module CloneProgress
    Public Type ProgressData
        Received As Long
        CheckedOut As LongPtr
    End Type

    ' A git_indexer_progress_cb.
    Public Function OnTransfer CDecl(ByRef stats As git_indexer_progress, ByVal payload As LongPtr) As Long
        On Error Resume Next
        CType(Of ProgressData)(payload).Received = stats.received_objects
        Return 0
    End Function

    ' A git_checkout_progress_cb.
    Public Sub OnCheckout CDecl(ByVal path As LongPtr, ByVal completed_steps As LongPtr, ByVal total_steps As LongPtr, ByVal payload As LongPtr)
        On Error Resume Next
        CType(Of ProgressData)(payload).CheckedOut = completed_steps
    End Sub
End Module
```

```tb check_build projname=libgit2tb-samples-repositories
Dim progress As ProgressData
Dim opts As git_clone_options
git_clone_options_init opts, GIT_CLONE_OPTIONS_VERSION
opts.checkout_opts.checkout_strategy = GIT_CHECKOUT_SAFE
opts.checkout_opts.progress_cb = AddressOf CloneProgress.OnCheckout
opts.checkout_opts.progress_payload = VarPtr(progress)
opts.fetch_opts.callbacks.transfer_progress = AddressOf CloneProgress.OnTransfer
opts.fetch_opts.callbacks.payload = VarPtr(progress)

Dim repo As git_repository
Dim url() As Byte = Utf8("https://github.com/libgit2/libgit2.git")
Dim path() As Byte = Utf8("C:\Projects\libgit2")
Dim code As Long = git_clone(repo, VarPtr(url(0)), VarPtr(path(0)), opts)
' ...
git_repository_free repo
```

See [**git_clone_options**](../git2_clone#git_clone_options), [**git_indexer_progress_cb**](../git2_indexer#git_indexer_progress_cb) and [**git_checkout_progress_cb**](../git2_checkout#git_checkout_progress_cb).

### Creating the repository and the remote itself

**git_clone** can call the program to create the repository and the remote, which lets the program create them where and as it wants. These two create them as **git_clone** would; the first puts the repository in another folder than the one **git_clone** was given.

```tb check_build projname=libgit2tb-samples-repositories slot=file
Module CloneCustom
    ' A git_repository_create_cb.
    Public Function CreateRepository CDecl(ByRef out As git_repository, ByVal path As LongPtr, ByVal bare As Long, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Dim elsewhere() As Byte = Utf8("C:\Projects\Elsewhere")
        Dim code As Long = git_repository_init(out, VarPtr(elsewhere(0)), bare)
        If code < 0 Then Return code
        ' ...more settings of the repository...
        Return 0
    End Function

    ' A git_remote_create_cb.
    Public Function CreateRemote CDecl(ByRef out As git_remote, ByVal repo As git_repository, ByVal name As LongPtr, ByVal url As LongPtr, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Dim code As Long = git_remote_create(out, repo, name, url)
        If code < 0 Then Return code
        ' ...more settings of the remote...
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-repositories
Dim opts As git_clone_options
git_clone_options_init opts, GIT_CLONE_OPTIONS_VERSION
opts.repository_cb = AddressOf CloneCustom.CreateRepository
opts.remote_cb = AddressOf CloneCustom.CreateRemote

Dim repo As git_repository
Dim url() As Byte = Utf8("https://github.com/libgit2/libgit2.git")
Dim path() As Byte = Utf8("C:\Projects\libgit2")
Dim code As Long = git_clone(repo, VarPtr(url(0)), VarPtr(path(0)), opts)
' ...
git_repository_free repo
```

See [**git_repository_create_cb**](../git2_clone#git_repository_create_cb) and [**git_remote_create_cb**](../git2_clone#git_remote_create_cb).

### A mirror

A mirror fetches every reference of the remote as it is. Its remote has the refspec `+refs/*:refs/*`, and the setting `remote.<name>.mirror` set to true. Given as **opts.remote_cb**, this creates such a remote:

```tb check_build projname=libgit2tb-samples-repositories slot=file
Module CloneMirror
    ' A git_remote_create_cb.
    Public Function CreateMirrorRemote CDecl(ByRef out As git_remote, ByVal repo As git_repository, ByVal name As LongPtr, ByVal url As LongPtr, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Dim refspec() As Byte = Utf8("+refs/*:refs/*")
        Dim code As Long = git_remote_create_with_fetchspec(out, repo, name, url, VarPtr(refspec(0)))
        If code < 0 Then Return code

        Dim cfg As git_config
        code = git_repository_config(cfg, repo)
        If code < 0 Then Return code
        Dim setting() As Byte = Utf8("remote." & FromUtf8(name) & ".mirror")
        code = git_config_set_bool(cfg, VarPtr(setting(0)), 1)
        git_config_free cfg
        Return code
    End Function
End Module
```

See [**git_remote_create_with_fetchspec**](../git2_remote#git_remote_create_with_fetchspec), [**git_repository_config**](../git2_repository#git_repository_config) and [**git_config_set_bool**](../git2_config#git_config_set_bool).

## Opening a repository
{: #open }

```tb check_build projname=libgit2tb-samples-repositories
Dim repo As git_repository
Dim path() As Byte = Utf8("C:\Projects\MyApp")
Dim code As Long = git_repository_open(repo, VarPtr(path(0)))
' ...
git_repository_free repo
```

See [**git_repository_open**](../git2_repository#git_repository_open).

### With options

**git_repository_open_ext** looks for the repository in the folder it is given and, unless told not to, in the folders above it.

```tb check_build projname=libgit2tb-samples-repositories
Dim repo As git_repository
Dim code As Long
Dim path() As Byte = Utf8("C:\Projects\MyApp\src")

' The repository of the folder, or of a folder above it.
code = git_repository_open_ext(repo, VarPtr(path(0)), 0, 0)
git_repository_free repo

' The repository of the folder itself, or an error.
code = git_repository_open_ext(repo, VarPtr(path(0)), GIT_REPOSITORY_OPEN_NO_SEARCH, 0)
git_repository_free repo

' Looking above the folder, but not in the "ceiling" folders, which are separated by ";".
Dim ceilings() As Byte = Utf8("C:\Projects;C:\Users")
code = git_repository_open_ext(repo, VarPtr(path(0)), GIT_REPOSITORY_OPEN_CROSS_FS, VarPtr(ceilings(0)))
git_repository_free repo
```

A call that fails leaves the variable 0, and **git_repository_free** does nothing with 0. See [**git_repository_open_ext**](../git2_repository#git_repository_open_ext) and [**git_repository_open_flag_t**](../git2_repository#git_repository_open_flag_t).

### A bare repository

When the path of a bare repository is known, this opens it faster:

```tb check_build projname=libgit2tb-samples-repositories
Dim repo As git_repository
Dim path() As Byte = Utf8("D:\Data\repo.git")
Dim code As Long = git_repository_open_bare(repo, VarPtr(path(0)))
' ...
git_repository_free repo
```

See [**git_repository_open_bare**](../git2_repository#git_repository_open_bare).

## Finding a repository

Whether a folder is inside a repository, and the path of the repository's `.git` folder when it is:

```tb check_build projname=libgit2tb-samples-repositories
Dim root As git_buf
Dim path() As Byte = Utf8("C:\Projects\MyApp\src")
If git_repository_discover(root, VarPtr(path(0)), 0, 0) = 0 Then
    Debug.Print FromUtf8(root.ptr)
End If
git_buf_dispose root    ' the path is freed after it has been read
```

See [**git_repository_discover**](../git2_repository#git_repository_discover).

## Whether a folder is a repository

With `ByVal vbNullPtr` in place of a **git_repository** variable, **git_repository_open_ext** checks the folder and opens nothing:

```tb check_build projname=libgit2tb-samples-repositories
Dim path() As Byte = Utf8("C:\Projects\MyApp")
If git_repository_open_ext(ByVal vbNullPtr, VarPtr(path(0)), GIT_REPOSITORY_OPEN_NO_SEARCH, 0) = 0 Then
    Debug.Print "The folder holds a repository."
End If
```

## See Also

- [git2_repository](../git2_repository) module
- [git2_clone](../git2_clone) module
- [libgit2tB Samples](.) -- the other subjects
