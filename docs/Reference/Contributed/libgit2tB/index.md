---
title: libgit2tB Package
parent: Contributed Packages
has_toc: false
indexed_from: 0.0.0.1
permalink: /tB/Packages/Contributed/libgit2tB/
---

# libgit2tB Package
{: .no_toc }

**Author:** bclothier. **Version:** 0.0.0.1. **On GitHub:** [libgit2/libgit2](https://github.com/libgit2/libgit2).

Declarations of libgit2 1.9.1, the C library that reads and writes Git repositories.

The **libgit2tB** contributed package declares libgit2's functions, structures, enumerations, callbacks and constants as twinBASIC **Declare**s, **Type**s, **Enum**s, **Delegate**s and constants, for 32-bit and 64-bit programs. Its author made it with tbBlob, a generator they also wrote ([bclothier/tbBlob](https://github.com/bclothier/tbBlob)), from libgit2's headers `git2.h` and `git2/sys/*.h`: each module of the package holds the declarations of one header, under the same names as in C. [libgit2's reference](https://libgit2.org/docs/reference/v1.9.1/) documents each name, and the module pages link each name to it.

A program calls libgit2's functions as a C program does, by the rules on [Calling libgit2](Calling): it starts libgit2, passes text as UTF-8, frees each object it is given, and reads the result of each call.

* TOC
{:toc}

## The DLL

The package does not include libgit2. Its functions are declared in a DLL named `libgit2tB.dll`, which a program supplies: libgit2 1.9.1 built for Windows under that name, a 32-bit DLL for a 32-bit program and a 64-bit one for a 64-bit program. The [libgit2tB DLL Builder](DLL-Builder) builds both from libgit2's source.

Windows looks for the DLL at the first call of one of its functions: in the folder of the program's executable, the system folders, the current folder and the folders of the **PATH** environment variable. A program whose DLL is elsewhere loads it first with [**libgit2tB_Loader**](libgit2tB_Loader).

<!-- test: LayoutTests.LayoutMismatches_IsEmpty, LoaderTests.LoadFile_DeclaresBindToTheDllLoaded -->
The DLL must be libgit2 1.9.1. The package's **Type**s have the layout of 1.9.1's structures, which [**libgit2tB_LayoutCheck**](libgit2tB_LayoutCheck) checks, and the DLL's version is what [**git_libgit2_version**](git2_common#git_libgit2_version) returns.
<!-- /test -->

## Pages

- [**Calling libgit2**](Calling) -- the rules of every call: results and errors, handles, strings, structures, callbacks, and the names that differ from C's
- [**libgit2tB_Loader**](libgit2tB_Loader) -- loads the DLL from a folder the program chooses
- [**libgit2tB_LayoutCheck**](libgit2tB_LayoutCheck) -- checks the layout of the package's **Type**s
- [**libgit2tB DLL Builder**](DLL-Builder) -- builds `libgit2tB.dll` from libgit2's source

## Modules

Each module holds the declarations of one of libgit2's headers: `git2_repository` those of `git2/repository.h`, and `git2_sys_alloc` those of `git2/sys/alloc.h`.

### The library

- [**git2_global**](git2_global) -- starting libgit2 and freeing its global state
- [**git2_common**](git2_common) -- the version of the DLL, its features, and libgit2's global options
- [**git2_errors**](git2_errors) -- the codes of errors, and the description of the last one
- [**git2_version**](git2_version) -- the version of libgit2 the package declares
- [**git2_types**](git2_types) -- the handles of libgit2's objects, and the types the other modules share
- [**git2_buffer**](git2_buffer) -- **git_buf**, text or bytes that libgit2 gives a program
- [**git2_strarray**](git2_strarray) -- **git_strarray**, a list of strings
- [**git2_oidarray**](git2_oidarray) -- **git_oidarray**, a list of object ids
- [**git2_trace**](git2_trace) -- libgit2's trace messages
- [**git2_stdint**](git2_stdint) -- the limits of C's integer types
- [**git2_deprecated**](git2_deprecated) -- older names that libgit2 keeps

### Repositories

- [**git2_repository**](git2_repository) -- opening, creating and reading a repository
- [**git2_clone**](git2_clone) -- cloning a repository
- [**git2_worktree**](git2_worktree) -- linked worktrees, further working folders of a repository
- [**git2_submodule**](git2_submodule) -- submodules
- [**git2_config**](git2_config) -- configuration files and their values
- [**git2_credential**](git2_credential) -- credentials for a remote
- [**git2_credential_helpers**](git2_credential_helpers) -- a ready-made callback that gives a user name and password

### Objects

- [**git2_object**](git2_object) -- the objects of a repository, of any type
- [**git2_oid**](git2_oid) -- object ids
- [**git2_odb**](git2_odb) and [**git2_odb_backend**](git2_odb_backend) -- the object database
- [**git2_blob**](git2_blob) -- blobs, the contents of files
- [**git2_tree**](git2_tree) -- trees, the contents of folders
- [**git2_commit**](git2_commit) -- commits
- [**git2_tag**](git2_tag) -- tags
- [**git2_signature**](git2_signature) -- the author and committer of a commit
- [**git2_annotated_commit**](git2_annotated_commit) -- a commit with the reference it was found by
- [**git2_notes**](git2_notes) -- notes attached to objects
- [**git2_mailmap**](git2_mailmap) -- the names and email addresses that a mailmap replaces
- [**git2_message**](git2_message) -- the text and trailers of a commit message

### References and history

- [**git2_refs**](git2_refs) -- references
- [**git2_branch**](git2_branch) -- branches
- [**git2_reflog**](git2_reflog) -- the log of a reference's changes
- [**git2_refspec**](git2_refspec) -- refspecs
- [**git2_refdb**](git2_refdb) -- the reference database
- [**git2_transaction**](git2_transaction) -- changes to several references at once
- [**git2_revparse**](git2_revparse) -- revision expressions, such as `HEAD~2`
- [**git2_revwalk**](git2_revwalk) -- going through the history of commits
- [**git2_graph**](git2_graph) -- how two commits are related
- [**git2_describe**](git2_describe) -- describing a commit by its nearest tag

### The index and the working folder

- [**git2_index**](git2_index) -- the index, which holds what the next commit holds
- [**git2_status**](git2_status) -- the status of each file
- [**git2_checkout**](git2_checkout) -- checking out a tree into the working folder
- [**git2_reset**](git2_reset) -- resetting HEAD, the index and the working folder
- [**git2_stash**](git2_stash) -- the stash
- [**git2_ignore**](git2_ignore) -- ignore rules
- [**git2_attr**](git2_attr) -- attributes of paths
- [**git2_filter**](git2_filter) -- filters that convert files between the repository and the working folder
- [**git2_pathspec**](git2_pathspec) -- matching paths against patterns

### Changes

- [**git2_diff**](git2_diff) -- differences between trees, the index and the working folder
- [**git2_patch**](git2_patch) -- the text of a difference, for one file
- [**git2_apply**](git2_apply) -- applying a difference
- [**git2_merge**](git2_merge) -- merging
- [**git2_rebase**](git2_rebase) -- rebasing
- [**git2_cherrypick**](git2_cherrypick) -- cherry-picking
- [**git2_revert**](git2_revert) -- reverting a commit
- [**git2_blame**](git2_blame) -- the commit that last changed each line of a file
- [**git2_email**](git2_email) -- a commit as an email with its patch

### Remotes

- [**git2_remote**](git2_remote) -- remotes: fetching and pushing
- [**git2_net**](git2_net) -- what a remote advertises
- [**git2_transport**](git2_transport) -- transports, the protocols remotes are reached by
- [**git2_proxy**](git2_proxy) -- proxies
- [**git2_cert**](git2_cert) -- the certificates and host keys of servers
- [**git2_indexer**](git2_indexer) -- indexing a pack file
- [**git2_pack**](git2_pack) -- building pack files

### Backends and extensions

The modules of libgit2's headers `git2/sys/*.h`, for a program that gives libgit2 its own storage, transport, filter or memory allocator:

- [**git2_sys_alloc**](git2_sys_alloc), [**git2_sys_commit**](git2_sys_commit), [**git2_sys_commit_graph**](git2_sys_commit_graph), [**git2_sys_config**](git2_sys_config), [**git2_sys_credential**](git2_sys_credential), [**git2_sys_diff**](git2_sys_diff), [**git2_sys_email**](git2_sys_email), [**git2_sys_errors**](git2_sys_errors), [**git2_sys_filter**](git2_sys_filter), [**git2_sys_hashsig**](git2_sys_hashsig), [**git2_sys_index**](git2_sys_index), [**git2_sys_mempack**](git2_sys_mempack), [**git2_sys_merge**](git2_sys_merge), [**git2_sys_midx**](git2_sys_midx), [**git2_sys_odb_backend**](git2_sys_odb_backend), [**git2_sys_openssl**](git2_sys_openssl), [**git2_sys_path**](git2_sys_path), [**git2_sys_refdb_backend**](git2_sys_refdb_backend), [**git2_sys_refs**](git2_sys_refs), [**git2_sys_remote**](git2_sys_remote), [**git2_sys_repository**](git2_sys_repository), [**git2_sys_stream**](git2_sys_stream) and [**git2_sys_transport**](git2_sys_transport)

## See Also

- [Calling libgit2](Calling) -- the rules of every call
- [libgit2tB DLL Builder](DLL-Builder) -- builds `libgit2tB.dll`
- [libgit2's reference](https://libgit2.org/docs/reference/v1.9.1/) -- every name, in C
- [Contributed Packages](..) -- the other packages from TWINSERV

## Test cases

The notes of this section are checked by the test cases in [libgit2tB-tests.twinproj](libgit2tB-tests.twinproj), a twinBASIC project. It uses libgit2tB as a [linked package](../../../../Features/Packages/Linked#manual-management): put the package's `.twinpack` in `%APPDATA%\twinBASIC\packages`, and `libgit2tB.dll` of each architecture where the [DLL Builder](DLL-Builder) writes it, or in a folder that the environment variable `LIBGIT2TB_DIR` names. Then run the project, and each case prints whether it passes.
