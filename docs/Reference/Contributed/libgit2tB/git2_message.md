---
title: git2_message
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_message
has_toc: false
---

# git2_message module
{: .no_toc }

Tidying the text of a commit message, and reading its trailers.

The declarations of libgit2's header `git2/message.h`. libgit2's reference documents each name in C, under [git2/message.h](https://libgit2.org/docs/reference/v1.9.1/message/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_message_prettify**](https://libgit2.org/docs/reference/v1.9.1/message/git_message_prettify.html){: #git_message_prettify } | Fills *out* with a copy of *message* with its extra whitespace removed and a newline at its end, to be freed with **git_buf_dispose**. A *strip_comments* other than 0 also removes the lines that start with the character whose code is *comment_char*, such as 35 for `#`. |
| [**git_message_trailer_array_free**](https://libgit2.org/docs/reference/v1.9.1/message/git_message_trailer_array_free.html){: #git_message_trailer_array_free } | Frees the memory that **git_message_trailers** gave a **git_message_trailer_array**. |
| [**git_message_trailers**](https://libgit2.org/docs/reference/v1.9.1/message/git_message_trailers.html){: #git_message_trailers } | Fills *arr* with the trailers of *message*, the `key: value` lines of its last paragraph. Free them with **git_message_trailer_array_free**. |

## Types

| Name | Description |
|------|-------------|
| [**git_message_trailer**](https://libgit2.org/docs/reference/v1.9.1/message/git_message_trailer.html){: #git_message_trailer } | One trailer of a message: **key** and **value**, the addresses of its two parts in UTF-8. |
| [**git_message_trailer_array**](https://libgit2.org/docs/reference/v1.9.1/message/git_message_trailer_array.html){: #git_message_trailer_array } | The trailers that **git_message_trailers** finds. **trailers** is the address of the first of **count** **git_message_trailer** structures, and **_trailer_block** is for libgit2's own use. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
