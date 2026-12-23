---
title: git2_sys_openssl
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_openssl
has_toc: false
---

# git2_sys_openssl module
{: .no_toc }

Setting up OpenSSL's locks, for a libgit2 built with OpenSSL and used from several threads.

The declarations of libgit2's header `git2/sys/openssl.h`. libgit2's reference documents each name in C, under [git2/sys/openssl.h](https://libgit2.org/docs/reference/v1.9.1/sys/openssl/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_openssl_set_locking**](https://libgit2.org/docs/reference/v1.9.1/sys/openssl/git_openssl_set_locking.html){: #git_openssl_set_locking } | Sets up the locks that older versions of OpenSSL need to be used from several threads. Returns -1 when libgit2 is built without OpenSSL or without threads. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
