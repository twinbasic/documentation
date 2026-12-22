---
title: git2_transaction
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_transaction
has_toc: false
---

# git2_transaction module
{: .no_toc }

Changing several references together, each one locked until the changes are made.

The declarations of libgit2's header `git2/transaction.h`. libgit2's reference documents each name in C, under [git2/transaction.h](https://libgit2.org/docs/reference/v1.9.1/transaction/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_transaction_commit**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction_commit.html){: #git_transaction_commit } | Makes the changes of a transaction, one after the other. The first change that fails stops the others. |
| [**git_transaction_free**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction_free.html){: #git_transaction_free } | Frees a **git_transaction**. A reference it still locks is unlocked, unchanged. |
| [**git_transaction_lock_ref**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction_lock_ref.html){: #git_transaction_lock_ref } | Locks the reference *refname* in a transaction, the first step to change it. |
| [**git_transaction_new**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction_new.html){: #git_transaction_new } | Gives a new **git_transaction** in *out* for the references of a repository, freed with **git_transaction_free**. It locks nothing yet. |
| [**git_transaction_remove**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction_remove.html){: #git_transaction_remove } | Adds to a transaction the removal of the locked reference *refname*. Returns **GIT_ENOTFOUND** when the transaction does not lock it. |
| [**git_transaction_set_reflog**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction_set_reflog.html){: #git_transaction_set_reflog } | Adds to a transaction the replacement of the reflog of the locked reference *refname* by *reflog*. A change of the reference's target in the same transaction then writes nothing to its reflog. Returns **GIT_ENOTFOUND** when the transaction does not lock the reference. |
| [**git_transaction_set_symbolic_target**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction_set_symbolic_target.html){: #git_transaction_set_symbolic_target } | Adds to a transaction a change of the locked reference *refname* into a symbolic reference to the reference *target*, written to the reflog with *sig* and *msg*. Returns **GIT_ENOTFOUND** when the transaction does not lock the reference. |
| [**git_transaction_set_target**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction_set_target.html){: #git_transaction_set_target } | Adds to a transaction a change of the locked reference *refname* to point at the object *target*, written to the reflog with *sig* and *msg*. Returns **GIT_ENOTFOUND** when the transaction does not lock the reference. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
