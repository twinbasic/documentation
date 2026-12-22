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

| Name | Description |
|------|-------------|
| [**git_stdalloc_init_allocator**](https://libgit2.org/docs/reference/v1.9.1/sys/alloc/git_stdalloc_init_allocator.html){: #git_stdalloc_init_allocator } | Fills *allocator* with the functions of libgit2's standard allocator, `stdalloc`. |
| [**git_win32_crtdbg_init_allocator**](https://libgit2.org/docs/reference/v1.9.1/sys/alloc/git_win32_crtdbg_init_allocator.html){: #git_win32_crtdbg_init_allocator } | Fills *allocator* with the functions of libgit2's allocator for the debug C run-time library of Microsoft's compiler, `crtdbg`, which only a libgit2 built with `MSVC_CRTDBG` has. |

## Callbacks

| Name | Description |
|------|-------------|
| **git_allocator_gfree_cb**{: #git_allocator_gfree_cb } | The type of **git_allocator.gfree**: frees the block at *ptr*, and does nothing when *ptr* is 0. |
| **git_allocator_gmalloc_cb**{: #git_allocator_gmalloc_cb } | The type of **git_allocator.gmalloc**: allocates *n* bytes and returns their address. *file* and *line* name the place in libgit2's source that asks. |
| **git_allocator_grealloc_cb**{: #git_allocator_grealloc_cb } | The type of **git_allocator.grealloc**: replaces the block at *ptr* with one of *size* bytes and returns the new block's address, or allocates a new block when *ptr* is 0. *file* and *line* name the place in libgit2's source that asks. |

## Types

| Name | Description |
|------|-------------|
| [**git_allocator**](https://libgit2.org/docs/reference/v1.9.1/sys/alloc/git_allocator.html){: #git_allocator } | A memory allocator for libgit2: the functions **gmalloc**, **grealloc** and **gfree**, which must all be set. **git_libgit2_opts** with **GIT_OPT_SET_ALLOCATOR** makes it the allocator libgit2 uses. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
