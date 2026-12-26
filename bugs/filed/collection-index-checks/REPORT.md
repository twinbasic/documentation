Filed as [twinbasic/twinbasic#2588](https://github.com/twinbasic/twinbasic/issues/2588).

## `Collection`'s `Item`, `Remove` and `Add` check an index or a position differently from VB6 and VBA

**Describe the bug**
Given these indexes and positions, a `Collection` does something other than VB6 and 64-bit VBA:
- A `Currency`, `Decimal` or `Date` number is refused: `Item` and `Remove` raise 9, *Subscript out of range*, and `Add`'s *before* and *after* raise 13, *Type mismatch*, where VB takes the number as it takes a `Long` or a `Double` (`C.Item(CCur(2))` is the second item).
- `Item` of a number on an empty collection raises 9; VB raises 5, *Invalid procedure call or argument*, as twinBASIC's own `Remove` does.
- `Item` and `Remove` of `Null`, an object, `Nothing`, an array, an error value or a number outside the `Long` range raise 9; VB raises 13. So does `Add`'s *before* of a number outside the `Long` range.
- `Add`'s *before* or *after* of -1, `True` or `Empty` raises 13; VB raises 9, as for any other position that is not an item's.
- `Add` with a *key* of `Empty` adds the item without a key and raises nothing; VB raises 13, as for any other key that is not a `String`.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `collection-index-checks.twinproj` (attached as `collection-index-checks.zip`).
2. Run its test cases, the module below. On BETA 1010 the three controls pass and the other fourteen fail.

The module is meant to be adapted as a regression test. Each case asserts VB6's number, which the attached VB6 project (`collection-index-checks-vb6.zip`) prints; 64-bit VBA raises the same numbers.
```vb
' Regression tests: Collection's Item, Remove and Add take an index or a position as VB6 and
' 64-bit VBA do: a Currency, Decimal or Date number like any other number; 5 for a number on
' an empty collection (Item); 13 for Null, an object or a number outside the Long range
' (Item, Remove); 9 for a position of -1, True or Empty, and 13 for a key of Empty (Add). The controls use a Long, a
' Double and a Byte, and a string key. tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    ' A collection holding "a" and "b", without keys.
    Private Function Two() As Collection
        Set Two = New Collection
        Two.Add "a"
        Two.Add "b"
    End Function

    ' The error Item(Index) raises on C, or 0 and the item in Got.
    Private Function ItemError(ByVal C As Collection, ByVal Index As Variant, Optional ByRef Got As Variant) As Long
        On Error Resume Next
        Got = C.Item(Index)
        ItemError = Err.Number
    End Function

    Private Function RemoveError(ByVal C As Collection, ByVal Index As Variant) As Long
        On Error Resume Next
        C.Remove Index
        RemoveError = Err.Number
    End Function

    Private Function AddBeforeError(ByVal C As Collection, ByVal Before As Variant) As Long
        On Error Resume Next
        C.Add "x", , Before
        AddBeforeError = Err.Number
    End Function

    [TestCase]
    Public Sub Control_ItemOfLongDoubleByte()
        Dim Got As Variant
        Assert.Strict.AreEqual 0&, ItemError(Two(), 2&, Got)
        Assert.Strict.AreEqual "b", Got
        Assert.Strict.AreEqual 0&, ItemError(Two(), 2#, Got)
        Assert.Strict.AreEqual 0&, ItemError(Two(), CByte(2), Got)
    End Sub

    [TestCase]
    Public Sub Control_ItemOutOfRange_Raises9()
        Assert.Strict.AreEqual 9&, ItemError(Two(), 3)
    End Sub

    [TestCase]
    Public Sub Control_ItemOfMissingKey_Raises5()
        Assert.Strict.AreEqual 5&, ItemError(Two(), "z")
    End Sub

    [TestCase]
    Public Sub Item_Currency_ReturnsItem()
        Dim Got As Variant
        Assert.Strict.AreEqual 0&, ItemError(Two(), CCur(2), Got)
    End Sub

    [TestCase]
    Public Sub Item_Decimal_ReturnsItem()
        Assert.Strict.AreEqual 0&, ItemError(Two(), CDec(2))
    End Sub

    [TestCase]
    Public Sub Item_Date_ReturnsItem()
        Assert.Strict.AreEqual 0&, ItemError(Two(), CDate(2))
    End Sub

    [TestCase]
    Public Sub Remove_Currency_Removes()
        Assert.Strict.AreEqual 0&, RemoveError(Two(), CCur(2))
    End Sub

    [TestCase]
    Public Sub AddBefore_Currency_Adds()
        Assert.Strict.AreEqual 0&, AddBeforeError(Two(), CCur(2))
    End Sub

    [TestCase]
    Public Sub Item_EmptyCollection_Raises5()
        Assert.Strict.AreEqual 5&, ItemError(New Collection, 1)
    End Sub

    [TestCase]
    Public Sub Item_Null_Raises13()
        Assert.Strict.AreEqual 13&, ItemError(Two(), Null)
    End Sub

    [TestCase]
    Public Sub Item_Object_Raises13()
        Assert.Strict.AreEqual 13&, ItemError(Two(), New Collection)
    End Sub

    [TestCase]
    Public Sub Item_BeyondLong_Raises13()
        Assert.Strict.AreEqual 13&, ItemError(Two(), 2147483648#)
    End Sub

    [TestCase]
    Public Sub Remove_Null_Raises13()
        Assert.Strict.AreEqual 13&, RemoveError(Two(), Null)
    End Sub

    [TestCase]
    Public Sub AddBefore_MinusOne_Raises9()
        Assert.Strict.AreEqual 9&, AddBeforeError(Two(), -1)
    End Sub

    [TestCase]
    Public Sub AddBefore_Empty_Raises9()
        Assert.Strict.AreEqual 9&, AddBeforeError(Two(), Empty)
    End Sub

    [TestCase]
    Public Sub AddBefore_BeyondLong_Raises13()
        Assert.Strict.AreEqual 13&, AddBeforeError(Two(), 2147483648#)
    End Sub

    [TestCase]
    Public Sub Add_EmptyKey_Raises13()
        Dim C As New Collection
        On Error Resume Next
        C.Add "x", Empty
        Assert.Strict.AreEqual 13&, Err.Number
    End Sub

End Module
```

**Expected behavior**
The numbers VB6 and 64-bit VBA give: a `Currency`, `Decimal` or `Date` index or position taken as a number; 5 for `Item` of a number on an empty collection; 13 for `Null`, an object, an array or a number outside the `Long` range; 9 for a position of -1, `True` or `Empty`; 13 for a key of `Empty`.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: medium for the `Currency`, `Decimal` and `Date` indexes, which VB code passes without thinking (a `Currency` loop counter, a value read from a database field), and which twinBASIC refuses. Low for the key of `Empty`, whose item can then be reached only by its position. Low for the rest: an error is raised where VB raises one, with another number.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: an index or a position of `Byte`, `Integer`, `Long`, `LongLong`, `Single` or `Double`, rounded as VB rounds it; a string key; a number out of range on a collection that has items (9 in all); `Remove` on an empty collection (5 in all); `Add`'s *before* or *after* given on an empty collection (5 in all). twinBASIC also takes a *before* of one more than `Count` as the end and an *after* of 0 as the start, where VB raises 9; the owner takes those as extensions.

<!-- Reproducer: bugs/collection-index-checks/ (mode test: `tbrun --tests`; expect lists the three PASS and fourteen FAIL lines); verified on BETA 1010; 64-bit and 64-bit VBA from the run-time errors data (`errors.mjs run`, all four runtimes). VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints VB's number for each case. Stated in the Common Errors sections (rows `bug: collection-index-checks` in errors/VBA.Collection.yml) of Add, Item and Remove under docs/Reference/Default/VBA/Collection/; when fixed, each row's cases move to a row of VB's number (the Currency, Decimal and Date ones to the quiet cases), and the NOTEs go. Found 2026-10-27 by batch 8 of WIP.Errors.md; owner, 2026-10-28: the `Empty` key is a bug, while a *before* of Count + 1 and an *after* of 0 are extensions (a NOTE on Add.md). -->
