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
{{table:declares}}
<!-- /test -->

## Types

{{table:types}}

## Enumerations

<!-- test: ErrorTests.git_repository_open_MissingRepository_ReturnsENOTFOUND, ErrorTests.RenamedNames_HaveTheValuesOfCs, WorkflowTests.git_branch_create_SameNameTwice_ReturnsEEXISTS, WorkflowTests.git_revwalk_next_ListsCommitsNewestFirstThenITEROVER -->
{{table:enums}}
<!-- /test -->

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
