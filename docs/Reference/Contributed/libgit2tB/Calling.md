---
title: Calling libgit2
parent: libgit2tB Package
nav_order: 1
permalink: /tB/Packages/Contributed/libgit2tB/Calling
has_toc: false
---

# Calling libgit2
{: .no_toc }

How the package's declarations take strings, handles, structures and callbacks, and how libgit2 reports an error.

Each declaration of the package is libgit2's C declaration written in twinBASIC, by rules that are the same for every function. The C declaration is in libgit2's reference, which each name on the module pages links to; these rules give the twinBASIC form of each part of it.

* TOC
{:toc}

## Starting libgit2

<!-- test: GlobalTests.git_libgit2_init_CountsItsCalls -->
[**git_libgit2_init**](git2_global#git_libgit2_init) starts libgit2, and is called before any other of its functions. [**git_libgit2_shutdown**](git2_global#git_libgit2_shutdown) is called as many times as **git_libgit2_init** was: libgit2 counts the calls, and frees its global state when the last one is matched. Each returns the number of calls not yet matched.
<!-- /test -->

`libgit2tB.dll` has to be found at the first call: [The DLL](.#the-dll) says where Windows looks for it, and [**libgit2tB_Loader**](libgit2tB_Loader) loads it from another folder.

## Results and errors

<!-- test: ErrorTests.git_repository_open_MissingRepository_ReturnsENOTFOUND -->
Most functions return a **Long**: 0 when they succeed, and a negative value of [**git_error_code**](git2_errors#git_error_code) when they fail, such as **GIT_ENOTFOUND** (-3). A function that returns something else, a count or 1 for yes and 0 for no, says so on its module page. libgit2 raises no twinBASIC error: a program reads the result of each call.

After a failure, [**git_error_last**](git2_errors#git_error_last) returns the address of a [**git_error**](git2_errors#git_error) that describes it, which `CType(Of git_error)` reads: its **message** is the address of UTF-8 text (see [Strings](#strings)), and its **klass** is the part of libgit2 the error came from, a [**git_error_t**](git2_errors#git_error_t) value.
<!-- /test -->

```tb check_build projname=libgit2tb-calling
Dim path() As Byte = Utf8("C:\no\such\folder")
Dim repo As git_repository
Dim code As Long = git_repository_open(repo, VarPtr(path(0)))
If code < 0 Then
    Dim e As git_error = CType(Of git_error)(git_error_last())
    Debug.Print "error " & code & ": " & FromUtf8(e.message)
End If
```

## Handles

<!-- test: WorkflowTests.git_commit_create_MessageReadsBack, ErrorTests.git_repository_open_MissingRepository_ReturnsENOTFOUND -->
An object of libgit2's own, such as an open repository or a commit, is a handle: its address, which a program passes back to libgit2's functions and never reads. Each kind of handle is an **Alias** of **LongPtr**, most of them in [**git2_types**](git2_types), such as **git_repository** and **git_commit**, and the others in the module of their header, such as **git_diff** in [**git2_diff**](git2_diff). A function that creates one takes it **ByRef** as its first parameter, usually *out*. When it fails, some functions set the variable to 0 and others leave it as it was, so a program that uses a variable again sets it to 0 after freeing the handle it held. Each handle is freed by the function of its kind, such as [**git_repository_free**](git2_repository#git_repository_free) or [**git_commit_free**](git2_commit#git_commit_free), once the program no longer needs it.
<!-- /test -->

## Strings

<!-- test: WorkflowTests.Utf8_NonAsciiPathRoundTrips, WorkflowTests.git_commit_create_MessageReadsBack -->
libgit2 reads and writes text as UTF-8. A C `const char *` parameter is **ByVal** **LongPtr**: the address of the first byte of a **Byte** array that holds the text in UTF-8, ended by a zero byte. A function that returns text returns its address, and the program copies the text from there. `StrConv` with **vbUTF8** and **vbFromUTF8** converts in both directions, and a module such as this one does the rest:
<!-- /test -->

```tb check_build projname=libgit2tb-calling slot=file
Module Utf8Text
    Private Declare PtrSafe Function lstrlenA Lib "kernel32" (ByVal lpString As LongPtr) As Long

    ' A string as UTF-8 ended by a zero byte: pass VarPtr of its first byte.
    Public Function Utf8(ByVal s As String) As Byte()
        Return StrConv(s & vbNullChar, vbUTF8)
    End Function

    ' The UTF-8 text at an address, up to its zero byte; "" for the address 0.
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

The array must stay alive until the call returns: a variable that holds it, not an expression in the call's argument list. Text that libgit2 returns belongs to libgit2, or to the object it was read from, and is copied before that object is freed. A path that libgit2 returns uses `/` between its folders, and a folder's path ends in `/`.

## Structures

<!-- test: WorkflowTests.git_revparse_single__FindsHEAD, WorkflowTests.git_commit_create_MessageReadsBack, WorkflowTests.NullStructure_ByValVbNullPtr -->
A C structure is a **Type** of the same name, laid out as C lays it out (see [**libgit2tB_LayoutCheck**](libgit2tB_LayoutCheck)). A parameter that C declares as the address of a structure, `T *`, is **ByRef** *x* **As** *T*, and the program passes a variable of the **Type**.

- **A structure that libgit2 returns by address** is a **LongPtr**, such as the `const git_oid *` of [**git_object_id**](git2_object#git_object_id). `CType(Of git_oid)(address)` reads it.
- **The same address can be passed on** to a parameter declared **ByRef** of that **Type**, with **ByVal** in front of it: [**git_signature_new**](git2_signature#git_signature_new) gives a signature's address, which [**git_commit_create**](git2_commit#git_commit_create) takes as `ByVal sig` for its *author*, and [**git_signature_free**](git2_signature#git_signature_free) as `ByVal sig`. A structure that libgit2 allocated, such as a signature, a credential or a stream, is always passed back by its address this way, never as a copy in a variable: libgit2 frees it, or keeps it, at the address it gave.
- **C's `NULL` for a structure** is `ByVal vbNullPtr`, for a parameter that libgit2 lets a program leave out, such as the options of [**git_status_list_new**](git2_status#git_status_list_new).
<!-- /test -->

### Options

<!-- test: WorkflowTests.git_clone_options_init_SetsTheVersions -->
A structure of options, such as [**git_clone_options**](git2_clone#git_clone_options), starts with its **version**, and libgit2 reads it only when the version is right. C fills one with a macro, `GIT_CLONE_OPTIONS_INIT`, which the package does not have. A program fills it with the function made for it, named after the structure with `_init` at the end, and the version constant of its module: `git_clone_options_init opts, GIT_CLONE_OPTIONS_VERSION`. The function sets every field to libgit2's default, and the program then changes the fields it needs.
<!-- /test -->

### Buffers and lists

<!-- test: WorkflowTests.git_repository_discover_FillsAGitBuf, WorkflowTests.git_reference_list_FillsAStrarray -->
Two structures hold what libgit2 allocates for the program, and the program frees it once it has read it:

- [**git_buf**](git2_buffer#git_buf) holds text or bytes: **ptr** is their address and **size** their length in bytes. [**git_buf_dispose**](git2_buffer#git_buf_dispose) frees them.
- [**git_strarray**](git2_strarray#git_strarray) holds a list of strings: **strings** is the address of an array of **count** addresses, one for each string, each read as UTF-8 text. [**GetMemPtr**](../../../Modules/HiddenModule/GetMemPtr) reads an address from the array. [**git_strarray_dispose**](git2_strarray#git_strarray_dispose) frees them.
<!-- /test -->

## Numbers

<!-- test: LayoutTests.LayoutMismatches_IsEmpty, LayoutTests.TbLayout_UnknownNamesGiveMinusOne -->
twinBASIC has no unsigned integers, so a C type without a sign is the twinBASIC type of the same size: `unsigned int` and `uint32_t` are **Long**, `uint16_t` is **Integer**. A value with its highest bit set reads as a negative number, or is written as a bit pattern such as `&H80000000`. A value that is as large as an address, `size_t` among them, is **LongPtr**, and a 64-bit value, such as the time of a [**git_time_t**](git2_types#git_time_t), is **LongLong**. The declaration's comment says when a twinBASIC type stands for C's unsigned one: `/* unsigned */`.

A fixed-size array in a structure is an array field of the **Type**, such as the 20 **Byte** of a [**git_oid**](git2_oid#git_oid). C's bit fields share one field of the **Type**, named after the first of them, such as **bits_allow_empty_commit** of [**git_commit_create_options**](git2_commit#git_commit_create_options): a program reads and sets a bit with `And` and `Or`, and the comment beside the field names the bits in order.
<!-- /test -->

## Functions with a variable number of arguments

<!-- test: GlobalTests.git_libgit2_opts_TakesValuesByValAndVariablesByAddress -->
A few functions take more arguments after their declared ones: [**git_libgit2_opts**](git2_common#git_libgit2_opts), [**git_commit_create_v**](git2_commit#git_commit_create_v) and [**git_error_set**](git2_sys_errors#git_error_set). The package declares them with `ByVal ParamArray args As Any()`. A variable given there is passed by its address, which suits a C parameter that is a pointer. A value is passed with **ByVal** in front of it:
<!-- /test -->

```tb check_build projname=libgit2tb-calling
Dim size As LongPtr
git_libgit2_opts GIT_OPT_GET_MWINDOW_SIZE, size                      ' size_t *: the variable's address
git_libgit2_opts GIT_OPT_SET_MWINDOW_SIZE, ByVal CLngPtr(64 * 1048576)  ' size_t: the value
```

## Callbacks

<!-- test: CallbackTests.git_reference_foreach_name_CallsTheCallbackForEachReference, CallbackTests.git_reference_foreach_name_PassesThePayload, CallbackTests.git_reference_foreach_name_NonZeroResultStopsAndIsReturned, CallbackTests.git_clone_CallsTheCheckoutProgressCallback -->
A C callback is a **Delegate**, such as [**git_reference_foreach_name_cb**](git2_refs#git_reference_foreach_name_cb). A program passes `AddressOf` a procedure of a module that has the same parameters and result, and is declared **CDecl**, as the **Delegate** is. A field of an options structure takes a callback the same way: `opts.checkout_opts.progress_cb = AddressOf OnProgress`.

The last parameter of most callbacks, *payload*, is the value the program gave the function that calls it, passed on unchanged: the address of something the callback needs, or 0. For most callbacks, a result other than 0 stops the function that calls it, which returns that value. Some give a positive result a meaning of its own, such as skipping an entry or giving no credential, and their rows on the module pages say so.
<!-- /test -->

<!-- test: CallbackTests.git_diff_foreach_VbNullPtrForACallback, CallbackTests.git_checkout_notify_cb_NullStructureHasVarPtrZero -->
C's `NULL` for a callback that a function lets a program leave out is `vbNullPtr`, such as three of the four callbacks of [**git_diff_foreach**](git2_diff#git_diff_foreach); `0` does not compile there. In the other direction, libgit2 can pass `NULL` for a structure that a callback takes **ByRef**, such as a file that one side of a checkout does not have, in [**git_checkout_notify_cb**](git2_checkout#git_checkout_notify_cb). `VarPtr` of that parameter is then 0, and the callback reads the parameter only when it is not.
<!-- /test -->

A callback handles every error inside itself, with **On Error**: the C code that called it cannot receive a twinBASIC error.

<!-- test: bug addressof-declare-calls-nothing -->
> [!WARNING] BETA 1064
> `AddressOf` a **Declare** compiles, but a call through the address it gives does not reach the DLL's function: it returns 0, and no error is raised. libgit2 offers some of its own functions as callbacks, which the package declares, such as [**git_credential_userpass**](git2_credential_helpers#git_credential_userpass). A program passes `AddressOf` a procedure of its own that calls the function, as [libgit2's own callback](Samples/Authentication#libgit2s-own-callback) shows.

```tb check_build projname=libgit2tb-calling slot=file
Module ReferenceNames
    ' A git_reference_foreach_name_cb.
    Public Function OnName CDecl(ByVal name As LongPtr, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Debug.Print FromUtf8(name)
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-calling
Dim path() As Byte = Utf8("C:\Projects\MyApp")
Dim repo As git_repository
If git_repository_open(repo, VarPtr(path(0))) = 0 Then
    git_reference_foreach_name repo, AddressOf ReferenceNames.OnName, 0
    git_repository_free repo
End If
```

## Names that differ from C's

<!-- test: ErrorTests.RenamedNames_HaveTheValuesOfCs, WorkflowTests.git_revparse_single__FindsHEAD -->
> [!NOTE] 0.0.0.1
> twinBASIC names are not case-sensitive, so a C name that differs from another only in its case would refer to the same thing. The package adds `_` to one name of each such pair:
>
> | C | Package | Its pair |
> |---|---------|----------|
> | **GIT_ERROR** | **GIT_ERROR_** | the **Type** **git_error** |
> | **GIT_CERT_X509** | **GIT_CERT_X509_** | the **Type** **git_cert_x509** |
> | **GIT_CREDENTIAL_USERPASS_PLAINTEXT**, **GIT_CREDENTIAL_SSH_KEY**, **GIT_CREDENTIAL_SSH_CUSTOM**, **GIT_CREDENTIAL_DEFAULT**, **GIT_CREDENTIAL_SSH_INTERACTIVE**, **GIT_CREDENTIAL_USERNAME** | the same names with `_` at their end | the name of each kind of credential: a **Type**, such as **git_credential_userpass_plaintext**, or the **Alias** **git_credential_default** |
> | **GIT_REPOSITORY_OPEN_BARE** | **GIT_REPOSITORY_OPEN_BARE_** | the function **git_repository_open_bare** |
> | **GIT_ATTR_VALUE_T** | **GIT_ATTR_VALUE_T_** | the **Enum** **git_attr_value_t** |
> | **git_revparse_single** | [**git_revparse_single_**](git2_revparse#git_revparse_single_) | the constant [**GIT_REVPARSE_SINGLE**](git2_deprecated#GIT_REVPARSE_SINGLE) |

## Functions the DLL does not export

<!-- test: ExportTests.git_blame_file_from_buffer_IsExported, ExportTests.git_commit_graph_open_options_init_IsExported, ExportTests.git_config_backend_from_string_IsExported, ExportTests.git_config_backend_from_values_IsExported, ExportTests.git_diff_patchid_init_options_IsExported, ExportTests.git_midx_writer_options_init_IsExported, ExportTests.git_stdalloc_init_allocator_IsExported, ExportTests.git_transport_dummy_IsExported, ExportTests.git_win32_crtdbg_init_allocator_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> The package declares nine functions that libgit2 1.9.1's headers declare and its DLL does not export, in a 32-bit or a 64-bit build: [**git_blame_file_from_buffer**](git2_blame#git_blame_file_from_buffer), [**git_commit_graph_open_options_init**](git2_sys_commit_graph#git_commit_graph_open_options_init), [**git_config_backend_from_string**](git2_sys_config#git_config_backend_from_string), [**git_config_backend_from_values**](git2_sys_config#git_config_backend_from_values), [**git_diff_patchid_init_options**](git2_deprecated#git_diff_patchid_init_options), [**git_midx_writer_options_init**](git2_sys_midx#git_midx_writer_options_init), [**git_stdalloc_init_allocator**](git2_sys_alloc#git_stdalloc_init_allocator), [**git_transport_dummy**](git2_sys_transport#git_transport_dummy) and [**git_win32_crtdbg_init_allocator**](git2_sys_alloc#git_win32_crtdbg_init_allocator). A program that calls one compiles, and the call raises a run-time error, *Unable to find DLL entry point*. The comment above each declaration says that a 32-bit build lacks it; a 64-bit build lacks it too.

## Example

This prints the five newest commits of a repository: the id of each, and the first line of its message.

<!-- test: WorkflowTests.git_revwalk_next_ListsCommitsNewestFirstThenITEROVER, WorkflowTests.git_commit_create_MessageReadsBack -->
```tb check_build projname=libgit2tb-calling
git_libgit2_init
Dim path() As Byte = Utf8("C:\Projects\MyApp")
Dim repo As git_repository
If git_repository_open(repo, VarPtr(path(0))) < 0 Then
    Debug.Print FromUtf8(CType(Of git_error)(git_error_last()).message)
Else
    Dim walk As git_revwalk
    git_revwalk_new walk, repo
    git_revwalk_push_head walk
    Dim id As git_oid
    Dim n As Long
    Do While n < 5
        If git_revwalk_next(id, walk) <> 0 Then Exit Do   ' GIT_ITEROVER after the oldest
        Dim c As git_commit
        If git_commit_lookup(c, repo, id) = 0 Then
            Debug.Print FromUtf8(git_oid_tostr_s(id)), FromUtf8(git_commit_summary(c))
            git_commit_free c
        End If
        n += 1
    Loop
    git_revwalk_free walk
    git_repository_free repo
End If
git_libgit2_shutdown
```
<!-- /test -->

## See Also

- [libgit2tB Package](.) -- the modules, and the DLL
- [libgit2's reference](https://libgit2.org/docs/reference/v1.9.1/) -- every function, structure and constant, in C
- [Enhanced Pointer Functionality](../../../../Features/Language/Pointers#ctypeof-type) -- `CType(Of` *type* `)` and the other pointer features
- [StrConv](../../../Modules/Strings/StrConv) function -- **vbUTF8** and **vbFromUTF8**
