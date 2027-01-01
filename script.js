"use strict";
// =========================================================================
// LoVe Gift Shop - Interactive 3D Model Bouquet Designer & Boutique Cart
// =========================================================================

// --- 1. Flower Definitions & Variants ---
// ห่อช่อฟรี + โบว์ฟรี + การ์ดฟรี + ไฟประดับ LED ฟรีทุกช่อ (BASE_ARRANGEMENT_PRICE = 0)
const flowerDefinitions = {
  rose: {
    name: "กุหลาบ",
    meaning: "ความรัก ความจริงใจ และความผูกพันที่มั่นคง",
    emoji: "🌹",
    pricePerStem: 69, // S 39.-, M 69.-, L 89.-
    defaultSize: "M",
    activeSize: "M",
    sizes: [
      { id: "S", label: "S 39.-", price: 39, sizeScale: 0.88 },
      { id: "M", label: "M 69.-", price: 69, sizeScale: 1.0 },
      { id: "L", label: "L 89.-", price: 89, sizeScale: 1.15 }
    ],
    defaultVariant: "rose-red",
    activeVariant: "rose-red",
    variants: [
      { id: "rose-red", name: "แดงคลาสสิก", color: "#8c0b1c" },
      { id: "rose-pink", name: "ชมพูหวาน", color: "#d94b72" },
      { id: "rose-white", name: "ขาวบริสุทธิ์", color: "#f8f4f0" },
      { id: "rose-blue", name: "ฟ้าโรแมนติก", color: "#2452a8" }
    ]
  },
  tulip: {
    name: "ทิวลิป",
    meaning: "ความรักที่จริงใจ ความสุข และความเรียบหรู",
    emoji: "🌷",
    pricePerStem: 39, // S 39.-, M 69.-, L 89.-
    defaultSize: "S",
    activeSize: "S",
    sizes: [
      { id: "S", label: "S 39.-", price: 39, sizeScale: 0.92 },
      { id: "M", label: "M 69.-", price: 69, sizeScale: 1.08 },
      { id: "L", label: "L 89.-", price: 89, sizeScale: 1.2 }
    ],
    defaultVariant: "tulip-pink",
    activeVariant: "tulip-pink",
    variants: [
      { id: "tulip-pink", name: "ชมพูละมุน", color: "#e91e63" },
      { id: "tulip-white", name: "ขาวหวาน", color: "#fafafa" },
      { id: "tulip-purple", name: "ม่วงพาสเทล", color: "#8e24aa" },
      { id: "tulip-orange", name: "ส้มสดใส", color: "#ff6d00" },
      { id: "tulip-blue", name: "น้ำเงินละมุน", color: "#5c85d6" },
      { id: "tulip-red", name: "แดงคลาสสิก", color: "#c9184a" }
    ]
  },
  sunflower: {
    name: "ทานตะวัน",
    meaning: "สดใส มีพลังบวก และความสำเร็จที่มั่นคง",
    emoji: "🌻",
    pricePerStem: 89, // M 89.-, L 119.-, XL 149.-
    defaultSize: "M",
    activeSize: "M",
    sizes: [
      { id: "M", label: "M 89.-", price: 89, sizeScale: 1.0 },
      { id: "L", label: "L 119.-", price: 119, sizeScale: 1.14 },
      { id: "XL", label: "XL 149.-", price: 149, sizeScale: 1.26 }
    ],
    defaultVariant: "sunflower",
    activeVariant: "sunflower",
    variants: [
      { id: "sunflower", name: "เหลืองทอง", color: "#ffb703" },
      { id: "sunflower-orange", name: "ส้มอบอุ่น", color: "#f4a261" },
      { id: "sunflower-pastel-yellow", name: "เหลืองอ่อนพาสเทล", color: "#fce883" }
    ]
  },
  velvetGerbera: {
    name: "เยอบีร่ากำมะหยี่",
    meaning: "ความอบอุ่นและความจริงใจ",
    emoji: "🌼",
    pricePerStem: 69,
    defaultSize: "M",
    activeSize: "M",
    sizes: [
      { id: "M", label: "M 69.-", price: 69, sizeScale: 1 },
      { id: "L", label: "L 89.-", price: 89, sizeScale: 1.16 }
    ],
    defaultVariant: "velvet-cream",
    activeVariant: "velvet-cream",
    variants: [{ id: "velvet-cream", name: "ครีมวานิลลา", color: "#fff1d2" }]
  },
  gerbera: {
    name: "เยอบีร่า",
    meaning: "ดอกไม้แห่งความสดใส รอยยิ้ม ความสุข และพลังบวก",
    emoji: "🌼",
    pricePerStem: 69, // M 69.-, L 89.-
    defaultSize: "M",
    activeSize: "M",
    sizes: [
      { id: "M", label: "M 69.-", price: 69, sizeScale: 1.0 },
      { id: "L", label: "L 89.-", price: 89, sizeScale: 1.16 }
    ],
    defaultVariant: "gerbera-pink",
    activeVariant: "gerbera-pink",
    variants: [
      { id: "gerbera-pink", name: "ชมพูพาสเทล", color: "#f497b6" },
      { id: "gerbera-yellow", name: "เหลืองสดใส", color: "#ffd166" },
      { id: "gerbera-orange", name: "ส้มพีช", color: "#f79d65" },
      { id: "gerbera-white", name: "ขาวครีม", color: "#fff8f0" },
      { id: "gerbera-red", name: "แดงสด", color: "#e53935" }
    ]
  },
  daisy: {
    name: "เดซี่",
    meaning: "ความสดใสน่ารัก มิตรภาพบริสุทธิ์ และความสุขใจ",
    emoji: "🌼",
    pricePerStem: 39, // S 39.-
    defaultSize: "S",
    activeSize: "S",
    sizes: [
      { id: "S", label: "S 39.-", price: 39, sizeScale: 1.0 }
    ],
    defaultVariant: "daisy",
    activeVariant: "daisy",
    variants: [
      { id: "daisy", name: "ขาวบริสุทธิ์", color: "#ffffff" },
      { id: "daisy-pink", name: "ชมพูน่ารัก", color: "#ffb7c5" },
      { id: "daisy-blue", name: "ฟ้าละมุน", color: "#90caf9" }
    ]
  },
  lily: {
    name: "ลิลลี่",
    meaning: "ความบริสุทธิ์ ความอ่อนหวาน และความจริงใจ",
    emoji: "🌸",
    pricePerStem: 69, // M 69.-, L 89.- (ตรงกันทุกจุดบนเว็บและ IG)
    defaultSize: "M",
    activeSize: "M",
    sizes: [
      { id: "M", label: "M 69.-", price: 69, sizeScale: 1.0 },
      { id: "L", label: "L 89.-", price: 89, sizeScale: 1.15 }
    ],
    defaultVariant: "lily",
    activeVariant: "lily",
    variants: [
      { id: "lily", name: "ชมพูบลัช", color: "#f8bbd0" },
      { id: "lily-white", name: "ขาวบริสุทธิ์", color: "#fafafa" },
      { id: "lily-purple", name: "ม่วงอ่อน", color: "#ce93d8" },
      { id: "lily-red", name: "แดงสดใส", color: "#e53935" },
      { id: "lily-blue", name: "น้ำเงินรอยัล", color: "#1e4db7" }
    ]
  },
  poppy: {
    name: "ป๊อปปี้",
    meaning: "ความงามที่บอบบาง ความฝัน และความประทับใจที่ยั่งยืน",
    emoji: "🌺",
    pricePerStem: 89, // M 89.-, L 119.-
    defaultSize: "M",
    activeSize: "M",
    sizes: [
      { id: "M", label: "M 89.-", price: 89, sizeScale: 1.0 },
      { id: "L", label: "L 119.-", price: 119, sizeScale: 1.15 }
    ],
    defaultVariant: "poppy-pink",
    activeVariant: "poppy-pink",
    variants: [
      { id: "poppy-pink", name: "ชมพูอ่อน", color: "#f8bbd0" },
      { id: "poppy-red", name: "แดงสด", color: "#d32f2f" },
      { id: "poppy-white", name: "ขาวนวล", color: "#fafafa" }
    ]
  },
  lavender: {
    name: "ลาเวนเดอร์",
    meaning: "ความสงบ ความบริสุทธิ์ และเสน่ห์ที่น่าหลงใหล",
    emoji: "💜",
    pricePerStem: 39, // S 39.-
    defaultSize: "S",
    activeSize: "S",
    sizes: [
      { id: "S", label: "S 39.-", price: 39, sizeScale: 1.0 }
    ],
    defaultVariant: "lavender",
    activeVariant: "lavender",
    variants: [
      { id: "lavender", name: "ม่วงลาเวนเดอร์", color: "#9575cd" },
      { id: "lavender-blue", name: "น้ำเงินอ่อน", color: "#64b5f6" }
    ]
  },
  eucalyptus: {
    name: "ใบแซม",
    meaning: "ใบแซมธรรมชาติ ช่วยให้ช่อดอกไม้ดูมีมิติสมบูรณ์ — ฟรีทุกก้าน",
    emoji: "🌿",
    pricePerStem: 0,
    defaultSize: "free",
    activeSize: "free",
    sizes: [
      { id: "free", label: "ฟรี", price: 0, sizeScale: 1.0 }
    ],
    defaultVariant: "eucalyptus",
    activeVariant: "eucalyptus",
    variants: [
      { id: "eucalyptus", name: "เขียวเสจ", color: "#6b9071" }
    ]
  }
};

// ห่อช่อฟรี + โบว์ฟรี ไม่มีขั้นต่ำ (ตัวเลือกเสริม การ์ด +10.- / ไฟ LED +10.-)
const BASE_ARRANGEMENT_PRICE = 0;
const CARD_ADDON_PRICE = 10;
const LED_ADDON_PRICE = 10;
const MAX_MAIN_STEMS = 12;
const MAX_FOLIAGE_STEMS = 4;
const MAX_RENDER_STEMS = 24;
const NATIONWIDE_FREE_SHIPPING_MIN = 200;
const NATIONWIDE_SHIPPING_FEE = 29;

const wrapColors = [
  { id: "blush", name: "ชมพูบลัช (Blush Pink)", color: "#f2bebd", fold: "#dfa09f", stroke: "#cc8686" },
  { id: "cream", name: "ครีมวานิลลา (Cream)", color: "#fff8ee", fold: "#faedd9", stroke: "#ebd5be" },
  { id: "kraft", name: "คราฟต์เอิร์ธโทน (Kraft)", color: "#dfc3a1", fold: "#cfae88", stroke: "#b89771" },
  { id: "newspaper", name: "หนังสือพิมพ์วินเทจ (Newspaper)", color: "#e8e0d0", fold: "#d4c9b4", stroke: "#b8aa95" },
  { id: "lilac", name: "ม่วงพาสเทล (Lilac)", color: "#f0eaf8", fold: "#ded2ee", stroke: "#cbbae3" },
  { id: "blue", name: "ฟ้าละมุน (Baby Blue)", color: "#e3f2fd", fold: "#bbdefb", stroke: "#90caf9" },
  { id: "white", name: "ขาวคลีน (Pure White)", color: "#ffffff", fold: "#f5f5f5", stroke: "#e0e0e0" },
  { id: "black", name: "ดำมิดไนท์ (Midnight)", color: "#2d2a32", fold: "#1e1b22", stroke: "#403b47" },
  { id: "sage", name: "เขียวเสจ (Sage Green)", color: "#e8ede7", fold: "#c8d6c7", stroke: "#a8bca7" }
];

const ribbonColors = [
  { id: "gold", name: "ทองแชมเปญ (Gold Ribbon)", color: "#d4a373" },
  { id: "wine", name: "แดงไวน์ (Burgundy Wine)", color: "#8b1e3f" },
  { id: "pink", name: "ชมพูเบบี้ (Baby Pink)", color: "#f28482" },
  { id: "white", name: "ขาวซาติน (Satin White)", color: "#f7f7f7" },
  { id: "black", name: "ดำคลาสสิก (Classic Black)", color: "#212529" },
  { id: "cream", name: "ครีมมินิมอล (Cream)", color: "#f0debe" },
  { id: "sage", name: "เขียวเสจ (Sage Green)", color: "#5b8a6e" },
  { id: "navy", name: "กรมท่าหรู (Royal Navy)", color: "#2b3a4a" }
];

const surpriseGreetings = [
  "สุขสันต์วันพิเศษ มีความสุขมากๆ น้า 💐",
  "🎂 Happy Birthday! ขอให้ปีนี้ใจดีกับเธอ",
  "🎉 Congratulations! ยินดีกับความสำเร็จด้วยนะ",
  "💐 ขอบคุณสำหรับรอยยิ้มและเรื่องราวดีๆ นะ",
  "💖 ขอให้วันนี้เป็นวันที่สดใสและใจดีกับเธอ",
  "✌️ สู้ๆ นะ เหนื่อยไหม เป็นกำลังใจให้เสมอ",
  "✨ ยินดีด้วยนะ คนเก่ง เก่งที่สุดเลย!"
];

const DEFAULT_CARD_MESSAGES = new Set([
  "",
  "สุขสันต์วันพิเศษ มีความสุขมากๆ น้า 💐",
  "🎂 สุขสันต์วันเกิดนะ",
  "🎉 ยินดีด้วยนะ คนเก่ง!",
  "💐 ขอบคุณสำหรับรอยยิ้มนะ",
  "💖 ขอให้วันนี้เป็นวันที่ดี",
  "✌️ สู้ๆ นะ เป็นกำลังใจให้",
  ...surpriseGreetings
]);

