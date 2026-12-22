---
title: RuntimeCreateGetMessageHook
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeCreateGetMessageHook
---
# RuntimeCreateGetMessageHook
{: .no_toc }

Creates a fresh [**IGetMessageHook**](./#igetmessagehook-interface) for filtering Windows messages destined for a chosen window and (optionally) its descendants.

Syntax: **RuntimeCreateGetMessageHook()** **As IGetMessageHook**

The returned hook starts dormant. Subscribe a callback for one or more message types with [**RegisterMessage**](RegisterMessage), then call [**Start**](Start) to activate the subscriptions and [**Stop**](Stop) to deactivate them.

<!-- test: bug nothing-argument-crashes -->
> [!WARNING] BETA 1063
> Assigning the result to a **Variant** without **Set**, as in `V = RuntimeCreateGetMessageHook()`, ends the program with an access violation, in a 32-bit and a 64-bit build alike. Assign it with **Set**, or to a variable declared **As IGetMessageHook**.

### Example

```tb check_build inherits=Form
Const WM_LBUTTONDOWN = &H201

Sub HookClicks()
    Dim Hook As IGetMessageHook = RuntimeCreateGetMessageHook()
    Hook.RegisterMessage Me.hWnd, AllDescendants, _
                         WM_LBUTTONDOWN, AddressOf OnLButtonDown
    Hook.Start
End Sub
```

```tb hidden
Public Sub OnLButtonDown()
End Sub
```

### See Also

- [IGetMessageHook interface](./#igetmessagehook-interface)
- [GetMessageHookHelper module](./#getmessagehookhelper-module)
