---
title: git2_sys_email
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_email
has_toc: false
---

# git2_sys_email module
{: .no_toc }

Making an email of a patch from a diff, with the commit's details given one by one.

The declarations of libgit2's header `git2/sys/email.h`. libgit2's reference documents each name in C, under [git2/sys/email.h](https://libgit2.org/docs/reference/v1.9.1/sys/email/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_email_create_from_diff**](https://libgit2.org/docs/reference/v1.9.1/sys/email/git_email_create_from_diff.html){: #git_email_create_from_diff } | Fills *out* with an email in mbox format for the changes in *diff*, made with the options in *opts*, to free with **git_buf_dispose**. It is patch *patch_idx* of *patch_count*, counted from 1, for the commit *commit_id* with the message *summary* and the author *author*; *body*, which can be 0, is the text above the summary of changes. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
