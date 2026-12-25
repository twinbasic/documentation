---
title: ITimeZoneInfo
parent: TimeZones Package
permalink: /tB/Packages/Contributed/TimeZones/ITimeZoneInfo
has_toc: false
---

# ITimeZoneInfo interface
{: .no_toc }

An **ITimeZoneInfo** is a time zone of Windows: its names, its offset from Coordinated Universal Time (UTC), when its daylight saving time begins and ends, and conversions between its local time and UTC or another zone. The methods of [**TimeZoneInfo**](TimeZoneInfo) return one, and so do the items of a [**TimeZoneInfos**](TimeZoneInfos) collection. An **ITimeZoneInfo** does not change after it is made.

```tb check_build check_run
Dim sydney As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("AUS Eastern Standard Time")
Debug.Print sydney.UTCZone                                            ' (UTC+10:00)
Debug.Print sydney.GetUTCOffset(#2026-01-15 12:00:00#)                ' 660
Debug.Print Format$(sydney.ToUTC(#2026-01-15 12:00:00#), "hh:nn")     ' 01:00
Debug.Print Format$(sydney.StandardStart(2026), "yyyy-mm-dd hh:nn")   ' 2026-04-05 03:00
Debug.Print Format$(sydney.DaylightStart(2026), "yyyy-mm-dd hh:nn")   ' 2026-10-04 02:00
```

