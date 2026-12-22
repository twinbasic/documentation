---
title: Remotes
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Remotes
has_toc: false
libgit2_attribution: true
---

# Remotes
{: .no_toc }

Listing, looking up, creating and changing remotes, and fetching from them.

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

## Listing the remotes

The names of the repository's remotes, in a **git_strarray**:

```tb check_build projname=libgit2tb-samples-remotes
Dim remotes As git_strarray
Dim code As Long = git_remote_list(remotes, repo)
Dim i As LongPtr, item As LongPtr
For i = 0 To remotes.count - 1
    GetMemPtr remotes.strings + i * LenB(item), item
    Debug.Print FromUtf8(item)
Next
git_strarray_dispose remotes
```

See [**git_remote_list**](../git2_remote#git_remote_list) and [**git_strarray_dispose**](../git2_strarray#git_strarray_dispose).

## Looking up a remote

```tb check_build projname=libgit2tb-samples-remotes
Dim remote As git_remote
Dim name() As Byte = Utf8("origin")
Dim code As Long = git_remote_lookup(remote, repo, VarPtr(name(0)))
' ...
git_remote_free remote
```

See [**git_remote_lookup**](../git2_remote#git_remote_lookup).

## Creating a remote

Both functions write the new remote to the repository's configuration before they return. The first gives the remote the default fetch refspec, `+refs/heads/*:refs/remotes/upstream/*` for a remote named `upstream`. The second gives it a fetch refspec of the program's own.

```tb check_build projname=libgit2tb-samples-remotes
Dim url() As Byte = Utf8("https://github.com/libgit2/libgit2.git")

' With the default fetch refspec
Dim newRemote As git_remote
Dim name() As Byte = Utf8("upstream")
Dim code As Long = git_remote_create(newRemote, repo, VarPtr(name(0)), VarPtr(url(0)))

' With a fetch refspec of the program's own
Dim newRemote2 As git_remote
Dim name2() As Byte = Utf8("upstream2")
Dim fetchspec() As Byte = Utf8("+refs/heads/*:refs/custom/namespace/*")
code = git_remote_create_with_fetchspec(newRemote2, repo, VarPtr(name2(0)), VarPtr(url(0)), VarPtr(fetchspec(0)))

git_remote_free newRemote
git_remote_free newRemote2
```

See [**git_remote_create**](../git2_remote#git_remote_create) and [**git_remote_create_with_fetchspec**](../git2_remote#git_remote_create_with_fetchspec).

### Without a name

This remote has no name, and is not written to the configuration. It suits a program that has a URL rather than the name of a remote.

```tb check_build projname=libgit2tb-samples-remotes
Dim remote As git_remote
Dim url() As Byte = Utf8("https://github.com/libgit2/libgit2.git")
Dim code As Long = git_remote_create_anonymous(remote, repo, VarPtr(url(0)))
' ...
git_remote_free remote
```

See [**git_remote_create_anonymous**](../git2_remote#git_remote_create_anonymous).

## Renaming a remote

**git_remote_rename** renames the remote's remote-tracking branches and its settings too. A fetch refspec that is not the default one cannot be renamed: the function gives such refspecs in *problems*, which the program shows to the user.

```tb check_build projname=libgit2tb-samples-remotes
Dim problems As git_strarray
Dim oldName() As Byte = Utf8("origin")
Dim newName() As Byte = Utf8("old_origin")
Dim code As Long = git_remote_rename(problems, repo, VarPtr(oldName(0)), VarPtr(newName(0)))
Dim i As LongPtr, item As LongPtr
For i = 0 To problems.count - 1
    GetMemPtr problems.strings + i * LenB(item), item
    Debug.Print "Not renamed: " & FromUtf8(item)
Next
git_strarray_dispose problems
```

See [**git_remote_rename**](../git2_remote#git_remote_rename).

## The name and the URLs

```tb check_build projname=libgit2tb-samples-remotes
Dim remote As git_remote
Dim name() As Byte = Utf8("origin")
Dim code As Long = git_remote_lookup(remote, repo, VarPtr(name(0)))
Debug.Print FromUtf8(git_remote_name(remote))
Debug.Print FromUtf8(git_remote_url(remote))
Debug.Print FromUtf8(git_remote_pushurl(remote))   ' "" when the remote has no push URL of its own
git_remote_free remote
```

See [**git_remote_name**](../git2_remote#git_remote_name), [**git_remote_url**](../git2_remote#git_remote_url) and [**git_remote_pushurl**](../git2_remote#git_remote_pushurl).

### Changing the URLs

**git_remote_set_url** and **git_remote_set_pushurl** change the URLs in the repository's configuration, for the remote of the name given. A **git_remote** that the program has already looked up keeps its URLs.

```tb check_build projname=libgit2tb-samples-remotes
Dim name() As Byte = Utf8("origin")
Dim url() As Byte = Utf8("https://github.com/libgit2/libgit2.git")
Dim pushUrl() As Byte = Utf8("https://github.com/someone/libgit2.git")
Dim code As Long = git_remote_set_url(repo, VarPtr(name(0)), VarPtr(url(0)))
code = git_remote_set_pushurl(repo, VarPtr(name(0)), VarPtr(pushUrl(0)))
```

See [**git_remote_set_url**](../git2_remote#git_remote_set_url) and [**git_remote_set_pushurl**](../git2_remote#git_remote_set_pushurl). [**git_remote_set_instance_url**](../git2_remote#git_remote_set_instance_url) changes the URL of one **git_remote** only, and leaves the configuration as it is.

## Refspecs

A remote's refspecs, all at once as lists of strings, or one at a time:

```tb check_build projname=libgit2tb-samples-remotes
Dim remote As git_remote
Dim name() As Byte = Utf8("origin")
Dim code As Long = git_remote_lookup(remote, repo, VarPtr(name(0)))

' All at once
Dim fetchRefspecs As git_strarray
code = git_remote_get_fetch_refspecs(fetchRefspecs, remote)
Dim pushRefspecs As git_strarray
code = git_remote_get_push_refspecs(pushRefspecs, remote)
' ...
git_strarray_dispose fetchRefspecs
git_strarray_dispose pushRefspecs

' One at a time
Dim count As LongPtr = git_remote_refspec_count(remote)
Dim i As LongPtr
For i = 0 To count - 1
    Dim rs As git_refspec = git_remote_get_refspec(remote, i)
    Debug.Print FromUtf8(git_refspec_string(rs))
Next
git_remote_free remote
```

A **git_refspec** from **git_remote_get_refspec** belongs to the remote, and the program does not free it. See [**git_remote_get_fetch_refspecs**](../git2_remote#git_remote_get_fetch_refspecs), [**git_remote_get_push_refspecs**](../git2_remote#git_remote_get_push_refspecs), [**git_remote_refspec_count**](../git2_remote#git_remote_refspec_count), [**git_remote_get_refspec**](../git2_remote#git_remote_get_refspec) and [**git_refspec_string**](../git2_refspec#git_refspec_string).

### Adding a refspec

These add a refspec to the remote's settings in the configuration. A **git_remote** that the program has already looked up keeps its refspecs.

```tb check_build projname=libgit2tb-samples-remotes
Dim name() As Byte = Utf8("origin")
Dim fetchspec() As Byte = Utf8("+refs/pull/*/head:refs/remotes/origin/pull/*")
Dim code As Long = git_remote_add_fetch(repo, VarPtr(name(0)), VarPtr(fetchspec(0)))
Dim pushspec() As Byte = Utf8("refs/heads/main:refs/heads/main")
code = git_remote_add_push(repo, VarPtr(name(0)), VarPtr(pushspec(0)))
```

See [**git_remote_add_fetch**](../git2_remote#git_remote_add_fetch) and [**git_remote_add_push**](../git2_remote#git_remote_add_push).

## Fetching

```tb check_build projname=libgit2tb-samples-remotes
Dim remote As git_remote
Dim name() As Byte = Utf8("origin")
Dim code As Long = git_remote_lookup(remote, repo, VarPtr(name(0)))
code = git_remote_fetch(remote, ByVal vbNullPtr, ByVal vbNullPtr, 0)
git_remote_free remote
```

`ByVal vbNullPtr` in place of the refspecs fetches with the remote's own refspecs, and in place of the options uses libgit2's defaults. The last argument is the message of the entries that the fetch writes to the reflog: 0 writes `fetch` and the remote's name, such as `fetch origin`. See [**git_remote_fetch**](../git2_remote#git_remote_fetch).

### With callbacks
{: #callbacks }

The network functions call the program back to report their progress, and to ask for credentials when the server asks for them. Each callback receives the *payload*, here the address of the program's own data.

```tb check_build projname=libgit2tb-samples-remotes slot=file
Module FetchCallbacks
    Public Type RemoteData
        ReceivedObjects As Long
        TotalObjects As Long
    End Type

    ' A git_indexer_progress_cb.
    Public Function OnProgress CDecl(ByRef stats As git_indexer_progress, ByVal payload As LongPtr) As Long
        On Error Resume Next
        CType(Of RemoteData)(payload).ReceivedObjects = stats.received_objects
        CType(Of RemoteData)(payload).TotalObjects = stats.total_objects
        Return 0
    End Function

    ' A git_credential_acquire_cb.
    Public Function OnCredentials CDecl(ByRef out As LongPtr, ByVal url As LongPtr, ByVal username_from_url As LongPtr, ByVal allowed_types As Long, ByVal payload As LongPtr) As Long
        On Error Resume Next
        ' ...a new credential in out, and 0, as Authentication shows...
        Return GIT_PASSTHROUGH   ' no credential: as though there were no callback
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-remotes
Dim d As RemoteData
Dim opts As git_fetch_options
git_fetch_options_init opts, GIT_FETCH_OPTIONS_VERSION
opts.callbacks.transfer_progress = AddressOf FetchCallbacks.OnProgress
opts.callbacks.credentials = AddressOf FetchCallbacks.OnCredentials
opts.callbacks.payload = VarPtr(d)

Dim remote As git_remote
Dim name() As Byte = Utf8("origin")
Dim code As Long = git_remote_lookup(remote, repo, VarPtr(name(0)))
code = git_remote_fetch(remote, ByVal vbNullPtr, opts, 0)
git_remote_free remote
```

[Authentication](Authentication) shows credentials callbacks, and the one that libgit2 provides. **git_remote_fetch** returns only when the fetch has ended, so a program stops a fetch in progress from inside one of its callbacks, with [**git_remote_stop**](../git2_remote#git_remote_stop). See [**git_fetch_options**](../git2_remote#git_fetch_options), [**git_remote_callbacks**](../git2_remote#git_remote_callbacks), [**git_indexer_progress_cb**](../git2_indexer#git_indexer_progress_cb) and [**git_credential_acquire_cb**](../git2_credential#git_credential_acquire_cb).

## See Also

- [git2_remote](../git2_remote) module
- [git2_refspec](../git2_refspec) module
- [git2_strarray](../git2_strarray) module
- [git2_indexer](../git2_indexer) module
- [git2_credential](../git2_credential) module
- [libgit2tB Samples](.) -- the other subjects
