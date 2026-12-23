---
title: git2_remote
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_remote
has_toc: false
---

# git2_remote module
{: .no_toc }

Remotes: creating and configuring them, connecting to them, and fetching from and pushing to them.

The declarations of libgit2's header `git2/remote.h`. libgit2's reference documents each name in C, under [git2/remote.h](https://libgit2.org/docs/reference/v1.9.1/remote/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_fetch_options_init**](https://libgit2.org/docs/reference/v1.9.1/remote/git_fetch_options_init.html){: #git_fetch_options_init } | Fills a **git_fetch_options** with its default values; *version* is **GIT_FETCH_OPTIONS_VERSION**. |
| [**git_push_options_init**](https://libgit2.org/docs/reference/v1.9.1/remote/git_push_options_init.html){: #git_push_options_init } | Fills a **git_push_options** with its default values; *version* is **GIT_PUSH_OPTIONS_VERSION**. |
| [**git_remote_add_fetch**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_add_fetch.html){: #git_remote_add_fetch } | Adds the fetch refspec *refspec* to the configuration of the remote named *remote*. Remotes already loaded are not affected. Returns **GIT_EINVALIDSPEC** when the refspec is not valid. |
| [**git_remote_add_push**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_add_push.html){: #git_remote_add_push } | Adds the push refspec *refspec* to the configuration of the remote named *remote*. Remotes already loaded are not affected. Returns **GIT_EINVALIDSPEC** when the refspec is not valid. |
| [**git_remote_autotag**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_autotag.html){: #git_remote_autotag } | Returns the remote's setting for downloading tags, a **git_remote_autotag_option_t** value. |
| [**git_remote_connect**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_connect.html){: #git_remote_connect } | Connects to the remote with the callbacks, the proxy options and the extra HTTP headers given. *direction*, a **git_direction** value, says whether the connection is to fetch or to push. |
| [**git_remote_connect_ext**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_connect_ext.html){: #git_remote_connect_ext } | Connects to the remote with the options in *opts*, which are also the defaults of the operations that follow on the connection. *direction*, a **git_direction** value, says whether the connection is to fetch or to push. |
| [**git_remote_connect_options_init**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_connect_options_init.html){: #git_remote_connect_options_init } | Fills a **git_remote_connect_options** with its default values; *version* is **GIT_REMOTE_CONNECT_OPTIONS_VERSION**. |
| [**git_remote_connected**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_connected.html){: #git_remote_connected } | Returns 1 when the remote's transport is connected, 0 when it is not. |
| [**git_remote_create**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_create.html){: #git_remote_create } | Adds a remote named *name*, with the URL *url* and the default fetch refspec, to the repository's configuration, and gives it in *out*, a new **git_remote** freed with **git_remote_free**. Returns **GIT_EEXISTS** when the remote exists, and **GIT_EINVALIDSPEC** when the name is not valid. |
| [**git_remote_create_anonymous**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_create_anonymous.html){: #git_remote_create_anonymous } | Creates a remote in memory, with no name, for the URL *url*, and gives it in *out*, a new **git_remote** freed with **git_remote_free**. The repository's configuration applies to it, such as its `insteadOf` settings. |
| [**git_remote_create_detached**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_create_detached.html){: #git_remote_create_detached } | Creates a remote in memory, with no repository, for the URL *url*, and gives it in *out*, a new **git_remote** freed with **git_remote_free**. No configuration applies to it. |
| [**git_remote_create_options_init**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_create_options_init.html){: #git_remote_create_options_init } | Fills a **git_remote_create_options** with its default values; *version* is **GIT_REMOTE_CREATE_OPTIONS_VERSION**. |
| [**git_remote_create_with_fetchspec**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_create_with_fetchspec.html){: #git_remote_create_with_fetchspec } | Adds a remote as **git_remote_create** does, but with the fetch refspec *fetch*, or the default one when *fetch* is 0. |
| [**git_remote_create_with_opts**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_create_with_opts.html){: #git_remote_create_with_opts } | Creates a remote for the URL *url* with the options in *opts*, and gives it in *out*, a new **git_remote** freed with **git_remote_free**. The options can make it detached or anonymous. |
| [**git_remote_default_branch**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_default_branch.html){: #git_remote_default_branch } | Gives in *out*, a **git_buf** freed with **git_buf_dispose**, the name of the remote's default branch, the one its `HEAD` points to. The remote is connected first. Returns **GIT_ENOTFOUND** when the remote has no references, or none points to the commit of its `HEAD`. |
| [**git_remote_delete**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_delete.html){: #git_remote_delete } | Deletes the remote named *name* from the configuration, with its remote-tracking branches. |
| [**git_remote_disconnect**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_disconnect.html){: #git_remote_disconnect } | Closes the remote's connection. |
| [**git_remote_download**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_download.html){: #git_remote_download } | Connects to the remote if needed, negotiates with it which objects are missing, and downloads and indexes the pack file that holds them, with the options *opts*. *refspecs* chooses what to fetch, the remote's own refspecs when it is empty. The references are not updated: **git_remote_update_tips** does that. |
| [**git_remote_dup**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_dup.html){: #git_remote_dup } | Gives a copy of a **git_remote** in *dest*, freed with **git_remote_free**. The callbacks are not copied. |
| [**git_remote_fetch**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_fetch.html){: #git_remote_fetch } | Fetches from the remote: connects, downloads, disconnects and updates the remote-tracking references, with *refspecs*, the remote's own when it is empty, and the options *opts*. *reflog_message* is the message of the reflog entries; when it is 0, the message is `fetch` and the remote's name, or its URL for a remote with no name. |
| [**git_remote_free**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_free.html){: #git_remote_free } | Frees a **git_remote**, and closes its connection if it is open. |
| [**git_remote_get_fetch_refspecs**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_get_fetch_refspecs.html){: #git_remote_get_fetch_refspecs } | Gives the remote's fetch refspecs in *array*, a **git_strarray** freed with **git_strarray_dispose**. |
| [**git_remote_get_push_refspecs**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_get_push_refspecs.html){: #git_remote_get_push_refspecs } | Gives the remote's push refspecs in *array*, a **git_strarray** freed with **git_strarray_dispose**. |
| [**git_remote_get_refspec**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_get_refspec.html){: #git_remote_get_refspec } | Returns the refspec at position *n* of the remote, counted from 0, a **git_refspec** that belongs to the remote, or 0 when there is no such refspec. |
| [**git_remote_init_callbacks**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_init_callbacks.html){: #git_remote_init_callbacks } | Fills a **git_remote_callbacks** with its default values; *version* is **GIT_REMOTE_CALLBACKS_VERSION**. |
| [**git_remote_list**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_list.html){: #git_remote_list } | Gives the names of the repository's remotes in *out*, a **git_strarray** freed with **git_strarray_dispose**. |
| [**git_remote_lookup**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_lookup.html){: #git_remote_lookup } | Looks up the remote named *name* in the repository's configuration: gives a new **git_remote** in *out*, freed with **git_remote_free**. Returns **GIT_ENOTFOUND** when there is no such remote, and **GIT_EINVALIDSPEC** when the name is not valid. |
| [**git_remote_ls**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_ls.html){: #git_remote_ls } | Gives the references that the remote announced when it connected: in *out*, the address of an array of *size* addresses of **git_remote_head** structures. The array belongs to the remote, and stays valid until the remote connects again. |
| [**git_remote_name**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_name.html){: #git_remote_name } | Returns the address of the remote's name, in UTF-8, or 0 for an anonymous remote. |
| [**git_remote_name_is_valid**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_name_is_valid.html){: #git_remote_name_is_valid } | Gives in *valid* 1 when *remote_name* is a valid name for a remote, 0 when it is not. |
| [**git_remote_owner**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_owner.html){: #git_remote_owner } | Returns the **git_repository** of the remote. |
| [**git_remote_prune**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_prune.html){: #git_remote_prune } | Deletes the remote-tracking references whose branches are no longer on the remote. When *callbacks* is `ByVal vbNullPtr`, those given to **git_remote_connect** apply. |
| [**git_remote_prune_refs**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_prune_refs.html){: #git_remote_prune_refs } | Returns 1 when the configuration says that a fetch from the remote prunes (`remote.<name>.prune`, or else `fetch.prune`), 0 when it does not. |
| [**git_remote_push**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_push.html){: #git_remote_push } | Pushes to the remote with *refspecs*, the configured ones when it is empty, and the options *opts*: uploads the objects and updates the references. |
| [**git_remote_pushurl**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_pushurl.html){: #git_remote_pushurl } | Returns the address of the URL that the remote pushes to, in UTF-8, or 0 when the remote has no URL of its own for pushing. |
| [**git_remote_refspec_count**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_refspec_count.html){: #git_remote_refspec_count } | Returns the number of refspecs of the remote. |
| [**git_remote_rename**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_rename.html){: #git_remote_rename } | Renames the remote *name* to *new_name*, with its remote-tracking branches and its configuration, and gives in *problems* the refspecs that could not be renamed, a **git_strarray** freed with **git_strarray_dispose**. Returns **GIT_EEXISTS** when a remote of the new name exists, and **GIT_EINVALIDSPEC** when the name is not valid. |
| [**git_remote_set_autotag**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_set_autotag.html){: #git_remote_set_autotag } | Sets in the configuration the setting for downloading tags of the remote named *remote*, a **git_remote_autotag_option_t** value. Remotes already loaded are not affected. |
| [**git_remote_set_instance_pushurl**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_set_instance_pushurl.html){: #git_remote_set_instance_pushurl } | Sets the push URL of this **git_remote** only, without changing the configuration. |
| [**git_remote_set_instance_url**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_set_instance_url.html){: #git_remote_set_instance_url } | Sets the URL of this **git_remote** only, without changing the configuration. |
| [**git_remote_set_pushurl**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_set_pushurl.html){: #git_remote_set_pushurl } | Sets in the configuration the push URL of the remote named *remote*. Remotes already loaded are not affected. |
| [**git_remote_set_url**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_set_url.html){: #git_remote_set_url } | Sets in the configuration the URL of the remote named *remote*. Remotes already loaded are not affected. |
| [**git_remote_stats**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_stats.html){: #git_remote_stats } | Returns the address of the **git_indexer_progress** that a fetch fills with its statistics. |
| [**git_remote_stop**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_stop.html){: #git_remote_stop } | Asks the remote's network operation in progress to stop, which it does at its next check. |
| [**git_remote_update_tips**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_update_tips.html){: #git_remote_update_tips } | Updates the references after **git_remote_download**: *update_flags* is a combination of **git_remote_update_flags** values, and *download_tags* must be the setting the download used. *reflog_message* is the message of the reflog entries; when it is 0, a fetch writes `fetch` and the remote's name. |
| [**git_remote_upload**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_upload.html){: #git_remote_upload } | Connects to the remote if needed, negotiates with it which objects it lacks, and sends it a pack file that holds them, with the options *opts*. *refspecs* chooses what to push, the remote's own refspecs when it is empty. |
| [**git_remote_url**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_url.html){: #git_remote_url } | Returns the address of the remote's URL, in UTF-8, with any `insteadOf` setting applied. It does not return a push URL: **git_remote_pushurl** does. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_push_negotiation**](https://libgit2.org/docs/reference/v1.9.1/remote/git_push_negotiation.html){: #git_push_negotiation } | The type of **git_remote_callbacks.push_negotiation**, called once before a push uploads, with the updates it is about to make: *updates* is the first of *len* addresses of **git_push_update** structures. A result other than 0 stops the push. |
| [**git_push_transfer_progress_cb**](https://libgit2.org/docs/reference/v1.9.1/remote/git_push_transfer_progress_cb.html){: #git_push_transfer_progress_cb } | The type of **git_remote_callbacks.push_transfer_progress**, which reports the progress of a push's upload: the objects sent so far (*current*), their total (*total*), and the bytes sent. A result other than 0 stops the push. |
| [**git_push_update_reference_cb**](https://libgit2.org/docs/reference/v1.9.1/remote/git_push_update_reference_cb.html){: #git_push_update_reference_cb } | The type of **git_remote_callbacks.push_update_reference**, called for each reference that a push updates on the server: *status* is 0 when the server accepted the update, and otherwise the address of the server's reason for refusing it, in UTF-8. |
| **git_remote_callbacks_completion_cb**{: #git_remote_callbacks_completion_cb } | The type of **git_remote_callbacks.completion**, which libgit2 does not call. |
| **git_remote_callbacks_update_refs_cb**{: #git_remote_callbacks_update_refs_cb } | The type of **git_remote_callbacks.update_refs**, called for each local reference that a fetch or push updates, with its name, its old and new ids (*a* and *b*), and the **git_refspec** that matched it, or 0 when none did. A negative result stops the operation. |
| **git_remote_callbacks_update_tips_cb**{: #git_remote_callbacks_update_tips_cb } | The type of **git_remote_callbacks.update_tips**, called for each local reference that a fetch or push updates, with its name and its old and new ids (*a* and *b*). **update_refs** replaces it, and is called instead when both are set. |
| [**git_remote_ready_cb**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_ready_cb.html){: #git_remote_ready_cb } | The type of **git_remote_callbacks.remote_ready**, called just before the remote connects; *direction* is a **git_direction** value. The callback can change the URL with **git_remote_set_instance_url**. |
| [**git_url_resolve_cb**](https://libgit2.org/docs/reference/v1.9.1/remote/git_url_resolve_cb.html){: #git_url_resolve_cb } | The type of **git_remote_callbacks.resolve_url**, which can give in *url_resolved* another URL to connect to in place of *url*, or return **GIT_PASSTHROUGH** to keep it. Deprecated: **git_remote_ready_cb** with **git_remote_set_instance_url** replaces it. |

## Types

| Name | Description |
|------|-------------|
| [**git_fetch_options**](https://libgit2.org/docs/reference/v1.9.1/remote/git_fetch_options.html){: #git_fetch_options } | The options of a fetch, for **git_remote_fetch**, **git_remote_download** and **git_clone_options.fetch_opts**: among them **callbacks**, **prune**, **download_tags**, **depth**, the number of commits to fetch (0 for the whole history), **proxy_opts** and **custom_headers**. **git_fetch_options_init** fills it. |
| [**git_push_options**](https://libgit2.org/docs/reference/v1.9.1/remote/git_push_options.html){: #git_push_options } | The options of a push, for **git_remote_push** and **git_remote_upload**: among them **callbacks**, **pb_parallelism**, the number of threads that build the pack file (0 to let libgit2 choose), **proxy_opts**, **custom_headers**, and **remote_push_options**, the push options sent to the server. **git_push_options_init** fills it. |
| [**git_push_update**](https://libgit2.org/docs/reference/v1.9.1/remote/git_push_update.html){: #git_push_update } | An update that a push is about to make on the server, passed to **git_push_negotiation**: **src_refname**, the address of the local reference's name, **dst_refname**, that of the server's reference, and **src** and **dst**, the reference's current and new targets. |
| [**git_remote_callbacks**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_callbacks.html){: #git_remote_callbacks } | The callbacks of a remote's network operations, each passed **payload**: among them **credentials**, which supplies credentials, **certificate_check**, **sideband_progress** and **transfer_progress**, which report progress, and **update_refs**. **git_remote_init_callbacks** fills it. |
| [**git_remote_connect_options**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_connect_options.html){: #git_remote_connect_options } | The options of **git_remote_connect_ext**: **callbacks**, **proxy_opts**, **follow_redirects** and **custom_headers**. **git_remote_connect_options_init** fills it. |
| [**git_remote_create_options**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_create_options.html){: #git_remote_create_options } | The options of **git_remote_create_with_opts**: **repository**, 0 for a detached remote, **name**, 0 for an anonymous remote, **fetchspec**, and **flags**, a combination of **git_remote_create_flags** values. **git_remote_create_options_init** fills it. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_fetch_depth_t**](https://libgit2.org/docs/reference/v1.9.1/remote/git_fetch_depth_t.html){: #git_fetch_depth_t } | The special depths of a fetch, for **git_fetch_options.depth**: **GIT_FETCH_DEPTH_FULL** (0), the whole history, the default, and **GIT_FETCH_DEPTH_UNSHALLOW** (2147483647), which fetches the history that a shallow repository lacks. |
| [**git_fetch_prune_t**](https://libgit2.org/docs/reference/v1.9.1/remote/git_fetch_prune_t.html){: #git_fetch_prune_t } | Whether a fetch deletes the remote-tracking references whose branches are gone from the remote: **GIT_FETCH_PRUNE_UNSPECIFIED** (0) follows the configuration, **GIT_FETCH_PRUNE** (1) does, and **GIT_FETCH_NO_PRUNE** (2) does not. |
| [**git_remote_autotag_option_t**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_autotag_option_t.html){: #git_remote_autotag_option_t } | Which tags a fetch downloads: **GIT_REMOTE_DOWNLOAD_TAGS_UNSPECIFIED** (0) follows the configuration, **GIT_REMOTE_DOWNLOAD_TAGS_AUTO** (1) downloads those that point to objects being downloaded, **GIT_REMOTE_DOWNLOAD_TAGS_NONE** (2) none beyond the refspecs, and **GIT_REMOTE_DOWNLOAD_TAGS_ALL** (3) all of them. |
| [**git_remote_completion_t**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_completion_t.html){: #git_remote_completion_t } | The step of a download that **git_remote_callbacks.completion** names as finished: **GIT_REMOTE_COMPLETION_DOWNLOAD** (0), **GIT_REMOTE_COMPLETION_INDEXING** (1) or **GIT_REMOTE_COMPLETION_ERROR** (2). |
| [**git_remote_create_flags**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_create_flags.html){: #git_remote_create_flags } | The flags of **git_remote_create_options.flags**: **GIT_REMOTE_CREATE_SKIP_INSTEADOF** (1) ignores the `insteadOf` settings of the configuration, and **GIT_REMOTE_CREATE_SKIP_DEFAULT_FETCHSPEC** (2) makes no default fetch refspec from the remote's name. |
| [**git_remote_redirect_t**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_redirect_t.html){: #git_remote_redirect_t } | Whether a fetch or push follows a redirect to another host, in the options' **follow_redirects**: **GIT_REMOTE_REDIRECT_NONE** (1) never does, **GIT_REMOTE_REDIRECT_INITIAL** (2) does on the first request only, and **GIT_REMOTE_REDIRECT_ALL** (4) always does. A value of 0 follows the `http.followRedirects` setting. |
| [**git_remote_update_flags**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote_update_flags.html){: #git_remote_update_flags } | The flags of **git_fetch_options.update_fetchhead** and of **git_remote_update_tips**: **GIT_REMOTE_UPDATE_FETCHHEAD** (1) writes the result of a fetch to `FETCH_HEAD`, and **GIT_REMOTE_UPDATE_REPORT_UNCHANGED** (2) also calls **update_refs** for the references that did not change. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_FETCH_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/remote/GIT_FETCH_OPTIONS_VERSION.html){: #GIT_FETCH_OPTIONS_VERSION } | `1` | The version of **git_fetch_options**, to give **git_fetch_options_init**. |
| [**GIT_PUSH_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/remote/GIT_PUSH_OPTIONS_VERSION.html){: #GIT_PUSH_OPTIONS_VERSION } | `1` | The version of **git_push_options**, to give **git_push_options_init**. |
| [**GIT_REMOTE_CALLBACKS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/remote/GIT_REMOTE_CALLBACKS_VERSION.html){: #GIT_REMOTE_CALLBACKS_VERSION } | `1` | The version of **git_remote_callbacks**, to give **git_remote_init_callbacks**. |
| [**GIT_REMOTE_CONNECT_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/remote/GIT_REMOTE_CONNECT_OPTIONS_VERSION.html){: #GIT_REMOTE_CONNECT_OPTIONS_VERSION } | `1` | The version of **git_remote_connect_options**, to give **git_remote_connect_options_init**. |
| [**GIT_REMOTE_CREATE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/remote/GIT_REMOTE_CREATE_OPTIONS_VERSION.html){: #GIT_REMOTE_CREATE_OPTIONS_VERSION } | `1` | The version of **git_remote_create_options**, to give **git_remote_create_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
