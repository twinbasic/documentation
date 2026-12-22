---
title: git2_checkout
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_checkout
has_toc: false
---

# git2_checkout module
{: .no_toc }

Checkout: updating the index and the working folder to match HEAD, the index or a tree.

The declarations of libgit2's header `git2/checkout.h`. libgit2's reference documents each name in C, under [git2/checkout.h](https://libgit2.org/docs/reference/v1.9.1/checkout/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_checkout_head**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_head.html){: #git_checkout_head } | Updates the index and the working folder to match the commit that HEAD points to, with the options in *opts*, or `ByVal vbNullPtr` for the defaults. Returns **GIT_EUNBORNBRANCH** when HEAD names a branch that has no commit yet. |
| [**git_checkout_index**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_index.html){: #git_checkout_index } | Updates the working folder to match *index*, or the repository's index when *index* is 0, with the options in *opts*. |
| [**git_checkout_options_init**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_options_init.html){: #git_checkout_options_init } | Fills a **git_checkout_options** with its default values; *version* is **GIT_CHECKOUT_OPTIONS_VERSION**. |
| [**git_checkout_tree**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_tree.html){: #git_checkout_tree } | Updates the index and the working folder to match *treeish*, a commit, a tag or a tree, or HEAD when it is 0, with the options in *opts*. It does not change HEAD: **git_repository_set_head** does. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_checkout_notify_cb**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_notify_cb.html){: #git_checkout_notify_cb } | The callback in **git_checkout_options.notify_cb**, which a checkout calls before it changes any file, for each file in a case that **notify_flags** selects: it receives the case *why*, the *path*, and the file as it is in the baseline, the target and the working folder. A result other than 0 cancels the checkout, which returns that value. |
| [**git_checkout_perfdata_cb**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_perfdata_cb.html){: #git_checkout_perfdata_cb } | The callback in **git_checkout_options.perfdata_cb**, which receives a **git_checkout_perfdata** with the counts of a checkout's calls to the file system. |
| [**git_checkout_progress_cb**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_progress_cb.html){: #git_checkout_progress_cb } | The callback in **git_checkout_options.progress_cb**, which a checkout calls as it goes, with the *path* of the file being written, the steps done, *completed_steps*, and the steps in all, *total_steps*. |

## Types

| Name | Description |
|------|-------------|
| [**git_checkout_options**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_options.html){: #git_checkout_options } | The options of a checkout: **checkout_strategy**, a combination of **git_checkout_strategy_t** flags, **paths**, the paths to check out, **notify_flags** with the callback **notify_cb**, and **progress_cb**. Fill it with **git_checkout_options_init**. |
| [**git_checkout_perfdata**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_perfdata.html){: #git_checkout_perfdata } | The counts of a checkout's calls to the file system: **mkdir_calls**, **stat_calls** and **chmod_calls**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_checkout_notify_t**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_notify_t.html){: #git_checkout_notify_t } | The cases in which a checkout calls **notify_cb**, as flags of **git_checkout_options.notify_flags**, such as **GIT_CHECKOUT_NOTIFY_CONFLICT** (1) for a conflict, **GIT_CHECKOUT_NOTIFY_DIRTY** (2) for a file that differs from the baseline but needs no update, and **GIT_CHECKOUT_NOTIFY_ALL** (65535) for every case. |
| [**git_checkout_strategy_t**](https://libgit2.org/docs/reference/v1.9.1/checkout/git_checkout_strategy_t.html){: #git_checkout_strategy_t } | The flags of **git_checkout_options.checkout_strategy**. **GIT_CHECKOUT_SAFE** (0), the default, makes only the changes that lose no uncommitted work, and **GIT_CHECKOUT_FORCE** (2) makes the working folder match, whatever it loses. Other flags change these, such as **GIT_CHECKOUT_REMOVE_UNTRACKED** (32) and **GIT_CHECKOUT_DRY_RUN** (16777216), which changes nothing in the working folder or the index. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_CHECKOUT_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/checkout/GIT_CHECKOUT_OPTIONS_VERSION.html){: #GIT_CHECKOUT_OPTIONS_VERSION } | `1` | The version of **git_checkout_options**, to give **git_checkout_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
