"use strict";
// =========================================================================
// Automated Test Suite for LoVe Gift Bouquet Builder & Pricing Engine
// Run: node test_audit.js
// =========================================================================

const fs = require("fs");
const path = require("path");

console.log("🌸 Running LoVe Gift Bouquet Builder Test Suite...\n");

let passed = 0;
let failed = 0;

function assert(condition, testName, details = "") {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${testName} -> ${details}`);
    failed++;
  }
}

// 1. Inspect Files
const indexHtml = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const scriptJs = fs.readFileSync(path.join(__dirname, "script.js"), "utf8");
const styleCss = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
const bouquet3dJs = fs.readFileSync(path.join(__dirname, "bouquet3d.js"), "utf8");

console.log("📦 Section 1: File Integrity & Elements");
assert(indexHtml.includes('data-budget="128"') && !indexHtml.includes('data-budget="119"'), "Budget button uses 128 and not legacy 119");
assert(indexHtml.includes('data-preset="lily"'), "HTML has Lily preset chip");
assert(!indexHtml.includes('data-flower="sunflowers"'), "HTML does not contain obsolete 'sunflowers' (with s)");
assert(indexHtml.includes('data-flower="sunflower"'), "HTML Sunday card uses 'sunflower' (singular)");
assert(indexHtml.includes('id="stem-controls"'), "HTML has per-stem control panel");
assert(indexHtml.includes('id="stem-list"'), "HTML has selectable stem list");
assert(indexHtml.includes('data-stem-property="scale"'), "HTML has selected stem scale control");
assert(indexHtml.includes('data-stem-property="rotation"'), "HTML has selected stem rotation control");
assert(indexHtml.includes('id="stem-xy-pad"') && indexHtml.includes('id="stem-xy-knob"'), "HTML has top-down XZ pad for stem position");
assert(indexHtml.includes('id="btn-reset-stem"'), "HTML has selected stem reset button");
assert(indexHtml.includes('id="btn-remove-stem"'), "HTML has remove selected stem button");
assert(styleCss.includes(".stem-controls"), "CSS styles per-stem controls");
assert(scriptJs.includes("visualizer3D.update(bouquetState, flowerDefinitions"), "script passes bouquetState.stems to Bouquet3D");
assert(scriptJs.includes("function updateSelectedStem"), "script updates selected stem state from controls");
assert(scriptJs.includes("function renderStemControls"), "script renders selectable stem list");
assert(bouquet3dJs.includes("function applyStemTransform"), "3D renderer applies per-stem transforms");
assert(bouquet3dJs.includes("state.stems"), "3D renderer reads state.stems");
assert(bouquet3dJs.includes("flowerBuilders"), "3D renderer defines flowerBuilders registry");
assert(bouquet3dJs.includes("newspaper"), "3D renderer supports newspaper paper texture");
assert(bouquet3dJs.includes("JUST FOR YOU"), "3D ribbon includes JUST FOR YOU detail");
const bouquet3d = require(path.join(__dirname, "bouquet3d.js"));
const appliedPosition = {}, appliedRotation = {}, appliedScale = {};
const transformTarget = {
  position: { set: (x, y, z) => Object.assign(appliedPosition, { x, y, z }) },
  rotation: { set: (x, y, z) => Object.assign(appliedRotation, { x, y, z }) },
  scale: { setScalar: (value) => Object.assign(appliedScale, { value }) }
};
bouquet3d.applyStemTransform(transformTarget, { x: 1.25, y: -0.5, z: 2, scale: 1.25, sizeScale: 1.15, rotation: Math.PI / 2, tilt: 0.15 });
assert(appliedPosition.x === 0 && appliedPosition.z === 0 && appliedPosition.y === -0.5, "3D stem transform pins base at center and keeps stem scale out of root position");
assert(appliedRotation.y === Math.PI / 2 && appliedRotation.x > 0 && transformTarget.rotation.order === "XZY" && appliedScale.value === 1.15, "3D stem transform spins on local Y first (XZY), tilts upper bloom from anchored base, and uses sizeScale for flower size");

// NEW: BASE_ARRANGEMENT_PRICE must be 0 (ห่อช่อฟรีทุกอัน ไม่มีขั้นต่ำ)
assert(scriptJs.includes("BASE_ARRANGEMENT_PRICE = 0"), "Script defines BASE_ARRANGEMENT_PRICE = 0 (ห่อช่อฟรี)");

// OLD: was 29 — ensure old value is gone
assert(!scriptJs.includes("BASE_ARRANGEMENT_PRICE = 29"), "Script does NOT still have BASE_ARRANGEMENT_PRICE = 29");

assert(styleCss.includes(".button-copy-order.is-disabled"), "CSS has .button-copy-order.is-disabled");
assert(styleCss.includes(".summary-status.is-warning"), "CSS has .summary-status.is-warning");

// NEW: index.html must have shop-presets section
assert(indexHtml.includes("shop-presets") || indexHtml.includes("presets-section"), "HTML has shop presets section");

// NEW: Lavender in HTML
assert(indexHtml.includes("lavender") || indexHtml.includes("ลาเวนเดอร์"), "HTML includes lavender flower type");

// NEW: Poppy in HTML
assert(indexHtml.includes("poppy") || indexHtml.includes("ป๊อปปี้"), "HTML includes poppy flower type");

// 2. Evaluate Script Logic with minimal DOM mock
console.log("\n💰 Section 2: Pricing Logic & Menu Parity (ห่อฟรี BASE=0)");

const mockDoc = {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {}
};

const fn = new Function("document", scriptJs + `
  return {
    flowerDefinitions,
    BASE_ARRANGEMENT_PRICE,
    bouquetPresets,
    bouquetState,
    shopPresets,
    getTotalStems,
    getMainFlowerCount,
    calculatePrice,
    applyBudgetPreset,
    applyPreset,
    applyShopPreset,
    rebuildStems,
    computeDefaultStemPlacement: typeof computeDefaultStemPlacement === "function" ? computeDefaultStemPlacement : undefined,
    buildFlowerSummaryLines: typeof buildFlowerSummaryLines === "function" ? buildFlowerSummaryLines : undefined,
    archivedPendingFlowers: typeof archivedPendingFlowers === "object" ? archivedPendingFlowers : undefined,
    clearBouquet: typeof clearBouquet === "function" ? clearBouquet : undefined,
    undoBouquet: typeof undoBouquet === "function" ? undoBouquet : undefined,
    applySpreadFactor: typeof applySpreadFactor === "function" ? applySpreadFactor : undefined,
    encodeBouquetToHash: typeof encodeBouquetToHash === "function" ? encodeBouquetToHash : undefined,
    decodeBouquetFromHash: typeof decodeBouquetFromHash === "function" ? decodeBouquetFromHash : undefined,
    showToast: typeof showToast === "function" ? showToast : undefined,
    selectStem,
    applyColorToTargetStem: typeof applyColorToTargetStem === "function" ? applyColorToTargetStem : undefined,
    selectFlowerSize: typeof selectFlowerSize === "function" ? selectFlowerSize : undefined,
    surpriseArrange: typeof surpriseArrange === "function" ? surpriseArrange : undefined,
    calculateShippingFee: typeof calculateShippingFee === "function" ? calculateShippingFee : undefined,
    updateSelectedStemXZ: typeof updateSelectedStemXZ === "function" ? updateSelectedStemXZ : undefined,
    pushUndoSnapshot: typeof pushUndoSnapshot === "function" ? pushUndoSnapshot : undefined,
    getSpreadFactor: () => (typeof currentSpreadFactor !== "undefined" ? currentSpreadFactor : undefined),
    applyDecodedBouquetState: typeof applyDecodedBouquetState === "function" ? applyDecodedBouquetState : undefined,
    addCartItem: typeof addCartItem === "function" ? addCartItem : undefined,
    clearCart: typeof clearCart === "function" ? clearCart : undefined,
    getCartItems: () => (typeof cartItems !== "undefined" ? cartItems : []),
    addActiveBouquetToCart: typeof addActiveBouquetToCart === "function" ? addActiveBouquetToCart : undefined,
    buildCompleteOrderSummaryText: typeof buildCompleteOrderSummaryText === "function" ? buildCompleteOrderSummaryText : undefined,
    formatThaiDate: typeof formatThaiDate === "function" ? formatThaiDate : undefined,
    setCardAddonManual: typeof setCardAddonManual === "function" ? setCardAddonManual : undefined,
    handleCardMessageInput: typeof handleCardMessageInput === "function" ? handleCardMessageInput : undefined,
    saveDraftBouquet: typeof saveDraftBouquet === "function" ? saveDraftBouquet : undefined,
    restoreDraftBouquet: typeof restoreDraftBouquet === "function" ? restoreDraftBouquet : undefined,
    parseStrictISODate: typeof parseStrictISODate === "function" ? parseStrictISODate : undefined
  };
`);

const logic = fn(mockDoc);

// BASE_ARRANGEMENT_PRICE must be 0
assert(logic.BASE_ARRANGEMENT_PRICE === 0, "BASE_ARRANGEMENT_PRICE === 0 at runtime", `Got ${logic.BASE_ARRANGEMENT_PRICE}`);

// Eucalyptus (ใบแซม) price must be 0
assert(
  logic.flowerDefinitions.eucalyptus && logic.flowerDefinitions.eucalyptus.pricePerStem === 0,
  "Eucalyptus (ใบแซม) pricePerStem === 0 (ฟรี)",
  `Got ${logic.flowerDefinitions.eucalyptus ? logic.flowerDefinitions.eucalyptus.pricePerStem : "undefined"}`
);

// New flower types: lavender, poppy
assert(
  logic.flowerDefinitions.lavender !== undefined,
  "flowerDefinitions includes 'lavender' (ลาเวนเดอร์)"
);
assert(
  logic.flowerDefinitions.poppy !== undefined,
  "flowerDefinitions includes 'poppy' (ป๊อปปี้)"
);

// Lavender price: S 39.-
assert(
  logic.flowerDefinitions.lavender && logic.flowerDefinitions.lavender.pricePerStem === 39,
  "Lavender pricePerStem === 39 (S 39.-)",
  `Got ${logic.flowerDefinitions.lavender ? logic.flowerDefinitions.lavender.pricePerStem : "undefined"}`
);

// Poppy price: M 89.- — means per-stem price such that 1 poppy = 89.-
assert(
  logic.flowerDefinitions.poppy && logic.flowerDefinitions.poppy.pricePerStem === 89,
  "Poppy pricePerStem === 89 (M 89.-)",
  `Got ${logic.flowerDefinitions.poppy ? logic.flowerDefinitions.poppy.pricePerStem : "undefined"}`
);

// --- Pricing with BASE=0 ---
// Test empty bouquet
logic.bouquetState.counts = { rose: 0, tulip: 0, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
assert(logic.calculatePrice() === 0, "Empty bouquet (0 stems) price is 0", `Got ${logic.calculatePrice()}`);

// Eucalyptus only — no main flowers
logic.bouquetState.counts = { rose: 0, tulip: 0, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 2, lavender: 0, poppy: 0 };
assert(logic.getMainFlowerCount() === 0, "Eucalyptus only has 0 main flowers");
assert(logic.calculatePrice() === 0, "Eucalyptus only returns price 0 (requires main flower)", `Got ${logic.calculatePrice()}`);

// Daisy: 1 stem = 39.- (pricePerStem=39, BASE=0)
logic.bouquetState.counts = { rose: 0, tulip: 0, sunflower: 0, daisy: 1, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
assert(logic.calculatePrice() === 39, "Single Daisy = 39.- (matches Menu: เริ่มต้น 39.-, BASE=0)", `Got ${logic.calculatePrice()}`);

// Tulip: 1 stem = 39.-
logic.bouquetState.counts = { rose: 0, tulip: 1, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
assert(logic.calculatePrice() === 39, "Single Tulip = 39.- (matches Menu: S 39.-, BASE=0)", `Got ${logic.calculatePrice()}`);

// Lily: 1 stem = 69.- (plan: M=69)
logic.bouquetState.counts = { rose: 0, tulip: 0, sunflower: 0, daisy: 0, lily: 1, eucalyptus: 0, lavender: 0, poppy: 0 };
assert(logic.calculatePrice() === 69, "Single Lily = 69.- (matches Plan: M 69.-, BASE=0)", `Got ${logic.calculatePrice()}`);

// Rose: M 69.-
logic.bouquetState.counts = { rose: 1, tulip: 0, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
assert(logic.calculatePrice() === 69, "Single Rose = 69.- (matches Plan: M 69.-, BASE=0)", `Got ${logic.calculatePrice()}`);

// Rose L 89.-
logic.bouquetState.counts = { rose: 2, tulip: 0, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
// 2 roses at 69 each would be 138, but plan says M=69, L=89
// Accept either per-stem-linear OR rose pricePerStem=69 (1 rose = 69, so per-stem=69)
// Actually from plan: Rose M=69, L=89. So pricePerStem shouldn't be 69.
// Most natural: rose pricePerStem is a tier-based value: 1=69, 2=89 would need tier logic.
// Simplest: per-stem=69 and treat 1 rose as M. Plan is per-bouquet not per-stem.
// Use plan minimum prices: 1 rose = 69, 2 roses = 89, 3 roses (L) = 89 → need tier pricing.
// We won't require exact multi-stem pricing here (no plan spec for per-stem), just check 1 rose = 69.
assert(logic.flowerDefinitions.rose && logic.flowerDefinitions.rose.pricePerStem === 69, "Rose pricePerStem === 69 (M 69.-, BASE=0)", `Got ${logic.flowerDefinitions.rose ? logic.flowerDefinitions.rose.pricePerStem : "undefined"}`);

// Sunflower M 89.-
logic.bouquetState.counts = { rose: 0, tulip: 0, sunflower: 1, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
assert(logic.flowerDefinitions.sunflower && logic.flowerDefinitions.sunflower.pricePerStem === 89, "Sunflower pricePerStem === 89 (M 89.-, BASE=0)", `Got ${logic.flowerDefinitions.sunflower ? logic.flowerDefinitions.sunflower.pricePerStem : "undefined"}`);

// Lavender: 1 = 39.-
logic.bouquetState.counts = { rose: 0, tulip: 0, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 1, poppy: 0 };
assert(logic.calculatePrice() === 39, "Single Lavender = 39.- (Plan: S 39.-, BASE=0)", `Got ${logic.calculatePrice()}`);

// Poppy: 1 = 89.-
logic.bouquetState.counts = { rose: 0, tulip: 0, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 1 };
assert(logic.calculatePrice() === 89, "Single Poppy = 89.- (Plan: M 89.-, BASE=0)", `Got ${logic.calculatePrice()}`);

// Eucalyptus is free (adds 0 to price)
logic.bouquetState.counts = { rose: 0, tulip: 0, sunflower: 0, daisy: 1, lily: 0, eucalyptus: 3, lavender: 0, poppy: 0 };
assert(logic.calculatePrice() === 39, "Daisy + 3 Eucalyptus = 39.- (Eucalyptus free, BASE=0)", `Got ${logic.calculatePrice()}`);

// --- bouquetState per-stem position ---
console.log("\n🎛️ Section 3: Per-Stem Position Control (x, y, z, scale, rotation)");

assert(
  Array.isArray(logic.bouquetState.stems),
  "bouquetState.stems is an array (per-stem position tracking)"
);

// Each stem in stems should have x, y, z, scale, rotation, type
const dummyStem = logic.bouquetState.stems[0] || {};
const stemKeys = ["x", "y", "z", "scale", "rotation", "type"];
stemKeys.forEach((k) => {
  assert(
    k in dummyStem || logic.bouquetState.stems.length === 0,
    `Stem object has '${k}' property (or stems array may be empty until flowers added)`,
    `Missing: ${k}`
  );
});

// Verify stems array is populated after applyPreset
logic.applyPreset("rose");
assert(
  logic.bouquetState.stems.length > 0,
  "After applyPreset('rose'), bouquetState.stems is populated",
  `Length: ${logic.bouquetState.stems.length}`
);

const stemAfterPreset = logic.bouquetState.stems[0];
stemKeys.forEach((k) => {
  assert(
    stemAfterPreset && k in stemAfterPreset,
    `Stem[0] after preset has '${k}' property`,
    `Missing: ${k}`
  );
});

console.log("\n🎯 Section 4: Budget Presets (39, 69, 89, 119) with BASE=0");
logic.applyBudgetPreset(39);
assert(logic.calculatePrice() === 39, "Budget 39 recipe calculates exactly 39.-", `Got ${logic.calculatePrice()}`);

logic.applyBudgetPreset(69);
assert(logic.calculatePrice() === 69, "Budget 69 recipe calculates exactly 69.-", `Got ${logic.calculatePrice()}`);

logic.applyBudgetPreset(89);
assert(logic.calculatePrice() === 89, "Budget 89 recipe calculates exactly 89.-", `Got ${logic.calculatePrice()}`);

logic.applyBudgetPreset(119);
// Budget 119 ด้วยราคาใหม่ BASE=0: Sunflower(89)+Lavender(39)+Eucalyptus(0) = 128.-
// (ราคา 119 ไม่สามารถ sum ได้พอดีด้วย {0,39,69,89} — ใช้ 128 แทน)
assert(logic.calculatePrice() === 128, "Budget 119 combo calculates 128.- (Sunflower+Lavender ด้วยราคาใหม่ BASE=0)", `Got ${logic.calculatePrice()}`);

console.log("\n💐 Section 5: Bouquet Presets (flower types)");
const expectedPresets = ["rose", "tulip", "sunflower", "daisy", "lily", "mixed"];
expectedPresets.forEach((p) => {
  assert(Boolean(logic.bouquetPresets[p]), `Preset '${p}' exists in bouquetPresets`);
  logic.applyPreset(p);
  const price = logic.calculatePrice();
  assert(price > 0, `Preset '${p}' generates valid price > 0: ${price}.-`);
});

// Sunday alias
const sundayCardValue = "sunflower";
assert(Boolean(logic.bouquetPresets[sundayCardValue]), `Sunday card preset '${sundayCardValue}' is valid`);

console.log("\n🏪 Section 6: Shop Presets (ช่อสำเร็จรูปจากรูปจริง)");
assert(typeof logic.shopPresets !== "undefined", "shopPresets is defined");
assert(Array.isArray(logic.shopPresets), "shopPresets is an array");
assert(logic.shopPresets.length >= 5, `shopPresets has at least 5 entries (got ${logic.shopPresets ? logic.shopPresets.length : 0})`);

if (Array.isArray(logic.shopPresets)) {
  logic.shopPresets.forEach((sp, i) => {
    assert(typeof sp.id === "string" && sp.id.length > 0, `shopPresets[${i}].id is non-empty string`);
    assert(typeof sp.name === "string" && sp.name.length > 0, `shopPresets[${i}].name is non-empty string`);
    assert(typeof sp.price === "number" && sp.price > 0, `shopPresets[${i}].price is positive number (got ${sp.price})`);
    assert(typeof sp.image === "string" && sp.image.includes("shop"), `shopPresets[${i}].image path includes 'shop' directory`);
  });

  // Check specific presets from plan
  const sp39 = logic.shopPresets.find((s) => s.price === 39);
  assert(sp39 !== undefined, "shopPresets has a 39.- preset (ทิวลิปชมพูเดี่ยว)");

  const sp89 = logic.shopPresets.filter((s) => s.price === 89);
  assert(sp89.length >= 1, `shopPresets has at least 1 entry at 89.- (got ${sp89.length})`);

  const sp89Poppy = logic.shopPresets.find((s) => s.price === 89 && (s.name.includes("ป๊อปปี้") || s.name.includes("poppy") || s.name.toLowerCase().includes("poppy")));
  assert(sp89Poppy !== undefined, "shopPresets has ป๊อปปี้ M 89.-");

  const sp320 = logic.shopPresets.find((s) => s.price === 320);
  assert(sp320 !== undefined, "shopPresets has ช่อทานตะวัน+เดซี่ 320.-");
}

// sakura must NOT have price in shopPresets; gerbera IS restored and priced in shopPresets
if (Array.isArray(logic.shopPresets)) {
  const noSakuraPriced = !logic.shopPresets.some((s) =>
    (s.name.includes("ซากุระ") || s.name.toLowerCase().includes("sakura")) && typeof s.price === "number" && s.price > 0
  );
  const hasGerberaPriced = logic.shopPresets.some((s) =>
    (s.name.includes("เยอบีร่า") || s.name.toLowerCase().includes("gerbera")) && typeof s.price === "number" && s.price > 0
  );
  assert(noSakuraPriced, "ซากุระ NOT priced in shopPresets (archived)");
  assert(hasGerberaPriced, "เยอบีร่า IS restored and priced in shopPresets");
}

console.log("\n🖼️  Section 7: Shop Images in assets/images/shop/");
const shopDir = path.join(__dirname, "assets", "images", "shop");
assert(fs.existsSync(shopDir), `assets/images/shop/ directory exists`);
if (fs.existsSync(shopDir)) {
  const shopFiles = fs.readdirSync(shopDir).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));
  assert(shopFiles.length >= 5, `assets/images/shop/ has at least 5 images (got ${shopFiles.length})`);
}

console.log("\n🎨 Section 8: Airy Posy-Style Studio Layout, Floating Inspector & 3D Raycasting");
assert(indexHtml.includes('id="top-price-pill"'), "Top bar has dark price pill (#top-price-pill)");
assert(indexHtml.includes('id="btn-reset-bouquet"'), "Top bar has reset bouquet button (#btn-reset-bouquet)");
assert(
  ["flowers", "wrap", "ribbon", "card"].every((t) => indexHtml.includes(`data-tab="${t}"`)),
  "Right sidebar has category tabs (flowers, wrap, ribbon, card)"
);
assert(
  ["all", "single", "bouquet", "foliage"].every((f) => indexHtml.includes(`data-filter="${f}"`)),
  "Flowers tab has filter pills (all, single, bouquet, foliage)"
);
assert(
  ["rose", "tulip", "sunflower", "daisy", "lily", "poppy", "lavender", "eucalyptus"].every(
    (f) => indexHtml.includes(`data-flower-id="${f}"`)
  ),
  "HTML has compact stepper rows for all 8 flower types (including poppy & lavender)"
);
assert(
  indexHtml.includes('id="stem-controls"') && indexHtml.includes('class="stem-controls floating-inspector"'),
  "Floating Inspector popover (#stem-controls.floating-inspector) exists"
);
assert(
  styleCss.includes(".floating-inspector") && styleCss.includes(".stem-xy-pad"),
  "CSS styles .floating-inspector and .stem-xy-pad"
);
assert(
  bouquet3dJs.includes("Raycaster") && bouquet3dJs.includes("onStemSelect"),
  "3D visualizer supports Raycaster direct flower picking (onStemSelect)"
);

const builderContainerCssMatch = styleCss.match(/\.builder-container\s*\{[^}]*\}/);
assert(
  builderContainerCssMatch && !builderContainerCssMatch[0].includes("420px minmax"),
  "CSS .builder-container gives spacious preview column"
);
const bouquetDisplayCssMatch = styleCss.match(/\.bouquet-display\s*\{[^}]*\}/);
assert(
  bouquetDisplayCssMatch && !bouquetDisplayCssMatch[0].includes("height: 380px"),
  "CSS .bouquet-display height is larger than old 380px"
);
assert(
  bouquet3dJs.includes("ResizeObserver"),
  "3D visualizer uses ResizeObserver to keep canvas size synced with container"
);
assert(
  logic.bouquetState.stems.every((s) => s.rotation === 0 && Math.abs(s.tilt || 0) < 0.6),
  "rebuildStems sets rotation=0 (Y spin) and gentle fan tilt (< 0.6 rad)"
);
assert(
  /<input[^>]*data-stem-property="scale"[^>]*max="1\.25"|<input[^>]*max="1\.25"[^>]*data-stem-property="scale"/.test(indexHtml),
  "HTML stem length slider caps max at 1.25"
);
assert(
  indexHtml.includes("ความยาวก้าน") && !indexHtml.includes("ขนาดดอกไม้"),
  "Floating Inspector labels stem control as 'ความยาวก้าน' instead of 'ขนาดดอกไม้'"
);
assert(
  indexHtml.includes("flower-size-picks") && indexHtml.includes("size-pill"),
  "HTML has .flower-size-picks and .size-pill size buttons"
);
assert(
  styleCss.includes(".flower-size-picks") && styleCss.includes(".size-pill"),
  "CSS styles .flower-size-picks and .size-pill"
);
assert(
  bouquet3dJs.includes("31.5") && bouquet3dJs.includes("sizeScale"),
  "bouquet3d.js pulls camera back (z >= 31) and uses stem.sizeScale"
);

// Size selection & pricing check
assert(
  Array.isArray(logic.flowerDefinitions.rose.sizes) && logic.flowerDefinitions.rose.activeSize === "M",
  "flowerDefinitions.rose has sizes array and activeSize='M'"
);
assert(
  Array.isArray(logic.flowerDefinitions.sunflower.sizes) && logic.flowerDefinitions.sunflower.sizes.length === 3,
  "flowerDefinitions.sunflower has 3 sizes (M 89, L 119, XL 149)"
);
if (typeof logic.selectFlowerSize === "function") {
  logic.applyPreset("rose");
  logic.selectFlowerSize("rose", "L");
  assert(
    logic.calculatePrice() === 89,
    "Changing rose size to L updates price to 89.-",
    `Got ${logic.calculatePrice()}`
  );
  logic.selectFlowerSize("rose", "M");
} else {
  assert(false, "selectFlowerSize function exists");
}
logic.applyShopPreset("preset-140-blue");
assert(
  logic.calculatePrice() === 140,
  "Shop preset 'preset-140-blue' calculates exact 140.- price",
  `Got ${logic.calculatePrice()}`
);
logic.applyShopPreset("preset-889-daisy");
assert(
  logic.calculatePrice() === 889,
  "Shop preset 'preset-889-daisy' calculates exact 889.- price",
  `Got ${logic.calculatePrice()}`
);

// CSS brace balance check
const openBraces = (styleCss.match(/\{/g) || []).length;
const closeBraces = (styleCss.match(/\}/g) || []).length;
assert(
  openBraces === closeBraces,
  `CSS braces are balanced ({=${openBraces}, }=${closeBraces})`,
  `Mismatch: {=${openBraces}, }=${closeBraces}`
);

// HTML div nesting check: .stage-stem-strip outside .bouquet-display & .builder-controls-col direct child of .builder-container
const builderStart = indexHtml.indexOf('<div class="builder-container">');
const stemStripStart = indexHtml.indexOf('<div class="stage-stem-strip">');
const sidebarStart = indexHtml.indexOf('<aside class="builder-controls-col"');
function divDepthBetween(html, fromIdx, toIdx) {
  const slice = html.slice(fromIdx, toIdx);
  const opens = (slice.match(/<div\b/g) || []).length;
  const closes = (slice.match(/<\/div>/g) || []).length;
  return opens - closes;
}
const depthAtStemStrip = divDepthBetween(indexHtml, builderStart, stemStripStart);
const depthAtSidebar = divDepthBetween(indexHtml, builderStart, sidebarStart);
assert(
  depthAtStemStrip === 3,
  ".stage-stem-strip is outside .bouquet-display (inside .bouquet-stage-card)",
  `Expected div depth 3, got ${depthAtStemStrip}`
);
assert(
  depthAtSidebar === 1,
  ".builder-controls-col is a direct child of .builder-container",
  `Expected div depth 1, got ${depthAtSidebar}`
);

// 9. Git Repository & .gitignore Integrity
console.log("\n🗂️  Section 9: Git Repository & .gitignore Integrity");
const { execSync } = require("child_process");
const gitignorePath = path.join(__dirname, ".gitignore");
assert(fs.existsSync(gitignorePath), ".gitignore file exists");
const gitignoreContent = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, "utf8") : "";
assert(gitignoreContent.includes("_archive/"), ".gitignore excludes _archive/");
assert(gitignoreContent.includes("*.zip"), ".gitignore excludes *.zip");
assert(gitignoreContent.includes("*.skp") && gitignoreContent.includes("*.skb"), ".gitignore excludes SketchUp files (*.skp, *.skb)");
assert(gitignoreContent.includes("Shared/"), ".gitignore excludes Shared/");

let isGitRepo = false;
try {
  isGitRepo = execSync("git rev-parse --is-inside-work-tree", { cwd: __dirname, stdio: "pipe" }).toString().trim() === "true";
} catch (_) {
  isGitRepo = false;
}
assert(isGitRepo, "Workspace is a valid Git repository");

let archiveIgnored = false;
if (isGitRepo) {
  try {
    execSync("git check-ignore -q _archive/", { cwd: __dirname, stdio: "pipe" });
    archiveIgnored = true;
  } catch (_) {
    archiveIgnored = false;
  }
}
assert(archiveIgnored, "Git actively ignores _archive/");

let trackedFiles = "";
if (isGitRepo) {
  trackedFiles = execSync("git ls-files", { cwd: __dirname, stdio: "pipe" }).toString();
}
assert(
  isGitRepo && trackedFiles.includes("index.html") && !trackedFiles.includes("_archive/"),
  "Git tracks index.html and does not track _archive/"
);

let originUrl = "";
let currentBranch = "";
if (isGitRepo) {
  try {
    originUrl = execSync("git remote get-url origin", { cwd: __dirname, stdio: "pipe" }).toString().trim();
  } catch (_) {
    originUrl = "";
  }
  try {
    currentBranch = execSync("git branch --show-current", { cwd: __dirname, stdio: "pipe" }).toString().trim();
  } catch (_) {
    currentBranch = "";
  }
}
assert(
  originUrl === "https://github.com/worawootriro/love-gift-shop.git",
  "Git origin remote points to worawootriro/love-gift-shop.git",
  `Got '${originUrl}'`
);
assert(currentBranch === "main", "Git current branch is 'main'", `Got '${currentBranch}'`);

// 10. Clean-Slate 3D Flower Models Removal (Awaiting User Reference Photos)
console.log("\n🧹 Section 10: Clean-Slate 3D Flower Models Removal");
{
  const removedBuilders = [
    "function buildRose",
    "function buildTulip",
    "function buildSunflower",
    "function buildDaisy",
    "function buildLily",
    "function buildPoppy",
    "function buildLavender",
    "function buildGerbera",
    "function buildEucalyptus"
  ];
  removedBuilders.forEach((fnSig) => {
    assert(
      !bouquet3dJs.includes(fnSig),
      `bouquet3d.js removed old flower model '${fnSig}' (clean slate awaiting reference photos)`
    );
  });
  assert(
    bouquet3dJs.includes("function createEmptyFlowerSlot") &&
      bouquet3dJs.includes("function createChenilleFiberTexture"),
    "bouquet3d.js keeps empty flower slot stub and chenille texture helper ready for new reference models"
  );
  assert(
    !indexHtml.includes('id="flower-rose-red"') &&
      !indexHtml.includes('id="flower-sunflower"') &&
      !indexHtml.includes('id="flower-gerbera-pink"'),
    "index.html clears old 2D SVG flower models while keeping #stems-group intact"
  );
}

// 11. Per-Stem Independent Color Selection
console.log("\n🎨 Section 11: Per-Stem Independent Color Selection");
assert(
  typeof logic.applyColorToTargetStem === "function",
  "script.js defines applyColorToTargetStem helper"
);
if (typeof logic.applyColorToTargetStem === "function") {
  logic.bouquetState.counts = { rose: 1, tulip: 0, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
  logic.bouquetState.stems = [];
  logic.flowerDefinitions.rose.activeVariant = "rose-pink";
  logic.rebuildStems();
  assert(logic.bouquetState.stems[0].variantId === "rose-pink", "Rose #1 starts as rose-pink");

  // Add Rose #2, then change color to rose-red
  logic.bouquetState.counts.rose = 2;
  logic.rebuildStems();
  logic.selectStem(1, { openInspector: false });
  logic.applyColorToTargetStem("rose", "rose-red");
  assert(
    logic.bouquetState.stems[0].variantId === "rose-pink" && logic.bouquetState.stems[1].variantId === "rose-red",
    "Changing Rose #2 to rose-red preserves Rose #1 as rose-pink",
    `Got [${logic.bouquetState.stems.map((s) => s.variantId).join(", ")}]`
  );

  // Add a 3rd flower (tulip) -> rebuildStems must preserve existing rose colors
  logic.bouquetState.counts.tulip = 1;
  logic.rebuildStems();
  const roses = logic.bouquetState.stems.filter((s) => s.type === "rose");
  assert(
    roses.length === 2 && roses[0].variantId === "rose-pink" && roses[1].variantId === "rose-red",
    "rebuildStems() preserves existing per-stem colors when adding another flower",
    `Got [${roses.map((s) => s.variantId).join(", ")}]`
  );

  // Select Rose #1 (index 0) and change its color to rose-white -> Rose #2 stays rose-red
  logic.selectStem(0, { openInspector: false });
  logic.applyColorToTargetStem("rose", "rose-white");
  const rosesAfter = logic.bouquetState.stems.filter((s) => s.type === "rose");
  assert(
    rosesAfter[0].variantId === "rose-white" && rosesAfter[1].variantId === "rose-red",
    "Selecting Rose #1 and changing color to rose-white does not overwrite Rose #2",
    `Got [${rosesAfter.map((s) => s.variantId).join(", ")}]`
  );

  // Order summary groups by flower + color
  const summaryLines = typeof logic.buildFlowerSummaryLines === "function" ? logic.buildFlowerSummaryLines().join("\n") : "";
  assert(
    summaryLines.includes("ขาวบริสุทธิ์") && summaryLines.includes("แดงคลาสสิก"),
    "buildFlowerSummaryLines() lists both distinct Rose colors separately",
    summaryLines
  );
}

// 12. Per-Stem Independent Size Selection
console.log("\n📏 Section 12: Per-Stem Independent Size Selection");
{
  logic.bouquetState.counts = { rose: 1, tulip: 0, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
  logic.bouquetState.stems = [];
  logic.flowerDefinitions.rose.activeSize = "M";
  logic.flowerDefinitions.rose.pricePerStem = 69;
  logic.flowerDefinitions.rose.activeVariant = "rose-pink";
  logic.rebuildStems();
  assert(logic.bouquetState.stems[0].sizeId === "M", "Rose #1 starts with sizeId 'M'");

  // Add Rose #2, select it, and change size to L
  logic.bouquetState.counts.rose = 2;
  logic.rebuildStems();
  logic.selectStem(1, { openInspector: false });
  logic.selectFlowerSize("rose", "L");
  assert(
    logic.bouquetState.stems[0].sizeId === "M" && logic.bouquetState.stems[1].sizeId === "L",
    "Changing Rose #2 to L preserves Rose #1 as M",
    `Got [${logic.bouquetState.stems.map((s) => s.sizeId).join(", ")}]`
  );
  assert(
    logic.bouquetState.stems[0].sizeScale === 1.0 && logic.bouquetState.stems[1].sizeScale === 1.15,
    "Rose #1 keeps sizeScale 1.0 while Rose #2 has sizeScale 1.15"
  );
  assert(
    logic.calculatePrice() === 158,
    "calculatePrice() sums per-stem sizes: M (69) + L (89) = 158",
    `Got ${logic.calculatePrice()}`
  );

  // Add a 3rd flower (tulip) -> rebuildStems preserves Rose #1 (M) and Rose #2 (L)
  logic.bouquetState.counts.tulip = 1;
  logic.flowerDefinitions.tulip.activeSize = "S";
  logic.rebuildStems();
  const rosesSize = logic.bouquetState.stems.filter((s) => s.type === "rose");
  assert(
    rosesSize.length === 2 && rosesSize[0].sizeId === "M" && rosesSize[1].sizeId === "L",
    "rebuildStems() preserves existing per-stem sizes when adding another flower"
  );
  const sizeSummary = typeof logic.buildFlowerSummaryLines === "function" ? logic.buildFlowerSummaryLines().join("\n") : "";
  assert(
    sizeSummary.includes("ไซซ์ M") && sizeSummary.includes("ไซซ์ L"),
    "buildFlowerSummaryLines() lists both Rose sizes (M and L) separately",
    sizeSummary
  );
}

// 13. Canva Sync: Rose S / Tulip L, Unpriced Flowers Removed from UI (Data Preserved), & New Shop Presets
console.log("\n🌸 Section 13: Canva Sync (Sizes, Archived Flowers, New Shop Presets)");
{
  const roseSizes = logic.flowerDefinitions.rose.sizes || [];
  assert(
    roseSizes.length === 3 && roseSizes.some((s) => s.id === "S" && s.price === 39),
    "Rose has 3 sizes including S 39.-",
    JSON.stringify(roseSizes)
  );
  assert(
    indexHtml.includes('data-flower="rose" data-size="S"'),
    "HTML has Rose S 39.- size pill"
  );

  const tulipSizes = logic.flowerDefinitions.tulip.sizes || [];
  assert(
    tulipSizes.length === 3 && tulipSizes.some((s) => s.id === "L" && s.price === 89),
    "Tulip has 3 sizes including L 89.-",
    JSON.stringify(tulipSizes)
  );
  assert(
    indexHtml.includes('data-flower="tulip" data-size="L"'),
    "HTML has Tulip L 89.- size pill"
  );

  assert(
    !indexHtml.includes("ซากุระ") && indexHtml.includes("เยอบีร่า"),
    "index.html keeps ซากุระ hidden while restoring เยอบีร่า to visible UI"
  );
  assert(
    logic.archivedPendingFlowers &&
      logic.archivedPendingFlowers.sakura &&
      logic.flowerDefinitions.gerbera,
    "script.js preserves ซากุระ in archivedPendingFlowers and activates gerbera in flowerDefinitions"
  );

  assert(
    Array.isArray(logic.shopPresets) && logic.shopPresets.length >= 19,
    `shopPresets includes new Canva bouquets (>= 19, got ${logic.shopPresets.length})`
  );
  const missingPresetImgs = logic.shopPresets
    .map((sp) => sp.image)
    .filter((imgPath) => !fs.existsSync(path.join(__dirname, imgPath)));
  assert(
    missingPresetImgs.length === 0,
    "All shopPresets image files exist on disk",
    `Missing: ${missingPresetImgs.join(", ")}`
  );
}

// 14. Posy Studio Controls (Spread, Arrange, Clear, Undo, Backdrop, Camera Mode)
console.log("\n✨ Section 14: Posy Studio Controls");
{
  assert(
    styleCss.includes("#builder") && styleCss.includes("scroll-margin-top"),
    "CSS sets scroll-margin-top on #builder so sticky header does not overlap"
  );
  assert(
    indexHtml.includes('id="spread-slider"') && indexHtml.includes('id="btn-spread-auto"'),
    "HTML has Top Spread slider and Auto reset button"
  );
  assert(
    indexHtml.includes('id="btn-arrange"') &&
      indexHtml.includes('id="btn-clear-bouquet"') &&
      indexHtml.includes('id="btn-undo-bouquet"'),
    "HTML has Arrange, Clear, and Undo bouquet action buttons"
  );
  assert(
    indexHtml.includes('id="btn-camera-mode"') && indexHtml.includes('id="backdrop-swatches"'),
    "HTML has Camera Mode toggle and Canvas Backdrop swatches"
  );
  assert(
    typeof logic.clearBouquet === "function" &&
      typeof logic.undoBouquet === "function" &&
      typeof logic.applySpreadFactor === "function",
    "script.js defines clearBouquet, undoBouquet, and applySpreadFactor"
  );
  if (typeof logic.clearBouquet === "function" && typeof logic.undoBouquet === "function") {
    logic.bouquetState.counts = { rose: 2, tulip: 1, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
    logic.bouquetState.stems = [];
    logic.rebuildStems();
    logic.applySpreadFactor(1.8);
    assert(
      Math.abs(logic.bouquetState.stems[0].x) > 0.5,
      "applySpreadFactor(1.8) widens stem x spread"
    );
    logic.clearBouquet();
    assert(
      logic.getTotalStems() === 0 && logic.bouquetState.stems.length === 0,
      "clearBouquet() clears all stems to 0"
    );
    logic.undoBouquet();
    assert(
      logic.getTotalStems() === 3 && logic.bouquetState.stems.length === 3,
      "undoBouquet() restores previous bouquet state after Clear"
    );
  }
}

// 15. Phase 1 Boutique Upgrade (Mobile Overflow, Camera Mode Z-Index, Save/Share, Toast, Consistency)
console.log("\n🚀 Section 15: Phase 1 Boutique Upgrade");
{
  assert(
    bouquet3dJs.includes("preserveDrawingBuffer: true"),
    "bouquet3d.js enables preserveDrawingBuffer: true for 3D postcard capture"
  );
  assert(
    indexHtml.includes('id="btn-save-bouquet-img"') && indexHtml.includes('id="btn-share-link"'),
    "HTML has Save Bouquet Postcard and Share Bouquet Link buttons"
  );
  assert(
    !scriptJs.includes("alert("),
    "script.js replaces blocking alert() with non-blocking toast notifications"
  );
  assert(
    styleCss.includes("object-fit: contain;") && styleCss.includes("z-index: 25;"),
    "CSS uses object-fit: contain for preset cards and z-index: 25 for .stage-3d-controls"
  );
  assert(
    !indexHtml.includes("S 49.-") && indexHtml.includes("Poppy <small>ป๊อปปี้</small>"),
    "Catalog copy matches builder pricing (no S 49.-) and includes Thai Poppy subtitle"
  );
  assert(
    typeof logic.encodeBouquetToHash === "function" && typeof logic.decodeBouquetFromHash === "function",
    "script.js defines encodeBouquetToHash and decodeBouquetFromHash"
  );
  if (typeof logic.encodeBouquetToHash === "function" && typeof logic.decodeBouquetFromHash === "function") {
    logic.bouquetState.counts = { rose: 1, tulip: 1, sunflower: 0, daisy: 0, lily: 0, eucalyptus: 0, lavender: 0, poppy: 0 };
    logic.bouquetState.stems = [];
    logic.bouquetState.wrap = "newspaper";
    logic.bouquetState.ribbon = "wine";
    logic.rebuildStems();
    const hash = logic.encodeBouquetToHash();
    const decoded = logic.decodeBouquetFromHash(hash);
    assert(
      decoded && decoded.wrap === "newspaper" && decoded.ribbon === "wine" && decoded.stems.length === 2,
      "Share link hash encodes and decodes bouquet state accurately"
    );
  }
}

// 16. Phase 2 Viral 3D Chenille Craftsmanship, Studio Lighting & Zero-Clipping
console.log("\n✨ Section 16: Phase 2 3D Chenille Craftsmanship & Clipping Fix");
{
  assert(
    bouquet3dJs.includes("function createChenilleMaterial"),
    "bouquet3d.js defines createChenilleMaterial helper for plush velvet/chenille texture"
  );
  assert(
    bouquet3dJs.includes("polygonOffset: true"),
    "buildWrapping uses polygonOffset: true to prevent paper lapel z-fighting"
  );
  assert(
    bouquet3dJs.includes("group.position.set(0, -0.85, 2.35)"),
    "buildRibbon positions bow cleanly in front of wrapper cone (no clipping)"
  );
  assert(
    bouquet3dJs.includes("group.position.set(2.65, 2.5, 3.45)"),
    "buildGreetingCard positions card cleanly in front of right lapel (no clipping)"
  );
  assert(
    bouquet3dJs.includes("ACESFilmicToneMapping"),
    "Visualizer configures ACESFilmicToneMapping for soft studio lighting"
  );
}

// 17. Phase 3 Boutique Brand Polish (Social Proof, Queue Badge, Lookbook Alignment & Footer Contrast)
console.log("\n💖 Section 17: Phase 3 Boutique Brand Polish");
{
  assert(
    indexHtml.includes('id="reviews-section"') && indexHtml.includes("review-card"),
    "HTML includes Social Proof reviews section (#reviews-section) with review cards"
  );
  assert(
    indexHtml.includes('id="queue-status-pill"'),
    "HTML includes Queue & Lead-Time status pill (#queue-status-pill)"
  );
  assert(
    styleCss.includes(".reviews-grid") && styleCss.includes("footer span"),
    "CSS styles .reviews-grid and improves footer span contrast"
  );
}

// 18. 3D Packaging & Stage Integrity (Clean Slate Ready for New Flower Models)
console.log("\n🎁 Section 18: 3D Packaging & Stage Integrity");
{
  assert(
    bouquet3dJs.includes("function buildWrapping") &&
      bouquet3dJs.includes("function buildRibbon") &&
      bouquet3dJs.includes("function buildGreetingCard"),
    "bouquet3d.js preserves 3D wrapping cone, satin ribbon bow, and greeting card intact"
  );
  logic.applyPreset("rose");
  assert(
    typeof logic.computeDefaultStemPlacement === "function" && logic.computeDefaultStemPlacement(0, 1).y === 0 && logic.bouquetState.stems[0]?.y === 0,
    "Default single-flower stem base stays at the wrap core anchor"
  );
  const versionedHash = logic.encodeBouquetToHash();
  const versionedPayload = JSON.parse(Buffer.from(decodeURIComponent(versionedHash.slice(3)), "base64").toString("utf8"));
  assert(
    versionedPayload.layoutVersion === 2 && logic.decodeBouquetFromHash(versionedHash)?.stems[0]?.y === 0,
    "Current draft/share hashes keep the anchored flower base"
  );
  const makeStemHash = (stems) => "#b=" + encodeURIComponent(Buffer.from(JSON.stringify({ s: Array.isArray(stems) ? stems : [stems] }), "utf8").toString("base64"));
  const legacyDefault = logic.decodeBouquetFromHash(makeStemHash({ t: "rose", v: "rose-red", z: "M", x: 0, y: 0.42, d: 0.16, sc: 1, ct: 0 }));
  const legacyCustom = logic.decodeBouquetFromHash(makeStemHash({ t: "rose", v: "rose-red", z: "M", x: 0.3, y: 0.2, d: 0.16, sc: 1, ct: 1 }));
  assert(
    legacyDefault?.stems[0]?.y === 0 && legacyCustom?.stems[0]?.y === 0.2,
    "Legacy drafts migrate default stem lift while preserving manually adjusted height"
  );
  const legacyMultiSlots = [0, 1, 2].map((idx) => logic.computeDefaultStemPlacement(idx, 3, 1, 1));
  const legacyMulti = logic.decodeBouquetFromHash(makeStemHash(legacyMultiSlots.map((slot) => ({
    t: "rose", v: "rose-red", z: "M", x: slot.x, y: slot.y, d: slot.z, sc: 1, ct: 0
  }))));
  assert(
    legacyMulti?.stems.every((stem, idx) => Math.abs(stem.y - (legacyMultiSlots[idx].y - 0.42)) < 0.001),
    "Legacy multi-flower hashes migrate each auto-arranged stem base exactly once"
  );
}

// 19. Picky-Customer Overhaul & Gerbera (เยอบีร่า) Restoration
console.log("\n🕵️‍♀️ Section 19: Picky-Customer Overhaul & Gerbera Restoration");
{
  // 19.1 Gerbera 3D + Flower Definition + UI + Complete 8 Birthday Cards
  assert(
    Boolean(logic.flowerDefinitions.gerbera) &&
      logic.flowerDefinitions.gerbera.pricePerStem === 69 &&
      Array.isArray(logic.flowerDefinitions.gerbera.sizes) &&
      logic.flowerDefinitions.gerbera.sizes.length === 2,
    "flowerDefinitions.gerbera exists with M 69.- and L 89.- sizes"
  );
  assert(
    indexHtml.includes('data-flower-id="gerbera"') &&
      indexHtml.includes('id="product-gerbera"') &&
      indexHtml.includes("วันพุธ (กลางวัน)") &&
      indexHtml.includes("วันศุกร์"),
    "index.html includes Gerbera builder row, catalog card, Wednesday (day), and Friday birthday cards"
  );
  assert(
    styleCss.includes(".day-wednesday {") && styleCss.includes(".day-friday {"),
    "CSS defines pastel card themes (--accent, --accent-dark, --card-bg) for .day-wednesday and .day-friday"
  );

  // 19.2 Missing IG Flower Variants & Consistent Lily Sizes (M 69 / L 89 only)
  assert(
    logic.flowerDefinitions.sunflower.variants.some((v) => v.id === "sunflower-pastel-yellow" && v.name === "เหลืองอ่อนพาสเทล") &&
      logic.flowerDefinitions.lily.variants.some((v) => v.id === "lily-blue") &&
      logic.flowerDefinitions.tulip.variants.some((v) => v.id === "tulip-blue") &&
      logic.flowerDefinitions.tulip.variants.some((v) => v.id === "tulip-red"),
    "flowerDefinitions includes real IG color variants (sunflower-pastel-yellow, lily-blue, tulip-blue, tulip-red)"
  );
  assert(
    logic.flowerDefinitions.lily.sizes.every((s) => s.id !== "S"),
    "Lily sizes are consistently M 69.- and L 89.- (no stray S 39.- mismatch)"
  );

  // 19.3 Shop Preset Exact Color Parity, 24-Daisy Dome & Promo Price Stability on Free Foliage
  logic.applyShopPreset("preset-140-blue");
  assert(
    logic.bouquetState.stems.some((s) => s.variantId === "lily-blue") &&
      logic.bouquetState.stems.some((s) => s.variantId === "lavender-blue"),
    "preset-140-blue ('ช่อน้ำเงิน') renders blue lily and blue lavender in 3D"
  );
  // Adding free eucalyptus must NOT wipe bundle promo price 140.-
  logic.bouquetState.counts.eucalyptus = (logic.bouquetState.counts.eucalyptus || 0) + 1;
  logic.rebuildStems({ preserveTransforms: true });
  assert(
    logic.calculatePrice() === 140,
    "Adding free ใบแซม preserves preset-140-blue bundle price at 140.-",
    `Got ${logic.calculatePrice()}`
  );

  logic.applyShopPreset("preset-200-lily-purple");
  assert(
    logic.bouquetState.stems.filter((s) => s.type === "lily").every((s) => s.variantId === "lily-purple"),
    "preset-200-lily-purple renders purple lilies (not pink)"
  );

  logic.applyShopPreset("preset-286-lily-red");
  assert(
    logic.bouquetState.stems.filter((s) => s.type === "lily").every((s) => s.variantId === "lily-red"),
    "preset-286-lily-red renders red lilies (not pink)"
  );

  logic.applyShopPreset("preset-889-daisy");
  assert(
    logic.bouquetState.stems.length === 24 && logic.calculatePrice() === 889,
    "preset-889-daisy loads full 24-daisy luxury dome at 889.-",
    `Got stems=${logic.bouquetState.stems.length}, price=${logic.calculatePrice()}`
  );

  // 19.4 Budget Preset Resets Previously Clicked L/XL Sizes
  logic.selectFlowerSize("rose", "L");
  logic.applyBudgetPreset(69);
  assert(
    logic.calculatePrice() === 69,
    "applyBudgetPreset(69) resets Rose size to M and calculates exact 69.- even after L was selected",
    `Got ${logic.calculatePrice()}`
  );

  // 19.5 Custom 3D Stem Position Preserved When Adding Another Stem
  logic.applyPreset("rose");
  logic.selectStem(0, { openInspector: false });
  const initialHeight = logic.bouquetState.stems[0].y;
  if (typeof logic.updateSelectedStemXZ === "function") {
    logic.updateSelectedStemXZ(1.75, 0.85);
  }
  logic.bouquetState.counts.eucalyptus = 1;
  logic.rebuildStems({ preserveTransforms: true });
  const movedRose = logic.bouquetState.stems.find((s) => s.type === "rose");
  assert(
    movedRose && movedRose.x === 1.75 && movedRose.z === 0.85 && movedRose.y === initialHeight,
    "rebuildStems({ preserveTransforms: true }) preserves user-customized 3D stem coordinates when adding foliage",
    `Got x=${movedRose ? movedRose.x : "none"}, z=${movedRose ? movedRose.z : "none"}`
  );

  // 19.6 Surprise Arrange Preserves Custom Card Message & Supports Undo
  logic.bouquetState.message = "สุขสันต์วันครบรอบ 3 ปีนะที่รัก รักเธอที่สุดเลย";
  if (typeof logic.surpriseArrange === "function") {
    logic.surpriseArrange();
  }
  assert(
    logic.bouquetState.message === "สุขสันต์วันครบรอบ 3 ปีนะที่รัก รักเธอที่สุดเลย",
    "surpriseArrange() does not overwrite a custom user-written greeting card message",
    `Got '${logic.bouquetState.message}'`
  );

  // 19.7 Share Link Hash Preserves Shop Preset Bundle Price
  logic.applyShopPreset("preset-889-daisy");
  const hash889 = logic.encodeBouquetToHash();
  const decoded889 = logic.decodeBouquetFromHash(hash889);
  assert(
    decoded889 && decoded889.presetPrice === 889 && decoded889.stems.length === 24,
    "Share hash #b=... preserves presetPrice=889 and all 24 stems",
    JSON.stringify(decoded889 ? { presetPrice: decoded889.presetPrice, len: decoded889.stems.length } : null)
  );

  // 19.8 Thai Text Segmentation on 3D Greeting Card & Inspector Color/Size Controls
  assert(
    bouquet3dJs.includes("Segmenter") && bouquet3dJs.includes("Array.from"),
    "bouquet3d.js wraps spaceless Thai greeting card text cleanly using Intl.Segmenter / grapheme fallback"
  );
  assert(
    indexHtml.includes('id="inspector-color-picks"') && indexHtml.includes('id="inspector-size-picks"'),
    "Floating Inspector (#stem-controls) includes direct per-stem color and size pickers"
  );

  // 19.9 IG Parity: Channels (@lo_ve_gift, LINE wika_1541, Shopee), KKU + Postal Shipping Engine, LED Freebie, Festival Nav, More Gifts & FAQ
  assert(
    !indexHtml.includes("tiktok.com/@lovegift_1541") &&
      indexHtml.includes("tiktok.com/@lo_ve_gift") &&
      indexHtml.includes("wika_1541") &&
      indexHtml.includes("s.shopee.co.th/4LIXxJYRlv"),
    "index.html syncs TikTok (@lo_ve_gift), LINE (wika_1541), and Shopee links with Instagram bio"
  );
  assert(
    indexHtml.includes("มข.") &&
      indexHtml.includes("LED") &&
      indexHtml.includes('data-festival=') &&
      indexHtml.includes('id="more-gifts-section"') &&
      indexHtml.includes('id="faq-section"') &&
      indexHtml.includes('property="og:title"'),
    "index.html specifies มข., Free LED lights, interactive data-festival buttons, More IG Gifts section, FAQ, and OpenGraph tags"
  );
  assert(
    typeof logic.calculateShippingFee === "function" &&
      logic.calculateShippingFee("kku", 89) === 0 &&
      logic.calculateShippingFee("postal", 150) === 29 &&
      logic.calculateShippingFee("postal", 200) === 0,
    "calculateShippingFee implements KKU free pickup and nationwide 29.- / >=200.- free shipping"
  );
  assert(
    /style\.css\?v=\w+/.test(indexHtml) &&
      /bouquet3d\.js\?v=\w+/.test(indexHtml) &&
      /script\.js\?v=\w+/.test(indexHtml),
    "index.html versions style.css, bouquet3d.js, and script.js with ?v=... cache-busting query strings"
  );
}

// 20. Hyper-Realistic Korean Layered Empty Bouquet Wrap & Organza Bow (Ref: Canva Page 38)
console.log("\n🎀 Section 20: Hyper-Realistic Korean Layered Empty Bouquet Wrap & Bow");
{
  assert(
    bouquet3dJs.includes("function createPaperScrollFold") &&
      bouquet3dJs.includes("function createTulleRuffleLiner") &&
      bouquet3dJs.includes("function createPleatedSkirt"),
    "bouquet3d.js builds sculpted Korean paper scroll folds, sheer tulle ruffle liner, and flared pleated skirt"
  );
  assert(
    bouquet3dJs.includes("function createRibbonBowLoop") &&
      bouquet3dJs.includes("function createCurvedRibbonTail"),
    "bouquet3d.js builds sculpted 3D ribbon bow loops and gracefully curved S-drape ribbon tails"
  );
  assert(
    bouquet3dJs.includes("function createPaperGrainTexture") &&
      bouquet3dJs.includes("bouquetShadow"),
    "bouquet3d.js includes matte-satin paper grain bump texture and soft studio floor contact shadow"
  );
}

// 21. Photorealistic "LUCKY IS TO HAVE YOU" Rolled-Cone Bouquet Wrap (Ref: User Photo)
console.log("\n🌹 Section 21: Photorealistic LUCKY IS TO HAVE YOU Rolled-Cone Bouquet Wrap");
{
  assert(
    bouquet3dJs.includes("LUCKY IS TO HAVE YOU") &&
      bouquet3dJs.includes("function createWatercolorBackerTexture"),
    "bouquet3d.js builds watercolor dusty-rose LUCKY IS TO HAVE YOU backer card texture"
  );
  assert(
    bouquet3dJs.includes("vertexColors: true") &&
      bouquet3dJs.includes("shadowMap.enabled = true"),
    "bouquet3d.js uses baked vertex-color AO and real-time soft shadow mapping"
  );
  assert(
    bouquet3dJs.includes("function createCrinkledTissueTexture") &&
      bouquet3dJs.includes("function createCascadingPearlStrands"),
    "bouquet3d.js builds crinkled white tissue texture and 3-strand cascading pearl chain"
  );
}

// 22. Photorealistic Layered Real-Photo Bouquet Studio (Approach A)
console.log("\n📸 Section 22: Photorealistic Layered Real-Photo Bouquet Studio");
{
  const backImgPath = path.join(__dirname, "assets/images/bouquet-studio-back.png");
  const frontImgPath = path.join(__dirname, "assets/images/bouquet-studio-front.png");
  assert(
    fs.existsSync(backImgPath) && fs.statSync(backImgPath).size > 20000,
    "assets/images/bouquet-studio-back.png exists and is a non-empty PNG (>20KB)"
  );
  assert(
    fs.existsSync(frontImgPath) && fs.statSync(frontImgPath).size > 20000,
    "assets/images/bouquet-studio-front.png exists and is a non-empty PNG (>20KB)"
  );
  assert(
    bouquet3dJs.includes("function recolorStudioLayer") &&
      bouquet3dJs.includes("function buildStudioPhotoWrap"),
    "bouquet3d.js defines recolorStudioLayer and buildStudioPhotoWrap helpers"
  );
  assert(
    bouquet3dJs.includes("bouquet-studio-back.png") &&
      bouquet3dJs.includes("bouquet-studio-front.png") &&
      bouquet3dJs.includes("toneMapped: false"),
    "bouquet3d.js loads aligned front/back studio PNGs with toneMapped: false"
  );
}

// 23. Blender 5.3 Sculpted 360° 3D Empty Bouquet (.glb + PMREM Studio)
console.log("\n🧊 Section 23: Blender 5.3 Sculpted 360° 3D Empty Bouquet (.glb + PMREM)");
{
  const glbPath = path.join(__dirname, "assets/models/bouquet-empty-wrap.glb");
  const glbOk = fs.existsSync(glbPath) && fs.statSync(glbPath).size > 30000 &&
    fs.readFileSync(glbPath).subarray(0, 4).toString("ascii") === "glTF";
  assert(
    glbOk,
    "assets/models/bouquet-empty-wrap.glb exists (>30KB) with valid binary glTF header"
  );
  assert(fs.existsSync(path.join(__dirname, "assets/vendor/three.min.js")) &&
    indexHtml.includes('src="assets/vendor/three.min.js"'), "Three.js is bundled locally");
  const gltfLoaderPath = path.join(__dirname, "assets/vendor/GLTFLoader.js");
  assert(
    fs.existsSync(gltfLoaderPath) && indexHtml.includes("GLTFLoader.js"),
    "assets/vendor/GLTFLoader.js exists and is loaded by index.html"
  );
  assert(
    bouquet3dJs.includes("function createStudioEnvironment") &&
      bouquet3dJs.includes("PMREMGenerator") &&
      bouquet3dJs.includes("function loadBlenderBouquetModel") &&
      bouquet3dJs.includes("bouquet-empty-wrap.glb"),
    "bouquet3d.js defines createStudioEnvironment (PMREMGenerator) and loadBlenderBouquetModel (.glb)"
  );
}

// 24. Seamless 360° Continuous Hourglass Bouquet (Ref: User Video)
console.log("\n⏳ Section 24: Seamless 360° Continuous Hourglass Bouquet (Ref: User Video)");
{
  const blenderPyPath = path.join(__dirname, "scripts/build_empty_bouquet_glb.py");
  const blenderPy = fs.existsSync(blenderPyPath) ? fs.readFileSync(blenderPyPath, "utf8") : "";
  assert(
    blenderPy.includes("def build_continuous_hourglass_wrap") &&
      blenderPy.includes("Inner_Core"),
    "scripts/build_empty_bouquet_glb.py builds seamless continuous hourglass shell and Inner_Core disc"
  );
  assert(
    blenderPy.includes("j_scroll_curve") &&
      !blenderPy.includes("Wrap_Collar_L"),
    "scripts/build_empty_bouquet_glb.py builds open J-scroll curled lapels without boxy separate Wrap_Collar_L flaps"
  );
  assert(
    bouquet3dJs.includes("1.48") &&
      bouquet3dJs.includes("mat_inner_core"),
    "bouquet3d.js unlocks overhead top-down pitch (1.48 rad) and handles mat_inner_core"
  );
  assert(
    indexHtml.includes('class="bouquet-display has-3d-active"') &&
      bouquet3dJs.includes("deferLoad: true"),
    "index.html hides 2D SVG pre-JS and bouquet3d.js defers studio photo fallback to prevent refresh flash"
  );
}

// 25. Blender 5.3 Sculpted Realistic Rose (.glb)
console.log("\n🌹 Section 25: Blender 5.3 Sculpted Realistic Rose (.glb)");
{
  const roseGlbPath = path.join(__dirname, "assets/models/flower-rose.glb");
  const roseOk = fs.existsSync(roseGlbPath) && fs.statSync(roseGlbPath).size > 30000 &&
    fs.readFileSync(roseGlbPath).subarray(0, 4).toString("ascii") === "glTF";
  assert(
    roseOk,
    "assets/models/flower-rose.glb exists (>30KB) with valid binary glTF header"
  );
  const rosePyPath = path.join(__dirname, "scripts/build_flower_rose_glb.py");
  const rosePy = fs.existsSync(rosePyPath) ? fs.readFileSync(rosePyPath, "utf8") : "";
  assert(
    rosePy.includes("def build_rose_petal") &&
      rosePy.includes("def build_rose_calyx") &&
      rosePy.includes("def build_rose_leaf"),
    "scripts/build_flower_rose_glb.py defines build_rose_petal, build_rose_calyx, and build_rose_leaf"
  );
  assert(
    bouquet3dJs.includes("this.loadFlowers(state.stems") &&
      bouquet3dJs.includes("modelLoader().load(url") && bouquet3dJs.includes("loader.setMeshoptDecoder(MeshoptDecoder)") &&
      bouquet3dJs.includes("flower-rose.glb") &&
      bouquet3dJs.includes("flowerBuilders.rose"),
    "bouquet3d.js loads flower-rose.glb and registers flowerBuilders.rose"
  );
}

// 26. Center-Anchored Stem Base Pivot
console.log("\n📌 Section 26: Center-Anchored Stem Base Pivot");
{
  function makeMockFlower(userData) {
    const pos = {}, rot = {}, sc = {};
    const flower = {
      userData: userData || {},
      position: { set: (x, y, z) => Object.assign(pos, { x, y, z }) },
      rotation: { set: (x, y, z) => Object.assign(rot, { x, y, z }) },
      scale: { setScalar: (v) => Object.assign(sc, { v }) }
    };
    return { flower, pos, rot, sc };
  }

  const m1 = makeMockFlower();
  bouquet3d.applyStemTransform(m1.flower, { x: 2.5, y: 0, z: -1.5, scale: 1, tilt: -0.45, rotation: 1.2 });
  assert(
    m1.pos.x === 0 && m1.pos.z === 0 && m1.rot.z < 0 && m1.rot.x < 0 &&
      Math.abs(m1.rot.z) <= 0.52 && Math.abs(m1.rot.x) <= 0.36 && m1.flower.rotation.order === "XZY",
    "Extreme right/back stem keeps base pinned at (0,0), tilts upper flower right/back, and clamps angles"
  );

  const m2 = makeMockFlower();
  bouquet3d.applyStemTransform(m2.flower, { x: -2.0, y: 0, z: 1.2, scale: 1, tilt: 0.25, rotation: 0.5 });
  assert(
    m2.pos.x === 0 && m2.pos.z === 0 && m2.rot.z > 0 && m2.rot.x > 0,
    "Negative X/positive Z stem keeps base pinned at (0,0) and tilts upper flower left/forward"
  );

  const m3 = makeMockFlower({ baseAnchorY: 0.42 });
  bouquet3d.applyStemTransform(m3.flower, { x: 0, y: 0, z: 0, scale: 1 });
  assert(
    m3.pos.x === 0 && m3.pos.y === 0.42 && m3.pos.z === 0,
    "applyStemTransform respects userData.baseAnchorY = 0.42 for neutral stem"
  );

  const stemMesh = { scale: { y: 1 }, position: { y: 0 } };
  const bloomRoot = { position: { y: 6.4 } };
  const stretchData = {
    stemMesh,
    stemMinY: 0.42,
    stemHeight: 6,
    baseScaleY: 1,
    basePositionY: 0,
    followNodes: [{ node: bloomRoot, baseY: 6.4 }]
  };
  const m4 = makeMockFlower({ baseAnchorY: 0.42, stemLengthParts: stretchData });
  bouquet3d.applyStemTransform(m4.flower, { x: 0, y: 0, z: 0, scale: 1.25, sizeScale: 1 });
  const stretchedStemBaseY = stemMesh.position.y + stretchData.stemMinY * stemMesh.scale.y;
  assert(
    m4.pos.y === 0.42 && Math.abs(stretchedStemBaseY - 0.42) < 0.0001 &&
      Math.abs(stemMesh.scale.y - 1.1) < 0.0001 && bloomRoot.position.y === 7,
    "Stretching stem to 1.25 extends stem and bloom while keeping the base anchored"
  );

  assert(
    bouquet3dJs.includes("STEM_PIVOT_ARM") &&
      bouquet3dJs.includes("baseAnchorY = 0.42") &&
      bouquet3dJs.includes("clone.position.y = -0.42"),
    "bouquet3d.js defines STEM_PIVOT_ARM and wraps createRoseFromGlb with baseAnchorY=0.42 pivot group"
  );
}

// 27. Copy & Sunflower Pastel Yellow Updates
console.log("\n✏️ Section 27: Copy & Sunflower Pastel Yellow Updates");
{
  assert(
    !indexHtml.includes("ช่อสำเร็จรูปจากร้านจริง") &&
      !indexHtml.includes('<h2 id="shop-presets-title">ช่อสำเร็จรูป</h2>'),
    "index.html removes 'ช่อสำเร็จรูปจากร้านจริง' and replaces presets heading"
  );
  assert(
    indexHtml.includes('<h2 id="shop-presets-title">ตัวอย่างช่อ</h2>') &&
      indexHtml.includes('<p class="presets-subtitle-pink">สามารถปรับแต่งเพิ่มเติมได้</p>'),
    "index.html displays 'ตัวอย่างช่อ' heading and pink subtitle 'สามารถปรับแต่งเพิ่มเติมได้'"
  );
  assert(
    styleCss.includes(".presets-subtitle-pink") &&
      styleCss.includes("var(--pink-strong)"),
    "style.css styles .presets-subtitle-pink with --pink-strong"
  );
  assert(
    indexHtml.includes("<h2>ราคาดอกไม้</h2>") &&
      indexHtml.includes("ทุกแบบเลือกสีได้ ห่อช่อฟรีทุกดอก + การ์ด 10.- + ไฟ LED 10.-"),
    "index.html displays 'ราคาดอกไม้' heading and updated card/LED subtitle"
  );
  assert(
    indexHtml.includes('data-variant="sunflower-pastel-yellow"') &&
      indexHtml.includes("เหลืองอ่อนพาสเทล") &&
      indexHtml.includes("#fce883") &&
      scriptJs.includes("sunflower-pastel-yellow") &&
      !indexHtml.includes("ทานตะวันสีชมพู") &&
      !indexHtml.includes("sunflower-pink") &&
      !scriptJs.includes("sunflower-pink"),
    "index.html and script.js replace sunflower-pink with sunflower-pastel-yellow (เหลืองอ่อนพาสเทล, #fce883)"
  );
}

// 28. Crystal Ball LED Lamp (179.-) & Festival Dropdown Filter
console.log("\n🔮 Section 28: Crystal Ball LED Lamp (179.-) & Festival Dropdown Filter");
{
  const crystalDir = path.join(__dirname, "assets/images/gifts/crystal-ball");
  const expectedFiles = [
    "anniversary.jpg",
    "bicycle.jpg",
    "moon.jpg",
    "saturn.jpg",
    "solar-system.jpg",
    "jellyfish.jpg",
    "earth.jpg",
    "dolphin.jpg",
    "clover.jpg"
  ];
  const allExist = expectedFiles.every((f) => fs.existsSync(path.join(crystalDir, f)) && fs.statSync(path.join(crystalDir, f)).size > 10000);
  const noMov = !fs.existsSync(crystalDir) || fs.readdirSync(crystalDir).every((f) => !f.toLowerCase().endsWith(".mov"));
  assert(
    allExist && noMov,
    "assets/images/gifts/crystal-ball contains all 9 crystal ball JPG images and no .mov video"
  );

  const expectedDesigns = [
    "ลาย Happy Anniversary:179",
    "ลายคู่รักปั่นจักรยาน:179",
    "ลายนักบินอวกาศ & ดวงจันทร์:179",
    "ลายดาวเสาร์:179",
    "ลายระบบสุริยะ:179",
    "ลายแมงกะพรุน:179",
    "ลายลูกโลก:179",
    "ลายโลมา:179",
    "ลายใบโคลเวอร์ 4 แฉก:179"
  ];
  assert(
    indexHtml.includes('id="gift-crystal-ball"') &&
      indexHtml.includes('data-festivals="birthday valentine newyear anniversary"') &&
      indexHtml.includes("179 บาท") &&
      expectedDesigns.every((opt) => indexHtml.includes(opt)),
    "index.html includes #gift-crystal-ball with all 4 festival tags and all 9 designs at 179.-"
  );
  assert(
    indexHtml.includes('id="festival-filter-bar"') &&
      indexHtml.includes('data-festival-filter="all"') &&
      indexHtml.includes('data-festival-filter="birthday"') &&
      indexHtml.includes('data-festival-filter="valentine"') &&
      indexHtml.includes('data-festival-filter="newyear"') &&
      indexHtml.includes('data-festival-filter="anniversary"'),
    "index.html includes #festival-filter-bar with all/birthday/valentine/newyear/anniversary buttons"
  );
  assert(
    scriptJs.includes("function filterGiftsByFestival") &&
      scriptJs.includes("function setupCrystalBallGallery") &&
      /handleFestivalSelection[\s\S]*?filterGiftsByFestival/.test(scriptJs),
    "script.js defines filterGiftsByFestival, setupCrystalBallGallery, and wires handleFestivalSelection"
  );
  assert(
    styleCss.includes(".festival-filter-bar") &&
      styleCss.includes(".crystal-design-strip") &&
      styleCss.includes(".crystal-thumb-btn") &&
      styleCss.includes(".product-card.is-festival-hidden"),
    "style.css styles festival filter bar, crystal design thumbnail strip, and hidden filter state"
  );
}

// 29. Deep Code Review & Picky-Customer Overhaul (12 Hypotheses)
console.log("\n🧐 Section 29: Deep Code Review & Picky-Customer Overhaul");
{
  // H1: Unified Card (+10.-) & LED (+10.-) policy (zero contradictory 'การ์ด + ไฟ LED ฟรี' claims) + working add-on calculation
  assert(
    !indexHtml.includes("การ์ด + ไฟ LED ฟรี") &&
      !indexHtml.includes("แถมไฟ LED ฟรี") &&
      !indexHtml.includes("การ์ดข้อความอวยพร (แถมฟรี") &&
      indexHtml.includes('id="addon-card-checkbox"') &&
      indexHtml.includes('id="addon-led-checkbox"'),
    "H1: index.html removes contradictory free card/LED claims and adds #addon-card-checkbox & #addon-led-checkbox (+10.- each)"
  );
  logic.applyPreset("rose");
  logic.bouquetState.includeCard = false;
  logic.bouquetState.includeLed = false;
  const baseRosePrice = logic.calculatePrice();
  logic.bouquetState.includeCard = true;
  const withCardPrice = logic.calculatePrice();
  logic.bouquetState.includeLed = true;
  const withBothPrice = logic.calculatePrice();
  logic.bouquetState.includeCard = false;
  logic.bouquetState.includeLed = false;
  assert(
    baseRosePrice === 69 && withCardPrice === 79 && withBothPrice === 89,
    "H1: calculatePrice() adds +10.- for includeCard and +10.- for includeLed accurately",
    `Got base=${baseRosePrice}, card=${withCardPrice}, both=${withBothPrice}`
  );

  // H2: Fresh default bouquet uses 3D-ready 'rose' preset & stage includes #pending-3d-notice for pending non-rose models
  assert(
    indexHtml.includes('id="pending-3d-notice"') &&
      scriptJs.includes('applyPreset("rose")'),
    "H2: Fresh load defaults to 3D-ready rose bouquet and includes #pending-3d-notice banner for non-rose stems"
  );

  // H3: Deduplicated custom bouquet cart add + unified combined shipping (no double-order or double 29.- shipping)
  if (typeof logic.clearCart === "function" && typeof logic.addActiveBouquetToCart === "function") {
    logic.clearCart();
    logic.applyPreset("rose"); // 69.-
    logic.bouquetState.deliveryMode = "postal";
    logic.addActiveBouquetToCart();
    logic.addActiveBouquetToCart();
    const cItems = logic.getCartItems();
    assert(
      cItems.length === 1 && cItems[0].quantity === 2,
      "H3a: Clicking 'เพิ่มช่อนี้ลงตะกร้า' twice merges identical custom bouquets (quantity=2) instead of duplicating rows"
    );
    logic.clearCart();
    logic.selectFlowerSize("rose", "L"); // 89.- active bouquet (NOT added to cart)
    logic.addCartItem({ id: "catalog:gift-crystal-ball:ลายดาวเสาร์", name: "โคมไฟลูกแก้วคริสตัล", details: "ลายดาวเสาร์", unitPrice: 179, quantity: 1 });
    // Combined = 89 + 179 = 268 (>= 200 -> FREE shipping! Total 268, NOT 89+29 + 179+29 = 326!)
    const combinedOrder = logic.buildCompleteOrderSummaryText();
    assert(
      combinedOrder.includes("268") && !combinedOrder.includes("326") &&
        /summaryText\.textContent\s*=\s*buildCompleteOrderSummaryText\(\)/.test(scriptJs),
      "H3b: Combined active bouquet (89.-) + cart item (179.-) waives postal shipping (>=200.-) both in copied text and live #summary-text",
      combinedOrder
    );
    logic.clearCart();
    logic.bouquetState.deliveryMode = "kku";
  } else {
    assert(false, "H3: clearCart and addActiveBouquetToCart helpers exist");
  }

  // H4 & H7: Stacked full-width .product-cart-controls & .section scroll-margin-top
  assert(
    /\.product-cart-controls\s*\{[^}]*flex-direction:\s*column/.test(styleCss) &&
      /\.section\s*\{[^}]*scroll-margin-top:\s*calc\(var\(--header-height/.test(styleCss) && indexHtml.includes("new ResizeObserver(measure)"),
    "H4 & H7: style.css stacks .product-cart-controls vertically and adds dynamic header scroll offset to .section"
  );

  // H5: Three.js sharedGeometry guard in disposeHierarchy & createRoseFromGlb
  assert(
    bouquet3dJs.includes("sharedGeometry") &&
      /disposeHierarchy[\s\S]*?sharedGeometry/.test(bouquet3dJs),
    "H5: bouquet3d.js marks cloned .glb meshes with sharedGeometry and guards disposeHierarchy against GPU buffer destruction"
  );

  // H6: Share link #b=... tampering protection (reject forged p: 1 on expensive stems)
  {
    const forgedPayload = { w: "blush", r: "gold", p: 1, pid: "preset-39", m: "hi", s: [{ t: "sunflower", v: "sunflower", z: "XL", x: 0, y: 0, d: 0, sc: 1, rt: 0, tl: 0 }] };
    const forgedB64 = Buffer.from(JSON.stringify(forgedPayload), "utf8").toString("base64");
    const decodedForged = logic.decodeBouquetFromHash("#b=" + encodeURIComponent(forgedB64));
    logic.applyDecodedBouquetState(decodedForged);
    assert(
      logic.calculatePrice() === 149,
      "H6: decodeBouquetFromHash rejects forged presetPrice (p:1 / pid:preset-39) when stems are XL Sunflower (149.-)",
      `Got ${logic.calculatePrice()}`
    );
  }

  // H8: Top Spread preserved across Undo and Share Link hash
  if (typeof logic.pushUndoSnapshot === "function") {
    logic.applyPreset("rose");
    logic.applySpreadFactor(1.2);
    logic.pushUndoSnapshot();
    logic.applySpreadFactor(2.05);
    const spreadHash = logic.encodeBouquetToHash();
    logic.undoBouquet();
    const afterUndoSpread = logic.getSpreadFactor();
    const decodedSpread = logic.decodeBouquetFromHash(spreadHash);
    assert(
      Math.abs(afterUndoSpread - 1.2) < 0.01 && decodedSpread && Math.abs(decodedSpread.spreadFactor - 2.05) < 0.01,
      "H8: Top Spread factor is restored by undoBouquet() and preserved in share link hash",
      `afterUndo=${afterUndoSpread}, hashSpread=${decodedSpread && decodedSpread.spreadFactor}`
    );
  } else {
    assert(false, "H8: pushUndoSnapshot is exported for testing");
  }

  // H9: Clicking size pill on an unused flower (count === 0) does NOT wipe active shop preset promo price
  logic.applyShopPreset("preset-140-blue"); // has lily, daisy, lavender (0 roses)
  logic.selectFlowerSize("rose", "L");
  assert(
    logic.calculatePrice() === 140,
    "H9: Clicking size pill on unused flower (0 roses) preserves active shop preset promo price 140.-",
    `Got ${logic.calculatePrice()}`
  );

  // H10, H11, H12: Cart index-based controls + Clear Cart button, safe formatThaiDate, XY pad keyboard handler
  assert(
    indexHtml.includes('id="btn-cart-clear"') &&
      scriptJs.includes("dataset.cartIndex") &&
      typeof logic.formatThaiDate === "function" &&
      !logic.formatThaiDate("invalid-date").includes("NaN") &&
      /stemXyPad\.addEventListener\(["']keydown["']/.test(scriptJs),
    "H10–H12: Clear Cart button, index-safe cart actions, NaN-safe formatThaiDate, and keyboard-accessible #stem-xy-pad exist"
  );
}

// 30. Complete 9-Flower Blender 5.3 (.glb) Botanical Collection
console.log("\n💐 Section 30: Complete 9-Flower Blender 5.3 (.glb) Botanical Collection");
{
  const newFlowers = [
    { key: "tulip", fn: "createTulipFromGlb" },
    { key: "sunflower", fn: "createSunflowerFromGlb" },
    { key: "gerbera", fn: "createGerberaFromGlb" },
    { key: "daisy", fn: "createDaisyFromGlb" },
    { key: "lily", fn: "createLilyFromGlb" },
    { key: "poppy", fn: "createPoppyFromGlb" },
    { key: "lavender", fn: "createLavenderFromGlb" },
    { key: "eucalyptus", fn: "createEucalyptusFromGlb" }
  ];

  newFlowers.forEach(({ key, fn }) => {
    const glbPath = path.join(__dirname, `assets/models/flower-${key}.glb`);
    const size = fs.existsSync(glbPath) ? fs.statSync(glbPath).size : 0;
    const header = size >= 4 ? fs.readFileSync(glbPath).subarray(0, 4).toString("ascii") : "";
    assert(
      size > 25000 && size < 950000 && header === "glTF",
      `assets/models/flower-${key}.glb exists (25KB–950KB) with valid binary glTF header`,
      `size=${size}, header=${header}`
    );

    const pyPath = path.join(__dirname, `scripts/build_flower_${key}_glb.py`);
    assert(
      fs.existsSync(pyPath) && fs.statSync(pyPath).size > 500,
      `scripts/build_flower_${key}_glb.py generator script exists`
    );

    assert(
      bouquet3dJs.includes(`function ${fn}`) &&
        bouquet3dJs.includes(`flower-${key}.glb`) &&
        (bouquet3dJs.includes(`flowerBuilders.${key}`) || bouquet3dJs.includes(`flowerBuilders["${key}"]`) || bouquet3dJs.includes(`${key}: ${fn}`)),
      `bouquet3d.js defines ${fn}, loads flower-${key}.glb, and registers flowerBuilders.${key}`
    );
  });
}

// 31. LG-047 Card Manual/Auto Mode, Budget Add-ons, and Strict Thai Date
console.log("\n🧪 Section 31: LG-047 Card Manual/Auto Mode, Budget Add-ons, and Strict Thai Date");
{
  // Bug #39: Auto vs Manual card selection + Undo / Share Hash / Draft persistence
  logic.applyPreset("rose");
  logic.setCardAddonManual(false);
  logic.bouquetState.includeLed = false;
  logic.bouquetState.message = "";
  const baseRosePrice = logic.calculatePrice();
  assert(
    logic.bouquetState.includeCard === false && logic.bouquetState.cardSelectionMode === "none",
    "Card starts off with cardSelectionMode === 'none'"
  );

  logic.handleCardMessageInput("hello");
  assert(
    logic.bouquetState.includeCard === true &&
      logic.bouquetState.cardSelectionMode === "auto" &&
      logic.calculatePrice() === baseRosePrice + 10,
    "Typing turns auto card ON (+10.-) with cardSelectionMode === 'auto'"
  );
  const autoHash = logic.encodeBouquetToHash();
  const autoDecoded = logic.decodeBouquetFromHash(autoHash);
  assert(
    autoDecoded && autoDecoded.includeCard === true && autoDecoded.cardSelectionMode === "auto",
    "Share/draft hash preserves auto card mode (cm='a')"
  );

  logic.handleCardMessageInput("   ");
  assert(
    logic.bouquetState.includeCard === false &&
      logic.bouquetState.cardSelectionMode === "none" &&
      logic.calculatePrice() === baseRosePrice,
    "Clearing text disables auto-selected card and removes +10.-"
  );

  // Manual blank card stays ON after typing then clearing
  logic.setCardAddonManual(true);
  assert(
    logic.bouquetState.includeCard === true &&
      logic.bouquetState.cardSelectionMode === "manual" &&
      logic.calculatePrice() === baseRosePrice + 10,
    "Manual check turns card ON (+10.-) with cardSelectionMode === 'manual'"
  );
  logic.handleCardMessageInput("hi");
  logic.handleCardMessageInput("");
  assert(
    logic.bouquetState.includeCard === true &&
      logic.bouquetState.cardSelectionMode === "manual" &&
      logic.calculatePrice() === baseRosePrice + 10,
    "Manually checked blank card stays ON after typing and clearing text"
  );

  // Survives Undo
  logic.pushUndoSnapshot();
  logic.setCardAddonManual(false);
  assert(logic.bouquetState.includeCard === false, "Manual uncheck turns card OFF");
  logic.undoBouquet();
  logic.handleCardMessageInput("");
  assert(
    logic.bouquetState.includeCard === true && logic.bouquetState.cardSelectionMode === "manual",
    "Undo restores manual card mode so clearing text keeps card ON"
  );

  // Survives Share Hash & Draft encoding/decoding
  const manualHash = logic.encodeBouquetToHash();
  const manualDecoded = logic.decodeBouquetFromHash(manualHash);
  assert(
    manualDecoded && manualDecoded.includeCard === true && manualDecoded.cardSelectionMode === "manual",
    "Share/draft hash preserves manual card mode (cm='m')"
  );
  logic.setCardAddonManual(false);
  logic.applyDecodedBouquetState(manualDecoded);
  logic.handleCardMessageInput("temp");
  logic.handleCardMessageInput("");
  assert(
    logic.bouquetState.includeCard === true && logic.bouquetState.cardSelectionMode === "manual",
    "applyDecodedBouquetState restores manual mode (clearing text keeps card ON)"
  );

  // Bug #40: Budget presets match 39/69/89/128 even when Card & LED were previously ON, while preserving draft message
  const draftMsg = "รักนะคนเก่ง";
  [
    { input: 39, expected: 39 },
    { input: 69, expected: 69 },
    { input: 89, expected: 89 },
    { input: 119, expected: 128 },
    { input: 128, expected: 128 }
  ].forEach(({ input, expected }) => {
    logic.setCardAddonManual(true);
    logic.bouquetState.includeLed = true;
    logic.bouquetState.message = draftMsg;
    logic.applyBudgetPreset(input);
    assert(
      logic.calculatePrice() === expected &&
        logic.bouquetState.includeCard === false &&
        logic.bouquetState.cardSelectionMode === "none" &&
        logic.bouquetState.includeLed === false &&
        logic.bouquetState.message === draftMsg,
      `applyBudgetPreset(${input}) matches ${expected}.- by turning off excess add-ons and preserving draft message`,
      `price=${logic.calculatePrice()}, card=${logic.bouquetState.includeCard}, mode=${logic.bouquetState.cardSelectionMode}, led=${logic.bouquetState.includeLed}, msg=${logic.bouquetState.message}`
    );
  });

  // Undo restores previous add-ons & manual card mode after budget preset
  logic.setCardAddonManual(true);
  logic.bouquetState.includeLed = true;
  logic.bouquetState.message = draftMsg;
  logic.applyBudgetPreset(39, { recordUndo: true });
  logic.undoBouquet();
  assert(
    logic.bouquetState.includeCard === true &&
      logic.bouquetState.cardSelectionMode === "manual" &&
      logic.bouquetState.includeLed === true &&
      logic.bouquetState.message === draftMsg,
    "Undo after applyBudgetPreset restores manual card, LED, and draft message"
  );
  assert(
    /function applyBudgetPreset[\s\S]*?showToast\(/.test(scriptJs),
    "applyBudgetPreset notifies customer via showToast when disabling add-ons"
  );

  // Bug #43: Strict Thai date formatting rejects null, empty, zero, and nonexistent calendar dates
  const fallbackDate = "ตามนัดหมายทางแชต";
  assert(logic.formatThaiDate(null) === fallbackDate, "formatThaiDate(null) returns chat fallback");
  assert(logic.formatThaiDate(undefined) === fallbackDate, "formatThaiDate(undefined) returns chat fallback");
  assert(logic.formatThaiDate("") === fallbackDate, "formatThaiDate('') returns chat fallback");
  assert(logic.formatThaiDate("   ") === fallbackDate, "formatThaiDate('   ') returns chat fallback");
  assert(logic.formatThaiDate("invalid") === fallbackDate, "formatThaiDate('invalid') returns chat fallback");
  assert(logic.formatThaiDate(0) === fallbackDate, "formatThaiDate(0) returns chat fallback");
  assert(logic.formatThaiDate("2026-02-31") === fallbackDate, "formatThaiDate('2026-02-31') returns chat fallback");
  assert(logic.formatThaiDate("2026-02-29") === fallbackDate, "formatThaiDate('2026-02-29') rejects non-leap year");
  assert(logic.formatThaiDate("2026-04-31") === fallbackDate, "formatThaiDate('2026-04-31') rejects April 31");
  assert(
    logic.formatThaiDate("2024-02-29") === "วันพฤหัสบดีที่ 29 กุมภาพันธ์ 2567",
    "formatThaiDate('2024-02-29') accepts valid leap year date"
  );
  assert(
    logic.formatThaiDate("2026-12-30") === "วันพุธที่ 30 ธันวาคม 2569",
    "formatThaiDate('2026-12-30') formats valid ISO date in Buddhist Era"
  );
  assert(
    logic.formatThaiDate(new Date(2026, 11, 30)) === "วันพุธที่ 30 ธันวาคม 2569",
    "formatThaiDate(Date) formats Date instance in Buddhist Era"
  );
  assert(
    logic.decodeBouquetFromHash(
      "#b=" + encodeURIComponent(Buffer.from(JSON.stringify({ s: [{ t: "rose", v: "rose-red", z: "M" }], pdi: "2026-02-31" })).toString("base64"))
    ) !== null && logic.parseStrictISODate("2026-02-31") === null,
    "parseStrictISODate rejects '2026-02-31' for hash/draft validation"
  );
}

console.log("\n=========================================");
console.log(`Summary: ${passed} PASSED, ${failed} FAILED`);
console.log("=========================================\n");

if (failed > 0) {
  process.exit(1);
} else {
  console.log("🎉 All automated tests PASSED 100%!");
}
