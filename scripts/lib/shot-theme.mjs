// The theme the IDE's page is in, and its size and density, for shoot_docs.mjs.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

import { IDE_SIZE, SCALE } from "./shot-geometry.mjs";
import { resetUi } from "./shot-menus.mjs";
import { frames, quiet } from "./shot-page.mjs";
import { waitFor } from "./tb-input.mjs";

const THEME_COMMAND = { dark: "tbTheme_SwitchToDarkMode", light: "tbTheme_SwitchToLightMode" };
export const THEME_NAME = { dark: "dark", light: "Light" };

// Whether the IDE's page is in a dark theme: its panels' colour is dark.
export const pageIsDark = (c) =>
  c.evaluate(`(() => {
  const p = document.createElement("div");
  p.style.background = "var(--themeGeneralPanelBackColor)";
  document.body.appendChild(p);
  const [r, g, b] = getComputedStyle(p).backgroundColor.match(/\\d+/g).map(Number);
  p.remove();
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
})()`);

// The IDE in `theme` (dark or light), switched by its own command as the Window menu's
// Theme submenu switches it, once the page shows it: the panels' colour, the page's images
// and its fonts loaded, and two frames on. The page's call that would save the theme is
// one PAGE_DEFAULTS has made do nothing.
export async function ensureTheme(c, theme) {
  const want = theme === "dark";
  if ((await pageIsDark(c)) === want) return;
  await c.evaluate(`executeIdeCommand(${JSON.stringify(THEME_COMMAND[theme])})`);
  if (!(await waitFor(c, async () => (await pageIsDark(c)) === want, { timeout: 10000 }))) {
    throw new Error(`the IDE did not switch to the ${THEME_NAME[theme]} theme`);
  }
  const loaded = `document.fonts.status === "loaded" && [...document.images].every((i) => i.complete)`;
  if (!(await waitFor(c, () => c.evaluate(loaded), { timeout: 10000, interval: 100 }))) {
    throw new Error(`the page's images did not load in the ${THEME_NAME[theme]} theme`);
  }
  await frames(c);
}

// The page at its fixed size and density, IDE_SIZE at SCALE. The page names its scale in a
// class of the body, scale100 at 100%, once, when it has loaded, and draws some icons
// from it (New Project's tiles take 32 px ones at scale100, 48 px ones else): so the
// density changes only once the class is there, and the class must be scale100. An IDE
// opened with no project is attached to before the page has loaded.
export async function fixPageSize(c) {
  const scale = await waitFor(c, () => c.evaluate(`document.body?.className.match(/\\bscale\\d+\\b/)?.[0] ?? null`), {
    timeout: 60000,
    interval: 100,
  });
  if (scale !== "scale100") throw new Error(`the IDE's page is at ${scale ?? "no scale"}, not scale100`);
  await c.send("Emulation.setDeviceMetricsOverride", { ...IDE_SIZE, deviceScaleFactor: SCALE, mobile: false });
  await quiet(c);
  await frames(c);
}

// Runs `fn` with the page at another size, and puts it back.
export async function atSize(c, width, height, fn) {
  await resetUi(c);
  try {
    await c.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: SCALE, mobile: false });
    await frames(c);
    return await fn();
  } finally {
    await c.send("Emulation.setDeviceMetricsOverride", { ...IDE_SIZE, deviceScaleFactor: SCALE, mobile: false });
    await frames(c);
  }
}
