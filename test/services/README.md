# Windows service check

What the service pages say about a service that is installed and running, checked on a real
service. The pages are:

- `docs/Tutorials/Services/First-Service.md` and `docs/Tutorials/Services/Debugging.md`
- `docs/Tutorials/Samples/Windows-Service-Simple.md` (Sample 21)
- `docs/Tutorials/Samples/Windows-Service-Complex.md` (Sample 22)

Installing a service needs administrator rights, so the check is in two parts. `build.mjs` runs
unelevated: it builds the programs and runs the checks that need no rights. `run.mjs` runs from a
command prompt started as administrator: it installs the services, starts, pauses, stops and
removes them, talks to Sample 22's services over their named pipes, and reads the Application and
System event logs. It is outside every gate and CI, and is run by hand after a new BETA, or after a
change to one of the pages or to the samples.

## Running it

```sh
node test/services/build.mjs        # unelevated: about four minutes
```

Then, in a command prompt started with **Run as administrator**, in this repository's folder:

```sh
node test\services\run.mjs          # elevated: about two minutes
```

Both take `--dir <folder>` (default `%TEMP%\tb-services-check`); give `run.mjs` the folder that
`build.mjs` printed if the elevated prompt runs as another user, whose `%TEMP%` differs. Each prints
one line per check, `PASS`, `FAIL` or `INFO`, with what it saw, and writes the checks to
`unelevated.json` and `report.json` in that folder. An `INFO` line is an observation that a page
reports, such as what the Service Control Manager writes to the System log; read it against the
page.

## What it installs, and what it leaves

`run.mjs` installs `tbFirstService`, `TBSERVICE000`, `TBSERVICE001`, `TBSERVICE002` and
`tbErrorProbe`, and Sample 22 registers the event-log sources `TBSERVICE001` and `TBSERVICE002`
under `HKLM\SYSTEM\CurrentControlSet\Services\EventLog\Application`. It refuses to start if any of
them exists already, so that it removes nothing that it did not make. When it ends, by success,
failure or Ctrl+C, it stops and deletes every one of those services and deletes both keys, and its
last check says whether anything is left. The entries that the services wrote to the Application
and System logs stay.

## The programs

`build.mjs` builds them with `tbbuild --build`, from the newest twinBASIC on the Desktop (or
`--ide`):

| Program | Made from |
|---|---|
| `FirstService_win32.exe` | the fences of `First-Service.md` marked `projname=first-service`, as the page has them |
| `Sample21_win32.exe` | the IDE's Sample 21, with `src/sample21/Startup.twin` in place of its own: `-install` and `-uninstall` switches instead of its message box |
| `Sample22_win32.exe` | the IDE's Sample 22, with `src/sample22/Startup.twin`: `-install` and `-uninstall` run what the form's buttons run |
| `ErrorProbe_win32.exe` | `src/error-probe/`: a service whose `EntryPoint` raises an error that nothing handles |

`src/ide-probe/` is a `[RunAfterBuild]` module that `build.mjs` runs with `tbrun` beside the
tutorial's files: the tutorial's work in the IDE, and the errors of **ReportStatus** and
**RunServiceDispatcher** outside a service.

Every program is started through `launchOnDesktop`, on a private desktop, and each message box it
opens is recorded and closed: a failure of the kit's own switches shows its error that way.

The requests that `run.mjs` sends to Sample 22's pipes are the bytes of a twinBASIC
**PropertyBag** holding `CommandID` (and `Data`), written out in `run.mjs`. A reply is read as
UTF-16 text, which is how a **PropertyBag** keeps its names and strings.
