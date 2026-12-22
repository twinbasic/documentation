---
title: git2_sys_transport
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_transport
has_toc: false
---

# git2_sys_transport module
{: .no_toc }

Transports, the structures through which libgit2 talks to a remote: the ones libgit2 has, and the means to register a program's own.

The declarations of libgit2's header `git2/sys/transport.h`. libgit2's reference documents each name in C, under [git2/sys/transport.h](https://libgit2.org/docs/reference/v1.9.1/sys/transport/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_transport_dummy_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_transport_dummy**](#git_transport_dummy), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists the nine.

| Name | Description |
|------|-------------|
| [**git_smart_subtransport_git**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_smart_subtransport_git.html){: #git_smart_subtransport_git } | Gives in *out* the address of a new **git_smart_subtransport** for the `git://` protocol, owned by the smart transport *owner*. |
| [**git_smart_subtransport_http**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_smart_subtransport_http.html){: #git_smart_subtransport_http } | Gives in *out* the address of a new **git_smart_subtransport** for HTTP and HTTPS, owned by the smart transport *owner*. |
| [**git_smart_subtransport_ssh**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_smart_subtransport_ssh.html){: #git_smart_subtransport_ssh } | Gives in *out* the address of a new **git_smart_subtransport** for SSH, owned by the smart transport *owner*. |
| [**git_transport_dummy**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_dummy.html){: #git_transport_dummy } | Gives in *out* the address of a new dummy **git_transport**, owned by the remote *owner*; *payload* must be 0. |
| [**git_transport_init**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_init.html){: #git_transport_init } | Fills a **git_transport** with the default values; *version* is **GIT_TRANSPORT_VERSION**. |
| [**git_transport_local**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_local.html){: #git_transport_local } | Gives in *out* the address of a new **git_transport** for a repository on a local path, owned by the remote *owner*; *payload* must be 0. |
| [**git_transport_new**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_new.html){: #git_transport_new } | Finds the registered transport for the scheme of *url*, such as `http://`, and gives in *out* the address of a new **git_transport** of that kind, owned by the remote *owner*. |
| [**git_transport_register**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_register.html){: #git_transport_register } | Registers *cb*, a **git_transport_cb**, as the transport of the URL scheme *prefix*, such as `git://`, beside the transports libgit2 has. *param* is passed to *cb* each time it makes a transport. |
| [**git_transport_remote_connect_options**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_remote_connect_options.html){: #git_transport_remote_connect_options } | Fills *out*, a **git_remote_connect_options**, with a copy of a transport's connection options, to be freed with **git_remote_connect_options_dispose**. |
| [**git_transport_smart**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_smart.html){: #git_transport_smart } | Gives in *out* the address of a new smart **git_transport**, which speaks Git's protocol over a subtransport, owned by the remote *owner*; *payload* is the address of a **git_smart_subtransport_definition**. |
| [**git_transport_smart_certificate_check**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_smart_certificate_check.html){: #git_transport_smart_certificate_check } | Calls the certificate check callback of a smart transport with the certificate *cert*, *valid* and the host name *hostname*, and returns the callback's result. **GIT_PASSTHROUGH** means that there is no callback, or that it did not decide. |
| [**git_transport_smart_credentials**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_smart_credentials.html){: #git_transport_smart_credentials } | Calls the credentials callback of a smart transport with the user name *user* and the allowed *methods*, gives the credential in *out*, and returns the callback's result. **GIT_PASSTHROUGH** means that there is no callback, or that it gave no credential. |
| [**git_transport_ssh_with_paths**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_ssh_with_paths.html){: #git_transport_ssh_with_paths } | Gives in *out* the address of a new SSH **git_transport**, owned by the remote *owner*, that runs `git-upload-pack` and `git-receive-pack` from the paths in items 0 and 1 of the **git_strarray** at *payload*. It can serve as the transport callback of a remote or a clone. |
| [**git_transport_unregister**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport_unregister.html){: #git_transport_unregister } | Removes the transport that **git_transport_register** registered for the URL scheme *prefix*. |

## Callbacks

| Name | Description |
|------|-------------|
| **git_smart_subtransport_action_cb**{: #git_smart_subtransport_action_cb } | The type of **git_smart_subtransport.action**: opens a stream to *url* for *action*, a **git_smart_service_t** value, and gives the address of a new **git_smart_subtransport_stream** in *out*. |
| [**git_smart_subtransport_cb**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_smart_subtransport_cb.html){: #git_smart_subtransport_cb } | The callback in **git_smart_subtransport_definition.callback**, which makes the subtransport of the smart transport *owner*: it gives the address of a new **git_smart_subtransport** in *out*. *param* comes from **git_smart_subtransport_definition.param**. |
| **git_smart_subtransport_close_cb**{: #git_smart_subtransport_close_cb } | The type of **git_smart_subtransport.close**: closes the subtransport. |
| **git_smart_subtransport_free_cb**{: #git_smart_subtransport_free_cb } | The type of **git_smart_subtransport.free**: frees the subtransport. |
| **git_smart_subtransport_stream_free_cb**{: #git_smart_subtransport_stream_free_cb } | The type of **git_smart_subtransport_stream.free**: frees the stream. |
| **git_smart_subtransport_stream_read_cb**{: #git_smart_subtransport_stream_read_cb } | The type of **git_smart_subtransport_stream.read**: reads up to *buf_size* bytes into *buffer*, and gives the number of bytes read, which can be fewer, in *bytes_read*. |
| **git_smart_subtransport_stream_write_cb**{: #git_smart_subtransport_stream_write_cb } | The type of **git_smart_subtransport_stream.write**: writes all the *len* bytes at *buffer*, or returns an error code. |
| **git_transport_cancel_cb**{: #git_transport_cancel_cb } | The type of **git_transport.cancel**: cancels the operations of the transport that have not ended. |
| **git_transport_capabilities_cb**{: #git_transport_capabilities_cb } | The type of **git_transport.capabilities**: gives the capabilities of the remote in *capabilities*, after **connect**. |
| **git_transport_close_cb**{: #git_transport_close_cb } | The type of **git_transport.close**: closes the connection that **connect** opened. |
| **git_transport_connect_cb**{: #git_transport_connect_cb } | The type of **git_transport.connect**: connects to the remote repository at *url*, to fetch or to push as *direction*, a **git_direction** value, says, with the options *connect_opts*. |
| **git_transport_download_pack_cb**{: #git_transport_download_pack_cb } | The type of **git_transport.download_pack**: downloads the pack file into *repo* after **negotiate_fetch**, and reports the progress in *stats*. |
| **git_transport_free_cb**{: #git_transport_free_cb } | The type of **git_transport.free**: frees the transport. |
| **git_transport_is_connected_cb**{: #git_transport_is_connected_cb } | The type of **git_transport.is_connected**: says whether the transport is connected. |
| **git_transport_ls_cb**{: #git_transport_ls_cb } | The type of **git_transport.ls**: gives in *out* the address of the list of the remote's references, addresses of **git_remote_head** structures, and their number in *size*, after **connect**. The transport owns the list. |
| **git_transport_negotiate_fetch_cb**{: #git_transport_negotiate_fetch_cb } | The type of **git_transport.negotiate_fetch**: works out with the remote what to fetch into *repo*, from the **git_fetch_negotiation** *fetch_data*. |
| **git_transport_push_cb**{: #git_transport_push_cb } | The type of **git_transport.push**: makes the push that the **git_push** *push* describes. |
| **git_transport_set_connect_opts_cb**{: #git_transport_set_connect_opts_cb } | The type of **git_transport.set_connect_opts**: replaces the connection options of the transport, which can already be connected. |
| **git_transport_shallow_roots_cb**{: #git_transport_shallow_roots_cb } | The type of **git_transport.shallow_roots**: gives the shallow roots of the remote in *out*, a **git_oidarray**, after **negotiate_fetch**. |

## Types

| Name | Description |
|------|-------------|
| [**git_fetch_negotiation**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_fetch_negotiation.html){: #git_fetch_negotiation } | What a fetch negotiates, as **git_transport.negotiate_fetch** receives it: **refs** and **refs_len**, the remote's references, **shallow_roots** and **shallow_roots_len**, and **depth**. |
| [**git_smart_subtransport**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_smart_subtransport.html){: #git_smart_subtransport } | A subtransport, which carries the data of the smart transport: the functions **action**, **close** and **free**. |
| [**git_smart_subtransport_definition**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_smart_subtransport_definition.html){: #git_smart_subtransport_definition } | How the smart transport makes its subtransport: **callback**, a **git_smart_subtransport_cb**, **rpc**, 1 for a protocol without state such as HTTP and 0 for one with a lasting connection such as `git://`, and **param**, passed to **callback**. |
| [**git_smart_subtransport_stream**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_smart_subtransport_stream.html){: #git_smart_subtransport_stream } | A stream of a subtransport: **subtransport**, the address of its **git_smart_subtransport**, and the functions **read**, **write** and **free**. |
| [**git_transport**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_transport.html){: #git_transport } | A transport, through which libgit2 talks to a remote: **version**, and the functions libgit2 calls, such as **connect**, **ls**, **negotiate_fetch**, **download_pack**, **push**, **close** and **free**. Fill it with **git_transport_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_smart_service_t**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/git_smart_service_t.html){: #git_smart_service_t } | What the smart transport asks a subtransport to do: **GIT_SERVICE_UPLOADPACK_LS** (1) and **GIT_SERVICE_UPLOADPACK** (2) to fetch, and **GIT_SERVICE_RECEIVEPACK_LS** (3) and **GIT_SERVICE_RECEIVEPACK** (4) to push. The `_LS` values list the remote's references. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_TRANSPORT_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/transport/GIT_TRANSPORT_VERSION.html){: #GIT_TRANSPORT_VERSION } | `1` | The version of **git_transport**, to give **git_transport_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