// Presets for 1-Click Arranging
const bouquetPresets = {
  rose: {
    name: "ช่อกุหลาบ",
    counts: { rose: 1, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { rose: "rose-red" },
    meaning: "กุหลาบ: ตัวแทนความรัก คลาสสิกและจริงใจเสมอ (1 ดอก · 69.-)"
  },
  tulip: {
    name: "ช่อทิวลิป",
    counts: { rose: 0, tulip: 2, sunflower: 0, gerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { tulip: "tulip-pink" },
    meaning: "ทิวลิป: เรียบหรู ละมุนใจ สื่อถึงความรักที่มั่นคง (2 ดอก + แซม · 78.-)"
  },
  sunflower: {
    name: "ช่อทานตะวัน",
    counts: { rose: 0, tulip: 0, sunflower: 1, gerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { sunflower: "sunflower" },
    meaning: "ทานตะวัน: สดใส มีพลังบวก และก้าวหน้าอย่างมั่นคง (1 ดอก + แซม · 89.-)"
  },
  velvetGerbera: {
    name: "ช่อเยอบีร่ากำมะหยี่",
    counts: { velvetGerbera: 1 },
    variantOverrides: { velvetGerbera: "velvet-cream" },
    meaning: "เยอบีร่ากำมะหยี่สีครีม เกสรส้มใจกลางสีดำ (1 ดอก · 69.-)"
  },
  gerbera: {
    name: "ช่อเยอบีร่า",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 1, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { gerbera: "gerbera-pink" },
    meaning: "เยอบีร่า: สดใส รอยยิ้ม และพลังบวก (1 ดอก + แซม · 69.-)"
  },
  daisy: {
    name: "ช่อเดซี่",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 1, lily: 0, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { daisy: "daisy" },
    meaning: "เดซี่: น่ารัก สดใส มิตรภาพที่บริสุทธิ์ (1 ดอก · 39.-)"
  },
  lily: {
    name: "ช่อลิลลี่",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 1, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { lily: "lily" },
    meaning: "ลิลลี่: อ่อนหวาน บริสุทธิ์ และความจริงใจจากหัวใจ (1 ดอก + แซม · 69.-)"
  },
  lavender: {
    name: "ช่อลาเวนเดอร์",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 1, eucalyptus: 0 },
    variantOverrides: { lavender: "lavender" },
    meaning: "ลาเวนเดอร์: ดอกโทนม่วงสำหรับช่อเรียบสงบ (1 ดอก · 39.-)"
  },
  poppy: {
    name: "ช่อป๊อปปี้",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 0, poppy: 1, lavender: 0, eucalyptus: 0 },
    variantOverrides: { poppy: "poppy-pink" },
    meaning: "ป๊อปปี้: ดอกสีสดสำหรับช่อที่มีจุดเด่น (1 ดอก · 89.-)"
  },
  mixed: {
    name: "ช่อรวมมิตรยอดนิยม",
    counts: { rose: 1, tulip: 1, sunflower: 0, gerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { rose: "rose-red", tulip: "tulip-pink" },
    meaning: "ช่อรวมมิตร: กุหลาบ + ทิวลิป ผสมสีสันหลากสี (2 ดอก · 108.-)"
  }
};

// ===== Shop Presets (ช่อสำเร็จรูปตรงตามรูปจริงและตัวเลขบนภาพของร้าน 100%) =====
const shopPresets = [
  {
    id: "preset-39",
    name: "ทิวลิปชมพูเดี่ยว",
    description: "ทิวลิปชมพู S 1 ดอก ห่อสวยผูกโบว์ฟรี",
    price: 39,
    image: "assets/images/shop/imgi_30_820335904_17951996808271286_7167898094691134367_n.jpg",
    counts: { rose: 0, tulip: 1, sunflower: 0, gerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { tulip: "tulip-pink" },
    sizeOverrides: { tulip: "S" },
    wrap: "white",
    ribbon: "pink"
  },
  {
    id: "preset-108-gerbera-tulip",
    name: "ช่อเยอบีร่าชมพู + ทิวลิป",
    description: "เยอบีร่าชมพูพาสเทล M คู่ทิวลิปชมพู ห่อคราฟต์ทูโทนขาวละมุน",
    price: 108,
    image: "assets/images/shop/canva_gerbera_tulip_108.webp",
    counts: { rose: 0, tulip: 1, sunflower: 0, gerbera: 1, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { gerbera: "gerbera-pink", tulip: "tulip-pink" },
    sizeOverrides: { gerbera: "M", tulip: "S" },
    wrap: "kraft",
    ribbon: "pink"
  },
  {
    id: "preset-89-poppy",
    name: "ป๊อปปี้ชมพู M",
    description: "ป๊อปปี้ชมพูเกสรมุกขาว ขนาด M ห่อหนังสือพิมพ์ผูกโบว์ขาว",
    price: 89,
    image: "assets/images/shop/imgi_20_830325176_17953208670271286_1318576495502137921_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 0, poppy: 1, lavender: 0, eucalyptus: 0 },
    variantOverrides: { poppy: "poppy-pink" },
    sizeOverrides: { poppy: "M" },
    wrap: "newspaper",
    ribbon: "white"
  },
  {
    id: "preset-89-lily",
    name: "ลิลลี่ขาว-ชมพู L",
    description: "ลิลลี่ขาวอมชมพูดอกใหญ่ ห่อหนังสือพิมพ์และม่วงพาสเทล",
    price: 89,
    image: "assets/images/shop/imgi_14_838363328_17954132820271286_5235148250776365672_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 1, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { lily: "lily-white" },
    sizeOverrides: { lily: "L" },
    wrap: "lilac",
    ribbon: "white"
  },
  {
    id: "preset-89-sunflower",
    name: "ทานตะวัน M",
    description: "ทานตะวันสดใส ขนาด M ห่อขาว/หนังสือพิมพ์คลาสสิก",
    price: 89,
    image: "assets/images/shop/imgi_27_810962178_17952268311271286_5246068995574884750_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 1, gerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { sunflower: "sunflower" },
    sizeOverrides: { sunflower: "M" },
    wrap: "newspaper",
    ribbon: "white"
  },
  {
    id: "preset-140-blue",
    name: "ช่อน้ำเงิน (โปรจาก 147.-)",
    description: "ลิลลี่น้ำเงิน M + ลาเวนเดอร์น้ำเงิน + เดซี่ขาว ห่อฟ้าผูกโบว์น้ำเงิน",
    price: 140,
    image: "assets/images/shop/imgi_17_832835861_17953580922271286_156917554430858018_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 1, lily: 1, poppy: 0, lavender: 1, eucalyptus: 0 },
    variantOverrides: { lily: "lily-blue", daisy: "daisy", lavender: "lavender-blue" },
    sizeOverrides: { lily: "M" },
    wrap: "blue",
    ribbon: "navy"
  },
  {
    id: "preset-170-tulip-daisy",
    name: "ช่อทิวลิปชมพู + ลิลลี่คู่ (โปรจาก 177.-)",
    description: "ทิวลิปชมพู S 1 ดอก + ลิลลี่ชมพู M 2 ดอก ห่อคราฟต์ขาวชมพู",
    price: 170,
    image: "assets/images/shop/imgi_16_836045322_17953840611271286_5231975374189671469_n.jpg",
    counts: { rose: 0, tulip: 1, sunflower: 0, gerbera: 0, daisy: 0, lily: 2, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { tulip: "tulip-pink", lily: "lily" },
    sizeOverrides: { tulip: "S", lily: "M" },
    wrap: "kraft",
    ribbon: "pink"
  },
  {
    id: "preset-180-lily-kraft",
    name: "ช่อลิลลี่ชมพู + เดซี่ 3 ดอก (โปรจาก 186.-)",
    description: "ลิลลี่ชมพู M + เดซี่ 3 ดอก ห่อหนังสือพิมพ์วินเทจผูกโบว์ครีม",
    price: 180,
    image: "assets/images/shop/imgi_18_832962208_17953580823271286_5747039145394930725_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 3, lily: 1, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { lily: "lily", daisy: "daisy" },
    sizeOverrides: { lily: "M" },
    wrap: "newspaper",
    ribbon: "cream"
  },
  {
    id: "preset-200-lily-purple",
    name: "ช่อลิลลี่ม่วงคู่ + ลาเวนเดอร์ (โปรจาก 216.-)",
    description: "ลิลลี่ม่วงอ่อน M 2 ดอก + ลาเวนเดอร์ม่วงและฟ้า 2 ก้าน",
    price: 200,
    image: "assets/images/shop/imgi_22_825323553_17952952812271286_7102836271243211461_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 2, poppy: 0, lavender: 2, eucalyptus: 1 },
    variantOverrides: { lily: "lily-purple", lavender: "lavender" },
    perStemSpecs: {
      lily: [{ variantId: "lily-purple", sizeId: "M" }, { variantId: "lily-purple", sizeId: "M" }],
      lavender: [{ variantId: "lavender", sizeId: "S" }, { variantId: "lavender-blue", sizeId: "S" }]
    },
    wrap: "lilac",
    ribbon: "gold"
  },
  {
    id: "preset-219-pink",
    name: "ช่อลิลลี่พาสเทลคู่ + เดซี่",
    description: "ลิลลี่ม่วงพาสเทล + ลิลลี่ชมพูบลัช + เดซี่ 2 ดอก ห่อครีมชมพู",
    price: 219,
    image: "assets/images/shop/imgi_19_833274913_17953367265271286_7483829133011353668_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 2, lily: 2, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { lily: "lily", daisy: "daisy" },
    perStemSpecs: {
      lily: [{ variantId: "lily-purple", sizeId: "M" }, { variantId: "lily", sizeId: "M" }],
      daisy: [{ variantId: "daisy", sizeId: "S" }, { variantId: "daisy-pink", sizeId: "S" }]
    },
    wrap: "blush",
    ribbon: "cream"
  },
  {
    id: "preset-225-lily-blue",
    name: "ช่อลิลลี่แดง + เดซี่ 4 ดอก ห่อขาว",
    description: "ลิลลี่แดงกำมะหยี่ M + เดซี่ขาว 4 ดอก พร้อมใบแซมฟรี ห่อขาวหรู (ส่งฟรี!)",
    price: 225,
    image: "assets/images/shop/imgi_43_780157957_17947399137271286_6177902921997818427_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 4, lily: 1, poppy: 0, lavender: 0, eucalyptus: 2 },
    variantOverrides: { lily: "lily-red", daisy: "daisy" },
    sizeOverrides: { lily: "M" },
    wrap: "white",
    ribbon: "pink"
  },
  {
    id: "preset-286-lily-red",
    name: "ช่อลิลลี่แดงไวน์พรีเมียม",
    description: "ลิลลี่แดงขอบขาว L 2 ดอก + ลิลลี่แดง M 1 ดอก + ทิวลิปแดง S พร้อมใบแซม (ส่งฟรี!)",
    price: 286,
    image: "assets/images/shop/imgi_13_839361308_17954133195271286_7632725010100566453_n.jpg",
    counts: { rose: 0, tulip: 1, sunflower: 0, gerbera: 0, daisy: 0, lily: 3, poppy: 0, lavender: 0, eucalyptus: 2 },
    variantOverrides: { lily: "lily-red", tulip: "tulip-red" },
    perStemSpecs: {
      lily: [
        { variantId: "lily-red", sizeId: "L" },
        { variantId: "lily-red", sizeId: "L" },
        { variantId: "lily-red", sizeId: "M" }
      ],
      tulip: [{ variantId: "tulip-red", sizeId: "S" }]
    },
    wrap: "black",
    ribbon: "wine"
  },
  {
    id: "preset-320-sun-daisy",
    name: "ช่อทานตะวันคู่ + เดซี่ (โปรจาก 334.-)",
    description: "ทานตะวัน M 2 ดอก + เดซี่ขาว 4 ดอก ห่อกระดาษคราฟต์อบอุ่น (ส่งฟรี!)",
    price: 320,
    image: "assets/images/shop/imgi_15_834767177_17953840887271286_1835764063208095534_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 2, gerbera: 0, daisy: 4, lily: 0, poppy: 0, lavender: 0, eucalyptus: 1 },
    variantOverrides: { sunflower: "sunflower", daisy: "daisy" },
    sizeOverrides: { sunflower: "M" },
    wrap: "kraft",
    ribbon: "gold"
  },
  {
    id: "preset-399-sun-daisy-large",
    name: "ช่อทานตะวัน + เดซี่ 9 ดอก (โปรจาก 440.-)",
    description: "ทานตะวัน M 1 ดอก ล้อมด้วยเดซี่ขาว 9 ดอก พร้อมใบแซม (ส่งฟรี!)",
    price: 399,
    image: "assets/images/shop/imgi_12_839531345_17954274168271286_1023152173205214740_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 1, gerbera: 0, daisy: 9, lily: 0, poppy: 0, lavender: 0, eucalyptus: 2 },
    variantOverrides: { sunflower: "sunflower", daisy: "daisy" },
    sizeOverrides: { sunflower: "M" },
    wrap: "kraft",
    ribbon: "cream"
  },
  {
    id: "preset-889-daisy",
    name: "ช่อเดซี่ใหญ่ 24 ดอก (พรีเมียม · โปรจาก 936.-)",
    description: "เดซี่ขาว 24 ดอกเต็มช่ออลังการ ห่อขาวโบว์ทอง (ส่งฟรีทั่วไทย!)",
    price: 889,
    image: "assets/images/shop/imgi_31_840363426_17954466999271286_3734980777216177966_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 24, lily: 0, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { daisy: "daisy" },
    wrap: "white",
    ribbon: "gold"
  },
  {
    id: "preset-89-lily-red-newspaper",
    name: "ลิลลี่แดงห่อหนังสือพิมพ์",
    description: "ลิลลี่แดงขอบขาว L ห่อกระดาษหนังสือพิมพ์และแดงวินเทจ",
    price: 89,
    image: "assets/images/shop/imgi_21_828598178_17953061490271286_7111803019207541117_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 1, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { lily: "lily-red" },
    sizeOverrides: { lily: "L" },
    wrap: "newspaper",
    ribbon: "wine"
  },
  {
    id: "preset-89-sunflower-white",
    name: "ทานตะวัน M ห่อขาวชมพู",
    description: "ทานตะวันลวดกำมะหยี่ M ห่อขาวผูกโบว์ชมพูละมุน",
    price: 89,
    image: "assets/images/shop/imgi_28_819470251_17952138696271286_5063456845261821943_n.jpg",
    counts: { rose: 0, tulip: 0, sunflower: 1, gerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { sunflower: "sunflower" },
    sizeOverrides: { sunflower: "M" },
    wrap: "white",
    ribbon: "pink"
  },
  {
    id: "preset-89-lily-black",
    name: "ลิลลี่แดงห่อดำทอง",
    description: "ลิลลี่แดงขอบขาว L ห่อดำขอบทองหรูหรา",
    price: 89,
    image: "assets/images/shop/canva_lily_black_89.webp",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 1, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { lily: "lily-red" },
    sizeOverrides: { lily: "L" },
    wrap: "black",
    ribbon: "white"
  },
  {
    id: "preset-130-lily-pink",
    name: "ช่อลิลลี่ชมพูคู่ ห่อหนังสือพิมพ์ (โปรจาก 138.-)",
    description: "ลิลลี่ชมพู M 2 ดอก ห่อกระดาษหนังสือพิมพ์และจีบครีม",
    price: 130,
    image: "assets/images/shop/canva_lily_pink_130.webp",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 2, poppy: 0, lavender: 0, eucalyptus: 0 },
    variantOverrides: { lily: "lily" },
    sizeOverrides: { lily: "M" },
    wrap: "newspaper",
    ribbon: "cream"
  },
  {
    id: "preset-150-lily-purple",
    name: "ช่อลิลลี่ม่วง + ลาเวนเดอร์คู่ (โปรจาก 167.-)",
    description: "ลิลลี่ม่วงอ่อน L คู่ลาเวนเดอร์ 2 ก้าน ห่อพลีทละมุนผูกโบว์ครีม",
    price: 150,
    image: "assets/images/shop/canva_lily_purple_150.webp",
    counts: { rose: 0, tulip: 0, sunflower: 0, gerbera: 0, daisy: 0, lily: 1, poppy: 0, lavender: 2, eucalyptus: 0 },
    variantOverrides: { lily: "lily-purple", lavender: "lavender" },
    sizeOverrides: { lily: "L" },
    wrap: "lilac",
    ribbon: "cream"
  }
];

// เก็บข้อมูลซากุระที่ยังไม่เปิดขายบนหน้าเว็บไว้ในโค้ด (เยอบีร่านำกลับมาเปิดขายจริงแล้ว)
const archivedPendingFlowers = {
  sakura: {
    name: "ซากุระ",
    day: "วันศุกร์",
    emoji: "🌸",
    meaning: "ดอกไม้แห่งความรัก ความสุข และช่วงเวลาที่งดงาม เหมือนรอยยิ้มของคนวันศุกร์",
    pendingPriceNote: "รอเจ้าของร้านแจ้งราคาต่อดอก"
  }
};

// Central Bouquet State
const bouquetState = {
  counts: { rose: 1, tulip: 0, sunflower: 0, gerbera: 0, velvetGerbera: 0, daisy: 0, lily: 0, poppy: 0, lavender: 0, eucalyptus: 0 },
  wrap: "blush",
  ribbon: "gold",
  backdrop: "warm",
  deliveryMode: "kku",
  message: "สุขสันต์วันพิเศษ มีความสุขมากๆ น้า 💐",
  includeCard: false,
  cardSelectionMode: "none",
  includeLed: false,
  pickupDate: "",
  pickupDateISO: "",
  pickupLoc: "นัดรับใน มข. (ตกลงจุดรับทางแชต)",
  activePreset: "rose",
  activeShopPresetId: null,
  activeShopPresetPrice: null,
  stems: []
};

const DRAFT_STORAGE_KEY = "love-gift-draft-bouquet-v1";
const STEM_LAYOUT_VERSION = 2;
const LEGACY_STEM_BASE_OFFSET = 0.42;
let draftPersistenceReady = false;

const backdropColors = [
  { id: "warm", name: "ครีมอบอุ่น", bg: "radial-gradient(120% 90% at 50% 20%, #fdfcfb 0%, #faf9f6 100%)", swatch: "#faf9f6" },
  { id: "blush", name: "ชมพูบลัช", bg: "radial-gradient(120% 90% at 50% 20%, #fff8fa 0%, #f6e7e4 100%)", swatch: "#f6e7e4" },
  { id: "sage", name: "เขียวเสจ", bg: "radial-gradient(120% 90% at 50% 20%, #f8fbf7 0%, #eaf0e7 100%)", swatch: "#eaf0e7" },
  { id: "sky", name: "ฟ้าละมุน", bg: "radial-gradient(120% 90% at 50% 20%, #f7fbff 0%, #e7eef4 100%)", swatch: "#e7eef4" },
  { id: "cream", name: "ครีมวนิลา", bg: "radial-gradient(120% 90% at 50% 20%, #fffdf8 0%, #f3ecdd 100%)", swatch: "#f3ecdd" }
];

const bouquetUndoStack = [];
let currentSpreadFactor = 1.2;

function resetFlowerDefaultSizes() {
  Object.keys(flowerDefinitions).forEach((key) => {
    const def = flowerDefinitions[key];
    const defSizeId = def.defaultSize || (def.sizes && def.sizes[0] ? def.sizes[0].id : "M");
    const sizeObj = (def.sizes || []).find((s) => s.id === defSizeId) || (def.sizes && def.sizes[0]);
    if (sizeObj) {
      def.activeSize = sizeObj.id;
      def.pricePerStem = sizeObj.price;
    }
    if (typeof document !== "undefined" && document.querySelectorAll) {
      document.querySelectorAll(`.size-pill[data-flower="${key}"]`).forEach((pill) => {
        pill.classList.toggle("is-active", pill.dataset.size === def.activeSize);
      });
      const priceTag = document.querySelector ? document.querySelector(`.flower-price-tag[data-price-for="${key}"]`) : null;
      if (priceTag && sizeObj) priceTag.textContent = sizeObj.price === 0 ? "ฟรี" : `${sizeObj.price}.-`;
    }
  });
}

function computeDefaultStemPlacement(idx, total, spreadRatio, layoutVersion = STEM_LAYOUT_VERSION) {
  const ratio = spreadRatio || (currentSpreadFactor / 1.2);
  const baseOffset = layoutVersion >= STEM_LAYOUT_VERSION ? LEGACY_STEM_BASE_OFFSET : 0;
  if (total === 1) {
    return { x: 0, y: Number((0.42 - baseOffset).toFixed(3)), z: 0.16, tilt: 0 };
  }
  if (total <= 3) {
    const spread = (idx / (total - 1)) * 2 - 1;
    const x = Number((spread * 0.68 * ratio).toFixed(3));
    const z = Number(((idx % 2 === 0 ? 0.34 : -0.28) * Math.min(1.25, ratio * 0.88)).toFixed(3));
    const y = Number((0.50 - Math.abs(spread) * 0.10 + (z < 0 ? 0.34 : 0) - baseOffset).toFixed(3));
    const tilt = Number(Math.max(-0.14, Math.min(0.14, -x * 0.03)).toFixed(3));
    return { x, y, z, tilt };
  }
  // Korean florist tiered amphitheater dome for 4..24 stems (back row taller, front row cascading inside wrap lapels)
  const golden = 2.39996323;
  const normR = Math.sqrt((idx + 0.45) / total);
  const angle = idx * golden + 0.35;
  const radiusX = (total <= 6 ? 1.22 : 1.56) * Math.min(1.30, ratio * 0.96) * normR;
  const radiusZ = (total <= 6 ? 0.76 : 0.94) * Math.min(1.26, ratio * 0.90) * normR;
  const x = Number((Math.cos(angle) * radiusX).toFixed(3));
  const z = Number((Math.sin(angle) * radiusZ + 0.14).toFixed(3));
  const backLift = Math.max(-0.34, Math.min(0.76, -z * 0.56));
  const y = Number((0.52 + backLift + (1 - normR * 0.40) * 0.24 - baseOffset).toFixed(3));
  const tilt = Number(Math.max(-0.16, Math.min(0.16, -x * 0.04)).toFixed(3));
  return { x, y, z, tilt };
}

// Rebuild stems array from counts (preserves per-stem color/size, and optionally custom 3D transforms)
function rebuildStems(options = {}) {
  const preserveTransforms = Boolean(options && options.preserveTransforms);
  const perStemSpecs = (options && options.perStemSpecs) || null;

  const existingByType = {};
  (bouquetState.stems || []).forEach((s) => {
    if (!existingByType[s.type]) existingByType[s.type] = [];
    existingByType[s.type].push({
      variantId: s.variantId,
      sizeId: s.sizeId,
      customTransform: Boolean(s.customTransform),
      x: s.x,
      y: s.y,
      z: s.z,
      scale: s.scale,
      rotation: s.rotation,
      tilt: s.tilt,
      home: s.home ? { ...s.home } : null
    });
  });

  const newStems = [];
  const order = ["sunflower", "gerbera", "velvetGerbera", "poppy", "lily", "rose", "tulip", "daisy", "lavender", "eucalyptus"];
  const total = Math.max(getTotalStemsFromCounts(bouquetState.counts), 1);
  const ratio = currentSpreadFactor / 1.2;
  let idx = 0;

  order.forEach((key) => {
    if (!flowerDefinitions[key]) return;
    const count = Math.max(0, Number(bouquetState.counts[key]) || 0);
    const prevList = existingByType[key] || [];
    const specList = (perStemSpecs && perStemSpecs[key]) || [];
    for (let i = 0; i < count; i++) {
      const prev = prevList[i] || {};
      const spec = specList[i] || {};
      const variantId = spec.variantId || prev.variantId || flowerDefinitions[key].activeVariant;
      const sizeId = spec.sizeId || prev.sizeId || flowerDefinitions[key].activeSize;
      const sizeObj = getFlowerSizeObj(key, sizeId);
      const slot = computeDefaultStemPlacement(idx, total, ratio);
      const keepCustom = preserveTransforms && prev.customTransform;

      const x = keepCustom ? prev.x : slot.x;
      const y = keepCustom ? prev.y : slot.y;
      const z = keepCustom ? prev.z : slot.z;
      const scale = keepCustom ? prev.scale : 1.0;
      const rotation = keepCustom ? prev.rotation : 0;
      const tilt = keepCustom ? prev.tilt : slot.tilt;

      newStems.push({
        type: key,
        variantId,
        sizeId: sizeObj.id,
        x,
        y,
        z,
        scale,
        sizeScale: sizeObj.sizeScale,
        rotation,
        tilt,
        customTransform: keepCustom,
        home: { x: slot.x, y: slot.y, z: slot.z, scale: 1, sizeScale: sizeObj.sizeScale, rotation: 0, tilt: slot.tilt },
        selected: false
      });
      idx++;
    }
  });

  bouquetState.stems = newStems;
  selectedStemIndex = Math.min(selectedStemIndex, Math.max(0, newStems.length - 1));
  if (newStems[selectedStemIndex]) newStems[selectedStemIndex].selected = true;
}

function normalizeCardSelectionMode(includeCard, mode, message) {
  if (!includeCard) return "none";
  if (mode === "manual" || mode === "auto") return mode;
  return (typeof message === "string" && message.trim().length > 0) ? "auto" : "manual";
}

function setCardAddonManual(checked) {
  const on = Boolean(checked);
  bouquetState.includeCard = on;
  bouquetState.cardSelectionMode = on ? "manual" : "none";
}

function handleCardMessageInput(value) {
  const text = typeof value === "string" ? value : "";
  const hasText = Boolean(text.trim());
  bouquetState.message = text;
  if (hasText) {
    if (!bouquetState.includeCard) {
      bouquetState.includeCard = true;
      bouquetState.cardSelectionMode = "auto";
    } else if (bouquetState.cardSelectionMode !== "manual") {
      bouquetState.cardSelectionMode = "auto";
    }
  } else if (bouquetState.cardSelectionMode !== "manual") {
    bouquetState.includeCard = false;
    bouquetState.cardSelectionMode = "none";
  }
}

function syncAddonCheckboxesUI() {
  if (typeof document === "undefined" || !document.getElementById) return;
  const cardCb = document.getElementById("addon-card-checkbox");
  const ledCb = document.getElementById("addon-led-checkbox");
  if (cardCb) cardCb.checked = Boolean(bouquetState.includeCard);
  if (ledCb) ledCb.checked = Boolean(bouquetState.includeLed);
}

function syncSpreadUI(factor) {
  if (typeof document === "undefined" || !document.getElementById) return;
  const spreadOut = document.getElementById("spread-output");
  if (spreadOut) spreadOut.textContent = Number(factor).toFixed(2);
  const spreadSlider = document.getElementById("spread-slider");
  if (spreadSlider) spreadSlider.value = String(factor);
}

function pushUndoSnapshot() {
  bouquetUndoStack.push({
    counts: { ...bouquetState.counts },
    stems: (bouquetState.stems || []).map((s) => ({ ...s, home: s.home ? { ...s.home } : undefined })),
    wrap: bouquetState.wrap,
    ribbon: bouquetState.ribbon,
    message: bouquetState.message,
    includeCard: Boolean(bouquetState.includeCard),
    cardSelectionMode: normalizeCardSelectionMode(bouquetState.includeCard, bouquetState.cardSelectionMode, bouquetState.message),
    includeLed: Boolean(bouquetState.includeLed),
    spreadFactor: currentSpreadFactor,
    activeShopPresetId: bouquetState.activeShopPresetId,
    activeShopPresetPrice: bouquetState.activeShopPresetPrice
  });
  if (bouquetUndoStack.length > 20) bouquetUndoStack.shift();
  const undoBtn = typeof document !== "undefined" && document.getElementById ? document.getElementById("btn-undo-bouquet") : null;
  if (undoBtn) undoBtn.disabled = bouquetUndoStack.length === 0;
}

function clearBouquet() {
  pushUndoSnapshot();
  Object.keys(flowerDefinitions).forEach((k) => { bouquetState.counts[k] = 0; });
  bouquetState.stems = [];
  bouquetState.activePreset = null;
  bouquetState.activeShopPresetId = null;
  bouquetState.activeShopPresetPrice = null;
  updateBouquet();
}

function undoBouquet() {
  const prev = bouquetUndoStack.pop();
  if (!prev) return false;
  bouquetState.counts = { ...prev.counts };
  bouquetState.stems = (prev.stems || []).map((s) => ({ ...s, home: s.home ? { ...s.home } : undefined }));
  bouquetState.wrap = prev.wrap;
  bouquetState.ribbon = prev.ribbon;
  bouquetState.includeCard = Boolean(prev.includeCard);
  bouquetState.includeLed = Boolean(prev.includeLed);
  if (typeof prev.spreadFactor === "number" && Number.isFinite(prev.spreadFactor)) {
    currentSpreadFactor = Math.max(0.4, Math.min(2.4, prev.spreadFactor));
    syncSpreadUI(currentSpreadFactor);
  }
  if (typeof prev.message === "string") {
    bouquetState.message = prev.message;
    if (cardMessageInput) {
      cardMessageInput.value = prev.message;
      syncCharCount();
    }
  }
  bouquetState.cardSelectionMode = normalizeCardSelectionMode(bouquetState.includeCard, prev.cardSelectionMode, bouquetState.message);
  bouquetState.activeShopPresetId = prev.activeShopPresetId || null;
  bouquetState.activeShopPresetPrice = prev.activeShopPresetPrice;
  const undoBtn = typeof document !== "undefined" && document.getElementById ? document.getElementById("btn-undo-bouquet") : null;
  if (undoBtn) undoBtn.disabled = bouquetUndoStack.length === 0;
  syncAddonCheckboxesUI();
  updateSwatchesSelection();
  updateBouquet();
  return true;
}

function applySpreadFactor(factor) {
  const f = Math.max(0.4, Math.min(2.4, Number(factor) || 1.2));
  currentSpreadFactor = f;
  const stems = bouquetState.stems || [];
  const total = Math.max(stems.length, 1);
  const ratio = f / 1.2;
  stems.forEach((stem, idx) => {
    const slot = computeDefaultStemPlacement(idx, total, ratio);
    stem.x = slot.x;
    stem.y = slot.y;
    stem.z = slot.z;
    stem.tilt = slot.tilt;
    stem.customTransform = false;
    if (stem.home) {
      stem.home.x = stem.x;
      stem.home.y = stem.y;
      stem.home.z = stem.z;
      stem.home.tilt = stem.tilt;
    }
  });
  syncSpreadUI(f);
  updateBouquet();
}

function arrangeBouquet() {
  pushUndoSnapshot();
  const stems = bouquetState.stems || [];
  const total = Math.max(stems.length, 1);
  const ratio = currentSpreadFactor / 1.2;
  stems.forEach((stem, idx) => {
    const slot = computeDefaultStemPlacement(idx, total, ratio);
    stem.x = slot.x;
    stem.y = slot.y;
    stem.z = slot.z;
    stem.tilt = slot.tilt;
    stem.rotation = 0;
    stem.scale = 1.0;
    stem.customTransform = false;
  });
  updateBouquet();
}

function applyBackdropById(backdropId) {
  const item = backdropColors.find((b) => b.id === backdropId) || backdropColors[0];
  bouquetState.backdrop = item.id;
  if (bouquetDisplay) bouquetDisplay.style.setProperty("--stage-bg", item.bg);
  const label = typeof document !== "undefined" && document.getElementById ? document.getElementById("backdrop-color-name") : null;
  if (label) label.textContent = item.name;
  const container = typeof document !== "undefined" && document.getElementById ? document.getElementById("backdrop-swatches") : null;
  if (container) {
    container.querySelectorAll(".color-swatch").forEach((b, i) => {
      const selected = backdropColors[i]?.id === item.id;
      b.classList.toggle("is-selected", selected);
      b.setAttribute("aria-pressed", String(selected));
    });
  }
}

function renderBackdropSwatches() {
  const container = document.getElementById("backdrop-swatches");
  if (!container) return;
  container.innerHTML = "";
  backdropColors.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `color-swatch ${item.id === bouquetState.backdrop ? "is-selected" : ""}`;
    btn.style.backgroundColor = item.swatch;
    btn.title = item.name;
    btn.setAttribute("aria-label", `พื้นหลัง${item.name}`);
    btn.addEventListener("click", () => {
      applyBackdropById(item.id);
      saveDraftBouquet();
    });
    container.appendChild(btn);
  });
  applyBackdropById(bouquetState.backdrop);
}

let globalToastTimer = null;
function showToast(message) {
  if (typeof document === "undefined" || !document.body) return;
  let el = document.getElementById("global-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "global-toast";
    el.className = "global-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(globalToastTimer);
  globalToastTimer = setTimeout(() => el.classList.remove("is-visible"), 3400);
}

function calculateShippingFee(mode, subtotal) {
  const sub = Number(subtotal) || 0;
  if (sub <= 0) return 0;
  if (mode !== "postal") return 0;
  return sub >= NATIONWIDE_FREE_SHIPPING_MIN ? 0 : NATIONWIDE_SHIPPING_FEE;
}

function verifyShopPresetStems(sp, stems) {
  if (!sp || !Array.isArray(stems)) return false;
  for (const key of Object.keys(flowerDefinitions)) {
    const expectedCount = Math.max(0, Number(sp.counts && sp.counts[key]) || 0);
    const matching = stems.filter((st) => st.type === key);
    if (key === "eucalyptus") {
      if (matching.length > MAX_FOLIAGE_STEMS) return false;
      continue;
    }
    if (matching.length !== expectedCount) return false;
    if (expectedCount === 0) continue;
    const specList = sp.perStemSpecs && sp.perStemSpecs[key];
    const sizeOverride = sp.sizeOverrides && sp.sizeOverrides[key];
    const defaultSize = flowerDefinitions[key].defaultSize || "M";
    for (let i = 0; i < matching.length; i++) {
      const expectedSize = (specList && specList[i] && specList[i].sizeId) || sizeOverride || defaultSize;
      if (matching[i].sizeId !== expectedSize) return false;
    }
  }
  return true;
}

function encodeBouquetToHash({ localDraft = false } = {}) {
  const payload = {
    layoutVersion: STEM_LAYOUT_VERSION,
    w: bouquetState.wrap,
    r: bouquetState.ribbon,
    bg: bouquetState.backdrop || "warm",
    dm: bouquetState.deliveryMode || "kku",
    pd: (bouquetState.pickupDate || "").slice(0, 60),
    pdi: (bouquetState.pickupDateISO || "").slice(0, 16),
    pl: (bouquetState.pickupLoc || "").slice(0, localDraft ? undefined : 100),
    pid: bouquetState.activeShopPresetId || null,
    p: typeof bouquetState.activeShopPresetPrice === "number" ? bouquetState.activeShopPresetPrice : null,
    sp: Number(currentSpreadFactor.toFixed(2)),
    ic: bouquetState.includeCard ? 1 : 0,
    cm: bouquetState.includeCard ? (normalizeCardSelectionMode(true, bouquetState.cardSelectionMode, bouquetState.message) === "manual" ? "m" : "a") : "n",
    il: bouquetState.includeLed ? 1 : 0,
    m: (bouquetState.message || "").slice(0, 60),
    s: (bouquetState.stems || []).slice(0, MAX_RENDER_STEMS).map((st) => ({
      t: st.type,
      v: st.variantId,
      z: st.sizeId,
      x: st.x,
      y: st.y,
      d: st.z,
      sc: st.scale,
      rt: st.rotation,
      tl: st.tilt,
      ct: st.customTransform ? 1 : 0
    }))
  };
  const json = JSON.stringify(payload);
  const b64 = typeof btoa === "function"
    ? btoa(unescape(encodeURIComponent(json)))
    : Buffer.from(json, "utf8").toString("base64");
  return "#b=" + encodeURIComponent(b64);
}

function decodeBouquetFromHash(hashStr, { localDraft = false } = {}) {
  if (!hashStr || !hashStr.includes("b=")) return null;
  try {
    const raw = hashStr.split("b=")[1].split("&")[0];
    const b64 = decodeURIComponent(raw);
    const json = typeof atob === "function"
      ? decodeURIComponent(escape(atob(b64)))
      : Buffer.from(b64, "base64").toString("utf8");
    const data = JSON.parse(json);
    if (!data || !Array.isArray(data.s)) return null;
    const rawSpread = Number(data.sp);
    const spreadFactor = Number.isFinite(rawSpread) && rawSpread >= 0.4 && rawSpread <= 2.4 ? rawSpread : 1.2;
    const savedLayoutVersion = Number(data.layoutVersion);
    const sourceStems = data.s
      .filter((st) => st && flowerDefinitions[st.t])
      .slice(0, MAX_RENDER_STEMS);
    const finite = (value, fallback = 0) => {
      const number = Number(value);
      return Number.isFinite(number) ? number : fallback;
    };
    const validStems = sourceStems.map((st, idx) => {
        const sizeObj = getFlowerSizeObj(st.t, st.z);
        const def = flowerDefinitions[st.t];
        const validVar = (def.variants || []).some((v) => v.id === st.v) ? st.v : def.activeVariant;
        const x = finite(st.x);
        const rawY = finite(st.y);
        const isCustomTransform = Boolean(st.ct);
        const legacyDefaultY = computeDefaultStemPlacement(idx, sourceStems.length, spreadFactor / 1.2, 1).y;
        const needsLegacyBaseCorrection = (!Number.isFinite(savedLayoutVersion) || savedLayoutVersion < STEM_LAYOUT_VERSION) &&
          Math.abs(rawY - legacyDefaultY) < 0.001;
        const y = needsLegacyBaseCorrection ? rawY - LEGACY_STEM_BASE_OFFSET : rawY;
        const z = finite(st.d);
        const scale = Math.max(0.75, Math.min(1.25, finite(st.sc, 1) || 1));
        const rotation = finite(st.rt);
        const tilt = finite(st.tl);
        return {
          type: st.t,
          variantId: validVar,
          sizeId: sizeObj.id,
          x,
          y,
          z,
          scale,
          sizeScale: sizeObj.sizeScale,
          rotation,
          tilt,
          customTransform: isCustomTransform,
          home: { x, y, z, scale: 1, sizeScale: sizeObj.sizeScale, rotation: 0, tilt },
          selected: false
        };
      });

    // Reject forged presetPrice: must match an authentic shopPresets stem/size composition
    let verifiedPreset = null;
    if (typeof data.pid === "string") {
      const byId = shopPresets.find((s) => s.id === data.pid);
      if (byId && verifyShopPresetStems(byId, validStems)) verifiedPreset = byId;
    } else if (typeof data.p === "number" && data.p > 0) {
      verifiedPreset = shopPresets.find((s) => s.price === data.p && verifyShopPresetStems(s, validStems)) || null;
    }

    const decodedMessage = typeof data.m === "string" ? data.m.slice(0, 60) : "";
    const decodedIncludeCard = Boolean(data.ic);
    const rawCardMode = data.cm === "m" ? "manual" : (data.cm === "a" ? "auto" : (data.cm === "n" ? "none" : null));
    const decodedCardSelectionMode = normalizeCardSelectionMode(decodedIncludeCard, rawCardMode, decodedMessage);

    return {
      wrap: wrapColors.some((w) => w.id === data.w) ? data.w : "blush",
      ribbon: ribbonColors.some((r) => r.id === data.r) ? data.r : "gold",
      backdrop: backdropColors.some((b) => b.id === data.bg) ? data.bg : "warm",
      deliveryMode: data.dm === "postal" ? "postal" : "kku",
      pickupDate: typeof data.pd === "string" ? data.pd.slice(0, 60) : "",
      pickupDateISO: typeof data.pdi === "string" ? data.pdi.slice(0, 16) : "",
      pickupLoc: typeof data.pl === "string" ? data.pl.slice(0, localDraft ? undefined : 100) : "",
      presetId: verifiedPreset ? verifiedPreset.id : null,
      presetPrice: verifiedPreset ? verifiedPreset.price : null,
      spreadFactor,
      includeCard: decodedIncludeCard,
      cardSelectionMode: decodedCardSelectionMode,
      includeLed: Boolean(data.il),
      message: decodedMessage,
      stems: validStems
    };
  } catch (_) {
    return null;
  }
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function applyDecodedBouquetState(decoded) {
  if (!decoded || !Array.isArray(decoded.stems) || decoded.stems.length === 0) return false;
  Object.keys(flowerDefinitions).forEach((k) => { bouquetState.counts[k] = 0; });
  decoded.stems.forEach((st) => {
    if (flowerDefinitions[st.type]) {
      bouquetState.counts[st.type] = (bouquetState.counts[st.type] || 0) + 1;
    }
  });
  bouquetState.stems = decoded.stems;
  bouquetState.wrap = decoded.wrap;
  bouquetState.ribbon = decoded.ribbon;
  bouquetState.backdrop = decoded.backdrop || "warm";
  bouquetState.deliveryMode = decoded.deliveryMode || "kku";
  bouquetState.includeCard = Boolean(decoded.includeCard);
  bouquetState.cardSelectionMode = normalizeCardSelectionMode(bouquetState.includeCard, decoded.cardSelectionMode, decoded.message);
  bouquetState.includeLed = Boolean(decoded.includeLed);
  currentSpreadFactor = typeof decoded.spreadFactor === "number" ? decoded.spreadFactor : 1.2;
  syncSpreadUI(currentSpreadFactor);
  syncAddonCheckboxesUI();

  const parsedPickupDate = decoded.pickupDateISO ? parseStrictISODate(decoded.pickupDateISO) : null;
  if (parsedPickupDate && decoded.pickupDateISO >= getTodayISO()) {
    bouquetState.pickupDateISO = decoded.pickupDateISO;
    bouquetState.pickupDate = decoded.pickupDate || formatThaiDate(parsedPickupDate);
    if (pickupDateInput) pickupDateInput.value = decoded.pickupDateISO;
  } else if (!decoded.pickupDateISO && decoded.pickupDate === "ตกลงทางแชต") {
    bouquetState.pickupDateISO = "";
    bouquetState.pickupDate = decoded.pickupDate;
    if (pickupDateInput) pickupDateInput.value = "";
  } else if (pickupDateInput) {
    initPickupDates();
  }

  if (decoded.pickupLoc) {
    bouquetState.pickupLoc = decoded.pickupLoc;
    if (pickupLocationInput) pickupLocationInput.value = decoded.pickupLoc;
  }
  bouquetState.message = decoded.message;
  bouquetState.activeShopPresetId = decoded.presetId || null;
  bouquetState.activeShopPresetPrice = decoded.presetPrice || null;
  if (cardMessageInput) {
    cardMessageInput.value = decoded.message;
    syncCharCount();
  }
  applyBackdropById(bouquetState.backdrop);
  syncDeliveryModeUI();
  updateSwatchesSelection();
  updateBouquet();
  return true;
}

function applySharedBouquetFromHash() {
  if (typeof window === "undefined" || !window.location || !window.location.hash) return false;
  const decoded = decodeBouquetFromHash(window.location.hash);
  return applyDecodedBouquetState(decoded);
}

function saveDraftBouquet() {
  if (!draftPersistenceReady || typeof localStorage === "undefined") return;
  try {
    const hash = encodeBouquetToHash({ localDraft: true });
    localStorage.setItem(DRAFT_STORAGE_KEY, hash);
  } catch (_) {}
}

function restoreDraftBouquet() {
  if (typeof localStorage === "undefined") return false;
  try {
    const savedHash = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!savedHash) return false;
    const decoded = decodeBouquetFromHash(savedHash, { localDraft: true });
    return applyDecodedBouquetState(decoded);
  } catch (_) {
    return false;
  }
}

function saveBouquetPostcard() {
  if (getMainFlowerCount() === 0) {
    showToast("กรุณาเลือกดอกไม้อย่างน้อย 1 ดอกก่อนเซฟรูปช่อครับ 🌸");
    return;
  }
  const srcCanvas = document.querySelector(".bouquet-3d-canvas");
  if (!srcCanvas) {
    showToast("ไม่พบภาพ 3D สำหรับเซฟรูปครับ");
    return;
  }
  if (!visualizer3D || bouquetState.stems.some(s => visualizer3D.modelStates[s.type] !== "ready") ||
      !visualizer3D.glbBouquet.loaded) {
    showToast("ภาพช่อยังไม่ครบ กรุณารอให้โหลดเสร็จหรือลองใหม่");
    return;
  }
  visualizer3D.renderer.render(visualizer3D.scene, visualizer3D.camera);
  const allLines = buildFlowerSummaryLines();
  const extraLineH = Math.max(0, allLines.length - 4) * 26;
  const out = document.createElement("canvas");
  out.width = 920;
  out.height = 1220 + extraLineH;
  const ctx = out.getContext("2d");

  const activeBg = backdropColors.find((b) => b.id === bouquetState.backdrop) || backdropColors[0];
  const grad = ctx.createLinearGradient(0, 0, 0, out.height);
  grad.addColorStop(0, "#fdfcfb");
  grad.addColorStop(1, activeBg.swatch || "#f7ebf0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, out.width, out.height);

  ctx.fillStyle = "#20201c";
  ctx.font = "700 32px Tahoma, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("LoVe Gift (โลวี่ กิฟท์) · Custom Bouquet", out.width / 2, 62);

  // Aspect-ratio-preserving centered render box (never squishes or stretches the 3D bouquet)
  const boxX = 80;
  const boxY = 88;
  const boxW = 760;
  const boxH = 680;
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fillRect(boxX, boxY, boxW, boxH);

  const srcW = srcCanvas.width || boxW;
  const srcH = srcCanvas.height || boxH;
  const fitScale = Math.min(boxW / srcW, boxH / srcH);
  const drawW = Math.round(srcW * fitScale);
  const drawH = Math.round(srcH * fitScale);
  const drawX = Math.round(boxX + (boxW - drawW) / 2);
  const drawY = Math.round(boxY + (boxH - drawH) / 2);
  ctx.drawImage(srcCanvas, drawX, drawY, drawW, drawH);

  const flowerSubtotal = calculatePrice();
  const shipFee = calculateShippingFee(bouquetState.deliveryMode, flowerSubtotal);
  const grandTotal = flowerSubtotal + shipFee;
  const currentWrap = wrapColors.find((w) => w.id === bouquetState.wrap) || wrapColors[0];
  const currentRibbon = ribbonColors.find((r) => r.id === bouquetState.ribbon) || ribbonColors[0];
  const msg = (bouquetState.message || "").trim() || "สุขสันต์วันพิเศษ 💐";

  ctx.fillStyle = "#b83b68";
  ctx.font = "700 28px Tahoma, sans-serif";
  const shipText = bouquetState.deliveryMode === "postal"
    ? (shipFee === 0 ? "ส่งพัสดุ ตจว. ฟรี!" : `รวมส่งพัสดุ +${shipFee}.-`)
    : "นัดรับใน มข. ฟรี!";
  const addonTag = [
    "ห่อ+โบว์ฟรี",
    bouquetState.includeCard ? "รวมการ์ด +10.-" : null,
    bouquetState.includeLed ? "รวมไฟ LED +10.-" : null
  ].filter(Boolean).join(" · ");
  ctx.fillText(`ยอดรวม ${grandTotal} บาท (${shipText} · ${addonTag})`, out.width / 2, 816);

  ctx.fillStyle = "#4d4548";
  ctx.font = "600 19px Tahoma, sans-serif";
  ctx.fillText(`กระดาษห่อ: ${currentWrap.name}  ·  โบว์: ${currentRibbon.name}`, out.width / 2, 854);
  if (bouquetState.includeCard) {
    ctx.fillText(`การ์ด (+10.-): "${msg}"`, out.width / 2, 884);
  } else {
    ctx.fillText("การ์ดอวยพร: ไม่รับการ์ดเพิ่ม", out.width / 2, 884);
  }

  ctx.font = "500 19px Tahoma, sans-serif";
  allLines.forEach((line, i) => {
    ctx.fillText(line.trim(), out.width / 2, 926 + i * 28);
  });

  ctx.fillStyle = "#8a787e";
  ctx.font = "700 18px Tahoma, sans-serif";
  ctx.fillText("IG: @lo_ve_gift  ·  LINE: wika_1541  ·  TikTok: @lo_ve_gift", out.width / 2, out.height - 34);

  const link = document.createElement("a");
  link.download = `lovegift-bouquet-${grandTotal}b.png`;
  link.href = out.toDataURL("image/png");
  link.click();
  showToast("📸 เซฟรูปโปสการ์ดช่อดอกไม้เรียบร้อย! ส่งเข้าแชต IG / LINE / TikTok ได้เลย");
}

function getTotalStemsFromCounts(counts) {
  if (!counts || typeof counts !== "object") return 0;
  return Object.keys(flowerDefinitions).reduce((sum, key) => sum + (Math.max(0, Number(counts[key]) || 0)), 0);
}

function findTargetStem(flowerKey) {
  const stems = bouquetState.stems || [];
  const selected = stems[selectedStemIndex];
  if (selected && selected.type === flowerKey) return selected;
  for (let i = stems.length - 1; i >= 0; i--) {
    if (stems[i].type === flowerKey) return stems[i];
  }
  return null;
}

function applyColorToTargetStem(flowerKey, variantId) {
  if (!flowerDefinitions[flowerKey]) return;
  flowerDefinitions[flowerKey].activeVariant = variantId;
  const target = findTargetStem(flowerKey);
  if (target) target.variantId = variantId;
}

function buildFlowerSummaryLines() {
  const flowerLines = [];
  const stems = bouquetState.stems || [];
  if (stems.length > 0) {
    const grouped = new Map();
    stems.forEach((stem) => {
      const def = flowerDefinitions[stem.type];
      if (!def) return;
      const vid = stem.variantId || def.activeVariant;
      const sid = stem.sizeId || def.activeSize;
      const mapKey = `${stem.type}::${vid}::${sid}`;
      if (!grouped.has(mapKey)) {
        grouped.set(mapKey, { type: stem.type, variantId: vid, sizeId: sid, count: 0 });
      }
      grouped.get(mapKey).count += 1;
    });
    grouped.forEach(({ type, variantId, sizeId, count }) => {
      const def = flowerDefinitions[type];
      const variant = def.variants.find((v) => v.id === variantId) || def.variants[0];
      const sizeObj = getFlowerSizeObj(type, sizeId);
      const sizeLabel = def.sizes && def.sizes.length > 1 ? ` · ไซซ์ ${sizeObj.id}` : "";
      const colorLabel = variant ? ` (${variant.name}${sizeLabel})` : "";
      const lineCost = count * sizeObj.price;
      const freeLabel = sizeObj.price === 0 ? " [ฟรี]" : ` (${lineCost} บ.)`;
      flowerLines.push(`  - ${def.name}${colorLabel}: ${count} ดอก${freeLabel}`);
    });
    return flowerLines;
  }

  Object.keys(flowerDefinitions).forEach((key) => {
    const c = Math.max(0, Number(bouquetState.counts[key]) || 0);
    if (c > 0) {
      const def = flowerDefinitions[key];
      const variant = def.variants.find((v) => v.id === def.activeVariant);
      const sizeObj = getFlowerSizeObj(key);
      const sizeLabel = def.sizes && def.sizes.length > 1 ? ` · ไซซ์ ${sizeObj.id}` : "";
      const colorLabel = variant ? ` (${variant.name}${sizeLabel})` : "";
      const lineCost = c * sizeObj.price;
      const freeLabel = sizeObj.price === 0 ? " [ฟรี]" : ` (${lineCost} บ.)`;
      flowerLines.push(`  - ${def.name}${colorLabel}: ${c} ดอก${freeLabel}`);
    }
  });
  return flowerLines;
}

// DOM Element References
let bouquetDisplay = null;
let stemsGroup = null;
let previewBadge = null;
let previewFlowerBadge = null;
let previewPriceVal = null;
let currentFlowerMeaning = null;
let wrapColorName = null;
let ribbonColorName = null;
let previewCardText = null;
let cardMessageInput = null;
let charCount = null;
let pickupDateInput = null;
let pickupLocationInput = null;
let pickupLocationLabel = null;
let shippingUpsellBanner = null;
let summaryText = null;
let wrapSwatches = null;
let ribbonSwatches = null;
let copyToast = null;
let stemsCounterBadge = null;
let topPricePill = null;
let cartItems = [];
const CART_STORAGE_KEY = "love-gift-cart-v1";
let stemInspector = null;
let inspectorStemTitle = null;
let stemXyPad = null;
let stemXyKnob = null;
let visualizer3D = null;
let selectedStemIndex = 0;

function parseStrictISODate(isoStr) {
  if (typeof isoStr !== "string") return null;
  const m = isoStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const day = parseInt(m[3], 10);
  if (mo < 1 || mo > 12 || day < 1 || day > 31) return null;
  const dt = new Date(y, mo - 1, day);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== day) return null;
  return dt;
}

function formatThaiDate(date) {
  const months = [
    "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
  ];
  const days = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
  if (date === null || date === undefined || typeof date === "boolean") {
    return "ตามนัดหมายทางแชต";
  }
  let d = null;
  if (date instanceof Date) {
    d = date;
  } else if (typeof date === "string") {
    const trimmed = date.trim();
    if (!trimmed) return "ตามนัดหมายทางแชต";
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      d = parseStrictISODate(trimmed);
      if (!d) return "ตามนัดหมายทางแชต";
    } else {
      const isoPrefix = trimmed.match(/^(\d{4}-\d{2}-\d{2})T/);
      if (!isoPrefix || !parseStrictISODate(isoPrefix[1])) return "ตามนัดหมายทางแชต";
      d = new Date(trimmed);
    }
  } else if (typeof date === "number") {
    if (!Number.isFinite(date) || date <= 0) return "ตามนัดหมายทางแชต";
    d = new Date(date);
  } else {
    return "ตามนัดหมายทางแชต";
  }
  if (!d || Number.isNaN(d.getTime())) return "ตามนัดหมายทางแชต";
  return `วัน${days[d.getDay()]}ที่ ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear() + 543}`;
}

function syncCharCount() {
  if (!charCount || !cardMessageInput) return;
  charCount.textContent = `${cardMessageInput.value.length}/60`;
}

function normalizeCartItem(item) {
  if (!item || typeof item !== "object") return null;
  const id = String(item.id || "").slice(0, 120);
  const name = String(item.name || "").slice(0, 120);
  const details = String(item.details || "");
  const unitPrice = Number(item.unitPrice);
  const quantity = Number(item.quantity);
  if (!id || !name || !Number.isSafeInteger(unitPrice) || unitPrice < 0 || unitPrice > 100000 || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return null;
  return { id, name, details, unitPrice, quantity };
}

function loadCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return Array.isArray(stored) ? stored.map(normalizeCartItem).filter(Boolean) : [];
  } catch (_) {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    return true;
  } catch (_) {
    return false;
  }
}

function clearCart() {
  cartItems = [];
  saveCart();
  renderCart();
  syncOrderTabWithCart();
}

function renderCart() {
  const list = typeof document !== "undefined" && document.getElementById ? document.getElementById("cart-items") : null;
  const empty = typeof document !== "undefined" && document.getElementById ? document.getElementById("cart-empty") : null;
  const totalEl = typeof document !== "undefined" && document.getElementById ? document.getElementById("cart-total") : null;
  const shipNoteEl = typeof document !== "undefined" && document.getElementById ? document.getElementById("cart-shipping-note") : null;
  const copyButton = typeof document !== "undefined" && document.getElementById ? document.getElementById("btn-cart-copy") : null;
  const socialBox = typeof document !== "undefined" && document.getElementById ? document.getElementById("cart-social-actions") : null;
  const clearButton = typeof document !== "undefined" && document.getElementById ? document.getElementById("btn-cart-clear") : null;
  const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shipFee = calculateShippingFee(bouquetState.deliveryMode, subtotal);
  const grandTotal = subtotal + shipFee;

  if (topPricePill) {
    topPricePill.textContent = `ตะกร้า (${count})`;
    topPricePill.setAttribute("aria-label", `ตะกร้าสินค้า มี ${count} ชิ้น`);
  }
  if (clearButton) clearButton.hidden = cartItems.length === 0;
  if (empty) empty.hidden = cartItems.length > 0;
  if (socialBox) socialBox.hidden = cartItems.length === 0;
  if (list) {
    list.hidden = cartItems.length === 0;
    list.replaceChildren();
    cartItems.forEach((item, idx) => {
      const row = document.createElement("article");
      row.className = "cart-item";
      const info = document.createElement("div");
      const name = document.createElement("h3");
      name.className = "cart-item-name";
      name.textContent = item.name;
      const details = document.createElement("p");
      details.className = "cart-item-details";
      details.textContent = `${item.details}${item.details ? " · " : ""}${item.unitPrice.toLocaleString("th-TH")} บาท/ชิ้น`;
      const itemSub = document.createElement("strong");
      itemSub.className = "cart-item-subtotal";
      itemSub.textContent = `${(item.unitPrice * item.quantity).toLocaleString("th-TH")} บาท`;
      info.append(name, details, itemSub);

      const controls = document.createElement("div");
      controls.className = "cart-item-controls";
      [["ลดจำนวน", "−", "decrease"], ["เพิ่มจำนวน", "+", "increase"], ["นำออก", "ลบ", "remove"]].forEach(([label, text, action]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = action === "remove" ? "cart-remove-button" : "cart-quantity-button";
        button.setAttribute("aria-label", `${label}: ${item.name}`);
        button.dataset.cartAction = action;
        button.dataset.cartIndex = String(idx);
        button.textContent = text;
        controls.append(button);
      });
      const quantity = document.createElement("span");
      quantity.className = "cart-quantity";
      quantity.textContent = item.quantity;
      controls.insertBefore(quantity, controls.children[1]);
      row.append(info, controls);
      list.append(row);
    });
  }
  if (totalEl) totalEl.textContent = `${grandTotal.toLocaleString("th-TH")} บาท`;
  if (shipNoteEl) {
    if (subtotal === 0) {
      shipNoteEl.textContent = "📍 นัดรับใน มข. ส่งฟรี · ตจว. ครบ 200.- ส่งฟรี · ห่อช่อ + โบว์ฟรีทุกออเดอร์";
    } else if (bouquetState.deliveryMode === "postal") {
      shipNoteEl.textContent = shipFee === 0
        ? "🎉 ยอดครบ 200.- ได้รับสิทธิ์ส่งพัสดุทั่วประเทศฟรี! (ห่อช่อ + โบว์ฟรี)"
        : `📦 ค่าส่งพัสดุ ตจว. +${shipFee} บาท (เพิ่มสินค้าอีก ${NATIONWIDE_FREE_SHIPPING_MIN - subtotal} บาท ส่งฟรี!)`;
    } else {
      shipNoteEl.textContent = "📍 นัดรับใน มข. / กังสดาล ส่งฟรีไม่มีขั้นต่ำ · ห่อช่อ + โบว์ฟรีทุกออเดอร์";
    }
  }
  if (copyButton) copyButton.disabled = cartItems.length === 0;
}

function matchingCartItem(valid) {
  return cartItems.find(entry => entry.id === valid.id &&
    entry.unitPrice === valid.unitPrice && entry.details === valid.details);
}

function addCartItem(item) {
  const valid = normalizeCartItem(item);
  if (!valid) return false;
  const existing = matchingCartItem(valid);
  if (existing) existing.quantity = Math.min(99, existing.quantity + valid.quantity);
  else cartItems.push(valid);
  const saved = saveCart();
  renderCart();
  syncOrderTabWithCart();
  const totalQty = cartItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const status = typeof document !== "undefined" && document.getElementById ? document.getElementById("cart-status") : null;
  if (status) status.textContent = saved ? "เพิ่มสินค้าลงตะกร้าแล้ว" : "เพิ่มแล้ว แต่เบราว์เซอร์บันทึกตะกร้าไม่ได้";
  showToast(`🛒 เพิ่ม "${valid.name}" ลงตะกร้าแล้ว (ในตะกร้า ${totalQty} ชิ้น)`);
  return true;
}

function buildCartOrderText() {
  if (!cartItems.length) return "";
  const subtotal = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shipFee = calculateShippingFee(bouquetState.deliveryMode, subtotal);
  const grandTotal = subtotal + shipFee;
  const deliveryLine = bouquetState.deliveryMode === "postal"
    ? `📦 จัดส่งพัสดุต่างจังหวัด: ${shipFee === 0 ? "ส่งฟรี (โปร ≥ 200.-)" : `ค่าส่ง ${shipFee} บาท`}`
    : "📍 นัดรับใน มข. (มหาวิทยาลัยขอนแก่น): ส่งฟรี";
  const lines = [
    "🛍️ [รายการสั่งซื้อจากตะกร้า LoVe Gift]",
    ...cartItems.map((item, i) => `${i + 1}. ${item.name} × ${item.quantity} = ${(item.unitPrice * item.quantity).toLocaleString("th-TH")} บาท${item.details ? `\n   ${item.details}` : ""}`),
    `• สิทธิ์ฟรีทุกออเดอร์: ห่อของขวัญ + โบว์ริบบิ้น (ต้องการเพิ่มการ์ด +10.- / ไฟ LED +10.- แจ้งแอดมินได้)`,
    `• ${deliveryLine}`,
    `• ยอดรวมประเมินทั้งสิ้น: ${grandTotal.toLocaleString("th-TH")} บาท`,
    "(ส่งข้อความนี้ในแชต IG @lo_ve_gift หรือ LINE: wika_1541 เพื่อยืนยันคิวได้เลยครับ/ค่ะ)"
  ];
  return lines.join("\n");
}

async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return Boolean(copied);
  } catch (_) {
    return false;
  }
}

