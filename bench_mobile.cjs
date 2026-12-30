"use strict";
// Reproducible mobile performance benchmark for LoVe Gift (Playwright + local Chrome).
// Run:
//   $env:NODE_PATH="C:\Users\user\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules"
//   node bench_mobile.cjs --label before --runs 30 --hypotheses

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { performance } = require("node:perf_hooks");
const { chromium, devices } = require("playwright");

const ROOT = __dirname;
const PROFILES = ["iPhone 13", "iPad (gen 7)", "Pixel 5"];
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8"
};

function parseArgs(argv) {
  const args = { label: "run", runs: 30, hypotheses: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--label" && argv[i + 1]) {
      args.label = argv[++i];
    } else if (a === "--runs" && argv[i + 1]) {
      args.runs = Math.max(1, parseInt(argv[++i], 10) || 30);
    } else if (a === "--hypotheses") {
      args.hypotheses = true;
    }
  }
  return args;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
        let pathname = decodeURIComponent(reqUrl.pathname);
        if (pathname === "/") pathname = "/index.html";
        const filePath = path.resolve(ROOT, "." + pathname);
        if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
        fs.stat(filePath, (err, stat) => {
          if (err || !stat.isFile()) {
            res.writeHead(404);
            res.end("Not found");
            return;
          }
          const ext = path.extname(filePath).toLowerCase();
          res.writeHead(200, {
            "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
            "Content-Length": stat.size,
            "Cache-Control": "public, max-age=600"
          });
          fs.createReadStream(filePath).pipe(res);
        });
      } catch (e) {
        res.writeHead(500);
        res.end(String(e));
      }
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

