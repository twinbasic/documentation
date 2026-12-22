---
title: git2_credential
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_credential
has_toc: false
---

# git2_credential module
{: .no_toc }

Credentials: the user names, passwords and SSH keys that libgit2 gives a server that asks for authentication.

The declarations of libgit2's header `git2/credential.h`. libgit2's reference documents each name in C, under [git2/credential.h](https://libgit2.org/docs/reference/v1.9.1/credential/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_credential_default_new**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_default_new.html){: #git_credential_default_new } | Gives a new credential in *out* for Negotiate authentication, such as NTLM or Kerberos. |
| [**git_credential_free**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_free.html){: #git_credential_free } | Frees a **git_credential**. Only the code that owns the credential, such as a transport, frees it. |
| [**git_credential_get_username**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_get_username.html){: #git_credential_get_username } | Returns the address of the user name of the credential *cred*, in UTF-8, or 0 when its kind has none. |
| [**git_credential_has_username**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_has_username.html){: #git_credential_has_username } | Returns 1 if the credential *cred* has a user name, 0 if not. |
| [**git_credential_ssh_custom_new**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_ssh_custom_new.html){: #git_credential_ssh_custom_new } | Gives a new SSH key credential in *out* for the user *username* from the *publickey_len* bytes of the public key at *publickey*, with a callback, *sign_callback*, that signs the server's challenge. It copies what it is given. |
| [**git_credential_ssh_interactive_new**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_ssh_interactive_new.html){: #git_credential_ssh_interactive_new } | Gives a new keyboard-interactive SSH credential in *out* for the user *username*: *prompt_callback* answers the server's prompts, and *payload* is passed to it. It copies what it is given. |
| [**git_credential_ssh_key_from_agent**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_ssh_key_from_agent.html){: #git_credential_ssh_key_from_agent } | Gives a new SSH key credential in *out* for the user *username* that takes its key from a running SSH agent. It copies what it is given. |
| [**git_credential_ssh_key_memory_new**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_ssh_key_memory_new.html){: #git_credential_ssh_key_memory_new } | Gives a new SSH key credential in *out* for the user *username* from keys held in memory: *publickey* and *privatekey* are the keys themselves, not paths, and *passphrase* decrypts the private key. |
| [**git_credential_ssh_key_new**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_ssh_key_new.html){: #git_credential_ssh_key_new } | Gives a new SSH key credential in *out* for the user *username* from key files: *publickey* and *privatekey* are their paths, and *passphrase* decrypts the private key. It copies what it is given. |
| [**git_credential_username_new**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_username_new.html){: #git_credential_username_new } | Gives a new credential in *out* that holds only the user name *username*, for an SSH server that asks for it when the URL has none. |
| [**git_credential_userpass_plaintext_new**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_userpass_plaintext_new.html){: #git_credential_userpass_plaintext_new } | Gives a new credential in *out* with the user name *username* and the password *password*, which it copies. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_credential_acquire_cb**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_acquire_cb.html){: #git_credential_acquire_cb } | The callback that libgit2 calls when the server of *url* asks for authentication: it gives in *out* a new credential of a kind that the **git_credential_t** flags *allowed_types* allow. *username_from_url* is the user name that the URL holds, or 0. A result of 0 gives the credential, a positive one gives none, and a negative one is an error. |
| [**git_credential_sign_cb**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_sign_cb.html){: #git_credential_sign_cb } | The callback of a credential from **git_credential_ssh_custom_new**: it signs the *data_len* bytes at *data* and gives the address and length of the signature in *sig* and *sig_len*. A result of 0 is success, a negative one an error. |
| [**git_credential_ssh_interactive_cb**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_ssh_interactive_cb.html){: #git_credential_ssh_interactive_cb } | The callback of a credential from **git_credential_ssh_interactive_new**: it receives the server's *num_prompts* prompts in *prompts*, with the *name* and *instruction* of the request, and fills *responses*, one for each prompt. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_credential_t**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_t.html){: #git_credential_t } | The kinds of credential, as bit flags: **GIT_CREDENTIAL_USERPASS_PLAINTEXT_** (1) for a user name and password, **GIT_CREDENTIAL_SSH_KEY_** (2) for SSH key files, **GIT_CREDENTIAL_DEFAULT_** (8) for NTLM or Kerberos, **GIT_CREDENTIAL_SSH_MEMORY** (64) for SSH keys in memory, and others. In C, the six names that end in **_** here have no **_**: they would clash with the Types **git_credential_userpass_plaintext**, **git_credential_ssh_key**, **git_credential_ssh_custom**, **git_credential_ssh_interactive** and **git_credential_username**, and with the Alias **git_credential_default**, since twinBASIC names are not case-sensitive. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| **_LIBSSH2_SESSION**{: #_LIBSSH2_SESSION } | **LongPtr** | C's structure name of **LIBSSH2_SESSION**. |
| **_LIBSSH2_USERAUTH_KBDINT_PROMPT**{: #_LIBSSH2_USERAUTH_KBDINT_PROMPT } | **LongPtr** | C's structure name of **LIBSSH2_USERAUTH_KBDINT_PROMPT**. |
| **_LIBSSH2_USERAUTH_KBDINT_RESPONSE**{: #_LIBSSH2_USERAUTH_KBDINT_RESPONSE } | **LongPtr** | C's structure name of **LIBSSH2_USERAUTH_KBDINT_RESPONSE**. |
| [**git_credential_default**](https://libgit2.org/docs/reference/v1.9.1/credential/git_credential_default.html){: #git_credential_default } | **git_credential** | A credential of the kind **GIT_CREDENTIAL_DEFAULT_**, for NTLM or Kerberos: the structure **git_credential** under another name. |
| [**LIBSSH2_SESSION**](https://libgit2.org/docs/reference/v1.9.1/credential/LIBSSH2_SESSION.html){: #LIBSSH2_SESSION } | **LongPtr** | An SSH session of libssh2, the SSH library: the address of one, which **git_credential_sign_cb** receives. |
| [**LIBSSH2_USERAUTH_KBDINT_PROMPT**](https://libgit2.org/docs/reference/v1.9.1/credential/LIBSSH2_USERAUTH_KBDINT_PROMPT.html){: #LIBSSH2_USERAUTH_KBDINT_PROMPT } | **LongPtr** | The prompts of libssh2's keyboard-interactive authentication: the address of an array of them, which **git_credential_ssh_interactive_cb** receives. |
| [**LIBSSH2_USERAUTH_KBDINT_RESPONSE**](https://libgit2.org/docs/reference/v1.9.1/credential/LIBSSH2_USERAUTH_KBDINT_RESPONSE.html){: #LIBSSH2_USERAUTH_KBDINT_RESPONSE } | **LongPtr** | The responses to libssh2's keyboard-interactive prompts: the address of an array of them, which **git_credential_ssh_interactive_cb** fills. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
