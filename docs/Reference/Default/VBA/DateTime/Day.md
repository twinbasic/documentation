---
title: Day
parent: DateTime Module
permalink: /tB/Modules/DateTime/Day
redirect_from:
-  /tB/Core/Day
vba_attribution: true
---
# Day
{: .no_toc }

Returns a **Variant** (**Integer**) specifying a whole number between 1 and 31, inclusive, representing the day of the month.

Syntax: **Day** ( *date* )

*date*
: *required* Any **Variant**, numeric expression, string expression, or any combination that can represent a date. If *date* contains **Null**, **Null** is returned.

If the [**Calendar**](Calendar) property setting is Gregorian, the returned integer represents the Gregorian day of the month. If the calendar is Hijri, the returned integer represents the Hijri day of the month. The **Calendar** page says which calendars twinBASIC supports.

<!-- errors: generated from errors/VBA.DateTime.yml by scripts/errors.mjs write; edit the data, not this section -->
### Common Errors

| Error | When |
|---|---|
| [13 (`&HD`)](tb:Errors#13), *Type mismatch* | *date* is a string that is not a date, a number outside the range of dates, or an **Error** value |

<!-- /errors -->

### Example

This example uses the **Day** function to obtain the day of the month from a specified date.

```tb check_build
Dim MyDate, MyDay
MyDate = #February 12, 1969#    ' Assign a date.
MyDay = Day(MyDate)    ' MyDay contains 12.
```

### See Also

- [Month](Month), [Year](Year), [DatePart](DatePart) functions
