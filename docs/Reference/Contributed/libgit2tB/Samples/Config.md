---
title: Config
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Config
has_toc: false
libgit2_attribution: true
---

# Config
{: .no_toc }

Finding, opening, reading and writing Git's configuration files with libgit2.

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

## Finding the files

Git reads its settings from several files, one for each level. On Windows, libgit2 looks for them in these places:

- the global file: `.gitconfig` in the user's home folder, usually `%USERPROFILE%\.gitconfig`
- the XDG file: `git\config` in a folder such as `%APPDATA%` or `%USERPROFILE%\.config`
- the system file: `etc\gitconfig` in the folder where Git for Windows is installed
- the ProgramData file: `%PROGRAMDATA%\Git\config`

Each function below gives the path of one of them in a **git_buf**. It returns 0 when the file exists, and an error when it does not.

```tb check_build projname=libgit2tb-samples-config
Dim found As git_buf
If git_config_find_global(found) = 0 Then Debug.Print "Global: " & FromUtf8(found.ptr)
git_buf_dispose found
If git_config_find_xdg(found) = 0 Then Debug.Print "XDG: " & FromUtf8(found.ptr)
git_buf_dispose found
If git_config_find_system(found) = 0 Then Debug.Print "System: " & FromUtf8(found.ptr)
git_buf_dispose found
If git_config_find_programdata(found) = 0 Then Debug.Print "ProgramData: " & FromUtf8(found.ptr)
git_buf_dispose found
```

