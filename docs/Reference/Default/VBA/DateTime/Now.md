---
title: Now
parent: DateTime Module
permalink: /tB/Modules/DateTime/Now
redirect_from:
-  /tB/Core/Now
vba_attribution: true
---
# Now
{: .no_toc }

Returns a **Variant** (**Date**) specifying the current date and time according to the system date and time.

Syntax: **Now** [ **()** ]

> [!NOTE]
>
> In twinBASIC, **Now** is implemented as a module-level property, not as a function like it was in VBx. This has no impact on its behavior. The property still has the syntax and semantics of the Now function in VBx.

### Example

This example uses the **Now** property to return the current system date and time.

```tb check_build
Dim Today
Today = Now           ' Assign current system date and time.
Debug.Print Today     ' Prints e.g. 5/7/2026 2:30:15 PM
Debug.Print Year(Today)    ' e.g. 2026
Debug.Print Month(Today)   ' e.g. 5
Debug.Print Hour(Today)    ' e.g. 14
```

### See Also

- [Date](Date), [Time](Time) properties
