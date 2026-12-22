---
title: git2_refs
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_refs
has_toc: false
---

# git2_refs module
{: .no_toc }

References: the names of branches, tags and HEAD, what they point to, and creating, changing and deleting them.

The declarations of libgit2's header `git2/refs.h`. libgit2's reference documents each name in C, under [git2/refs.h](https://libgit2.org/docs/reference/v1.9.1/refs/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_reference_cmp**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_cmp.html){: #git_reference_cmp } | Compares two references: returns 0 if they are the same, and otherwise a value that orders them the same way each time but has no other meaning. |
| [**git_reference_create**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_create.html){: #git_reference_create } | Creates a direct reference *name* that points to the object *id*: gives a new **git_reference** in *out*, freed with **git_reference_free**. With a *force* other than 0 it replaces a reference of that name, and otherwise returns **GIT_EEXISTS**; *log_message* is the text of the reflog entry. |
| [**git_reference_create_matching**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_create_matching.html){: #git_reference_create_matching } | As **git_reference_create**, but only while the reference still points to *current_id*: returns **GIT_EMODIFIED** if it does not. |
| [**git_reference_delete**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_delete.html){: #git_reference_delete } | Deletes the reference from the repository; the handle remains, and is freed with **git_reference_free**. Returns **GIT_EMODIFIED** if the reference changed after it was looked up. |
| [**git_reference_dup**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_dup.html){: #git_reference_dup } | Copies a **git_reference**: gives the copy in *dest*, freed with **git_reference_free**. |
| [**git_reference_dwim**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_dwim.html){: #git_reference_dwim } | Looks up a reference by a short name, such as `main` for `refs/heads/main`, with Git's rules of precedence: gives a new **git_reference** in *out*, freed with **git_reference_free**. |
| [**git_reference_ensure_log**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_ensure_log.html){: #git_reference_ensure_log } | Makes sure that the reference *refname* has a reflog, so that each later change to it is recorded there. |
| [**git_reference_foreach**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_foreach.html){: #git_reference_foreach } | Calls *callback* with each reference of the repository, a **git_reference** that the callback frees. A result other than 0 from the callback stops it, and is the function's result. |
| [**git_reference_foreach_glob**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_foreach_glob.html){: #git_reference_foreach_glob } | Calls *callback* with the name of each reference that matches the pattern *glob*, in which `*` stands for any text and `?` for any one character. A result other than 0 from the callback stops it. |
| [**git_reference_foreach_name**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_foreach_name.html){: #git_reference_foreach_name } | Calls *callback* with the full name of each reference of the repository. A result other than 0 from the callback stops it, and is the function's result. |
| [**git_reference_free**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_free.html){: #git_reference_free } | Frees a **git_reference**. |
| [**git_reference_has_log**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_has_log.html){: #git_reference_has_log } | Returns 1 if the reference *refname* has a reflog, 0 if not, or a negative error code. |
| [**git_reference_is_branch**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_is_branch.html){: #git_reference_is_branch } | Returns 1 if the reference is a local branch, under `refs/heads/`, and 0 if not. |
| [**git_reference_is_note**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_is_note.html){: #git_reference_is_note } | Returns 1 if the reference is under `refs/notes/`, and 0 if not. |
| [**git_reference_is_remote**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_is_remote.html){: #git_reference_is_remote } | Returns 1 if the reference is a remote-tracking branch, under `refs/remotes/`, and 0 if not. |
| [**git_reference_is_tag**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_is_tag.html){: #git_reference_is_tag } | Returns 1 if the reference is a tag, under `refs/tags/`, and 0 if not. |
| [**git_reference_iterator_free**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_iterator_free.html){: #git_reference_iterator_free } | Frees an iterator over references. |
| [**git_reference_iterator_glob_new**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_iterator_glob_new.html){: #git_reference_iterator_glob_new } | Creates an iterator over the references whose names match the pattern *glob*, and gives its address in *out*; it is freed with **git_reference_iterator_free**. |
| [**git_reference_iterator_new**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_iterator_new.html){: #git_reference_iterator_new } | Creates an iterator over the repository's references, and gives its address in *out*; it is freed with **git_reference_iterator_free**. |
| [**git_reference_list**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_list.html){: #git_reference_list } | Fills the **git_strarray** *array* with the names of all the repository's references; it is freed with **git_strarray_dispose**. |
| [**git_reference_lookup**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_lookup.html){: #git_reference_lookup } | Looks up a reference by its full name, such as `HEAD` or `refs/heads/main`: gives a new **git_reference** in *out*, freed with **git_reference_free**. Returns **GIT_ENOTFOUND** if there is none, and **GIT_EINVALIDSPEC** if the name is not valid. |
| [**git_reference_name**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_name.html){: #git_reference_name } | Returns the address of the reference's full name in UTF-8. |
| [**git_reference_name_is_valid**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_name_is_valid.html){: #git_reference_name_is_valid } | Sets *valid* to 1 if *refname* is a well-formed reference name, and to 0 if not. |
| [**git_reference_name_to_id**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_name_to_id.html){: #git_reference_name_to_id } | Looks up a reference by its full name and sets *out* to the id of the object it leads to, through any symbolic references. Returns **GIT_ENOTFOUND** if there is none. |
| [**git_reference_next**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_next.html){: #git_reference_next } | Gives the iterator's next reference in *out*; returns **GIT_ITEROVER** after the last. |
| [**git_reference_next_name**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_next_name.html){: #git_reference_next_name } | Gives in *out* the address of the full name of the iterator's next reference, in UTF-8; returns **GIT_ITEROVER** after the last. |
| [**git_reference_normalize_name**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_normalize_name.html){: #git_reference_normalize_name } | Writes the normal form of a valid reference name, without leading slashes and with each run of slashes made one, into the *buffer_size* bytes at *buffer_out*; *flags* are **git_reference_format_t** values. Returns **GIT_EBUFS** if the buffer is too small, and **GIT_EINVALIDSPEC** if the name is not valid. |
| [**git_reference_owner**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_owner.html){: #git_reference_owner } | Returns the **git_repository** that holds the reference. |
| [**git_reference_peel**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_peel.html){: #git_reference_peel } | Follows a reference, and any tags on the way, to the object of type *type*: gives a new **git_object** in *out*, freed with **git_object_free**. With **GIT_OBJECT_ANY** it stops at the first object that is not a tag. |
| [**git_reference_remove**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_remove.html){: #git_reference_remove } | Deletes the reference *name* from the repository, whatever its value. |
| [**git_reference_rename**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_rename.html){: #git_reference_rename } | Renames a reference to *new_name*, and gives the renamed reference in *new_ref*, freed with **git_reference_free**. With a *force* other than 0 it replaces a reference of that name; *log_message* is the text of the reflog entry. |
| [**git_reference_resolve**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_resolve.html){: #git_reference_resolve } | Follows a symbolic reference to the direct reference it ends at: gives a new **git_reference** in *out*, freed with **git_reference_free**. A direct reference gives a copy of itself. |
| [**git_reference_set_target**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_set_target.html){: #git_reference_set_target } | Points a direct reference to the object *id*: gives the changed reference in *out*, freed with **git_reference_free**. Returns **GIT_EMODIFIED** if the reference changed after it was read. |
| [**git_reference_shorthand**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_shorthand.html){: #git_reference_shorthand } | Returns the address of the reference's short name in UTF-8, such as `main` for `refs/heads/main`, or of its full name when it has no shorter one; the text belongs to the reference. |
| [**git_reference_symbolic_create**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_symbolic_create.html){: #git_reference_symbolic_create } | Creates a symbolic reference *name* that points to the reference named *target*: gives a new **git_reference** in *out*, freed with **git_reference_free**. With a *force* other than 0 it replaces a reference of that name, and otherwise returns **GIT_EEXISTS**. |
| [**git_reference_symbolic_create_matching**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_symbolic_create_matching.html){: #git_reference_symbolic_create_matching } | As **git_reference_symbolic_create**, but only while the reference still points to *current_value*: returns **GIT_EMODIFIED** if it does not. |
| [**git_reference_symbolic_set_target**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_symbolic_set_target.html){: #git_reference_symbolic_set_target } | Points a symbolic reference to the reference named *target*: gives the changed reference in *out*, freed with **git_reference_free**. |
| [**git_reference_symbolic_target**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_symbolic_target.html){: #git_reference_symbolic_target } | Returns the address of the full name, in UTF-8, of the reference a symbolic reference points to, or 0 for a direct reference. |
| [**git_reference_target**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_target.html){: #git_reference_target } | Returns the address of the **git_oid** a direct reference points to, or 0 for a symbolic reference. |
| [**git_reference_target_peel**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_target_peel.html){: #git_reference_target_peel } | For a direct reference to an annotated tag, returns the address of the **git_oid** of the object the tag leads to, or 0 when that id is not known. |
| [**git_reference_type**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_type.html){: #git_reference_type } | Returns the kind of a reference, a **git_reference_t**: **GIT_REFERENCE_DIRECT** or **GIT_REFERENCE_SYMBOLIC**. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_reference_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_foreach_cb.html){: #git_reference_foreach_cb } | The callback that **git_reference_foreach** calls with each reference, a **git_reference** that the callback frees; a result other than 0 stops it. |
| [**git_reference_foreach_name_cb**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_foreach_name_cb.html){: #git_reference_foreach_name_cb } | The callback that **git_reference_foreach_name** and **git_reference_foreach_glob** call with the address of each reference's full name in UTF-8; a result other than 0 stops them. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_reference_format_t**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_format_t.html){: #git_reference_format_t } | The flags of **git_reference_normalize_name**: **GIT_REFERENCE_FORMAT_ALLOW_ONELEVEL** (1) accepts a name of one part, such as `FETCH_HEAD`, and **GIT_REFERENCE_FORMAT_REFSPEC_PATTERN** (2) accepts one `*` in place of a whole part, as in a refspec. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
