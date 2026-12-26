Filed as [twinbasic/twinbasic#2641](https://github.com/twinbasic/twinbasic/issues/2641).

## AIConversation.State never reads Busy

**Describe the bug**
`AIConversation.State` is declared to be `Idle`, `Busy` or `Closed`. While a question is being answered it reads `Idle` (0): straight after `Ask`, and in the `Started`, `Chunk` and `ToolCall` events of the question, streamed or not. It reads `Closed` (2) after `Close`. It was observed in an IDE started with an `APPDATA` of its own, with a probe add-in (`test/addin/probes/integration`) loaded into a copy of the install, against a fake chat-completions service on 127.0.0.1.

**To Reproduce**
Steps to reproduce the behavior:
1. In an add-in, start a conversation with an AI model and call `Ask "hello", False`.
2. Read `State` straight after the call, and in the `Started` and `Chunk` events: 0, Idle, each time.

**Expected behavior**
`Busy` from `Ask` until `Completed`, `Failed` or `Cancelled`.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1052

**Additional context**
The page's `AIConversationRuntime` does keep a state of `"busy"`, and refuses a second `Ask` in it; the compiler's `State` does not reflect it. A second `Ask` during a reply does nothing, with no error and no event, so an add-in that trusts `State` loses the question.

Severity: medium. An add-in cannot tell whether its question will be taken.

<!-- Reproducer: bugs/ai-conversation-state-never-busy/ (mode lane: asserted by `addin-test.bat --only integration` (test/addin/integration.test.mjs), the test "State reads Idle while the conversation is busy (an IDE defect)", which passes on BETA 1052). No project and no zip: the lane's probe add-in is test/addin/probes/integration, and the AI service is a fake the lane serves on 127.0.0.1. docs/Reference/Built-In/tbIDE/AIConversation.md carries a WARNING (BETA 1052) for it under "State"; when a fixed build is released, the WARNING goes and the lane's test asserts the fixed behaviour. Found 2026-12-04 in the update of the docs to BETA 1052. -->
