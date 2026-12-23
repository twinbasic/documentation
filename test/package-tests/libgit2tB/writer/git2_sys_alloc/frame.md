---
title: git2_sys_alloc
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_alloc
has_toc: false
---

# git2_sys_alloc module
{: .no_toc }

Replacing the functions with which libgit2 allocates and frees memory.

The declarations of libgit2's header `git2/sys/alloc.h`. libgit2's reference documents each name in C, under [git2/sys/alloc.h](https://libgit2.org/docs/reference/v1.9.1/sys/alloc/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_stdalloc_init_allocator_IsExported, ExportTests.git_win32_crtdbg_init_allocator_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_stdalloc_init_allocator**](#git_stdalloc_init_allocator) or [**git_win32_crtdbg_init_allocator**](#git_win32_crtdbg_init_allocator), which the package declares: a program that calls one compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists them all.

{{table:declares}}

## Callbacks

{{table:delegates}}

## Types

{{table:types}}

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
