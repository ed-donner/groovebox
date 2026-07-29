import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the complete four-voice groovebox", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(
    html,
    /<title>Groovebox — Four Voice Spectral Performance<\/title>/i,
  );
  assert.match(html, /GROOVEBOX/);
  assert.match(html, /NEON TIDES/);
  assert.match(html, /VELVET TRANSIT/);
  assert.match(html, /SOLAR FLARE/);
  assert.match(html, /PARALLAX BLOOM/);
  assert.match(html, /SPECTRAL MOTION/);
  assert.match(html, />BLOOM</);
  assert.match(html, /PULSE/);
  assert.match(html, /SUBLINE/);
  assert.match(html, /AETHER/);
  assert.match(html, /SPARK/);
  assert.match(html, /16–STEP MEMORY/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("ships the original audio engine, patches, and all interactive controls", async () => {
  const [page, layout, css, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /new AudioContextClass/);
  assert.match(page, /scheduleDrum/);
  assert.match(page, /scheduleBass/);
  assert.match(page, /schedulePad/);
  assert.match(page, /scheduleLead/);
  assert.match(page, /scheduleMasterMotion/);
  assert.match(page, /createSaturator/);
  assert.match(page, /setInterval\(scheduleLoop, 25\)/);
  assert.match(page, /toggleStep/);
  assert.match(page, /toggleMute/);
  assert.match(page, /updateMasterFx/);
  assert.match(page, /triggerBloom/);
  assert.match(page, /previewVoice/);
  assert.match(page, /DEFAULT_PATCHES/);
  assert.match(layout, /Groovebox — Four Voice Spectral Performance/);
  assert.match(layout, /openGraph/);
  assert.match(layout, /twitter/);
  assert.match(css, /grid-template-columns:\s*repeat\(2/);
  assert.match(css, /height:\s*100dvh/);
  assert.match(css, /\.spectral-rack/);
  assert.match(css, /\.bloom-button/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await assert.rejects(access(new URL("../app/_sites-preview", import.meta.url)));
  await assert.rejects(access(new URL("../public/_sites-preview", templateRoot)));
});
