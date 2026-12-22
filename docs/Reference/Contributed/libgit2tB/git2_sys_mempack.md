---
title: git2_sys_mempack
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_mempack
has_toc: false
---

# git2_sys_mempack module
{: .no_toc }

An object database backend that keeps new objects in memory until a program writes them out as a pack file.

The declarations of libgit2's header `git2/sys/mempack.h`. libgit2's reference documents each name in C, under [git2/sys/mempack.h](https://libgit2.org/docs/reference/v1.9.1/sys/mempack/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_mempack_dump**](https://libgit2.org/docs/reference/v1.9.1/sys/mempack/git_mempack_dump.html){: #git_mempack_dump } | Fills *pack* with a pack file of every object that the mempack backend keeps in memory, to be freed with **git_buf_dispose**. The program makes the pack file part of the repository, by writing it to disk for example, before it calls **git_mempack_reset**. |
| [**git_mempack_new**](https://libgit2.org/docs/reference/v1.9.1/sys/mempack/git_mempack_new.html){: #git_mempack_new } | Gives in *out* the address of a new mempack backend, a **git_odb_backend** that keeps the objects written to it in memory. Added to an object database with **git_odb_add_backend** at the highest priority, it receives every write, and serves reads of what it holds. |
| [**git_mempack_object_count**](https://libgit2.org/docs/reference/v1.9.1/sys/mempack/git_mempack_object_count.html){: #git_mempack_object_count } | Gives in *count* the number of objects that the mempack backend holds. |
| [**git_mempack_reset**](https://libgit2.org/docs/reference/v1.9.1/sys/mempack/git_mempack_reset.html){: #git_mempack_reset } | Removes every object from the mempack backend. A program calls it once the pack file of **git_mempack_dump** is in the repository, or without a dump to discard the objects written since the last reset. |
| [**git_mempack_write_thin_pack**](https://libgit2.org/docs/reference/v1.9.1/sys/mempack/git_mempack_write_thin_pack.html){: #git_mempack_write_thin_pack } | Inserts the objects of the mempack backend into the **git_packbuilder** *pb*, to make a thin pack file: one that leaves out the objects they refer to. It writes no file, which **git_packbuilder_write_buf** does, and keeps the objects in the backend. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
