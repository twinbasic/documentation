Filed as [twinbasic/twinbasic#2640](https://github.com/twinbasic/twinbasic/issues/2640).

## HostAIProvider.StartConversation uses the model at the provider's index among all the models, enabled or not

**Describe the bug**
`Host.AI.Providers` lists only the models whose **Enabled** box is ticked in IDE Options. `StartConversation` on provider *n* starts the conversation on model *n* of the whole list, enabled or not. With a model that is not enabled above an enabled one, the conversation goes to the wrong model: the request carries the other model's endpoint, model name and API key. It was observed in an IDE started with an `APPDATA` of its own, with a probe add-in (`test/addin/probes/integration`) loaded into a copy of the install, the models set in the page's options, and a fake chat-completions service on 127.0.0.1 recording the requests.

**To Reproduce**
Steps to reproduce the behavior:
1. In IDE Options, AI: Models, a model that is not enabled first in the list (Disabled), then an enabled one (First).
2. In an add-in, `Host.AI.Providers(0).FriendlyName` is `First`. Call `Host.AI.Providers(0).StartConversation().Ask "hello", False`.
3. The request goes to Disabled's endpoint, with Disabled's model name and key.

**Expected behavior**
The conversation uses the model the provider stands for, First.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1052

**Additional context**
In the page, `getAIModelsInfo` filters the models by `isEnabled`, while `AIConversationManager.create(providerId)` indexes `tips_decodeAiModels(liveIDEOptions["aiModels"])`, the whole list. Provider 1 likewise gets model 1 of the whole list. With every enabled model above the others, the two agree.

Severity: high. The user's messages, and the API key of a model the user turned off, go to a service the user did not choose for them.

<!-- Reproducer: bugs/ai-provider-index-counts-disabled/ (mode lane: asserted by `addin-test.bat --only integration` (test/addin/integration.test.mjs), the test "StartConversation on provider 0 starts it on the first model of the options' list, disabled or not (an IDE defect)", which passes on BETA 1052). No project and no zip: the lane's probe add-in is test/addin/probes/integration, and the AI service is a fake the lane serves on 127.0.0.1. docs/Reference/Built-In/tbIDE/HostAIProvider.md carries a WARNING (BETA 1052) for it under "StartConversation"; when a fixed build is released, the WARNING goes and the lane's test asserts the fixed behaviour. Found 2026-12-04 in the update of the docs to BETA 1052. -->
