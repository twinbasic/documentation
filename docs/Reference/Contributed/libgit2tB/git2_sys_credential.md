---
title: git2_sys_credential
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_credential
has_toc: false
---

# git2_sys_credential module
{: .no_toc }

The structures that hold each kind of credential, for code that reads or makes their fields.

The declarations of libgit2's header `git2/sys/credential.h`. libgit2's reference documents each name in C, under [git2/sys/credential.h](https://libgit2.org/docs/reference/v1.9.1/sys/credential/index.html), and a name below links to its page there.

* TOC
{:toc}

## Callbacks

| Name | Description |
|------|-------------|
| **git_credential_free_cb**{: #git_credential_free_cb } | The type of **git_credential.free**: frees the credential *cred*. |

## Types

| Name | Description |
|------|-------------|
| [**git_credential**](https://libgit2.org/docs/reference/v1.9.1/sys/credential/git_credential.html){: #git_credential } | The fields that every kind of credential starts with: **credtype**, its kind, a **git_credential_t** value, and **free**, the function that frees it. |
| [**git_credential_ssh_custom**](https://libgit2.org/docs/reference/v1.9.1/sys/credential/git_credential_ssh_custom.html){: #git_credential_ssh_custom } | An SSH key credential that signs with a callback, as **git_credential_ssh_custom_new** makes it: **parent**, then **username**, the public key, at **publickey**, of **publickey_len** bytes, and **sign_callback**, which signs. |
| [**git_credential_ssh_interactive**](https://libgit2.org/docs/reference/v1.9.1/sys/credential/git_credential_ssh_interactive.html){: #git_credential_ssh_interactive } | A keyboard-interactive SSH credential, as **git_credential_ssh_interactive_new** makes it: **parent**, then **username** and **prompt_callback**, which answers the server's prompts. |
| [**git_credential_ssh_key**](https://libgit2.org/docs/reference/v1.9.1/sys/credential/git_credential_ssh_key.html){: #git_credential_ssh_key } | An SSH key credential: **parent**, then the addresses of the texts **username**, **publickey** and **privatekey**, the paths of the key files or, for **GIT_CREDENTIAL_SSH_MEMORY**, the keys themselves, and **passphrase**, which decrypts the private key. |
| [**git_credential_username**](https://libgit2.org/docs/reference/v1.9.1/sys/credential/git_credential_username.html){: #git_credential_username } | A credential that holds only a user name: **parent**, then **username**, where the name's text in UTF-8 starts; it goes on past the end of the structure, to a zero byte. |
| [**git_credential_userpass_plaintext**](https://libgit2.org/docs/reference/v1.9.1/sys/credential/git_credential_userpass_plaintext.html){: #git_credential_userpass_plaintext } | A credential of a user name and a password: **parent**, then **username** and **password**, the addresses of their text in UTF-8. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
