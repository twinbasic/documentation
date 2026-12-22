---
title: Month
parent: DateTime Module
permalink: /tB/Modules/DateTime/Month
redirect_from:
-  /tB/Core/Month
vba_attribution: true
---
# Month
{: .no_toc }

Returns a **Variant** (**Integer**) specifying a whole number between 1 and 12, inclusive, representing the month of the year.

Syntax: **Month** ( *date* )

*date*
: *required* Any **Variant**, numeric expression, string expression, or any combination that can represent a date. If *date* contains **Null**, **Null** is returned.

If the [**Calendar**](Calendar) property setting is Gregorian, the returned integer represents the Gregorian month. If the calendar is Hijri, the returned integer represents the Hijri month. For Hijri dates, the argument can be any numeric expression that represents a date and/or time from 1/1/100 (Gregorian Aug 2, 718) through 4/3/9666 (Gregorian Dec 31, 9999). The **Calendar** page says which calendars twinBASIC supports.

<!-- errors: generated from errors/VBA.DateTime.yml by scripts/errors.mjs write; edit the data, not this section -->
### Common Errors

| Error | When |
|---|---|
| [13 (`&HD`)](tb:Errors#13), *Type mismatch* | *date* is a string that is not a date, a number outside the range of dates, or an **Error** value |

<!-- /errors -->

### Example

This example uses the **Month** function to obtain the month from a specified date.

```tb check_build
Dim MyDate, MyMonth
MyDate = #February 12, 1969#    ' Assign a date.
MyMonth = Month(MyDate)    ' MyMonth contains 2.
```

### See Also

- [Day](Day), [Year](Year), [DatePart](DatePart) functions