See [**git_config_find_global**](../git2_config#git_config_find_global), [**git_config_find_xdg**](../git2_config#git_config_find_xdg), [**git_config_find_system**](../git2_config#git_config_find_system) and [**git_config_find_programdata**](../git2_config#git_config_find_programdata).

## Opening

A **git_config** reads the files of several levels together. Outside a repository, a program opens the global, XDG, system and ProgramData files. A repository's configuration has those files and the repository's own, `config` in its `.git` folder.

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
Dim code As Long

' The global, XDG, system and ProgramData files:
code = git_config_open_default(cfg)
git_config_free cfg

' The same files and the repository's own:
code = git_repository_config(cfg, repo)
git_config_free cfg
```

See [**git_config_open_default**](../git2_config#git_config_open_default), [**git_repository_config**](../git2_repository#git_repository_config) and [**git_config_free**](../git2_config#git_config_free).

### One level

A repository's **git_config** reads a variable from the highest level that sets it, and writes to the repository's own file. To read or write the file of one level only, a program opens that level from the **git_config**:

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
git_repository_config cfg, repo

Dim systemCfg As git_config
Dim code As Long = git_config_open_level(systemCfg, cfg, GIT_CONFIG_LEVEL_SYSTEM)
' ...
git_config_free systemCfg
git_config_free cfg
```

**git_config_open_level** returns **GIT_ENOTFOUND** when the **git_config** has no file of that level. See [**git_config_open_level**](../git2_config#git_config_open_level) and [**git_config_level_t**](../git2_config#git_config_level_t).

## Reading a value

**git_config_get_entry** gives the address of a **git_config_entry**: the variable's name, its value as text, and the file it came from. The program reads it with `CType(Of git_config_entry)`, and gives it back to **git_config_entry_free** by its address:

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
git_repository_config cfg, repo

Dim name() As Byte = Utf8("diff.renames")
Dim p As LongPtr
If git_config_get_entry(p, cfg, VarPtr(name(0))) = 0 Then
    Dim entry As git_config_entry = CType(Of git_config_entry)(p)
    Debug.Print FromUtf8(entry.name) & " = " & FromUtf8(entry.value)
    Debug.Print "from " & FromUtf8(entry.origin_path)
    git_config_entry_free ByVal p
End If
git_config_free cfg
```

See [**git_config_get_entry**](../git2_config#git_config_get_entry), [**git_config_entry**](../git2_config#git_config_entry) and [**git_config_entry_free**](../git2_config#git_config_entry_free).

libgit2 can also convert the value to a number, a boolean or a copy of the text:

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
git_repository_config cfg, repo
Dim name() As Byte = Utf8("foo.bar")
Dim code As Long

Dim i32 As Long
code = git_config_get_int32(i32, cfg, VarPtr(name(0)))
Dim i64 As LongLong
code = git_config_get_int64(i64, cfg, VarPtr(name(0)))
Dim flag As Long    ' 0 for false, 1 for true
code = git_config_get_bool(flag, cfg, VarPtr(name(0)))
Dim text As git_buf
code = git_config_get_string_buf(text, cfg, VarPtr(name(0)))
Debug.Print FromUtf8(text.ptr)
git_buf_dispose text

git_config_free cfg
```

Each returns **GIT_ENOTFOUND** when the variable is not set, and another negative value when its text cannot be read as the type asked for. See [**git_config_get_int32**](../git2_config#git_config_get_int32), [**git_config_get_int64**](../git2_config#git_config_get_int64), [**git_config_get_bool**](../git2_config#git_config_get_bool) and [**git_config_get_string_buf**](../git2_config#git_config_get_string_buf).

### Text without a copy

**git_config_get_string** gives the address of the text that the configuration holds, and copies nothing. It reads only a snapshot: a copy of the configuration that does not change. The text belongs to the snapshot, and stays valid until the snapshot is freed.

```tb check_build projname=libgit2tb-samples-config
Dim snapshot As git_config
git_repository_config_snapshot snapshot, repo

Dim name() As Byte = Utf8("user.name")
Dim p As LongPtr
If git_config_get_string(p, snapshot, VarPtr(name(0))) = 0 Then Debug.Print FromUtf8(p)
git_config_free snapshot
```

See [**git_config_get_string**](../git2_config#git_config_get_string), [**git_repository_config_snapshot**](../git2_repository#git_repository_config_snapshot) and [**git_config_snapshot**](../git2_config#git_config_snapshot).

## Setting a value

These functions write to one file, which for a repository's configuration is the repository's own. To set a global or a system value, a program first opens that level with **git_config_open_level**, as [One level](#one-level) shows.

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
git_repository_config cfg, repo
Dim name() As Byte = Utf8("foo.bar")
Dim code As Long

code = git_config_set_int32(cfg, VarPtr(name(0)), 3)
code = git_config_set_int64(cfg, VarPtr(name(0)), 3)
code = git_config_set_bool(cfg, VarPtr(name(0)), 1)
Dim value() As Byte = Utf8("baz")
code = git_config_set_string(cfg, VarPtr(name(0)), VarPtr(value(0)))

git_config_free cfg
```

See [**git_config_set_int32**](../git2_config#git_config_set_int32), [**git_config_set_int64**](../git2_config#git_config_set_int64), [**git_config_set_bool**](../git2_config#git_config_set_bool) and [**git_config_set_string**](../git2_config#git_config_set_string).

## Variables with several values

Some variables can have more than one value, such as `core.gitProxy`. **git_config_set_multivar** replaces each value that matches a regular expression, however many there are. To add a value, a program gives an expression that matches none of the values:

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
git_repository_config cfg, repo
Dim name() As Byte = Utf8("core.gitProxy")
Dim code As Long

' Replace each value that matches the expression.
Dim regexp() As Byte = Utf8(".*example\.com.*")
Dim value() As Byte = Utf8("'cat' for example.com")
code = git_config_set_multivar(cfg, VarPtr(name(0)), VarPtr(regexp(0)), VarPtr(value(0)))

' Add a value: no value matches "doesntexist", so none is replaced.
Dim noMatch() As Byte = Utf8("doesntexist")
Dim added() As Byte = Utf8("'foo bar' for example.com")
code = git_config_set_multivar(cfg, VarPtr(name(0)), VarPtr(noMatch(0)), VarPtr(added(0)))

git_config_free cfg
```

See [**git_config_set_multivar**](../git2_config#git_config_set_multivar).

### With a callback

**git_config_get_multivar_foreach** calls a callback for each value of the variable that matches a regular expression, or for each value when the expression is 0. The callback receives the entry, and the *payload*, here the address of a counter of the program's own:

```tb check_build projname=libgit2tb-samples-config slot=file
Module MultivarValues
    Public Type MultivarData
        Count As Long
    End Type

    ' A git_config_foreach_cb.
    Public Function OnValue CDecl(ByRef entry As git_config_entry, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Debug.Print FromUtf8(entry.value)
        CType(Of MultivarData)(payload).Count += 1
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
git_repository_config cfg, repo

Dim values As MultivarData
Dim name() As Byte = Utf8("core.gitProxy")
Dim code As Long = git_config_get_multivar_foreach(cfg, VarPtr(name(0)), 0, AddressOf MultivarValues.OnValue, VarPtr(values))
Debug.Print values.Count & " values"

git_config_free cfg
```

See [**git_config_get_multivar_foreach**](../git2_config#git_config_get_multivar_foreach) and [**git_config_foreach_cb**](../git2_config#git_config_foreach_cb).

### With an iterator

**git_config_multivar_iterator_new** gives the address of an iterator, which the program passes back with **ByVal** to **git_config_next** and **git_config_iterator_free**. **git_config_next** gives the address of each entry in turn, valid until its next call, and returns **GIT_ITEROVER** after the last one.

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
git_repository_config cfg, repo

Dim name() As Byte = Utf8("core.gitProxy")
Dim regexp() As Byte = Utf8("for example\.com$")
Dim iter As LongPtr
If git_config_multivar_iterator_new(iter, cfg, VarPtr(name(0)), VarPtr(regexp(0))) = 0 Then
    Dim p As LongPtr
    Do While git_config_next(p, ByVal iter) = 0
        Debug.Print FromUtf8(CType(Of git_config_entry)(p).value)
    Loop
    git_config_iterator_free ByVal iter
End If

git_config_free cfg
```

See [**git_config_multivar_iterator_new**](../git2_config#git_config_multivar_iterator_new), [**git_config_next**](../git2_config#git_config_next) and [**git_config_iterator_free**](../git2_config#git_config_iterator_free).

## Going through every variable

**git_config_iterator_new** gives an iterator over every variable of every level. A variable that several levels set appears once for each of them.

```tb check_build projname=libgit2tb-samples-config
Dim cfg As git_config
git_repository_config cfg, repo

Dim iter As LongPtr
If git_config_iterator_new(iter, cfg) = 0 Then
    Dim p As LongPtr
    Dim entry As git_config_entry
    Do While git_config_next(p, ByVal iter) = 0
        entry = CType(Of git_config_entry)(p)
        Debug.Print FromUtf8(entry.name) & " = " & FromUtf8(entry.value)
    Loop
    git_config_iterator_free ByVal iter
End If

git_config_free cfg
```

**git_config_iterator_glob_new** gives an iterator over the variables whose names match a regular expression. See [**git_config_iterator_new**](../git2_config#git_config_iterator_new) and [**git_config_iterator_glob_new**](../git2_config#git_config_iterator_glob_new).

## See Also

- [git2_config](../git2_config) module
- [git2_repository](../git2_repository) module
- [git2_buffer](../git2_buffer) module
- [libgit2tB Samples](.) -- the other subjects
