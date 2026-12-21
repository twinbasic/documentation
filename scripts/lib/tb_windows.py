"""The Win32 calls Node cannot make without a native addon: programs on private desktops, and their windows.

tb-ide.mjs alone runs it, in three ways. Python's standard library is all it needs.

  tb_windows.py syscolors [1]   the session's system colours that differ from the profile's saved
                                ones, and with 1 the saved ones set again (sessionColors; below, at
                                syscolors)

  tb_windows.py launch <JSON>   starts one program on a private desktop, for launchOnDesktop; below,
                                at launch()
  tb_windows.py                 answers requests about the windows of private desktops, until its
                                standard input ends (desktopWindows, captureWindow,
                                postWindowMessage, redrawWindow, activateWindow and
                                windowThreadState): one for each Node process that asks,
                                staying, since a start costs more than the work

A request is a line of fields parted by tabs: a number, the desktop, the operation and its
operands. The answer is a line too: the number, "ok" and the result as JSON, or "error" and the
message as a JSON string. Each request has a thread of its own, so a window that does not answer
PrintWindow holds up no other request. The operations:

  list <children>               every top-level window on the desktop, with children 1 the children
                                of each visible one too
  capture <hwnd> <flags> <active> <file>
                                PrintWindow of the window into a PNG file, with active 1 its
                                frame drawn as the active window's (draw_active). Flag 2 is
                                PW_RENDERFULLCONTENT, without which what a WebView2 or any other
                                DirectComposition content draws is left out. The answer gives its
                                size, DPI, visible frame and client area, a layered window's colour
                                key and alpha, the texts of the window and its child windows,
                                for the caller to search for the user name, and where its text
                                caret is (carets_of)
  post <hwnd> <msg> <w> <l>     PostMessage: a key pressed on a desktop that is not on screen
                                reaches no window, so WM_SYSCOMMAND SC_KEYMENU with a letter opens
                                a window's menu, as Alt and the letter do
  redraw <hwnd>                 RedrawWindow: the window and its children draw themselves again, once
                                they have handled the messages posted to them before
  activate <hwnd>               makes the window the active one of its desktop, as a click on it
                                does but for the foreground, which no window of such a desktop can
                                have; the answer says whether its caption is then drawn active
  state <hwnd>                  what the window's thread is doing, for a failure to say: its GUI
                                state (GetGUIThreadInfo: flags, active, focus, capture and menu
                                owner windows), whether the window is enabled and taken for hung,
                                and whether the thread answers a message within 2 s; changes nothing

The desktop is tbbroker's (WIP.Broker.md), which made it and holds it: it is opened by its name
for each request and closed after it, so that this process keeps none alive. A request's calls are
made on its thread put on the desktop, since a thread sees and draws only the windows of its own
desktop, and aware of each monitor's DPI, so that sizes are physical pixels.
"""

import base64
import ctypes
import json
import ntpath
import os
import struct
import sys
import threading
import time
import zlib
from ctypes import POINTER, byref, c_int, c_longlong, c_size_t, c_ssize_t, c_ubyte, c_ulonglong, c_void_p, sizeof
from ctypes.wintypes import BOOL, DWORD, HANDLE, HDC, HWND, INT, LONG, LPARAM, LPCWSTR, LPWSTR, RECT, UINT, WORD, WPARAM

user32 = ctypes.WinDLL("user32", use_last_error=True)
gdi32 = ctypes.WinDLL("gdi32", use_last_error=True)
kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
dwmapi = ctypes.WinDLL("dwmapi")

EnumProc = ctypes.WINFUNCTYPE(BOOL, HWND, LPARAM)


class WINDOWINFO(ctypes.Structure):
    _fields_ = [
        ("cbSize", DWORD), ("rcWindow", RECT), ("rcClient", RECT), ("dwStyle", DWORD), ("dwExStyle", DWORD),
        ("dwWindowStatus", DWORD), ("cxWindowBorders", UINT), ("cyWindowBorders", UINT),
        ("atomWindowType", WORD), ("wCreatorVersion", WORD),
    ]  # fmt: skip


class GUITHREADINFO(ctypes.Structure):
    _fields_ = [
        ("cbSize", DWORD), ("flags", DWORD), ("hwndActive", HWND), ("hwndFocus", HWND), ("hwndCapture", HWND),
        ("hwndMenuOwner", HWND), ("hwndMoveSize", HWND), ("hwndCaret", HWND), ("rcCaret", RECT),
    ]  # fmt: skip


class FLASHWINFO(ctypes.Structure):
    _fields_ = [("cbSize", UINT), ("hwnd", HWND), ("dwFlags", DWORD), ("uCount", UINT), ("dwTimeout", DWORD)]


