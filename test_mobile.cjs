// Run with Node and Playwright installed, using local Google Chrome.
// Example:
//   $env:NODE_PATH="C:\Users\user\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules"
//   node test_mobile.cjs
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

async function verifyOrientationAndMenu(page, label) {
  const layout = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    const copy = document.querySelector(".hero-copy").getBoundingClientRect();
    const img = document.querySelector(".hero-image").getBoundingClientRect();
    const separated =
      copy.bottom <= img.top + 2 ||
      img.bottom <= copy.top + 2 ||
      copy.right <= img.left + 2 ||
      img.right <= copy.left + 2;
    return { overflow, separated, copy, img };
  });
  assert.ok(layout.overflow <= 1, `${label}: horizontal overflow ${layout.overflow}px`);
  assert.ok(layout.separated, `${label}: hero-copy overlaps hero-image`);

  await page.evaluate(() => window.scrollTo(0, 0));
  const dropdown = page.locator("#festival-nav-dropdown");
  const summary = page.locator("#festival-nav-dropdown summary");

  // Open via touch tap and select birthday
  await summary.tap();
  assert.ok(await dropdown.evaluate((el) => el.hasAttribute("open")), `${label}: dropdown should open on tap`);
  await page.locator('.festival-nav-btn[data-festival="birthday"]').tap();
  assert.ok(!(await dropdown.evaluate((el) => el.hasAttribute("open"))), `${label}: dropdown should close after selection`);
  const visibleBirthdayCards = await page.locator("#more-gifts-section .product-card:not(.is-festival-hidden)").count();
  assert.equal(visibleBirthdayCards, 5, `${label}: birthday filter should show 5 gift cards`);

  // Reset filter, re-open dropdown, tap outside the open dropdown menu to close
  await page.evaluate(() => { filterGiftsByFestival("all"); window.scrollTo(0, 0); });
  await summary.tap();
  assert.ok(await dropdown.evaluate((el) => el.hasAttribute("open")), `${label}: dropdown should re-open on tap`);
  const outsidePoint = await page.evaluate(() => {
    const menu = document.querySelector(".nav-dropdown-menu").getBoundingClientRect();
    const x = Math.max(16, Math.min(window.innerWidth - 16, 28));
    const y = Math.min(window.innerHeight - 20, Math.round(menu.bottom + 24));
    return { x, y };
  });
  await page.touchscreen.tap(outsidePoint.x, outsidePoint.y);
  assert.ok(!(await dropdown.evaluate((el) => el.hasAttribute("open"))), `${label}: dropdown should close on outside tap`);
}

async function verifyStemPosition(page) {
  await page.locator(".stem-chip").first().tap();
  const pad = page.locator("#stem-xy-pad");
  await pad.scrollIntoViewIfNeeded();
  const read = () => page.evaluate(() => {
    const { x, y, z } = bouquetState.stems[0];
    const mesh = visualizer3D.stemsGroup.children[0];
    return { x, y, z, height: mesh.position.y, depth: mesh.rotation.x, side: mesh.rotation.z };
  });
  const start = await read();
  const b = await pad.boundingBox();
  const tap = (u,v) => page.touchscreen.tap(b.x + b.width * u, b.y + b.height * v);
  await tap(0.5, 0.2);
  const back = await read();
  assert.ok(back.z < 0 && back.depth < 0);
  const knob = await page.locator("#stem-xy-knob").boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, y) => cdp.send("Input.dispatchTouchEvent", {
    type, touchPoints: y == null ? [] : [{ x: knob.x + knob.width / 2, y, id: 1 }]
  });
  await touch("touchStart", knob.y + knob.height / 2);
  await touch("touchMove", b.y + b.height + 16);
  await touch("touchEnd");
  await cdp.detach();
  const front = await read();
  assert.ok(front.z > 2 && front.depth > 0 && front.x === back.x);
  assert.equal(front.height, start.height);
  assert.equal(front.y, start.y);
  await page.evaluate(() => undoBouquet());
  assert.deepEqual(await read(), back);
  await tap(0.85, 0.5);
  const right = await read();
  assert.ok(right.x > 0 && right.side < 0 && Math.abs(right.z) < 0.05);
  await pad.press("ArrowDown");
  const moved = await read();
  assert.equal(moved.x, right.x);
  assert.ok(moved.z > right.z && moved.y === start.y);
  assert.equal(await page.evaluate(() => decodeBouquetFromHash(encodeBouquetToHash()).stems[0].z), moved.z);
  await pad.press("ArrowUp");
  assert.deepEqual(await read(), right);
  await page.locator("#btn-reset-stem").tap();
  assert.deepEqual(await read(), start);
  await page.locator("#btn-close-inspector").tap();
}

