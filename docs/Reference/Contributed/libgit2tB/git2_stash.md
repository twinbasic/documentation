---
title: git2_stash
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_stash
has_toc: false
---

# git2_stash module
{: .no_toc }

The stash: saving the changes of the working folder aside, and applying, listing and dropping the saved states.

The declarations of libgit2's header `git2/stash.h`. libgit2's reference documents each name in C, under [git2/stash.h](https://libgit2.org/docs/reference/v1.9.1/stash/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_stash_apply**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_apply.html){: #git_stash_apply } | Applies the stashed state at the position *index* of the stash list, 0 for the most recent, to the working folder, with the options *options*. Returns **GIT_ENOTFOUND** if there is no such state, and **GIT_EMERGECONFLICT** if it conflicts with changes in the working folder. |
| [**git_stash_apply_options_init**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_apply_options_init.html){: #git_stash_apply_options_init } | Fills *opts* with the default options; *version* is **GIT_STASH_APPLY_OPTIONS_VERSION**. |
| [**git_stash_drop**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_drop.html){: #git_stash_drop } | Removes the stashed state at the position *index* of the stash list, 0 for the most recent. Returns **GIT_ENOTFOUND** if there is no such state. |
| [**git_stash_foreach**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_foreach.html){: #git_stash_foreach } | Calls *callback* for each stashed state, the most recent first, and stops when the callback returns a value other than 0, which it then returns. |
| [**git_stash_pop**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_pop.html){: #git_stash_pop } | Applies the stashed state at the position *index* of the stash list, as **git_stash_apply** does, and removes it from the list if that succeeds. |
| [**git_stash_save**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_save.html){: #git_stash_save } | Saves the changes of the working folder and the index to a new stashed state, with the signature *stasher*, the message *message*, which can be 0, and **git_stash_flags** in *flags*. Gives the id of the state's commit, to which `refs/stash` now points, in *out*; returns **GIT_ENOTFOUND** if there is nothing to stash. |
| [**git_stash_save_options_init**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_save_options_init.html){: #git_stash_save_options_init } | Fills *opts* with the default options; *version* is **GIT_STASH_SAVE_OPTIONS_VERSION**. |
| [**git_stash_save_with_opts**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_save_with_opts.html){: #git_stash_save_with_opts } | Does as **git_stash_save**, with the options *opts*, which can also limit the stash to some paths. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_stash_apply_progress_cb**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_apply_progress_cb.html){: #git_stash_apply_progress_cb } | The callback that **git_stash_apply** and **git_stash_pop** call at each step of their work, with the step in *progress*. A negative result stops the function. |
| [**git_stash_cb**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_cb.html){: #git_stash_cb } | The callback that **git_stash_foreach** calls for each stashed state: its position *index* (0 for the most recent), its *message* in UTF-8 and the id of its commit, *stash_id*. A result other than 0 stops it. |

## Types

| Name | Description |
|------|-------------|
| [**git_stash_apply_options**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_apply_options.html){: #git_stash_apply_options } | The options of **git_stash_apply** and **git_stash_pop**: **flags**, of **git_stash_apply_flags**, **checkout_options** for writing the files, and **progress_cb**, which receives **progress_payload**. Fill it with **git_stash_apply_options_init**. |
| [**git_stash_save_options**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_save_options.html){: #git_stash_save_options } | The options of **git_stash_save_with_opts**: **flags**, of **git_stash_flags**, the signature **stasher**, a **message**, and **paths**, a **git_strarray** of the paths to stash. Fill it with **git_stash_save_options_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_stash_apply_flags**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_apply_flags.html){: #git_stash_apply_flags } | The flags of **git_stash_apply_options.flags**: **GIT_STASH_APPLY_DEFAULT** (0), or **GIT_STASH_APPLY_REINSTATE_INDEX** (1) to restore the stashed changes of the index as well as those of the working folder. |
| [**git_stash_apply_progress_t**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_apply_progress_t.html){: #git_stash_apply_progress_t } | The steps of applying a stashed state, which **git_stash_apply_progress_cb** receives: from **GIT_STASH_APPLY_PROGRESS_LOADING_STASH** (1) through the steps that analyse and check out the changes to **GIT_STASH_APPLY_PROGRESS_DONE** (7). |
| [**git_stash_flags**](https://libgit2.org/docs/reference/v1.9.1/stash/git_stash_flags.html){: #git_stash_flags } | The flags of saving a stash: **GIT_STASH_KEEP_INDEX** (1) leaves the staged changes in the working folder, **GIT_STASH_INCLUDE_UNTRACKED** (2) and **GIT_STASH_INCLUDE_IGNORED** (4) also stash and remove untracked or ignored files, and **GIT_STASH_KEEP_ALL** (8) leaves every change in place. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_STASH_APPLY_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/stash/GIT_STASH_APPLY_OPTIONS_VERSION.html){: #GIT_STASH_APPLY_OPTIONS_VERSION } | `1` | The version of **git_stash_apply_options**, to give **git_stash_apply_options_init**. |
| [**GIT_STASH_SAVE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/stash/GIT_STASH_SAVE_OPTIONS_VERSION.html){: #GIT_STASH_SAVE_OPTIONS_VERSION } | `1` | The version of **git_stash_save_options**, to give **git_stash_save_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
