---
title: TimeZoneInfos
parent: TimeZones Package
permalink: /tB/Packages/Contributed/TimeZones/TimeZoneInfos
has_toc: false
---

# TimeZoneInfos class
{: .no_toc }

A **TimeZoneInfos** is a collection of time zones, each an [**ITimeZoneInfo**](ITimeZoneInfo), that gives a zone by its index or by its identifier. [**TimeZoneInfo.AllTimeZones**](TimeZoneInfo#alltimezones) returns one that holds every zone of Windows.

```tb check_build check_run
Dim zones As TimeZoneInfos = TimeZoneInfo.AllTimeZones()
Debug.Print zones("Tokyo Standard Time").BaseUTCOffset      ' 540
Debug.Print zones.Exists("Mars Standard Time")              ' False
Debug.Print zones.FindItem("Romance").ID                    ' Romance Standard Time
```

<!-- test: CollectionTests.NewTimeZoneInfos_IsEmpty, CollectionTests.ForEach_GoesThroughEveryItem -->
**For Each** gives the zones in the order of their indexes. A program cannot add a zone to a collection or remove one: a **TimeZoneInfos** made with **New** is empty, and stays empty.
<!-- /test -->

* TOC
{:toc}

## Properties

### Count
{: .no_toc }

The number of zones in the collection. A **Long**, read-only.

Syntax: *n* **=** *zones*.**Count**

### Item
{: .no_toc }

The zone at an index, or the zone with an identifier. An [**ITimeZoneInfo**](ITimeZoneInfo), read-only. **Item** is the default member, so `zones(1)` is `zones.Item(1)`.

Syntax: *zone* **=** *zones*.**Item**( *IndexOrID* )

*IndexOrID*
: *required* A number from 1 to [**Count**](#count), or a **String** that is the [**ID**](ITimeZoneInfo#id) of a zone in the collection. Case does not matter in an identifier.

<!-- test: CollectionTests.Item_ByIndexAndByID, CollectionTests.Item_UnknownIDOrIndex_Raises5, CollectionTests.Exists_ByIndexAndByID -->
An index out of range, or an identifier that the collection does not hold, raises run-time error 5. The description of the second names the identifier. Unlike [**TimeZoneInfo.TimeZoneByID**](TimeZoneInfo#timezonebyid), **Item** finds a zone by its whole identifier only.
<!-- /test -->

<!-- test: CollectionTests.Item_UnknownIDOrIndex_Raises5 -->
> [!NOTE] 1.0.1.2
> The **Source** of the error has two dots, `TimeZoneInfos..Item`, in place of `TimeZoneInfos.Item`.

## Methods

### Clone
{: .no_toc }

Returns a new **TimeZoneInfos** that holds the same zones in the same order.

Syntax: *zones*.**Clone**( )

<!-- test: CollectionTests.Clone_IsANewCollectionOfTheSameItems -->
The zones are not copied: each item of the new collection is the same object as in the first. Sorting the new collection leaves the first one in its order.
<!-- /test -->

### Exists
{: .no_toc }

Returns **True** when the collection has a zone at an index, or a zone with an identifier.

Syntax: *zones*.**Exists**( *IndexOrID* )

*IndexOrID*
: *required* A number or a **String**, as for [**Item**](#item).

<!-- test: CollectionTests.Exists_ByIndexAndByID -->
The method returns **False** where **Item** raises an error.
<!-- /test -->

### FindItem
{: .no_toc }

Returns the first zone whose identifier, one of whose names, or one of whose places is a text or begins with it. Returns **Nothing** when no zone matches.

Syntax: *zones*.**FindItem**( *Find* )

*Find*
: *required* A **String**: an identifier, a [**StandardName**](ITimeZoneInfo#standardname) or [**DaylightName**](ITimeZoneInfo#daylightname), the [**Locations**](ITimeZoneInfo#locations) or one place of them, or the beginning of any of these. Case does not matter.

<!-- test: CollectionTests.FindItem_ByIDNameOrLocation -->
The zones are tried in the order of their indexes, and the first that matches is returned.
<!-- /test -->

So after [**SortByBaseUTCOffset**](#sortbybaseutcoffset), a text that several zones begin with can find another zone. The names and places are in the language of Windows: on Windows in German, `"Paris"` finds the zone of Paris, but `"Copenhagen"` does not, since the place is named `Kopenhagen` there.

<!-- test: CollectionTests.FindItem_EndingInAnAsterisk -->
> [!NOTE] 1.0.1.2
> A *Find* that ends in `*` finds nothing: `FindItem("Romance*")` returns **Nothing**. A *Find* without the asterisk already matches the beginning of a name, so leave it out: `FindItem("Romance")` returns `Romance Standard Time`.

### IDs
{: .no_toc }

Returns an array of **String** that holds the identifier of each zone, in the order of their indexes.

Syntax: *zones*.**IDs**( )

<!-- test: CollectionTests.ArraysAndCollections_HoldEveryItemInOrder, CollectionTests.NewTimeZoneInfos_IsEmpty -->
The array's lower bound is 1. For an empty collection the method returns an array that is not dimensioned, which [**IsArrayInitialized**](../../../Modules/Information/IsArrayInitialized) tells apart. [**Items**](#items) returns the same for the zones.
<!-- /test -->

### IDsCollection
{: .no_toc }

Returns a new [**Collection**](../../../Modules/Collection/) that holds the identifier of each zone, in the order of their indexes, without keys.

Syntax: *zones*.**IDsCollection**( )

### IDsEnum
{: .no_toc }

Returns an enumerator of the identifiers of the zones, for **For Each**.

Syntax: **For Each** *id* **In** *zones*.**IDsEnum**( )

<!-- test: CollectionTests.IDsEnumAndItemsEnum_GoThroughEveryItem, compile ForEachIDsEnum -->
*id* is a **Variant**, which holds each identifier in turn, in the order of the indexes.
<!-- /test -->

### Items
{: .no_toc }

Returns an array of **ITimeZoneInfo** that holds the zones, in the order of their indexes.

Syntax: *zones*.**Items**( )

The array's lower bound is 1, and the method returns an array that is not dimensioned for an empty collection, as [**IDs**](#ids) does.

### ItemsCollection
{: .no_toc }

Returns a new [**Collection**](../../../Modules/Collection/) that holds the zones, in the order of their indexes, without keys.

Syntax: *zones*.**ItemsCollection**( )

### ItemsEnum
{: .no_toc }

Returns an enumerator of the zones, for **For Each**.

Syntax: **For Each** *zone* **In** *zones*.**ItemsEnum**( )

<!-- test: CollectionTests.IDsEnumAndItemsEnum_GoThroughEveryItem, compile ForEachItemsEnum -->
**For Each** over the collection itself gives the same zones.
<!-- /test -->

### SortByBaseUTCOffset
{: .no_toc }

Sorts the zones by their offset from UTC, and returns the collection itself.

Syntax: *zones*.**SortByBaseUTCOffset**( )

<!-- test: CollectionTests.SortByBaseUTCOffset_SortsAndReturnsTheCollection -->
The zones are put in the order of their [**BaseUTCOffset**](ITimeZoneInfo#baseutcoffset), from west to east, and zones with the same offset in the order of their [**Locations**](ITimeZoneInfo#locations), case ignored. Their indexes change; their identifiers still find them. Since the method returns the collection, it can be used where the collection is, as in `For Each tz In TimeZoneInfo.AllTimeZones().SortByBaseUTCOffset()`.
<!-- /test -->

## See Also

- [TimeZoneInfo](TimeZoneInfo) class -- **AllTimeZones** returns a **TimeZoneInfos**
- [ITimeZoneInfo](ITimeZoneInfo) interface -- the zone that each item is
- [TimeZones Package](.) -- the package