class SECURITY_ATTRIBUTES(ctypes.Structure):
    _fields_ = [("nLength", DWORD), ("lpSecurityDescriptor", c_void_p), ("bInheritHandle", BOOL)]


class STARTUPINFO(ctypes.Structure):
    _fields_ = [
        ("cb", DWORD), ("lpReserved", LPWSTR), ("lpDesktop", LPWSTR), ("lpTitle", LPWSTR),
        ("dwX", DWORD), ("dwY", DWORD), ("dwXSize", DWORD), ("dwYSize", DWORD),
        ("dwXCountChars", DWORD), ("dwYCountChars", DWORD), ("dwFillAttribute", DWORD), ("dwFlags", DWORD),
        ("wShowWindow", WORD), ("cbReserved2", WORD), ("lpReserved2", c_void_p),
        ("hStdInput", HANDLE), ("hStdOutput", HANDLE), ("hStdError", HANDLE),
    ]  # fmt: skip


class PROCESS_INFORMATION(ctypes.Structure):
    _fields_ = [("hProcess", HANDLE), ("hThread", HANDLE), ("dwProcessId", DWORD), ("dwThreadId", DWORD)]


class JOBOBJECT_EXTENDED_LIMIT_INFORMATION(ctypes.Structure):
    _fields_ = [
        ("PerProcessUserTimeLimit", c_longlong), ("PerJobUserTimeLimit", c_longlong), ("LimitFlags", DWORD),
        ("MinimumWorkingSetSize", c_size_t), ("MaximumWorkingSetSize", c_size_t), ("ActiveProcessLimit", DWORD),
        ("Affinity", c_size_t), ("PriorityClass", DWORD), ("SchedulingClass", DWORD),
        ("IoInfo", c_ulonglong * 6),
        ("ProcessMemoryLimit", c_size_t), ("JobMemoryLimit", c_size_t),
        ("PeakProcessMemoryUsed", c_size_t), ("PeakJobMemoryUsed", c_size_t),
    ]  # fmt: skip


class BITMAPINFOHEADER(ctypes.Structure):
    _fields_ = [
        ("biSize", DWORD), ("biWidth", LONG), ("biHeight", LONG), ("biPlanes", WORD), ("biBitCount", WORD),
        ("biCompression", DWORD), ("biSizeImage", DWORD), ("biXPelsPerMeter", LONG), ("biYPelsPerMeter", LONG),
        ("biClrUsed", DWORD), ("biClrImportant", DWORD),
    ]  # fmt: skip


def declare(dll, name, result, *args):
    f = getattr(dll, name)
    f.restype = result
    f.argtypes = args
    return f


