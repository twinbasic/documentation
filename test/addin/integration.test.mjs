// The Integration, AI and ToolWindow features of tbIDE new in BETA 1046, and ToolWindow's
// BringToFront of BETA 1053, measured rather than
// read off the IDE's code. The IntegrationProbe add-in (probes/integration) adds a source command,
// two hover providers and a CodeLens provider as the project loads; its toolbar buttons turn them
// off and on, refresh the CodeLens provider, open a tool window for GetChildElementById and
// GetComputedStyleOfChild, and run AI conversations. The project opened is the add-in scenarios'
// host, test/addin/host.
//
// The AI models are set in the page's liveIDEOptions, as the IDE Options dialog would set them,
// and the compiler restarted, which the IDE itself does when the option changes. Each model's
// endpoint is a server this file starts on 127.0.0.1, which answers as an OpenAI-compatible chat
// completions service would and records every request; nothing leaves the machine, and the API
// key is a made-up test value. The IDE runs with --no-save-ide-settings, so the models are not
// saved. The add-in calls no SaveSetting.
//
// Each test states what BETA 1055 does. If one fails after an IDE update, the IDE has changed:
// update the tbIDE pages that rest on it (docs/Reference/Built-In/tbIDE/Integration.md,
// SourceCommand.md, SourceHoverProvider.md, SourceCodeLensProvider.md, AsyncResultResolver.md,
// ToolWindow.md, HostAI.md, HostAIProviders.md, HostAIProvider.md, AIConversation.md) and
// docs/IDE/Customising/IDE-Options.md, then the steps of the reproducers that name a test here
// (bugs/*/repro.json with "addin:integration"), and then this file. A test whose comment names an
// IDE defect asserts the defect: it fails once it is fixed.
//
// Run it with addin-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import http from "node:http";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { sleep } from "../../scripts/lib/tb-ide.mjs";
import { consoleMark, linesSince } from "../../scripts/lib/tb-ide-console.mjs";
import { click, clickAt, openFile, waitFor } from "../../scripts/lib/tb-operate.mjs";
import { hoverLink, hoverText, mouseAway, restMouse } from "./hover.mjs";
import { scenario } from "./scenario.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HOST = path.join(HERE, "host");
const PROBE = path.join(HERE, "probes", "integration");
const MAIN = "/AddinHost/Sources/Main.twin";
const PREFIX = "[IntegProbe] ";
const J = JSON.stringify;
// a made-up key for the fake server, which checks it came through
const KEY = "probe-test-key";

// ------------------------------------------------------------------ the fake AI service

// What the fake service answers, by the text of the conversation's last user message.
function answer(body, res) {
  const msgs = body.messages ?? [];
  const lastUser = [...msgs].reverse().find((m) => m.role === "user");
  const text =
    typeof lastUser?.content === "string"
      ? lastUser.content
      : (lastUser?.content?.find?.((p) => p.type === "text")?.text ?? "");
  const last = msgs[msgs.length - 1];
  const reply = (content, extra = {}) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      J({
        id: "x",
        object: "chat.completion",
        choices: [
          {
            index: 0,
            message: { role: "assistant", content, ...extra },
            finish_reason: extra.tool_calls ? "tool_calls" : "stop",
          },
        ],
      }),
    );
  };
  if (body.stream) {
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    const send = (delta, finish = null) =>
      res.write(
        `data: ${J({ id: "x", object: "chat.completion.chunk", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`,
      );
    if (text === "slow please") {
      send({ role: "assistant", content: "Slow" });
      return; // left open: the add-in cancels
    }
    send({ role: "assistant", reasoning_content: "Thinking." });
    send({ content: "Hel" });
    send({ content: "lo" }, "stop");
    res.write("data: [DONE]\n\n");
    res.end();
    return;
  }
  if (last?.role === "tool") return reply(`The tool said ${last.content}`);
  if (text === "use the tool") {
    return reply(null, {
      tool_calls: [{ id: "call_1", type: "function", function: { name: "get_number", arguments: J({ which: "x" }) } }],
    });
  }
  if (text === "what is this") return reply("A picture.");
  if (text === "again") return reply("Again from fake.");
  return reply("Hi from fake.");
}

