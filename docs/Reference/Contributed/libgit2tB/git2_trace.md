---
title: git2_trace
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_trace
has_toc: false
---

# git2_trace module
{: .no_toc }

Receiving libgit2's trace messages through a callback.

The declarations of libgit2's header `git2/trace.h`. libgit2's reference documents each name in C, under [git2/trace.h](https://libgit2.org/docs/reference/v1.9.1/trace/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_trace_set**](https://libgit2.org/docs/reference/v1.9.1/trace/git_trace_set.html){: #git_trace_set } | Sets the level of libgit2's tracing, and the callback that receives each message of that level or a lower one. **GIT_TRACE_NONE** turns tracing off. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_trace_cb**](https://libgit2.org/docs/reference/v1.9.1/trace/git_trace_cb.html){: #git_trace_cb } | The callback that **git_trace_set** sets: libgit2 calls it with the level of a message and the address of its text in UTF-8. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_trace_level_t**](https://libgit2.org/docs/reference/v1.9.1/trace/git_trace_level_t.html){: #git_trace_level_t } | The levels of libgit2's tracing: **GIT_TRACE_NONE** (0) turns it off, and the others go from **GIT_TRACE_FATAL** (1), the most severe messages only, to **GIT_TRACE_TRACE** (6), the most detailed. A level also gives the messages of every lower level. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
