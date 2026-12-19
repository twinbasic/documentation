# CTimerLib --- working notes

The contributed CTimerLib package, documented at `docs/Reference/Contributed/CTimerLib/`. This file
holds what its section decided and what is known about the package beyond its pages; the rules for
every contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

**The timer procedure is machine code that the object allocates.** `Class_Initialize` writes a thunk
to executable memory, and `SetTimer` is given its address. The thunk adds up the elapsed time and
calls the owner's `Timer` through slot 7 of its vtable. The commented assembler is in the author's
repository, in *Assembler Source Code*. Three behaviours the pages state follow from it:

- **The owner is held by its address alone** (`ObjPtr`), with no reference, so a timer can outlive
  its owner. A built 64-bit exe then ends with 0xC0000005; a 32-bit one went on. No case pumps
  messages with a dead owner, since what happens is undefined: `Create_DoesNotKeepTheOwner` shows
  that the owner ends while the timer runs, and stops the timer.
- **`Class_Terminate` frees the thunk**, so releasing the CTimer inside `ITimer_Timer` makes the
  method return to freed memory. The access violation happens every time, in 32-bit and 64-bit
  builds (counted with a vectored exception handler). Windows often discards an exception of a timer
  procedure, and the program goes on: a 64-bit exe ended when the release came in the second call
  and went on when it came in the first. The case releases in the second, so it is the one defect in
  `expect.json`, on win64 only. A fix would free the thunk only once the call has returned.
- **The HRESULT of the call is not read**, so an error in the method is lost in a built exe. The IDE
  stops at the error, so the case is in `exe/`.

The thunk's break-mode guard (`EbMode`) is written only in VB6's IDE (`#If VBA7 = 0`), so it does
nothing in twinBASIC.

Both classes have `VB_Exposed = False`, and a project that references the package can use them all
the same (BETA 1063).

The section is under Contributed, not Experimental: the defect has a way round that the page gives
(call `Terminate`, release later), as tsJson's do.
