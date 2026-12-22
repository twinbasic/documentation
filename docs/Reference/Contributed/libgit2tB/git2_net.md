---
title: git2_net
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_net
has_toc: false
---

# git2_net module
{: .no_toc }

The direction of a connection to a remote, and the references that a remote advertises.

The declarations of libgit2's header `git2/net.h`. libgit2's reference documents each name in C, under [git2/net.h](https://libgit2.org/docs/reference/v1.9.1/net/index.html), and a name below links to its page there.

* TOC
{:toc}

## Types

| Name | Description |
|------|-------------|
| [**git_remote_head**](https://libgit2.org/docs/reference/v1.9.1/net/git_remote_head.html){: #git_remote_head } | A reference that a remote advertises, as **git_remote_ls** gives it: **name**, the address of its name in UTF-8, **oid**, the id it points to, **symref_target**, the name of the reference it points to when the server gives one, and **local**, 1 when the object is already in the local repository. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_direction**](https://libgit2.org/docs/reference/v1.9.1/net/git_direction.html){: #git_direction } | The direction of a connection to a remote: **GIT_DIRECTION_FETCH** (0) or **GIT_DIRECTION_PUSH** (1). |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_DEFAULT_PORT**](https://libgit2.org/docs/reference/v1.9.1/net/GIT_DEFAULT_PORT.html){: #GIT_DEFAULT_PORT } | `"9418"` | The default port of the `git://` protocol, as text. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
