/*
 * A user-mode stand-in for fltmgr.sys, the Filter Manager, for tbKMode's exe cases: a DLL that
 * tbrun copies into the test exe's folder as fltmgr.sys (../prepare.mjs), where the loader finds it
 * for the package's `Lib "Fltmgr.sys"` Declares, which the exe imports. It is never a driver and
 * starts nothing: each routine only records its arguments, which the cases read back through the
 * FakeFltMgr_ functions, and returns a value the cases know. It writes through none of the
 * pointers it is given, so that a Declare that passes a value where the routine takes a pointer
 * fails its case rather than the exe. A routine the exe imports that it does not export stops the
 * exe from starting, so a new case that calls one adds it here and to fltmgr.def.
 *
 * The Filter Manager's routines are __stdcall (FLTAPI) in an x86 build; an x64 build has one
 * convention. Its exports are named in fltmgr.def, so that an x86 build exports them undecorated.
 */
#include <windows.h>

static const char *lastCall = "";
static ULONG_PTR lastArgs[6];

static void record6(const char *name, ULONG_PTR a, ULONG_PTR b, ULONG_PTR c, ULONG_PTR d, ULONG_PTR e,
                    ULONG_PTR f) {
  lastCall = name;
  lastArgs[0] = a;
  lastArgs[1] = b;
  lastArgs[2] = c;
  lastArgs[3] = d;
  lastArgs[4] = e;
  lastArgs[5] = f;
}

/* fltKernel.h: FltEnumerateVolumeInformation(PFLT_FILTER Filter, ULONG Index,
   FILTER_VOLUME_INFORMATION_CLASS InformationClass, PVOID Buffer, ULONG BufferSize,
   PULONG BytesReturned). */
LONG __stdcall FltEnumerateVolumeInformation(void *filter, ULONG index, LONG informationClass, void *buffer,
                                             ULONG bufferSize, ULONG *bytesReturned) {
  record6("FltEnumerateVolumeInformation", (ULONG_PTR)filter, index, (ULONG_PTR)informationClass,
          (ULONG_PTR)buffer, bufferSize, (ULONG_PTR)bytesReturned);
  return 0x1234;
}

/* --- for the cases --- */

LONG __stdcall FakeFltMgr_IsFake(void) { return 1; }

const char *__stdcall FakeFltMgr_LastCall(void) { return lastCall; }

ULONG_PTR __stdcall FakeFltMgr_LastArg(LONG i) { return i >= 0 && i < 6 ? lastArgs[i] : 0; }

void __stdcall FakeFltMgr_ResetCall(void) { record6("", 0, 0, 0, 0, 0, 0); }
