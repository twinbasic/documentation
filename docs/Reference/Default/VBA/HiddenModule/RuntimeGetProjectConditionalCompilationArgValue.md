---
title: RuntimeGetProjectConditionalCompilationArgValue
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeGetProjectConditionalCompilationArgValue
---
# RuntimeGetProjectConditionalCompilationArgValue
{: .no_toc }

Returns the value of a conditional compilation argument of the project.

Syntax: **RuntimeGetProjectConditionalCompilationArgValue(** *name* **)** **As Integer**

*name*
: *required* A **String**: the name of the conditional compilation argument.

The function returns the argument's value as an **Integer**. The package source notes that this function uses special internal bindings and so may not behave like a regular function.

The CEF package calls it with the name `CEF_VERSION` in the **CefMajorVersion** property of its browser control. The package's own code tests the same argument with `#If CEF_VERSION = 49`, so the function reads at run time a value that `#If` reads at compile time.
