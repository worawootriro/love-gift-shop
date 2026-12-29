// Run with Node and Playwright installed, using local Google Chrome.
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

async function test(browser, device) {
  const page = await browser.newPage({ ...devices[device], reducedMotion: "reduce" });
  const errors = [];
  const models = [];
  let blocked = "";
  page.setDefaultTimeout(10000);
  page.on("pageerror", error => errors.push(error.message));
  await page.route("http://localhost:8771/**", route => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname.slice(1)) || "index.html";
    const file = path.resolve(__dirname, name);
    if (!file.startsWith(__dirname + path.sep) || !fs.existsSync(file) || (blocked && name.endsWith(blocked))) {
      return route.fulfill({ status: 404 });
    }
    if (name.endsWith(".glb")) models.push(path.basename(file));
    return route.fulfill({ path: file });
  });
  const ready = () => page.waitForFunction(() => visualizer3D?.glbBouquet.loaded &&
    bouquetState.stems.every(s => visualizer3D.modelStates[s.type] === "ready") &&
    document.querySelector("#pending-3d-notice").hidden);
  await page.goto("http://localhost:8771/");
  await ready();
  assert.deepEqual(models.sort(), ["bouquet-empty-wrap.glb", "flower-rose.glb"]);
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
})().catch(error => { console.error(error); process.exitCode = 1; });
