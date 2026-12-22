---
title: MacScript
parent: Interaction Module
permalink: /tB/Modules/Interaction/MacScript
---
# MacScript
{: .no_toc }

Raises a run-time error: twinBASIC declares **MacScript** for compatibility with VBA, but does not implement it.

Syntax: **MacScript(** *script* **)**

*script*
: *required* **String**. In VBA on the Macintosh, an AppleScript script to run.

**MacScript** is declared to return a **String**, but it never returns: every call raises an error. In VBA on the Macintosh, it runs an AppleScript script and returns its result.

### See Also

- [Shell](Shell) function
- [MacID](../Conversion/MacID) function