async function copyCartOrder() {
  if (!cartItems.length) return;
  const text = buildCartOrderText();
  const ok = await copyTextToClipboard(text);
  const status = document.getElementById("cart-status");
  if (status) {
    status.textContent = ok
      ? "✅ คัดลอกรายการในตะกร้าแล้ว! กดปุ่มส่งทาง IG / LINE / TikTok ด้านบนได้เลย"
      : "คัดลอกไม่สำเร็จ กรุณาลองอีกครั้ง";
  }
  if (ok) showToast("📋 คัดลอกรายการในตะกร้าแล้ว! เปิดแชตแล้วกดวางส่งได้เลย");
}

function renderProductCartControls() {
  document.querySelectorAll(".product-card[data-cart-flower], .product-card[data-cart-options]").forEach((card) => {
    const options = card.dataset.cartFlower
      ? (flowerDefinitions[card.dataset.cartFlower]?.sizes || []).filter((size) => size.price > 0).map((size) => ({ id: size.id, label: size.label, price: size.price }))
      : (card.dataset.cartOptions || "").split("|").map((value) => {
        const [id, price] = value.split(":");
        return { id, label: `${id} · ${price} บาท`, price: Number(price) };
      }).filter((size) => size.id && Number.isSafeInteger(size.price) && size.price > 0);
    if (!options.length) return;
    const controls = document.createElement("div");
    controls.className = "product-cart-controls";
    const select = document.createElement("select");
    const baseName = card.dataset.cartName || flowerDefinitions[card.dataset.cartFlower]?.name || "ของขวัญแฮนด์เมด";
    select.setAttribute("aria-label", `เลือกขนาด ${baseName}`);
    options.forEach((option) => {
      const item = document.createElement("option");
      item.value = option.id;
      item.textContent = option.label;
      select.append(item);
    });
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn-add-product";
    button.textContent = "เพิ่มลงตะกร้า";
    button.addEventListener("click", () => {
      const option = options.find((entry) => entry.id === select.value);
      if (!option) return;
      const key = card.dataset.cartFlower || card.id || "gift-item";
      addCartItem({
        id: `catalog:${key}:${option.id}`,
        name: `${baseName} (${option.id})`,
        details: `ตัวเลือก: ${option.id}`,
        unitPrice: option.price,
        quantity: 1
      });
    });
    controls.append(select, button);
    card.append(controls);
  });
}

