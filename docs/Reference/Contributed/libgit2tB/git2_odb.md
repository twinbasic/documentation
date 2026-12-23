---
title: git2_odb
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_odb
has_toc: false
---

# git2_odb module
{: .no_toc }

Reading and writing the objects of an object database directly, and choosing the backends that store them.

The declarations of libgit2's header `git2/odb.h`. libgit2's reference documents each name in C, under [git2/odb.h](https://libgit2.org/docs/reference/v1.9.1/odb/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_odb_add_alternate**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_add_alternate.html){: #git_odb_add_alternate } | Adds a backend to an object database as an alternate: alternates are searched after every main backend, and never written to. Backends of a higher *priority* are searched first. |
| [**git_odb_add_backend**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_add_backend.html){: #git_odb_add_backend } | Adds a backend, such as one of **git_odb_backend_loose** or **git_odb_backend_pack**, to an object database. Backends of a higher *priority* are searched first. |
| [**git_odb_add_disk_alternate**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_add_disk_alternate.html){: #git_odb_add_disk_alternate } | Adds the objects folder at *path* to an object database as an alternate, which is searched after every main backend and never written to. |
| [**git_odb_exists**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_exists.html){: #git_odb_exists } | Returns 1 when the object database holds the object of id *id*, 0 when it does not. |
| [**git_odb_exists_ext**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_exists_ext.html){: #git_odb_exists_ext } | Returns 1 when the object database holds the object of id *id*, 0 when it does not; *flags* is a combination of **git_odb_lookup_flags_t** values. |
| [**git_odb_exists_prefix**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_exists_prefix.html){: #git_odb_exists_prefix } | Looks for the one object whose id starts with the first *len* hexadecimal digits of *short_id*, and gives its full id in *out*. Returns **GIT_ENOTFOUND** when no object matches, **GIT_EAMBIGUOUS** when several do. |
| [**git_odb_expand_ids**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_expand_ids.html){: #git_odb_expand_ids } | Completes the *count* abbreviated ids of an array of **git_odb_expand_id** that starts at *ids*: an id that matches one object, of the type given if any, gets its full id, length and type, and the others are set to zeros. |
| [**git_odb_foreach**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_foreach.html){: #git_odb_foreach } | Calls *cb* for each object of the object database, with *payload*. Returns the callback's result when it is not 0, which stops the iteration. |
| [**git_odb_free**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_free.html){: #git_odb_free } | Frees a **git_odb**. Does nothing when *db* is 0. |
| [**git_odb_get_backend**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_get_backend.html){: #git_odb_get_backend } | Gives in *out* the address of the **git_odb_backend** at position *pos* of the object database. Returns **GIT_ENOTFOUND** when there is no such position. |
| [**git_odb_hash**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_hash.html){: #git_odb_hash } | Gives in *oid* the id that *len* bytes at *data* would have as an object of type *object_type*, without writing it. |
| [**git_odb_hashfile**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_hashfile.html){: #git_odb_hashfile } | Gives in *oid* the id that the content of the file at *path* would have as an object of type *object_type*, without applying any filter. **git_repository_hashfile** applies them. |
| [**git_odb_new**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_new.html){: #git_odb_new } | Gives a new **git_odb** with no backend in *odb*, freed with **git_odb_free**. It reads and writes nothing until a backend is added with **git_odb_add_backend**. |
| [**git_odb_num_backends**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_num_backends.html){: #git_odb_num_backends } | Returns the number of backends of an object database. |
| [**git_odb_object_data**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_object_data.html){: #git_odb_object_data } | Returns the address of an object's data, uncompressed and without its header. The data belongs to the object. |
| [**git_odb_object_dup**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_object_dup.html){: #git_odb_object_dup } | Gives a copy of a **git_odb_object** in *dest*, freed with **git_odb_object_free**. The copy has the same address as *source*, and both are freed. |
| [**git_odb_object_free**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_object_free.html){: #git_odb_object_free } | Frees a **git_odb_object**. |
| [**git_odb_object_id**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_object_id.html){: #git_odb_object_id } | Returns the address of the object's id, a **git_oid**. |
| [**git_odb_object_size**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_object_size.html){: #git_odb_object_size } | Returns the size in bytes of the object's data, as **git_odb_object_data** gives it. |
| [**git_odb_object_type**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_object_type.html){: #git_odb_object_type } | Returns the type of an object, a **git_object_t** value. |
| [**git_odb_open**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_open.html){: #git_odb_open } | Gives in *odb_out* a new **git_odb** for the objects folder *objects_dir*, freed with **git_odb_free**. It has the two usual backends: one for loose object files and one for pack files. |
| [**git_odb_open_rstream**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_open_rstream.html){: #git_odb_open_rstream } | Gives in *out* the address of a **git_odb_stream** that reads the object of id *oid*, and its length and type in *len* and *type*. Most backends cannot read an object as a stream; **git_odb_read** works with every backend. |
| [**git_odb_open_wstream**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_open_wstream.html){: #git_odb_open_wstream } | Gives in *out* the address of a **git_odb_stream** that writes a new object of type *type* and of *size* bytes, freed with **git_odb_stream_free**. The object is written only when **git_odb_stream_finalize_write** succeeds. |
| [**git_odb_read**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_read.html){: #git_odb_read } | Reads the object of id *id* from the object database: gives a new **git_odb_object** in *obj*, freed with **git_odb_object_free**. Returns **GIT_ENOTFOUND** when there is no such object. |
| [**git_odb_read_header**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_read_header.html){: #git_odb_read_header } | Gives the size and the type of an object in *len_out* and *type_out*. Most backends read the whole object to do it. Returns **GIT_ENOTFOUND** when there is no such object. |
| [**git_odb_read_prefix**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_read_prefix.html){: #git_odb_read_prefix } | Reads the one object whose id starts with the first *len* hexadecimal digits of *short_id*: gives a new **git_odb_object** in *obj*, freed with **git_odb_object_free**. The rest of *short_id* is zeros. Returns **GIT_ENOTFOUND** when no object matches, **GIT_EAMBIGUOUS** when several do. |
| [**git_odb_refresh**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_refresh.html){: #git_odb_refresh } | Reloads an object database's indexes from disk, for files another program added. A lookup that fails does it by itself. |
| [**git_odb_set_commit_graph**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_set_commit_graph.html){: #git_odb_set_commit_graph } | Gives an object database a **git_commit_graph**, which then belongs to libgit2: the program does not free it. A *cgraph* of 0 removes it. |
| [**git_odb_stream_finalize_write**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_stream_finalize_write.html){: #git_odb_stream_finalize_write } | Ends a write stream from **git_odb_open_wstream**: the object is added to the database, and its id is given in *out*. Fails when the stream received a number of bytes other than the size it was opened with. |
| [**git_odb_stream_free**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_stream_free.html){: #git_odb_stream_free } | Frees a **git_odb_stream**. |
| [**git_odb_stream_read**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_stream_read.html){: #git_odb_stream_read } | Reads up to *len* bytes from a read stream into *buffer*. Returns the number of bytes read, or a negative error code. |
| [**git_odb_stream_write**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_stream_write.html){: #git_odb_stream_write } | Writes *len* bytes at *buffer* to a write stream from **git_odb_open_wstream**. Fails when the bytes written exceed the size the stream was opened with. |
| [**git_odb_write**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_write.html){: #git_odb_write } | Writes *len* bytes at *data* to the object database as an object of type *type*, and gives its id in *out*. A write stream from **git_odb_open_wstream** uses less memory for a large object. |
| [**git_odb_write_multi_pack_index**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_write_multi_pack_index.html){: #git_odb_write_multi_pack_index } | Writes a `multi-pack-index` file beside the pack files of the object database: one index of every object of every pack. |
| [**git_odb_write_pack**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_write_pack.html){: #git_odb_write_pack } | Gives in *out* the address of a **git_odb_writepack**, which writes a pack file to the object database. *progress_cb* is called with *progress_payload* to report progress. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_odb_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_foreach_cb.html){: #git_odb_foreach_cb } | The callback that **git_odb_foreach** calls for each object, with its id and the payload; a result other than 0 stops it. |

## Types

| Name | Description |
|------|-------------|
| [**git_odb_expand_id**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_expand_id.html){: #git_odb_expand_id } | One abbreviated id for **git_odb_expand_ids**, which completes its three fields. **length** is the number of hexadecimal digits of **id**, and **type** is the type of object wanted, 0 or **GIT_OBJECT_ANY** for any. |
| [**git_odb_options**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_options.html){: #git_odb_options } | Options of an object database. **oid_type** is the kind of object id, 0 for the default, SHA-1. Only a libgit2 built with SHA-256 support takes them, in versions of **git_odb_new** and **git_odb_open** that the package does not declare. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_odb_lookup_flags_t**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_lookup_flags_t.html){: #git_odb_lookup_flags_t } | The flags of **git_odb_exists_ext**: **GIT_ODB_LOOKUP_NO_REFRESH** (1) does not reload the database when the object is not found, which suits a series of lookups of objects that may not exist. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_ODB_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/odb/GIT_ODB_OPTIONS_VERSION.html){: #GIT_ODB_OPTIONS_VERSION } | `1` | The version of **git_odb_options**, for its **version** field. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
