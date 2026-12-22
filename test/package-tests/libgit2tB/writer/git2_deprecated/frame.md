---
title: git2_deprecated
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_deprecated
has_toc: false
---

# git2_deprecated module
{: .no_toc }

Names and functions that libgit2 has replaced, kept so that code written for its older versions still works.

The declarations of libgit2's header `git2/deprecated.h`. libgit2's reference documents each name in C, under [git2/deprecated.h](https://libgit2.org/docs/reference/v1.9.1/deprecated/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_diff_patchid_init_options_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_diff_patchid_init_options**](#git_diff_patchid_init_options), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists the nine.

{{table:declares}}

## Callbacks

{{table:delegates}}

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
