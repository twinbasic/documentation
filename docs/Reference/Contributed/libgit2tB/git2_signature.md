---
title: git2_signature
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_signature
has_toc: false
---

# git2_signature module
{: .no_toc }

Signatures: who made a commit or a tag, with an email address and a time.

The declarations of libgit2's header `git2/signature.h`. libgit2's reference documents each name in C, under [git2/signature.h](https://libgit2.org/docs/reference/v1.9.1/signature/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_signature_default**](https://libgit2.org/docs/reference/v1.9.1/signature/git_signature_default.html){: #git_signature_default } | Creates a signature from the `user.name` and `user.email` settings of the repository's configuration, with the current time, and gives its address in *out*, freed with **git_signature_free**. Returns **GIT_ENOTFOUND** if either setting is missing. |
| [**git_signature_default_from_env**](https://libgit2.org/docs/reference/v1.9.1/signature/git_signature_default_from_env.html){: #git_signature_default_from_env } | Creates the author's and the committer's signatures from Git's environment variables, such as `GIT_AUTHOR_NAME`, or else from the configuration, and gives their addresses in *author_out* and *committer_out*; each is freed with **git_signature_free**. Returns **GIT_ENOTFOUND** if a name or an email address is not set. |
| [**git_signature_dup**](https://libgit2.org/docs/reference/v1.9.1/signature/git_signature_dup.html){: #git_signature_dup } | Copies a signature, its text included, and gives the address of the copy in *dest*, freed with **git_signature_free**. |
| [**git_signature_free**](https://libgit2.org/docs/reference/v1.9.1/signature/git_signature_free.html){: #git_signature_free } | Frees a **git_signature** that a function such as **git_signature_new** created, and its text; its address is passed `ByVal`. |
| [**git_signature_from_buffer**](https://libgit2.org/docs/reference/v1.9.1/signature/git_signature_from_buffer.html){: #git_signature_from_buffer } | Creates a signature from text in Git's form, `Name <email> time offset` (seconds since 1970, and the offset from UTC in hours and minutes, such as `+0100`), and gives its address in *out*, freed with **git_signature_free**. Returns **GIT_EINVALID** if the text is not in that form. |
| [**git_signature_new**](https://libgit2.org/docs/reference/v1.9.1/signature/git_signature_new.html){: #git_signature_new } | Creates a signature from a name, an email address, a time in seconds since 1970 and its offset from UTC in minutes, and gives its address in *out*, freed with **git_signature_free**. |
| [**git_signature_now**](https://libgit2.org/docs/reference/v1.9.1/signature/git_signature_now.html){: #git_signature_now } | As **git_signature_new**, with the current time. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
