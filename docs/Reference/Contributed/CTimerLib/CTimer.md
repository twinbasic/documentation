---
title: CTimer
parent: CTimerLib Package
permalink: /tB/Packages/Contributed/CTimerLib/CTimer
has_toc: false
---

# CTimer class
{: .no_toc }

A **CTimer** is a timer that calls the [**Timer**](ITimer#timer) method of its owner at a repeating interval. The owner is an object that implements the [**ITimer**](ITimer) interface. The timer is a Windows timer made with `SetTimer`, and needs no form or window.

To start a timer, set [**Interval**](#interval) and call [**Create**](#create) with the owner. In the sample, the owner prints 4 to 0 on five successive calls and then stops the timer.

```tb check_build slot=file
Class Countdown
    Implements ITimer

    Private mTimer As CTimer
    Private mLeft As Long

    Public Sub Start()
        mLeft = 5
        Set mTimer = New CTimer
        mTimer.Interval = 1000
        mTimer.Create Me
    End Sub

    Private Sub ITimer_Timer(ByVal Key As String, ByVal ElapsedTime As Currency)
        mLeft = mLeft - 1
        Debug.Print mLeft
        If mLeft = 0 Then mTimer.Terminate
    End Sub
End Class
```

* TOC
{:toc}

## Calls to the owner

<!-- test: DeliveryTests.Timer_NoMessagePump_IsNotCalled, DeliveryTests.Timer_BlockedPump_IsCalledOnce -->
The calls come through the message pump of the thread that started the timer. While that thread is busy and does not run its message pump, the owner is not called. When the pump resumes, the owner is called once, not once for each interval that was missed.
<!-- /test -->

<!-- test: DeliveryTests.Timer_ShortInterval_RaisedToTenMilliseconds -->
> [!NOTE] timeless
> The Win32 `SetTimer` function raises an interval below 10 ms to 10 ms, and delivers its timer messages at the resolution of the system clock, typically 15--16 ms on standard Windows configurations. A short interval therefore does not give sub-15 ms accuracy.

<!-- test: DeliveryTests.Create_DoesNotKeepTheOwner -->
> [!WARNING] 1.0.0.6
> A **CTimer** does not keep its owner alive. If the owner ends while the timer runs, the timer goes on and calls an object that no longer exists, which can end the program with an access violation. Keep the **CTimer** in a variable of the owner, so that the two end together, or call [**Terminate**](#terminate) before the owner is released.

## Releasing a timer

<!-- test: DeliveryTests.Release_StopsTheTimer -->
A timer stops when the last reference to its **CTimer** is released.
<!-- /test -->

<!-- test: DeliveryTests.Release_InTheTimerMethod_StopsTheTimer -->
The **Timer** method can release the **CTimer** that is calling it: it can set the last reference to the **CTimer** to **Nothing**, or release the last reference to the owner that holds it. The timer stops, and the **CTimer** frees its timer procedure after the method has returned.
<!-- /test -->

## Properties

### ElapsedTime
{: .no_toc }

The number of milliseconds from the start of the timer to its last call of the owner. **Currency**. Read-only.

<!-- test: CreateTests.NewTimer_Defaults, ElapsedTimeTests.Timer_FirstCall_PassesTimeSinceStart, ElapsedTimeTests.ElapsedTime_IsThatOfTheLastCall -->
The value is the one that the last call passed to the **Timer** method. It is `0` before the first call, and does not include the time since the last call.
<!-- /test -->

<!-- test: ElapsedTimeTests.ElapsedTime_KeptAfterTheTimerStops, ElapsedTimeTests.Interval_Set_RestartsElapsedTime -->
The value is kept after the timer stops, and is set back to `0` when the timer starts again.
<!-- /test -->

The count continues past the 49.7 days after which the Windows tick count starts again from zero.

Syntax: *object*.**ElapsedTime**

### ID
{: .no_toc }

The identifier that Windows gave the timer. **LongPtr**. Read-only. Default member.

<!-- test: CreateTests.NewTimer_Defaults, CreateTests.Create_AfterInterval_StartsAndReturnsTrue, CreateTests.Terminate_StopsTheTimer, CreateTests.ID_IsTheDefaultMember -->
The value is `0` while the timer is not running, so `ID <> 0` tells whether it runs.
<!-- /test -->

Syntax: *object*.**ID**

### Interval
{: .no_toc }

The number of milliseconds between calls to the owner. **Long**. Default: `0`.

<!-- test: CreateTests.Create_IntervalZero_Raises5, CreateTests.Interval_Zero_StopsAndKeepsTheOwner, CreateTests.Create_AfterIntervalZero_Raises5AndKeepsTheOwner, CreateTests.Terminate_ForgetsTheOwner, ElapsedTimeTests.Interval_Set_RestartsElapsedTime -->
Once the timer has an owner, setting **Interval** to a value above `0` starts the timer, or restarts it when it is running. Setting it to `0` stops the timer. The timer keeps its owner, so a later value above `0` starts it again. Before **Create** and after **Terminate** the timer has no owner, and setting **Interval** only stores the value.
<!-- /test -->

Syntax: *object*.**Interval** [ = *milliseconds* ]

<!-- test: CreateTests.Interval_Negative_Raises380 -->
*milliseconds*
: A **Long**, `0` or more. A negative value raises run-time error 380 (Invalid property value), and **Interval** keeps its value.
<!-- /test -->

### Key
{: .no_toc }

The key that was passed to [**Create**](#create). **String**. Read-only.

<!-- test: CreateTests.NewTimer_Defaults, CreateTests.Terminate_StopsTheTimer, CreateTests.Create_AfterTerminate_ReplacesOwnerAndKey -->
The value is kept after the timer stops, until the next call to **Create**.
<!-- /test -->

Syntax: *object*.**Key**

## Methods

### Create
{: .no_toc }

Gives the timer its owner and key, and starts it. Set [**Interval**](#interval) to a value above `0` first.

Syntax: *object*.**Create(** *Owner* [, *Key* ] **)** **As Boolean**

*Owner*
: *required* The object to call, which implements [**ITimer**](ITimer).

*Key*
: *optional* A **String** that the timer passes with every call. Default: an empty string.

<!-- test: CreateTests.Create_AfterInterval_StartsAndReturnsTrue, CreateTests.Create_AfterTerminate_ReplacesOwnerAndKey -->
The method returns **True** when the timer is running, and **False** when Windows could not create the timer. After [**Terminate**](#terminate), another call to **Create** gives the timer a new owner and key.
<!-- /test -->

<!-- test: CreateTests.Create_WhileRunning_Raises5, CreateTests.Create_IntervalZero_Raises5, CreateTests.Create_AfterIntervalZero_Raises5AndKeepsTheOwner, CreateTests.Create_OwnerIsNothing_Raises380 -->
Calling **Create** while the timer is running raises run-time error 5, with the text *Timer already created*. Calling it while **Interval** is `0` raises run-time error 5, with the text *Interval must be greater than zero*. This includes a timer that was stopped by setting **Interval** to `0`: it keeps its owner and key, and starts again with them when **Interval** is set above `0`. Passing **Nothing** as *Owner* raises run-time error 380, with the text *Required argument is missing*. When more than one of these applies, the error is the first one in this list. A refused call changes neither the owner nor the key.
<!-- /test -->

### Terminate
{: .no_toc }

Stops the timer and removes its owner. The method returns **True**.

Syntax: *object*.**Terminate()** **As Boolean**

<!-- test: CreateTests.Terminate_StopsTheTimer, CreateTests.Terminate_ForgetsTheOwner, DeliveryTests.Timer_TerminateInTheMethod_StopsTheTimer -->
**Interval**, **Key** and **ElapsedTime** keep their values. To start the timer again, call [**Create**](#create). **Terminate** can be called inside the **Timer** method.
<!-- /test -->

<!-- test: CreateTests.Terminate_NotRunning_Raises5 -->
Calling **Terminate** while the timer is not running raises run-time error 5, also when the timer was stopped by setting **Interval** to `0`.
<!-- /test -->

## See Also

- [ITimer](ITimer) interface
- [TwinTimer](../TwinTimerLib/TwinTimer/) class -- a timer by the same author that raises an event