OpenDesktop = declare(user32, "OpenDesktopW", HANDLE, LPCWSTR, DWORD, BOOL, DWORD)
CloseDesktop = declare(user32, "CloseDesktop", BOOL, HANDLE)
SetThreadDesktop = declare(user32, "SetThreadDesktop", BOOL, HANDLE)
SetThreadDpiAwarenessContext = declare(user32, "SetThreadDpiAwarenessContext", c_void_p, c_void_p)
EnumDesktopWindows = declare(user32, "EnumDesktopWindows", BOOL, HANDLE, EnumProc, LPARAM)
EnumChildWindows = declare(user32, "EnumChildWindows", BOOL, HWND, EnumProc, LPARAM)
GetClassName = declare(user32, "GetClassNameW", c_int, HWND, LPWSTR, c_int)
GetWindowText = declare(user32, "GetWindowTextW", c_int, HWND, LPWSTR, c_int)
GetWindowThreadProcessId = declare(user32, "GetWindowThreadProcessId", DWORD, HWND, POINTER(DWORD))
IsWindow = declare(user32, "IsWindow", BOOL, HWND)
IsWindowVisible = declare(user32, "IsWindowVisible", BOOL, HWND)
GetWindowRect = declare(user32, "GetWindowRect", BOOL, HWND, POINTER(RECT))
GetClientRect = declare(user32, "GetClientRect", BOOL, HWND, POINTER(RECT))
MapWindowPoints = declare(user32, "MapWindowPoints", c_int, HWND, HWND, POINTER(RECT), UINT)
GetWindowLong = declare(user32, "GetWindowLongW", LONG, HWND, c_int)
GetWindow = declare(user32, "GetWindow", HWND, HWND, UINT)
GetDpiForWindow = declare(user32, "GetDpiForWindow", UINT, HWND)
GetWindowInfo = declare(user32, "GetWindowInfo", BOOL, HWND, POINTER(WINDOWINFO))
GetGUIThreadInfo = declare(user32, "GetGUIThreadInfo", BOOL, DWORD, POINTER(GUITHREADINFO))
GetWindowDpiAwarenessContext = declare(user32, "GetWindowDpiAwarenessContext", c_void_p, HWND)
IsChild = declare(user32, "IsChild", BOOL, HWND, HWND)
GetLayeredWindowAttributes = declare(
    user32, "GetLayeredWindowAttributes", BOOL, HWND, POINTER(DWORD), POINTER(c_ubyte), POINTER(DWORD)
)
PrintWindow = declare(user32, "PrintWindow", BOOL, HWND, HDC, UINT)
RedrawWindow = declare(user32, "RedrawWindow", BOOL, HWND, c_void_p, HANDLE, UINT)
PostMessage = declare(user32, "PostMessageW", BOOL, HWND, UINT, WPARAM, LPARAM)
IsWindowEnabled = declare(user32, "IsWindowEnabled", BOOL, HWND)
IsHungAppWindow = declare(user32, "IsHungAppWindow", BOOL, HWND)
SendMessageTimeout = declare(
    user32, "SendMessageTimeoutW", c_ssize_t, HWND, UINT, WPARAM, LPARAM, UINT, UINT, c_void_p
)
AttachThreadInput = declare(user32, "AttachThreadInput", BOOL, DWORD, DWORD, BOOL)
BringWindowToTop = declare(user32, "BringWindowToTop", BOOL, HWND)
FlashWindowEx = declare(user32, "FlashWindowEx", BOOL, POINTER(FLASHWINFO))
SetActiveWindow = declare(user32, "SetActiveWindow", HWND, HWND)
SetFocus = declare(user32, "SetFocus", HWND, HWND)
CreateCompatibleDC = declare(gdi32, "CreateCompatibleDC", HDC, HDC)
CreateDIBSection = declare(
    gdi32, "CreateDIBSection", HANDLE, HDC, POINTER(BITMAPINFOHEADER), UINT, POINTER(c_void_p), HANDLE, DWORD
)
SelectObject = declare(gdi32, "SelectObject", HANDLE, HDC, HANDLE)
DeleteObject = declare(gdi32, "DeleteObject", BOOL, HANDLE)
DeleteDC = declare(gdi32, "DeleteDC", BOOL, HDC)
GdiFlush = declare(gdi32, "GdiFlush", BOOL)
DwmGetWindowAttribute = declare(dwmapi, "DwmGetWindowAttribute", LONG, HWND, DWORD, POINTER(RECT), DWORD)
GetCurrentThreadId = declare(kernel32, "GetCurrentThreadId", DWORD)
OpenProcess = declare(kernel32, "OpenProcess", HANDLE, DWORD, BOOL, DWORD)
QueryFullProcessImageName = declare(
    kernel32, "QueryFullProcessImageNameW", BOOL, HANDLE, DWORD, LPWSTR, POINTER(DWORD)
)
CloseHandle = declare(kernel32, "CloseHandle", BOOL, HANDLE)

CreateDesktop = declare(user32, "CreateDesktopW", HANDLE, LPCWSTR, c_void_p, c_void_p, DWORD, DWORD, c_void_p)
GetDlgItem = declare(user32, "GetDlgItem", HWND, HWND, c_int)
CreateProcess = declare(
    kernel32, "CreateProcessW", BOOL, LPCWSTR, LPWSTR, c_void_p, c_void_p, BOOL, DWORD, c_void_p, LPCWSTR,
    POINTER(STARTUPINFO), POINTER(PROCESS_INFORMATION),
)  # fmt: skip
CreateJobObject = declare(kernel32, "CreateJobObjectW", HANDLE, c_void_p, LPCWSTR)
SetInformationJobObject = declare(
    kernel32, "SetInformationJobObject", BOOL, HANDLE, c_int, POINTER(JOBOBJECT_EXTENDED_LIMIT_INFORMATION), DWORD
)
AssignProcessToJobObject = declare(kernel32, "AssignProcessToJobObject", BOOL, HANDLE, HANDLE)
IsProcessInJob = declare(kernel32, "IsProcessInJob", BOOL, HANDLE, HANDLE, POINTER(BOOL))
ResumeThread = declare(kernel32, "ResumeThread", DWORD, HANDLE)
TerminateProcess = declare(kernel32, "TerminateProcess", BOOL, HANDLE, UINT)
WaitForSingleObject = declare(kernel32, "WaitForSingleObject", DWORD, HANDLE, DWORD)
GetExitCodeProcess = declare(kernel32, "GetExitCodeProcess", BOOL, HANDLE, POINTER(LONG))
CreateFile = declare(
    kernel32, "CreateFileW", HANDLE, LPCWSTR, DWORD, DWORD, POINTER(SECURITY_ATTRIBUTES), DWORD, DWORD, HANDLE
)
GetStdHandle = declare(kernel32, "GetStdHandle", HANDLE, DWORD)
SetHandleInformation = declare(kernel32, "SetHandleInformation", BOOL, HANDLE, DWORD, DWORD)