A *DateTime* that a member takes, and a *Year*, must be in the range that [Dates and years](.#dates-and-years) gives. An invalid time and an ambiguous time are described under [Daylight saving time](.#daylight-saving-time). The errors that the members raise are listed under [Errors](.#errors), which says that in this version most of them arrive as run-time error -2147467259.

* TOC
{:toc}

## Properties

### BaseUTCOffset
{: .no_toc }

The offset of the zone's standard time from UTC, in minutes. A **Long**, read-only.

Syntax: *minutes* **=** *zone*.**BaseUTCOffset**

<!-- test: FactoryTests.TimeZoneByID_ReadsTheZoneFromTheRegistry, FactoryTests.UTC_IsCoordinatedUniversalTime -->
The offset is positive east of Greenwich: 60 for `W. Europe Standard Time`, -480 for `Pacific Standard Time`, 0 for `UTC`. It leaves out daylight saving time; [**GetUTCOffset**](#getutcoffset) gives the offset at a date.
<!-- /test -->

### DaylightName
{: .no_toc }

The name of the zone's daylight time, such as `W. Europe Daylight Time`. A **String**, read-only.

Syntax: *name* **=** *zone*.**DaylightName**

<!-- test: FactoryTests.TimeZoneByID_ReadsTheZoneFromTheRegistry -->
The name is the `Dlt` value of the zone's registry key, in the language of Windows. A zone without daylight saving time has a name for it too.
<!-- /test -->

### DaylightStart
{: .no_toc }

The local date and time at which daylight saving time begins in a year. A **Date**, read-only.

Syntax: *start* **=** *zone*.**DaylightStart** [ **(** *Year* **)** ]

*Year*
: *optional* A **Long** from 1900 to 9999. When it is 0 or left out, the current year.

<!-- test: DaylightTests.Transitions_In2026, DaylightTests.Transitions_WithoutAYear_AreThisYears, DaylightTests.Transitions_ZoneWithoutDaylightTime, DaylightTests.Transitions_DynamicRulesOfAnEarlierYear, DaylightTests.Year_OutOfRange_Raises5 -->
The time is the one the clock shows just before it moves forward: 29 March 2026 02:00 in `W. Europe Standard Time`, after which the clock shows 03:00. In a year without daylight saving time, the property returns the **Date** 0, 30 December 1899 00:00. In the southern hemisphere daylight time begins late in the year, so **DaylightStart** comes after [**StandardStart**](#standardstart) in the same year.
<!-- /test -->

<!-- test: compile ZeroDateTime -->
The description that the IDE shows for the property calls the **Date** 0 `ZeroDateTime`, a constant private to the package: a program compares with 0, or with `CDate(0)`.
<!-- /test -->

### DisplayName
{: .no_toc }

The name of the zone as Windows shows it in its settings, such as `(UTC+01:00) Amsterdam, Berlin, Bern, Rome, Stockholm, Vienna`. A **String**, read-only.

Syntax: *name* **=** *zone*.**DisplayName**

<!-- test: FactoryTests.TimeZoneByID_ReadsTheZoneFromTheRegistry, FactoryTests.LocalTimeZone_IsTheZoneWindowsIsSetTo -->
The name is the `Display` value of the zone's registry key, in the language of Windows. It is [**UTCZone**](#utczone), a space and [**Locations**](#locations).
<!-- /test -->

### ID
{: .no_toc }

The zone's identifier, such as `W. Europe Standard Time`. A **String**, read-only.

Syntax: *identifier* **=** *zone*.**ID**

The identifier is the name of the zone's registry key ([Time zone identifiers](.#time-zone-identifiers)). It is the same in every language of Windows, and [**TimeZoneInfo.TimeZoneByID**](TimeZoneInfo#timezonebyid) takes it.

### Locations
{: .no_toc }

The places of the zone, such as `Amsterdam, Berlin, Bern, Rome, Stockholm, Vienna`. A **String**, read-only.

Syntax: *places* **=** *zone*.**Locations**

<!-- test: FactoryTests.TimeZoneByID_ReadsTheZoneFromTheRegistry -->
The text is [**DisplayName**](#displayname) after the first space, with the places separated by a comma and a space. For `UTC` it is `Coordinated Universal Time`, in the language of Windows.
<!-- /test -->

### StandardName
{: .no_toc }

The name of the zone's standard time, such as `W. Europe Standard Time`. A **String**, read-only.

Syntax: *name* **=** *zone*.**StandardName**

<!-- test: FactoryTests.TimeZoneByID_ReadsTheZoneFromTheRegistry -->
The name is the `Std` value of the zone's registry key, in the language of Windows. It is not always the same as [**ID**](#id): the zone `UTC` has the name `Coordinated Universal Time` in English.
<!-- /test -->

### StandardStart
{: .no_toc }

The local date and time at which daylight saving time ends, and standard time begins, in a year. A **Date**, read-only.

Syntax: *start* **=** *zone*.**StandardStart** [ **(** *Year* **)** ]

*Year*
: *optional* A **Long** from 1900 to 9999. When it is 0 or left out, the current year.

<!-- test: DaylightTests.Transitions_In2026, DaylightTests.Transitions_WithoutAYear_AreThisYears, DaylightTests.Transitions_ZoneWithoutDaylightTime, DaylightTests.Transitions_DynamicRulesOfAnEarlierYear, DaylightTests.Year_OutOfRange_Raises5 -->
The time is the one the clock shows just before it moves back: 25 October 2026 03:00 in `W. Europe Standard Time`, after which the clock shows 02:00 again. In a year without daylight saving time, the property returns 1 January of that year, 00:00.
<!-- /test -->

### SupportsDaylightSavingTime
{: .no_toc }

Whether the zone has daylight saving time in a year. A **Boolean**, read-only.

Syntax: *flag* **=** *zone*.**SupportsDaylightSavingTime** [ **(** *Year* **)** ]

*Year*
: *optional* A **Long** from 1900 to 9999. When it is 0 or left out, the current year.

<!-- test: DaylightTests.SupportsDaylightSavingTime_ByZone, DaylightTests.Transitions_WithoutAYear_AreThisYears -->
The property is **True** for `W. Europe Standard Time` and **False** for `Tokyo Standard Time`, `India Standard Time` and `UTC`. A zone can have daylight saving time in some years and not in others.
<!-- /test -->

### UTCZone
{: .no_toc }

The zone's offset from UTC as text, such as `(UTC+01:00)`. A **String**, read-only.

Syntax: *text* **=** *zone*.**UTCZone**

<!-- test: FactoryTests.TimeZoneByID_ReadsTheZoneFromTheRegistry, FactoryTests.UTC_IsCoordinatedUniversalTime -->
The text is [**DisplayName**](#displayname) up to its first space. It gives the offset of standard time, [**BaseUTCOffset**](#baseutcoffset), and is `(UTC)` for `UTC`.
<!-- /test -->

## Methods

### ConvertTime
{: .no_toc }

Converts a local date and time of the zone to the local date and time of another zone. Returns a **Date**.

Syntax: *zone*.**ConvertTime**( *DateTime*, *DestinationTimeZone* )

*DateTime*
: *required* A **Date**, a local date and time of *zone*.

*DestinationTimeZone*
: *required* The **ITimeZoneInfo** to convert *DateTime* to.

<!-- test: ConversionTests.ConvertTime_ToAnotherZone, ConversionTests.ConvertTime_ToTheSameZone_ReturnsTheDate, ConversionTests.ConvertTime_ToNothing_Raises91, ConversionTests.ConvertTime_InvalidTime_Raises5 -->
The method converts *DateTime* to UTC as [**ToUTC**](#toutc) does, then to the other zone as [**FromUTC**](#fromutc) does. When *DestinationTimeZone* has the same [**ID**](#id), it returns *DateTime* unchanged. An invalid *DateTime* raises run-time error 5, and **Nothing** as *DestinationTimeZone* raises run-time error 91.
<!-- /test -->

The warning under **ToUTC** applies to this method too.

```tb check_build check_run
Dim tokyo As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("Tokyo Standard Time")
Dim newYork As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("Eastern Standard Time")
Debug.Print Format$(tokyo.ConvertTime(#2026-07-16 09:00:00#, newYork), "yyyy-mm-dd hh:nn")  ' 2026-07-15 20:00
```

### FormatISODate
{: .no_toc }

Writes a local date and time of the zone as text in the format of RFC 3339. Returns a **String**.

Syntax: *zone*.**FormatISODate**( *DateTime* )

*DateTime*
: *required* A **Date**, a local date and time of *zone*.

<!-- test: FormatTests.FormatISODate_UTC, FormatTests.FormatISODate_WholeHourOffsets, FormatTests.FormatISODate_InvalidTime_Raises5 -->
The text is the date and time to the millisecond, then the offset from UTC at that time: `2026-07-15T12:00:00.000+02:00` in `W. Europe Standard Time`. In `UTC` the offset is written `Z`: `2026-06-30T08:00:00.000Z`. An invalid *DateTime* raises run-time error 5.
<!-- /test -->

<!-- test: FormatTests.FormatISODate_OffsetWithMinutes -->
> [!WARNING] 1.0.1.2
> The offset is written in whole hours, and is wrong in a zone whose offset has minutes. The method counts the hours between UTC and the local time, so the result depends on the time of day: in `India Standard Time`, which is 5 hours 30 minutes ahead of UTC, 12:00 is written `+06:00` and 12:45 is written `+05:00`. The offsets of `Nepal Standard Time`, `Newfoundland Standard Time` and other zones with minutes are wrong in the same way. Build the offset from [**GetUTCOffset**](#getutcoffset) instead, as the example below does.

<!-- test: FormatTests.FormatISODate_Milliseconds -->
> [!WARNING] 1.0.1.2
> A time with 500 milliseconds or more is written 59 seconds early: in `UTC`, 08:00:00.750 on 30 June 2026 is written `2026-06-30T07:59:01.750Z`. A time without milliseconds, such as the value of [**Now**](../../../Modules/DateTime/Now), is written correctly.

```tb check_build check_run
Dim india As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("India Standard Time")
Dim d As Date = #2026-07-15 12:00:00#
Dim offset As Long = india.GetUTCOffset(d)
Dim sign As String = IIf(offset < 0, "-", "+")
Debug.Print Format$(d, "yyyy-mm-dd\Thh:nn:ss") & sign & Format$(Abs(offset) \ 60, "00") & ":" & Format$(Abs(offset) Mod 60, "00")
' 2026-07-15T12:00:00+05:30
```

### FromUTC
{: .no_toc }

Converts a date and time in UTC to the local date and time of the zone. Returns a **Date**.

Syntax: *zone*.**FromUTC**( *UTCDateTime* )

*UTCDateTime*
: *required* A **Date**, a date and time in UTC.

<!-- test: ConversionTests.FromUTC_StandardAndDaylightTime, ConversionTests.ToUTC_ZoneWithoutDaylightTime, ConversionTests.ToUTC_KeepsTheMilliseconds -->
The method converts with the rules of the zone for the year of *UTCDateTime*, through the Windows function `SystemTimeToTzSpecificLocalTimeEx`. Every UTC time is one local time, so the method raises no error for a time near a change of the clock: 00:30 and 01:30 UTC on 25 October 2026 are both 02:30 in `W. Europe Standard Time`.
<!-- /test -->

The warning under **ToUTC** applies to this method too.

### GetUTCOffset
{: .no_toc }

Returns the offset from UTC at a local date and time of the zone, in minutes, as a **Long**.

Syntax: *zone*.**GetUTCOffset**( *DateTime* )

*DateTime*
: *required* A **Date**, a local date and time of *zone*.

<!-- test: ConversionTests.GetUTCOffset_StandardDaylightAndAmbiguous, ConversionTests.ToUTC_ZoneWithoutDaylightTime -->
The offset is positive east of Greenwich, and includes daylight saving time: in `W. Europe Standard Time` it is 60 on 15 January 2026 and 120 on 15 July 2026. An ambiguous *DateTime* is taken as daylight time, and an invalid one raises run-time error 5.
<!-- /test -->

The warning under **ToUTC** applies to this method too.

### IsAmbiguousTime
{: .no_toc }

Returns **True** when a local date and time occurs twice in the zone, because the clock moves back over it.

Syntax: *zone*.**IsAmbiguousTime**( *DateTime* )

*DateTime*
: *required* A **Date**, a local date and time of *zone*.

<!-- test: DaylightTests.IsAmbiguousTime_TheRepeatedHour -->
In `W. Europe Standard Time` the times from 02:00 up to 03:00 on 25 October 2026 are ambiguous: 03:00 is not, since it occurs once, after the clock has moved back. A zone without daylight saving time has no ambiguous time.
<!-- /test -->

### IsDaylightSavingTime
{: .no_toc }

Returns **True** when a local date and time of the zone is in daylight saving time.

Syntax: *zone*.**IsDaylightSavingTime**( *DateTime* )

*DateTime*
: *required* A **Date**, a local date and time of *zone*.

<!-- test: DaylightTests.IsDaylightSavingTime_ByDate, DaylightTests.IsDaylightSavingTime_InvalidTime_Raises5 -->
An ambiguous *DateTime* is taken as daylight time, so the method returns **True** for it, as the other members do; .NET's **TimeZoneInfo.IsDaylightSavingTime** returns **False** for such a time. An invalid *DateTime* raises run-time error 5. In a zone without daylight saving time the method always returns **False**.
<!-- /test -->

### IsInvalidTime
{: .no_toc }

Returns **True** when a local date and time does not occur in the zone, because the clock moves forward over it.

Syntax: *zone*.**IsInvalidTime**( *DateTime* )

*DateTime*
: *required* A **Date**, a local date and time of *zone*.

<!-- test: DaylightTests.IsInvalidTime_TheSkippedHour -->
In `W. Europe Standard Time` the times from 02:00 up to 03:00 on 29 March 2026 are invalid. A zone without daylight saving time has no invalid time. Test a time that a person has typed with this method before passing it to [**ToUTC**](#toutc), which raises an error for an invalid time.
<!-- /test -->

### ToUTC
{: .no_toc }

Converts a local date and time of the zone to UTC. Returns a **Date**.

Syntax: *zone*.**ToUTC**( *DateTime* )

*DateTime*
: *required* A **Date**, a local date and time of *zone*.

<!-- test: ConversionTests.ToUTC_StandardAndDaylightTime, ConversionTests.ToUTC_SouthernHemisphere, ConversionTests.ToUTC_ZoneWithoutDaylightTime, ConversionTests.ToUTC_AmbiguousTime_IsTakenAsDaylightTime, ConversionTests.ToUTC_InvalidTime_Raises5, ConversionTests.ToUTC_KeepsTheMilliseconds -->
The method converts with the rules of the zone for the year of *DateTime*, through the Windows function `TzSpecificLocalTimeToSystemTimeEx`. An ambiguous *DateTime* is taken as daylight time; test it with [**IsAmbiguousTime**](#isambiguoustime) when the difference matters. An invalid *DateTime* raises run-time error 5. The milliseconds of *DateTime* are kept.
<!-- /test -->

<!-- test: ConversionTests.Milliseconds_LessThanHalfASecondBeforeAMinute -->
> [!WARNING] 1.0.1.2
> A time less than half a second before a whole minute is converted one minute late: 12:59:59.700 in `W. Europe Standard Time` becomes 11:00:59.700 UTC, not 10:59:59.700. [**FromUTC**](#fromutc) is a minute late in the same way. [**ConvertTime**](#converttime) converts twice, so it can be two minutes late: 12:59:59.700 in that zone becomes 04:01:59.700 in `Pacific Standard Time`, not 03:59:59.700. [**GetUTCOffset**](#getutcoffset) returns 119 for that time in place of 120. A time without milliseconds, such as the value of [**Now**](../../../Modules/DateTime/Now), is converted correctly. Remove the milliseconds before the call when they do not matter.

```tb check_build check_run
Dim berlin As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("W. Europe Standard Time")
Debug.Print Format$(berlin.ToUTC(#2026-01-15 12:00:00#), "hh:nn")     ' 11:00
Debug.Print Format$(berlin.ToUTC(#2026-07-15 12:00:00#), "hh:nn")     ' 10:00
```

## See Also

- [TimeZoneInfo](TimeZoneInfo) class -- the methods that return a zone
- [TimeZoneInfos](TimeZoneInfos) class -- a collection of zones
- [TimeZones Package](.) -- the package
