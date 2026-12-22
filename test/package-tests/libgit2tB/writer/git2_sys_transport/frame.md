---
title: git2_sys_transport
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_transport
has_toc: false
---

# git2_sys_transport module
{: .no_toc }

Transports, the structures through which libgit2 talks to a remote: the ones libgit2 has, and the means to register a program's own.

The declarations of libgit2's header `git2/sys/transport.h`. libgit2's reference documents each name in C, under [git2/sys/transport.h](https://libgit2.org/docs/reference/v1.9.1/sys/transport/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_transport_dummy_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_transport_dummy**](#git_transport_dummy), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists the nine.

{{table:declares}}

## Callbacks

{{table:delegates}}

## Types

{{table:types}}

## Enumerations

{{table:enums}}

## Constants

{{table:consts}}

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
