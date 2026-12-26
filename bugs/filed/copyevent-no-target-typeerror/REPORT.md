Filed as [twinbasic/twinbasic#2642](https://github.com/twinbasic/twinbasic/issues/2642).

## copyEvent reads the event's target before testing it, so every datasheet request fails and the Data Explorer loads nothing

**Describe the bug**
In BETA 1052 `copyEvent` in `ide/main.js` starts `if (e.target.id === "") e.target.id = "uniqueId" + uniqueId++;`, and only on the next line tests `if (e.target)`. BETA 1045's tested the target first. An add-in event registered as a property callback (`toolWindowElementSetPropertyCallback`) passes its own argument to `copyEvent`, and a datasheet's requests, `onGetInfo` and `onGetRows`, pass an object with no `target`. So each throws *Cannot read properties of undefined (reading 'id')* in the page, the datasheet's load fails with that message, and the add-in's handler is never called. The Data Explorer that ships with the IDE (Sample 27) opens a `.tbdata` file with its toolbar and no rows. It was observed in an IDE started with an `APPDATA` of its own, with a probe add-in (`test/addin/probes/datasheet`) loaded into a copy of the install, and with the shipped Data Explorer.

**To Reproduce**
Steps to reproduce the behavior:
1. An add-in whose tool window holds a `datasheet` element, with `onGetInfo` and `onGetRows` handlers added to its parent with `AddEventListener`.
2. Call the parent's `Ready()` and then the controller's `loadData()`.
3. The load fails at once: `getLastError()` is "Cannot read properties of undefined (reading 'id')", and the add-in's `onGetInfo` is never called.
4. Open a `.tbdata` file in the Data Explorer: it shows its toolbar and no rows.

**Expected behavior**
The request reaches the add-in, as in BETA 1045.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1052

**Additional context**
The fix is the order of the two tests: `if (e.target && e.target.id === "")`. With that one change in the page, `copyEvent` recompiled in place, every test of the datasheet lane passes again, as on BETA 1045 (`bugs/copyevent-no-target-typeerror/fix.js`; the harness applies it to every IDE it starts, as `IDE_FIXES` in `scripts/lib/tb-defaults.mjs`). The line that assigns an id to a target with none came with the `tagName` and `href` fields of BETA 1046.

Severity: high. The Data Explorer, an add-in that ships with the IDE, shows no data, and so does any add-in's datasheet.

<!-- Reproducer: bugs/copyevent-no-target-typeerror/ (mode lane: asserted by `addin-test.bat --only datasheet-copyevent` (test/addin/datasheet-copyevent.test.mjs), the test "Ready and a load: the load fails with a TypeError reading 'id', and onGetInfo never reaches the add-in", which passes on BETA 1052 in an IDE started with this fix left out). No project and no zip: the lane's probe add-in is test/addin/probes/datasheet. docs/Reference/Built-In/tbIDE/Datasheet.md and docs/IDE/AddIns/DataExplorer.md carry a NOTE (BETA 1052) for it; when a fixed build is released, the NOTEs go, the fix leaves IDE_FIXES and the lane file goes. Found 2026-12-04 in the update of the docs to BETA 1052. -->