function fakeService() {
  const requests = [];
  const open = new Set();
  const server = http.createServer((req, res) => {
    open.add(res);
    res.on("close", () => open.delete(res));
    let data = "";
    req.on("data", (d) => (data += d));
    req.on("end", () => {
      let body = null;
      try {
        body = JSON.parse(data);
      } catch {}
      requests.push({ method: req.method, url: req.url, auth: req.headers.authorization ?? null, body });
      if (!req.url.endsWith("/v1/chat/completions") || req.url.includes("/chat/completions/chat")) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("not found here");
        return;
      }
      answer(body ?? {}, res);
    });
  });
  return {
    requests,
    start: () => new Promise((r) => server.listen(0, "127.0.0.1", () => r(server.address().port))),
    stop: () =>
      new Promise((r) => {
        for (const res of open) res.destroy();
        server.close(() => r());
      }),
  };
}

// ------------------------------------------------------------------ reading the page

// The CodeLens items Monaco draws in the code editor: their text and centre.
const LENSES_JS = `[...document.querySelectorAll(".contentWidgets .codelens-decoration a, .codelens-decoration a")].map((a) => {
  const r = a.getBoundingClientRect();
  return { text: a.textContent.trim(), x: r.left + r.width / 2, y: r.top + r.height / 2, shown: r.width > 0 };
})`;

// The HTML of the hover the page shows, or null.
const HOVER_HTML_JS = `(() => {
  const h = [...document.querySelectorAll(".monaco-hover")].find((e) => !e.classList.contains("hidden") && e.getBoundingClientRect().height > 0);
  return h ? h.innerHTML : null;
})()`;

// ------------------------------------------------------------------ the tests

