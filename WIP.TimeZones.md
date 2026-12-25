# TimeZones --- what its section decided

The section at `docs/Reference/Contributed/TimeZones/` documents version 1.0.1.2, the first one
published (24 December 2026). The rules for every contributed section are in
[WIP.Contributed.md](WIP.Contributed.md#rules).

- **Author line.** TWINSERV lists the publisher `MDragon`; the package's README and LICENCE name
  Mario Anthes as the copyright holder, so the line says "Mario Anthes, published on TWINSERV by
  MDragon", as VBA_JSON's does. No GitHub repository holds the package: GitHub's `MarioAnthes`
  has no public repository, and its `mdragon` is someone else (Matt Dragon). Look again at the
  next version.
- **Pages.** One page per public type: `TimeZoneInfo` (the predeclared instance's four methods),
  `ITimeZoneInfo` (every member of a zone) and `TimeZoneInfos` (the collection). `DateAndTime`,
  `Registry` and `Throw` are private and in `exclude_from_docs`; `Throw` declares a Public enum,
  `StdErrorCode`, and `DateAndTime` a Public constant, `ZeroDateTime`, that no project can name
  (compile cases `StdErrorCode` and `ZeroDateTime`). The package's own descriptions say
  `ZeroDateTime`; the pages say the **Date** 0.
- **Contributed, not Experimental.** Its defects each have a WARNING or NOTE with a way round
  them, as tsJson's do (WIP.Contributed.md). The conversions, the daylight saving rules (the
  registry's dynamic rules too) and the collection work. The silent wrong results are a
  `FormatISODate` offset in whole hours, a `FormatISODate` 59 seconds early at 500 ms or more, and
  a minute (two through `ConvertTime`) at less than half a second before a whole minute.
- **Errors.** Every error whose description comes from the package's string resources arrives as
  -2147467259 with an empty Source, in the IDE and in an exe: `LoadResString` does not reach the
  package's resources (a lead in [WIP.BugHunt.md](WIP.BugHunt.md), section TimeZones). The pages
  give the numbers the package means (5, 51, 76, 91), and one NOTE, under Errors on the landing
  page, labelled with the version and BETA 1064, says what arrives. The cases check the numbers
  the package means.
- **Test machine.** The cases name fixed zones (`W. Europe Standard Time`, `Pacific Standard
  Time`, `AUS Eastern Standard Time`, `India Standard Time` and others) and compare the names with
  the registry, so they pass in any language of Windows and in any local zone. `FindItem`'s case
  takes a place from the zone's own `Locations`, for the same reason.
- **Not checked**: the names in another language of Windows (the German example on TimeZoneInfos
  comes from the package's own comments), and `LocalTimeZone` with Windows' automatic daylight
  saving time turned off.
