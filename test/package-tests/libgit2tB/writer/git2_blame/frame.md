---
title: git2_blame
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_blame
has_toc: false
---

# git2_blame module
{: .no_toc }

Blame: which commit last changed each line of a file.

The declarations of libgit2's header `git2/blame.h`. libgit2's reference documents each name in C, under [git2/blame.h](https://libgit2.org/docs/reference/v1.9.1/blame/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_blame_file_from_buffer_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_blame_file_from_buffer**](#git_blame_file_from_buffer), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists them all.

{{table:declares}}

## Types

{{table:types}}

## Enumerations

{{table:enums}}

## Constants

{{table:consts}}

## Aliases

{{table:aliases}}

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
