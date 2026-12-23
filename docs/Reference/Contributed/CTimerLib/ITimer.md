---
title: ITimer
parent: CTimerLib Package
permalink: /tB/Packages/Contributed/CTimerLib/ITimer
has_toc: false
---

# ITimer interface
{: .no_toc }

The interface that the owner of a [**CTimer**](CTimer) implements. The timer calls its one method, **Timer**, each time the interval elapses.

A class or a form implements the interface with an [**Implements**](../../../Core/Implements) statement and the procedure `ITimer_Timer`, and passes itself to [**Create**](CTimer#create).

```tb check_build slot=class
Implements ITimer

Private mClock As CTimer

Private Sub Form_Load()
    Set mClock = New CTimer
    mClock.Interval = 1000
    mClock.Create Me, "clock"
End Sub

Private Sub Form_Unload(Cancel As Integer)
    Set mClock = Nothing
End Sub

Private Sub ITimer_Timer(ByVal Key As String, ByVal ElapsedTime As Currency)
    Label1.Caption = "Open for " & CLng(ElapsedTime / 1000) & " s"
End Sub
```

## Methods

### Timer
{: .no_toc }

Called by a **CTimer** each time its interval elapses.

Syntax: **Private Sub ITimer_Timer**( **ByVal** *Key* **As String**, **ByVal** *ElapsedTime* **As Currency** )

<!-- test: CreateTests.Key_TellsTheTimersOfOneOwnerApart, CreateTests.Key_ChangedInTheTimerMethod_DoesNotChangeTheTimer -->
*Key*
: The **String** that was passed to [**Create**](CTimer#create), which tells the timers of one owner apart. It is an empty string for a timer created without a key. Assigning to *Key* does not change the key of the timer.
<!-- /test -->

<!-- test: ElapsedTimeTests.Timer_FirstCall_PassesTimeSinceStart, ElapsedTimeTests.Timer_ElapsedTime_IsCumulative -->
*ElapsedTime*
: A **Currency** giving the number of milliseconds since the timer started, always a whole number. It is the total since the start, not the length of the last interval. The first call comes one interval after the start and passes the length of that interval.
<!-- /test -->

<!-- test: DeliveryTests.Timer_TerminateInTheMethod_StopsTheTimer, DeliveryTests.Timer_IntervalInTheMethod_RestartsTheTimer, DeliveryTests.Release_InTheTimerMethod_StopsTheTimer -->
The method can stop its own timer with [**Terminate**](CTimer#terminate), restart it by setting [**Interval**](CTimer#interval), or release it ([Releasing a timer](CTimer#releasing-a-timer)).
<!-- /test -->

<!-- test: ErrorTests.Timer_ErrorInTheMethod_IsDiscarded -->
> [!NOTE] 1.0.0.6
> In a built program, a run-time error that the **Timer** method does not handle is discarded. The method ends at the error, nothing is reported, and the timer goes on to its next call. In the IDE, the program stops at the error. Handle errors inside the method to learn of them in a built program.

## See Also

- [CTimer](CTimer) class
- [Implements](../../../Core/Implements) statement
