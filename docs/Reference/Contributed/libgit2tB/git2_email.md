---
title: git2_email
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_email
has_toc: false
---

# git2_email module
{: .no_toc }

Making an email patch from a commit, as `git format-patch` does.

The declarations of libgit2's header `git2/email.h`. libgit2's reference documents each name in C, under [git2/email.h](https://libgit2.org/docs/reference/v1.9.1/email/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_email_create_from_commit**](https://libgit2.org/docs/reference/v1.9.1/email/git_email_create_from_commit.html){: #git_email_create_from_commit } | Makes an email in mbox format that holds the changes of *commit* as a patch, as `git format-patch` does, and gives it in *out*, a **git_buf** freed with **git_buf_dispose**. The commit cannot be a merge commit. |

## Types

| Name | Description |
|------|-------------|
| [**git_email_create_options**](https://libgit2.org/docs/reference/v1.9.1/email/git_email_create_options.html){: #git_email_create_options } | The options of **git_email_create_from_commit**: **flags**, a combination of **git_email_create_flags_t** values, the options of the diff (**diff_opts** and **diff_find_opts**), **subject_prefix**, `PATCH` when 0, and the patch numbers **start_number** and **reroll_number**. A program sets **version** to **GIT_EMAIL_CREATE_OPTIONS_VERSION**, and fills **diff_opts** and **diff_find_opts** with **git_diff_options_init** and **git_diff_find_options_init**; libgit2's own defaults also set **GIT_DIFF_SHOW_BINARY** in the diff's flags. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_email_create_flags_t**](https://libgit2.org/docs/reference/v1.9.1/email/git_email_create_flags_t.html){: #git_email_create_flags_t } | The flags of **git_email_create_options.flags**, **GIT_EMAIL_CREATE_DEFAULT** (0) for none: **GIT_EMAIL_CREATE_OMIT_NUMBERS** (1) leaves the patch numbers out of the subject, **GIT_EMAIL_CREATE_ALWAYS_NUMBER** (2) shows them for a single patch too, and **GIT_EMAIL_CREATE_NO_RENAMES** (4) turns off the detection of renamed files. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_EMAIL_CREATE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/email/GIT_EMAIL_CREATE_OPTIONS_VERSION.html){: #GIT_EMAIL_CREATE_OPTIONS_VERSION } | `1` | The version of **git_email_create_options**, to set in its **version**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
