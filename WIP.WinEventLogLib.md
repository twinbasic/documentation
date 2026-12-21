# WinEventLogLib Package — Working Notes

See [WIP.md](WIP.md) for the cross-package maintenance guide. Sister packages: [WinServicesLib](WIP.WinServicesLib.md), [WinNamedPipesLib](WIP.WinNamedPipesLib.md). The pages are under `docs/Reference/Built-In/WinEventLogLib/`.

Public surface: the generic class `EventLog(Of T1, T2)` (`T1` the event-ID enum, `T2` the category enum; members `New(LogName)`, `LogSuccess`, `LogFailure`, `Register`) and the module `EventLogHelperPublic` with `RegisterEventLogInternal`. **Not documented**: `EventLogTypeConstants` (a `Public Enum` inside a `Private Module`, so not public), `EventLogHelperPrivate` in `Helper.twin` (*intended-private* despite its `Public` modifier; only `EventLog.LogArray` uses it), and the Win32 wrappers in `APIs.twin`. `EventLog` is `[COMCreatable(False)]`, with a `[ClassId]` ending `EAEAEAEAEAEA`, the magic bytes that trigger special compiler handling for generic classes; its `[Description]` is the page intro.

## Rules for the pages

**Gaps and quirks the docs state** (from a static read of the source): the five-valued `EventLogTypeConstants` (`Success`, `Warning`, `Error`, `AuditSuccess`, `AuditFailure`) is not public and the class exposes only Information and Error events, so Warning and Audit events are unreachable; the message-resource and elevation points below.

- **`LogSuccess` writes an Information event (`EVENTLOG_SUCCESS = 0`), `LogFailure` an Error event.** "Success" is the Win32 constant's literal name, not the audit-success category; both entries say so. Warning and audit events are not reachable (the five-valued `EventLogTypeConstants` is not public).
- **`LogName`** is a leaf name (registered under `Application\<name>`) or a full path (`System\MyService`). `RegisterEventLogInternal` prepends `Application\` when there is no backslash, writes `EventMessageFile` and `CategoryMessageFile` (both `App.ModulePath`) and `CategoryCount` under `HKLM\SYSTEM\CurrentControlSet\Services\EventLog\<path>`, and raises error 5 ("Failed to register event log source") if the open fails. `Register()` passes `GetDeclaredMaxEnumValue(Of T2)` as the count.
- **`Register()` requires elevation.** Normal use: call it once from an elevated installer, then log without elevation.
- **Message resources**: the registry points Windows at the running EXE, which therefore needs a message-table resource keyed by the `T1` and `T2` values. The `.twin` source does not make it; the compiler's handling of the magic-byte `ClassId` does. **Describe what Windows expects, and make no strong claim about how the compiler delivers it.**
- **A class can `Implements EventLog(Of T1, T2) Via …` only once.** A service needing several message tables holds several `EventLog` instances as named fields (no `Via`), and calls read `MyEventLog.LogSuccess(…)`; the index says so.

## The recommended pattern, and the message table

The index shows composition-delegation as the pattern for service classes (the `EventLog` page links to it):

```tb
Class TBSERVICE001
    Implements ITbService
    Implements EventLog(Of MESSAGETABLE.EVENTS, MESSAGETABLE.CATEGORIES) Via _
        EventLog = New EventLog(Of MESSAGETABLE.EVENTS, MESSAGETABLE.CATEGORIES)("Application\" & CurrentComponentName)
    …
    LogSuccess(service_started, status_changed, CurrentComponentName)   ' surfaces directly
End Class
```

`Implements <Class> Via <field> = <expr>` is composition-delegation ([Inheritance](docs/Features/Language/Inheritance.md)); the constructor expression runs once, at the delegating class's first instantiation; the type arguments must match at the `Implements` declaration and the constructor (the compiler enforces it); `LogPath` is typically `"Application\" & CurrentComponentName`, `CurrentComponentName` is compile-time, so the log path tracks renames. Calls are unqualified.

`T1` / `T2` are populated at compile time from a JSON resource:

```tb
Module MESSAGETABLE
    [PopulateFrom("json", "/Resources/MESSAGETABLE/Strings.json", "events", "name", "id")]
    Enum EVENTS
    End Enum

    [PopulateFrom("json", "/Resources/MESSAGETABLE/Strings.json", "categories", "name", "id")]
    Enum CATEGORIES
    End Enum
End Module
```

with `Strings.json` holding `"events": [{ "id": -1073610751, "name": "service_started", "LCID_0000": "%1 service started" }, …]` and `"categories": [{ "id": 1, "name": "status_changed", "LCID_0000": "Status Changed" }]`. The same JSON feeds the compiler's message-table resource; `%1`, `%2` are filled from `AdditionalStrings`; `CategoryCount` is the highest category `id`. The index's *Message resources* section has this with a cross-reference to `[PopulateFrom]` ([Attributes](docs/Reference/Attributes.md)). The negative event IDs are the standard Win32 encoding (severity in the high bits): the docs point to Microsoft's "Event Identifiers" reference rather than unpack it.
