---
title: git2_cert
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_cert
has_toc: false
---

# git2_cert module
{: .no_toc }

The certificate or SSH host key of a server, as a program's own check of it receives them.

The declarations of libgit2's header `git2/cert.h`. libgit2's reference documents each name in C, under [git2/cert.h](https://libgit2.org/docs/reference/v1.9.1/cert/index.html), and a name below links to its page there.

* TOC
{:toc}

## Callbacks

| Name | Description |
|------|-------------|
| [**git_transport_certificate_check_cb**](https://libgit2.org/docs/reference/v1.9.1/cert/git_transport_certificate_check_cb.html){: #git_transport_certificate_check_cb } | The callback in **git_remote_callbacks.certificate_check** and **git_proxy_options.certificate_check**, which decides whether to trust a server: it receives the server's certificate in *cert*, the server's name in *host*, and in *valid* 1 when libgit2's own checks accept the certificate, 0 when not. A result of 0 makes the connection, a negative one refuses it, and a positive one leaves the decision to libgit2's checks. |

## Types

| Name | Description |
|------|-------------|
| [**git_cert**](https://libgit2.org/docs/reference/v1.9.1/cert/git_cert.html){: #git_cert } | The field that every certificate structure starts with: **cert_type**, a **git_cert_t** value that says which structure it is. |
| [**git_cert_hostkey**](https://libgit2.org/docs/reference/v1.9.1/cert/git_cert_hostkey.html){: #git_cert_hostkey } | The host key of an SSH server, for a certificate of the kind **GIT_CERT_HOSTKEY_LIBSSH2**: **type**, the **git_cert_ssh_t** flags of the fields that are filled, the key's hashes **hash_md5**, **hash_sha1** and **hash_sha256**, and the key itself, at **hostkey**, of **hostkey_len** bytes. |
| [**git_cert_x509**](https://libgit2.org/docs/reference/v1.9.1/cert/git_cert_x509.html){: #git_cert_x509 } | A TLS certificate, for a certificate of the kind **GIT_CERT_X509_**: **data**, the address of the certificate in DER encoding, and **len**, its length in bytes. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_cert_ssh_raw_type_t**](https://libgit2.org/docs/reference/v1.9.1/cert/git_cert_ssh_raw_type_t.html){: #git_cert_ssh_raw_type_t } | The kind of key in **git_cert_hostkey.raw_type**, such as **GIT_CERT_SSH_RAW_TYPE_RSA** (1) or **GIT_CERT_SSH_RAW_TYPE_KEY_ED25519** (6); **GIT_CERT_SSH_RAW_TYPE_UNKNOWN** (0) is a kind that libgit2 does not know. |
| [**git_cert_ssh_t**](https://libgit2.org/docs/reference/v1.9.1/cert/git_cert_ssh_t.html){: #git_cert_ssh_t } | The flags of **git_cert_hostkey.type**, which say which fields are filled: **GIT_CERT_SSH_MD5** (1), **GIT_CERT_SSH_SHA1** (2) and **GIT_CERT_SSH_SHA256** (4) for the hashes, and **GIT_CERT_SSH_RAW** (8) for the key itself. |
| [**git_cert_t**](https://libgit2.org/docs/reference/v1.9.1/cert/git_cert_t.html){: #git_cert_t } | The kinds of certificate in **git_cert.cert_type**: **GIT_CERT_NONE** (0) when nothing is known about it, **GIT_CERT_X509_** (1) for a TLS certificate, a **git_cert_x509**, **GIT_CERT_HOSTKEY_LIBSSH2** (2) for an SSH host key, a **git_cert_hostkey**, and **GIT_CERT_STRARRAY** (3) for a list of texts that describe it. C's **GIT_CERT_X509** is **GIT_CERT_X509_** here: twinBASIC names are not case-sensitive, and the Type **git_cert_x509** has the name. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
