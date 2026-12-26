Filed as [twinbasic/twinbasic#2647](https://github.com/twinbasic/twinbasic/issues/2647).

## Ambient.Font of a UserControl is MS Sans Serif 8, not the font of the form it is on (BETA 1064)

**Describe the bug**
In BETA 1064 a user control's `Ambient.Font` on a twinBASIC form is MS Sans Serif, size 8, whatever the form's font is, set in the designer or in code. In BETA 1063 it is a copy of the form's font. The form's own `Font` is right in both builds.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `usercontrol-ambient-font-not-the-forms.twinproj` (attached as `usercontrol-ambient-font-not-the-forms.zip`) and run it. `Form1`'s font is Georgia 14 in the designer, and the form holds the user control `UC1`, whose function `AmbientFont` returns `Ambient.Font.Name & " " & Ambient.Font.Size`. `Sub Main` prints the form's font and the control's ambient font, then sets the form's font to Arial 20 in code and prints both again.
2. See the DEBUG CONSOLE:

   ```
   form: Georgia 14, ambient: MS Sans Serif 8
   form: Arial 20, ambient: MS Sans Serif 8
   ```

**Expected behavior**
As in BETA 1063, and as a VB6 form does for its controls:

```
form: Georgia 14, ambient: Georgia 14
form: Arial 20, ambient: Arial 20
```

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1064 (BETA 1063 is right)

**Additional context**
The VB package's `ActiveXExtender.twin` is the one source file that differs between the two builds. BETA 1063's ambient font read the form's font late-bound (`Dim formObject As Object = GetForm`, then `formObject.Font`). BETA 1064 adds `GetContainerFont`, which casts the container to the base class, `Dim frm = CType(Of Form)(containerObject)`, calls `frm.SyncFont()` and returns `frm.Font`, "to prevent reading any overridden Font property from the outer Form". The font it gets that way is the default one, not the form's. The new `GetContainerBackColor` and `GetContainerForeColor` read the colours the same way; they were not checked here.

Severity: medium. A user control that takes its font from its container, as VB6 controls do when their font is not set, now shows MS Sans Serif 8 on every form. VBCCR18's controls do this for a new control and for `Set <control>.Font = Nothing`. The same in a 32-bit and a 64-bit run from the IDE.

<!-- Reproducer: bugs/usercontrol-ambient-font-not-the-forms/ (mode run; the two lines). Run on BETA 1064, win32 and win64, under drover_one, 2026-12-23; the same reproducer run on BETA 1063 (`run --ide <the 1063 install>`) prints "ambient: Georgia 14" and "ambient: Arial 20", so it does not reproduce there. Not run: a built exe, a control on an MDIForm or inside another UserControl, Ambient.BackColor and ForeColor. The source comparison is of the two installs' VB package, exported with impexp. docs/Reference/Default/VBRUN/AmbientProperties/Font.md and docs/Reference/Default/VB/UserControl/index.md (Ambient) carry a WARNING labelled BETA 1064, and docs/Reference/Contributed/VBCCR18/Common.md (Font) a WARNING labelled 1.8.0.146, BETA 1064 whose marker names this reproducer beside its two cases; when fixed, the three go. Found 2026-12-23 by VBCCR18's test cases on BETA 1064. -->
