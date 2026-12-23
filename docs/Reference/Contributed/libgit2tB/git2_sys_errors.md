---
title: git2_sys_errors
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_errors
has_toc: false
---

# git2_sys_errors module
{: .no_toc }

Setting and clearing the last error, for code that reports its errors through libgit2, such as a custom backend.

The declarations of libgit2's header `git2/sys/errors.h`. libgit2's reference documents each name in C, under [git2/sys/errors.h](https://libgit2.org/docs/reference/v1.9.1/sys/errors/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_error_clear**](https://libgit2.org/docs/reference/v1.9.1/sys/errors/git_error_clear.html){: #git_error_clear } | Clears the last error recorded on the calling thread. |
| [**git_error_set**](https://libgit2.org/docs/reference/v1.9.1/sys/errors/git_error_set.html){: #git_error_set } | Records an error on the calling thread, of the category *error_class*, a **git_error_t** value, with a message made from the `printf` format *fmt* and the values after it. A variable among those values is passed by its address, unless it is written `ByVal x` or `(x)`. |
| [**git_error_set_oom**](https://libgit2.org/docs/reference/v1.9.1/sys/errors/git_error_set_oom.html){: #git_error_set_oom } | Records an error of memory allocation on the calling thread, with a fixed message that needs no memory. |
| [**git_error_set_str**](https://libgit2.org/docs/reference/v1.9.1/sys/errors/git_error_set_str.html){: #git_error_set_str } | Records an error on the calling thread, of the category *error_class*, a **git_error_t** value, with a copy of the text *string* as its message. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
