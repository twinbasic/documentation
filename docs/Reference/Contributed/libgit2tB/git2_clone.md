---
title: git2_clone
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_clone
has_toc: false
---

# git2_clone module
{: .no_toc }

Cloning a repository: making a new local repository from a remote one, and checking out its files.

The declarations of libgit2's header `git2/clone.h`. libgit2's reference documents each name in C, under [git2/clone.h](https://libgit2.org/docs/reference/v1.9.1/clone/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_clone**](https://libgit2.org/docs/reference/v1.9.1/clone/git_clone.html){: #git_clone } | Clones the repository at *url* into the folder *local_path*, with the options in *options*, and gives the new repository in *out*, a **git_repository** freed with **git_repository_free**. When a callback of the options returns a value other than 0, the clone stops and returns that value. |
| [**git_clone_options_init**](https://libgit2.org/docs/reference/v1.9.1/clone/git_clone_options_init.html){: #git_clone_options_init } | Fills a **git_clone_options** with its default values; *version* is **GIT_CLONE_OPTIONS_VERSION**. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_remote_create_cb**](https://libgit2.org/docs/reference/v1.9.1/clone/git_remote_create_cb.html){: #git_remote_create_cb } | The type of **git_clone_options.remote_cb**: a function that creates the remote a clone fetches from, in place of **git_clone**. It takes the arguments of **git_remote_create** and the payload of the options, and gives the new **git_remote** in *out*. |
| [**git_repository_create_cb**](https://libgit2.org/docs/reference/v1.9.1/clone/git_repository_create_cb.html){: #git_repository_create_cb } | The type of **git_clone_options.repository_cb**: a function that creates the repository a clone fills, in place of **git_clone**. It takes the folder, whether the repository is bare, and the payload of the options, and gives the new **git_repository** in *out*. |

## Types

| Name | Description |
|------|-------------|
| [**git_clone_options**](https://libgit2.org/docs/reference/v1.9.1/clone/git_clone_options.html){: #git_clone_options } | The options of **git_clone**: the options of the checkout (**checkout_opts**) and of the fetch (**fetch_opts**), **bare** for a repository without a working folder, **checkout_branch**, the branch to check out, and **local**, a **git_clone_local_t** value. Fill it with **git_clone_options_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_clone_local_t**](https://libgit2.org/docs/reference/v1.9.1/clone/git_clone_local_t.html){: #git_clone_local_t } | Whether a clone from the same machine copies the object database instead of fetching. **GIT_CLONE_LOCAL_AUTO** (0), the default, copies for a local path and fetches for a `file://` URL; **GIT_CLONE_LOCAL** (1) copies for both; **GIT_CLONE_NO_LOCAL** (2) always fetches; **GIT_CLONE_LOCAL_NO_LINKS** (3) copies without making hard links. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_CLONE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/clone/GIT_CLONE_OPTIONS_VERSION.html){: #GIT_CLONE_OPTIONS_VERSION } | `1` | The version of **git_clone_options**, to give **git_clone_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