function getTotalStems() {
  return getTotalStemsFromCounts(bouquetState.counts);
}

function getMainFlowerCount() {
  const mainKeys = ["rose", "tulip", "sunflower", "gerbera", "velvetGerbera", "daisy", "lily", "poppy", "lavender"];
  return mainKeys.reduce((sum, key) => sum + (Math.max(0, Number(bouquetState.counts[key]) || 0)), 0);
}

function getFlowerSizeObj(key, sizeId) {
  const def = flowerDefinitions[key];
  if (!def) return { id: "M", price: 0, sizeScale: 1.0 };
  const targetSize = sizeId || def.activeSize;
  if (Array.isArray(def.sizes) && def.sizes.length > 0) {
    return def.sizes.find((s) => s.id === targetSize) || def.sizes[0];
  }
  return { id: targetSize || "M", price: def.pricePerStem || 0, sizeScale: 1.0 };
}

function syncSidebarSize(flowerKey, sizeObj) {
  const def = flowerDefinitions[flowerKey];
  const sizeId = sizeObj.id;
  def.activeSize = sizeId;
  def.pricePerStem = sizeObj.price;
  if (typeof document !== "undefined" && document.querySelectorAll) {
    document.querySelectorAll(`.size-pill[data-flower="${flowerKey}"]`).forEach((pill) => {
      pill.classList.toggle("is-active", pill.dataset.size === sizeId);
    });
    const priceTag = document.querySelector ? document.querySelector(`.flower-price-tag[data-price-for="${flowerKey}"]`) : null;
    if (priceTag) priceTag.textContent = sizeObj.price === 0 ? "ฟรี" : `${sizeObj.price}.-`;
  }
}

