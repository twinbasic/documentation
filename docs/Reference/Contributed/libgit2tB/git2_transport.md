---
title: git2_transport
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_transport
has_toc: false
---

# git2_transport module
{: .no_toc }

Two callback types of the network transports: one that creates a transport, and one that receives a transport's text messages.

The declarations of libgit2's header `git2/transport.h`. libgit2's reference documents each name in C, under [git2/transport.h](https://libgit2.org/docs/reference/v1.9.1/transport/index.html), and a name below links to its page there.

* TOC
{:toc}

## Callbacks

| Name | Description |
|------|-------------|
| [**git_transport_cb**](https://libgit2.org/docs/reference/v1.9.1/transport/git_transport_cb.html){: #git_transport_cb } | A function that creates a transport for the **git_remote** *owner*, with *param*, and gives its address in *out*. |
| [**git_transport_message_cb**](https://libgit2.org/docs/reference/v1.9.1/transport/git_transport_message_cb.html){: #git_transport_message_cb } | The callback that receives a text message from a transport: *len* bytes at the address *str*. A negative result cancels the network operation. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
