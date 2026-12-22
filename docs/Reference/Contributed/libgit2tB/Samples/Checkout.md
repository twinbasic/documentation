---
title: Checkout
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Checkout
has_toc: false
libgit2_attribution: true
---

# Checkout
{: .no_toc }

Checking out files from HEAD, the index or a tree into the working folder with libgit2.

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

## Strategies

A checkout takes its options in a **git_checkout_options**. Its **checkout_strategy** says what the checkout may change in the working folder:

- **GIT_CHECKOUT_SAFE**, the default, is similar to `git checkout`. It updates the files that have no changes, and overwrites no change: a modified file that it would have to update is a conflict, which cancels the checkout. A file that was in the old HEAD and is missing from the working folder counts as deleted, and is not created again unless the target has another version of it.
- **GIT_CHECKOUT_SAFE** `Or` **GIT_CHECKOUT_RECREATE_MISSING** is similar to `git checkout-index`, or to what a clone does. It also creates the missing files, and still overwrites no change.
- **GIT_CHECKOUT_FORCE** is similar to `git checkout --force`. It overwrites every change, and creates every missing file.
- **GIT_CHECKOUT_DRY_RUN** changes nothing. It reports to the callbacks what the checkout would do.
- **GIT_CHECKOUT_NONE** checks out nothing, and calls no callback. A clone given it in its **checkout_opts** leaves the working folder empty.

The other flags of **git_checkout_strategy_t** change these strategies. A program combines flags with `Or`:

```tb check_build projname=libgit2tb-samples-checkout
Dim opts As git_checkout_options
git_checkout_options_init opts, GIT_CHECKOUT_OPTIONS_VERSION
opts.checkout_strategy = GIT_CHECKOUT_SAFE Or GIT_CHECKOUT_RECREATE_MISSING
```

