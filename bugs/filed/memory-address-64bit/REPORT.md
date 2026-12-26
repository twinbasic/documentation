Filed as [twinbasic/twinbasic#2651](https://github.com/twinbasic/twinbasic/issues/2651).

## In a 64-bit program, the Memory pane's Address column drops the high 32 bits

**Describe the bug**
In a program built for win64, the Memory pane reads and shows the right memory, but its **Address** column shows only the low 32 bits of each address. A stack variable's address above 4 GB, such as `&H4232CFF438`, is shown as `&H32CFF438`, which is another address, with nothing on screen to say so. It was observed in an IDE started with an `APPDATA` of its own, by comparing the column with the address the program printed.

**To Reproduce**
Steps to reproduce the behavior:
1. Switch a project to win64 with the toolbar's architecture box. Its `Sub Main`:
   ```
   Dim n As Long
   n = 1234
   Debug.Print Hex(VarPtr(n))
   Stop
   ```
2. Run it. At the `Stop` the DEBUG CONSOLE shows an address above 4 GB, such as `4232CFF438`.
3. Choose View > MEMORY 1, type `VarPtr(n)` in the box and press Enter. The first row holds `n`'s bytes, `D2 04 00 00`, and its address reads `&H32CFF438`.

**Expected behavior**
The Address column showing the whole address, `&H0000004232CFF438` or `&H4232CFF438`.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
The pane is made with `createHexEditor(r, {stream: n, addressBits: 32, columns: 16})` whatever the build target (`_hexEditorPanel`, `ide/main.js`), and the label of each row is masked to `addressBits`. The cell that takes the focus has the whole address in its `data-addr`, and the reads use it.

Severity: medium. An address copied from the column, or compared with one the program prints, is wrong, and nothing shows it.

<!-- Reproducer: bugs/memory-address-64bit/ (mode lane: asserted by `ide-test.bat --only memory` (test/ide/memory.test.mjs), the test "in a 64-bit run, VarPtr(n) shows n's bytes, and the Address column only the low 32 bits of its address", which passes on BETA 1005; it switches the lane's project with lane.setBuildTarget and fails, rather than passing, if the run's VarPtr(n) is below 4 GB). No project and no zip. docs/IDE/Memory.md carries a WARNING for it, under "Display formats and columns", after the paragraph on the address column; when a fixed build is released, that WARNING goes. Found 2026-10-11 in the trials for the Memory page (its fact sheet's defect 2). -->
