---
title: libgit2tB_LayoutCheck
parent: libgit2tB Package
nav_order: 3
permalink: /tB/Packages/Contributed/libgit2tB/libgit2tB_LayoutCheck
has_toc: false
---

# libgit2tB_LayoutCheck module
{: .no_toc }

Compares the size of each **Type** of the package, and the offset of each of its fields, with those of the C structure it stands for.

A **Type** that libgit2 reads or writes must have the layout of its C structure, byte for byte, in a 32-bit and in a 64-bit build. The generator of the package, tbBlob, read each structure's size and its fields' offsets from libgit2's headers for both architectures, and this module holds them. A program can call it to check the layout in the build it runs in.

* TOC
{:toc}

## LayoutMismatches

<!-- test: LayoutTests.LayoutMismatches_IsEmpty -->
Returns `""` when every **Type** of the package has the layout of its C structure, and otherwise one line for each difference, each ended by `vbLf`.

Syntax: **libgit2tB_LayoutCheck.LayoutMismatches()** **As String**

A line names the structure's size (`git_buf size`) or a field's offset (`git_buf.size`), then the value the **Type** has, `<>`, and the value C has: `git_buf.size: 12 <> 16`. In version 0.0.0.1 every **Type** matches its structure, in both architectures.
<!-- /test -->

## TbLayout

<!-- test: LayoutTests.TbLayout_GivesSizesAndOffsets, LayoutTests.TbLayout_UnknownNamesGiveMinusOne -->
Returns the size of a **Type**, or the offset of one of its fields, in the running build.

Syntax: **libgit2tB_LayoutCheck.TbLayout(** *record* **,** *member* **)** **As Long**

*record*
: *required* A **String** naming the C structure, such as `"git_buf"`.

*member*
: *required* A **String** naming a field of the structure, or `""` for the size of the whole **Type**.

**TbLayout** returns -1 for a structure the package does not declare, or a field the structure does not have. It also returns -1 for a field it cannot place, such as a bitfield, which the package stores with its neighbours in one field (see [Numbers](Calling#numbers)).
<!-- /test -->

## Example

This stops a program when a **Type** does not match its structure, which would make libgit2 read or write the wrong bytes.

```tb check_build
Dim mismatches As String = libgit2tB_LayoutCheck.LayoutMismatches()
If Len(mismatches) > 0 Then Err.Raise vbObjectError + 1, , "libgit2tB's Types do not match libgit2: " & mismatches
```

## See Also

- [Calling libgit2](Calling#structures) -- how structures are passed and read
- [libgit2tB Package](.) -- the other modules
