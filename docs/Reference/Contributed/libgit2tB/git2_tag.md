---
title: git2_tag
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_tag
has_toc: false
---

# git2_tag module
{: .no_toc }

Tags: an annotated tag's name, target, tagger and message, and creating, listing and deleting tags.

The declarations of libgit2's header `git2/tag.h`. libgit2's reference documents each name in C, under [git2/tag.h](https://libgit2.org/docs/reference/v1.9.1/tag/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_tag_annotation_create**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_annotation_create.html){: #git_tag_annotation_create } | Writes to the object database an annotated tag object that points to *target*, and sets *oid* to its id; unlike **git_tag_create**, it creates no reference. |
| [**git_tag_create**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_create.html){: #git_tag_create } | Creates an annotated tag *tag_name* that points to the object *target*, with a reference to it under `refs/tags/`, and sets *oid* to the tag's id. With a *force* other than 0 it replaces a tag of that name; otherwise it returns **GIT_EEXISTS** and sets *oid* to the existing tag's id. |
| [**git_tag_create_from_buffer**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_create_from_buffer.html){: #git_tag_create_from_buffer } | Creates a tag from the raw text of a tag object at *buffer*, and sets *oid* to its id; a *force* other than 0 replaces a tag of that name. |
| [**git_tag_create_lightweight**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_create_lightweight.html){: #git_tag_create_lightweight } | Creates a lightweight tag, a reference *tag_name* under `refs/tags/` that points to *target* itself, and sets *oid* to the target's id. With a *force* other than 0 it replaces a tag of that name; otherwise it returns **GIT_EEXISTS**. |
| [**git_tag_delete**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_delete.html){: #git_tag_delete } | Deletes the reference of the tag *tag_name*. |
| [**git_tag_dup**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_dup.html){: #git_tag_dup } | Copies a **git_tag**: gives the copy in *out*, freed with **git_tag_free**. |
| [**git_tag_foreach**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_foreach.html){: #git_tag_foreach } | Calls *callback* with the name and the id of each tag of the repository; a result other than 0 from the callback stops it. |
| [**git_tag_free**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_free.html){: #git_tag_free } | Frees a **git_tag**. |
| [**git_tag_id**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_id.html){: #git_tag_id } | Returns the address of the tag's id, a **git_oid**. |
| [**git_tag_list**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_list.html){: #git_tag_list } | Fills the **git_strarray** *tag_names* with the names of the repository's tags; it is freed with **git_strarray_dispose**. |
| [**git_tag_list_match**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_list_match.html){: #git_tag_list_match } | As **git_tag_list**, with only the tags whose names match the pattern *pattern*; an empty pattern matches every tag. |
| [**git_tag_lookup**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_lookup.html){: #git_tag_lookup } | Looks up an annotated tag by its id: gives a new **git_tag** in *out*, freed with **git_tag_free**. |
| [**git_tag_lookup_prefix**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_lookup_prefix.html){: #git_tag_lookup_prefix } | As **git_tag_lookup**, from the first *len* hexadecimal digits of the id. |
| [**git_tag_message**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_message.html){: #git_tag_message } | Returns the address of the tag's message in UTF-8, or 0 if it has none. |
| [**git_tag_name**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_name.html){: #git_tag_name } | Returns the address of the tag's name in UTF-8. |
| [**git_tag_name_is_valid**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_name_is_valid.html){: #git_tag_name_is_valid } | Sets *valid* to 1 if *name* can be the name of a tag, and to 0 if not. |
| [**git_tag_owner**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_owner.html){: #git_tag_owner } | Returns the **git_repository** that holds the tag. |
| [**git_tag_peel**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_peel.html){: #git_tag_peel } | Follows a tag, and any tags it leads to, to the first object that is not a tag: gives a new **git_object** in *tag_target_out*, freed with **git_object_free**. |
| [**git_tag_tagger**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_tagger.html){: #git_tag_tagger } | Returns the address of the tag's tagger, a **git_signature**, or 0 if it has none. |
| [**git_tag_target**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_target.html){: #git_tag_target } | Looks up the object the tag points to: gives a new **git_object** in *target_out*, freed with **git_object_free**. |
| [**git_tag_target_id**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_target_id.html){: #git_tag_target_id } | Returns the address of the **git_oid** of the object the tag points to. |
| [**git_tag_target_type**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_target_type.html){: #git_tag_target_type } | Returns the type of the object the tag points to, a **git_object_t**. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_tag_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag_foreach_cb.html){: #git_tag_foreach_cb } | The callback that **git_tag_foreach** calls with the address of each tag's name in UTF-8 and its id; a result other than 0 stops it. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
