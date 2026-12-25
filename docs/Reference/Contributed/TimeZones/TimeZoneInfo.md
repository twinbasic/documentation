---
title: TimeZoneInfo
parent: TimeZones Package
permalink: /tB/Packages/Contributed/TimeZones/TimeZoneInfo
has_toc: false
---

# TimeZoneInfo class
{: .no_toc }

A **TimeZoneInfo** is a time zone of Windows. A program does not create one: the class's predeclared instance, named **TimeZoneInfo** like the class, has four methods that return a zone or every zone. A program works with a zone through the [**ITimeZoneInfo**](ITimeZoneInfo) interface, which is the type the methods return, so it declares its variables **As ITimeZoneInfo**.

```tb check_build
Dim here As ITimeZoneInfo = TimeZoneInfo.LocalTimeZone()
Debug.Print here.ID                    ' such as W. Europe Standard Time
Debug.Print here.DisplayName           ' such as (UTC+01:00) Amsterdam, Berlin, Bern, Rome, Stockholm, Vienna
Debug.Print here.FormatISODate(Now)    ' such as 2026-12-25T14:05:09.000+01:00
```

<!-- test: FactoryTests.New_Raises51, compile NewTimeZoneInfo -->
**New TimeZoneInfo** compiles, but raises run-time error 51 at run time.
<!-- /test -->

The errors that the methods raise are listed under [Errors](.#errors), which says that in this version most of them arrive as run-time error -2147467259.

* TOC
{:toc}

## Methods

### AllTimeZones
{: .no_toc }

Returns a new [**TimeZoneInfos**](TimeZoneInfos) collection that holds every time zone of Windows.

Syntax: **TimeZoneInfo.AllTimeZones**( ) **As TimeZoneInfos**

<!-- test: CollectionTests.AllTimeZones_HoldsEveryZoneOfTheRegistry, CollectionTests.SortByBaseUTCOffset_SortsAndReturnsTheCollection -->
The collection holds one [**ITimeZoneInfo**](ITimeZoneInfo) for each key under `HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Time Zones`, in the order of their identifiers. Each call reads the registry again and returns new objects. [**SortByBaseUTCOffset**](TimeZoneInfos#sortbybaseutcoffset) puts the zones in the order of their offsets from UTC.
<!-- /test -->

The keys are listed through Windows Management Instrumentation (WMI), so the method needs the WMI service, which runs on every Windows unless it has been turned off. A failure to list them raises run-time error 51.

```tb check_build
Dim tz As ITimeZoneInfo
For Each tz In TimeZoneInfo.AllTimeZones().SortByBaseUTCOffset()
    Debug.Print tz.DisplayName
Next
' Output, in the language of Windows:
' (UTC-12:00) International Date Line West
' (UTC-11:00) Coordinated Universal Time-11
' ...
```

### LocalTimeZone
{: .no_toc }

Returns a new [**ITimeZoneInfo**](ITimeZoneInfo) for the time zone that Windows is set to.

Syntax: **TimeZoneInfo.LocalTimeZone**( ) **As ITimeZoneInfo**

<!-- test: FactoryTests.LocalTimeZone_IsTheZoneWindowsIsSetTo, FactoryTests.LocalTimeZone_ReturnsANewObjectEachTime -->
The zone is read from Windows when the method is called, and each call returns a new object.
<!-- /test -->

A failure to read the zone raises run-time error 51.

### TimeZoneByID
{: .no_toc }

Returns a new [**ITimeZoneInfo**](ITimeZoneInfo) for the time zone with an identifier.

Syntax: **TimeZoneInfo.TimeZoneByID**( *ID* ) **As ITimeZoneInfo**

*ID*
: *required* A **String** naming the zone by its identifier, the name of its key under `HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Time Zones`, such as `"Pacific Standard Time"`. Case does not matter.

<!-- test: FactoryTests.TimeZoneByID_ReadsTheZoneFromTheRegistry, FactoryTests.TimeZoneByID_IgnoresCase, FactoryTests.TimeZoneByID_EmptyID_Raises5, FactoryTests.TimeZoneByID_UnknownID_Raises5 -->
The zone's names, its offset and its rules are read from its key. An empty *ID* raises run-time error 5, and so does an *ID* that is no zone of Windows; the description of the second names the *ID* and the registry key. Like [**AllTimeZones**](#alltimezones), the method lists the keys through WMI.
<!-- /test -->

<!-- test: FactoryTests.TimeZoneByID_BeginningOfAnID_ReturnsTheFirstZoneItBegins -->
> [!NOTE] 1.0.1.2
> *ID* is compared with the beginning of each identifier, in the order of the identifiers, and the first zone that begins with it is returned. So `TimeZoneByID("Pacific")` returns `Pacific SA Standard Time`, the zone of Santiago, and not `Pacific Standard Time`. Pass the whole identifier. A whole identifier always finds its own zone, since it comes before any longer identifier that begins with it, such as `Pacific Standard Time (Mexico)`.

```tb check_build check_run
Dim tokyo As ITimeZoneInfo = TimeZoneInfo.TimeZoneByID("Tokyo Standard Time")
Debug.Print tokyo.UTCZone                                       ' (UTC+09:00)
Debug.Print tokyo.BaseUTCOffset                                 ' 540
Debug.Print tokyo.SupportsDaylightSavingTime                    ' False
```

### UTC
{: .no_toc }

Returns a new [**ITimeZoneInfo**](ITimeZoneInfo) for Coordinated Universal Time (UTC).

Syntax: **TimeZoneInfo.UTC**( ) **As ITimeZoneInfo**

<!-- test: FactoryTests.UTC_IsCoordinatedUniversalTime, FactoryTests.UTC_IsTheSameAsTimeZoneByID -->
The zone has the identifier `UTC`, an offset of 0 and no daylight saving time, and is the same zone as `TimeZoneByID("UTC")`. Its [**DaylightName**](ITimeZoneInfo#daylightname) is its [**StandardName**](ITimeZoneInfo#standardname). [**ToUTC**](ITimeZoneInfo#toutc) and [**FromUTC**](ITimeZoneInfo#fromutc) return the date they are given, and [**FormatISODate**](ITimeZoneInfo#formatisodate) ends the text with `Z`.
<!-- /test -->

```tb check_build check_run
Debug.Print TimeZoneInfo.UTC().FormatISODate(#2026-06-30 08:00:00#)    ' 2026-06-30T08:00:00.000Z
```

## See Also

- [ITimeZoneInfo](ITimeZoneInfo) interface -- the zone that each method returns
- [TimeZoneInfos](TimeZoneInfos) class -- the collection that **AllTimeZones** returns
- [TimeZones Package](.) -- the package
