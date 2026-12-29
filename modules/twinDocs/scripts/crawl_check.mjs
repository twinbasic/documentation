// External-link crawler for a deployed site. Starts at a URL,
// recursively GETs every same-origin/same-basepath page, extracts the
// links the build's check follows (forEachLink, builder/link-check.mjs),
// and verifies each link responds 2xx (HEAD for cross-origin, GET for
// same-origin since we need the HTML anyway). A request that fails before
// any response arrives is tried twice more before its link is reported; a
// page whose body breaks off, or is still arriving when --timeout runs out,
// is reported at once.
//
// Usage:
//   node scripts/crawl_check.mjs <start-url> [--concurrency N] [--timeout MS]
//   node scripts/crawl_check.mjs <start-url> --skip-external
//
// Exits 0 if every link is reachable and every anchor exists, 1 if a link
// is broken or an anchor is missing, 2 on a usage error or a crash. It sets
// process.exitCode rather than calling process.exit, which on Windows can
// abort on a libuv assertion after a crawl and exit with a crash code.

import { Parser } from "htmlparser2";
import { forEachLink } from "../builder/link-check.mjs";
import { splitFragment } from "../builder/url.mjs";
import { numberOption, parseCli, printHelpAndExit, urlOption, withUsageError } from "../lib/cli.mjs";
import { engineRel } from "../lib/repo-paths.mjs";

const USAGE = `usage: node ${engineRel("scripts/crawl_check.mjs")} <start-url> [--concurrency N] [--timeout MS] [--skip-external] [-h, --help]

Crawls a deployed site from <start-url> and checks that every link responds 2xx
and every anchor exists.

  --concurrency N  requests at once (default 10)
  --timeout MS     give up on a request after this long (default 15000)
  --skip-external  do not check links to other sites
  -h, --help       print this text and exit

Exit codes:
  0  every link is reachable and every anchor exists
  1  a link is broken or an anchor is missing
  2  a refused command line, or a crash`;

const { values, positionals } = withUsageError(
  () =>
    parseCli(process.argv.slice(2), {
      options: {
        concurrency: { type: "string", default: "10" },
        timeout: { type: "string", default: "15000" },
        "skip-external": { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
      positionals: { min: 0, max: 1 },
      stopAt: ["help"],
    }),
  { format: (err) => `${err.message}\n${USAGE}` },
);
if (values.help) printHelpAndExit(USAGE);
const startArg = positionals[0];
const skipExternal = values.skipExternal;
if (!startArg) {
  console.error(USAGE);
  process.exit(2);
}

// AbortSignal.timeout's timer fires at once for more than 2147483647 ms.
const { concurrency, timeoutMs, startUrl } = withUsageError(
  () => ({
    concurrency: numberOption(values.concurrency, { option: "--concurrency", integer: true, min: 1 }),
    timeoutMs: numberOption(values.timeout, { option: "--timeout", integer: true, min: 1, max: 2147483647 }),
    startUrl: urlOption(startArg, { option: "<start-url>" }),
  }),
  { format: (err) => `${err.message}\n${USAGE}` },
);
const origin = startUrl.origin;
const basePath = startUrl.pathname.endsWith("/") ? startUrl.pathname : startUrl.pathname + "/";

const SKIP_SCHEMES = /^(mailto:|tel:|javascript:|data:|ftp:)/i;
const FRAGMENT_TARGETS = new Map(); // url (no fragment) -> Set of ids found

const crawlQueue = [startUrl.href];
const crawled = new Set();
const linkStatus = new Map(); // url -> { ok, status, error?, redirected? }
const linkSources = new Map(); // url -> Set of source pages
const linkFragments = new Map(); // url (no fragment) -> Set of [fragment, source]

function shouldSkip(href) {
  if (!href) return true;
  if (href.startsWith("#")) return true;
  if (SKIP_SCHEMES.test(href)) return true;
  return false;
}

function isCrawlable(url) {
  return url.origin === origin && url.pathname.startsWith(basePath);
}

// A request that fails before any response arrives, reset or timed out, is
// tried twice more: a server that closes an idle keep-alive connection just
// as fetch reuses it resets the request. The timeout runs on through the
// body, so it also stops a body that stalls after its headers.
const RETRIES = 2;

async function fetchWithRetry(url, options) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs), redirect: "follow" });
    } catch (e) {
      if (attempt === RETRIES) throw e;
    }
  }
}

function errorText(e) {
  return e.name === "TimeoutError" ? "timeout" : e.message;
}

// A response body left unread keeps its connection busy, and the process
// alive after the report; cancel every body that is not read.
function discardBody(res) {
  return res.body?.cancel().catch(() => {});
}

async function checkUrl(url) {
  if (linkStatus.has(url)) return linkStatus.get(url);
  let result;
  try {
    let res = await fetchWithRetry(url, { method: "HEAD" });
    if (res.status === 405 || res.status === 501) {
      await discardBody(res);
      res = await fetchWithRetry(url, { method: "GET" });
    }
    await discardBody(res);
    result = {
      ok: res.ok,
      status: res.status,
      redirected: res.redirected ? res.url : null,
    };
  } catch (e) {
    result = { ok: false, status: 0, error: errorText(e) };
  }
  linkStatus.set(url, result);
  return result;
}

function extractFromHtml(html) {
  const links = [];
  const ids = new Set();
  const parser = new Parser({
    onopentag(name, attrs) {
      if (attrs.id) ids.add(attrs.id);
      if (attrs.name && (name === "a" || name === "input")) ids.add(attrs.name);
      forEachLink(name, attrs, (url) => links.push(url));
    },
  });
  parser.write(html);
  parser.end();
  return { links, ids };
}

