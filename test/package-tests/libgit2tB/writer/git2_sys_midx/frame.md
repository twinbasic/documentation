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
> libgit2 1.9.1's DLL does not export [**git_midx_writer_options_init**](#git_midx_writer_options_init), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists them all.

{{table:declares}}

## Types

{{table:types}}

## Constants

{{table:consts}}

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
