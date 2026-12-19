---
title: CTimerLib Package
parent: Contributed Packages
has_toc: false
indexed_from: 1.0.0.0
permalink: /tB/Packages/Contributed/CTimerLib/
---

# CTimerLib Package
{: .no_toc }

**Author:** Krool. **Version:** 1.0.0.0. **On GitHub:** [Kr00l/CTimer](https://github.com/Kr00l/CTimer), in the folder *twinBASIC Package/CTimerLib*.

The **CTimerLib** contributed package provides a timer class, **CTimer**, that needs no form. Instead of raising an event, a **CTimer** calls a method of the object that owns it, through the **ITimer** interface.

One object can own any number of timers. Each timer has a key, a **String** that it passes with every call, so that one method serves them all.

```tb check_build slot=file
Class Poller
    Implements ITimer

    Private mFast As CTimer
    Private mSlow As CTimer

    Private Sub Class_Initialize()
        Set mFast = New CTimer
        mFast.Interval = 250
        mFast.Create Me, "fast"

        Set mSlow = New CTimer
        mSlow.Interval = 5000
        mSlow.Create Me, "slow"
    End Sub

    Private Sub ITimer_Timer(ByVal Key As String, ByVal ElapsedTime As Currency)
        Debug.Print Key & ": " & ElapsedTime & " ms"
    End Sub
End Class
```

When the last reference to a **Poller** is released, its two timers are released with it, and they stop.

## Classes and interfaces

- [CTimer](CTimer) -- a timer that calls a method of its owner at a repeating interval
- [ITimer](ITimer) -- the interface that the owner of a **CTimer** implements

## See Also

- [TwinTimerLib](../TwinTimerLib/) package -- a timer class by the same author that raises an event
- [cTimer](../TBMANLIB/cTimer) class -- the timer class of the TBMANLIB package
- [Implements](../../../Core/Implements) statement

## Test cases

The notes and warnings of this section are checked by the test cases in [CTimerLib-tests.twinproj](CTimerLib-tests.twinproj), a twinBASIC project. It uses CTimerLib as a [linked package](../../../../Features/Packages/Linked#manual-management): put the package's `.twinpack` in `%APPDATA%\twinBASIC\packages`, then run the project, and each case prints whether it passes.
