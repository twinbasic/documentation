---
title: TwinTimer
parent: TwinTimerLib Package
permalink: /tB/Packages/Contributed/TwinTimerLib/TwinTimer/
has_toc: false
---

# TwinTimer class
{: .no_toc }

A timer class that fires a **Timer** event at a repeating interval and reports the total elapsed time in milliseconds since the timer started.

**TwinTimer** uses the Win32 `SetTimer` / `KillTimer` API directly and is not tied to any form or control. It can be instantiated in any module---standard modules, class modules, and form code alike---and the **Timer** event is raised on the thread that created the timer, through that thread's Windows message pump, so no cross-thread marshalling is needed.

A new **TwinTimer** is enabled and has an interval of `0`, so it starts when [**Interval**](Interval) is set to a positive value. Each [**Timer**](Timer) event passes the time since the start, which [**ElapsedTime**](ElapsedTime) also returns.

This example creates a countdown that stops itself 10 seconds after it starts.

```tb check_build
Private WithEvents Countdown As TwinTimer

Private Sub Form_Load()
    Set Countdown = New TwinTimer
    Countdown.Interval = 500   ' check every 500 ms
End Sub

Private Sub Countdown_Timer(ByVal ElapsedTime As LongLong)
    Dim SecondsLeft As Long
    SecondsLeft = 10 - CLng(ElapsedTime \ 1000)
    If SecondsLeft <= 0 Then
        Countdown.Enabled = False
        Label1.Caption = "Done."
    Else
        Label1.Caption = "Stopping in " & SecondsLeft & " second(s)..."
    End If
End Sub
```

* TOC
{:toc}

## Properties

Each member has a page of its own.

- [ElapsedTime](ElapsedTime) -- returns the elapsed time in milliseconds, from the start of the timer to its last **Timer** event
- [Enabled](Enabled) -- returns or sets whether the timer fires **Timer** events; the default member
- [Interval](Interval) -- returns or sets the number of milliseconds between successive **Timer** events

## Events

- [Timer](Timer) -- occurs each time the interval elapses, and passes the total elapsed time in milliseconds

## See Also

- [TwinTimerLib](../) package -- overview and installation
- [CTimerLib](../../CTimerLib/) package -- a timer class by the same author that calls a method of its owner