function rankAt(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.max(0, Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function summarizeValues(values) {
  const valid = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  if (!valid.length) return { count: 0, min: null, median: null, p95: null, max: null, mean: null };
  const sum = valid.reduce((acc, v) => acc + v, 0);
  return {
    count: valid.length,
    min: Number(valid[0].toFixed(2)),
    median: rankAt(valid, 0.5),
    p95: rankAt(valid, 0.95),
    max: Number(valid[valid.length - 1].toFixed(2)),
    mean: Number((sum / valid.length).toFixed(2))
  };
}

function summarizeRuns(runs) {
  const okRuns = runs.filter((r) => !r.error);
  const failures = runs.filter((r) => r.error).map((r) => ({ run: r.run, error: r.error }));
  const keys = [
    "readyWallMs",
    "readyPageMs",
    "htmlEndMs",
    "scriptsEndMs",
    "dclStartMs",
    "dclEndMs",
    "dclDurationMs",
    "wrapGlbStartMs",
    "wrapGlbEndMs",
    "wrapGlbDurationMs",
    "roseGlbStartMs",
    "roseGlbEndMs",
    "roseGlbDurationMs",
    "glbDownloadEndMs",
    "glbParseToReadyMs",
    "scrollToFirstFrameMs",
    "firstRenderMs"
  ];
  const metrics = {};
  for (const k of keys) {
    metrics[k] = summarizeValues(okRuns.map((r) => r[k]));
  }
  const cacheStats = {
    wrapTransferZeroCount: okRuns.filter((r) => r.wrapGlbTransferSize === 0).length,
    roseTransferZeroCount: okRuns.filter((r) => r.roseGlbTransferSize === 0).length,
    scriptsTransferZeroCount: okRuns.filter((r) => r.scriptsTotalTransferSize === 0).length,
    glbRequestsAvg: okRuns.length
      ? Number((okRuns.reduce((s, r) => s + (r.glbRequestCount || 0), 0) / okRuns.length).toFixed(2))
      : null,
    wasInViewBeforeScrollCount: okRuns.filter((r) => r.wasInViewBeforeScroll).length
  };
  return {
    totalRuns: runs.length,
    okCount: okRuns.length,
    failureCount: failures.length,
    failures,
    cacheStats,
    metrics
  };
}

async function measureSingleRun(context, baseUrl, runIndex, options = {}) {
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.setDefaultTimeout(20000);

  let cdp = null;
  try {
    if (options.slowNetwork) {
      cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: 204800, // ~1.6 Mbps
        uploadThroughput: 96000     // ~750 Kbps
      });
    }

    const navStartWall = performance.now();
    await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => Boolean(
        typeof visualizer3D !== "undefined" &&
        visualizer3D &&
        visualizer3D.glbBouquet &&
        visualizer3D.glbBouquet.loaded &&
        visualizer3D.stemsGroup &&
        visualizer3D.stemsGroup.getObjectByProperty("isMesh", true)
      ),
      null,
      { polling: 10, timeout: 25000 }
    );
    const readyWallMs = performance.now() - navStartWall;

    const timing = await page.evaluate(async () => {
      const readyPageMs = performance.now();
      const nav = performance.getEntriesByType("navigation")[0];
      const resources = performance.getEntriesByType("resource");

      const findRes = (needle) => resources.find((r) => r.name.includes(needle)) || null;
      const scriptNames = ["three.min.js", "GLTFLoader.js", "bouquet3d.js", "script.js"];
      const scriptEntries = scriptNames.map(findRes).filter(Boolean);
      const glbEntries = resources.filter((r) => /\.glb(\?|$)/i.test(r.name));
      const wrapEntry = findRes("bouquet-empty-wrap.glb");
      const roseEntry = findRes("flower-rose.glb");

      const scriptsEndMs = scriptEntries.length
        ? Math.max(...scriptEntries.map((r) => r.responseEnd))
        : null;
      const scriptsTotalTransferSize = scriptEntries.length
        ? scriptEntries.reduce((s, r) => s + (typeof r.transferSize === "number" ? r.transferSize : -1), 0)
        : null;

      const wrapGlbStartMs = wrapEntry ? wrapEntry.startTime : null;
      const wrapGlbEndMs = wrapEntry ? wrapEntry.responseEnd : null;
      const wrapGlbDurationMs = wrapEntry ? wrapEntry.responseEnd - wrapEntry.startTime : null;
      const wrapGlbTransferSize = wrapEntry && typeof wrapEntry.transferSize === "number" ? wrapEntry.transferSize : null;

      const roseGlbStartMs = roseEntry ? roseEntry.startTime : null;
      const roseGlbEndMs = roseEntry ? roseEntry.responseEnd : null;
      const roseGlbDurationMs = roseEntry ? roseEntry.responseEnd - roseEntry.startTime : null;
      const roseGlbTransferSize = roseEntry && typeof roseEntry.transferSize === "number" ? roseEntry.transferSize : null;

      const glbDownloadEndMs =
        wrapGlbEndMs !== null && roseGlbEndMs !== null
          ? Math.max(wrapGlbEndMs, roseGlbEndMs)
          : (wrapGlbEndMs ?? roseGlbEndMs);
      const glbParseToReadyMs = glbDownloadEndMs !== null ? Math.max(0, readyPageMs - glbDownloadEndMs) : null;

      // Measure first render after scrolling #bouquet-display into view
      const wasInViewBeforeScroll = Boolean(visualizer3D.inView);
      const renderer = visualizer3D.renderer;
      const origRender = renderer.render.bind(renderer);
      let firstRenderMs = null;
      let firstRenderEnd = null;
      let resolveRendered;
      const renderedPromise = new Promise((res) => { resolveRendered = res; });
      const safetyTimer = setTimeout(() => resolveRendered(false), 5000);

      renderer.render = function (...args) {
        const t0 = performance.now();
        const out = origRender(...args);
        const t1 = performance.now();
        if (firstRenderMs === null) {
          firstRenderMs = t1 - t0;
          firstRenderEnd = t1;
          clearTimeout(safetyTimer);
          resolveRendered(true);
        }
        return out;
      };

      const stage = document.getElementById("bouquet-display");
      const scrollStart = performance.now();
      if (stage) stage.scrollIntoView({ block: "center" });

      const didRender = await renderedPromise;
      let scrollToFirstFrameMs = null;
      if (didRender) {
        await new Promise((res) => requestAnimationFrame(() => res()));
        scrollToFirstFrameMs = performance.now() - scrollStart;
      }
      renderer.render = origRender;

      const round2 = (v) => (typeof v === "number" && Number.isFinite(v) ? Number(v.toFixed(2)) : null);
      return {
        readyPageMs: round2(readyPageMs),
        htmlEndMs: nav ? round2(nav.responseEnd) : null,
        scriptsEndMs: round2(scriptsEndMs),
        scriptsTotalTransferSize,
        dclStartMs: nav ? round2(nav.domContentLoadedEventStart) : null,
        dclEndMs: nav ? round2(nav.domContentLoadedEventEnd) : null,
        dclDurationMs: nav ? round2(nav.domContentLoadedEventEnd - nav.domContentLoadedEventStart) : null,
        wrapGlbStartMs: round2(wrapGlbStartMs),
        wrapGlbEndMs: round2(wrapGlbEndMs),
        wrapGlbDurationMs: round2(wrapGlbDurationMs),
        wrapGlbTransferSize,
        roseGlbStartMs: round2(roseGlbStartMs),
        roseGlbEndMs: round2(roseGlbEndMs),
        roseGlbDurationMs: round2(roseGlbDurationMs),
        roseGlbTransferSize,
        glbRequestCount: glbEntries.length,
        glbNames: glbEntries.map((r) => r.name.split("/").pop().split("?")[0]),
        glbDownloadEndMs: round2(glbDownloadEndMs),
        glbParseToReadyMs: round2(glbParseToReadyMs),
        wasInViewBeforeScroll,
        scrollToFirstFrameMs: round2(scrollToFirstFrameMs),
        firstRenderMs: round2(firstRenderMs),
        firstRenderEndRelMs: firstRenderEnd !== null ? round2(firstRenderEnd - scrollStart) : null
      };
    });

    if (pageErrors.length) {
      throw new Error(`pageerror: ${pageErrors.join(" | ")}`);
    }

    return {
      run: runIndex,
      readyWallMs: Number(readyWallMs.toFixed(2)),
      ...timing
    };
  } catch (err) {
    return {
      run: runIndex,
      error: err && err.message ? err.message : String(err)
    };
  } finally {
    if (cdp) {
      try { await cdp.detach(); } catch (_) {}
    }
    await page.close();
  }
}

