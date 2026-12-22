---
title: git2_blob
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_blob
has_toc: false
---

# git2_blob module
{: .no_toc }

Reading the content of a blob, the object that holds the content of a file, and writing new blobs to the object database.

The declarations of libgit2's header `git2/blob.h`. libgit2's reference documents each name in C, under [git2/blob.h](https://libgit2.org/docs/reference/v1.9.1/blob/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_blob_create_from_buffer**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_create_from_buffer.html){: #git_blob_create_from_buffer } | Writes *len* bytes at *buffer* to the object database as a blob, and gives the blob's id in *id*. |
| [**git_blob_create_from_disk**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_create_from_disk.html){: #git_blob_create_from_disk } | Writes a file at any *path* to the object database as a blob, and gives the blob's id in *id*. The repository can be bare. |
| [**git_blob_create_from_stream**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_create_from_stream.html){: #git_blob_create_from_stream } | Gives in *out* the address of a **git_writestream** that writes a new blob to the object database, ended by **git_blob_create_from_stream_commit**. A *hintpath* other than 0 is the path that selects the filters applied to the content. |
| [**git_blob_create_from_stream_commit**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_create_from_stream_commit.html){: #git_blob_create_from_stream_commit } | Ends the write of a stream from **git_blob_create_from_stream**: frees the stream, and gives the new blob's id in *out*. |
| [**git_blob_create_from_workdir**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_create_from_workdir.html){: #git_blob_create_from_workdir } | Writes a file of the working folder, given by its path relative to that folder, to the object database as a blob, and gives the blob's id in *id*. The repository cannot be bare. |
| [**git_blob_data_is_binary**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_data_is_binary.html){: #git_blob_data_is_binary } | Returns 1 when the *len* bytes at *data* look like binary content, 0 when they do not, by the same test as **git_blob_is_binary**. |
| [**git_blob_dup**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_dup.html){: #git_blob_dup } | Gives a copy of a **git_blob** in *out*, freed with **git_blob_free**. |
| [**git_blob_filter**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_filter.html){: #git_blob_filter } | Fills *out* with the blob's content as a checkout would write it to the path *as_path*, after filters such as the conversion of line endings, freed with **git_buf_dispose**. *out* holds a copy, which stays valid after the blob is freed. |
| [**git_blob_filter_options_init**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_filter_options_init.html){: #git_blob_filter_options_init } | Fills a **git_blob_filter_options** with its default values; *version* is **GIT_BLOB_FILTER_OPTIONS_VERSION**. |
| [**git_blob_free**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_free.html){: #git_blob_free } | Frees a **git_blob**. |
| [**git_blob_id**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_id.html){: #git_blob_id } | Returns the address of the blob's id, a **git_oid**. |
| [**git_blob_is_binary**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_is_binary.html){: #git_blob_is_binary } | Returns 1 when the blob's content looks like binary content, 0 when it does not. |
| [**git_blob_lookup**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_lookup.html){: #git_blob_lookup } | Looks up the blob of an id in a repository: gives a new **git_blob** in *blob*, freed with **git_blob_free**. |
| [**git_blob_lookup_prefix**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_lookup_prefix.html){: #git_blob_lookup_prefix } | Looks up a blob by the first *len* hexadecimal digits of its id: gives a new **git_blob** in *blob*, freed with **git_blob_free**. |
| [**git_blob_owner**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_owner.html){: #git_blob_owner } | Returns the **git_repository** that holds the blob. |
| [**git_blob_rawcontent**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_rawcontent.html){: #git_blob_rawcontent } | Returns the address of the blob's content, or 0 on an error. The content belongs to the blob, and **git_blob_rawsize** gives its length. |
| [**git_blob_rawsize**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_rawsize.html){: #git_blob_rawsize } | Returns the size of the blob's content in bytes. |

## Types

| Name | Description |
|------|-------------|
| [**git_blob_filter_options**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_filter_options.html){: #git_blob_filter_options } | The options of **git_blob_filter**, filled by **git_blob_filter_options_init**. **flags** is a combination of **git_blob_filter_flag_t** values, and **attr_commit_id** is the commit whose attributes apply with **GIT_BLOB_FILTER_ATTRIBUTES_FROM_COMMIT**. **commit_id** is an older field for the same commit, which holds its id's address; when it is not 0, it is used in place of **attr_commit_id**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_blob_filter_flag_t**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob_filter_flag_t.html){: #git_blob_filter_flag_t } | The flags of **git_blob_filter_options.flags**. **GIT_BLOB_FILTER_CHECK_FOR_BINARY** (1), set by default, gives no content at all for a blob that looks binary. The others choose which `.gitattributes` files apply, such as **GIT_BLOB_FILTER_ATTRIBUTES_FROM_HEAD** (4), the one of the HEAD commit. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_BLOB_FILTER_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/blob/GIT_BLOB_FILTER_OPTIONS_VERSION.html){: #GIT_BLOB_FILTER_OPTIONS_VERSION } | `1` | The version of **git_blob_filter_options**, to give **git_blob_filter_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
