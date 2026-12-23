---
title: git2_commit
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_commit
has_toc: false
---

# git2_commit module
{: .no_toc }

Commits: looking them up, reading their parts, and creating them.

The declarations of libgit2's header `git2/commit.h`. libgit2's reference documents each name in C, under [git2/commit.h](https://libgit2.org/docs/reference/v1.9.1/commit/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_commit_amend**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_amend.html){: #git_commit_amend } | Writes a new commit that copies *commit_to_amend* with some of its parts replaced, and gives its id in *id*. *author* or *committer* given as `ByVal vbNullPtr`, and each of *message_encoding*, *message* and *tree* that is 0, keeps the value of the original, and the new commit has the original's parents. *update_ref* is as for **git_commit_create**. |
| [**git_commit_author**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_author.html){: #git_commit_author } | Returns the address of the commit's author, a **git_signature** that belongs to the commit. |
| [**git_commit_author_with_mailmap**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_author_with_mailmap.html){: #git_commit_author_with_mailmap } | Gives in *out* the address of the commit's author with its name and email replaced as *mailmap* says, a new **git_signature** freed with **git_signature_free**. *mailmap* can be 0. |
| [**git_commit_body**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_body.html){: #git_commit_body } | Returns the address of the body of the commit's message, as text: the message less its first paragraph, with white space trimmed at both ends. The result is 0 when the message has no body. |
| [**git_commit_committer**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_committer.html){: #git_commit_committer } | Returns the address of the commit's committer, a **git_signature** that belongs to the commit. |
| [**git_commit_committer_with_mailmap**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_committer_with_mailmap.html){: #git_commit_committer_with_mailmap } | Gives in *out* the address of the commit's committer with its name and email replaced as *mailmap* says, a new **git_signature** freed with **git_signature_free**. *mailmap* can be 0. |
| [**git_commit_create**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_create.html){: #git_commit_create } | Writes a new commit to the object database and gives its id in *id*. *tree* is its tree, and *parents* the first of an array of *parent_count* **git_commit** handles, its parents. When *update_ref* is not 0, it names a reference, such as `HEAD`, that is moved to the new commit. |
| [**git_commit_create_buffer**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_create_buffer.html){: #git_commit_create_buffer } | Makes the content of a commit object from the same parts as **git_commit_create**, and gives it in *out*, a **git_buf** freed with **git_buf_dispose**. Nothing is written to the object database. |
| [**git_commit_create_from_stage**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_create_from_stage.html){: #git_commit_create_from_stage } | Commits what is staged in the index, as `git commit -m` does: writes the commit, moves `HEAD` to it, and gives its id in *id*. Returns **GIT_EUNCHANGED** when nothing is staged and *opts* does not allow an empty commit. |
| [**git_commit_create_v**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_create_v.html){: #git_commit_create_v } | Does as **git_commit_create**, but takes the parents as *parent_count* extra arguments, one **git_commit** handle each. |
| [**git_commit_create_with_signature**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_create_with_signature.html){: #git_commit_create_with_signature } | Writes a commit to the object database from its unsigned content *commit_content* and a signature, and gives its id in *out*. The signature goes in the header field *signature_field*, `gpgsig` when 0; a *signature* of 0 writes the commit unsigned. |
| [**git_commit_dup**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_dup.html){: #git_commit_dup } | Gives a copy of a **git_commit** in *out*, freed with **git_commit_free**. |
| [**git_commit_extract_signature**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_extract_signature.html){: #git_commit_extract_signature } | Gives the signature of a signed commit in *signature*, and the content that it signs in *signed_data*, both **git_buf** structures. *field* names the header field that holds the signature, `gpgsig` when 0. Returns **GIT_ENOTFOUND** when *commit_id* is not a commit's id or the commit is not signed. |
| [**git_commit_free**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_free.html){: #git_commit_free } | Frees a **git_commit**. |
| [**git_commit_header_field**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_header_field.html){: #git_commit_header_field } | Gives in *out*, a **git_buf**, the value of the commit's header field named *field*. Returns **GIT_ENOTFOUND** when the commit has no such field. |
| [**git_commit_id**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_id.html){: #git_commit_id } | Returns the address of the commit's id, a **git_oid**. |
| [**git_commit_lookup**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_lookup.html){: #git_commit_lookup } | Looks up the commit of an id in a repository: gives a new **git_commit** in *commit*, freed with **git_commit_free**. The id of an annotated tag gives the commit that the tag points to. |
| [**git_commit_lookup_prefix**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_lookup_prefix.html){: #git_commit_lookup_prefix } | Looks up a commit by the first *len* hexadecimal digits of its id: gives a new **git_commit** in *commit*, freed with **git_commit_free**. |
| [**git_commit_message**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_message.html){: #git_commit_message } | Returns the address of the commit's message, as text, less any line breaks at its start. |
| [**git_commit_message_encoding**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_message_encoding.html){: #git_commit_message_encoding } | Returns the address of the name of the encoding of the commit's message, such as `ISO-8859-1`, or 0 when the commit names none, which means UTF-8. |
| [**git_commit_message_raw**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_message_raw.html){: #git_commit_message_raw } | Returns the address of the commit's message, as text, exactly as the commit holds it. |
| [**git_commit_nth_gen_ancestor**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_nth_gen_ancestor.html){: #git_commit_nth_gen_ancestor } | Gives in *ancestor* the commit *n* generations before *commit*, following first parents only, a new **git_commit** freed with **git_commit_free**. An *n* of 0 gives a copy of the commit itself. Returns **GIT_ENOTFOUND** when there is no such ancestor. |
| [**git_commit_owner**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_owner.html){: #git_commit_owner } | Returns the **git_repository** that holds the commit. |
| [**git_commit_parent**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_parent.html){: #git_commit_parent } | Gives in *out* the parent at position *n* of a commit, counted from 0, a new **git_commit** freed with **git_commit_free**. |
| [**git_commit_parent_id**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_parent_id.html){: #git_commit_parent_id } | Returns the address of the id of the parent at position *n*, counted from 0, a **git_oid**, or 0 on an error. Unlike **git_commit_parent**, it does not read the parent from the object database. |
| [**git_commit_parentcount**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_parentcount.html){: #git_commit_parentcount } | Returns the number of parents of a commit. |
| [**git_commit_raw_header**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_raw_header.html){: #git_commit_raw_header } | Returns the address of the commit's header, as text, exactly as the commit holds it. |
| [**git_commit_summary**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_summary.html){: #git_commit_summary } | Returns the address of the commit's summary, as text: the first paragraph of its message, on one line, with white space trimmed. The result is 0 on an error. |
| [**git_commit_time**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_time.html){: #git_commit_time } | Returns the time of the commit, which is its committer's time, in seconds since 1 January 1970 UTC. |
| [**git_commit_time_offset**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_time_offset.html){: #git_commit_time_offset } | Returns the time zone of the commit's committer, in minutes ahead of UTC: negative for a zone behind it. |
| [**git_commit_tree**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_tree.html){: #git_commit_tree } | Gives in *tree_out* the tree of a commit, a new **git_tree** freed with **git_tree_free**. |
| [**git_commit_tree_id**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_tree_id.html){: #git_commit_tree_id } | Returns the address of the id of the commit's tree, a **git_oid**. Unlike **git_commit_tree**, it does not read the tree from the object database. |
| [**git_commitarray_dispose**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commitarray_dispose.html){: #git_commitarray_dispose } | Frees the commits of a **git_commitarray** that libgit2 filled. The structure itself is not freed. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_commit_create_cb**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_create_cb.html){: #git_commit_create_cb } | The type of a function that creates a commit for libgit2, such as **git_rebase_options.commit_create_cb**: it takes the parts of the commit and a payload, and gives the new commit's id in *out*. It returns 0 when it created the commit, **GIT_PASSTHROUGH** to let libgit2 create it, and any other value to stop. |

## Types

| Name | Description |
|------|-------------|
| [**git_commit_create_options**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit_create_options.html){: #git_commit_create_options } | The options of **git_commit_create_from_stage**: **author** and **committer**, the addresses of **git_signature** structures or 0 for the repository's default signature, **message_encoding**, and **bits_allow_empty_commit**, 1 to allow a commit with no changes. A program sets **version** to **GIT_COMMIT_CREATE_OPTIONS_VERSION**, and leaves the rest 0 for the defaults. |
| [**git_commitarray**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commitarray.html){: #git_commitarray } | An array of commits that libgit2 fills: **commits**, the address of an array of **git_commit** handles, and **count**, their number. **git_commitarray_dispose** frees them. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_COMMIT_CREATE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/commit/GIT_COMMIT_CREATE_OPTIONS_VERSION.html){: #GIT_COMMIT_CREATE_OPTIONS_VERSION } | `1` | The version of **git_commit_create_options**, to set in its **version**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
