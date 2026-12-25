---
title: TimeZones Package
parent: Contributed Packages
has_toc: false
exclude_from_docs:
  - DateAndTime
  - Registry
  - Throw
indexed_from: 1.0.1.2
permalink: /tB/Packages/Contributed/TimeZones/
---

# TimeZones Package
{: .no_toc }

**Author:** Mario Anthes, published on TWINSERV by MDragon. **Version:** 1.0.1.2

The **TimeZones** contributed package converts dates and times between the time zones of Windows, and says when daylight saving time begins and ends in a zone, in any year from 1900 to 9999. It reads the zones from the Windows registry and converts with the Windows time zone functions, so it knows the zones and the rules that Windows knows, including rules that changed from one year to another. This section documents version 1.0.1.2, published under the MIT licence.

[**TimeZoneInfo**](TimeZoneInfo) is the entry point. Its methods return an [**ITimeZoneInfo**](ITimeZoneInfo) object for the local time zone, for Coordinated Universal Time (UTC), or for a zone named by its identifier, and [**AllTimeZones**](TimeZoneInfo#alltimezones) returns every zone of Windows in a [**TimeZoneInfos**](TimeZoneInfos) collection.

```tb check_build check_run
Dim berlin As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("W. Europe Standard Time")
Dim losAngeles As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("Pacific Standard Time")

Dim meeting As Date = #2026-07-15 18:00:00#
Debug.Print Format$(berlin.ToUTC(meeting), "yyyy-mm-dd hh:nn")                      ' 2026-07-15 16:00
Debug.Print Format$(berlin.ConvertTime(meeting, losAngeles), "yyyy-mm-dd hh:nn")    ' 2026-07-15 09:00
Debug.Print berlin.IsDaylightSavingTime(meeting)                                    ' True
Debug.Print Format$(berlin.DaylightStart(2026), "yyyy-mm-dd hh:nn")                 ' 2026-03-29 02:00
```

* TOC
{:toc}

## Time zone identifiers

<!-- test: FactoryTests.TimeZoneByID_ReadsTheZoneFromTheRegistry, FactoryTests.TimeZoneByID_IgnoresCase, FactoryTests.UTC_IsCoordinatedUniversalTime, CollectionTests.AllTimeZones_HoldsEveryZoneOfTheRegistry -->
A zone is named by its identifier: the name of its key under `HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Time Zones`, such as `W. Europe Standard Time`, `Pacific Standard Time` or `UTC`. The identifier is the same on every computer and in every language of Windows, so a program stores a zone by its identifier. Case does not matter.

An identifier is not a place: Berlin, Rome and Vienna are all in `W. Europe Standard Time`. The names that a person reads --- [**DisplayName**](ITimeZoneInfo#displayname), [**StandardName**](ITimeZoneInfo#standardname), [**DaylightName**](ITimeZoneInfo#daylightname) and [**Locations**](ITimeZoneInfo#locations) --- are read from the zone's key and are in the language of Windows. [**TimeZoneInfos.FindItem**](TimeZoneInfos#finditem) finds a zone by one of those names or by a place.
<!-- /test -->

## Daylight saving time

<!-- test: DaylightTests.IsInvalidTime_TheSkippedHour, DaylightTests.IsAmbiguousTime_TheRepeatedHour, ConversionTests.ToUTC_AmbiguousTime_IsTakenAsDaylightTime, ConversionTests.FromUTC_StandardAndDaylightTime, ConversionTests.GetUTCOffset_StandardDaylightAndAmbiguous, DaylightTests.IsDaylightSavingTime_ByDate -->
In a zone with daylight saving time, the clock moves forward once a year and back once a year, and a local time near either change needs care:

- When the clock moves forward, an hour is skipped. A time in it, such as 02:30 on 29 March 2026 in `W. Europe Standard Time`, is *invalid*: it never occurs. [**IsInvalidTime**](ITimeZoneInfo#isinvalidtime) returns **True** for it, and [**ToUTC**](ITimeZoneInfo#toutc), [**GetUTCOffset**](ITimeZoneInfo#getutcoffset), [**IsDaylightSavingTime**](ITimeZoneInfo#isdaylightsavingtime), [**ConvertTime**](ITimeZoneInfo#converttime) and [**FormatISODate**](ITimeZoneInfo#formatisodate) raise an error for it.
- When the clock moves back, an hour occurs twice. A time in it, such as 02:30 on 25 October 2026 in `W. Europe Standard Time`, is *ambiguous*: it is first daylight time, then standard time. [**IsAmbiguousTime**](ITimeZoneInfo#isambiguoustime) returns **True** for it. Every other member takes it as daylight time, as the Windows time zone functions do.

[**FromUTC**](ITimeZoneInfo#fromutc) has neither problem: every UTC time is one local time.
<!-- /test -->

```tb check_build check_run
Dim berlin As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("W. Europe Standard Time")
Dim t As Date = #2026-10-25 02:30:00#
Debug.Print berlin.IsAmbiguousTime(t)                          ' True
Debug.Print Format$(berlin.ToUTC(t), "hh:nn")                  ' 00:30
Debug.Print Format$(berlin.FromUTC(#2026-10-25 01:30:00#), "hh:nn") ' 02:30
Debug.Print berlin.IsInvalidTime(#2026-03-29 02:30:00#)        ' True
```

<!-- test: DaylightTests.Transitions_DynamicRulesOfAnEarlierYear, DaylightTests.Transitions_TwoZonesAskedForTheSameYear, DaylightTests.Transitions_In2026 -->
The rules of a zone can change from one year to another: daylight time in the United States began on the first Sunday of April until 2006, and on the second Sunday of March from 2007. Windows keeps such changes for a range of years in the zone's `Dynamic DST` key, and the package uses the rules of the year of each date. For a year before the first one Windows keeps, it uses the rules of that first year, so a date long ago is converted with rules that may be younger than the date.
<!-- /test -->

## Dates and years

<!-- test: ConversionTests.ToUTC_DateOutOfRange_Raises5, DaylightTests.Year_OutOfRange_Raises5, ConversionTests.ToUTC_KeepsTheMilliseconds -->
The members take dates from 1 January 1900 to 31 December 9999, and years from 1900 to 9999. A **Date** outside that range, or a year outside it, raises an error. A date and time keeps its milliseconds through a conversion.
<!-- /test -->

## Errors

<!-- test: ConversionTests.ConvertTime_ToNothing_Raises91, FactoryTests.TimeZoneByID_EmptyID_Raises5, CollectionTests.Item_UnknownIDOrIndex_Raises5 -->
The package raises these run-time errors:

| Error | Raised for |
|:------|:-----------|
| [5](tb:Errors#5) | a date or year out of range, an invalid time, an identifier that is empty or is no zone of Windows, an index or identifier that a **TimeZoneInfos** does not hold |
| [51](tb:Errors#51) | **New TimeZoneInfo**, and a conversion or a read of the registry that Windows refuses |
| [76](tb:Errors#76) | a year whose rules Windows cannot give |
| [91](tb:Errors#91) | [**ConvertTime**](ITimeZoneInfo#converttime) to **Nothing** |

The error's **Source** names the class and the member, such as `TimeZoneInfo.ConvertTime`.
<!-- /test -->

<!-- test: compile StdErrorCode -->
The descriptions that the IDE shows for the members name these errors by the members of an enumeration, such as `ecInvalidArgument (5)`. The enumeration is private to the package, so a program tests the numbers.
<!-- /test -->

<!-- test: FactoryTests.TimeZoneByID_UnknownID_Raises5, FactoryTests.New_Raises51, ConversionTests.ToUTC_InvalidTime_Raises5, ConversionTests.ToUTC_DateOutOfRange_Raises5, ConversionTests.ConvertTime_InvalidTime_Raises5, DaylightTests.Year_OutOfRange_Raises5, DaylightTests.IsDaylightSavingTime_InvalidTime_Raises5, FormatTests.FormatISODate_InvalidTime_Raises5 -->
> [!NOTE] 1.0.1.2, BETA 1064
> The package keeps the descriptions of most of its errors in its string resources, and [**LoadResString**](../../VB/Global/#loadresstring) does not find them, in the IDE or in a built program. Each such error is raised as run-time error -2147467259, *Unspecified error*, with an empty **Source**, in place of its own. Only three errors keep their number: 5 from [**TimeZoneByID**](TimeZoneInfo#timezonebyid) with an empty identifier and from [**TimeZoneInfos.Item**](TimeZoneInfos#item), and 91 from **ConvertTime**. Test **Err.Number** for any value other than 0, not for 5.

## Classes and interfaces

- [TimeZoneInfo](TimeZoneInfo) -- the class whose methods return a time zone, or every time zone
- [ITimeZoneInfo](ITimeZoneInfo) -- a time zone: its names and offset, its daylight saving time, and conversions to and from it
- [TimeZoneInfos](TimeZoneInfos) -- a collection of time zones, by index or identifier

## See Also

- [DateTime](../../../Modules/DateTime/) module -- the date and time functions of VBA
- [Date](../../../Core/Date-Type) data type
- [VBA_JSON](../VBA_JSON/) package -- JSON, with dates converted between local time, UTC and ISO 8601 text

## Test cases

The notes and warnings of this section are checked by the test cases in [TimeZones-tests.twinproj](TimeZones-tests.twinproj), a twinBASIC project. It uses TimeZones as a [linked package](../../../../Features/Packages/Linked#manual-management): put the package's `.twinpack` in `%APPDATA%\twinBASIC\packages`, then run the project, and each case prints whether it passes.
