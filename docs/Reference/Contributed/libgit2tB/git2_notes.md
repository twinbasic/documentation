---
title: git2_notes
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_notes
has_toc: false
---

# git2_notes module
{: .no_toc }

Notes, text attached to Git objects without changing them: reading, adding, removing and listing them.

The declarations of libgit2's header `git2/notes.h`. libgit2's reference documents each name in C, under [git2/notes.h](https://libgit2.org/docs/reference/v1.9.1/notes/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_note_author**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_author.html){: #git_note_author } | Returns the address of the **git_signature** of a note's author. |
| [**git_note_commit_create**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_commit_create.html){: #git_note_commit_create } | Adds the note *note*, text in UTF-8, to the object *oid* in a new notes commit whose parent is *parent* (0 to start a new tree of notes). Gives the commit's ID in *notes_commit_out* and the note's blob ID in *notes_blob_out*; no reference points to the new commit. An *allow_note_overwrite* other than 0 replaces a note that exists. |
| [**git_note_commit_iterator_new**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_commit_iterator_new.html){: #git_note_commit_iterator_new } | Gives in *out* a new **git_note_iterator** over the notes of the notes commit *notes_commit*, freed with **git_note_iterator_free**. |
| [**git_note_commit_read**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_commit_read.html){: #git_note_commit_read } | Reads the note of the object *oid* in the notes commit *notes_commit*, and gives a new **git_note** in *out*, freed with **git_note_free**. |
| [**git_note_commit_remove**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_commit_remove.html){: #git_note_commit_remove } | Removes the note of the object *oid* from the notes commit *notes_commit*, and gives the ID of the new notes commit in *notes_commit_out*. |
| [**git_note_committer**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_committer.html){: #git_note_committer } | Returns the address of the **git_signature** of a note's committer. |
| [**git_note_create**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_create.html){: #git_note_create } | Adds the note *note*, text in UTF-8, to the object *oid* under the notes reference *notes_ref* (0 for `refs/notes/commits`), and gives the note's ID in *out*. A *force* other than 0 replaces a note that exists. |
| [**git_note_default_ref**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_default_ref.html){: #git_note_default_ref } | Fills *out* with the name of the repository's default notes reference, to be freed with **git_buf_dispose**. |
| [**git_note_foreach**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_foreach.html){: #git_note_foreach } | Calls *note_cb* for each note under the notes reference *notes_ref* (0 for `refs/notes/commits`). A result other than 0 from *note_cb* stops it and is returned. |
| [**git_note_free**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_free.html){: #git_note_free } | Frees a **git_note**. |
| [**git_note_id**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_id.html){: #git_note_id } | Returns the address of the **git_oid** of a note. |
| [**git_note_iterator_free**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_iterator_free.html){: #git_note_iterator_free } | Frees a **git_note_iterator**. |
| [**git_note_iterator_new**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_iterator_new.html){: #git_note_iterator_new } | Gives in *out* a new **git_note_iterator** over the notes under the notes reference *notes_ref* (0 for `refs/notes/commits`), freed with **git_note_iterator_free**. |
| [**git_note_message**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_message.html){: #git_note_message } | Returns the address of a note's text in UTF-8. |
| [**git_note_next**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_next.html){: #git_note_next } | Gives the next note of a **git_note_iterator**: the ID of its blob in *note_id*, and the ID of the object it annotates in *annotated_id*. Returns **GIT_ITEROVER** when there are no more. |
| [**git_note_read**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_read.html){: #git_note_read } | Reads the note of the object *oid* under the notes reference *notes_ref* (0 for `refs/notes/commits`), and gives a new **git_note** in *out*, freed with **git_note_free**. |
| [**git_note_remove**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_remove.html){: #git_note_remove } | Removes the note of the object *oid* under the notes reference *notes_ref* (0 for `refs/notes/commits`); *author* and *committer* sign the notes commit that records the change. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_note_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_foreach_cb.html){: #git_note_foreach_cb } | The callback that **git_note_foreach** calls for each note, with the ID of the note's blob and the ID of the object it annotates; a result other than 0 stops it. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| **git_iterator**{: #git_iterator } | **LongPtr** | An iterator of libgit2's own, of which **git_note_iterator** is another name: a handle. |
| [**git_note_iterator**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note_iterator.html){: #git_note_iterator } | **LongPtr** | An iterator over notes: a handle freed with **git_note_iterator_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