function selectFlowerSize(flowerKey, sizeId) {
  const def = flowerDefinitions[flowerKey];
  if (!def || !Array.isArray(def.sizes)) return;
  const sizeObj = def.sizes.find((s) => s.id === sizeId);
  if (!sizeObj) return;
  syncSidebarSize(flowerKey, sizeObj);
  const target = findTargetStem(flowerKey);
  if (target) {
    target.sizeId = sizeId;
    target.sizeScale = sizeObj.sizeScale;
    if (target.home) target.home.sizeScale = sizeObj.sizeScale;
    if (flowerKey !== "eucalyptus") {
      bouquetState.activeShopPresetId = null;
      bouquetState.activeShopPresetPrice = null;
      if (currentFlowerMeaning) currentFlowerMeaning.textContent = `${def.name}: ${def.meaning}`;
    }
  }
  updateBouquet();
}

function getAddonsPrice() {
  return (bouquetState.includeCard ? CARD_ADDON_PRICE : 0) + (bouquetState.includeLed ? LED_ADDON_PRICE : 0);
}

function calculatePrice() {
  const mainCount = getMainFlowerCount();
  if (mainCount === 0) return 0;
  const addons = getAddonsPrice();
  if (typeof bouquetState.activeShopPresetPrice === "number" && bouquetState.activeShopPresetPrice > 0) {
    return bouquetState.activeShopPresetPrice + addons;
  }

  const stems = bouquetState.stems || [];
  const totalCount = getTotalStemsFromCounts(bouquetState.counts);
  let stemSum = 0;
  if (stems.length > 0 && stems.length === totalCount) {
    stems.forEach((stem) => {
      stemSum += getFlowerSizeObj(stem.type, stem.sizeId).price;
    });
  } else {
    Object.keys(flowerDefinitions).forEach((key) => {
      const count = Math.max(0, Number(bouquetState.counts[key]) || 0);
      const pricePerStem = getFlowerSizeObj(key).price;
      stemSum += count * pricePerStem;
    });
  }

  return BASE_ARRANGEMENT_PRICE + stemSum + addons;
}

function renderSwatches() {
  if (!wrapSwatches || !ribbonSwatches) return;

  wrapSwatches.setAttribute("role", "radiogroup");
  wrapSwatches.setAttribute("aria-label", "เลือกสีกระดาษห่อ");
  ribbonSwatches.setAttribute("role", "radiogroup");
  ribbonSwatches.setAttribute("aria-label", "เลือกสีโบว์ริบบิ้น");

  wrapSwatches.innerHTML = "";
  wrapColors.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `color-swatch ${item.id === bouquetState.wrap ? "is-selected" : ""}`;
    btn.style.backgroundColor = item.color;
    btn.title = item.name;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(item.id === bouquetState.wrap));
    btn.setAttribute("aria-label", item.name);
    btn.addEventListener("click", () => {
      pushUndoSnapshot();
      bouquetState.wrap = item.id;
      updateSwatchesSelection();
      updateBouquet();
    });
    wrapSwatches.appendChild(btn);
  });

  ribbonSwatches.innerHTML = "";
  ribbonColors.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `color-swatch ${item.id === bouquetState.ribbon ? "is-selected" : ""}`;
    btn.style.backgroundColor = item.color;
    btn.title = item.name;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(item.id === bouquetState.ribbon));
    btn.setAttribute("aria-label", item.name);
    btn.addEventListener("click", () => {
      pushUndoSnapshot();
      bouquetState.ribbon = item.id;
      updateSwatchesSelection();
      updateBouquet();
    });
    ribbonSwatches.appendChild(btn);
  });
}

function updateSwatchesSelection() {
  if (!wrapSwatches || !ribbonSwatches) return;

  const wrapButtons = wrapSwatches.querySelectorAll(".color-swatch");
  wrapColors.forEach((item, idx) => {
    if (wrapButtons[idx]) {
      const isSelected = item.id === bouquetState.wrap;
      wrapButtons[idx].classList.toggle("is-selected", isSelected);
      wrapButtons[idx].setAttribute("aria-checked", String(isSelected));
    }
  });

  const ribbonButtons = ribbonSwatches.querySelectorAll(".color-swatch");
  ribbonColors.forEach((item, idx) => {
    if (ribbonButtons[idx]) {
      const isSelected = item.id === bouquetState.ribbon;
      ribbonButtons[idx].classList.toggle("is-selected", isSelected);
      ribbonButtons[idx].setAttribute("aria-checked", String(isSelected));
    }
  });
}

function renderBouquetStems() {
  if (!stemsGroup) return;
  if (visualizer3D && bouquetDisplay.classList.contains("has-3d-active")) return;
  stemsGroup.replaceChildren();

  const stemList = bouquetState.stems || [];
  const total = Math.min(stemList.length, MAX_RENDER_STEMS);
  if (total === 0) return;
  stemList.slice(0, MAX_RENDER_STEMS).forEach((stem, idx) => {
    const def = flowerDefinitions[stem.type];
    if (!def) return;
    const el = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const x = Math.max(45, Math.min(295, 170 + stem.x * 104));
    const y = Math.max(50, Math.min(178, 165 - stem.y * 84 + stem.z * 18));
    const scale = Math.min(1.4, stem.scale * stem.sizeScale) * (total > 5 ? 0.7 : 1);
    const color = def.variants.find(v => v.id === stem.variantId)?.color || "#7a9a74";
    const count = { sunflower: 16, gerbera: 14, velvetGerbera: 18, daisy: 12, lily: 6, poppy: 4 }[stem.type] || 8;
    const petals = Array.from({length: count}, (_, i) =>
      `<ellipse cy="-16" rx="${count > 10 ? 6 : 12}" ry="16" transform="rotate(${360 * i / count})"/>`).join("");
    const head = {
      velvetGerbera: petals + '<circle r="12" fill="#da803b"/><circle r="6" fill="#201812"/>',
      eucalyptus: '<ellipse cy="-15" rx="12" ry="19"/><ellipse cx="12" cy="9" rx="16" ry="10"/><ellipse cx="-12" cy="24" rx="16" ry="10"/>',
      tulip: '<path d="M-24 -28 L-10 -14 L0 -33 L10 -14 L24 -28 Q30 26 0 26 Q-30 26 -24 -28Z"/>',
      lavender: '<ellipse rx="10" ry="36"/><ellipse cx="-10" cy="12" rx="7" ry="17"/><ellipse cx="10" cy="12" rx="7" ry="17"/>',
      rose: petals + '<circle r="19"/><path fill="none" stroke="#fff9" stroke-width="3" d="M-14 0 A14 14 0 1 0 0 -14 A9 9 0 1 0 6 1"/>'
    }[stem.type] || petals + (stem.type === "sunflower" ? '<circle r="15" fill="#65432d"/>' : '<circle r="9" fill="#ffc75c"/>');
    el.innerHTML = `<title>${def.name}</title>
      <path d="M170 297 L${x} ${y}" stroke="#63845f" stroke-width="4"/>
      <g transform="translate(${x} ${y}) rotate(${(stem.tilt || 0) * 180 / Math.PI}) scale(${scale})"
         fill="${color}" stroke="#48293940">${head}</g>`;
    el.dataset.stemIndex = idx;
    el.classList.toggle("is-selected", idx === selectedStemIndex);
    el.addEventListener("click", () => selectStem(idx));
    stemsGroup.appendChild(el);
  });
}

function renderStemControls() {
  if (typeof document === "undefined" || !document.getElementById) return;
  const list = document.getElementById("stem-list");
  if (list) {
    list.innerHTML = "";
    bouquetState.stems.forEach((stem, index) => {
      const def = flowerDefinitions[stem.type];
      if (!def) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "stem-chip";
      button.dataset.stemIndex = index;
      const isSelected = index === selectedStemIndex && stemInspector && !stemInspector.hidden;
      button.setAttribute("aria-pressed", String(isSelected));
      const sizeBadge = def.sizes && def.sizes.length > 1 ? `·${stem.sizeId}` : "";
      button.textContent = `${def.emoji} ${index + 1}${sizeBadge}`;
      button.addEventListener("click", () => selectStem(index, { openInspector: true }));
      list.appendChild(button);
    });
  }
  document.querySelectorAll("[data-stem-property]").forEach((input) => { input.disabled = bouquetState.stems.length === 0; });
  const stem = bouquetState.stems[selectedStemIndex];
  if (!stem) {
    closeInspector();
    return;
  }
  const def = flowerDefinitions[stem.type];
  if (inspectorStemTitle && def) {
    inspectorStemTitle.textContent = `${def.emoji} ${def.name} #${selectedStemIndex + 1}`;
  }

  // Render direct per-stem Size & Color controls inside Floating Inspector
  const sizeRow = document.getElementById("inspector-size-row");
  const sizeBox = document.getElementById("inspector-size-picks");
  if (sizeRow && sizeBox && def) {
    if (Array.isArray(def.sizes) && def.sizes.length > 1) {
      sizeRow.hidden = false;
      sizeBox.replaceChildren();
      def.sizes.forEach((sz) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = `size-pill ${stem.sizeId === sz.id ? "is-active" : ""}`;
        pill.textContent = sz.label;
        pill.addEventListener("click", () => {
          pushUndoSnapshot();
          stem.sizeId = sz.id;
          stem.sizeScale = sz.sizeScale;
          if (stem.home) stem.home.sizeScale = sz.sizeScale;
          if (stem.type !== "eucalyptus") {
            bouquetState.activeShopPresetId = null;
            bouquetState.activeShopPresetPrice = null;
            if (currentFlowerMeaning) currentFlowerMeaning.textContent = `${def.name}: ${def.meaning}`;
          }
          syncSidebarSize(stem.type, sz);
          updateBouquet();
          triggerBouquetPulse();
        });
        sizeBox.appendChild(pill);
      });
    } else {
      sizeRow.hidden = true;
    }
  }

  const colorRow = document.getElementById("inspector-color-row");
  const colorBox = document.getElementById("inspector-color-picks");
  if (colorRow && colorBox && def) {
    if (Array.isArray(def.variants) && def.variants.length > 1) {
      colorRow.hidden = false;
      colorBox.replaceChildren();
      def.variants.forEach((v) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = `color-dot ${stem.variantId === v.id ? "is-active" : ""}`;
        dot.style.background = v.color;
        dot.title = v.name;
        dot.setAttribute("aria-pressed", String(stem.variantId === v.id));
        dot.setAttribute("aria-label", `สี${v.name}`);
        dot.addEventListener("click", () => {
          pushUndoSnapshot();
          stem.variantId = v.id;
          def.activeVariant = v.id;
          updateVariantUI(stem.type);
          updateBouquet();
          triggerBouquetPulse();
        });
        colorBox.appendChild(dot);
      });
    } else {
      colorRow.hidden = true;
    }
  }

  document.querySelectorAll("[data-stem-property]").forEach((input) => {
    const prop = input.dataset.stemProperty;
    if (prop === "rotation") {
      const deg = ((Math.round(stem.rotation * 180 / Math.PI) % 360) + 360) % 360;
      input.value = deg;
    } else {
      input.value = stem[prop];
    }
    const output = document.querySelector(`[data-stem-output="${prop}"]`);
    if (output) output.value = prop === "rotation" ? `${input.value}°` : Number(input.value).toFixed(prop === "scale" ? 2 : 1);
  });
  syncPositionPad(stem);
}

function syncPositionPad(stem) {
  if (!stem) return;
  const x = stem.x || 0;
  const z = stem.z || 0;
  if (stemXyKnob) {
    stemXyKnob.style.left = (50 + 40 * clampUnit(x / PAD_X)) + "%";
    stemXyKnob.style.top = (50 + 40 * clampUnit(z / PAD_Z)) + "%";
  }
  const out = typeof document !== "undefined" && document.querySelector?.('[data-stem-output="xy"]');
  if (out) out.value = "X " + x.toFixed(1) + " · Z " + z.toFixed(1);
}

// Match the tilt limits of the pinned stem. Positive Z points toward the front.
const PAD_X = 1.8;
const PAD_Z = 2.2;
function clampUnit(n) { return Math.max(-1, Math.min(1, n)); }

function openInspector() {
  if (stemInspector && bouquetState.stems[selectedStemIndex]) {
    const opening = stemInspector.hidden;
    stemInspector.hidden = false;
    if (opening && stemXyPad?.scrollIntoView && getComputedStyle(stemInspector).position === "static") {
      requestAnimationFrame(() => {
        if (!stemInspector.hidden) stemXyPad.parentElement.scrollIntoView({ block: "nearest", behavior: "instant" });
      });
    }
  }
}

function closeInspector() {
  if (stemInspector) {
    stemInspector.hidden = true;
  }
}

function selectStem(index, options = {}) {
  if (!bouquetState.stems[index]) return;
  selectedStemIndex = index;
  bouquetState.stems.forEach((stem, i) => { stem.selected = i === index; });
  const chosen = bouquetState.stems[index];
  if (chosen && flowerDefinitions[chosen.type]) {
    const def = flowerDefinitions[chosen.type];
    def.activeVariant = chosen.variantId || def.activeVariant;
    updateVariantUI(chosen.type);
    if (chosen.sizeId) syncSidebarSize(chosen.type, getFlowerSizeObj(chosen.type, chosen.sizeId));
  }
  if (options.openInspector !== false) {
    openInspector();
  }
  renderStemControls();
  renderBouquetStems();
}

function updateSelectedStem(property, rawValue) {
  const stem = bouquetState.stems[selectedStemIndex];
  if (!stem) return;
  let value = Number(rawValue);
  if (!Number.isFinite(value)) return;
  if (property === "scale") {
    value = Math.max(0.75, Math.min(1.25, value));
  }
  stem[property] = property === "rotation" ? value * Math.PI / 180 : value;
  stem.customTransform = true;
  const output = typeof document !== "undefined" && document.querySelector ? document.querySelector(`[data-stem-output="${property}"]`) : null;
  if (output) output.value = property === "rotation" ? `${value}°` : value.toFixed(property === "scale" ? 2 : 1);
  renderBouquetStems();
  if (visualizer3D && typeof visualizer3D.setStemTransform === "function") visualizer3D.setStemTransform(selectedStemIndex, stem);
  saveDraftBouquet();
}

function updateSelectedStemXZ(xVal, zVal) {
  const stem = bouquetState.stems[selectedStemIndex];
  if (!stem) return;
  // A hand-placed stem no longer needs the auto-layout sideways lean.
  if (stem.x !== xVal) stem.tilt = 0;
  stem.x = xVal;
  stem.z = zVal;
  stem.customTransform = true;
  syncPositionPad(stem);
  renderBouquetStems();
  if (visualizer3D && typeof visualizer3D.setStemTransform === "function") visualizer3D.setStemTransform(selectedStemIndex, stem);
  saveDraftBouquet();
}

