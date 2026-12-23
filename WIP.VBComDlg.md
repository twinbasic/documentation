# VBComDlg --- working notes

The contributed VBComDlg package, documented at `docs/Reference/Contributed/VBComDlg/`. This file
holds what its section decided and what is known about the package beyond its pages; the rules for
every contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

VBComDlg's `exclude_from_docs` names `CommonDialogBase`, a module whose public procedures only its class calls.

**A lead not reproduced: the Find and Replace buffers can overrun** (1.0.0.15). **ShowFind** and **ShowReplace** copy **FindWhat** and **ReplaceWith** into the module strings `CommonDialogFRBufferFindWhat` and `CommonDialogFRBufferReplaceWith` and pass `StrPtr` of them with `wFindWhatLen` and `wReplaceWithLen` of 256 (`CommonDialog.cls`:2658-2661, :2720-2727). The dialog reads 256 as characters: its boxes take 255 (`FindReplaceTests.ShowFind_FindWhatBoxTakes255Characters`, `ShowReplace_BoxesTake255Characters`), and on Find Next, Replace and Replace All it writes the text of its boxes into those buffers, which hold only `Len(FindWhat)` and `Len(ReplaceWith)` characters. Text typed longer than the property's value is written past the end of the string. No case does it: it would corrupt the heap of the process that runs the cases. The fix is a buffer of 256 characters, such as `String$(256, vbNullChar)` with the value copied into its start. Not on the page until a safe check shows it; the page states the 255-character limit.

**CdlBIFBrowseForComputer is left out of the Folder Browser WARNING.** The class reads a selected computer as it reads a printer (as a file system path, which a computer has not), so the WARNING may hold for it too. A case would be `FolderBrowserTests.BrowseForComputer_SelectedComputerIsReturned`, written as the printer case with **RootFolder** `&H12` (CSIDL_NETWORK); it needs a computer in the Network folder, and on the machine the cases run on that folder lists none, so the case cannot select one.

The device context of **hDC** is freed: the class passes it to `DeleteObject`, not `DeleteDC`, and `GetObjectType` gives 0 for the handle afterwards (`PrinterTests`), since GDI's `DeleteObject` deletes a DC too. The lead that it leaks was wrong.
