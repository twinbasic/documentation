---
title: WebView2Response
parent: WebView2 Package
permalink: /tB/Packages/WebView2/WebView2Response
has_toc: false
---

# WebView2Response class
{: .no_toc }

The response side of a [**WebResourceRequested**](WebView2/#webresourcerequested) event. Assign [**StatusCode**](#statuscode), [**ReasonPhrase**](#reasonphrase), or one of the content properties, and the runtime returns that synthesised response to the page instead of going to the network. Headers added through [**Headers**](#headers) go out with it.

If the event handler assigns none of those properties, the runtime falls through to its normal fetch --- the pending request continues unchanged. Adding a header alone does not count: the control then discards the response, the added header with it.

```tb check_build
Private Sub WebView21_Ready()
    WebView21.AddWebResourceRequestedFilter "https://api.example.com/*", wv2All
End Sub

Private Sub WebView21_WebResourceRequested( _
        ByVal Request As WebView2Request, _
        ByVal Response As WebView2Response)

    Response.StatusCode = 200
    Response.ReasonPhrase = "OK"
    Response.Headers.AppendHeader "Content-Type", "application/json"
    Response.ContentUTF8 = "{""greeting"":""hello from twinBASIC""}"
End Sub
```

## Properties

### ContentBytes
{: .no_toc }

The response body as a byte array. Reading returns **Empty** when no body has been set; assigning installs an in-memory stream containing the bytes. Read / write.

Syntax: *object*.**ContentBytes** [ = *bytes* ]

*bytes*
: A **Byte()** array.

### ContentUTF8
{: .no_toc }

The response body as a UTF-8 **String** --- a convenience over [**ContentBytes**](#contentbytes) that performs the `StrConv` round-trip automatically. Read / write.

Syntax: *object*.**ContentUTF8** [ = *text* ]

*text*
: A **String** that is converted to UTF-8 bytes before being installed as the response body.

### HasBeenSet
{: .no_toc }

Whether the handler has supplied a response. **Boolean**, default **False**. Assigning [**ContentBytes**](#contentbytes), [**ContentUTF8**](#contentutf8), [**StatusCode**](#statuscode) or [**ReasonPhrase**](#reasonphrase) sets it to **True**. After the event handler returns, the control uses the response only when the value is **True**.

### Headers
{: .no_toc }

The response's HTTP headers as a [**WebView2ResponseHeaders**](WebView2ResponseHeaders) collection --- add or inspect headers here. Read-only at the property level (the collection itself is mutable).

### ReasonPhrase
{: .no_toc }

The HTTP reason phrase, e.g. `"OK"`, `"Not Found"`. **String**. Read / write.

### StatusCode
{: .no_toc }

The HTTP status code, e.g. `200`, `404`. **Long**. Read / write.
