---
title: git2_credential_helpers
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_credential_helpers
has_toc: false
---

# git2_credential_helpers module
{: .no_toc }

A ready-made credential callback that answers with a user name and password.

The declarations of libgit2's header `git2/credential_helpers.h`. libgit2's reference documents each name in C, under [git2/credential_helpers.h](https://libgit2.org/docs/reference/v1.9.1/credential_helpers/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: bug addressof-declare-calls-nothing -->
> [!WARNING] BETA 1064
> [**git_credential_userpass**](#git_credential_userpass) is meant to be given as a credentials callback, and `AddressOf` it compiles, but the address it gives calls nothing and returns 0. A program gives `AddressOf` a procedure of its own that calls it ([Callbacks](Calling#callbacks); [libgit2's own callback](Samples/Authentication#libgit2s-own-callback)).

{{table:declares}}

## Types

{{table:types}}

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
