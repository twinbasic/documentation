# TBMANLIB_ListBoxHScroll --- working notes

The contributed TBMANLIB_ListBoxHScroll package, documented at
`docs/Reference/Contributed/TBMANLIB_ListBoxHScroll/`. This file holds what its section decided and
what is known about the package beyond its pages; the rules for every contributed package are in
[WIP.Contributed.md](WIP.Contributed.md).

**Listed under Experimental Packages** (owner): TBMANLIB_ListBoxHScroll 1.0.1.0 moves the thumb 20 px per arrow and one page per track click while the list box scrolls its contents by its own step, so thumb and text disagree (confirmed by a second agent, owner).

## Unreproduced leads

- **The thumb position of a drag has 16 bits** (1.0.1.0). `cListboxHScroll.twin` line 198 takes
  the position of `SB_THUMBTRACK` and `SB_THUMBPOSITION` from the high word of `wParam`
  (`(wParam \ &H10000) And &HFFFF&`), not from `GetScrollInfo`'s `nTrackPos`, so for a list wider
  than 65,535 pixels a drag past that point would put the thumb at the position less 65,536.
  No case was written: a `WM_HSCROLL` that a case sends carries the position in those same 16
  bits by its format, so only a real drag of the thumb gives a larger `nTrackPos`, and the cases'
  HostForm is never shown, so nothing can drag its scroll bar. The list box's own handling, which
  the subclass passes the message to, also reads the high word, so the contents may follow the
  thumb even then; whether the page should say anything waits for a drag on a shown form.
