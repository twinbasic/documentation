---
title: Cairo_LayoutCheck
parent: tbCairo Package
nav_order: 3
permalink: /tB/Packages/Contributed/tbCairo/Cairo_LayoutCheck
---

# Cairo_LayoutCheck module
{: .no_toc }

Compares the size and the field offsets of each structure of the package with those of the C structure it stands for.

tbBlob wrote into this module the size of each C structure the package declares, and the offset of each of its fields, for 32-bit and for 64-bit programs, as CastXML reads them from the C headers the way Visual Studio's C compiler does. Its functions compare them with the package's Types in the program that calls them.

* TOC
{:toc}

## LayoutMismatches
{: #LayoutMismatches }

Returns an empty string when every structure of the package has the size and the field offsets of C, and otherwise one line for each difference.

Syntax: **LayoutMismatches**()

A line names the structure's size or a field, then gives the size or offset in twinBASIC and in C, as `_cairo_matrix size: 40 <> 48` or `_cairo_matrix.x0: 24 <> 32`, and ends with a line feed (`vbLf`).

```tb check_build
Dim differences As String = Cairo_LayoutCheck.LayoutMismatches()
If Len(differences) > 0 Then Debug.Print differences
```

## TbLayout
{: #TbLayout }

Returns the size of one of the package's structures, or the offset of one of its fields, in the program that calls it.

Syntax: **TbLayout**( *record*, *member* )

*record*
: *required* A **String**: the name of the C structure, as the package's Type has it, such as `"_cairo_matrix"` for **cairo_matrix_t**.

*member*
: *required* A **String**: the name of a field, or an empty string for the structure's size.

**TbLayout** returns -1 when the package has no such structure or field. `TbLayout("_cairo_matrix", "x0")` is 32: **x0** follows four **Double** fields.

## See Also

- [The layout of the structures](.#the-layout-of-the-structures)