async function test(browser, device) {
  const deviceOpts = { ...devices[device], reducedMotion: "reduce", acceptDownloads: true };
  const portraitVp = deviceOpts.viewport;
  const page = await browser.newPage(deviceOpts);
  const errors = [];
  const models = [];
  let blocked = "";
  let tulipGate, releaseTulip;
  let delayedTulipDelivered = null;
  let resolveDelayedTulip = null;

  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => errors.push(error.message));

  await page.route("http://localhost:8771/**", async (route) => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname.slice(1)) || "index.html";
    const file = path.resolve(__dirname, name);
    if (!file.startsWith(__dirname + path.sep) || !fs.existsSync(file) || (blocked && name.endsWith(blocked))) {
      return route.fulfill({ status: 404 });
    }
    if (name.endsWith("flower-tulip.glb") && tulipGate) {
      await tulipGate;
      tulipGate = null;
      if (resolveDelayedTulip) {
        const done = resolveDelayedTulip;
        resolveDelayedTulip = null;
        setTimeout(done, 0);
      }
    }
    if (name.endsWith(".glb")) models.push(path.basename(file));
    return route.fulfill({ path: file });
  });

  const ready = () => page.waitForFunction(() =>
    visualizer3D?.glbBouquet.loaded &&
    bouquetState.stems.every((s) => visualizer3D.modelStates[s.type] === "ready") &&
    document.querySelector("#pending-3d-notice").hidden
  );

  // 1. Initial load: only wrap + rose GLBs
  await page.goto("http://localhost:8771/");
  await ready();
  assert.deepEqual([...models].sort(), ["bouquet-empty-wrap.glb", "flower-rose.glb"]);

  await verifyStemPosition(page);

  // 2. Typing 100 times must not rebuild the 3D bouquet
  const result = await page.evaluate(() => {
    const v = visualizer3D;
    const original = v.update;
    let updates = 0;
    v.update = function (...args) { updates++; return original.apply(this, args); };
    const input = document.querySelector("#card-message-input");
    for (let i = 1; i <= 100; i++) {
      input.value = "a".repeat(i);
      input.dispatchEvent(new Event("input"));
    }
    const withCard = calculatePrice();
    input.value = " ";
    input.dispatchEvent(new Event("input"));
    v.update = original;
    return [updates, withCard, calculatePrice(), bouquetState.includeCard];
  });
  assert.deepEqual(result, [0, 79, 69, false]);

  // 3. Touch menu & hero cover in both portrait and landscape
  await verifyOrientationAndMenu(page, `${device} portrait`);
  await page.setViewportSize({ width: portraitVp.height, height: portraitVp.width });
  await page.waitForTimeout(100);
  await verifyOrientationAndMenu(page, `${device} landscape`);
  await page.setViewportSize(portraitVp);
  await page.waitForTimeout(100);

  // 4. Slow-loading flower then switching bouquet -> stale response must not overwrite latest price/PNG
  // Hold the response until the test switches bouquets, independent of device speed.
  tulipGate = new Promise(resolve => { releaseTulip = resolve; });
  delayedTulipDelivered = new Promise((res) => { resolveDelayedTulip = res; });
  await page.evaluate(() => applyPreset("tulip"));
  await page.locator("#pending-3d-notice").waitFor({ state: "visible" });
  const tulipLoadingText = await page.locator("#pending-3d-notice").textContent();
  assert.ok(tulipLoadingText.includes("ทิวลิป"), `Expected loading notice to mention ทิวลิป, got: ${tulipLoadingText}`);

  // Switch to Order tab and confirm incomplete model blocks PNG save
  await page.locator('.sidebar-tab[data-tab="order"]').tap();
  let earlyDownload = false;
  const onEarlyDownload = () => { earlyDownload = true; };
  page.on("download", onEarlyDownload);
  await page.locator("#btn-save-bouquet-img").tap();
  await page.waitForTimeout(200);
  page.off("download", onEarlyDownload);
  assert.equal(earlyDownload, false, "PNG download must be blocked while tulip model is still loading");

  // Switch to ready Rose (1 stem, 69.-) BEFORE delayed tulip arrives
  await page.evaluate(() => applyPreset("rose"));
  releaseTulip();
  await delayedTulipDelivered;
  await page.waitForTimeout(250);

  const afterSwitch = await page.evaluate(() => ({
    stemCount: bouquetState.stems.length,
    firstType: bouquetState.stems[0]?.type,
    sceneStemCount: visualizer3D.stemsGroup.children.length,
    price: calculatePrice(),
    noticeHidden: document.querySelector("#pending-3d-notice").hidden
  }));
  assert.deepEqual(afterSwitch, {
    stemCount: 1,
    firstType: "rose",
    sceneStemCount: 1,
    price: 69,
    noticeHidden: true
  });

  // Save PNG from latest bouquet and verify filename, size, and PNG signature
  await page.evaluate(() => document.getElementById("bouquet-display").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(150);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#btn-save-bouquet-img").tap()
  ]);
  assert.equal(download.suggestedFilename(), "lovegift-bouquet-69b.png");
  const downloadPath = await download.path();
  assert.ok(downloadPath, "Download path should exist");
  const pngBuf = fs.readFileSync(downloadPath);
  assert.ok(pngBuf.length > 1000, `PNG should be > 1000 bytes, got ${pngBuf.length}`);
  assert.deepEqual(
    [...pngBuf.subarray(0, 8)],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    "Downloaded file must have valid PNG magic header"
  );

  // 5. Off-screen for 30 seconds -> 0 renders & no pending rAF; scroll back -> resumes rendering
  await page.evaluate(() => {
    window.__renderCount = 0;
    const orig = visualizer3D.renderer.render.bind(visualizer3D.renderer);
    visualizer3D.renderer.render = function (...args) {
      window.__renderCount++;
      return orig(...args);
    };
    document.getElementById("bouquet-display").scrollIntoView({ block: "center" });
  });
  await page.waitForFunction(() => visualizer3D.inView === true);
  await page.waitForTimeout(400);
  const inViewRenders = await page.evaluate(() => window.__renderCount);
  assert.ok(inViewRenders > 0, `Expected renders while in view, got ${inViewRenders}`);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForFunction(() => visualizer3D.inView === false);
  await page.evaluate(() => { window.__renderCount = 0; });
  await page.waitForTimeout(30000);
  const offscreenState = await page.evaluate(() => ({
    renders: window.__renderCount,
    rafId: visualizer3D.animationFrameId
  }));
  assert.deepEqual(offscreenState, { renders: 0, rafId: null });

  await page.evaluate(() => {
    window.__renderCount = 0;
    document.getElementById("bouquet-display").scrollIntoView({ block: "center" });
  });
  await page.waitForFunction(() => visualizer3D.inView === true);
  await page.waitForTimeout(400);
  const resumedRenders = await page.evaluate(() => window.__renderCount);
  assert.ok(resumedRenders > 0, `Expected rendering to resume after scrolling back, got ${resumedRenders}`);

  // 6. Existing 404 fallback & retry checks (reload first so tulip template cache is cleared)
  await page.reload();
  await ready();
  for (const asset of ["flower-tulip.glb", "bouquet-empty-wrap.glb", "three.min.js", "GLTFLoader.js"]) {
    blocked = asset;
    if (asset === "flower-tulip.glb") await page.evaluate(() => applyPreset("tulip"));
    else await page.reload();
    await page.locator("#bouquet-main-svg").waitFor({ state: "visible" });
    assert.equal(await page.locator("#stems-group > g > g:visible").count(), 3);
    assert.equal(await page.evaluate(() => calculatePrice()), 78);
    assert.ok(await page.locator("#pending-3d-notice").isVisible());
    if (asset.endsWith(".glb")) {
      blocked = "";
      await page.locator("#pending-3d-notice button").tap();
      await ready();
      assert.ok(await page.locator(".bouquet-3d-canvas").isVisible());
    }
  }

  assert.deepEqual(errors, []);
  await page.close();
  console.log(device, "PASS");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    for (const device of ["iPhone 13", "iPad (gen 7)", "Pixel 5"]) await test(browser, device);
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
