const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = __dirname;
const gallery = path.join(root, "assets", "images", "hero-gallery");
const expectedSlides = [
  "02-red-rose-bouquet.webp",
  "03-student-sunflower-bouquet.webp",
  "04-sunflower-gift.webp",
  "05-pink-yellow-bouquets.webp",
  "06-heart-flower-gift.webp",
  "07-sunflower-wrap.webp",
  "08-lavender-bouquet.webp",
  "09-shop-bouquet-display.webp",
  "10-lighted-bouquet.webp",
  "11-gift-wrap-detail.webp"
];

for (const file of expectedSlides) assert.ok(fs.existsSync(path.join(gallery, file)), `missing carousel photo ${file}`);

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
  ".bin": "application/octet-stream"
};

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  const requested = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
  if (!requested.startsWith(root + path.sep) || !fs.existsSync(requested) || fs.statSync(requested).isDirectory()) {
    res.writeHead(404).end("not found");
    return;
  }
  res.writeHead(200, { "content-type": contentTypes[path.extname(requested).toLowerCase()] || "application/octet-stream" });
  fs.createReadStream(requested).pipe(res);
});

function waitForImage(page, file, timeout = 4000) {
  return page.waitForFunction(
    (name) => document.querySelector("#hero-carousel-image")?.getAttribute("src")?.endsWith(name),
    file,
    { timeout }
  );
}

