---
title: git2_sys_midx
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_midx
has_toc: false
---

# git2_sys_midx module
{: .no_toc }

Writing multi-pack-index files, which index the objects of several pack files at once.

The declarations of libgit2's header `git2/sys/midx.h`. libgit2's reference documents each name in C, under [git2/sys/midx.h](https://libgit2.org/docs/reference/v1.9.1/sys/midx/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_midx_writer_options_init_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_midx_writer_options_init**](#git_midx_writer_options_init), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists the nine.

| Name | Description |
|------|-------------|
| [**git_midx_writer_add**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/git_midx_writer_add.html){: #git_midx_writer_add } | Adds the pack index file *idx_path*, a `.idx` file, to a multi-pack-index writer. |
| [**git_midx_writer_commit**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/git_midx_writer_commit.html){: #git_midx_writer_commit } | Writes the `multi-pack-index` file of a multi-pack-index writer. |
| [**git_midx_writer_dump**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/git_midx_writer_dump.html){: #git_midx_writer_dump } | Fills *midx* with the content of the `multi-pack-index` file, instead of writing the file, to be freed with **git_buf_dispose**. |
| [**git_midx_writer_free**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/git_midx_writer_free.html){: #git_midx_writer_free } | Frees a **git_midx_writer**. |
| [**git_midx_writer_new**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/git_midx_writer_new.html){: #git_midx_writer_new } | Gives in *out* a new **git_midx_writer** for the folder *pack_dir*, which holds the `.pack` and `.idx` files and receives the `multi-pack-index` file; it is freed with **git_midx_writer_free**. |
| [**git_midx_writer_options_init**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/git_midx_writer_options_init.html){: #git_midx_writer_options_init } | Fills a **git_midx_writer_options** with the default values; *version* is **GIT_MIDX_WRITER_OPTIONS_VERSION**. |

## Types

| Name | Description |
|------|-------------|
| [**git_midx_writer_options**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/git_midx_writer_options.html){: #git_midx_writer_options } | The options of a multi-pack-index writer, which hold only **version**. No function of the package takes it but **git_midx_writer_options_init**. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_MIDX_WRITER_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/GIT_MIDX_WRITER_OPTIONS_VERSION.html){: #GIT_MIDX_WRITER_OPTIONS_VERSION } | `1` | The version of **git_midx_writer_options**, to give **git_midx_writer_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