GENERIC_ALL = 0x10000000
GENERIC_READ, GENERIC_WRITE = 0x80000000, 0x40000000
CREATE_SUSPENDED = 4
STARTF_USESTDHANDLES = 0x100
JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x2000
JOB_EXTENDED_LIMITS = 9
INFINITE = 0xFFFFFFFF
INVALID_HANDLE = c_void_p(-1).value
IDOK, BM_CLICK, WM_CLOSE = 1, 0xF5, 0x10
PER_MONITOR_AWARE_V2 = -4
PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
GWL_STYLE, GWL_EXSTYLE, GW_OWNER = -16, -20, 4
WS_ACTIVECAPTION = 1
WS_THICKFRAME = 0x40000
FLASHW_STOP = 0
WM_NCACTIVATE = 0x86
SMTO_ABORTIFHUNG = 2
RDW_INVALIDATE, RDW_ERASE, RDW_ALLCHILDREN, RDW_FRAME = 1, 4, 0x80, 0x400
DWMWA_EXTENDED_FRAME_BOUNDS = 9


def failed(what):
    return RuntimeError(f"{what} failed: {ctypes.FormatError(ctypes.get_last_error()).strip().rstrip('.')}")


def text_of(f, hwnd, size):
    buffer = ctypes.create_unicode_buffer(size)
    f(hwnd, buffer, size)
    return buffer.value


def children_of(hwnd):
    found = []
    EnumChildWindows(hwnd, EnumProc(lambda h, _: found.append(h) or True), 0)
    return found


def exe_of(pid):
    process = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
    if not process:
        return ""
    buffer, size = ctypes.create_unicode_buffer(1024), DWORD(1024)
    ok = QueryFullProcessImageName(process, 0, buffer, byref(size))
    CloseHandle(process)
    return ntpath.basename(buffer.value) if ok else ""


def is_active(hwnd):
    """Whether the window's caption is drawn active."""
    info = WINDOWINFO(cbSize=sizeof(WINDOWINFO))
    return bool(GetWindowInfo(hwnd, byref(info)) and info.dwWindowStatus & WS_ACTIVECAPTION)


def draw_active(hwnd):
    """Makes the window draw its frame as the active window's, until something else redraws it.

    No window of a desktop that is not on screen has the foreground. Windows flashes one that asks
    for it (SetForegroundWindow) instead: its caption and border are drawn active and inactive in
    turn, 530 ms each, some seven times. A program asks as its form opens, and Chromium for its own
    window inside the form. The flashing is ended first, which leaves each window drawn inactive.
    """
    # only those children that have a frame to flash: ending it redraws any other's border, differently
    framed = [h for h in children_of(hwnd) if GetWindowLong(h, GWL_STYLE) & WS_THICKFRAME]
    for h in [hwnd, *framed]:
        FlashWindowEx(byref(FLASHWINFO(sizeof(FLASHWINFO), h, FLASHW_STOP, 0, 0)))
    SendMessageTimeout(hwnd, WM_NCACTIVATE, 1, 0, SMTO_ABORTIFHUNG, 1000, None)


def describe(hwnd, depth):
    pid, r = DWORD(), RECT()
    GetWindowThreadProcessId(hwnd, byref(pid))
    GetWindowRect(hwnd, byref(r))
    return {
        "hwnd": hwnd,
        "depth": depth,
        "class": text_of(GetClassName, hwnd, 256),
        "title": text_of(GetWindowText, hwnd, 4096),
        "pid": pid.value,
        "exe": exe_of(pid.value),
        "visible": bool(IsWindowVisible(hwnd)),
        "style": GetWindowLong(hwnd, GWL_STYLE),
        "exStyle": GetWindowLong(hwnd, GWL_EXSTYLE),
        "owner": GetWindow(hwnd, GW_OWNER) or 0,
        "dpi": GetDpiForWindow(hwnd),
        "rect": [r.left, r.top, r.right, r.bottom],
    }


