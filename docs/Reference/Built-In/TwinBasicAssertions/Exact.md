---
title: Exact
parent: Assert Package
permalink: /tB/Packages/Assert/Exact
has_toc: false
---

# Exact module
{: .no_toc }

The **Exact** module of the [**Assert**](.) package supplies assertions with the strictest possible comparison semantics. String comparisons are case-sensitive; numeric values must match in datatype as well as value (so `5` is not equal to `5.0`); `vbNullString` is distinct from `""`; `Empty` is distinct from `0`, `False`, `""`, and `vbNullString`; and object default members are not evaluated. **Exact** flags any kind of implicit conversion or coercion in the values being tested.

* TOC
{:toc}

## Comparison semantics

The four equality assertions in this module --- [**AreEqual**](#areequal), [**AreNotEqual**](#arenotequal), [**SequenceEquals**](#sequenceequals), and [**NotSequenceEquals**](#notsequenceequals) --- apply the rules listed below. The remaining assertions are unaffected.

- *String* comparisons are case-sensitive (regardless of the project's `Option Compare` setting).
- The datatype of the compared values must match exactly. `Long` and `Double`, `Long` and `Currency`, and `Integer` and `Long` are all considered different.
- `vbNullString` and a zero-length **String** (`""`) are considered different.
- `Empty` is considered different from `0`, `False`, `""`, and `vbNullString`.
- Object references are compared by identity (the **Is** operator); default-member values are not retrieved.
- `Null` is never equal to anything, not even to itself --- use [**IsNull**](#isnull) / [**IsNotNull**](#isnotnull) to test for it.

```tb check_build
' All of these fail under Exact:
Assert.Exact.AreEqual 5, 5.0           ' Integer vs Double — datatypes differ
Assert.Exact.AreEqual vbNullString, "" ' the two empty-string forms are distinct
Assert.Exact.AreEqual Empty, 0         ' Empty is distinct from 0
Assert.Exact.AreEqual "Hello", "hello" ' case-sensitive
```

## Diagnostic outcome

### Succeed

Records that the test reached this point without failure.

Syntax: **Assert.Exact.Succeed**

A test procedure that returns without any assertion having failed is reported as passing implicitly, so calling **Succeed** explicitly is rarely necessary. It is occasionally useful in branches that would otherwise look ambiguous about their outcome --- for example, the body of a loop that should reach the end.

### Fail

Unconditionally records a test failure.

Syntax: **Assert.Exact.Fail** [ *Message* ]

*Message*
: *optional* A **String** describing the failure. It is not displayed: the IDE reports every failure as the run-time error **Assertion FAILED**, stopped on the line of the call, as [the tutorial's picture](../../../Tutorials/Testing-with-Assert#running-the-tests) shows.

**Fail** marks code paths that should be unreachable in a passing test --- most often after a call that is expected to raise an error, in a branch that runs when the call returned normally instead.

```tb check_build
Dim target As Object
On Error Resume Next
target.SomethingThatShouldRaise
If Err.Number = 0 Then Assert.Exact.Fail "expected an error, got success"
```

### Inconclusive

Records the test as inconclusive --- neither a pass nor a failure.

Syntax: **Assert.Exact.Inconclusive** [ *Message* ]

*Message*
: *optional* A **String** describing why the result is inconclusive.

**Inconclusive** records that a precondition for the test could not be established and the assertion logic that follows would be meaningless. A common case is a setup step that failed to find a required external resource --- a test database, a configured network endpoint --- where the test itself is neither passing nor failing on its own merits.

## Equality

### AreEqual

Asserts that *Actual* is equal to *Expected*.

Syntax: **Assert.Exact.AreEqual** *Expected*, *Actual* [, *Message* ]

*Expected*
: *required* A **Variant** holding the expected value.

*Actual*
: *required* A **Variant** holding the value produced by the code under test.

*Message*
: *optional* A **String** included in the failure record if the comparison fails.

The comparison follows this module's [comparison semantics](#comparison-semantics) --- *Expected* and *Actual* must have the same datatype, strings are compared case-sensitively, and `Empty`, `vbNullString`, and `""` are all distinct from one another. If either operand is **Null**, the assertion fails --- `Null` is never equal to anything; use [**IsNull**](#isnull) to test for **Null** explicitly.

```tb check_build
Dim result As Long, greeting As String
Assert.Exact.AreEqual 42&, result         ' passes only if result is Long 42; the literal 42 alone is an Integer
Assert.Exact.AreEqual "Hello", greeting   ' passes only if greeting is exactly "Hello"

' These all fail under Exact:
Assert.Exact.AreEqual 5, 5.0              ' Integer vs Double — datatypes differ
Assert.Exact.AreEqual "", vbNullString    ' the two empty-string forms are distinct
Assert.Exact.AreEqual Empty, 0            ' Empty is distinct from 0
```

### AreNotEqual

Asserts that *Actual* is not equal to *Expected*.

Syntax: **Assert.Exact.AreNotEqual** *Expected*, *Actual* [, *Message* ]

*Expected*
: *required* A **Variant** holding a value that *Actual* must differ from.

*Actual*
: *required* A **Variant** holding the value produced by the code under test.

*Message*
: *optional* A **String** included in the failure record if the values are equal.

The comparison follows this module's [comparison semantics](#comparison-semantics) --- *Expected* and *Actual* must have the same datatype for the values to be considered equal, strings are compared case-sensitively, and `Empty`, `vbNullString`, and `""` are all treated as distinct values. If either operand is **Null**, the assertion passes --- `Null` is never equal to anything, including another `Null`.

```tb check_build
Assert.Exact.AreNotEqual 5, 6             ' passes — different values
Assert.Exact.AreNotEqual "A", "a"         ' passes — case-sensitive, so "A" <> "a"
Assert.Exact.AreNotEqual 5, 5.0           ' passes — Integer vs Double, datatypes differ
Assert.Exact.AreNotEqual "", vbNullString ' passes — distinct empty-string forms
```

### AreSame

Asserts that *Actual* and *Expected* refer to the *same* object --- equivalent to `Expected Is Actual`.

Syntax: **Assert.Exact.AreSame** *Expected*, *Actual* [, *Message* ]

*Expected*
: *required* A **Variant** holding the expected object reference.

*Actual*
: *required* A **Variant** holding the reference produced by the code under test.

*Message*
: *optional* A **String** included in the failure record if the references differ.

Reference identity is independent of the module's other comparison rules --- **AreSame** always uses the **Is** operator, never default-member equality. To compare values rather than references, use [**AreEqual**](#areequal).

### AreNotSame

Asserts that *Actual* and *Expected* refer to *different* objects --- equivalent to `Expected IsNot Actual`.

Syntax: **Assert.Exact.AreNotSame** *Expected*, *Actual* [, *Message* ]

*Expected*
: *required* A **Variant** holding a reference that *Actual* must differ from.

*Actual*
: *required* A **Variant** holding the reference produced by the code under test.

*Message*
: *optional* A **String** included in the failure record if the references are the same.

Reference identity is independent of the module's other comparison rules --- **AreNotSame** always uses the **IsNot** operator, never default-member equality. To compare values rather than references, use [**AreNotEqual**](#arenotequal).

```tb check_build
Dim a As New Collection
Dim b As New Collection
Assert.Exact.AreNotSame a, b   ' passes — a and b are distinct object instances
Assert.Exact.AreNotSame a, a   ' fails — same reference
```

## Boolean

### IsTrue

Asserts that *Condition* evaluates to **True**.

Syntax: **Assert.Exact.IsTrue** *Condition* [, *Message* ]

*Condition*
: *required* A **Variant** holding the condition to test. The value is interpreted as a **Boolean** --- zero is **False**, any non-zero value is **True**.

*Message*
: *optional* A **String** included in the failure record if the condition is **False**.

If *Condition* is **Null**, the assertion fails.

### IsFalse

Asserts that *Condition* evaluates to **False**.

Syntax: **Assert.Exact.IsFalse** *Condition* [, *Message* ]

*Condition*
: *required* A **Variant** holding the condition to test. Zero is **False**, any non-zero value is **True**.

*Message*
: *optional* A **String** included in the failure record if the condition is **True**.

If *Condition* is **Null**, the assertion fails --- `Null` is neither **True** nor **False**.

## Reference and value state

### IsNothing

Asserts that *Value* is the **Nothing** object reference.

Syntax: **Assert.Exact.IsNothing** *Value* [, *Message* ]

*Value*
: *required* A **Variant** holding the object reference to test.

*Message*
: *optional* A **String** included in the failure record if *Value* refers to an object.

This is the object-reference test, equivalent to `Value Is Nothing`. To check for the **Null** value of a **Variant** instead, use [**IsNull**](#isnull).

### IsNotNothing

Asserts that *Value* refers to an object --- i.e. is *not* the **Nothing** reference.

Syntax: **Assert.Exact.IsNotNothing** *Value* [, *Message* ]

*Value*
: *required* A **Variant** holding the object reference to test.

*Message*
: *optional* A **String** included in the failure record if *Value* is **Nothing**.

### IsNull

Asserts that *Value* is the **Null** value of a **Variant**.

Syntax: **Assert.Exact.IsNull** *Value* [, *Message* ]

*Value*
: *required* A **Variant** holding the value to test.

*Message*
: *optional* A **String** included in the failure record if *Value* is not **Null**.

Equivalent to checking [**IsNull**](../../Modules/Information/IsNull)`(Value) = True`. Because `Null` is never equal to anything --- not even to itself --- the equality assertions ([**AreEqual**](#areequal), [**AreNotEqual**](#arenotequal)) cannot be used to test for **Null**; this assertion exists specifically for that purpose. To check for the **Nothing** object reference instead, use [**IsNothing**](#isnothing).

```tb check_build
Dim rs As Object   ' assume this is a Recordset
' A field value may be Null when the database column contains no data:
Assert.Exact.IsNull rs.Fields("MiddleName").Value
```

### IsNotNull

Asserts that *Value* is not the **Null** value of a **Variant**.

Syntax: **Assert.Exact.IsNotNull** *Value* [, *Message* ]

*Value*
: *required* A **Variant** holding the value to test.

*Message*
: *optional* A **String** included in the failure record if *Value* is **Null**.

**IsNotNull** is the inverse of [**IsNull**](#isnull): it passes when `IsNull(Value)` would return **False**, and fails when `IsNull(Value)` would return **True**. Because `Null` is never considered equal to anything --- including itself --- `AreNotEqual(Null, value)` is not a reliable way to assert the absence of **Null**; **IsNotNull** is the correct assertion for that purpose. To check for the **Nothing** object reference instead, use [**IsNotNothing**](#isnotnothing).

```tb check_build
Sub TestQueryResult()
    Dim db As Object
    Dim result As Variant
    result = db.ReadField("Name")

    ' Assert the field was present and not null before inspecting its value.
    Assert.Exact.IsNotNull result, "expected a non-null Name field"
    Assert.Exact.AreEqual "Alice", result
End Sub
```

## Sequence

### SequenceEquals

Asserts that *Actual* and *Expected* contain the same number of elements, in the same order, with each pair of elements equal under this module's [comparison semantics](#comparison-semantics).

Syntax: **Assert.Exact.SequenceEquals** *Expected*, *Actual* [, *FailMessage* ]

*Expected*
: *required* A **Variant** holding an array, **Collection**, or other enumerable value.

*Actual*
: *required* A **Variant** holding the sequence produced by the code under test.

*FailMessage*
: *optional* A **String** included in the failure record if the sequences differ.

Both arguments must support iteration via **For Each**. The assertion fails on the first mismatched pair, on a length difference, or if one side is empty while the other is not. Element comparison uses the same per-pair rules as [**AreEqual**](#areequal), so under **Exact** the elements must additionally match in datatype.

### NotSequenceEquals

Asserts that *Actual* and *Expected* differ --- they contain a different number of elements, or at least one pair of corresponding elements differs under this module's [comparison semantics](#comparison-semantics).

Syntax: **Assert.Exact.NotSequenceEquals** *Expected*, *Actual* [, *FailMessage* ]

*Expected*
: *required* A **Variant** holding an array, **Collection**, or other enumerable value.

*Actual*
: *required* A **Variant** holding the sequence produced by the code under test.

*FailMessage*
: *optional* A **String** included in the failure record if the sequences are equal.

## See Also

- [Strict](Strict) -- case-sensitive strings, but otherwise behaves like a direct comparison in twinBASIC code
- [Permissive](Permissive) -- case-insensitive strings; otherwise behaves like a direct comparison in twinBASIC code
- [Assert package](.) -- overview of all three modules and the comparison-semantics table
