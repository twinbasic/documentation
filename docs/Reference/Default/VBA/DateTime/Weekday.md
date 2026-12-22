---
title: Weekday
parent: DateTime Module
permalink: /tB/Modules/DateTime/Weekday
redirect_from:
-  /tB/Core/Weekday
vba_attribution: true
---
# Weekday
{: .no_toc }

Returns a **Variant** (**Integer**) containing a whole number representing the day of the week.

Syntax: **Weekday** ( *date* [, *firstdayofweek* ] )

*date*
: *required* Any **Variant**, numeric expression, string expression, or any combination that can represent a date. If *date* contains **Null**, **Null** is returned.

*firstdayofweek*
: *optional* A constant that specifies the first day of the week. If not specified, **vbSunday** is assumed.

The *firstdayofweek* argument uses these settings:

| Constant | Value | Description |
|:---|:---|:---|
| **vbUseSystemDayOfWeek** | 0 | Use the NLS API setting. |
| **vbSunday** | 1 | Sunday (default) |
| **vbMonday** | 2 | Monday |
| **vbTuesday** | 3 | Tuesday |
| **vbWednesday** | 4 | Wednesday |
| **vbThursday** | 5 | Thursday |
| **vbFriday** | 6 | Friday |
| **vbSaturday** | 7 | Saturday |

The **Weekday** function can return any of these values:

| Constant | Value | Description |
|:---|:---|:---|
| **vbSunday** | 1 | Sunday |
| **vbMonday** | 2 | Monday |
| **vbTuesday** | 3 | Tuesday |
| **vbWednesday** | 4 | Wednesday |
| **vbThursday** | 5 | Thursday |
| **vbFriday** | 6 | Friday |
| **vbSaturday** | 7 | Saturday |

If the [**Calendar**](Calendar) property setting is Gregorian, the returned integer represents the Gregorian day of the week for the date argument. If the calendar is Hijri, the returned integer represents the Hijri day of the week for the date argument.

<!-- errors: generated from errors/VBA.DateTime.yml by scripts/errors.mjs write; edit the data, not this section -->
### Common Errors

| Error | When |
|---|---|
| [5 (`&H5`)](tb:Errors#5), *Invalid procedure call or argument* | *firstdayofweek* is outside 0 to 7 |
| [13 (`&HD`)](tb:Errors#13), *Type mismatch* | *date* is a string that is not a date, a number outside the range of dates, or an **Error** value |
| [94 (`&H5E`)](tb:Errors#94), *Invalid use of Null* | *firstdayofweek* is **Null** |

<!-- /errors -->

### Example

This example uses the **Weekday** function to obtain the day of the week from a specified date.

```tb check_build
Dim MyDate, MyWeekDay
MyDate = #February 12, 1969#    ' Assign a date.
MyWeekDay = Weekday(MyDate)     ' MyWeekDay contains 4 because
                                ' MyDate represents a Wednesday.
```

### See Also

- [Day](Day), [Month](Month), [Year](Year) functions
