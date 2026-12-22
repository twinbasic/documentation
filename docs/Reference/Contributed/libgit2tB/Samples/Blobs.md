---
title: Blobs
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Blobs
has_toc: false
libgit2_attribution: true
---

# Blobs
{: .no_toc }

Looking up a blob, the object that holds the content of a file, reading its content, and creating a blob.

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

## Looking up a blob

```tb check_build projname=libgit2tb-samples-blobs
Dim oid As git_oid   ' the id of the blob
Dim blob As git_blob
Dim code As Long = git_blob_lookup(blob, repo, oid)
' ...
git_blob_free blob
```

See [**git_blob_lookup**](../git2_blob#git_blob_lookup) and [**git_blob_free**](../git2_blob#git_blob_free).

## Content

**git_blob_rawcontent** gives the address of the blob's content, as Git stores it, and **git_blob_rawsize** its length in bytes. The content belongs to the blob, so the program copies it before it frees the blob:

```tb check_build projname=libgit2tb-samples-blobs
Dim blob As git_blob   ' a blob, looked up as above
Dim size As LongLong = git_blob_rawsize(blob)
Dim content() As Byte
If size > 0 Then
    ReDim content(0 To CLng(size) - 1)
    vbaCopyBytes CLng(size), VarPtr(content(0)), git_blob_rawcontent(blob)
    Debug.Print StrConv(content, vbFromUTF8)   ' when the file is UTF-8 text
End If
```

### Filtered content

**git_blob_filter** gives the content as a checkout writes it into the working folder: after the filters, such as the conversion of line endings, that the attributes of a path choose. The content is in a **git_buf**, which the program frees with **git_buf_dispose**:

```tb check_build projname=libgit2tb-samples-blobs
Dim blob As git_blob   ' a blob, looked up as above
Dim opts As git_blob_filter_options
git_blob_filter_options_init opts, GIT_BLOB_FILTER_OPTIONS_VERSION

Dim filtered As git_buf
Dim path() As Byte = Utf8("README.md")   ' the path whose attributes choose the filters
Dim code As Long = git_blob_filter(filtered, blob, VarPtr(path(0)), opts)
If code = 0 And filtered.size > 0 Then
    Dim content() As Byte
    ReDim content(0 To CLng(filtered.size) - 1)
    vbaCopyBytes CLng(filtered.size), VarPtr(content(0)), filtered.ptr
End If
git_buf_dispose filtered
```

The default options include **GIT_BLOB_FILTER_CHECK_FOR_BINARY**: when the blob's content looks binary, libgit2 applies no filter and the buffer stays empty. When no filter applies to the path, the buffer holds the blob's own content, so the program frees the blob only after the buffer.

See [**git_blob_rawsize**](../git2_blob#git_blob_rawsize), [**git_blob_rawcontent**](../git2_blob#git_blob_rawcontent), [**git_blob_filter**](../git2_blob#git_blob_filter) and [**git_blob_filter_options**](../git2_blob#git_blob_filter_options).

## Creating a blob

Each of these functions writes a new blob to the object database, and gives its id in `oid`:

```tb check_build projname=libgit2tb-samples-blobs
Dim oid As git_oid
Dim code As Long

' A file of the working folder, by its path relative to that folder.
Dim relativePath() As Byte = Utf8("README.md")
code = git_blob_create_from_workdir(oid, repo, VarPtr(relativePath(0)))

' A file in any folder.
Dim path() As Byte = Utf8("C:\Windows\System32\drivers\etc\hosts")
code = git_blob_create_from_disk(oid, repo, VarPtr(path(0)))

' Bytes in memory: here text as UTF-8. UBound is the number of bytes
' without the zero byte at the end of what Utf8 returns.
Dim text() As Byte = Utf8("# Hello there!")
code = git_blob_create_from_buffer(oid, repo, VarPtr(text(0)), UBound(text))
```

A bare repository has no working folder, so **git_blob_create_from_workdir** needs one that is not bare.

See [**git_blob_create_from_workdir**](../git2_blob#git_blob_create_from_workdir), [**git_blob_create_from_disk**](../git2_blob#git_blob_create_from_disk) and [**git_blob_create_from_buffer**](../git2_blob#git_blob_create_from_buffer).

## See Also

- [git2_blob](../git2_blob) module
- [git2_buffer](../git2_buffer) module
- [libgit2tB Samples](.) -- the other subjects
