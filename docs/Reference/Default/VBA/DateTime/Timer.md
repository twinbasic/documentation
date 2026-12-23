---
title: Timer
parent: DateTime Module
permalink: /tB/Modules/DateTime/Timer
redirect_from:
-  /tB/Core/Timer
vba_attribution: true
---
# Timer
{: .no_toc }

Returns a **Single** representing the number of seconds elapsed since midnight.

Syntax: **Timer**

**Timer** is a read-only property. Its value includes fractional portions of a second.

> [!NOTE]
>
> In twinBASIC, **Timer** is implemented as a module-level property, not as a function like it was in VBx. This has no impact on its behavior. The property still has the syntax and semantics of the Timer function in VBx.

### Example

This example uses the **Timer** property to measure elapsed time.

```tb check_build
Dim Start As Single, Finish As Single
Start = Timer                   ' Record start time.
' ... perform some operation ...
Finish = Timer                  ' Record end time.
Debug.Print "Elapsed: " & Finish - Start & " seconds"
```

### See Also

- [Time](Time), [Now](Now) properties
