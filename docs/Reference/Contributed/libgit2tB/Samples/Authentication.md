---
title: Authentication
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Authentication
has_toc: false
libgit2_attribution: true
---

# Authentication
{: .no_toc }

Giving a server the credentials it asks for, when a program fetches from it or pushes to it.

The samples use `Utf8` and `FromUtf8` from [Strings](../Calling#strings), and `repo`, a repository opened as [Repositories](Repositories#open) shows.

* TOC
{:toc}

```tb hidden slot=file
Module SampleContext
    Public repo As git_repository
    Private Declare PtrSafe Function lstrlenA Lib "kernel32" (ByVal lpString As LongPtr) As Long
    Public Function Utf8(ByVal s As String) As Byte()
        Return StrConv(s & vbNullChar, vbUTF8)
    End Function
    Public Function FromUtf8(ByVal p As LongPtr) As String
        If p = 0 Then Return ""
        Dim n As Long = lstrlenA(p)
        If n = 0 Then Return ""
        Dim b() As Byte
        ReDim b(0 To n - 1)
        vbaCopyBytes n, VarPtr(b(0)), p
        Return StrConv(b, vbFromUTF8)
    End Function
End Module
```

## Where libgit2 finds credentials

When libgit2 connects to a server, the server can ask for the user's credentials before the fetch or the push. An SSH server always asks. libgit2 looks for the credentials in this order:

1. The URL. When the URL holds a user name and a password, as `https://user:password@example.com/project.git` does, libgit2 tries them first. Over SSH, libgit2 also uses the user name of the URL in its first request.
2. The program's credentials callback. libgit2 passes it the URL and the user name of the URL, which the program can show in a dialog box for the user to complete.

When neither gives credentials, a libgit2 that uses Windows' WinHTTP for HTTPS, as the one [the DLL Builder](../DLL-Builder) builds does, signs in as the Windows user. It does so only for a server that accepts Windows sign-in (Negotiate or NTLM), on the same computer or in the Local intranet or Trusted sites zone.

Credentials in the URL suit a program that does one specific task, with credentials known in advance. Most programs give them when the server asks: they ask the user, or read them from storage of their own. libgit2 calls the credentials callback for this.

## The credentials callback

The callback is the **credentials** field of a [**git_remote_callbacks**](../git2_remote#git_remote_callbacks). The **callbacks** of both [**git_fetch_options**](../git2_remote#git_fetch_options) and [**git_push_options**](../git2_remote#git_push_options) are a **git_remote_callbacks**, so a fetch and a push each take one.

The callback gives the credentials as libgit2's functions give their results: through its first parameter, *out*, with a result of 0 when it succeeds and a negative value when it fails. It gets them from the user or another source, and creates them with a function of [**git2_credential**](../git2_credential), whose result it returns.

When the server refuses the credentials, libgit2 calls the callback again. It calls it until the callback gives credentials that the server accepts, or returns an error. So the callback controls how many times libgit2 tries.

### A user name and a password

A program that offers only a user name and a password can do as this one does. It asks the user, and when the user cancels, it keeps the reason and returns **GIT_EUSER**. libgit2 passes **GIT_EUSER** on to the code that started the fetch or the push, which then knows that the error came from the program, not from libgit2.

```tb check_build projname=libgit2tb-samples-authentication slot=file
Module CredentialPrompt
    ' The program's own data, whose address is the payload.
    Public Type CredentialState
        Failure As String
    End Type

    ' The program's own way of asking. A real program shows a form of its own that hides the password.
    Private Function AskUser(ByRef user As String, ByRef pass As String, ByVal url As String, ByVal userFromUrl As String) As Boolean
        user = InputBox("User name for " & url, "Sign in", userFromUrl)
        If user = "" Then Return False
        pass = InputBox("Password of " & user & " for " & url, "Sign in")
        Return pass <> ""
    End Function

    ' A git_credential_acquire_cb.
    Public Function OnCredentials CDecl(ByRef out As LongPtr, ByVal url As LongPtr, ByVal username_from_url As LongPtr, ByVal allowed_types As Long, ByVal payload As LongPtr) As Long
        On Error GoTo Failed
        If (allowed_types And GIT_CREDENTIAL_USERPASS_PLAINTEXT_) = 0 Then Return GIT_PASSTHROUGH
        Dim user As String, pass As String
        If Not AskUser(user, pass, FromUtf8(url), FromUtf8(username_from_url)) Then
            CType(Of CredentialState)(payload).Failure = "The user cancelled."
            Return GIT_EUSER
        End If
        Dim u() As Byte = Utf8(user)
        Dim p() As Byte = Utf8(pass)
        Return git_credential_userpass_plaintext_new(out, VarPtr(u(0)), VarPtr(p(0)))
    Failed:
        CType(Of CredentialState)(payload).Failure = Err.Description
        Return GIT_EUSER
    End Function
End Module
```

**GIT_PASSTHROUGH** says that the callback gives no credential, and libgit2 then goes on as though there were no callback. A fetch with the callback:

```tb check_build projname=libgit2tb-samples-authentication
Dim state As CredentialState
Dim opts As git_fetch_options
git_fetch_options_init opts, GIT_FETCH_OPTIONS_VERSION
opts.callbacks.credentials = AddressOf CredentialPrompt.OnCredentials
opts.callbacks.payload = VarPtr(state)

Dim remote As git_remote
Dim name() As Byte = Utf8("origin")
Dim code As Long = git_remote_lookup(remote, repo, VarPtr(name(0)))
code = git_remote_fetch(remote, ByVal vbNullPtr, opts, 0)
If code = GIT_EUSER Then
    Debug.Print "Not fetched: " & state.Failure
ElseIf code < 0 Then
    Debug.Print FromUtf8(CType(Of git_error)(git_error_last()).message)
End If
git_remote_free remote
```

A push takes the callback the same way:

```tb check_build projname=libgit2tb-samples-authentication
Dim state As CredentialState
Dim opts As git_push_options
git_push_options_init opts, GIT_PUSH_OPTIONS_VERSION
opts.callbacks.credentials = AddressOf CredentialPrompt.OnCredentials
opts.callbacks.payload = VarPtr(state)

Dim remote As git_remote
Dim name() As Byte = Utf8("origin")
Dim code As Long = git_remote_lookup(remote, repo, VarPtr(name(0)))
code = git_remote_push(remote, ByVal vbNullPtr, opts)   ' the remote's push refspecs
git_remote_free remote
```

See [**git_credential_acquire_cb**](../git2_credential#git_credential_acquire_cb), [**git_credential_userpass_plaintext_new**](../git2_credential#git_credential_userpass_plaintext_new), [**git_credential_t**](../git2_credential#git_credential_t), [**git_remote_fetch**](../git2_remote#git_remote_fetch) and [**git_remote_push**](../git2_remote#git_remote_push).

### libgit2's own callback

[**git_credential_userpass**](../git2_credential_helpers#git_credential_userpass) is a credentials callback that libgit2 provides, which the package declares as a function. Its payload is the address of a [**git_credential_userpass_payload**](../git2_credential_helpers#git_credential_userpass_payload), which holds a user name and a password. When the payload has no user name, it uses the user name of the URL. `AddressOf` of the function itself gives an address that calls nothing ([Callbacks](../Calling#callbacks)), so a procedure of the program's own passes the call on to it, and **AddressOf** gives that procedure as the callback:

```tb check_build projname=libgit2tb-samples-authentication slot=file
Module StockCredentials
    ' A git_credential_acquire_cb that passes the call on to libgit2's own.
    Public Function OnCredentials CDecl(ByRef out As LongPtr, ByVal url As LongPtr, ByVal username_from_url As LongPtr, ByVal allowed_types As Long, ByVal payload As LongPtr) As Long
        On Error Resume Next
        Return git_credential_userpass(out, url, username_from_url, allowed_types, payload)
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-authentication
Dim user() As Byte = Utf8("someone")
Dim pass() As Byte = Utf8("a personal access token")
Dim creds As git_credential_userpass_payload
creds.username = VarPtr(user(0))
creds.password = VarPtr(pass(0))

Dim opts As git_fetch_options
git_fetch_options_init opts, GIT_FETCH_OPTIONS_VERSION
opts.callbacks.credentials = AddressOf StockCredentials.OnCredentials
opts.callbacks.payload = VarPtr(creds)

Dim remote As git_remote
Dim name() As Byte = Utf8("origin")
Dim code As Long = git_remote_lookup(remote, repo, VarPtr(name(0)))
code = git_remote_fetch(remote, ByVal vbNullPtr, opts, 0)   ' user and pass stay alive until it returns
git_remote_free remote
```

See [**git_credential_userpass**](../git2_credential_helpers#git_credential_userpass).

## SSH

Over SSH, the server says which kinds of credentials it accepts only once it has a user name. When the URL has no user name, libgit2 first calls the callback with **GIT_CREDENTIAL_USERNAME_** as the only allowed type, and the callback gives a user name with [**git_credential_username_new**](../git2_credential#git_credential_username_new). libgit2 then asks the server which kinds of credentials it accepts, and calls the callback again with those types. SSH servers do not let the user name change within a session, so the credentials that the callback gives have the user name of the URL, or the one it gave first. This sample needs a libgit2 built with SSH, which [the DLL Builder](../DLL-Builder) leaves out.

```tb check_build projname=libgit2tb-samples-authentication slot=file
Module SshCredentials
    ' A git_credential_acquire_cb for an ssh:// remote.
    Public Function OnSshCredentials CDecl(ByRef out As LongPtr, ByVal url As LongPtr, ByVal username_from_url As LongPtr, ByVal allowed_types As Long, ByVal payload As LongPtr) As Long
        On Error GoTo Failed
        ' The user name of the URL, or else the program's own: the same one in every call.
        Dim userName As String = FromUtf8(username_from_url)
        If userName = "" Then userName = "git"
        Dim user() As Byte = Utf8(userName)

        If (allowed_types And GIT_CREDENTIAL_USERNAME_) <> 0 Then
            Return git_credential_username_new(out, VarPtr(user(0)))
        End If
        If (allowed_types And GIT_CREDENTIAL_SSH_KEY_) <> 0 Then
            ' A pair of keys in files; 0 for a private key that has no passphrase.
            Dim publicKey() As Byte = Utf8("D:\Keys\id_ed25519.pub")
            Dim privateKey() As Byte = Utf8("D:\Keys\id_ed25519")
            Return git_credential_ssh_key_new(out, VarPtr(user(0)), VarPtr(publicKey(0)), VarPtr(privateKey(0)), 0)
            ' ...or the keys that an SSH agent holds:
            ' Return git_credential_ssh_key_from_agent(out, VarPtr(user(0)))
        End If
        Return GIT_PASSTHROUGH
    Failed:
        Return GIT_EUSER
    End Function
End Module
```

See [**git_credential_username_new**](../git2_credential#git_credential_username_new), [**git_credential_ssh_key_new**](../git2_credential#git_credential_ssh_key_new) and [**git_credential_ssh_key_from_agent**](../git2_credential#git_credential_ssh_key_from_agent).

## See Also

- [git2_credential](../git2_credential) module
- [git2_credential_helpers](../git2_credential_helpers) module
- [git2_remote](../git2_remote) module
- [Remotes](Remotes#callbacks) -- the other callbacks of a fetch
- [libgit2tB Samples](.) -- the other subjects