async function crawlOne(url) {
  let res;
  try {
    res = await fetchWithRetry(url, { method: "GET" });
  } catch (e) {
    linkStatus.set(url, { ok: false, status: 0, error: errorText(e) });
    return;
  }
  linkStatus.set(url, {
    ok: res.ok,
    status: res.status,
    redirected: res.redirected ? res.url : null,
  });
  const ct = res.headers.get("content-type") || "";
  if (!res.ok || (!ct.includes("text/html") && !ct.includes("xhtml"))) {
    await discardBody(res);
    return;
  }

  // A body that breaks off or times out is not retried, since the server
  // has answered, and not parsed: the page is reported broken instead.
  let html;
  try {
    html = await res.text();
  } catch (e) {
    linkStatus.set(url, { ok: false, status: res.status, error: `body: ${errorText(e)}` });
    return;
  }
  const { links, ids } = extractFromHtml(html);

  // Index ids on the final (redirected) URL so fragment links resolve.
  FRAGMENT_TARGETS.set(res.url.split("#")[0], ids);
  FRAGMENT_TARGETS.set(url, ids);

  for (const rawHref of links) {
    if (shouldSkip(rawHref)) continue;
    let abs;
    try {
      abs = new URL(rawHref, res.url);
    } catch {
      continue;
    }
    if (abs.protocol !== "http:" && abs.protocol !== "https:") continue;

    const [bare, frag] = splitFragment(abs.href);

    if (!linkSources.has(bare)) linkSources.set(bare, new Set());
    linkSources.get(bare).add(url);

    if (frag) {
      if (!linkFragments.has(bare)) linkFragments.set(bare, []);
      linkFragments.get(bare).push({ frag, source: url });
    }

    if (isCrawlable(abs)) {
      if (!crawled.has(bare)) crawlQueue.push(bare);
    }
  }
}

async function workerPool(items, fn, n) {
  let i = 0;
  const workers = [];
  for (let k = 0; k < n; k++) {
    workers.push(
      (async () => {
        while (i < items.length) {
          const idx = i++;
          await fn(items[idx]);
        }
      })(),
    );
  }
  await Promise.all(workers);
}

async function main() {
  const t0 = Date.now();
  process.stderr.write(`Crawling ${startUrl.href}\n`);
  process.stderr.write(`  origin=${origin}  basePath=${basePath}  concurrency=${concurrency}\n\n`);

  // Phase 1: BFS crawl same-origin pages.
  while (crawlQueue.length > 0) {
    const batch = [];
    while (crawlQueue.length > 0 && batch.length < concurrency * 4) {
      const u = crawlQueue.shift();
      if (crawled.has(u)) continue;
      crawled.add(u);
      batch.push(u);
    }
    if (batch.length === 0) continue;
    process.stderr.write(`  [crawl] ${crawled.size} pages discovered, processing batch of ${batch.length}...\n`);
    await workerPool(batch, crawlOne, concurrency);
  }

  // Phase 2: check every external link that hasn't been visited.
  const toCheck = [];
  for (const url of linkSources.keys()) {
    if (linkStatus.has(url)) continue;
    if (skipExternal && new URL(url).origin !== origin) continue;
    toCheck.push(url);
  }
  if (toCheck.length > 0) {
    process.stderr.write(`\n  [check] ${toCheck.length} external links to verify...\n`);
    await workerPool(toCheck, checkUrl, concurrency);
  }

  // Report.
  const broken = [];
  const fragmentMisses = [];
  for (const [url, status] of linkStatus) {
    if (!status.ok) {
      const sources = [...(linkSources.get(url) || [])];
      broken.push({ url, status, sources });
    }
  }
  for (const [bare, frags] of linkFragments) {
    const ids = FRAGMENT_TARGETS.get(bare);
    if (!ids) continue; // not crawled (external) -- skip fragment check
    const seen = new Set();
    for (const { frag, source } of frags) {
      if (ids.has(frag)) continue;
      const key = `${bare}#${frag}<-${source}`;
      if (seen.has(key)) continue;
      seen.add(key);
      fragmentMisses.push({ url: bare, frag, source });
    }
  }

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(``);
  console.log(`Crawl complete in ${elapsed}s:`);
  console.log(`  Pages crawled:    ${crawled.size}`);
  console.log(`  Unique links:     ${linkSources.size}`);
  console.log(`  Status checks:    ${linkStatus.size}`);
  console.log(`  Broken links:     ${broken.length}`);
  console.log(`  Missing anchors:  ${fragmentMisses.length}`);

  if (broken.length > 0) {
    broken.sort((a, b) => a.url.localeCompare(b.url));
    console.log(`\nBroken links:`);
    for (const b of broken) {
      const tag = b.status.error ? `ERR  ${b.status.error}` : `${b.status.status}`;
      console.log(`  [${tag}] ${b.url}`);
      const srcs = b.sources.slice().sort();
      for (const s of srcs.slice(0, 5)) console.log(`         on: ${s}`);
      if (srcs.length > 5) console.log(`         ... and ${srcs.length - 5} more`);
    }
  }

  if (fragmentMisses.length > 0) {
    fragmentMisses.sort((a, b) => (a.url + a.frag).localeCompare(b.url + b.frag));
    console.log(`\nMissing fragments:`);
    for (const f of fragmentMisses) {
      console.log(`  ${f.url}#${f.frag}`);
      console.log(`         on: ${f.source}`);
    }
  }

  process.exitCode = broken.length > 0 || fragmentMisses.length > 0 ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 2;
});