def list_windows(desktop, children):
    top = []
    ctypes.set_last_error(0)
    # a desktop with no window yet, its program just started, is a failure with no error
    if not EnumDesktopWindows(desktop, EnumProc(lambda h, _: top.append(h) or True), 0) and ctypes.get_last_error():
        raise failed("EnumDesktopWindows")
    rows = []
    for hwnd in top:
        rows.append(describe(hwnd, 0))
        if children == "1" and IsWindowVisible(hwnd):
            rows.extend(describe(h, 1) for h in children_of(hwnd))
    return rows


def png(width, height, bgra):
    """The PNG file of an image of 32 bits a pixel, its fourth byte left out (GDI leaves it unset)."""
    rgb = bytearray(width * height * 3)
    rgb[0::3], rgb[1::3], rgb[2::3] = bgra[2::4], bgra[1::4], bgra[0::4]
    row = width * 3
    raw = b"".join(b"\0" + rgb[y * row : (y + 1) * row] for y in range(height))

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 1)) + chunk(b"IEND", b"")
    )


def pixels_of(hwnd, width, height, flags):
    """What PrintWindow draws of the window, top row first, as BGR and an unset byte."""
    header = BITMAPINFOHEADER(sizeof(BITMAPINFOHEADER), width, -height, 1, 32)
    bits = c_void_p()
    dc = CreateCompatibleDC(None)
    bitmap = CreateDIBSection(dc, byref(header), 0, byref(bits), None, 0)
    if not bitmap:
        DeleteDC(dc)
        raise failed("CreateDIBSection")
    before = SelectObject(dc, bitmap)
    try:
        if not PrintWindow(hwnd, dc, flags):
            raise RuntimeError(f"PrintWindow drew nothing of the window {hwnd}")
        GdiFlush()
        return ctypes.string_at(bits, width * height * 4)
    finally:
        SelectObject(dc, before)
        DeleteObject(bitmap)
        DeleteDC(dc)


def carets_of(hwnd, width, height):
    """Where the text caret of the window's thread is, when it is in the window or one of its
    children: [[left, top, right, bottom]] in the picture's pixels, else [].

    The caret blinks, and the system draws it into the window, so PrintWindow pictures it on or off
    by chance. Read with GetGUIThreadInfo, which changes nothing. The rectangles are measured in the
    window's own DPI context, as PrintWindow draws it: a window that is not DPI aware is drawn at
    96 DPI in the picture's top left, and its caret's place is then in those pixels too.
    """
    info = GUITHREADINFO(cbSize=sizeof(GUITHREADINFO))
    if not GetGUIThreadInfo(GetWindowThreadProcessId(hwnd, None), byref(info)):
        return []
    caret = info.hwndCaret
    if not caret or (caret != hwnd and not IsChild(hwnd, caret)):
        return []
    before = SetThreadDpiAwarenessContext(GetWindowDpiAwarenessContext(hwnd))
    try:
        r, box = RECT(), info.rcCaret
        GetWindowRect(hwnd, byref(r))
        MapWindowPoints(caret, None, byref(box), 2)
    finally:
        SetThreadDpiAwarenessContext(before)
    left, top = max(0, box.left - r.left), max(0, box.top - r.top)
    right, bottom = min(width, box.right - r.left), min(height, box.bottom - r.top)
    return [[left, top, right, bottom]] if right > left and bottom > top else []


def capture(_desktop, hwnd, flags, active, file):
    hwnd = window(hwnd)
    r = RECT()
    GetWindowRect(hwnd, byref(r))
    width, height = r.right - r.left, r.bottom - r.top
    if width <= 0 or height <= 0:
        raise RuntimeError(f"the window {hwnd} has no size")
    if active == "1":
        draw_active(hwnd)
    data = png(width, height, pixels_of(hwnd, width, height, int(flags)))
    carets = carets_of(hwnd, width, height)
    with open(file, "wb") as f:
        f.write(data)
    texts = [text_of(GetWindowText, hwnd, 4096)]
    texts += [t for t in (text_of(GetWindowText, h, 4096) for h in children_of(hwnd)) if t]
    frame = RECT()
    if DwmGetWindowAttribute(hwnd, DWMWA_EXTENDED_FRAME_BOUNDS, byref(frame), sizeof(RECT)) != 0:
        frame = r
    client = RECT()
    GetClientRect(hwnd, byref(client))
    MapWindowPoints(hwnd, None, byref(client), 2)
    key, alpha, layered = DWORD(), c_ubyte(), DWORD()
    is_layered = GetLayeredWindowAttributes(hwnd, byref(key), byref(alpha), byref(layered))

    def box(a):
        return [a.left - r.left, a.top - r.top, a.right - r.left, a.bottom - r.top]

    return {
        "width": width,
        "height": height,
        "dpi": GetDpiForWindow(hwnd),
        "frame": box(frame),
        "client": box(client),
        "layered": [key.value, alpha.value, layered.value] if is_layered else None,
        "active": is_active(hwnd),
        "texts": texts,
        "carets": carets,
    }