async function runColdCondition(browser, deviceName, baseUrl, count, options = {}) {
  const runs = [];
  for (let i = 1; i <= count; i++) {
    const context = await browser.newContext({ ...devices[deviceName], reducedMotion: "reduce" });
    try {
      const res = await measureSingleRun(context, baseUrl, i, options);
      runs.push(res);
    } finally {
      await context.close();
    }
  }
  return runs;
}

async function runWarmCondition(browser, deviceName, baseUrl, count) {
  const context = await browser.newContext({ ...devices[deviceName], reducedMotion: "reduce" });
  const runs = [];
  try {
    // 1 unrecorded warmup navigation to prime HTTP cache (max-age=600)
    const warmup = await measureSingleRun(context, baseUrl, 0);
    if (warmup.error) {
      console.warn(`[WARN] ${deviceName} warm-cache warmup error: ${warmup.error}`);
    }
    for (let i = 1; i <= count; i++) {
      const res = await measureSingleRun(context, baseUrl, i);
      runs.push(res);
    }
  } finally {
    await context.close();
  }
  return runs;
}

async function runConcurrentHypothesis(browser, baseUrl, count) {
  const iphoneRuns = [];
  const ipadRuns = [];
  const pixelRuns = [];
  for (let i = 1; i <= count; i++) {
    const [ctxPhone, ctxPad, ctxPixel] = await Promise.all([
      browser.newContext({ ...devices["iPhone 13"], reducedMotion: "reduce" }),
      browser.newContext({ ...devices["iPad (gen 7)"], reducedMotion: "reduce" }),
      browser.newContext({ ...devices["Pixel 5"], reducedMotion: "reduce" })
    ]);
    try {
      const [rPhone, rPad, rPixel] = await Promise.all([
        measureSingleRun(ctxPhone, baseUrl, i),
        measureSingleRun(ctxPad, baseUrl, i),
        measureSingleRun(ctxPixel, baseUrl, i)
      ]);
      iphoneRuns.push(rPhone);
      ipadRuns.push(rPad);
      pixelRuns.push(rPixel);
    } finally {
      await Promise.all([ctxPhone.close(), ctxPad.close(), ctxPixel.close()]);
    }
  }
  return { iphoneRuns, ipadRuns, pixelRuns };
}

