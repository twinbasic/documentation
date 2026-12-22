---
title: git2_deprecated
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_deprecated
has_toc: false
---

# git2_deprecated module
{: .no_toc }

Names and functions that libgit2 has replaced, kept so that code written for its older versions still works.

The declarations of libgit2's header `git2/deprecated.h`. libgit2's reference documents each name in C, under [git2/deprecated.h](https://libgit2.org/docs/reference/v1.9.1/deprecated/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_diff_patchid_init_options_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_diff_patchid_init_options**](#git_diff_patchid_init_options), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists them all.

| Name | Description |
|------|-------------|
| [**git_blame_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_blame_init_options.html){: #git_blame_init_options } | The older name of **git_blame_options_init**. |
| [**git_blob_create_frombuffer**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_blob_create_frombuffer.html){: #git_blob_create_frombuffer } | The older name of **git_blob_create_from_buffer**. |
| [**git_blob_create_fromdisk**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_blob_create_fromdisk.html){: #git_blob_create_fromdisk } | The older name of **git_blob_create_from_disk**. |
| [**git_blob_create_fromstream**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_blob_create_fromstream.html){: #git_blob_create_fromstream } | The older name of **git_blob_create_from_stream**. |
| [**git_blob_create_fromstream_commit**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_blob_create_fromstream_commit.html){: #git_blob_create_fromstream_commit } | The older name of **git_blob_create_from_stream_commit**. |
| [**git_blob_create_fromworkdir**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_blob_create_fromworkdir.html){: #git_blob_create_fromworkdir } | The older name of **git_blob_create_from_workdir**. |
| [**git_blob_filtered_content**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_blob_filtered_content.html){: #git_blob_filtered_content } | Fills *out* with the blob's content with the filters of the path *as_path* applied, as **git_blob_filter** does. A *check_for_binary_data* other than 0 leaves *out* empty for a blob that looks binary. Deprecated: **git_blob_filter** replaces it. |
| [**git_buf_contains_nul**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_buf_contains_nul.html){: #git_buf_contains_nul } | Returns 1 when the content of a **git_buf** contains a zero byte, 0 when it does not. |
| [**git_buf_free**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_buf_free.html){: #git_buf_free } | The older name of **git_buf_dispose**. |
| [**git_buf_grow**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_buf_grow.html){: #git_buf_grow } | Makes the memory that holds the content of a **git_buf** at least *target_size* bytes; it never makes it smaller. |
| [**git_buf_is_binary**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_buf_is_binary.html){: #git_buf_is_binary } | Returns 1 when the content of a **git_buf** looks like binary data rather than text, 0 when it does not. |
| [**git_buf_set**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_buf_set.html){: #git_buf_set } | Sets the content of a **git_buf** to a copy of the *datalen* bytes at *data*. |
| [**git_checkout_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_checkout_init_options.html){: #git_checkout_init_options } | The older name of **git_checkout_options_init**. |
| [**git_cherrypick_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cherrypick_init_options.html){: #git_cherrypick_init_options } | The older name of **git_cherrypick_options_init**. |
| [**git_clone_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_clone_init_options.html){: #git_clone_init_options } | The older name of **git_clone_options_init**. |
| [**git_cred_default_new**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_default_new.html){: #git_cred_default_new } | The older name of **git_credential_default_new**. |
| [**git_cred_free**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_free.html){: #git_cred_free } | The older name of **git_credential_free**. |
| [**git_cred_get_username**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_get_username.html){: #git_cred_get_username } | The older name of **git_credential_get_username**. |
| [**git_cred_has_username**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_has_username.html){: #git_cred_has_username } | The older name of **git_credential_has_username**. |
| [**git_cred_ssh_custom_new**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_custom_new.html){: #git_cred_ssh_custom_new } | The older name of **git_credential_ssh_custom_new**. |
| [**git_cred_ssh_interactive_new**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_interactive_new.html){: #git_cred_ssh_interactive_new } | The older name of **git_credential_ssh_interactive_new**. |
| [**git_cred_ssh_key_from_agent**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_key_from_agent.html){: #git_cred_ssh_key_from_agent } | The older name of **git_credential_ssh_key_from_agent**. |
| [**git_cred_ssh_key_memory_new**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_key_memory_new.html){: #git_cred_ssh_key_memory_new } | The older name of **git_credential_ssh_key_memory_new**. |
| [**git_cred_ssh_key_new**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_key_new.html){: #git_cred_ssh_key_new } | The older name of **git_credential_ssh_key_new**. |
| [**git_cred_username_new**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_username_new.html){: #git_cred_username_new } | The older name of **git_credential_username_new**. |
| [**git_cred_userpass**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_userpass.html){: #git_cred_userpass } | The older name of **git_credential_userpass**. |
| [**git_cred_userpass_plaintext_new**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_userpass_plaintext_new.html){: #git_cred_userpass_plaintext_new } | The older name of **git_credential_userpass_plaintext_new**. |
| [**git_describe_init_format_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_describe_init_format_options.html){: #git_describe_init_format_options } | The older name of **git_describe_format_options_init**. |
| [**git_describe_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_describe_init_options.html){: #git_describe_init_options } | The older name of **git_describe_options_init**. |
| [**git_diff_commit_as_email**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_commit_as_email.html){: #git_diff_commit_as_email } | Fills *out* with an email that holds the patch of a commit, number *patch_no* of *total_patches*, with the **git_diff_format_email_flags_t** flags *flags* and the diff options *diff_opts*. Deprecated: **git_email_create_from_commit** replaces it. |
| [**git_diff_find_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_find_init_options.html){: #git_diff_find_init_options } | The older name of **git_diff_find_options_init**. |
| [**git_diff_format_email**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_format_email.html){: #git_diff_format_email } | Fills *out* with an email that holds the patch of a diff, made as the options *opts* say. Deprecated: **git_email_create_from_diff** replaces it. |
| [**git_diff_format_email_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_format_email_init_options.html){: #git_diff_format_email_init_options } | The older name of **git_diff_format_email_options_init**. |
| [**git_diff_format_email_options_init**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_format_email_options_init.html){: #git_diff_format_email_options_init } | Fills a **git_diff_format_email_options** with its default values; *version* is **GIT_DIFF_FORMAT_EMAIL_OPTIONS_VERSION**. The structure is deprecated: use **git_email_create_options**. |
| [**git_diff_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_init_options.html){: #git_diff_init_options } | The older name of **git_diff_options_init**. |
| [**git_diff_patchid_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_patchid_init_options.html){: #git_diff_patchid_init_options } | The older name of **git_diff_patchid_options_init**. |
| [**git_fetch_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_fetch_init_options.html){: #git_fetch_init_options } | The older name of **git_fetch_options_init**. |
| [**git_filter_list_apply_to_data**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_filter_list_apply_to_data.html){: #git_filter_list_apply_to_data } | Applies a filter list to the data in the **git_buf** *in*, and fills *out* with the result. Deprecated: **git_filter_list_apply_to_buffer** replaces it. |
| [**git_filter_list_stream_data**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_filter_list_stream_data.html){: #git_filter_list_stream_data } | Applies a filter list to the data in a **git_buf**, and writes the result to the stream *target*. Deprecated: **git_filter_list_stream_buffer** replaces it. |
| [**git_index_add_frombuffer**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_index_add_frombuffer.html){: #git_index_add_frombuffer } | The older name of **git_index_add_from_buffer**. |
| [**git_indexer_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_indexer_init_options.html){: #git_indexer_init_options } | The older name of **git_indexer_options_init**. |
| [**git_merge_file_init_input**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_merge_file_init_input.html){: #git_merge_file_init_input } | The older name of **git_merge_file_input_init**. |
| [**git_merge_file_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_merge_file_init_options.html){: #git_merge_file_init_options } | The older name of **git_merge_file_options_init**. |
| [**git_merge_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_merge_init_options.html){: #git_merge_init_options } | The older name of **git_merge_options_init**. |
| [**git_object__size**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_object__size.html){: #git_object__size } | Returns the size in bytes of the structure that libgit2 keeps in memory for an object of the type *type*, or 0 for a type that is not valid. |
| [**git_oid_iszero**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_oid_iszero.html){: #git_oid_iszero } | The older name of **git_oid_is_zero**. |
| [**git_oidarray_free**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_oidarray_free.html){: #git_oidarray_free } | The older name of **git_oidarray_dispose**. |
| [**git_proxy_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_proxy_init_options.html){: #git_proxy_init_options } | The older name of **git_proxy_options_init**. |
| [**git_push_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_push_init_options.html){: #git_push_init_options } | The older name of **git_push_options_init**. |
| [**git_rebase_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_rebase_init_options.html){: #git_rebase_init_options } | The older name of **git_rebase_options_init**. |
| [**git_reference_is_valid_name**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_reference_is_valid_name.html){: #git_reference_is_valid_name } | Returns 1 when *refname* is a valid reference name, 0 when it is not. Deprecated: **git_reference_name_is_valid** replaces it. |
| [**git_remote_create_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_remote_create_init_options.html){: #git_remote_create_init_options } | The older name of **git_remote_create_options_init**. |
| [**git_remote_is_valid_name**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_remote_is_valid_name.html){: #git_remote_is_valid_name } | Returns 1 when *remote_name* is a valid name for a remote, 0 when it is not. Deprecated: **git_remote_name_is_valid** replaces it. |
| [**git_repository_init_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_repository_init_init_options.html){: #git_repository_init_init_options } | The older name of **git_repository_init_options_init**. |
| [**git_revert_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_revert_init_options.html){: #git_revert_init_options } | The older name of **git_revert_options_init**. |
| [**git_stash_apply_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_stash_apply_init_options.html){: #git_stash_apply_init_options } | The older name of **git_stash_apply_options_init**. |
| [**git_status_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_status_init_options.html){: #git_status_init_options } | The older name of **git_status_options_init**. |
| [**git_strarray_copy**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_strarray_copy.html){: #git_strarray_copy } | Copies the strings of the **git_strarray** *src* into *tgt*, which is then freed with **git_strarray_dispose**. |
| [**git_strarray_free**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_strarray_free.html){: #git_strarray_free } | The older name of **git_strarray_dispose**. |
| [**git_submodule_update_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_submodule_update_init_options.html){: #git_submodule_update_init_options } | The older name of **git_submodule_update_options_init**. |
| [**git_tag_create_frombuffer**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_tag_create_frombuffer.html){: #git_tag_create_frombuffer } | The older name of **git_tag_create_from_buffer**. |
| [**git_treebuilder_write_with_buffer**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_treebuilder_write_with_buffer.html){: #git_treebuilder_write_with_buffer } | Writes the tree of a tree builder to the object database and gives its id in *oid*, as **git_treebuilder_write** does; *tree* is not used. Deprecated: **git_treebuilder_write** replaces it. |
| [**git_worktree_add_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_worktree_add_init_options.html){: #git_worktree_add_init_options } | The older name of **git_worktree_add_options_init**. |
| [**git_worktree_prune_init_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_worktree_prune_init_options.html){: #git_worktree_prune_init_options } | The older name of **git_worktree_prune_options_init**. |
| [**giterr_clear**](https://libgit2.org/docs/reference/v1.9.1/deprecated/giterr_clear.html){: #giterr_clear } | The older name of **git_error_clear**. |
| [**giterr_last**](https://libgit2.org/docs/reference/v1.9.1/deprecated/giterr_last.html){: #giterr_last } | The older name of **git_error_last**. |
| [**giterr_set_oom**](https://libgit2.org/docs/reference/v1.9.1/deprecated/giterr_set_oom.html){: #giterr_set_oom } | The older name of **git_error_set_oom**. |
| [**giterr_set_str**](https://libgit2.org/docs/reference/v1.9.1/deprecated/giterr_set_str.html){: #giterr_set_str } | The older name of **git_error_set_str**. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_commit_signing_cb**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_commit_signing_cb.html){: #git_commit_signing_cb } | A callback that signs a commit as it is created, of the same form as **git_rebase_options.signing_cb**: it fills *signature* with the signature of the commit text *commit_content*, and can fill *signature_field* with the name of the header that holds it. Deprecated: a **git_commit_create_cb** replaces it. |
| [**git_cred_acquire_cb**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_acquire_cb.html){: #git_cred_acquire_cb } | The older name of **git_credential_acquire_cb**. |
| [**git_cred_sign_callback**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_sign_callback.html){: #git_cred_sign_callback } | An older name of **git_credential_sign_cb**. |
| [**git_cred_sign_cb**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_sign_cb.html){: #git_cred_sign_cb } | An older name of **git_credential_sign_cb**. |
| [**git_cred_ssh_interactive_callback**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_interactive_callback.html){: #git_cred_ssh_interactive_callback } | An older name of **git_credential_ssh_interactive_cb**. |
| [**git_cred_ssh_interactive_cb**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_interactive_cb.html){: #git_cred_ssh_interactive_cb } | An older name of **git_credential_ssh_interactive_cb**. |
| [**git_headlist_cb**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_headlist_cb.html){: #git_headlist_cb } | A callback that lists the heads of a remote, one **git_remote_head** in each call. No function of libgit2 1.9.1 takes one. |
| [**git_push_transfer_progress**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_push_transfer_progress.html){: #git_push_transfer_progress } | The older name of **git_push_transfer_progress_cb**. |
| [**git_trace_callback**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_trace_callback.html){: #git_trace_callback } | The older name of **git_trace_cb**. |
| [**git_transfer_progress_cb**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_transfer_progress_cb.html){: #git_transfer_progress_cb } | The older name of **git_indexer_progress_cb**. |

## Types

| Name | Description |
|------|-------------|
| [**git_diff_format_email_options**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_format_email_options.html){: #git_diff_format_email_options } | The options of **git_diff_format_email**: **flags**, **git_diff_format_email_flags_t** values; **patch_no** and **total_patches**, the place of the patch in its series; and **id**, **summary**, **body** and **author**, which describe the commit. **git_diff_format_email_options_init** fills it. Deprecated: **git_email_create_options** replaces it. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_diff_format_email_flags_t**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_diff_format_email_flags_t.html){: #git_diff_format_email_flags_t } | The flags of **git_diff_format_email_options.flags** and of **git_diff_commit_as_email**: **GIT_DIFF_FORMAT_EMAIL_NONE** (0), the default, or **GIT_DIFF_FORMAT_EMAIL_EXCLUDE_SUBJECT_PATCH_MARKER** (1), which leaves `[PATCH]` out of the subject. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_ATTR_FALSE_T**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_ATTR_FALSE_T.html){: #GIT_ATTR_FALSE_T } | `2` | The older name of **GIT_ATTR_VALUE_FALSE**. |
| [**GIT_ATTR_TRUE_T**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_ATTR_TRUE_T.html){: #GIT_ATTR_TRUE_T } | `1` | The older name of **GIT_ATTR_VALUE_TRUE**. |
| [**GIT_ATTR_UNSPECIFIED_T**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_ATTR_UNSPECIFIED_T.html){: #GIT_ATTR_UNSPECIFIED_T } | `0` | The older name of **GIT_ATTR_VALUE_UNSPECIFIED**. |
| **GIT_ATTR_VALUE_T_**{: #GIT_ATTR_VALUE_T_ } | `3` | The older name of **GIT_ATTR_VALUE_STRING**. C's name is **GIT_ATTR_VALUE_T**; the package adds `_` because that name differs only in case from the enumeration **git_attr_value_t**, and twinBASIC names are not case-sensitive. |
| [**GIT_BLOB_FILTER_ATTTRIBUTES_FROM_HEAD**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_BLOB_FILTER_ATTTRIBUTES_FROM_HEAD.html){: #GIT_BLOB_FILTER_ATTTRIBUTES_FROM_HEAD } | `4` | An older name, misspelt, of **GIT_BLOB_FILTER_ATTRIBUTES_FROM_HEAD**. |
| [**GIT_CREDTYPE_DEFAULT**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CREDTYPE_DEFAULT.html){: #GIT_CREDTYPE_DEFAULT } | `8` | The older name of **GIT_CREDENTIAL_DEFAULT_** (C's **GIT_CREDENTIAL_DEFAULT**). |
| [**GIT_CREDTYPE_SSH_CUSTOM**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CREDTYPE_SSH_CUSTOM.html){: #GIT_CREDTYPE_SSH_CUSTOM } | `4` | The older name of **GIT_CREDENTIAL_SSH_CUSTOM_** (C's **GIT_CREDENTIAL_SSH_CUSTOM**). |
| [**GIT_CREDTYPE_SSH_INTERACTIVE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CREDTYPE_SSH_INTERACTIVE.html){: #GIT_CREDTYPE_SSH_INTERACTIVE } | `16` | The older name of **GIT_CREDENTIAL_SSH_INTERACTIVE_** (C's **GIT_CREDENTIAL_SSH_INTERACTIVE**). |
| [**GIT_CREDTYPE_SSH_KEY**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CREDTYPE_SSH_KEY.html){: #GIT_CREDTYPE_SSH_KEY } | `2` | The older name of **GIT_CREDENTIAL_SSH_KEY_** (C's **GIT_CREDENTIAL_SSH_KEY**). |
| [**GIT_CREDTYPE_SSH_MEMORY**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CREDTYPE_SSH_MEMORY.html){: #GIT_CREDTYPE_SSH_MEMORY } | `64` | The older name of **GIT_CREDENTIAL_SSH_MEMORY**. |
| [**GIT_CREDTYPE_USERNAME**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CREDTYPE_USERNAME.html){: #GIT_CREDTYPE_USERNAME } | `32` | The older name of **GIT_CREDENTIAL_USERNAME_** (C's **GIT_CREDENTIAL_USERNAME**). |
| [**GIT_CREDTYPE_USERPASS_PLAINTEXT**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CREDTYPE_USERPASS_PLAINTEXT.html){: #GIT_CREDTYPE_USERPASS_PLAINTEXT } | `1` | The older name of **GIT_CREDENTIAL_USERPASS_PLAINTEXT_** (C's **GIT_CREDENTIAL_USERPASS_PLAINTEXT**). |
| [**GIT_CVAR_FALSE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CVAR_FALSE.html){: #GIT_CVAR_FALSE } | `0` | The older name of **GIT_CONFIGMAP_FALSE**. |
| [**GIT_CVAR_INT32**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CVAR_INT32.html){: #GIT_CVAR_INT32 } | `2` | The older name of **GIT_CONFIGMAP_INT32**. |
| [**GIT_CVAR_STRING**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CVAR_STRING.html){: #GIT_CVAR_STRING } | `3` | The older name of **GIT_CONFIGMAP_STRING**. |
| [**GIT_CVAR_TRUE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_CVAR_TRUE.html){: #GIT_CVAR_TRUE } | `1` | The older name of **GIT_CONFIGMAP_TRUE**. |
| [**GIT_DIFF_FORMAT_EMAIL_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_DIFF_FORMAT_EMAIL_OPTIONS_VERSION.html){: #GIT_DIFF_FORMAT_EMAIL_OPTIONS_VERSION } | `1` | The version of **git_diff_format_email_options**, to give **git_diff_format_email_options_init**. |
| [**GIT_ERROR_SHA1**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_ERROR_SHA1.html){: #GIT_ERROR_SHA1 } | `33` | The older name of **GIT_ERROR_SHA**. |
| [**GIT_IDXENTRY_ADDED**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_ADDED.html){: #GIT_IDXENTRY_ADDED } | `8` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_CONFLICTED**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_CONFLICTED.html){: #GIT_IDXENTRY_CONFLICTED } | `128` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_EXTENDED**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_EXTENDED.html){: #GIT_IDXENTRY_EXTENDED } | `16384` | The older name of **GIT_INDEX_ENTRY_EXTENDED**. |
| [**GIT_IDXENTRY_EXTENDED_FLAGS**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_EXTENDED_FLAGS.html){: #GIT_IDXENTRY_EXTENDED_FLAGS } | `24576` | The older name of **GIT_INDEX_ENTRY_EXTENDED_FLAGS**, the flags **GIT_INDEX_ENTRY_INTENT_TO_ADD** and **GIT_INDEX_ENTRY_SKIP_WORKTREE** together. |
| [**GIT_IDXENTRY_EXTENDED2**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_EXTENDED2.html){: #GIT_IDXENTRY_EXTENDED2 } | `32768` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_HASHED**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_HASHED.html){: #GIT_IDXENTRY_HASHED } | `16` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_INTENT_TO_ADD**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_INTENT_TO_ADD.html){: #GIT_IDXENTRY_INTENT_TO_ADD } | `8192` | The older name of **GIT_INDEX_ENTRY_INTENT_TO_ADD**. |
| [**GIT_IDXENTRY_NAMEMASK**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_NAMEMASK.html){: #GIT_IDXENTRY_NAMEMASK } | `4095` | The older name of **GIT_INDEX_ENTRY_NAMEMASK**. |
| [**GIT_IDXENTRY_NEW_SKIP_WORKTREE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_NEW_SKIP_WORKTREE.html){: #GIT_IDXENTRY_NEW_SKIP_WORKTREE } | `512` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_REMOVE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_REMOVE.html){: #GIT_IDXENTRY_REMOVE } | `2` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_SKIP_WORKTREE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_SKIP_WORKTREE.html){: #GIT_IDXENTRY_SKIP_WORKTREE } | `16384` | The older name of **GIT_INDEX_ENTRY_SKIP_WORKTREE**. |
| [**GIT_IDXENTRY_STAGEMASK**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_STAGEMASK.html){: #GIT_IDXENTRY_STAGEMASK } | `12288` | The older name of **GIT_INDEX_ENTRY_STAGEMASK**. |
| [**GIT_IDXENTRY_STAGESHIFT**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_STAGESHIFT.html){: #GIT_IDXENTRY_STAGESHIFT } | `12` | The older name of **GIT_INDEX_ENTRY_STAGESHIFT**. |
| [**GIT_IDXENTRY_UNHASHED**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_UNHASHED.html){: #GIT_IDXENTRY_UNHASHED } | `32` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_UNPACKED**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_UNPACKED.html){: #GIT_IDXENTRY_UNPACKED } | `256` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_UPDATE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_UPDATE.html){: #GIT_IDXENTRY_UPDATE } | `1` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_IDXENTRY_UPTODATE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_UPTODATE.html){: #GIT_IDXENTRY_UPTODATE } | `4` | A flag of an index entry for libgit2's own use, no longer public; it has the value of **GIT_INDEX_ENTRY_UPTODATE**. |
| [**GIT_IDXENTRY_VALID**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_VALID.html){: #GIT_IDXENTRY_VALID } | `32768` | The older name of **GIT_INDEX_ENTRY_VALID**. |
| [**GIT_IDXENTRY_WT_REMOVE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_IDXENTRY_WT_REMOVE.html){: #GIT_IDXENTRY_WT_REMOVE } | `64` | A flag of an index entry for libgit2's own use, no longer public. |
| [**GIT_INDEXCAP_FROM_OWNER**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_INDEXCAP_FROM_OWNER.html){: #GIT_INDEXCAP_FROM_OWNER } | `-1` | The older name of **GIT_INDEX_CAPABILITY_FROM_OWNER**. |
| [**GIT_INDEXCAP_IGNORE_CASE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_INDEXCAP_IGNORE_CASE.html){: #GIT_INDEXCAP_IGNORE_CASE } | `1` | The older name of **GIT_INDEX_CAPABILITY_IGNORE_CASE**. |
| [**GIT_INDEXCAP_NO_FILEMODE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_INDEXCAP_NO_FILEMODE.html){: #GIT_INDEXCAP_NO_FILEMODE } | `2` | The older name of **GIT_INDEX_CAPABILITY_NO_FILEMODE**. |
| [**GIT_INDEXCAP_NO_SYMLINKS**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_INDEXCAP_NO_SYMLINKS.html){: #GIT_INDEXCAP_NO_SYMLINKS } | `4` | The older name of **GIT_INDEX_CAPABILITY_NO_SYMLINKS**. |
| [**GIT_OBJ__EXT1**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ__EXT1.html){: #GIT_OBJ__EXT1 } | `0` | An object type value that is reserved and not public. |
| [**GIT_OBJ__EXT2**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ__EXT2.html){: #GIT_OBJ__EXT2 } | `5` | An object type value that is reserved and not public. |
| [**GIT_OBJ_ANY**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ_ANY.html){: #GIT_OBJ_ANY } | `-2` | The older name of **GIT_OBJECT_ANY**. |
| [**GIT_OBJ_BAD**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ_BAD.html){: #GIT_OBJ_BAD } | `-1` | The older name of **GIT_OBJECT_INVALID**. |
| [**GIT_OBJ_BLOB**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ_BLOB.html){: #GIT_OBJ_BLOB } | `3` | The older name of **GIT_OBJECT_BLOB**. |
| [**GIT_OBJ_COMMIT**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ_COMMIT.html){: #GIT_OBJ_COMMIT } | `1` | The older name of **GIT_OBJECT_COMMIT**. |
| [**GIT_OBJ_OFS_DELTA**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ_OFS_DELTA.html){: #GIT_OBJ_OFS_DELTA } | `6` | The older name of **GIT_OBJECT_OFS_DELTA**. |
| [**GIT_OBJ_REF_DELTA**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ_REF_DELTA.html){: #GIT_OBJ_REF_DELTA } | `7` | The older name of **GIT_OBJECT_REF_DELTA**. |
| [**GIT_OBJ_TAG**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ_TAG.html){: #GIT_OBJ_TAG } | `4` | The older name of **GIT_OBJECT_TAG**. |
| [**GIT_OBJ_TREE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OBJ_TREE.html){: #GIT_OBJ_TREE } | `2` | The older name of **GIT_OBJECT_TREE**. |
| [**GIT_OID_HEX_ZERO**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OID_HEX_ZERO.html){: #GIT_OID_HEX_ZERO } | `"0000000000000000000000000000000000000000"` | The older name of **GIT_OID_SHA1_HEXZERO**, the text of a SHA-1 object id whose bytes are all 0. |
| [**GIT_OID_HEXSZ**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OID_HEXSZ.html){: #GIT_OID_HEXSZ } | `40` | The older name of **GIT_OID_SHA1_HEXSIZE**, the length of a SHA-1 object id in hexadecimal digits. |
| [**GIT_OID_RAWSZ**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_OID_RAWSZ.html){: #GIT_OID_RAWSZ } | `20` | The older name of **GIT_OID_SHA1_SIZE**, the size of a SHA-1 object id in bytes. |
| [**GIT_REF_FORMAT_ALLOW_ONELEVEL**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REF_FORMAT_ALLOW_ONELEVEL.html){: #GIT_REF_FORMAT_ALLOW_ONELEVEL } | `1` | The older name of **GIT_REFERENCE_FORMAT_ALLOW_ONELEVEL**. |
| [**GIT_REF_FORMAT_NORMAL**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REF_FORMAT_NORMAL.html){: #GIT_REF_FORMAT_NORMAL } | `0` | The older name of **GIT_REFERENCE_FORMAT_NORMAL**. |
| [**GIT_REF_FORMAT_REFSPEC_PATTERN**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REF_FORMAT_REFSPEC_PATTERN.html){: #GIT_REF_FORMAT_REFSPEC_PATTERN } | `2` | The older name of **GIT_REFERENCE_FORMAT_REFSPEC_PATTERN**. |
| [**GIT_REF_FORMAT_REFSPEC_SHORTHAND**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REF_FORMAT_REFSPEC_SHORTHAND.html){: #GIT_REF_FORMAT_REFSPEC_SHORTHAND } | `4` | The older name of **GIT_REFERENCE_FORMAT_REFSPEC_SHORTHAND**. |
| [**GIT_REF_INVALID**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REF_INVALID.html){: #GIT_REF_INVALID } | `0` | The older name of **GIT_REFERENCE_INVALID**. |
| [**GIT_REF_LISTALL**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REF_LISTALL.html){: #GIT_REF_LISTALL } | `3` | The older name of **GIT_REFERENCE_ALL**. |
| [**GIT_REF_OID**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REF_OID.html){: #GIT_REF_OID } | `1` | The older name of **GIT_REFERENCE_DIRECT**. |
| [**GIT_REF_SYMBOLIC**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REF_SYMBOLIC.html){: #GIT_REF_SYMBOLIC } | `2` | The older name of **GIT_REFERENCE_SYMBOLIC**. |
| [**GIT_REVPARSE_MERGE_BASE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REVPARSE_MERGE_BASE.html){: #GIT_REVPARSE_MERGE_BASE } | `4` | The older name of **GIT_REVSPEC_MERGE_BASE**. |
| [**GIT_REVPARSE_RANGE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REVPARSE_RANGE.html){: #GIT_REVPARSE_RANGE } | `2` | The older name of **GIT_REVSPEC_RANGE**. |
| [**GIT_REVPARSE_SINGLE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GIT_REVPARSE_SINGLE.html){: #GIT_REVPARSE_SINGLE } | `1` | The older name of **GIT_REVSPEC_SINGLE**. |
| [**GITERR_CALLBACK**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_CALLBACK.html){: #GITERR_CALLBACK } | `26` | The older name of **GIT_ERROR_CALLBACK**. |
| [**GITERR_CHECKOUT**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_CHECKOUT.html){: #GITERR_CHECKOUT } | `20` | The older name of **GIT_ERROR_CHECKOUT**. |
| [**GITERR_CHERRYPICK**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_CHERRYPICK.html){: #GITERR_CHERRYPICK } | `27` | The older name of **GIT_ERROR_CHERRYPICK**. |
| [**GITERR_CONFIG**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_CONFIG.html){: #GITERR_CONFIG } | `7` | The older name of **GIT_ERROR_CONFIG**. |
| [**GITERR_DESCRIBE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_DESCRIBE.html){: #GITERR_DESCRIBE } | `28` | The older name of **GIT_ERROR_DESCRIBE**. |
| [**GITERR_FETCHHEAD**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_FETCHHEAD.html){: #GITERR_FETCHHEAD } | `21` | The older name of **GIT_ERROR_FETCHHEAD**. |
| [**GITERR_FILESYSTEM**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_FILESYSTEM.html){: #GITERR_FILESYSTEM } | `30` | The older name of **GIT_ERROR_FILESYSTEM**. |
| [**GITERR_FILTER**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_FILTER.html){: #GITERR_FILTER } | `24` | The older name of **GIT_ERROR_FILTER**. |
| [**GITERR_INDEX**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_INDEX.html){: #GITERR_INDEX } | `10` | The older name of **GIT_ERROR_INDEX**. |
| [**GITERR_INDEXER**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_INDEXER.html){: #GITERR_INDEXER } | `15` | The older name of **GIT_ERROR_INDEXER**. |
| [**GITERR_INVALID**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_INVALID.html){: #GITERR_INVALID } | `3` | The older name of **GIT_ERROR_INVALID**. |
| [**GITERR_MERGE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_MERGE.html){: #GITERR_MERGE } | `22` | The older name of **GIT_ERROR_MERGE**. |
| [**GITERR_NET**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_NET.html){: #GITERR_NET } | `12` | The older name of **GIT_ERROR_NET**. |
| [**GITERR_NOMEMORY**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_NOMEMORY.html){: #GITERR_NOMEMORY } | `1` | The older name of **GIT_ERROR_NOMEMORY**. |
| [**GITERR_NONE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_NONE.html){: #GITERR_NONE } | `0` | The older name of **GIT_ERROR_NONE**. |
| [**GITERR_OBJECT**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_OBJECT.html){: #GITERR_OBJECT } | `11` | The older name of **GIT_ERROR_OBJECT**. |
| [**GITERR_ODB**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_ODB.html){: #GITERR_ODB } | `9` | The older name of **GIT_ERROR_ODB**. |
| [**GITERR_OS**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_OS.html){: #GITERR_OS } | `2` | The older name of **GIT_ERROR_OS**. |
| [**GITERR_PATCH**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_PATCH.html){: #GITERR_PATCH } | `31` | The older name of **GIT_ERROR_PATCH**. |
| [**GITERR_REBASE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_REBASE.html){: #GITERR_REBASE } | `29` | The older name of **GIT_ERROR_REBASE**. |
| [**GITERR_REFERENCE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_REFERENCE.html){: #GITERR_REFERENCE } | `4` | The older name of **GIT_ERROR_REFERENCE**. |
| [**GITERR_REGEX**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_REGEX.html){: #GITERR_REGEX } | `8` | The older name of **GIT_ERROR_REGEX**. |
| [**GITERR_REPOSITORY**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_REPOSITORY.html){: #GITERR_REPOSITORY } | `6` | The older name of **GIT_ERROR_REPOSITORY**. |
| [**GITERR_REVERT**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_REVERT.html){: #GITERR_REVERT } | `25` | The older name of **GIT_ERROR_REVERT**. |
| [**GITERR_SHA1**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_SHA1.html){: #GITERR_SHA1 } | `33` | The older name of **GIT_ERROR_SHA1**, itself an older name of **GIT_ERROR_SHA**. |
| [**GITERR_SSH**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_SSH.html){: #GITERR_SSH } | `23` | The older name of **GIT_ERROR_SSH**. |
| [**GITERR_SSL**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_SSL.html){: #GITERR_SSL } | `16` | The older name of **GIT_ERROR_SSL**. |
| [**GITERR_STASH**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_STASH.html){: #GITERR_STASH } | `19` | The older name of **GIT_ERROR_STASH**. |
| [**GITERR_SUBMODULE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_SUBMODULE.html){: #GITERR_SUBMODULE } | `17` | The older name of **GIT_ERROR_SUBMODULE**. |
| [**GITERR_TAG**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_TAG.html){: #GITERR_TAG } | `13` | The older name of **GIT_ERROR_TAG**. |
| [**GITERR_THREAD**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_THREAD.html){: #GITERR_THREAD } | `18` | The older name of **GIT_ERROR_THREAD**. |
| [**GITERR_TREE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_TREE.html){: #GITERR_TREE } | `14` | The older name of **GIT_ERROR_TREE**. |
| [**GITERR_WORKTREE**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_WORKTREE.html){: #GITERR_WORKTREE } | `32` | The older name of **GIT_ERROR_WORKTREE**. |
| [**GITERR_ZLIB**](https://libgit2.org/docs/reference/v1.9.1/deprecated/GITERR_ZLIB.html){: #GITERR_ZLIB } | `5` | The older name of **GIT_ERROR_ZLIB**. |
| [**LIBGIT2_VER_MAJOR**](https://libgit2.org/docs/reference/v1.9.1/deprecated/LIBGIT2_VER_MAJOR.html){: #LIBGIT2_VER_MAJOR } | `1` | The older name of **LIBGIT2_VERSION_MAJOR**. |
| [**LIBGIT2_VER_MINOR**](https://libgit2.org/docs/reference/v1.9.1/deprecated/LIBGIT2_VER_MINOR.html){: #LIBGIT2_VER_MINOR } | `9` | The older name of **LIBGIT2_VERSION_MINOR**. |
| [**LIBGIT2_VER_PATCH**](https://libgit2.org/docs/reference/v1.9.1/deprecated/LIBGIT2_VER_PATCH.html){: #LIBGIT2_VER_PATCH } | `0` | The older name of **LIBGIT2_VERSION_PATCH**. |
| [**LIBGIT2_VER_REVISION**](https://libgit2.org/docs/reference/v1.9.1/deprecated/LIBGIT2_VER_REVISION.html){: #LIBGIT2_VER_REVISION } | `1` | The older name of **LIBGIT2_VERSION_REVISION**. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_attr_t**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_attr_t.html){: #git_attr_t } | **git_attr_value_t** | The older name of **git_attr_value_t**. |
| [**git_cred**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred.html){: #git_cred } | **git_credential** | The older name of **git_credential**. |
| [**git_cred_default**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_default.html){: #git_cred_default } | **git_credential_default** | The older name of **git_credential_default**. |
| [**git_cred_ssh_custom**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_custom.html){: #git_cred_ssh_custom } | **git_credential_ssh_custom** | The older name of **git_credential_ssh_custom**. |
| [**git_cred_ssh_interactive**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_interactive.html){: #git_cred_ssh_interactive } | **git_credential_ssh_interactive** | The older name of **git_credential_ssh_interactive**. |
| [**git_cred_ssh_key**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_ssh_key.html){: #git_cred_ssh_key } | **git_credential_ssh_key** | The older name of **git_credential_ssh_key**. |
| [**git_cred_username**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_username.html){: #git_cred_username } | **git_credential_username** | The older name of **git_credential_username**. |
| [**git_cred_userpass_payload**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_userpass_payload.html){: #git_cred_userpass_payload } | **git_credential_userpass_payload** | The older name of **git_credential_userpass_payload**. |
| [**git_cred_userpass_plaintext**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cred_userpass_plaintext.html){: #git_cred_userpass_plaintext } | **git_credential_userpass_plaintext** | The older name of **git_credential_userpass_plaintext**. |
| [**git_credtype_t**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_credtype_t.html){: #git_credtype_t } | **git_credential_t** | The older name of **git_credential_t**. |
| [**git_cvar_map**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_cvar_map.html){: #git_cvar_map } | **git_configmap** | The older name of **git_configmap**. |
| [**git_otype**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_otype.html){: #git_otype } | **git_object_t** | The older name of **git_object_t**. |
| [**git_ref_t**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_ref_t.html){: #git_ref_t } | **git_reference_t** | The older name of **git_reference_t**. |
| [**git_reference_normalize_t**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_reference_normalize_t.html){: #git_reference_normalize_t } | **git_reference_format_t** | The older name of **git_reference_format_t**. |
| [**git_remote_completion_type**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_remote_completion_type.html){: #git_remote_completion_type } | **git_remote_completion_t** | The older name of **git_remote_completion_t**. |
| [**git_revparse_mode_t**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_revparse_mode_t.html){: #git_revparse_mode_t } | **git_revspec_t** | The older name of **git_revspec_t**. |
| [**git_transfer_progress**](https://libgit2.org/docs/reference/v1.9.1/deprecated/git_transfer_progress.html){: #git_transfer_progress } | **git_indexer_progress** | The older name of **git_indexer_progress**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
