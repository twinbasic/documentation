---
title: VBControlExtender
parent: VB Package
permalink: /tB/Packages/VB/VBControlExtender/
has_toc: false
---

# VBControlExtender class
{: .no_toc }

In VB6, **VBControlExtender** is the type of a variable that holds a control added to a form at run time, declared **WithEvents** to receive the events that the container provides for the control.

twinBASIC declares the class, so that source code which names the type compiles, but does not implement it yet. The declaration has one member, the **GotFocus** event, and no properties or methods. The other VB6 members of the type, such as the **ObjectEvent** event and the **Object** property, are not declared.

## Events

### GotFocus
{: .no_toc }

In VB6, occurs when the control receives the input focus.

Syntax: *object*\_**GotFocus**( )

## See Also

- [Control](../Control/) interface
- [UserControl](../UserControl/) class
