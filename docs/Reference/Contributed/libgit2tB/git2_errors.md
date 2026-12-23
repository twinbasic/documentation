---
title: git2_errors
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_errors
has_toc: false
---

# git2_errors module
{: .no_toc }

How libgit2 reports an error: the codes its functions return, and the description of the last error.

The declarations of libgit2's header `git2/errors.h`. libgit2's reference documents each name in C, under [git2/errors.h](https://libgit2.org/docs/reference/v1.9.1/errors/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ErrorTests.git_repository_open_MissingRepository_ReturnsENOTFOUND -->
| Name | Description |
|------|-------------|
| [**git_error_last**](https://libgit2.org/docs/reference/v1.9.1/errors/git_error_last.html){: #git_error_last } | Returns the address of a **git_error** that describes the last error libgit2 recorded on the calling thread; read it with `CType(Of git_error)`. The address is never 0, and the structure belongs to libgit2, which frees it. A function's result, not this, says whether the function failed: after a call that succeeds, the structure can still describe an older error. |
<!-- /test -->

## Types

| Name | Description |
|------|-------------|
| [**git_error**](https://libgit2.org/docs/reference/v1.9.1/errors/git_error.html){: #git_error } | An error: **message**, the address of its text in UTF-8, and **klass**, its category, a **git_error_t** value. |

## Enumerations

<!-- test: ErrorTests.git_repository_open_MissingRepository_ReturnsENOTFOUND, ErrorTests.RenamedNames_HaveTheValuesOfCs, WorkflowTests.git_branch_create_SameNameTwice_ReturnsEEXISTS, WorkflowTests.git_revwalk_next_ListsCommitsNewestFirstThenITEROVER -->
| Name | Description |
|------|-------------|
| [**git_error_code**](https://libgit2.org/docs/reference/v1.9.1/errors/git_error_code.html){: #git_error_code } | The results of libgit2's functions: **GIT_OK** (0) and negative codes, such as **GIT_ENOTFOUND** (-3) for something not found, **GIT_EEXISTS** (-4) for something that already exists, and **GIT_ITEROVER** (-31) at the end of an iteration. C's generic error, **GIT_ERROR** (-1), is **GIT_ERROR_** in the package. |
| [**git_error_t**](https://libgit2.org/docs/reference/v1.9.1/errors/git_error_t.html){: #git_error_t } | The category of an error, in **git_error.klass**: the part of libgit2 it comes from, such as **GIT_ERROR_OS** (2), **GIT_ERROR_REPOSITORY** (6) or **GIT_ERROR_NET** (12). |
<!-- /test -->

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
