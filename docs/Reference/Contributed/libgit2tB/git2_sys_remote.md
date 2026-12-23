---
title: git2_sys_remote
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_remote
has_toc: false
---

# git2_sys_remote module
{: .no_toc }

For custom transports: the capabilities of a remote, and freeing what libgit2 set in a remote's connection options.

The declarations of libgit2's header `git2/sys/remote.h`. libgit2's reference documents each name in C, under [git2/sys/remote.h](https://libgit2.org/docs/reference/v1.9.1/sys/remote/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_remote_connect_options_dispose**](https://libgit2.org/docs/reference/v1.9.1/sys/remote/git_remote_connect_options_dispose.html){: #git_remote_connect_options_dispose } | Frees the memory that the fields of a **git_remote_connect_options** point to, when **git_transport_remote_connect_options** filled the structure. It does not free the structure itself. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_remote_capability_t**](https://libgit2.org/docs/reference/v1.9.1/sys/remote/git_remote_capability_t.html){: #git_remote_capability_t } | The capabilities of a remote, as flags that the **git_transport.capabilities** callback of a transport gives: **GIT_REMOTE_CAPABILITY_TIP_OID** (1), fetching an object the remote advertises by its id; **GIT_REMOTE_CAPABILITY_REACHABLE_OID** (2), fetching a single reachable object by its id; **GIT_REMOTE_CAPABILITY_PUSH_OPTIONS** (4), accepting push options. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
