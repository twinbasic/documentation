// What serve (serve.mjs) puts into each page it sends, so that the browser reloads it after
// a rebuild. The page on disk never has it.

import { createHash } from "node:crypto";

/** Where the page listens for the event (lib/sse.mjs). */
export const RELOAD_PATH = "/_tbdocs/reload";

// The stream opens again by itself after a server that went away comes back, and the page
// may then be of an older build, so that is a reload too. A browser that gives up on a
// refused connection leaves the source closed, and a new one is made.
const RELOAD_JS =
  `(()=>{let lost=false;const listen=()=>{const es=new EventSource('${RELOAD_PATH}');` +
  `es.addEventListener('reload',()=>location.reload());` +
  `es.addEventListener('open',()=>{if(lost)location.reload();});` +
  `es.addEventListener('error',()=>{lost=true;if(es.readyState===2)setTimeout(listen,1000);});};listen();})();`;
const RELOAD_HASH = `'sha256-${createHash("sha256").update(RELOAD_JS).digest("base64")}'`;

const POLICY_META = '<meta http-equiv="Content-Security-Policy"';
const SCRIPT_SRC = "script-src ";

// A page whose own policy names what scripts may run would refuse the one added here, so
// its hash joins the policy's script-src.
function allowReloadScript(html) {
  const meta = html.indexOf(POLICY_META);
  const end = html.indexOf(">", meta);
  const at = meta < 0 ? -1 : html.indexOf(SCRIPT_SRC, meta);
  if (at < 0 || at > end) return html;
  const sources = at + SCRIPT_SRC.length;
  return `${html.slice(0, sources)}${RELOAD_HASH} ${html.slice(sources)}`;
}

/** `html` with the script before its last </body>, or as it is when it has none. */
export function injectReloadScript(html) {
  const idx = html.lastIndexOf("</body>");
  if (idx === -1) return html;
  return allowReloadScript(`${html.slice(0, idx)}<script>${RELOAD_JS}</script>${html.slice(idx)}`);
}
