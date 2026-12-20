// A press of the mouse or of a key in a running twinBASIC IDE's page, as a person makes it, and
// waiting for what the page does then: the calls every tool that operates the IDE starts from.
// tb-operate.mjs says why input is real CDP events, and passes these on with its own; a click on
// an element, found and checked, is tb-click.mjs's.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

/** Resolves after `ms` milliseconds. */
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ mouse

/** A real left click at a point: the pointer moves there, presses and releases. */
export async function clickAt(c, x, y, { clickCount = 1 } = {}) {
  await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  for (const type of ["mousePressed", "mouseReleased"]) {
    await c.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount });
  }
}

// ------------------------------------------------------------------ keyboard

// What a US keyboard sends for each key: DOM key, DOM code and Windows virtual
// key code. The IDE names an add-in shortcut's letters from `code` and every
// other key from `key` (WIP.HelpAddin.md, Keyboard shortcuts), so both must
// be what a real keyboard gives.
const NAMED = {
  Enter: ["Enter", 13, "\r"],
  Tab: ["Tab", 9, "\t"],
  Backspace: ["Backspace", 8],
  Escape: ["Escape", 27],
  Delete: ["Delete", 46],
  Home: ["Home", 36],
  End: ["End", 35],
  PageUp: ["PageUp", 33],
  PageDown: ["PageDown", 34],
  ArrowLeft: ["ArrowLeft", 37],
  ArrowUp: ["ArrowUp", 38],
  ArrowRight: ["ArrowRight", 39],
  ArrowDown: ["ArrowDown", 40],
  Insert: ["Insert", 45],
};
const PUNCTUATION = {
  // unshifted, shifted, code, virtual key
  " ": [" ", " ", "Space", 32],
  "`": ["`", "~", "Backquote", 192],
  "-": ["-", "_", "Minus", 189],
  "=": ["=", "+", "Equal", 187],
  "[": ["[", "{", "BracketLeft", 219],
  "]": ["]", "}", "BracketRight", 221],
  "\\": ["\\", "|", "Backslash", 220],
  ";": [";", ":", "Semicolon", 186],
  "'": ["'", '"', "Quote", 222],
  ",": [",", "<", "Comma", 188],
  ".": [".", ">", "Period", 190],
  "/": ["/", "?", "Slash", 191],
};
const DIGIT_SHIFTED = ")!@#$%^&*(";
const MODIFIERS = [
  // name, key, code, virtual key, CDP modifier bit; pressed in this order
  ["ctrl", "Control", "ControlLeft", 17, 2],
  ["shift", "Shift", "ShiftLeft", 16, 8],
  ["alt", "Alt", "AltLeft", 18, 1],
];

// The key a character comes from, and whether it takes Shift.
function keyFor(name) {
  if (NAMED[name]) {
    const [code, vk, text] = NAMED[name];
    return { key: name, code, vk, text, shift: false };
  }
  const f = /^F([1-9]|1[0-2])$/.exec(name);
  if (f) return { key: name, code: name, vk: 111 + Number(f[1]), shift: false };
  if (name.length !== 1) throw new Error(`no such key: ${JSON.stringify(name)}`);
  if (/[a-z]/.test(name))
    return {
      key: name,
      code: `Key${name.toUpperCase()}`,
      vk: name.toUpperCase().charCodeAt(0),
      text: name,
      shift: false,
    };
  if (/[A-Z]/.test(name)) return { key: name, code: `Key${name}`, vk: name.charCodeAt(0), text: name, shift: true };
  if (/[0-9]/.test(name)) return { key: name, code: `Digit${name}`, vk: name.charCodeAt(0), text: name, shift: false };
  const d = DIGIT_SHIFTED.indexOf(name);
  if (d >= 0) return { key: name, code: `Digit${d}`, vk: 48 + d, text: name, shift: true };
  for (const [plain, shifted, code, vk] of Object.values(PUNCTUATION)) {
    if (name === plain) return { key: name, code, vk, text: name, shift: false };
    if (name === shifted) return { key: name, code, vk, text: name, shift: true };
  }
  throw new Error(`no key on a US keyboard types ${JSON.stringify(name)}`);
}

/**
 * Press and release one key, as a keyboard does: each modifier goes down,
 * then the key goes down and up, then the modifiers come up in reverse. The
 * whole press takes a few milliseconds, well inside the 500 ms the IDE allows
 * between an add-in shortcut's key-down and key-up.
 *
 * @param {string} name     a character ("d", "D", "!"), "F1" to "F12", or a
 *                          named key: Enter, Tab, Backspace, Escape, Delete,
 *                          Home, End, PageUp, PageDown, Insert and the arrows
 * @param {object} [mods]   { ctrl, shift, alt }; Shift is added by itself for a
 *                          character that needs it
 */
export async function pressKey(c, name, { ctrl = false, shift = false, alt = false } = {}) {
  const k = keyFor(name);
  const held = MODIFIERS.filter(([m]) => ({ ctrl, shift: shift || k.shift, alt })[m]);
  let bits = 0;
  for (const [, key, code, vk, bit] of held) {
    bits |= bit;
    await c.send("Input.dispatchKeyEvent", {
      type: "rawKeyDown",
      key,
      code,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
      modifiers: bits,
    });
  }
  // A key that types something sends its text with the key-down, which is
  // what makes it appear in an input; Ctrl or Alt held means a command, not text.
  const text = k.text !== undefined && !ctrl && !alt ? k.text : undefined;
  const base = { key: k.key, code: k.code, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk, modifiers: bits };
  await c.send(
    "Input.dispatchKeyEvent",
    text !== undefined ? { ...base, type: "keyDown", text, unmodifiedText: text } : { ...base, type: "rawKeyDown" },
  );
  await c.send("Input.dispatchKeyEvent", { ...base, type: "keyUp" });
  for (const [, key, code, vk, bit] of held.slice().reverse()) {
    bits &= ~bit;
    await c.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key,
      code,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
      modifiers: bits,
    });
  }
}

/**
 * Type text into whatever has the focus, one key press per character, so that
 * every key-down and key-up reaches the page --- an add-in listening for
 * "keyup", as Sample 15's search box does, sees each one. Line breaks are
 * pressed as Enter. Only what a US keyboard types: any other character throws.
 */
export async function typeText(c, text, { delay = 0 } = {}) {
  for (const ch of text.replace(/\r\n/g, "\n")) {
    await pressKey(c, ch === "\n" ? "Enter" : ch);
    if (delay) await sleep(delay);
  }
}

// ------------------------------------------------------------------ waiting

/**
 * Wait until a condition over the page holds: `check` is called with the
 * connection until it returns something truthy, which is returned. Null when
 * the time runs out.
 */
export async function waitFor(c, check, { timeout = 10 * 1000, interval = 200 } = {}) {
  const until = Date.now() + timeout;
  for (;;) {
    const v = await check(c);
    if (v) return v;
    if (Date.now() >= until) return null;
    await sleep(interval);
  }
}

// A right-click at a point of the page, as a person makes it: the mouse moved there first.
export async function rightClickAt(c, x, y) {
  await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await c.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "right", buttons: 2, clickCount: 1 });
  await c.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "right", buttons: 0, clickCount: 1 });
}