async function main() {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/`;
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  const pageErrors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.locator("#hero-carousel-image").waitFor();
    const rose = page.locator("#product-rose .catalog-thumb");
    assert.equal(await rose.getAttribute("src"), "assets/images/hero-gallery/01-flower-arrangement.webp");
    await rose.evaluate(img => { img.loading = "eager"; return img.decode(); });
    await page.waitForFunction(() => document.querySelector("#hero-carousel-image")?.naturalWidth > 0);

    assert.equal(await page.locator("#hero-carousel .hero-carousel-dot[data-carousel-index]").count(), expectedSlides.length, "one indicator per slide");
    assert.ok(await page.locator("#hero-carousel-image").getAttribute("src").then((src) => src.endsWith("02-red-rose-bouquet.webp")), "initial slide is visible");

    await page.evaluate(() => {
      const frame = document.querySelector(".hero-carousel-frame");
      window.__slideEvents = [];
      new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === 1 && node.classList.contains("hero-image-outgoing")) {
              const incoming = document.querySelector("#hero-carousel-image");
              window.__slideEvents.push({
                direction: node.dataset.slideDirection || "",
                incomingSliding: Boolean(incoming && (incoming.classList.contains("is-sliding") || incoming.classList.contains("is-preparing")))
              });
            }
          }
        }
      }).observe(frame, { childList: true });
    });

    await page.locator("[data-carousel-next]").click();
    await waitForImage(page, "03-student-sunflower-bouquet.webp");
    await page.waitForFunction(() => !document.querySelector(".hero-image-outgoing") && !document.querySelector("#hero-carousel-image").classList.contains("is-sliding"));
    const nextSlideCheck = await page.evaluate(() => ({
      events: window.__slideEvents.slice(),
      busy: document.querySelector("#hero-carousel").getAttribute("aria-busy"),
      outgoingCount: document.querySelectorAll(".hero-image-outgoing").length
    }));
    assert.ok(nextSlideCheck.events.some((ev) => ev.direction === "next" && ev.incomingSliding), "next triggers right-to-left slide transition");
    assert.equal(nextSlideCheck.busy, "false", "carousel clears aria-busy after next slide");
    assert.equal(nextSlideCheck.outgoingCount, 0, "no outgoing clone remains after next slide");

    await page.evaluate(() => { window.__slideEvents = []; });
    await page.locator("[data-carousel-prev]").click();
    await waitForImage(page, "02-red-rose-bouquet.webp");
    await page.waitForFunction(() => !document.querySelector(".hero-image-outgoing") && !document.querySelector("#hero-carousel-image").classList.contains("is-sliding"));
    const prevSlideCheck = await page.evaluate(() => ({
      events: window.__slideEvents.slice(),
      outgoingCount: document.querySelectorAll(".hero-image-outgoing").length
    }));
    assert.ok(prevSlideCheck.events.some((ev) => ev.direction === "prev" && ev.incomingSliding), "prev triggers left-to-right slide transition");
    assert.equal(prevSlideCheck.outgoingCount, 0, "no outgoing clone remains after prev slide");

    // Rapid clicks must clean up previous clones and settle cleanly
    await page.locator("[data-carousel-next]").click();
    await page.waitForTimeout(50);
    await page.locator("[data-carousel-next]").click();
    await page.waitForTimeout(50);
    await page.locator("[data-carousel-next]").click();
    await page.waitForFunction(
      () =>
        document.querySelector("#hero-carousel")?.getAttribute("aria-busy") === "false" &&
        !document.querySelector(".hero-image-outgoing") &&
        !document.querySelector("#hero-carousel-image")?.classList.contains("is-sliding"),
      null,
      { timeout: 4000 }
    );
    const rapidCheck = await page.evaluate(() => {
      const img = document.querySelector("#hero-carousel-image");
      return {
        outgoingCount: document.querySelectorAll(".hero-image-outgoing").length,
        loaded: Boolean(img && img.complete && img.naturalWidth > 0),
        transform: img ? img.style.transform : ""
      };
    });
    assert.equal(rapidCheck.outgoingCount, 0, "rapid clicks leave no orphan outgoing clone");
    assert.ok(rapidCheck.loaded, "image remains loaded after rapid clicks");
    assert.equal(rapidCheck.transform, "", "inline transform cleared after rapid clicks");

    // Return to slide 0 before wrap-around assertions
    await page.locator('.hero-carousel-dot[data-carousel-index="0"]').click();
    await waitForImage(page, "02-red-rose-bouquet.webp");

    await page.locator('.hero-carousel-dot[data-carousel-index="0"]').click();
    await waitForImage(page, "02-red-rose-bouquet.webp", 6500);
    await page.locator("[data-carousel-prev]").click();
    await waitForImage(page, "11-gift-wrap-detail.webp");
    await page.locator("[data-carousel-next]").click();
    await waitForImage(page, "02-red-rose-bouquet.webp");
    await page.locator('.hero-carousel-dot[data-carousel-index="0"]').focus();
    await page.keyboard.press("ArrowRight");
    await waitForImage(page, "03-student-sunflower-bouquet.webp");

    for (let index = 0; index < expectedSlides.length; index += 1) {
      await page.locator(`.hero-carousel-dot[data-carousel-index="${index}"]`).click();
      await waitForImage(page, expectedSlides[index]);
      const loaded = await page.locator("#hero-carousel-image").evaluate((img) => img.complete && img.naturalWidth > 0);
      assert.ok(loaded, `slide ${index + 1} loaded`);
    }

    await page.locator("#hero-carousel").hover();
    await page.waitForTimeout(5200);
    assert.ok(await page.locator("#hero-carousel-image").getAttribute("src").then((src) => src.endsWith("11-gift-wrap-detail.webp")), "hover pauses autoplay");
    await page.locator("body").click({ position: { x: 4, y: 4 } });
    await waitForImage(page, "02-red-rose-bouquet.webp", 6500);

    const jewelryNav = page.locator('.site-nav a[href="#jewelry-section"]');
    await jewelryNav.click();
    assert.equal(await page.locator("#jewelry-section").count(), 1, "jewelry section exists");
    assert.match(await page.locator("#jewelry-section").innerText(), /กำลังเตรียมสินค้า/);
    assert.equal(await page.locator("#jewelry-section .product-card").count(), 0, "no invented jewelry inventory");

    for (const viewport of [{ width: 390, height: 844 }, { width: 810, height: 1080 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => window.scrollTo(0, 0));
      const layout = await page.evaluate(() => {
        const box = document.querySelector("#hero-carousel").getBoundingClientRect();
        const copy = document.querySelector(".hero-copy").getBoundingClientRect();
        const arrows = [...document.querySelectorAll(".hero-carousel-arrow")].map((button) => button.getBoundingClientRect());
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          carouselWidth: box.width,
          separated: copy.right <= box.left + 1 || box.right <= copy.left + 1 || copy.bottom <= box.top + 1 || box.bottom <= copy.top + 1,
          arrows: arrows.map((rect) => ({ width: rect.width, height: rect.height }))
        };
      });
      assert.ok(layout.overflow <= 1, `no horizontal overflow at ${viewport.width}px`);
      assert.ok(layout.separated, `hero copy and carousel do not overlap at ${viewport.width}px`);
      assert.ok(layout.arrows.every((arrow) => arrow.width >= 44 && arrow.height >= 44), `touch-size arrows at ${viewport.width}px`);
    }

    const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    await reduced.goto(url, { waitUntil: "domcontentloaded" });
    await reduced.waitForFunction(() => document.querySelector("#hero-carousel-image")?.naturalWidth > 0);
    const initial = await reduced.locator("#hero-carousel-image").getAttribute("src");
    await reduced.waitForTimeout(5200);
    assert.equal(await reduced.locator("#hero-carousel-image").getAttribute("src"), initial, "reduced motion disables autoplay");
    await reduced.evaluate(() => {
      const frame = document.querySelector(".hero-carousel-frame");
      window.__reducedSlideEvents = 0;
      new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === 1 && node.classList.contains("hero-image-outgoing")) {
              window.__reducedSlideEvents += 1;
            }
          }
        }
      }).observe(frame, { childList: true });
    });
    await reduced.locator("[data-carousel-next]").click();
    await waitForImage(reduced, "03-student-sunflower-bouquet.webp");
    const reducedCheck = await reduced.evaluate(() => ({
      outgoingSeen: window.__reducedSlideEvents,
      sliding: document.querySelector("#hero-carousel-image")?.classList.contains("is-sliding")
    }));
    assert.equal(reducedCheck.outgoingSeen, 0, "reduced motion swaps immediately without outgoing slide clone");
    assert.equal(reducedCheck.sliding, false, "reduced motion does not add is-sliding");
    await reduced.close();

    assert.deepEqual(pageErrors, [], "no uncaught page errors");
    await page.close();
    console.log("PASS hero carousel: 10 photos, arrows, dots, wraparound, autoplay, hover pause, reduced motion, jewelry empty state, 390/810/320px responsive");
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
