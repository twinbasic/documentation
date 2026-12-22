---
title: git2_proxy
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_proxy
has_toc: false
---

# git2_proxy module
{: .no_toc }

The options of a connection to a remote through a proxy.

The declarations of libgit2's header `git2/proxy.h`. libgit2's reference documents each name in C, under [git2/proxy.h](https://libgit2.org/docs/reference/v1.9.1/proxy/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_proxy_options_init**](https://libgit2.org/docs/reference/v1.9.1/proxy/git_proxy_options_init.html){: #git_proxy_options_init } | Fills *opts* with the default options; *version* is **GIT_PROXY_OPTIONS_VERSION**. |

## Types

| Name | Description |
|------|-------------|
| [**git_proxy_options**](https://libgit2.org/docs/reference/v1.9.1/proxy/git_proxy_options.html){: #git_proxy_options } | The options of a connection through a proxy: **type**, a **git_proxy_t** value, **url**, the address of the proxy's URL in UTF-8, and the callbacks **credentials** and **certificate_check**, which receive **payload**. Fill it with **git_proxy_options_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_proxy_t**](https://libgit2.org/docs/reference/v1.9.1/proxy/git_proxy_t.html){: #git_proxy_t } | Which proxy a connection uses: **GIT_PROXY_NONE** (0) for none, **GIT_PROXY_AUTO** (1) for the one Git's configuration names, or **GIT_PROXY_SPECIFIED** (2) for the URL in **git_proxy_options.url**. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_PROXY_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/proxy/GIT_PROXY_OPTIONS_VERSION.html){: #GIT_PROXY_OPTIONS_VERSION } | `1` | The version of **git_proxy_options**, to give **git_proxy_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