def window(hwnd):
    hwnd = int(hwnd)
    if not IsWindow(hwnd):
        raise RuntimeError(f"there is no window {hwnd}")
    return hwnd


def post(_desktop, hwnd, msg, w, l):
    if not PostMessage(window(hwnd), int(msg), int(w), int(l)):
        raise failed("PostMessage")
    return {"posted": True}


def redraw(_desktop, hwnd):
    if not RedrawWindow(window(hwnd), None, None, RDW_INVALIDATE | RDW_ERASE | RDW_ALLCHILDREN | RDW_FRAME):
        raise failed("RedrawWindow")
    return {"redrawn": True}


def activate(_desktop, hwnd):
    hwnd = window(hwnd)
    them, me = GetWindowThreadProcessId(hwnd, None), GetCurrentThreadId()
    attached = AttachThreadInput(me, them, True)
    try:
        BringWindowToTop(hwnd)
        SetActiveWindow(hwnd)
        SetFocus(hwnd)
    finally:
        if attached:
            AttachThreadInput(me, them, False)
    draw_active(hwnd)
    end = time.monotonic() + 1
    while not (active := is_active(hwnd)) and time.monotonic() < end:
        time.sleep(0.02)
    return {"active": active}


def state(_desktop, hwnd):
    hwnd = window(hwnd)
    info = GUITHREADINFO(cbSize=sizeof(GUITHREADINFO))
    known = GetGUIThreadInfo(GetWindowThreadProcessId(hwnd, None), byref(info))
    start = time.monotonic()
    # WM_NULL, which every window answers and none acts on
    answered = SendMessageTimeout(hwnd, 0, 0, 0, SMTO_ABORTIFHUNG, 2000, None) != 0
    return {
        "gui": {
            "flags": info.flags,
            "active": info.hwndActive or 0,
            "focus": info.hwndFocus or 0,
            "capture": info.hwndCapture or 0,
            "menuOwner": info.hwndMenuOwner or 0,
        }
        if known
        else None,
        "enabled": bool(IsWindowEnabled(hwnd)),
        "hung": bool(IsHungAppWindow(hwnd)),
        "answered": answered,
        "answerMs": round((time.monotonic() - start) * 1000),
    }


OPERATIONS = {
    "list": list_windows,
    "capture": capture,
    "post": post,
    "redraw": redraw,
    "activate": activate,
    "state": state,
}


def on_desktop(name, operation, operands):
    """Runs the operation on a thread of its own, put on the desktop, and returns its answer."""
    answer = {}

    def work():
        desktop = OpenDesktop(name, 0, False, GENERIC_ALL)
        try:
            if not desktop:
                raise failed(f"OpenDesktop {name}")
            answer["desktop"] = desktop
            if not SetThreadDesktop(desktop):
                raise failed("SetThreadDesktop")
            SetThreadDpiAwarenessContext(PER_MONITOR_AWARE_V2)
            answer["ok"] = OPERATIONS[operation](desktop, *operands)
        except Exception as e:
            answer["error"] = str(e) or repr(e)

    thread = threading.Thread(target=work, daemon=True)
    thread.start()
    thread.join()
    # once no thread is on it: a handle left open would keep the desktop alive
    if "desktop" in answer:
        CloseDesktop(answer["desktop"])
    return ("error", answer["error"]) if "error" in answer else ("ok", answer["ok"])


def serve():
    lock = threading.Lock()

    def reply(number, name, operation, *operands):
        how, what = on_desktop(name, operation, operands)
        line = f"{number}\t{how}\t{json.dumps(what)}\n".encode()
        with lock:
            sys.stdout.buffer.write(line)
            sys.stdout.buffer.flush()

    for line in sys.stdin.buffer:
        fields = line.decode("utf-8").rstrip("\n").split("\t")
        threading.Thread(target=reply, args=fields, daemon=True).start()
    # at once, whatever a thread still waits for
    os._exit(0)


