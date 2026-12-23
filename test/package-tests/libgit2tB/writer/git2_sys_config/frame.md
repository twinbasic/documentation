---
title: git2_sys_config
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_config
has_toc: false
---

# git2_sys_config module
{: .no_toc }

Custom configuration backends: the structure a program fills to store configuration its own way, and the functions that add such a backend to a configuration.

The declarations of libgit2's header `git2/sys/config.h`. libgit2's reference documents each name in C, under [git2/sys/config.h](https://libgit2.org/docs/reference/v1.9.1/sys/config/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_config_backend_from_string_IsExported, ExportTests.git_config_backend_from_values_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_config_backend_from_string**](#git_config_backend_from_string) or [**git_config_backend_from_values**](#git_config_backend_from_values), which the package declares: a program that calls one compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists them all.

{{table:declares}}

## Callbacks

{{table:delegates}}

## Types

{{table:types}}

## Constants

{{table:consts}}

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
