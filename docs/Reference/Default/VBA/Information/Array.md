---
title: Array
parent: Information Module
permalink: /tB/Modules/Information/Array
redirect_from:
  - /tB/Core/Array
  - /tB/Modules/HiddenModule/Array
vba_attribution: true
---
# Array
{: .no_toc }

Returns a **Variant** containing an array built from a comma-separated list of values, or --- when used on the left of an assignment --- destructures an array on the right-hand side into the supplied variables.

Syntax:
- *result* **= Array(** [ *ArgList* ] **)** --- array creation.
- **Array(** *Var1*, *Var2*, ... **) =** *RhsArray* --- destructuring assignment.

*ArgList*
: *optional* A comma-delimited list of values that are assigned to the elements of the new array. If no arguments are supplied, an empty array is returned.

*Var1*, *Var2*, ...
: *required* (destructuring form) The variables to receive successive elements of *RhsArray*. Leave an argument out (two commas with nothing between them) to skip that element.

*RhsArray*
: *required* (destructuring form) An array.

The lower bound of an array created with **Array** is determined by the **Option Base** statement at the component scope, defaulting to `0`.

```tb check_build
Option Base 1

Sub Demo()
    Dim a As Variant
    a = Array(10, 20, 30)
    Debug.Print a(1)             ' 10
End Sub
```

The destructuring form unpacks an array into the named variables in order, starting from the array's lower bound. An argument can be left out entirely --- two commas with nothing between them --- to skip that element:

```tb check_build
Dim x As Variant, y As Variant, z As Variant
Array(x, y, z) = Array("one", "two", "three")
' x = "one", y = "two", z = "three"

Dim a As Variant, b As Variant
Array(a, , b) = Array(1, 2, 3)
' a = 1, b = 3; the second element is discarded
```

The destructuring form is a twinBASIC addition. VBA and VB6 accept **Array** only on the right of an assignment.

> [!NOTE]
> A **Variant** that is not declared as an array can still contain an array, and a **Variant** array can hold values of any type except fixed-length strings and user-defined types. Although a **Variant** containing an array is conceptually different from an array of **Variant** elements, indexing works the same way for both.

<!-- errors: generated from errors/VBA.Information.yml by scripts/errors.mjs write; edit the data, not this section -->
### Common Errors

| Error | When |
|---|---|
| [5 (`&H5`)](tb:Errors#5), *expected an array* | the destructuring form is given a right side that is not an array, **Null** included |
| [9 (`&H9`)](tb:Errors#9), *Subscript out of range* | the destructuring form is given an array with fewer elements than variables, or one not yet sized |

<!-- /errors -->

### Example

This example uses the **Array** function to return a **Variant** containing an array.

```tb check_build
Dim MyWeek As Variant
Dim MyDay As Variant
MyWeek = Array("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
MyDay = MyWeek(2)        ' MyDay contains "Wed" with default Option Base 0,
                         ' or "Tue" under Option Base 1.
```

### See Also

- [Option](../../Core/Option) statement
- [LBound](LBound), [UBound](UBound) functions