function switchSidebarTab(tabName) {
  document.querySelectorAll(".sidebar-tab").forEach((tab) => {
    const active = tab.dataset.tab === tabName;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  document.querySelectorAll(".sidebar-panel-body").forEach((panel) => {
    const active = panel.id === `tab-${tabName}`;
    panel.classList.toggle("is-active", active);
    panel.hidden = !active;
  });
}

function syncDeliveryModeUI() {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  const isPostal = bouquetState.deliveryMode === "postal";
  document.querySelectorAll(".delivery-pill[data-delivery-mode]").forEach((btn) => {
    const active = btn.dataset.deliveryMode === bouquetState.deliveryMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-checked", String(active));
  });
  if (pickupLocationLabel) {
    pickupLocationLabel.textContent = isPostal
      ? "🏠 ชื่อ - เบอร์โทร - ที่อยู่จัดส่งพัสดุ (ตจว.):"
      : "📍 จุดนัดรับใน มข. (มหาวิทยาลัยขอนแก่น):";
  }
  if (pickupLocationInput) {
    pickupLocationInput.placeholder = isPostal
      ? "กรอกชื่อ เบอร์โทร และที่อยู่จัดส่ง (หรือแจ้งในแชต)"
      : "เช่น คอมเพล็กซ์ มข., หอใน, กังสดาล";
    if (isPostal && bouquetState.pickupLoc === "นัดรับใน มข. (ตกลงจุดรับทางแชต)") {
      bouquetState.pickupLoc = "แจ้งชื่อ-ที่อยู่จัดส่งทางแชต";
      pickupLocationInput.value = bouquetState.pickupLoc;
    } else if (!isPostal && bouquetState.pickupLoc === "แจ้งชื่อ-ที่อยู่จัดส่งทางแชต") {
      bouquetState.pickupLoc = "นัดรับใน มข. (ตกลงจุดรับทางแชต)";
      pickupLocationInput.value = bouquetState.pickupLoc;
    }
  }
  renderCart();
}

function getBouquetSignature() {
  const stemSig = (bouquetState.stems || [])
    .map((s) => `${s.type}:${s.variantId || ""}:${s.sizeId || ""}`)
    .join(",");
  const cardMsg = bouquetState.includeCard ? (bouquetState.message || "").trim() : "";
  return `${stemSig}|w:${bouquetState.wrap}|r:${bouquetState.ribbon}|c:${bouquetState.includeCard ? 1 : 0}:${cardMsg}|l:${bouquetState.includeLed ? 1 : 0}|p:${calculatePrice()}`;
}

function activeBouquetItem() {
  const sig = getBouquetSignature();
  const currentWrap = wrapColors.find((item) => item.id === bouquetState.wrap) || wrapColors[0];
  const currentRibbon = ribbonColors.find((item) => item.id === bouquetState.ribbon) || ribbonColors[0];
  const addonSummary = [
    "ห่อช่อ + โบว์ [ฟรี]",
    bouquetState.includeCard ? `การ์ดอวยพร (+${CARD_ADDON_PRICE}.-): "${(bouquetState.message || "").trim() || "สุขสันต์วันพิเศษ 💐"}"` : null,
    bouquetState.includeLed ? `ไฟประดับ LED (+${LED_ADDON_PRICE}.-)` : null
  ].filter(Boolean).join(" · ");
  return normalizeCartItem({
    id: `custom:${sig}`,
    name: `ช่อจัดเอง (${getTotalStems()} ก้าน)`,
    details: `${buildFlowerSummaryLines().join("\n")}\nกระดาษห่อ: ${currentWrap.name} · โบว์: ${currentRibbon.name}\n${addonSummary}\nวันที่รับ: ${bouquetState.pickupDate || "ตามนัดทางแชต"} · ${bouquetState.pickupLoc || "ตกลงทางแชต"}`,
    unitPrice: calculatePrice(),
    quantity: 1
  });
}

function addActiveBouquetToCart() {
  return getMainFlowerCount() > 0 && addCartItem(activeBouquetItem());
}

function activeCartRow() {
  if (!cartItems.length || !getMainFlowerCount()) return null;
  const item = activeBouquetItem();
  return item && matchingCartItem(item);
}

// Delivery edits belong to the matching row, including its existing quantity.
function refreshDelivery(row) {
  if (row) {
    row.details = activeBouquetItem().details;
    saveCart();
    renderCart();
  }
  updateBouquet({ redraw: false });
}

function generateBouquetOrderText(options = {}) {
  const mainCount = getMainFlowerCount();
  if (mainCount === 0) return "";
  const omitTotals = Boolean(options.omitTotals);
  const currentWrap = wrapColors.find((w) => w.id === bouquetState.wrap) || wrapColors[0];
  const currentRibbon = ribbonColors.find((r) => r.id === bouquetState.ribbon) || ribbonColors[0];
  const totalStems = getTotalStems();
  const flowerPrice = calculatePrice();
  const shippingFee = calculateShippingFee(bouquetState.deliveryMode, flowerPrice);
  const totalWithShipping = flowerPrice + shippingFee;
  const flowerLines = buildFlowerSummaryLines();
  const msg = (bouquetState.message || "").trim() || "สุขสันต์วันพิเศษ 💐";
  const isPostal = bouquetState.deliveryMode === "postal";
  const deliveryHeader = isPostal
    ? `📦 วิธีจัดส่ง: ส่งพัสดุต่างจังหวัด (${shippingFee === 0 ? "ส่งฟรี! โปรครบ 200.-" : `ค่าส่ง ${shippingFee} บาท`})`
    : "📍 วิธีรับสินค้า: นัดรับฟรีใน มข. (มหาวิทยาลัยขอนแก่น)";
  const locationLine = isPostal
    ? `• ที่อยู่จัดส่ง: ${bouquetState.pickupLoc || "แจ้งที่อยู่ทางแชต"}`
    : `• จุดนัดรับใน มข.: ${bouquetState.pickupLoc || "นัดรับใน มข. (ตกลงจุดรับทางแชต)"}`;
  const addonLines = [
    "• สิทธิ์ฟรีทุกช่อ: ห่อช่อ + โบว์ริบบิ้น [ฟรี]",
    bouquetState.includeCard
      ? `• การ์ดอวยพร (+${CARD_ADDON_PRICE} บ.): "${msg}"`
      : "• การ์ดอวยพร: ไม่รับการ์ดเพิ่ม",
    bouquetState.includeLed
      ? `• ไฟประดับ LED วิบวับ: รับเพิ่ม (+${LED_ADDON_PRICE} บ.) ✨`
      : "• ไฟประดับ LED: ไม่รับเพิ่ม"
  ].join("\n");

  if (omitTotals) {
    return (
`💐 [ช่อดอกไม้ที่จัดบนหน้าเว็บ (${totalStems} ก้าน · ${flowerPrice} บาท)]
• รายละเอียดดอกไม้ในช่อ:
${flowerLines.join("\n")}
${addonLines}
• สีกระดาษห่อ: ${currentWrap.name} | โบว์: ${currentRibbon.name}
• วันที่ต้องการรับ/ส่ง: ${bouquetState.pickupDate || "ตามนัดหมายทางแชต"}
${locationLine}`
    );
  }

  return (
`💐 [ออเดอร์จัดช่อดอกไม้ LoVe Gift] 💐
• รายละเอียดดอกไม้ในช่อ (รวม ${totalStems} ก้าน):
${flowerLines.join("\n")}
${addonLines}
• สีกระดาษห่อ: ${currentWrap.name}
• สีโบว์ริบบิ้น: ${currentRibbon.name}
• ${deliveryHeader}
• วันที่ต้องการรับ/ส่ง: ${bouquetState.pickupDate || "ตามนัดหมายทางแชต"}
${locationLine}
• ราคาช่อดอกไม้: ${flowerPrice} บาท${isPostal ? ` | ค่าส่ง: ${shippingFee === 0 ? "ฟรี" : `${shippingFee} บาท`}` : ""}
• ยอดรวมสุทธิ: ${totalWithShipping} บาท
-----------------------------------
(ส่งข้อความนี้ทาง IG: @lo_ve_gift / LINE: wika_1541 / TikTok: @lo_ve_gift ได้เลยครับ/ค่ะ)`
  );
}

function buildCompleteOrderSummaryText() {
  const hasMain = getMainFlowerCount() > 0;
  if (cartItems.length === 0) {
    if (!hasMain) return "";
    return generateBouquetOrderText();
  }

  if (!hasMain || activeCartRow()) {
    return buildCartOrderText();
  }

  // Combine active un-added bouquet + cart items into ONE unified order with SINGLE shipping calculation!
  const bouquetSub = calculatePrice();
  const cartSub = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const combinedSubtotal = bouquetSub + cartSub;
  const combinedShip = calculateShippingFee(bouquetState.deliveryMode, combinedSubtotal);
  const combinedGrandTotal = combinedSubtotal + combinedShip;
  const isPostal = bouquetState.deliveryMode === "postal";
  const deliveryLine = isPostal
    ? `📦 จัดส่งพัสดุต่างจังหวัด (คิดรวมทุกชิ้น): ${combinedShip === 0 ? "ส่งฟรี! (ยอดรวมครบ 200.-)" : `ค่าส่ง ${combinedShip} บาท`}`
    : "📍 นัดรับใน มข. (มหาวิทยาลัยขอนแก่น): ส่งฟรี";

  const cartLines = cartItems.map(
    (item, i) => `${i + 1}. ${item.name} × ${item.quantity} = ${(item.unitPrice * item.quantity).toLocaleString("th-TH")} บาท${item.details ? `\n   ${item.details}` : ""}`
  );

  return [
    "🛍️ [ออเดอร์รวม LoVe Gift — ช่อจัดเอง + สินค้าในตะกร้า]",
    "",
    generateBouquetOrderText({ omitTotals: true }),
    "",
    "🎁 [สินค้าเพิ่มเติมในตะกร้า]",
    ...cartLines,
    "",
    `• ยอดสินค้ารวม: ${combinedSubtotal.toLocaleString("th-TH")} บาท (ช่อดอกไม้ ${bouquetSub} + ตะกร้า ${cartSub})`,
    `• ${deliveryLine}`,
    `• ยอดรวมสุทธิทั้งหมด: ${combinedGrandTotal.toLocaleString("th-TH")} บาท`,
    "-----------------------------------",
    "(ส่งข้อความนี้ทาง IG: @lo_ve_gift / LINE: wika_1541 / TikTok: @lo_ve_gift ได้เลยครับ/ค่ะ)"
  ].join("\n");
}

// Update Bouquet View, Calculations & Summary
function getEffectiveOrderTotals(flowerPrice, mainCount) {
  const cartSub = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const hasMain = mainCount > 0;
  const alreadyInCart = Boolean(hasMain && activeCartRow());
  const combinedSub = (!hasMain || alreadyInCart) ? cartSub : (flowerPrice + cartSub);
  const combinedShip = calculateShippingFee(bouquetState.deliveryMode, combinedSub);
  return { cartSub, alreadyInCart, combinedSub, combinedShip };
}

function syncOrderTabWithCart() {
  if (!bouquetDisplay) return;
  const mainCount = getMainFlowerCount();
  const flowerPrice = calculatePrice();
  const { cartSub, alreadyInCart, combinedSub, combinedShip } = getEffectiveOrderTotals(flowerPrice, mainCount);

  if (shippingUpsellBanner) {
    if (bouquetState.deliveryMode === "postal") {
      if (combinedSub === 0) {
        shippingUpsellBanner.textContent = "📦 ส่งพัสดุทั่วประเทศ 29.- (สั่งครบ 200.- ส่งฟรี!)";
      } else if (combinedShip === 0) {
        shippingUpsellBanner.textContent = cartSub > 0 && !alreadyInCart && flowerPrice < NATIONWIDE_FREE_SHIPPING_MIN
          ? `🎉 ยอดรวมช่อนี้ + ตะกร้าครบ ${combinedSub.toLocaleString("th-TH")}.- ได้สิทธิ์ส่งพัสดุ ตจว. ฟรี!`
          : "🎉 ยอดครบ 200.- ได้รับสิทธิ์ส่งพัสดุ ตจว. ฟรี!";
      } else {
        shippingUpsellBanner.textContent = `💡 ค่าส่งพัสดุ 29.- (เพิ่มอีกแค่ ${NATIONWIDE_FREE_SHIPPING_MIN - combinedSub} บาท ส่งฟรีทั่วไทย!)`;
      }
    } else {
      shippingUpsellBanner.textContent = "📍 นัดรับใน มข. / กังสดาล / ตลาดเปิดท้าย ส่งฟรีไม่มีขั้นต่ำ";
    }
  }

  if (mainCount > 0 && previewPriceVal) {
    if (cartSub > 0 && !alreadyInCart) {
      previewPriceVal.textContent = combinedShip > 0
        ? `${flowerPrice} บาท (รวมตะกร้า+ส่ง ${combinedSub + combinedShip}.-)`
        : `${flowerPrice} บาท (รวมตะกร้า ${combinedSub}.- ส่งฟรี!)`;
    } else {
      const soloShip = alreadyInCart ? 0 : calculateShippingFee(bouquetState.deliveryMode, flowerPrice);
      previewPriceVal.textContent = soloShip > 0
        ? `${flowerPrice + soloShip} บาท (รวมส่ง)`
        : `${flowerPrice} บาท`;
    }
  }

  if (mainCount > 0 && summaryText) {
    summaryText.textContent = buildCompleteOrderSummaryText();
  } else if (mainCount === 0 && cartItems.length > 0 && summaryText) {
    summaryText.textContent = buildCartOrderText();
  }
}

function refreshModelNotice() {
  const notice = document.getElementById("pending-3d-notice");
  if (!notice) return;
  const types = [...new Set(bouquetState.stems.map(s => s.type))];
  const missing = types.filter(type => visualizer3D?.modelStates[type] !== "ready");
  const failed = missing.filter(type => visualizer3D?.modelStates[type] === "failed");
  if (visualizer3D && !visualizer3D.glbBouquet.loaded) {
    missing.push("กระดาษห่อ");
    if (visualizer3D.glbBouquet.failed) failed.push("กระดาษห่อ");
  }
  const use3D = Boolean(visualizer3D) && !failed.length;
  bouquetDisplay.classList.toggle("has-3d-active", use3D);
  if (!use3D) renderBouquetStems();
  notice.hidden = !missing.length;
  if (notice.hidden) return;
  if (!visualizer3D) {
    notice.textContent = "กำลังแสดงภาพ 2D แทนภาพ 3D";
    return;
  }

  const names = (failed.length ? failed : missing).map(type => flowerDefinitions[type]?.name || type).join(", ");
  notice.textContent = failed.length
    ? "แสดงภาพ 2D แทน เนื่องจากโหลด 3D ไม่สำเร็จ (" + names + ") ราคายังรวมทุกรายการ"
    : "กำลังโหลดภาพ " + names;
  if (failed.length) {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "ลองใหม่";
    retry.onclick = () => visualizer3D.retryFlowers();
    notice.appendChild(retry);
  }
}

function updateBouquet({ redraw = true } = {}) {
  syncAddonCheckboxesUI();
  if (!bouquetDisplay) {
    saveDraftBouquet();
    return;
  }

  const currentWrap = wrapColors.find((w) => w.id === bouquetState.wrap) || wrapColors[0];
  const currentRibbon = ribbonColors.find((r) => r.id === bouquetState.ribbon) || ribbonColors[0];
  const totalStems = getTotalStems();
  const mainCount = getMainFlowerCount();
  const flowerPrice = calculatePrice();
  const shippingFee = calculateShippingFee(bouquetState.deliveryMode, flowerPrice);
  const totalWithShipping = flowerPrice + shippingFee;

  const sidebarPriceLabel = document.getElementById("sidebar-price-label");
  if (sidebarPriceLabel) {
    const extras = [
      bouquetState.includeCard ? "การ์ด +10" : null,
      bouquetState.includeLed ? "LED +10" : null
    ].filter(Boolean);
    sidebarPriceLabel.textContent = extras.length > 0
      ? `ยอดรวม (ห่อฟรี · ${extras.join(" · ")})`
      : "ยอดรวม (ห่อช่อ + โบว์ฟรี)";
  }

  bouquetDisplay.style.setProperty("--wrap-color", currentWrap.color);
  bouquetDisplay.style.setProperty("--wrap-fold", currentWrap.fold);
  bouquetDisplay.style.setProperty("--wrap-stroke", currentWrap.stroke);
  bouquetDisplay.style.setProperty("--ribbon-color", currentRibbon.color);

  if (redraw) {
    renderStemControls();
    if (visualizer3D?.renderer) visualizer3D.update(bouquetState, flowerDefinitions, wrapColors, ribbonColors);
    refreshModelNotice();
  } else {
    visualizer3D?.updateCard(bouquetState);
  }

  Object.keys(flowerDefinitions).forEach((key) => {
    const el = document.getElementById(`count-${key}`);
    if (el) el.textContent = Math.max(0, Number(bouquetState.counts[key]) || 0);
  });

  if (stemsCounterBadge) {
    const foliageCount = Math.max(0, Number(bouquetState.counts.eucalyptus) || 0);
    stemsCounterBadge.textContent = foliageCount > 0
      ? `🌸 ดอกหลัก ${mainCount} ดอก (+ใบแซมฟรี ${foliageCount})`
      : `🌸 ดอกไม้ในช่อ: ${mainCount} ดอก`;
  }

  syncOrderTabWithCart();

  const msg = (bouquetState.message || "").trim() || "สุขสันต์วันพิเศษ 💐";
  if (previewCardText) previewCardText.textContent = msg;
  const cardLayer = document.getElementById("card-layer");
  if (cardLayer) cardLayer.hidden = !bouquetState.includeCard;

  if (wrapColorName) wrapColorName.textContent = currentWrap.name;
  if (ribbonColorName) ribbonColorName.textContent = currentRibbon.name;

  const summaryStatus = document.querySelector(".summary-status");
  const copyBtn = document.getElementById("btn-copy-order");
  const addCustomButton = document.getElementById("btn-add-custom-to-cart");
  if (addCustomButton) addCustomButton.disabled = mainCount === 0;

  if (mainCount === 0) {
    if (summaryStatus) {
      summaryStatus.textContent = "รอเลือกดอกไม้";
      summaryStatus.classList.add("is-warning");
    }
    if (previewBadge) previewBadge.textContent = "⚠️ ช่อว่าง (ยังไม่มีดอกไม้หลัก)";
    if (previewPriceVal) previewPriceVal.textContent = "0 บาท";
    if (previewFlowerBadge) previewFlowerBadge.textContent = "🌱 เลือกดอกไม้ด้านขวา";

    if (summaryText) {
      summaryText.textContent =
`⚠️ ยังไม่มีดอกไม้หลักในช่อ
กรุณากดปุ่ม [+] เลือกดอกไม้อย่างน้อย 1 ดอก (หรือเลือกจากแท็บ "🏪 ช่อร้าน") เพื่อจัดช่อและสรุปยอดสั่งซื้อครับ`;
    }

    if (copyBtn) {
      copyBtn.classList.add("is-disabled");
      copyBtn.setAttribute("aria-disabled", "true");
      copyBtn.title = "กรุณาเลือกดอกไม้อย่างน้อย 1 ดอกก่อนคัดลอก";
    }
    saveDraftBouquet();
    return;
  }

  if (summaryStatus) {
    summaryStatus.textContent = "พร้อมส่งแชต";
    summaryStatus.classList.remove("is-warning");
  }

  if (copyBtn) {
    copyBtn.classList.remove("is-disabled");
    copyBtn.setAttribute("aria-disabled", "false");
    copyBtn.title = "คัดลอกสรุปรายการสั่งซื้อ";
  }

  if (previewBadge) previewBadge.textContent = `ช่อดอกไม้ (${totalStems} ก้าน) · ${flowerPrice}.-`;

  let topFlowerName = "ช่อรวมมิตร";
  let maxCount = -1;
  Object.keys(flowerDefinitions).forEach((key) => {
    const c = Math.max(0, Number(bouquetState.counts[key]) || 0);
    if (key !== "eucalyptus" && c > maxCount) {
      maxCount = c;
      topFlowerName = `${flowerDefinitions[key].emoji} ${flowerDefinitions[key].name}`;
    }
  });
  if (previewFlowerBadge) previewFlowerBadge.textContent = topFlowerName;

  if (summaryText) {
    summaryText.textContent = buildCompleteOrderSummaryText();
  }
  syncOrderTabWithCart();

  saveDraftBouquet();
}

function triggerBouquetPulse() {
  if (!bouquetDisplay) return;
  bouquetDisplay.classList.remove("pulse-anim");
  void bouquetDisplay.offsetWidth;
  bouquetDisplay.classList.add("pulse-anim");
}

function applyPreset(presetKey, opts = {}) {
  const p = bouquetPresets[presetKey];
  if (!p) return;
  if (opts.recordUndo) pushUndoSnapshot();

  resetFlowerDefaultSizes();
  Object.keys(flowerDefinitions).forEach((k) => {
    bouquetState.counts[k] = Math.max(0, Number(p.counts[k]) || 0);
  });
  if (p.variantOverrides) {
    Object.keys(p.variantOverrides).forEach((k) => {
      if (flowerDefinitions[k]) {
        flowerDefinitions[k].activeVariant = p.variantOverrides[k];
        updateVariantUI(k);
      }
    });
  }

  bouquetState.activePreset = presetKey;
  bouquetState.activeShopPresetId = null;
  bouquetState.activeShopPresetPrice = null;
  bouquetState.stems = [];
  rebuildStems();

  if (typeof document !== "undefined" && document.querySelectorAll) {
    document.querySelectorAll(".preset-stem-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.preset === presetKey);
    });
  }

  if (currentFlowerMeaning) {
    currentFlowerMeaning.textContent = p.meaning;
  }

  updateBouquet();
  triggerBouquetPulse();
}

function applyShopPreset(presetId, opts = {}) {
  const sp = shopPresets.find((s) => s.id === presetId);
  if (!sp) return;
  if (opts.recordUndo) pushUndoSnapshot();

  resetFlowerDefaultSizes();
  Object.keys(flowerDefinitions).forEach((k) => {
    bouquetState.counts[k] = Math.max(0, Number(sp.counts[k]) || 0);
  });
  if (sp.variantOverrides) {
    Object.keys(sp.variantOverrides).forEach((k) => {
      if (flowerDefinitions[k]) {
        flowerDefinitions[k].activeVariant = sp.variantOverrides[k];
        updateVariantUI(k);
      }
    });
  }
  if (sp.sizeOverrides) {
    Object.keys(sp.sizeOverrides).forEach((k) => {
      const def = flowerDefinitions[k];
      const sz = def && (def.sizes || []).find((s) => s.id === sp.sizeOverrides[k]);
      if (def && sz) {
        def.activeSize = sz.id;
        def.pricePerStem = sz.price;
        if (typeof document !== "undefined" && document.querySelectorAll) {
          document.querySelectorAll(`.size-pill[data-flower="${k}"]`).forEach((pill) => {
            pill.classList.toggle("is-active", pill.dataset.size === sz.id);
          });
          const priceTag = document.querySelector ? document.querySelector(`.flower-price-tag[data-price-for="${k}"]`) : null;
          if (priceTag) priceTag.textContent = `${sz.price}.-`;
        }
      }
    });
  }
  if (sp.wrap) bouquetState.wrap = sp.wrap;
  if (sp.ribbon) bouquetState.ribbon = sp.ribbon;
  bouquetState.activePreset = null;
  bouquetState.activeShopPresetId = sp.id;
  bouquetState.activeShopPresetPrice = sp.price || null;
  bouquetState.stems = [];

  rebuildStems({ perStemSpecs: sp.perStemSpecs || null });
  updateSwatchesSelection();
  updateBouquet();
  triggerBouquetPulse();

  if (currentFlowerMeaning) {
    currentFlowerMeaning.textContent = `${sp.name}: ${sp.description} (${sp.price}.-)`;
  }

  if (typeof document !== "undefined" && document.getElementById) {
    const builderSection = document.getElementById("builder");
    if (builderSection && builderSection.scrollIntoView) {
      builderSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
}

function updateVariantUI(flowerKey) {
  if (typeof document === "undefined" || !document.querySelectorAll || !flowerDefinitions[flowerKey]) return;
  const activeVar = flowerDefinitions[flowerKey].activeVariant;
  document.querySelectorAll(`.color-dot[data-flower="${flowerKey}"]`).forEach((dot) => {
    dot.classList.toggle("is-active", dot.dataset.variant === activeVar);
    dot.setAttribute("aria-pressed", String(dot.dataset.variant === activeVar));
  });
}

function surpriseArrange() {
  pushUndoSnapshot();
  const presetKeys = Object.keys(bouquetPresets);
  const randomPreset = presetKeys[Math.floor(Math.random() * presetKeys.length)];

  bouquetState.wrap = wrapColors[Math.floor(Math.random() * wrapColors.length)].id;
  bouquetState.ribbon = ribbonColors[Math.floor(Math.random() * ribbonColors.length)].id;

  // Preserve custom user-written heartfelt greeting card messages!
  const currentTrimmed = (bouquetState.message || "").trim();
  if (DEFAULT_CARD_MESSAGES.has(currentTrimmed)) {
    bouquetState.message = surpriseGreetings[Math.floor(Math.random() * surpriseGreetings.length)];
    if (cardMessageInput) {
      cardMessageInput.value = bouquetState.message;
      syncCharCount();
    }
  }

  updateSwatchesSelection();
  applyPreset(randomPreset);
}

function applyBudgetPreset(budget, opts = {}) {
  if (opts.recordUndo) pushUndoSnapshot();
  resetFlowerDefaultSizes();
  Object.keys(flowerDefinitions).forEach((k) => { bouquetState.counts[k] = 0; });

  if (budget === 39) {
    bouquetState.counts.daisy = 1;
    bouquetState.wrap = "cream";
    bouquetState.ribbon = "pink";
  } else if (budget === 69) {
    bouquetState.counts.rose = 1;
    bouquetState.wrap = "blush";
    bouquetState.ribbon = "gold";
  } else if (budget === 89) {
    bouquetState.counts.sunflower = 1;
    bouquetState.wrap = "kraft";
    bouquetState.ribbon = "gold";
  } else if (budget === 119 || budget === 128) {
    bouquetState.counts.sunflower = 1;
    bouquetState.counts.lavender = 1;
    bouquetState.counts.eucalyptus = 1;
    bouquetState.wrap = "sage";
    bouquetState.ribbon = "gold";
  }

  bouquetState.activeShopPresetId = null;
  bouquetState.activeShopPresetPrice = null;
  bouquetState.stems = [];
  rebuildStems();
  const targetBudget = (budget === 119 || budget === 128) ? 128 : Number(budget);
  const disabledAddons = [];
  if (Number.isFinite(targetBudget) && targetBudget > 0 && calculatePrice() > targetBudget) {
    if (bouquetState.includeLed && calculatePrice() > targetBudget) {
      bouquetState.includeLed = false;
      disabledAddons.push("ไฟ LED");
    }
    if (bouquetState.includeCard && calculatePrice() > targetBudget) {
      bouquetState.includeCard = false;
      bouquetState.cardSelectionMode = "none";
      disabledAddons.push("การ์ดอวยพร");
    }
  }
  syncAddonCheckboxesUI();
  updateSwatchesSelection();
  updateBouquet();
  triggerBouquetPulse();
  if (disabledAddons.length > 0) {
    const draftNote = bouquetState.message.trim() ? " ข้อความการ์ดยังอยู่ในฉบับร่าง" : "";
    showToast(`ปิด${disabledAddons.join(" และ ")} เพื่อให้ยอดช่อตรงงบ ${targetBudget} บาท${draftNote}`);
  }
}

// Pickup Date Picker Initialization (Today up to +90 Days ahead for ready-to-ship & advance pre-orders)
function initPickupDates() {
  if (!pickupDateInput) return;
  const today = new Date();
  const minDate = new Date(today);
  const defaultDate = new Date(today);
  defaultDate.setDate(defaultDate.getDate() + 2);

  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 90);

  const formatISO = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  pickupDateInput.min = formatISO(minDate);
  pickupDateInput.max = formatISO(maxDate);
  pickupDateInput.value = formatISO(defaultDate);
  bouquetState.pickupDateISO = formatISO(defaultDate);
  bouquetState.pickupDate = formatThaiDate(defaultDate);
}

function renderShopPresets() {
  const container = document.getElementById("shop-presets-grid");
  if (!container) return;

  container.innerHTML = "";
  shopPresets.forEach((sp) => {
    const card = document.createElement("article");
    card.className = "shop-preset-card";
    card.innerHTML = `
      <div class="shop-preset-img-wrap">
        <img src="${sp.image}" alt="${sp.name}" loading="lazy" />
      </div>
      <div class="shop-preset-info">
        <p class="shop-preset-name">${sp.name}</p>
        <p class="shop-preset-desc">${sp.description}</p>
        <p class="shop-preset-price">${sp.price}.-</p>
        <div class="preset-actions">
          <button type="button" class="btn-use-preset" data-preset-id="${sp.id}">ใช้แบบนี้จัดช่อ</button>
          <button type="button" class="btn-add-preset" data-preset-id="${sp.id}">เพิ่มลงตะกร้า</button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });

  container.querySelectorAll(".btn-use-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyShopPreset(btn.dataset.presetId, { recordUndo: true });
      showToast("✨ โหลดตัวอย่างช่อเข้าห้องจัดช่อ 3 มิติแล้ว ปรับสี/ข้อความการ์ดต่อได้เลย");
    });
  });
  container.querySelectorAll(".btn-add-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = shopPresets.find((item) => item.id === btn.dataset.presetId);
      if (preset) {
        addCartItem({
          id: `preset:${preset.id}`,
          name: preset.name,
          details: preset.description,
          unitPrice: preset.price,
          quantity: 1
        });
      }
    });
  });
}

function setupCrystalBallGallery() {
  const card = document.getElementById("gift-crystal-ball");
  const preview = document.getElementById("crystal-ball-preview");
  const caption = document.getElementById("crystal-design-caption");
  const strip = document.getElementById("crystal-design-strip");
  if (!card || !preview || !strip) return;

  const buttons = Array.from(strip.querySelectorAll(".crystal-thumb-btn[data-design-id]"));
  const select = card.querySelector("select");

  const applyDesign = (designId, syncSelect) => {
    const match = buttons.find((b) => b.dataset.designId === designId);
    if (!match) return;
    preview.src = match.dataset.designImg || preview.src;
    preview.alt = `โคมไฟลูกแก้วคริสตัล 3 มิติ ฐานไม้ LED ${designId}`;
    if (caption) caption.textContent = `ลายที่เลือก: ${designId}`;
    buttons.forEach((b) => b.classList.toggle("is-active", b === match));
    if (syncSelect && select && select.value !== designId) {
      select.value = designId;
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => applyDesign(btn.dataset.designId, true));
  });

  if (select) {
    select.addEventListener("change", () => applyDesign(select.value, false));
  }
}

function filterGiftsByFestival(festivalKey) {
  const allowed = ["all", "birthday", "valentine", "newyear", "anniversary"];
  const key = allowed.includes(festivalKey) ? festivalKey : "all";

  document.querySelectorAll(".festival-filter-btn[data-festival-filter]").forEach((btn) => {
    const active = btn.dataset.festivalFilter === key;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  const section = document.getElementById("more-gifts-section");
  if (section) {
    section.querySelectorAll(".product-card").forEach((card) => {
      if (key === "all") {
        card.classList.remove("is-festival-hidden");
      } else {
        const tags = (card.dataset.festivals || "").split(/\s+/).filter(Boolean);
        card.classList.toggle("is-festival-hidden", !tags.includes(key));
      }
    });
  }

  // Preview a fitting crystal ball engraving automatically per festival
  const defaultDesignByFestival = {
    anniversary: "ลาย Happy Anniversary",
    valentine: "ลายคู่รักปั่นจักรยาน",
    newyear: "ลายใบโคลเวอร์ 4 แฉก",
    birthday: "ลายนักบินอวกาศ & ดวงจันทร์"
  };
  const targetDesign = defaultDesignByFestival[key];
  if (targetDesign) {
    const btn = document.querySelector(`#crystal-design-strip .crystal-thumb-btn[data-design-id="${targetDesign}"]`);
    if (btn) btn.click();
  }
}

function handleFestivalSelection(festivalKey) {
  const dropdown = document.getElementById("festival-nav-dropdown");
  if (dropdown) dropdown.removeAttribute("open");

  const giftsEl = document.getElementById("more-gifts-section");
  const festivalToasts = {
    birthday: "🎂 แสดงของขวัญวันเกิด (รวมโคมไฟลูกแก้วคริสตัล 9 ลาย 179.-)",
    valentine: "🌹 แสดงของขวัญวาเลนไทน์ (รวมโคมไฟลูกแก้วคริสตัล 9 ลาย 179.-)",
    newyear: "✨ แสดงของขวัญปีใหม่ & รับปริญญา (รวมโคมไฟลูกแก้วคริสตัล 9 ลาย 179.-)",
    anniversary: "💖 แสดงของขวัญครบรอบ (รวมโคมไฟลูกแก้วคริสตัล 9 ลาย 179.-)"
  };

  if (festivalToasts[festivalKey]) {
    filterGiftsByFestival(festivalKey);
    if (giftsEl) giftsEl.scrollIntoView({ behavior: "smooth", block: "start" });
    showToast(festivalToasts[festivalKey]);
    return;
  }
  if (festivalKey === "basket") {
    filterGiftsByFestival("all");
    if (giftsEl) giftsEl.scrollIntoView({ behavior: "smooth", block: "start" });
    showToast("🎁 เลือกชมของขวัญแฮนด์เมดทั้งหมดได้เลยครับ");
    return;
  }
  if (festivalKey === "father") {
    applyShopPreset("preset-320-sun-daisy", { recordUndo: true });
    showToast("🌻 โหลดช่อทานตะวันอบอุ่นสำหรับวันพ่อ/แสดงความยินดีแล้ว");
    return;
  }
  if (festivalKey === "mother") {
    applyShopPreset("preset-140-blue", { recordUndo: true });
    showToast("🌸 โหลดช่อโทนฟ้า-ขาวละมุนสำหรับวันแม่แล้ว");
  }
}

// --- DOMContentLoaded Setup ---
document.addEventListener("DOMContentLoaded", () => {
  bouquetDisplay = document.getElementById("bouquet-display");
  stemsGroup = document.getElementById("stems-group");
  previewBadge = document.getElementById("preview-badge");
  previewFlowerBadge = document.getElementById("preview-flower-badge");
  previewPriceVal = document.getElementById("preview-price-val");
  currentFlowerMeaning = document.getElementById("current-flower-meaning");
  wrapColorName = document.getElementById("wrap-color-name");
  ribbonColorName = document.getElementById("ribbon-color-name");
  previewCardText = document.getElementById("preview-card-text");
  cardMessageInput = document.getElementById("card-message-input");
  charCount = document.getElementById("char-count");
  pickupDateInput = document.getElementById("pickup-date-input");
  pickupLocationInput = document.getElementById("pickup-location-input");
  pickupLocationLabel = document.getElementById("pickup-location-label");
  shippingUpsellBanner = document.getElementById("shipping-upsell-banner");
  summaryText = document.getElementById("summary-text");
  wrapSwatches = document.getElementById("wrap-swatches");
  ribbonSwatches = document.getElementById("ribbon-swatches");
  copyToast = document.getElementById("copy-toast");
  stemsCounterBadge = document.getElementById("stems-counter-badge");
  topPricePill = document.getElementById("top-price-pill");
  cartItems = loadCart();
  renderCart();
  stemInspector = document.getElementById("stem-controls");
  inspectorStemTitle = document.getElementById("inspector-stem-title");
  stemXyPad = document.getElementById("stem-xy-pad");
  stemXyKnob = document.getElementById("stem-xy-knob");

  // Festival Header Dropdown Actions + Click-Outside / Escape Auto-Close
  const festivalDropdown = document.getElementById("festival-nav-dropdown");
  document.querySelectorAll(".festival-nav-btn[data-festival]").forEach((btn) => {
    btn.addEventListener("click", () => handleFestivalSelection(btn.dataset.festival));
  });
  if (festivalDropdown) {
    document.addEventListener("click", (e) => {
      if (festivalDropdown.hasAttribute("open") && !festivalDropdown.contains(e.target)) {
        festivalDropdown.removeAttribute("open");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && festivalDropdown.hasAttribute("open")) {
        festivalDropdown.removeAttribute("open");
      }
    });
  }

  // Delivery Mode Toggle (KKU Free Pickup vs Nationwide Postal Shipping)
  document.querySelectorAll(".delivery-pill[data-delivery-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = activeCartRow();
      bouquetState.deliveryMode = btn.dataset.deliveryMode === "postal" ? "postal" : "kku";
      syncDeliveryModeUI();
      refreshDelivery(row);
    });
  });

  // Sidebar Tabs
  const sidebarTabs = [...document.querySelectorAll(".sidebar-tab")];
  sidebarTabs.forEach((tab, index) => {
    tab.addEventListener("keydown", event => {
      const count = sidebarTabs.length;
      const next = { ArrowRight: (index + 1) % count, ArrowLeft: (index + count - 1) % count,
        Home: 0, End: count - 1 }[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      switchSidebarTab(sidebarTabs[next].dataset.tab);
      sidebarTabs[next].focus();
    });
    tab.addEventListener("click", () => switchSidebarTab(tab.dataset.tab));
  });

  // Flower Filter Pills
  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      const filter = pill.dataset.filter;
      document.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("is-active", p === pill));
      document.querySelectorAll(".flower-stepper-row").forEach((row) => {
        const show = filter === "all" || row.dataset.category === filter;
        row.hidden = !show;
      });
    });
  });

  // Top Bar & Sidebar Order Shortcuts
  const goOrderHandler = () => {
    switchSidebarTab("order");
    const builderEl = document.getElementById("builder");
    if (builderEl) builderEl.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const cartDialog = document.getElementById("cart-dialog");
  if (topPricePill && cartDialog) topPricePill.addEventListener("click", () => cartDialog.showModal());
  ["btn-cart-close", "btn-cart-close-bottom"].forEach((id) => {
    const button = document.getElementById(id);
    if (button) button.addEventListener("click", () => cartDialog?.close());
  });
  if (cartDialog) cartDialog.addEventListener("click", (event) => { if (event.target === cartDialog) cartDialog.close(); });
  const clearCartBtn = document.getElementById("btn-cart-clear");
  if (clearCartBtn) {
    clearCartBtn.addEventListener("click", () => {
      clearCart();
      showToast("🗑 ล้างตะกร้าสินค้าเรียบร้อยแล้ว");
    });
  }
  const cartList = document.getElementById("cart-items");
  if (cartList) cartList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-cart-action]");
    if (!button) return;
    const idx = Number(button.dataset.cartIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= cartItems.length) return;
    const item = cartItems[idx];
    if (button.dataset.cartAction === "remove") {
      cartItems.splice(idx, 1);
    } else if (button.dataset.cartAction === "increase") {
      item.quantity = Math.min(99, item.quantity + 1);
    } else if (button.dataset.cartAction === "decrease") {
      if (item.quantity <= 1) cartItems.splice(idx, 1);
      else item.quantity -= 1;
    }
    saveCart();
    renderCart();
    syncOrderTabWithCart();
  });
  const cartCopyButton = document.getElementById("btn-cart-copy");
  if (cartCopyButton) cartCopyButton.addEventListener("click", copyCartOrder);
  document.querySelectorAll("[data-cart-social='true']").forEach((link) => {
    link.addEventListener("click", () => {
      if (cartItems.length > 0) copyCartOrder();
    });
  });

  document.querySelectorAll(".festival-filter-btn[data-festival-filter]").forEach((btn) => {
    btn.addEventListener("click", () => filterGiftsByFestival(btn.dataset.festivalFilter));
  });
  const goOrderBtn = document.getElementById("btn-go-order");
  if (goOrderBtn) goOrderBtn.addEventListener("click", goOrderHandler);

  const resetBouquetBtn = document.getElementById("btn-reset-bouquet");
  if (resetBouquetBtn) {
    resetBouquetBtn.addEventListener("click", () => {
      pushUndoSnapshot();
      bouquetState.wrap = "blush";
      bouquetState.ribbon = "gold";
      bouquetState.includeCard = false;
      bouquetState.cardSelectionMode = "none";
      bouquetState.includeLed = false;
      currentSpreadFactor = 1.2;
      syncSpreadUI(1.2);
      syncAddonCheckboxesUI();
      closeInspector();
      updateSwatchesSelection();
      applyPreset("rose");
      showToast("↺ รีเซ็ตเป็นช่อกุหลาบเริ่มต้นแล้ว (กด ↶ ย้อนกลับได้ครับ)");
    });
  }

  // Floating Inspector Controls & top-down XZ pad
  const closeInspectorBtn = document.getElementById("btn-close-inspector");
  if (closeInspectorBtn) closeInspectorBtn.addEventListener("click", () => {
    closeInspector();
    renderStemControls();
  });

  document.querySelectorAll("[data-stem-property]").forEach((input) => {
    input.addEventListener("pointerdown", () => pushUndoSnapshot());
    input.addEventListener("input", () => updateSelectedStem(input.dataset.stemProperty, input.value));
  });

  if (stemXyPad) {
    let drag = null;
    function movePad(e) {
      if (!drag || e.pointerId !== drag.id || drag.stem !== bouquetState.stems[selectedStemIndex]) return;
      const rect = stemXyPad.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dx = (e.clientX - drag.offsetX - rect.left - rect.width / 2) / (stemXyPad.clientWidth * 0.4);
      const dz = (e.clientY - drag.offsetY - rect.top - rect.height / 2) / (stemXyPad.clientHeight * 0.4);
      const x = drag.onKnob && Math.abs(e.clientX - drag.startX) < 1 ? drag.x : +(clampUnit(dx) * PAD_X).toFixed(2);
      const z = drag.onKnob && Math.abs(e.clientY - drag.startY) < 1 ? drag.z : +(clampUnit(dz) * PAD_Z).toFixed(2);
      updateSelectedStemXZ(x, z);
    }
    stemXyPad.addEventListener("pointerdown", (e) => {
      const stem = bouquetState.stems[selectedStemIndex];
      if (!stem || drag || e.button !== 0) return;
      const knob = stemXyKnob.getBoundingClientRect();
      const dx = e.clientX - knob.left - knob.width / 2;
      const dy = e.clientY - knob.top - knob.height / 2;
      const onKnob = Math.hypot(dx, dy) <= knob.width / 2;
      stemXyPad.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, stem, onKnob, x: stem.x, z: stem.z, startX: e.clientX, startY: e.clientY,
        offsetX: onKnob ? dx : 0, offsetY: onKnob ? dy : 0 };
      pushUndoSnapshot();
      if (!onKnob) movePad(e);
    });
    stemXyPad.addEventListener("pointermove", movePad);
    function endDrag(e) {
      if (drag?.id === e.pointerId) drag = null;
    }
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
      stemXyPad.addEventListener(event, endDrag);
    }
    stemXyPad.addEventListener("keydown", (e) => {
      const stem = bouquetState.stems[selectedStemIndex];
      if (!stem || drag) return;
      let { x, z } = stem;
      if (e.key === "ArrowLeft") x -= 0.2;
      else if (e.key === "ArrowRight") x += 0.2;
      else if (e.key === "ArrowUp") z -= 0.2;
      else if (e.key === "ArrowDown") z += 0.2;
      else if (e.key === "Home") { x = 0; z = 0; }
      else return;
      e.preventDefault();
      pushUndoSnapshot();
      updateSelectedStemXZ(+Math.max(-PAD_X, Math.min(PAD_X, x)).toFixed(3),
        +Math.max(-PAD_Z, Math.min(PAD_Z, z)).toFixed(3));
    });
  }

  const resetStemButton = document.getElementById("btn-reset-stem");
  if (resetStemButton) resetStemButton.addEventListener("click", () => {
    const stem = bouquetState.stems[selectedStemIndex];
    if (!stem) return;
    pushUndoSnapshot();
    if (stem.home) Object.assign(stem, stem.home);
    stem.customTransform = false;
    renderStemControls();
    renderBouquetStems();
    if (visualizer3D && typeof visualizer3D.setStemTransform === "function") visualizer3D.setStemTransform(selectedStemIndex, stem);
    saveDraftBouquet();
  });

  const removeStemButton = document.getElementById("btn-remove-stem");
  if (removeStemButton) removeStemButton.addEventListener("click", () => {
    const stem = bouquetState.stems[selectedStemIndex];
    if (!stem) return;
    pushUndoSnapshot();
    if ((bouquetState.counts[stem.type] || 0) > 0) {
      bouquetState.counts[stem.type] -= 1;
    }
    if (stem.type !== "eucalyptus") {
      bouquetState.activeShopPresetId = null;
      bouquetState.activeShopPresetPrice = null;
    }
    bouquetState.stems.splice(selectedStemIndex, 1);
    selectedStemIndex = Math.min(selectedStemIndex, Math.max(0, bouquetState.stems.length - 1));
    if (bouquetState.stems[selectedStemIndex]) bouquetState.stems[selectedStemIndex].selected = true;
    if (bouquetState.stems.length === 0) closeInspector();
    updateBouquet();
    triggerBouquetPulse();
  });

  // Birthday Cards Click Link
  document.querySelectorAll(".product-link").forEach((button) => {
    button.addEventListener("click", () => {
      const product = document.querySelector(`#${button.dataset.target}`);
      if (!product) return;
      document.querySelectorAll(".product-card.is-highlighted").forEach((c) => c.classList.remove("is-highlighted"));
      product.classList.add("is-highlighted");
      product.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => product.classList.remove("is-highlighted"), 2400);
    });
  });

  // Stepper Buttons (+ / -) with separated Main vs Free Foliage quotas & transform preservation
  document.querySelectorAll(".stepper-btn.btn-plus").forEach((btn) => {
    btn.addEventListener("click", () => {
      const flower = btn.dataset.flower;
      if (!flowerDefinitions[flower]) return;
      if (flower === "eucalyptus") {
        if ((bouquetState.counts.eucalyptus || 0) >= MAX_FOLIAGE_STEMS) {
          showToast(`ใส่ใบแซมฟรีได้สูงสุด ${MAX_FOLIAGE_STEMS} ก้าน (ไม่แย่งโควต้าดอกไม้หลักครับ) 🌿`);
          return;
        }
      } else if (getMainFlowerCount() >= MAX_MAIN_STEMS) {
        showToast(`จัดดอกไม้หลักได้สูงสุด ${MAX_MAIN_STEMS} ดอก (ต้องการช่อใหญ่พิเศษเลือกจากตัวอย่างช่อหรือแจ้งในแชตได้เลยครับ) 💐`);
        return;
      }
      pushUndoSnapshot();
      bouquetState.counts[flower] = (bouquetState.counts[flower] || 0) + 1;
      if (flower !== "eucalyptus") {
        bouquetState.activeShopPresetId = null;
        bouquetState.activeShopPresetPrice = null;
      }
      rebuildStems({ preserveTransforms: true });
      // Auto-select the newly added stem of this flower type so immediate color/size taps target it cleanly
      for (let i = bouquetState.stems.length - 1; i >= 0; i--) {
        if (bouquetState.stems[i].type === flower) {
          selectStem(i, { openInspector: Boolean(stemInspector && !stemInspector.hidden) });
          break;
        }
      }
      updateBouquet();
      triggerBouquetPulse();
    });
  });

  document.querySelectorAll(".stepper-btn.btn-minus").forEach((btn) => {
    btn.addEventListener("click", () => {
      const flower = btn.dataset.flower;
      if ((bouquetState.counts[flower] || 0) > 0) {
        pushUndoSnapshot();
        bouquetState.counts[flower] -= 1;
        if (flower !== "eucalyptus") {
          bouquetState.activeShopPresetId = null;
          bouquetState.activeShopPresetPrice = null;
        }
        rebuildStems({ preserveTransforms: true });
        updateBouquet();
        triggerBouquetPulse();
      }
    });
  });

  // Color Pick Dots
  document.querySelectorAll(".color-dot[data-flower]").forEach((dot) => {
    dot.setAttribute("aria-label", "สี" + dot.title);
    dot.setAttribute("aria-pressed", String(dot.classList.contains("is-active")));
    dot.addEventListener("click", () => {
      const flower = dot.dataset.flower;
      const variant = dot.dataset.variant;
      if (flowerDefinitions[flower]) {
        pushUndoSnapshot();
        applyColorToTargetStem(flower, variant);
        updateVariantUI(flower);
        updateBouquet();
        triggerBouquetPulse();
      }
    });
  });

  // Size Pills (S / M / L / XL)
  document.querySelectorAll(".size-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      pushUndoSnapshot();
      selectFlowerSize(pill.dataset.flower, pill.dataset.size);
      triggerBouquetPulse();
    });
  });

  // Preset Buttons
  document.querySelectorAll(".preset-stem-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyPreset(btn.dataset.preset, { recordUndo: true });
    });
  });

  // Quick Bar Buttons
  const surpriseBtn = document.getElementById("btn-surprise");
  if (surpriseBtn) {
    surpriseBtn.addEventListener("click", surpriseArrange);
  }

  document.querySelectorAll(".btn-quick[data-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyBudgetPreset(parseInt(btn.dataset.budget, 10), { recordUndo: true });
    });
  });

  // Optional Card (+10.-) & LED (+10.-) Add-On Checkboxes
  const addonCardCb = document.getElementById("addon-card-checkbox");
  if (addonCardCb) {
    addonCardCb.addEventListener("change", () => {
      pushUndoSnapshot();
      setCardAddonManual(addonCardCb.checked);
      updateBouquet({ redraw: false });
    });
  }
  const addonLedCb = document.getElementById("addon-led-checkbox");
  if (addonLedCb) {
    addonLedCb.addEventListener("change", () => {
      pushUndoSnapshot();
      bouquetState.includeLed = addonLedCb.checked;
      updateBouquet({ redraw: false });
    });
  }

  // Greeting Card Input
  if (cardMessageInput) {
    cardMessageInput.addEventListener("input", (e) => {
      handleCardMessageInput(e.target.value);
      syncAddonCheckboxesUI();
      syncCharCount();
      updateBouquet({ redraw: false });
    });
  }

  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      pushUndoSnapshot();
      const text = chip.textContent.trim();
      handleCardMessageInput(text);
      syncAddonCheckboxesUI();
      if (cardMessageInput) {
        cardMessageInput.value = text;
        syncCharCount();
      }
      updateBouquet({ redraw: false });
    });
  });

  // Date & Location Inputs
  if (pickupDateInput) {
    pickupDateInput.addEventListener("change", (e) => {
      const row = activeCartRow();
      const selectedDate = parseStrictISODate(e.target.value);
      if (selectedDate) {
        bouquetState.pickupDateISO = e.target.value;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffDays = Math.round((selectedDate - today) / 86400000);
        bouquetState.pickupDate = diffDays <= 1
          ? `${formatThaiDate(selectedDate)} (เช็กคิวด่วน/พร้อมส่ง)`
          : formatThaiDate(selectedDate);
      } else {
        bouquetState.pickupDateISO = "";
        bouquetState.pickupDate = "ตกลงทางแชต";
      }
      refreshDelivery(row);
    });
  }

  if (pickupLocationInput) {
    pickupLocationInput.addEventListener("input", (e) => {
      const row = activeCartRow();
      const fallback = bouquetState.deliveryMode === "postal"
        ? "แจ้งชื่อ-ที่อยู่จัดส่งทางแชต"
        : "นัดรับใน มข. (ตกลงจุดรับทางแชต)";
      bouquetState.pickupLoc = e.target.value.trim() || fallback;
      refreshDelivery(row);
    });
  }

  // Copy Order Button (combines active 3D bouquet + any items in Cart so nothing gets lost!)
  const copyBtn = document.getElementById("btn-copy-order");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      if (getMainFlowerCount() === 0) {
        showToast("กรุณาเลือกดอกไม้อย่างน้อย 1 ดอกก่อนคัดลอกสรุปออเดอร์ครับ 🌸");
        const builderSection = document.getElementById("builder");
        if (builderSection) builderSection.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const combinedText = buildCompleteOrderSummaryText();
      if (!combinedText) return;
      await copyTextToClipboard(combinedText);
      showCopyToast();
      if (cartItems.length > 0) {
        showToast(`📋 คัดลอกใบออเดอร์ช่อนี้ + สินค้าในตะกร้าอีก ${cartItems.length} รายการครบแล้ว!`);
      }
    });
  }

  // Auto-Copy Order Summary when clicking IG / LINE / TikTok buttons in #tab-order
  document.querySelectorAll("[data-auto-copy-order='true']").forEach((socialLink) => {
    socialLink.addEventListener("click", () => {
      if (getMainFlowerCount() > 0) {
        const combinedText = buildCompleteOrderSummaryText();
        copyTextToClipboard(combinedText);
        showCopyToast();
        showToast("✅ คัดลอกใบออเดอร์ให้อัตโนมัติแล้ว! กดวาง (Paste) ส่งในแชตได้เลยครับ");
      } else if (cartItems.length > 0) {
        copyTextToClipboard(buildCartOrderText());
        showToast("✅ คัดลอกรายการในตะกร้าให้อัตโนมัติแล้ว! กดวางส่งในแชตได้เลยครับ");
      }
    });
  });

  const addCustomButton = document.getElementById("btn-add-custom-to-cart");
  if (addCustomButton) addCustomButton.addEventListener("click", () => {
    addActiveBouquetToCart();
  });

  // Birthday card links
  document.querySelectorAll(".builder-flower-link").forEach((link) => {
    link.addEventListener("click", () => {
      let flower = link.dataset.flower;
      if (flower === "sunflowers") flower = "sunflower";
      if (flower && bouquetPresets[flower]) {
        applyPreset(flower, { recordUndo: true });
      }
      const builderSection = document.getElementById("builder");
      if (builderSection) {
        builderSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // Initialize 3D Procedural Visualizer
  const viewport3D = document.getElementById("bouquet-3d-viewport");
  const canUse3D =
    typeof window !== "undefined" &&
    typeof THREE !== "undefined" &&
    typeof THREE.WebGLRenderer === "function" &&
    typeof THREE.Scene === "function" &&
    typeof Bouquet3D !== "undefined" &&
    typeof Bouquet3D.isSupported === "function" &&
    Bouquet3D.isSupported();

  if (viewport3D && canUse3D) {
    try {
      visualizer3D = new Bouquet3D.Visualizer(viewport3D);
      if (visualizer3D && visualizer3D.renderer && visualizer3D.renderer.domElement) {
        visualizer3D.onModelChange = refreshModelNotice;
        visualizer3D.onStemSelect = (idx) => selectStem(idx, { openInspector: true });
        visualizer3D.onEmptyClick = () => {
          closeInspector();
          renderStemControls();
        };
        if (bouquetDisplay) {
          bouquetDisplay.classList.add("has-3d-active");
        }
        if (typeof visualizer3D.handleResize === "function") {
          visualizer3D.handleResize();
        }
        const resetBtn = document.getElementById("btn-reset-view");
        if (resetBtn) {
          resetBtn.addEventListener("click", () => {
            if (visualizer3D && typeof visualizer3D.resetView === "function") {
              visualizer3D.resetView();
            }
          });
        }
      } else {
        throw new Error("Three.js renderer was not successfully created");
      }
    } catch (err) {
      console.warn("[LoVe Gift] 3D initialization failed, falling back to 2D SVG preview:", err);
      visualizer3D = null;
      if (bouquetDisplay) bouquetDisplay.classList.remove("has-3d-active");
    }
  } else {
    visualizer3D = null;
    if (bouquetDisplay) bouquetDisplay.classList.remove("has-3d-active");
  }

  // Start initial bouquet state & 3D model fetches before building below-the-fold DOM controls
  initPickupDates();
  renderSwatches();
  renderBackdropSwatches();
  syncDeliveryModeUI();
  syncCharCount();
  rebuildStems();
  if (!applySharedBouquetFromHash()) {
    if (!restoreDraftBouquet()) {
      applyPreset("rose");
    }
  }
  draftPersistenceReady = true;
  saveDraftBouquet();

  renderProductCartControls();
  setupCrystalBallGallery();
  renderShopPresets();

  const btnArrange = document.getElementById("btn-arrange");
  if (btnArrange) btnArrange.addEventListener("click", () => { arrangeBouquet(); triggerBouquetPulse(); });
  const btnClear = document.getElementById("btn-clear-bouquet");
  if (btnClear) btnClear.addEventListener("click", () => { clearBouquet(); triggerBouquetPulse(); });
  const btnUndo = document.getElementById("btn-undo-bouquet");
  if (btnUndo) btnUndo.addEventListener("click", () => { undoBouquet(); triggerBouquetPulse(); });

  const spreadSlider = document.getElementById("spread-slider");
  if (spreadSlider) {
    spreadSlider.addEventListener("pointerdown", () => pushUndoSnapshot());
    spreadSlider.addEventListener("input", (e) => applySpreadFactor(e.target.value));
  }
  const btnSpreadAuto = document.getElementById("btn-spread-auto");
  if (btnSpreadAuto) {
    btnSpreadAuto.addEventListener("click", () => {
      pushUndoSnapshot();
      applySpreadFactor(1.2);
    });
  }

  const btnCameraMode = document.getElementById("btn-camera-mode");
  if (btnCameraMode && bouquetDisplay) {
    btnCameraMode.addEventListener("click", () => {
      const active = bouquetDisplay.classList.toggle("is-camera-mode");
      btnCameraMode.classList.toggle("is-active", active);
      btnCameraMode.setAttribute("aria-pressed", String(active));
      btnCameraMode.textContent = active ? "✕ ออกโหมดถ่ายรูป" : "📷 โหมดถ่ายรูป";
    });
  }

  const btnSaveImg = document.getElementById("btn-save-bouquet-img");
  if (btnSaveImg) {
    btnSaveImg.addEventListener("click", saveBouquetPostcard);
  }
  const btnShareLink = document.getElementById("btn-share-link");
  if (btnShareLink) {
    btnShareLink.addEventListener("click", async () => {
      if (getMainFlowerCount() === 0) {
        showToast("กรุณาเลือกดอกไม้อย่างน้อย 1 ดอกก่อนแชร์ลิงก์ช่อครับ 🌸");
        return;
      }
      const hash = encodeBouquetToHash();
      const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
      window.history.replaceState(null, "", hash);
      const ok = await copyTextToClipboard(shareUrl);
      showToast(ok
        ? "🔗 คัดลอกลิงก์ช่อดอกไม้แล้ว! ส่งให้เพื่อนหรือร้านเปิดดูได้ทันที (ราคาและทรงตรงกัน 100%)"
        : "🔗 สร้างลิงก์ช่อในแถบที่อยู่แล้ว สามารถคัดลอกส่งได้เลย");
    });
  }
});

function showCopyToast() {
  if (!copyToast) return;
  copyToast.classList.add("show");
  setTimeout(() => copyToast.classList.remove("show"), 3500);
}
