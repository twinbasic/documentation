---
title: git2_ignore
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_ignore
has_toc: false
---

# git2_ignore module
{: .no_toc }

Ignore rules: adding rules to a repository in memory, and asking whether a path is ignored.

The declarations of libgit2's header `git2/ignore.h`. libgit2's reference documents each name in C, under [git2/ignore.h](https://libgit2.org/docs/reference/v1.9.1/ignore/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_ignore_add_rule**](https://libgit2.org/docs/reference/v1.9.1/ignore/git_ignore_add_rule.html){: #git_ignore_add_rule } | Adds ignore rules to the repository in memory: *rules* is text in the format of a `.gitignore` file, one rule on each line. The rules are not written to any file. |
| [**git_ignore_clear_internal_rules**](https://libgit2.org/docs/reference/v1.9.1/ignore/git_ignore_clear_internal_rules.html){: #git_ignore_clear_internal_rules } | Removes the rules that **git_ignore_add_rule** added, which leaves the default rules, those that ignore `.`, `..` and `.git`. Rules in `.gitignore` files stay. |
| [**git_ignore_path_is_ignored**](https://libgit2.org/docs/reference/v1.9.1/ignore/git_ignore_path_is_ignored.html){: #git_ignore_path_is_ignored } | Gives in *ignored* 1 when the ignore rules apply to *path*, relative to the working folder, and 0 when they do not. The answer does not depend on whether the file exists or is tracked. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
