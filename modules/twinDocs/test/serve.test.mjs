// Unit tests for what the dev server sends: builder/static-files.mjs's handler over a
// small tree in a temporary folder, and builder/live-reload.mjs's script, which has to run
// under a page's own Content-Security-Policy. No build, no browser.
//
//     node --test test/serve.test.mjs

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { injectReloadScript, RELOAD_PATH } from "../builder/live-reload.mjs";
import { createStaticHandler } from "../builder/static-files.mjs";

const hashOf = (html) => {
  const script = /<script>([^<]*)<\/script><\/body>/.exec(html)[1];
  return `'sha256-${createHash("sha256").update(script).digest("base64")}'`;
};

describe("injectReloadScript", () => {
  const page = (head) => `<html><head>${head}</head><body>x</body></html>`;
  const meta = (policy) => `<meta http-equiv="Content-Security-Policy" content="${policy}" />`;

  test("the script goes before the last </body>, and a page without one is left as it is", () => {
    const html = injectReloadScript(page(""));
    assert.ok(html.startsWith("<html><head></head><body>x<script>"));
    assert.ok(html.endsWith("</script></body></html>"));
    assert.ok(html.includes(RELOAD_PATH));
    assert.equal(injectReloadScript("<svg></svg>"), "<svg></svg>");
  });

  test("a policy that names its scripts allows this one by its hash, beside its own", () => {
    const html = injectReloadScript(page(meta("default-src 'self'; script-src 'self' 'sha256-own='; img-src 'self'")));
    assert.ok(html.includes(`script-src ${hashOf(html)} 'self' 'sha256-own='; img-src`));
  });

  test("prose that names script-src is not taken for the policy", () => {
    const html = injectReloadScript(page(`${meta("default-src 'self'")}<title>script-src 'self'</title>`));
    assert.ok(html.includes("<title>script-src 'self'</title>"));
  });
});

describe("createStaticHandler", () => {
  const root = mkdtempSync(path.join(tmpdir(), "tb-serve-"));
  const servers = [];
  const start = async (options) => {
    const server = createServer(createStaticHandler(root, options));
    servers.push(server);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    return (url) => fetch(`http://127.0.0.1:${server.address().port}${url}`, { redirect: "manual" });
  };
  const write = process.stderr.write;

  before(() => {
    mkdirSync(path.join(root, "en"));
    writeFileSync(path.join(root, "en/index.html"), "<body>en</body>");
    writeFileSync(path.join(root, "404.html"), "<body>gone</body>");
    writeFileSync(path.join(root, "site.webmanifest"), "{}");
    // The handler logs each miss.
    process.stderr.write = () => true;
  });
  after(() => {
    process.stderr.write = write;
    for (const server of servers) server.close();
    rmSync(root, { recursive: true, force: true });
  });

  test("a miss is answered with the page named for it, transformed as the others are", async () => {
    const get = await start({ notFoundPage: "404.html", transformHtml: (html) => html.toUpperCase() });
    const miss = await get("/nothing/");
    assert.equal(miss.status, 404);
    assert.match(miss.headers.get("content-type"), /^text\/html/);
    assert.equal(await miss.text(), "<BODY>GONE</BODY>");
    assert.equal((await get("/en/")).status, 200);
  });

  test("a miss is a line of text with no such page, named or there", async () => {
    for (const options of [undefined, { notFoundPage: "absent.html" }]) {
      const miss = await (await start(options))("/nothing/");
      assert.equal(miss.status, 404);
      assert.equal(await miss.text(), "404 Not Found\n");
    }
  });

  test("a folder redirects to its slash form, and a manifest has its type", async () => {
    const get = await start();
    const folder = await get("/en");
    assert.deepEqual([folder.status, folder.headers.get("location")], [301, "/en/"]);
    assert.match((await get("/site.webmanifest")).headers.get("content-type"), /^application\/manifest\+json/);
  });
});
