---
title: git2_sys_path
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_path
has_toc: false
---

# git2_sys_path module
{: .no_toc }

Checking whether a path names one of Git's own files, such as `.gitmodules`, under the naming rules of a filesystem.

The declarations of libgit2's header `git2/sys/path.h`. libgit2's reference documents each name in C, under [git2/sys/path.h](https://libgit2.org/docs/reference/v1.9.1/sys/path/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_path_is_gitfile**](https://libgit2.org/docs/reference/v1.9.1/sys/path/git_path_is_gitfile.html){: #git_path_is_gitfile } | Checks whether the first *pathlen* bytes of the path component *path* name the Git file *gitfile*, under the naming rules of the filesystem *fs*, which accept other spellings of a name (an NTFS short name, for example). Returns a positive value when they do, 0 when they do not, and -1 on an error. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_path_fs**](https://libgit2.org/docs/reference/v1.9.1/sys/path/git_path_fs.html){: #git_path_fs } | The filesystem whose naming rules **git_path_is_gitfile** applies: **GIT_PATH_FS_NTFS** (1), **GIT_PATH_FS_HFS** (2), or **GIT_PATH_FS_GENERIC** (0) for the rules of both. |
| [**git_path_gitfile**](https://libgit2.org/docs/reference/v1.9.1/sys/path/git_path_gitfile.html){: #git_path_gitfile } | The Git files that **git_path_is_gitfile** checks for: **GIT_PATH_GITFILE_GITIGNORE** (0) for `.gitignore`, **GIT_PATH_GITFILE_GITMODULES** (1) for `.gitmodules` and **GIT_PATH_GITFILE_GITATTRIBUTES** (2) for `.gitattributes`. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
