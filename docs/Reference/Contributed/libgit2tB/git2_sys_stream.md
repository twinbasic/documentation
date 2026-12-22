---
title: git2_sys_stream
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_stream
has_toc: false
---

# git2_sys_stream module
{: .no_toc }

Registering a program's own streams, which libgit2 then uses for its network connections.

The declarations of libgit2's header `git2/sys/stream.h`. libgit2's reference documents each name in C, under [git2/sys/stream.h](https://libgit2.org/docs/reference/v1.9.1/sys/stream/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_stream_register**](https://libgit2.org/docs/reference/v1.9.1/sys/stream/git_stream_register.html){: #git_stream_register } | Makes libgit2 create its streams of the kinds *type*, **git_stream_t** flags, with the functions of *registration*, in place of any registered before. |
| [**git_stream_register_tls**](https://libgit2.org/docs/reference/v1.9.1/sys/stream/git_stream_register_tls.html){: #git_stream_register_tls } | Makes libgit2 create its TLS streams with the function *ctor*, with no support for HTTP CONNECT proxies. libgit2 deprecates it for **git_stream_register**. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_stream_cb**](https://libgit2.org/docs/reference/v1.9.1/sys/stream/git_stream_cb.html){: #git_stream_cb } | The type of the function that **git_stream_register_tls** takes: gives in *out* the address of a new **git_stream** for a connection to *host* at *port*, both text in UTF-8. libgit2 deprecates it for **git_stream_registration**. |
| **git_stream_certificate_cb**{: #git_stream_certificate_cb } | The type of **git_stream.certificate**: gives in *arg1* the address of the **git_cert** of the server that the stream is connected to. |
| **git_stream_close_cb**{: #git_stream_close_cb } | The type of **git_stream.close**: closes the stream's connection. |
| **git_stream_connect_cb**{: #git_stream_connect_cb } | The type of **git_stream.connect**: opens the stream's connection. |
| **git_stream_free_cb**{: #git_stream_free_cb } | The type of **git_stream.free**: frees the stream. |
| **git_stream_read_cb**{: #git_stream_read_cb } | The type of **git_stream.read**: reads up to *arg3* bytes into the buffer at *arg2* and returns how many it read, or a negative error code. |
| **git_stream_registration_init_cb**{: #git_stream_registration_init_cb } | The type of **git_stream_registration.init**: gives in *out* the address of a new **git_stream** for a connection to *host*, a host name or IP address, at *port*, a port number or service name. |
| **git_stream_registration_wrap_cb**{: #git_stream_registration_wrap_cb } | The type of **git_stream_registration.wrap**: gives in *out* the address of a new **git_stream** that runs over the stream *in*, such as TLS through an HTTP CONNECT proxy. *host* is the name that the server's certificate is checked against. |
| **git_stream_set_proxy_cb**{: #git_stream_set_proxy_cb } | The type of **git_stream.set_proxy**: sets the proxy that the stream connects through, from *proxy_opts*. |
| **git_stream_write_cb**{: #git_stream_write_cb } | The type of **git_stream.write**: writes the *arg3* bytes at *arg2*, with the flags *arg4*, and returns how many it wrote, or a negative error code. |

## Types

| Name | Description |
|------|-------------|
| [**git_stream**](https://libgit2.org/docs/reference/v1.9.1/sys/stream/git_stream.html){: #git_stream } | The structure that every stream begins with, so that libgit2 can use it: **version**, **bits_encrypted**, which holds C's bit fields `encrypted` (bit 0) and `proxy_support` (bit 1), the time-outs **timeout** and **connect_timeout**, and the functions **connect**, **read**, **write**, **close**, **free** and others. |
| [**git_stream_registration**](https://libgit2.org/docs/reference/v1.9.1/sys/stream/git_stream_registration.html){: #git_stream_registration } | The functions that create the streams of a kind, for **git_stream_register**: **init** for a new connection and **wrap** for one over an existing stream, with **version** set to **GIT_STREAM_VERSION**. Without **wrap**, HTTP CONNECT proxies are not supported. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_stream_t**](https://libgit2.org/docs/reference/v1.9.1/sys/stream/git_stream_t.html){: #git_stream_t } | The kinds of stream that **git_stream_register** registers, combined with **Or**: **GIT_STREAM_STANDARD** (1) for a plain socket and **GIT_STREAM_TLS** (2) for a TLS-encrypted one. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_STREAM_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/stream/GIT_STREAM_VERSION.html){: #GIT_STREAM_VERSION } | `1` | The version of **git_stream** and **git_stream_registration**, for their **version** fields. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
