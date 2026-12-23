# CTimerLib --- working notes

The contributed CTimerLib package, documented at `docs/Reference/Contributed/CTimerLib/`. This file
holds what its section decided and what is known about the package beyond its pages; the rules for
every contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

**The timer procedure is machine code that the object allocates.** `Class_Initialize` writes a thunk
to executable memory, and `SetTimer` is given its address. The thunk adds up the elapsed time and
calls the owner's `Timer` through slot 7 of its vtable. The commented assembler is in the author's
repository, in *Assembler Source Code*. Three behaviours the pages state follow from it:

- **The owner is held by its address alone** (`ObjPtr`), with no reference, so a timer can outlive
  its owner. The weak reference is intended, for several reasons (Kr00l, 2026-12-21), so the
  WARNING stays as it is. A built 64-bit exe then ends with 0xC0000005; a 32-bit one went on.
  No case pumps messages with a dead owner, since what happens is undefined: `Create_DoesNotKeepTheOwner` shows
  that the owner ends while the timer runs, and stops the timer.
- **The thunk counts how deep it is in calls to the owner** (1.0.0.5). `Class_Terminate` frees it
  at once only when no call is in progress; otherwise it sets a flag, and the thunk frees itself
  (a tail jump to `VirtualFree`) once the call has returned. Up to 1.0.0.0 `Class_Terminate` freed
  it at once, so releasing the CTimer inside `ITimer_Timer` made the method return to freed memory,
  and a 64-bit exe could end. `Release_InTheTimerMethod_StopsTheTimer` checks the fix.
- **The HRESULT of the call is not read**, so an error in the method is lost in a built exe. The IDE
  stops at the error, so the case is in `exe/`.

The thunk's break-mode guard (`EbMode`) is written only in VB6's IDE
(`#If (VBA6 = 0) And (VBA7 = 0)`, 1.0.0.6), and twinBASIC defines both as 1, so it does nothing in
twinBASIC. That condition is all that 1.0.0.6 changed.

Both classes have `VB_Exposed = False`, and a project that references the package can use them all
the same (BETA 1063).

**`Create` refuses an `Interval` of 0** (1.0.0.5), with error 5, before it checks the owner, so
it can no longer change the owner and key of a timer that is stopped (Kr00l: by intention). A
timer stopped by `Interval = 0` keeps its owner; one stopped by `Terminate` takes a new one.
The errors no longer pass `"CTimer"` as their source.

**1.0.0.6 on BETA 1064** (2026-12-22): every case passes on win32 and win64, so `expect.json`
names none; releasing the CTimer in `ITimer_Timer` still works on win64.
`package-tests.bat CTimerLib` ended with `58 of 58 as documented (win32, win64)`, and
`examples.bat --only "^Reference/Contributed/CTimerLib/"` with
`check_examples: 3 sample(s), 3 compile, 0 finding(s), 7.4s -- clean`.