scenario("tbIDE Integration, AI and ToolWindow (BETA 1046 to 1055)", (lane) => {
  let c;
  const service = fakeService();
  let port;
  const lines = (mark) => linesSince(c, mark, { prefix: PREFIX });
  const waitLine = async (mark, re, timeout = 15 * 1000) => {
    const found = await waitFor(c, async () => (await lines(mark)).find((l) => re.test(l)) ?? null, { timeout });
    assert.ok(found, `the add-in printed no line matching ${re}: ${J(await lines(mark))}`);
    return found;
  };
  // Click a toolbar button of the add-in, and wait for a line it prints.
  async function press(id, re, timeout) {
    const mark = await consoleMark(c);
    await click(c, `addinButton-${id}`);
    await waitLine(mark, re, timeout);
    return lines(mark);
  }
  const lenses = () => c.evaluate(LENSES_JS);
  // A reloaded add-in's CodeLens provider is asked for the open file's lenses at any moment; the
  // tests of other features leave its lines out.
  const noLens = (out) => out.filter((l) => !l.startsWith("lens /"));
  // Take the javascript dialogs the page opened out of c.dialogs, so the lane's close does not report them.
  const takeDialogs = () => c.dialogs.splice(0).map((d) => `${d.type}: ${d.message}`);
  let commandId;
  // what one test saw, for the defect test after it
  let toggledOff = "";
  let styleDialogs = [];
  let providersOut = [];
  let lastAsk = [];

  // The models the options list, as the IDE Options dialog writes them; their endpoints are the fake service's.
  const model = (friendlyName, endpoint, modelName, isDefault, isEnabled, flags) => () => ({
    friendlyName,
    endpoint: `http://127.0.0.1:${port}${endpoint}`,
    apiKey: KEY,
    modelName,
    isDefault,
    isEnabled,
    flags,
  });
  const DISABLED = model("Disabled", "/disabled/v1", "probe-disabled", false, false, 0);
  const FIRST = model("First", "/v1", "probe-model", true, true, 1);
  const SECOND = model("Second", "/v1/chat/completions", "probe-second", false, true, 6);
  const NONAME = model("", "/v1", "probe-noname", false, true, 0);
  // Set the models and restart the compiler, which reloads the add-in.
  async function setModels(list) {
    await c.evaluate(`liveIDEOptions.aiModels = tips_encodeAiModels(${J(list.map((m) => m()))})`);
    const mark = await consoleMark(c);
    await lane.restartCompiler();
    await waitLine(mark, /^loaded/, 30 * 1000);
  }

  before(async () => {
    port = await service.start();
    await lane.addAddin(PROBE);
    c = await lane.open(HOST);
    const loaded = await lines(null);
    if (!loaded.some((l) => /^loaded/.test(l))) await waitLine(null, /^loaded/, 30 * 1000);
  });

  test("the add-in loads: AddSourceCommand's CommandID is tbaddin.<name>.<number>, and the three are enabled", async (t) => {
    const all = await lines(null);
    t.diagnostic(J(all));
    const cmd = all.find((l) => l.startsWith("command "));
    assert.match(cmd, /^command probeCmd tbaddin\.probeCmd\.\d+ enabled True$/);
    commandId = cmd.split(" ")[2];
    assert.ok(all.includes("hover probeHover enabled True"), J(all));
    assert.ok(all.includes("lens probeLens twinbasic enabled True"), J(all));
    assert.ok(
      all.some((l) => /^loaded 0\.15\.1055/.test(l)),
      J(all),
    );
  });

  test("CodeLens: GetResults gets the file's path in the project, with no twinbasic:, and the lens of its JSON shows with its title", async (t) => {
    const mark = await consoleMark(c);
    await openFile(c, MAIN);
    const l = await waitLine(mark, /^lens /);
    t.diagnostic(l);
    assert.equal(l, `lens ${MAIN} 1`);
    const shown = await waitFor(
      c,
      async () => (await lenses()).find((x) => x.shown && /ProbeLens/.test(x.text)) ?? null,
      { timeout: 10 * 1000 },
    );
    t.diagnostic(J(await lenses()));
    assert.ok(shown, "no ProbeLens item drawn");
    assert.equal(shown.text, "ProbeLens 1");
  });

  test("clicking the lens runs the command: Execute gets the lens's arguments as a JSON array", async (t) => {
    const lens = (await lenses()).find((x) => x.shown && /ProbeLens/.test(x.text));
    const mark = await consoleMark(c);
    await clickAt(c, lens.x, lens.y);
    const l = await waitLine(mark, /^execute /);
    t.diagnostic(l);
    assert.equal(l, `execute <["lens",7,{"a":true}]>`);
  });

  test("Refresh asks for the lenses again", async (t) => {
    const out = await press("IntegRefresh", /^lens .* 2$/);
    t.diagnostic(J(out));
    const shown = await waitFor(
      c,
      async () => (await lenses()).find((x) => x.shown && x.text === "ProbeLens 2") ?? null,
      { timeout: 10 * 1000 },
    );
    assert.ok(shown, J(await lenses()));
  });

  test("Hover: each provider gets the file's twinbasic: path, the line and the column, IsDebugging False; the parts show lowest priority first, as markdown", async (t) => {
    const mark = await consoleMark(c);
    await restMouse(c, 4, 18);
    const h1 = await waitLine(mark, /^hover1 /);
    await waitLine(mark, /^hover2 /);
    assert.ok(
      await waitFor(c, async () => /ProbeHover1/.test((await hoverText(c)) ?? ""), { timeout: 8000 }),
      `no hover: ${await hoverText(c)}`,
    );
    const text = await hoverText(c);
    const html = await c.evaluate(HOVER_HTML_JS);
    t.diagnostic(J({ h1, text, html }));
    assert.equal(h1, `hover1 twinbasic:${MAIN} 4 18 False`);
    // the IDE's own hover first, then the add-ins' parts by priority, the lower first
    const own = text.indexOf("FindTheNeedle");
    const i1 = text.indexOf("ProbeHover1");
    const i2 = text.indexOf("ProbeHover2");
    assert.ok(own >= 0 && own < i2 && i2 < i1, text);
    assert.match(html, /<strong>ProbeHover1<\/strong>/);
    // an HTML tag in the markdown is dropped, and the text inside it kept
    assert.match(html, /<p>ProbeHover2 html<\/p>/);
  });

  test("a link to command:<CommandID>?<arguments> in a hover runs the command, with the arguments", async (t) => {
    const link = await hoverLink(c, "Run probe");
    t.diagnostic(J(link));
    assert.ok(link?.top, J(link));
    const mark = await consoleMark(c);
    await clickAt(c, link.x, link.y);
    const l = await waitLine(mark, /^execute /);
    assert.equal(l, `execute <["hover",3]>`);
  });

  test("a link to command:<CommandID> with no arguments runs the command with an empty array", async (t) => {
    await restMouse(c, 4, 18);
    assert.ok(await waitFor(c, async () => /No args/.test((await hoverText(c)) ?? ""), { timeout: 8000 }));
    const link = await hoverLink(c, "No args");
    assert.ok(link?.top, J(link));
    const mark = await consoleMark(c);
    await clickAt(c, link.x, link.y);
    const l = await waitLine(mark, /^execute /);
    t.diagnostic(l);
    assert.equal(l, "execute <[]>");
    await mouseAway(c);
  });

  test("an edit to the file asks for its lenses again", async (t) => {
    const mark = await consoleMark(c);
    await c.evaluate(`editor.getModel().applyEdits([{ range: new monaco.Range(7, 11, 7, 11), text: " " }])`);
    const l = await waitLine(mark, /^lens \//);
    t.diagnostic(l);
    await c.evaluate(`editor.getModel().applyEdits([{ range: new monaco.Range(7, 11, 7, 12), text: "" }])`);
    assert.match(l, /^lens \/AddinHost\/Sources\/Main\.twin \d+$/);
  });

  test('Resolve "" adds nothing to the hover', async (t) => {
    const mark = await consoleMark(c);
    await restMouse(c, 3, 14);
    await waitLine(mark, /^hover2 3$/);
    await sleep(1500);
    const text = (await hoverText(c)) ?? "";
    t.diagnostic(text);
    assert.match(text, /ProbeHover2/);
    assert.doesNotMatch(text, /ProbeHover1/);
    await mouseAway(c);
  });

  test("ToolWindow: GetChildElementById returns the element whose id is given; for an id no element has, an object all the same", async (t) => {
    const out = await press("IntegPane", /^(missing|pane error) /);
    t.diagnostic(J(out));
    assert.deepEqual(out, ["pane shown", "child False <child>", "missing False"]);
  });

  test("ToolWindow: GetComputedStyleOfChild reads a property of the child's computed style, or of its pseudo-element given as before or ::before; :before and an id no element has raise an error", async (t) => {
    takeDialogs();
    const out = await press("IntegStyle", /^style done/, 30 * 1000);
    t.diagnostic(J(out));
    assert.deepEqual(out, [
      "style <rgb(1, 2, 3)>",
      "style before <rgb(4, 5, 6)>",
      "style colon error -2147467259 <Automation error>",
      "style colons <rgb(4, 5, 6)>",
      "style missing error -2147467259 <Unspecified error>",
      "style done",
    ]);
    styleDialogs = takeDialogs();
  });

  test("ToolWindow: each property read on GetComputedStyleOfChild's result opens an alert with the whole style as JSON (an IDE defect)", (t) => {
    // getcomputedstyle-alert: the IDE's handler calls alert(JSON.stringify(style)) before it answers
    t.diagnostic(J(styleDialogs.map((d) => d.slice(0, 60))));
    assert.equal(styleDialogs.length, 3, J(styleDialogs.map((d) => d.slice(0, 60))));
    for (const d of styleDialogs) assert.match(d, /^alert: \{"0":"accent-color",/);
  });

  test("ToolWindow: BringToFront places a floating pane in front of one shown after it, and does not move the focus into it", async (t) => {
    // The z-index of each pane's floating panel, and whether the focus is inside the first pane.
    const stack = () =>
      c.evaluate(`(() => {
        const z = (id) => {
          const p = toolWindowsById[id] && toolWindowsById[id].closest(".floatingPanel");
          return p ? Number(p.style.zIndex) : null;
        };
        const first = toolWindowsById["IntegProbePane"];
        const p = first && first.closest(".floatingPanel");
        return { first: z("IntegProbePane"), second: z("IntegProbePane2"), focusInFirst: !!(p && p.contains(document.activeElement)) };
      })()`);
    assert.deepEqual(await press("IntegPane2", /^pane2 (shown|error)/), ["pane2 shown"]);
    const before = await stack();
    t.diagnostic(J(before));
    assert.ok(before.first !== null && before.second !== null, `a pane does not float: ${J(before)}`);
    assert.ok(before.second > before.first, `the pane shown second is not in front: ${J(before)}`);
    assert.deepEqual(await press("IntegFront", /^front (done|error)/), ["front done"]);
    const after = await stack();
    t.diagnostic(J(after));
    assert.ok(after.first > after.second, `BringToFront left the first pane behind: ${J(after)}`);
    assert.equal(after.focusInFirst, false);
  });

  test("AI with no models: Providers.Count is 0, and Item and DefaultProvider raise an error", async (t) => {
    const out = await press("IntegProviders", /^providers (done|error)/);
    t.diagnostic(J(out));
    assert.deepEqual(out, [
      "providers 0",
      "item 0 error -2147467259 <Unspecified error>",
      "item byname error -2147467259 <Unspecified error>",
      "item bymodel error -2147467259 <Unspecified error>",
      "item unknown error -2147467259 <Unspecified error>",
      "providers error -2147467259 <Unspecified error>",
    ]);
  });

  test("AI models set in the options, the compiler restarted: Providers lists the enabled ones from 0, with their names, default and permissions; one with no friendly name has its model's name", async (t) => {
    await setModels([DISABLED, FIRST, SECOND, NONAME]);
    const out = noLens(await press("IntegProviders", /^providers (done|error)/));
    providersOut = out;
    t.diagnostic(J(out));
    assert.equal(out[0], "providers 3");
    assert.equal(out[1], "item 0 <First> default True read True write False execute False");
    assert.equal(out[2], "item 1 <Second> default False read False write True execute True");
    assert.equal(out[3], "item 2 <probe-noname> default False read False write False execute False");
    assert.equal(out[4], "item 3 error -2147467259 <Automation error>");
    assert.ok(out.includes("default First"), J(out));
  });

  test("Providers(name) returns the first provider whatever the name (an IDE defect)", (t) => {
    // ai-provider-by-name-first: Item with a string answers provider 0 for any name, or none
    t.diagnostic(J(providersOut));
    const first = "<First> default True read True write False execute False";
    assert.ok(providersOut.includes(`item byname ${first}`), J(providersOut));
    assert.ok(providersOut.includes(`item bymodel ${first}`), J(providersOut));
    assert.ok(providersOut.includes(`item unknown ${first}`), J(providersOut));
  });

  // The requests a button's run made: [url, body] each.
  async function run(id, re, timeout = 20 * 1000) {
    const n = service.requests.length;
    const out = noLens(await press(id, re, timeout));
    return { out, reqs: service.requests.slice(n) };
  }

  test("StartConversation on provider 0 starts it on the first model of the options' list, disabled or not (an IDE defect)", async (t) => {
    // ai-provider-index-counts-disabled: Providers counts the enabled models, StartConversation indexes all of them
    const { out, reqs } = await run("IntegAsk", /^ev (completed|failed)/);
    t.diagnostic(J({ out, reqs }));
    assert.deepEqual(
      reqs.map((r) => [r.url, r.body.model]),
      [["/disabled/v1/chat/completions", "probe-disabled"]],
    );
  });

  test("StartConversation on provider 1 starts it on the second model of the list", async (t) => {
    const { out, reqs } = await run("IntegSecond", /^ev (completed|failed)|second error|start error/);
    t.diagnostic(J({ out, reqs: reqs.map((r) => r.url) }));
    assert.deepEqual(
      reqs.map((r) => [r.url, r.body.model]),
      [["/v1/chat/completions", "probe-model"]],
    );
  });

  test("models listed with no disabled one: each conversation goes to its own model; the request is the endpoint with /chat/completions added, the model's name, the key as a bearer token", async (t) => {
    await setModels([FIRST, SECOND]);
    const { out, reqs } = await run("IntegAsk", /^ev (completed|failed)/);
    t.diagnostic(J({ out, reqs }));
    assert.equal(reqs.length, 1);
    assert.equal(reqs[0].url, "/v1/chat/completions");
    assert.equal(reqs[0].auth, `Bearer ${KEY}`);
    assert.deepEqual(reqs[0].body, {
      model: "probe-model",
      messages: [
        { role: "system", content: "You are a probe." },
        { role: "user", content: "hello" },
      ],
      stream: false,
    });
  });

  test("Ask, not streamed: Started, one Chunk with the whole reply, Completed with it; State reads 0, Idle, throughout", async (t) => {
    const { out } = await run("IntegAsk", /^ev (completed|failed)/);
    lastAsk = out;
    t.diagnostic(J(out));
    assert.deepEqual(out, [
      "started state 0",
      "prompt <You are a probe.>",
      "asked state 0",
      "ev started state 0",
      "ev chunk <Hi from fake.> state 0",
      "ev completed <Hi from fake.> state 0",
    ]);
  });

  test("State reads Idle while the conversation is busy (an IDE defect)", (t) => {
    // ai-conversation-state-never-busy: State answers 0 straight after Ask and in Started, Chunk and ToolCall
    const busy = lastAsk.filter((l) => /^(asked|ev started|ev chunk)/.test(l));
    t.diagnostic(J(busy));
    assert.ok(busy.length >= 3 && busy.every((l) => l.endsWith("state 0")), J(busy));
  });

  test("a second Ask: the conversation sends its earlier messages again; a SystemPrompt or a RegisterTool after the first Ask does not reach the model, though SystemPrompt reads the new text", async (t) => {
    const { out, reqs } = await run("IntegAgain", /^ev (completed|failed)|again error/);
    t.diagnostic(J({ out, reqs }));
    assert.equal(out[0], "prompt <Changed after the first Ask.>");
    assert.deepEqual(reqs[0].body.messages, [
      { role: "system", content: "You are a probe." },
      { role: "user", content: "hello" },
      { role: "assistant", content: "Hi from fake." },
      { role: "user", content: "again" },
    ]);
    assert.equal(reqs[0].body.tools, undefined);
  });

  test("Ask, streamed: ThinkingChunk with the reasoning, Chunk with the text, Completed with the whole reply", async (t) => {
    const { out, reqs } = await run("IntegStream", /^ev (completed|failed)/);
    t.diagnostic(J(out));
    assert.equal(reqs[0].body.stream, true);
    assert.deepEqual(out.slice(3), [
      "ev thinking <Thinking.>",
      "ev chunk <Hello> state 0",
      "ev completed <Hello> state 0",
    ]);
  });

  test("a tool: ToolCall gets the name and the arguments, themselves a JSON string; what Resolve gives goes back as the tool's result; a tool with an invalid name or schema is left out", async (t) => {
    const { out, reqs } = await run("IntegTool", /^ev (completed|failed)/, 30 * 1000);
    t.diagnostic(J({ out, reqs }));
    assert.ok(out.includes(`ev toolcall <${J({ name: "get_number", arguments: J({ which: "x" }) })}> state 0`), J(out));
    assert.equal(out.at(-1), `ev completed <The tool said {"number":42}> state 0`);
    assert.deepEqual(
      reqs[0].body.tools.map((x) => x.function.name),
      ["get_number"],
    );
    assert.deepEqual(reqs[0].body.tools[0], {
      type: "function",
      function: {
        name: "get_number",
        description: "Returns a number for the probe",
        parameters: { type: "object", properties: { which: { type: "string" } }, required: ["which"] },
      },
    });
    assert.equal(reqs[0].body.tool_choice, "auto");
    assert.deepEqual(reqs[1].body.messages.at(-1), {
      role: "tool",
      tool_call_id: "call_1",
      content: J({ number: 42 }),
    });
  });

  test("a tool's result given with a MIME type: the tool message says an image follows, and a user message after it holds the image", async (t) => {
    const { out, reqs } = await run("IntegToolImage", /^ev (completed|failed)|toolimage error/, 30 * 1000);
    t.diagnostic(J({ out, reqs: reqs.map((r) => r.body.messages.slice(-2)) }));
    assert.equal(reqs.length, 2);
    const [tool, user] = reqs[1].body.messages.slice(-2);
    assert.equal(tool.role, "tool");
    assert.deepEqual(JSON.parse(tool.content), {
      ok: true,
      mime_type: "image/png",
      message: "Image returned by tool; see the following attached image.",
    });
    assert.equal(user.role, "user");
    assert.equal(user.content[1].type, "image_url");
    assert.match(user.content[1].image_url.url, /^data:image\/png;base64,iVBOR/);
  });

  test("an image attachment: the user message holds the text and the image as a data: URL", async (t) => {
    const { out, reqs } = await run("IntegImage", /^ev (completed|failed)|image error/);
    t.diagnostic(J({ out, reqs }));
    const content = reqs[0].body.messages.at(-1).content;
    assert.equal(content[0].type, "text");
    assert.equal(content[1].type, "image_url");
    assert.match(content[1].image_url.url, /^data:image\/png;base64,iVBOR/);
  });

  test("an attachment of an unsupported type: Failed with the reason, and no request", async (t) => {
    const { out, reqs } = await run("IntegBadImage", /^ev (completed|failed)|badimage error/);
    t.diagnostic(J(out));
    assert.equal(reqs.length, 0);
    assert.equal(
      out.at(-1),
      "ev failed <Image attachment 1: unsupported image type (use PNG, JPEG, WebP or GIF)> state 0",
    );
  });

  test("Cancel while the reply streams: Cancelled, and no Completed", async (t) => {
    const { out } = await run("IntegCancel", /^ev (cancelled|completed|failed)|cancel error/);
    await sleep(1000);
    t.diagnostic(J(out));
    assert.equal(out.at(-1), "ev cancelled state 0");
    assert.ok(!out.some((l) => /^ev (completed|failed)/.test(l)), J(out));
  });

  test("after Cancel the conversation can be asked again", async (t) => {
    const { out } = await run("IntegAgain", /^ev (completed|failed)|again error/);
    t.diagnostic(J(out));
    assert.equal(out.at(-1), "ev completed <Again from fake.> state 0");
  });

  test("an Ask while the conversation answers another does nothing: no error, no event, no request", async (t) => {
    const { out, reqs } = await run("IntegTwice", /^asked twice|twice error/);
    await sleep(2000);
    const after = noLens(await lines(null)).slice(-4);
    t.diagnostic(J({ out, reqs: reqs.map((r) => r.body.messages.at(-1).content), after }));
    assert.ok(out.includes("asked twice state 0"), J(out));
    assert.equal(reqs.length, 1);
    assert.equal(service.requests.slice(-1)[0].body.messages.at(-1).content, "slow please");
    assert.ok(!after.some((l) => /^ev (completed|failed)/.test(l)), J(after));
    await press("IntegCancelOnly", /^ev cancelled/);
  });

  test("Close: State is 2, Closed; an Ask after it raises no error, and Failed says the conversation is unknown", async (t) => {
    const mark = await consoleMark(c);
    await click(c, "addinButton-IntegClose");
    await waitLine(mark, /^ev failed/);
    const out = await lines(mark);
    t.diagnostic(J(out));
    assert.equal(out[0], "closed state 2");
    assert.equal(out[1], "asked state 2");
    assert.match(out[2], /^ev failed <Unknown conversation: \d+> state 2$/);
  });

  test("an endpoint written as the dialog's example shows it, ending /chat/completions: the request goes to .../chat/completions/chat/completions, and Failed has the service's answer (an IDE defect)", async (t) => {
    // ai-endpoint-example-doubled-path: the Endpoint URL box's example is the whole request address,
    // and the IDE adds /chat/completions to the endpoint
    const { out, reqs } = await run("IntegSecond", /^ev (completed|failed)|second error|start error/);
    t.diagnostic(J({ out, reqs: reqs.map((r) => r.url) }));
    assert.deepEqual(
      reqs.map((r) => r.url),
      ["/v1/chat/completions/chat/completions"],
    );
    assert.equal(out.at(-1), "ev failed <HTTP 404: not found here> state 0");
  });

  // Last, since turning the three back on together has ended the IDE's page (WIP.BugHunt.md);
  // integration-toggle.test.mjs turns each off and on alone. The compiler restarts above gave the
  // add-in a new command, so its CommandID is read again.
  test("Enabled = False on the providers: they are not called, the IDE's own hover still shows, and the lens goes", async (t) => {
    const all = await lines(null);
    commandId = all.findLast((l) => l.startsWith("command ")).split(" ")[2];
    await openFile(c, MAIN);
    await sleep(1500);
    const out = await press("IntegToggle", /^toggle(d| error)/);
    await sleep(1500);
    const mark = await consoleMark(c);
    await restMouse(c, 4, 18);
    await sleep(2500);
    const text = await hoverText(c);
    const got = await lines(mark);
    const drawn = (await lenses()).filter((x) => x.shown && /ProbeLens/.test(x.text)).map((x) => x.text);
    t.diagnostic(J({ out, got, text, drawn }));
    await mouseAway(c);
    toggledOff = out[0];
    assert.ok(out[0].startsWith("toggled to False: hover False lens False"), J(out));
    assert.deepEqual(got, []);
    assert.match(text ?? "", /FindTheNeedle/);
    assert.doesNotMatch(text ?? "", /ProbeHover/);
    assert.deepEqual(drawn, []);
  });

  test("SourceCommand.Enabled = False reads back True (an IDE defect)", (t) => {
    // sourcecommand-enabled-reads-true: the Property Let removes the command, but Get still answers True
    t.diagnostic(J(toggledOff));
    assert.match(toggledOff, /command True$/);
  });

  test("SourceCommand.Enabled = False removes the command: Monaco has no command of its CommandID", async (t) => {
    const ran = await c.evaluate(
      `Promise.resolve(editor._commandService.executeCommand(${J(commandId)}, "page")).then(() => "ran", (e) => String(e))`,
      { awaitPromise: true },
    );
    t.diagnostic(ran);
    assert.equal(ran, `Error: command '${commandId}' not found`);
  });

  return () => service.stop();
});