def inheritable(path, write):
    """An inheritable handle: to write, a file created or emptied, the null device without one; to read, that device."""
    device = not (write and path)
    security = SECURITY_ATTRIBUTES(sizeof(SECURITY_ATTRIBUTES), None, True)
    open_existing, create_always, share_both, normal = 3, 2, 3, 0x80
    handle = CreateFile(
        "NUL" if device else path, GENERIC_WRITE if write else GENERIC_READ, share_both, byref(security),
        open_existing if device else create_always, normal, None,
    )  # fmt: skip
    if handle == INVALID_HANDLE:
        raise failed(f"CreateFile {'NUL' if device else path}")
    return handle


def belongs(hwnd, pid, job):
    """Whether the window's process is the one launched, or in its job."""
    owner = DWORD()
    GetWindowThreadProcessId(hwnd, byref(owner))
    if owner.value == pid:
        return True
    process = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, owner.value) if job else None
    if not process:
        return False
    inside = BOOL()
    ok = IsProcessInJob(process, job, byref(inside))
    CloseHandle(process)
    return bool(ok and inside)


def close_dialogs(desktop, job, pid, seen):
    """Reads and closes each visible dialog box of the program or its job not in `seen`.

    BM_CLICK on its OK button, else on its first button, else WM_CLOSE. A window is forgotten once
    it is gone, since window handles are used again.
    """
    top = []
    EnumDesktopWindows(desktop, EnumProc(lambda h, _: top.append(h) or True), 0)
    seen.intersection_update(top)
    for hwnd in top:
        if hwnd in seen or not IsWindowVisible(hwnd) or text_of(GetClassName, hwnd, 256) != "#32770":
            continue
        if not belongs(hwnd, pid, job):
            continue
        children = [(h, text_of(GetClassName, h, 256)) for h in children_of(hwnd)]
        texts = [text_of(GetWindowText, h, 4096) for h, name in children if name == "Static"]
        found = {"title": text_of(GetWindowText, hwnd, 4096), "text": " ".join(t for t in texts if t)}
        seen.add(hwnd)
        say("dialog " + base64.b64encode(json.dumps(found).encode()).decode())
        ok = GetDlgItem(hwnd, IDOK)
        buttons = [h for h, name in children if name == "Button"]
        button = ok if ok and text_of(GetClassName, ok, 256) == "Button" else next(iter(buttons), None)
        PostMessage(button or hwnd, BM_CLICK if button else WM_CLOSE, 0, 0)


def say(line):
    sys.stdout.buffer.write(f"{line}\n".encode())
    sys.stdout.buffer.flush()


def launch(exe, desktop, arg="", args="", job=True, cwd=None, stdout=None, stderr=None, dialogs=None):
    """Starts the program, prints its pid, and lives until it ends, whose exit code it prints.

    The output is the pid on a line of its own, then a line `dialog <base64 of JSON {title, text}>`
    for each box closed, then `exit <n>`. A launch that fails prints no pid, and its cause on stderr.
    The program has this process's environment.

    Why a desktop: the twinBASIC IDE calls HostForceFocus() from its own window.onload, so it takes
    the keyboard whatever window style it is started with (`start /min` was tried). A process on
    another desktop has no foreground to take, and the IDE compiles there perfectly well.

    Why a job: ending the IDE's process tree is a race. The IDE starts its compiler again after a
    crash, and one started while taskkill /T goes through the tree outlives it, holding the
    install's files open. Every process the program starts inherits its job, whose one handle is
    this process's: when this process ends, however it does, Windows ends whatever is in the job.
    Without `job` the program outlives the run that started it (a --keep IDE).

    `desktop` is a slot's, from tbbroker, which holds it: CreateDesktop opens one that exists. Under
    TB_BROKER=off this handle is the only one, and the desktop lives as long as this process.

    `dialogs` "close" closes the program's message boxes: a compiler given a damaged project opens
    one and waits on it for ever, and on a private desktop nobody can answer it.
    """
    place = CreateDesktop(desktop, None, None, 0, GENERIC_ALL, None)
    if not place:
        raise failed("CreateDesktop")
    held = None
    if job:
        held = CreateJobObject(None, None)
        if not held:
            raise failed("CreateJobObject")
        limits = JOBOBJECT_EXTENDED_LIMIT_INFORMATION(LimitFlags=JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE)
        if not SetInformationJobObject(held, JOB_EXTENDED_LIMITS, byref(limits), sizeof(limits)):
            raise failed("SetInformationJobObject")
    # No space at its end: parseCommandLine() in ide/main2.js reads one as an empty second file
    # argument and refuses the launch with "Bad command line syntax."
    command = f'"{exe}"' + (f' "{arg}"' if arg else "") + (f" {args}" if args else "")
    start = STARTUPINFO(cb=sizeof(STARTUPINFO), lpDesktop=desktop)
    redirected = bool(stdout or stderr)
    if redirected:
        # this process's own pipes to Node are not the program's
        for std in (-10, -11, -12):
            SetHandleInformation(GetStdHandle(std & 0xFFFFFFFF), 1, 0)
        start.dwFlags = STARTF_USESTDHANDLES
        start.hStdInput = inheritable(None, False)
        start.hStdOutput = inheritable(stdout, True)
        start.hStdError = inheritable(stderr, True)
    process = PROCESS_INFORMATION()
    # Suspended until it is in the job, so that it cannot start a child outside it.
    if not CreateProcess(
        exe, ctypes.create_unicode_buffer(command), None, None, redirected, CREATE_SUSPENDED if job else 0, None,
        cwd or ntpath.dirname(exe) or None, byref(start), byref(process),
    ):  # fmt: skip
        raise failed("CreateProcess")
    if job:
        # One that cannot go into the job is ended: the caller gets no pid, so nothing would end it.
        if not AssignProcessToJobObject(held, process.hProcess):
            error = failed("AssignProcessToJobObject")
            TerminateProcess(process.hProcess, 1)
            raise error
        ResumeThread(process.hThread)
    say(process.dwProcessId)
    seen = set()
    while WaitForSingleObject(process.hProcess, 250 if dialogs == "close" else INFINITE) != 0:
        close_dialogs(place, held, process.dwProcessId, seen)
    code = LONG()
    if not GetExitCodeProcess(process.hProcess, byref(code)):
        raise failed("GetExitCodeProcess")
    say(f"exit {code.value}")


