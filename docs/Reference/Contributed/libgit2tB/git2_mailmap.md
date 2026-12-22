---
title: git2_mailmap
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_mailmap
has_toc: false
---

# git2_mailmap module
{: .no_toc }

Mailmaps, which map the names and e-mail addresses in commits to the real ones of their authors, and resolving names and signatures with them.

The declarations of libgit2's header `git2/mailmap.h`. libgit2's reference documents each name in C, under [git2/mailmap.h](https://libgit2.org/docs/reference/v1.9.1/mailmap/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_mailmap_add_entry**](https://libgit2.org/docs/reference/v1.9.1/mailmap/git_mailmap_add_entry.html){: #git_mailmap_add_entry } | Adds an entry that maps the name *replace_name* and the e-mail address *replace_email* to *real_name* and *real_email*, and replaces an entry for the same name and address. Each text is UTF-8, and all but *replace_email* can be 0. |
| [**git_mailmap_free**](https://libgit2.org/docs/reference/v1.9.1/mailmap/git_mailmap_free.html){: #git_mailmap_free } | Frees a **git_mailmap**. |
| [**git_mailmap_from_buffer**](https://libgit2.org/docs/reference/v1.9.1/mailmap/git_mailmap_from_buffer.html){: #git_mailmap_from_buffer } | Reads *len* bytes of text at *buf*, written as a `.mailmap` file is, and gives a new **git_mailmap** of its entries in *out*, freed with **git_mailmap_free**. |
| [**git_mailmap_from_repository**](https://libgit2.org/docs/reference/v1.9.1/mailmap/git_mailmap_from_repository.html){: #git_mailmap_from_repository } | Gives in *out* a new **git_mailmap** of a repository, freed with **git_mailmap_free**. Its entries come from the `.mailmap` file of the working folder and from what the settings `mailmap.blob` and `mailmap.file` name. |
| [**git_mailmap_new**](https://libgit2.org/docs/reference/v1.9.1/mailmap/git_mailmap_new.html){: #git_mailmap_new } | Gives a new, empty **git_mailmap** in *out*, freed with **git_mailmap_free**. **git_mailmap_add_entry** adds its entries. |
| [**git_mailmap_resolve**](https://libgit2.org/docs/reference/v1.9.1/mailmap/git_mailmap_resolve.html){: #git_mailmap_resolve } | Gives in *real_name* and *real_email* the addresses of the real name and e-mail address, in UTF-8, that the mailmap gives for *name* and *email*: those of *name* and *email* themselves when no entry matches. The text stays valid as long as *mm*, *name* and *email* do, and *mm* can be 0. |
| [**git_mailmap_resolve_signature**](https://libgit2.org/docs/reference/v1.9.1/mailmap/git_mailmap_resolve_signature.html){: #git_mailmap_resolve_signature } | Gives in *out* the address of a new **git_signature**, freed with **git_signature_free**: a copy of *sig* with the real name and e-mail address that the mailmap gives for it. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
