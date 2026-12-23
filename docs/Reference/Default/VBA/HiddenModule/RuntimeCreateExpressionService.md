---
title: RuntimeCreateExpressionService
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeCreateExpressionService
---
# RuntimeCreateExpressionService
{: .no_toc }

Creates a new expression service.

Syntax: **RuntimeCreateExpressionService()** **As ITbExpressionService**

The function returns a new **ITbExpressionService**, the default interface of [**TbExpressionService**](../TbExpressionService/). The **TbExpressionService** class is declared with this function as its constructor, so `New TbExpressionService` creates the service through it. Code uses that form and has no need to call the function directly.

### See Also

- [TbExpressionService](../TbExpressionService/) class
- [Eval](Eval) function