# The system colours by their names under HKCU\Control Panel\Colors, each with its COLOR_ index.
SYS_COLORS = {
    "Scrollbar": 0, "Background": 1, "ActiveTitle": 2, "InactiveTitle": 3, "Menu": 4, "Window": 5,
    "WindowFrame": 6, "MenuText": 7, "WindowText": 8, "TitleText": 9, "ActiveBorder": 10,
    "InactiveBorder": 11, "AppWorkspace": 12, "Hilight": 13, "HilightText": 14, "ButtonFace": 15,
    "ButtonShadow": 16, "GrayText": 17, "ButtonText": 18, "InactiveTitleText": 19, "ButtonHilight": 20,
    "ButtonDkShadow": 21, "ButtonLight": 22, "InfoText": 23, "InfoWindow": 24, "ButtonAlternateFace": 25,
    "HotTrackingColor": 26, "GradientActiveTitle": 27, "GradientInactiveTitle": 28, "MenuHilight": 29,
    "MenuBar": 30,
}


def syscolors(put_back):
    """The system colours the session uses that differ from the ones saved in the user's profile,
    which Windows loads them from at sign-in: a program can set the session's (SetSysColors) without
    saving them, and they stay so until Windows loads the saved ones again. With put_back, the saved
    ones are set again, for the session only: the profile is not written. Prints
    {"differed": [{name, now, saved}], "putBack": bool}, each colour as [r, g, b]."""
    import winreg

    user32.GetSysColor.restype = DWORD
    user32.GetSysColor.argtypes = [c_int]
    rgb = lambda v: [v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF]
    differed = []
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Control Panel\Colors") as key:
        for name, index in SYS_COLORS.items():
            try:
                text, _ = winreg.QueryValueEx(key, name)
                saved = [int(x) for x in str(text).split()]
            except (OSError, ValueError):
                continue
            if len(saved) != 3:
                continue
            now = rgb(user32.GetSysColor(index))
            if now != saved:
                differed.append({"name": name, "index": index, "now": now, "saved": saved})
    put = False
    if put_back and differed:
        n = len(differed)
        indexes = (c_int * n)(*[d["index"] for d in differed])
        values = (DWORD * n)(*[d["saved"][0] | (d["saved"][1] << 8) | (d["saved"][2] << 16) for d in differed])
        if not user32.SetSysColors(n, indexes, values):
            raise failed("SetSysColors")
        put = True
    print(json.dumps({"differed": [{k: d[k] for k in ("name", "now", "saved")} for d in differed], "putBack": put}))


if __name__ == "__main__" and sys.argv[1:2] == ["syscolors"]:
    try:
        syscolors(sys.argv[2:3] == ["1"])
    except Exception as e:
        sys.stderr.buffer.write(f"{e}\n".encode())
        sys.exit(1)
elif __name__ == "__main__" and sys.argv[1:2] == ["launch"]:
    try:
        launch(**json.loads(sys.argv[2]))
    except Exception as e:
        sys.stderr.buffer.write(f"{e}\n".encode())
        sys.exit(1)
elif __name__ == "__main__":
    serve()