function fmtRow(label, s) {
  const rw = s.metrics.readyWallMs;
  const rp = s.metrics.readyPageMs;
  const dcl = s.metrics.dclDurationMs;
  const fr = s.metrics.scrollToFirstFrameMs;
  return `${label.padEnd(28)} | wall med/p95/max: ${String(rw.median).padStart(7)} / ${String(rw.p95).padStart(7)} / ${String(rw.max).padStart(7)} | page med/p95: ${String(rp.median).padStart(7)} / ${String(rp.p95).padStart(7)} | dcl med/p95: ${String(dcl.median).padStart(6)} / ${String(dcl.p95).padStart(6)} | frame med/p95: ${String(fr.median).padStart(6)} / ${String(fr.p95).padStart(6)} | fail: ${s.failureCount}`;
}

(async () => {
  const args = parseArgs(process.argv.slice(2));
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"]
  });

  const output = {
    label: args.label,
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    runsPerCondition: args.runs,
    profiles: {},
    hypotheses: null
  };

  try {
    console.log(`\nLoVe Gift Mobile Benchmark [${args.label}] (${args.runs} runs/condition) @ ${baseUrl}\n`);
    for (const deviceName of PROFILES) {
      const coldRuns = await runColdCondition(browser, deviceName, baseUrl, args.runs);
      const coldSummary = summarizeRuns(coldRuns);
      console.log(fmtRow(`${deviceName} cold`, coldSummary));

      const warmRuns = await runWarmCondition(browser, deviceName, baseUrl, args.runs);
      const warmSummary = summarizeRuns(warmRuns);
      console.log(fmtRow(`${deviceName} warm`, warmSummary));

      output.profiles[deviceName] = {
        cold: { summary: coldSummary, runs: coldRuns },
        warm: { summary: warmSummary, runs: warmRuns }
      };
    }

    if (args.hypotheses) {
      console.log("\nRunning iPhone 13 cold-cache hypotheses...");
      const slowNetCount = Math.min(15, args.runs);
      const slowRuns = await runColdCondition(browser, "iPhone 13", baseUrl, slowNetCount, { slowNetwork: true });
      const slowSummary = summarizeRuns(slowRuns);
      console.log(fmtRow("iPhone 13 cold slow-4g", slowSummary));

      const concurrent = await runConcurrentHypothesis(browser, baseUrl, args.runs);
      const concIphoneSummary = summarizeRuns(concurrent.iphoneRuns);
      const concIpadSummary = summarizeRuns(concurrent.ipadRuns);
      const concPixelSummary = summarizeRuns(concurrent.pixelRuns);
      console.log(fmtRow("iPhone 13 cold concurrent", concIphoneSummary));

      output.hypotheses = {
        slowNetworkIphone13: {
          emulation: { latencyMs: 150, downloadBps: 204800, uploadBps: 96000 },
          summary: slowSummary,
          runs: slowRuns
        },
        concurrent3Profiles: {
          "iPhone 13": { summary: concIphoneSummary, runs: concurrent.iphoneRuns },
          "iPad (gen 7)": { summary: concIpadSummary, runs: concurrent.ipadRuns },
          "Pixel 5": { summary: concPixelSummary, runs: concurrent.pixelRuns }
        }
      };
    }

    const outPath = path.join(ROOT, `bench-results-${args.label}.json`);
    fs.writeFileSync(outPath, JSON.stringify(output, null, 2), "utf8");
    console.log(`\nSaved raw results to ${outPath}`);
  } finally {
    await browser.close();
    await new Promise((res) => server.close(res));
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
