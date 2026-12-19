---
title: ElapsedTime
parent: TwinTimer
permalink: /tB/Packages/Contributed/TwinTimerLib/TwinTimer/ElapsedTime
has_toc: false
---
# ElapsedTime
{: .no_toc }

Returns the elapsed time in milliseconds, from the start of the timer to its last **Timer** event. Read-only.

Syntax: *object*.**ElapsedTime**

*object*
: *required* An object expression that evaluates to a **TwinTimer** object.

<!-- test: ElapsedTimeTests.ElapsedTime_DefaultsToZero, ElapsedTimeTests.ElapsedTime_IsThatOfTheLastEvent -->
The property returns a **LongLong**: the value that the last [**Timer**](Timer) event passed in its *ElapsedTime* argument. Before the first event it returns `0`.
<!-- /test -->

## Remarks

<!-- test: ElapsedTimeTests.ElapsedTime_IsThatOfTheLastEvent -->
The value changes only when a **Timer** event is raised. Between two events it does not include the time since the last one.
<!-- /test -->

<!-- test: ElapsedTimeTests.ElapsedTime_KeptAfterTheTimerStops, ElapsedTimeTests.ElapsedTime_ResetsWhenTheTimerRestarts -->
The value is kept after the timer stops, whether [**Enabled**](Enabled) is set to **False** or [**Interval**](Interval) is set to `0`. It is set back to `0` when the timer starts again, which any assignment to **Enabled** or **Interval** causes while **Enabled** is **True** and **Interval** is greater than `0`.
<!-- /test -->

### Example

This example stops a **TwinTimer** with a button and shows how long it ran, up to its last event.

```tb check_build
Private WithEvents tmr As TwinTimer

Private Sub Form_Load()
    Set tmr = New TwinTimer
    tmr.Interval = 100
End Sub

Private Sub Command1_Click()
    tmr.Enabled = False
    Label1.Caption = "Stopped after " & tmr.ElapsedTime & " ms"
End Sub
```

### See Also

- [Timer](Timer) event
- [Enabled](Enabled) property
- [Interval](Interval) property
