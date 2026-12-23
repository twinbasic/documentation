---
title: git2_sys_diff
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_diff
has_toc: false
---

# git2_sys_diff module
{: .no_toc }

Counts of the work a diff did, and two line callbacks of libgit2's own that print a diff to a buffer or a file.

The declarations of libgit2's header `git2/sys/diff.h`. libgit2's reference documents each name in C, under [git2/sys/diff.h](https://libgit2.org/docs/reference/v1.9.1/sys/diff/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: bug addressof-declare-calls-nothing -->
> [!WARNING] BETA 1064
> [**git_diff_print_callback__to_buf**](#git_diff_print_callback__to_buf) and [**git_diff_print_callback__to_file_handle**](#git_diff_print_callback__to_file_handle) are meant to be given as the callback of **git_diff_print** or **git_patch_print**, and `AddressOf` either compiles, but the address it gives calls nothing and returns 0. A program gives `AddressOf` a procedure of its own that calls the function ([Callbacks](Calling#callbacks)).

{{table:declares}}

## Types

{{table:types}}

## Constants

{{table:consts}}

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