See [**git_checkout_options**](../git2_checkout#git_checkout_options), [**git_checkout_options_init**](../git2_checkout#git_checkout_options_init) and [**git_checkout_strategy_t**](../git2_checkout#git_checkout_strategy_t).

## Checking out

From HEAD, from the index, or from another tree, such as a branch's:

```tb check_build projname=libgit2tb-samples-checkout
Dim opts As git_checkout_options
git_checkout_options_init opts, GIT_CHECKOUT_OPTIONS_VERSION
Dim code As Long

' From HEAD, like git checkout HEAD:
code = git_checkout_head(repo, opts)

' From the index; 0 is the repository's own index:
code = git_checkout_index(repo, 0, opts)

' From another tree:
Dim treeish As git_object
Dim spec() As Byte = Utf8("feature_branch1")
code = git_revparse_single_(treeish, repo, VarPtr(spec(0)))
code = git_checkout_tree(repo, treeish, opts)
git_object_free treeish
```

`ByVal vbNullPtr` in place of *opts* checks out with the default options. **git_revparse_single_** is C's **git_revparse_single**, which the package renames (see [Names that differ from C's](../Calling#names-that-differ-from-cs)). See [**git_checkout_head**](../git2_checkout#git_checkout_head), [**git_checkout_index**](../git2_checkout#git_checkout_index), [**git_checkout_tree**](../git2_checkout#git_checkout_tree) and [**git_revparse_single_**](../git2_revparse#git_revparse_single_).

### Switching to a branch

A checkout changes the files and the index, but not HEAD. After the checkout of a branch's tree, a program points HEAD at the branch:

```tb check_build projname=libgit2tb-samples-checkout
Dim refname() As Byte = Utf8("refs/heads/feature_branch1")
Dim code As Long = git_repository_set_head(repo, VarPtr(refname(0)))
```

See [**git_repository_set_head**](../git2_repository#git_repository_set_head).

## Some paths only

A checkout can be limited to some paths, like `git checkout HEAD -- src/a.txt src/b.txt`. **opts.paths** is a **git_strarray**: **strings** is the address of an array of addresses, one for each path as UTF-8 text, and **count** is the number of paths. The program builds the array itself, and keeps it and the texts alive until the checkout returns.

```tb check_build projname=libgit2tb-samples-checkout
Dim a() As Byte = Utf8("src/a.txt")
Dim b() As Byte = Utf8("src/b.txt")
Dim paths(0 To 1) As LongPtr
paths(0) = VarPtr(a(0))
paths(1) = VarPtr(b(0))

Dim opts As git_checkout_options
git_checkout_options_init opts, GIT_CHECKOUT_OPTIONS_VERSION
opts.checkout_strategy = GIT_CHECKOUT_FORCE    ' like git checkout HEAD --, which overwrites the changes
opts.paths.strings = VarPtr(paths(0))
opts.paths.count = 2
Dim code As Long = git_checkout_head(repo, opts)
```

Each path is relative to the working folder, with `/` between its folders, and can be a pattern such as `src/*.txt`. With **GIT_CHECKOUT_DISABLE_PATHSPEC_MATCH** in **checkout_strategy**, each is an exact path. The program does not pass this **git_strarray** to **git_strarray_dispose**, which frees only what libgit2 allocated. See [**git_strarray**](../git2_strarray#git_strarray).

## Progress

libgit2 calls a progress callback as the checkout goes on. The callback receives the path of the file just checked out, the number of steps done and the number of steps in all, and the *payload*, here the address of a structure of the program's own:

```tb check_build projname=libgit2tb-samples-checkout slot=file
Module CheckoutProgress
    Public Type CheckoutProgressData
        Percent As Long
    End Type

    ' A git_checkout_progress_cb.
    Public Sub OnProgress CDecl(ByVal path As LongPtr, ByVal completed_steps As LongPtr, ByVal total_steps As LongPtr, ByVal payload As LongPtr)
        On Error Resume Next
        If total_steps > 0 Then
            CType(Of CheckoutProgressData)(payload).Percent = CLng(100 * completed_steps \ total_steps)
        End If
    End Sub
End Module
```

```tb check_build projname=libgit2tb-samples-checkout
Dim progress As CheckoutProgressData
Dim opts As git_checkout_options
git_checkout_options_init opts, GIT_CHECKOUT_OPTIONS_VERSION
opts.progress_cb = AddressOf CheckoutProgress.OnProgress
opts.progress_payload = VarPtr(progress)

Dim code As Long = git_checkout_head(repo, opts)
```

The first call, before any file, has 0 for the path. See [**git_checkout_options**](../git2_checkout#git_checkout_options) and [**git_checkout_progress_cb**](../git2_checkout#git_checkout_progress_cb).

## Notifications

A notification callback is called before the checkout changes any file, for each file in a case that **notify_flags** selects, such as a conflict or a file changed in the working folder. With no flag in **notify_flags**, libgit2 calls it for no file. A result other than 0 cancels the checkout, which returns that result.

The callback receives the case *why*, the *path*, and the file as it is in the baseline, the target and the working folder. libgit2 passes no **git_diff_file** for a side that does not have the file: `VarPtr` of that parameter is then 0, and the callback reads the parameter only when it is not.

```tb check_build projname=libgit2tb-samples-checkout slot=file
Module CheckoutNotify
    Public Type NotifyData
        Conflicts As Long
        Changed As Long
    End Type

    ' A git_checkout_notify_cb.
    Public Function OnNotify CDecl(ByVal why As git_checkout_notify_t, ByVal path As LongPtr, ByRef baseline As git_diff_file, ByRef target As git_diff_file, ByRef workdir As git_diff_file, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Select Case why
            Case GIT_CHECKOUT_NOTIFY_CONFLICT
                CType(Of NotifyData)(payload).Conflicts += 1
                Debug.Print "Conflict: " & FromUtf8(path)
            Case GIT_CHECKOUT_NOTIFY_DIRTY
                CType(Of NotifyData)(payload).Changed += 1
                Debug.Print "Changed in the working folder: " & FromUtf8(path)
        End Select
        If VarPtr(workdir) <> 0 Then Debug.Print "  " & workdir.size & " bytes in the working folder"
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-checkout
Dim counts As NotifyData
Dim opts As git_checkout_options
git_checkout_options_init opts, GIT_CHECKOUT_OPTIONS_VERSION
opts.notify_flags = GIT_CHECKOUT_NOTIFY_CONFLICT Or GIT_CHECKOUT_NOTIFY_DIRTY
opts.notify_cb = AddressOf CheckoutNotify.OnNotify
opts.notify_payload = VarPtr(counts)

Dim code As Long = git_checkout_head(repo, opts)
```

See [**git_checkout_notify_cb**](../git2_checkout#git_checkout_notify_cb) and [**git_checkout_notify_t**](../git2_checkout#git_checkout_notify_t).

## See Also

- [git2_checkout](../git2_checkout) module
- [git2_revparse](../git2_revparse) module
- [git2_strarray](../git2_strarray) module
- [git2_repository](../git2_repository) module
- [libgit2tB Samples](.) -- the other subjects
