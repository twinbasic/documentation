---
title: RuntimeInstallSVGRendererCallback
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeInstallSVGRendererCallback
---
# RuntimeInstallSVGRendererCallback
{: .no_toc }

Installs the function that the runtime calls to draw an SVG document into a bitmap.

Syntax: **RuntimeInstallSVGRendererCallback** *FuncPtr*

*FuncPtr*
: *required* A **LongPtr**: the address of the renderer function, obtained with **AddressOf**.

The runtime has no SVG renderer of its own. The VB package brings one, and installs it with this procedure before the project's startup object runs, when the project's **Runtime SVG support** [feature flag](../../IDE/Project-Settings#feature-flags) is on. [**Global.LoadPicture**](../../Packages/VB/Global/#loadpicture) and the [**Image**](../../Packages/VB/Image/#an-svg-picture) control then draw SVG through it. Application code has no need to call the procedure. It is declared **Hidden** and **Restricted**, so IntelliSense lists leave it out.

The renderer is a **CDecl** function that returns a **Long**. The VB package declares its own with these parameters:

```tb inert=signature
Function Renderer CDecl(ByVal pSvg As LongPtr, ByVal cbSvg As LongPtr, _
                        ByVal cx As Long, ByVal cy As Long, _
                        ByVal pPixels As LongPtr, ByVal cbPixels As LongPtr) As Long
```

### See Also

- [LoadPicture](../../Packages/VB/Global/#loadpicture) function
- [Image](../../Packages/VB/Image/) class
