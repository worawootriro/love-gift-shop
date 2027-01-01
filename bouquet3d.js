/**
 * LoVe Gift Shop - Procedural 3D Bouquet Visualizer (Three.js)
 * -----------------------------------------------------------
 * Photorealistic Korean-style rolled-cone empty bouquet wrap
 * (Ref: User "LUCKY IS TO HAVE YOU" peach-blush bouquet photo):
 * - 10 true 3D hollow Archimedean spiral rolled Korean paper cones with baked AO
 * - Tall watercolor dusty-rose floral & butterfly backer card ("LUCKY IS TO HAVE YOU")
 * - Crinkled white Korean tissue paper peaks tucked inside the V-pocket
 * - Smoothly draped silky bell lower skirt with real-time PCFSoftShadowMap shadows
 * - Wired sheer organza double bow, sweeping S-curled tails, "JUST FOR YOU" satin tag,
 *   and 3-strand cascading luminous white pearl chain
 * - Clean-slate flower registry (awaiting user reference photos for individual flowers)
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Bouquet3D = factory();
  }
})(typeof window !== "undefined" ? window : this, function () {
  "use strict";

  function isSupported() {
    try {
      if (typeof window === "undefined") return false;
      if (typeof THREE === "undefined" || !THREE.GLTFLoader || !THREE.WebGLRenderer || !THREE.Scene) {
        return false;
      }
      return Boolean(window.WebGLRenderingContext);
    } catch (e) {
      return false;
    }
  }

  function disposeHierarchy(node) {
    if (!node) return;
    for (var i = node.children.length - 1; i >= 0; i--) {
      disposeHierarchy(node.children[i]);
    }
    if (node.geometry && typeof node.geometry.dispose === "function" && !(node.userData && node.userData.sharedGeometry)) {
      node.geometry.dispose();
    }
    if (node.material) {
      if (Array.isArray(node.material)) {
        node.material.forEach(function (m) {
          if (m && typeof m.dispose === "function") m.dispose();
        });
      } else if (typeof node.material.dispose === "function") {
        node.material.dispose();
      }
    }
    if (node.parent) {
      node.parent.remove(node);
    }
  }

  function clearGroup(group) {
    if (!group) return;
    while (group.children.length > 0) {
      disposeHierarchy(group.children[0]);
    }
  }

  function toHex(col) {
    if (typeof col === "number") return col;
    if (typeof col === "string") {
      return parseInt(col.replace("#", "0x"), 16);
    }
    return 0xffffff;
  }

  function hexToRgb(hex) {
    var n = toHex(hex);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255
    };
  }

  function mixRgb(a, b, t) {
    return {
      r: Math.round(a.r + (b.r - a.r) * t),
      g: Math.round(a.g + (b.g - a.g) * t),
      b: Math.round(a.b + (b.b - a.b) * t)
    };
  }

  function rgbStr(c, alpha) {
    if (alpha !== undefined) {
      return "rgba(" + c.r + "," + c.g + "," + c.b + "," + alpha + ")";
    }
    return "rgb(" + c.r + "," + c.g + "," + c.b + ")";
  }

  // Procedural chenille fiber bump texture (retained for upcoming reference-based flower rebuild)
  var chenilleFiberTexture = null;
  function createChenilleFiberTexture() {
    if (chenilleFiberTexture) return chenilleFiberTexture;
    if (typeof document === "undefined" || typeof THREE === "undefined") return null;
    var canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 900; i++) {
      var x = (i * 73) % 128;
      var y = (i * 137) % 128;
      var shade = 90 + ((i * 53) % 140);
      ctx.fillStyle = "rgb(" + shade + "," + shade + "," + shade + ")";
      ctx.fillRect(x, y, 2, 1);
    }
    chenilleFiberTexture = new THREE.CanvasTexture(canvas);
    chenilleFiberTexture.wrapS = THREE.RepeatWrapping;
    chenilleFiberTexture.wrapT = THREE.RepeatWrapping;
    chenilleFiberTexture.repeat.set(3, 4);
    return chenilleFiberTexture;
  }

  // Silky pearlescent waterproof Korean bouquet paper micro-grain bump texture
  var paperGrainTexture = null;
  function createPaperGrainTexture() {
    if (paperGrainTexture) return paperGrainTexture;
    if (typeof document === "undefined" || typeof THREE === "undefined") return null;
    var canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1800; i++) {
      var x = (i * 97) % 256;
      var y = (i * 151) % 256;
      var v = 123 + ((i * 37) % 10);
      ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      ctx.fillRect(x, y, 2, 2);
    }
    paperGrainTexture = new THREE.CanvasTexture(canvas);
    paperGrainTexture.wrapS = THREE.RepeatWrapping;
    paperGrainTexture.wrapT = THREE.RepeatWrapping;
    paperGrainTexture.repeat.set(2, 2);
    return paperGrainTexture;
  }

  // Crinkled white Korean hanji / florist tissue paper bump & tonal texture
  var crinkledTissueTexture = null;
  function createCrinkledTissueTexture() {
    if (crinkledTissueTexture) return crinkledTissueTexture;
    if (typeof document === "undefined" || typeof THREE === "undefined") return null;
    var canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#faf8f6";
    ctx.fillRect(0, 0, 256, 256);

    // Soft overlapping crinkled paper crease facets
    for (var i = 0; i < 65; i++) {
      var x1 = ((i * 73) % 280) - 12;
      var y1 = ((i * 119) % 280) - 12;
      var x2 = x1 + (((i * 41) % 90) - 45);
      var y2 = y1 + (((i * 67) % 90) - 45);
      var x3 = x1 + (((i * 29) % 80) - 40);
      var y3 = y1 + (((i * 53) % 80) - 40);
      var tone = 232 + (i % 22);
      ctx.fillStyle = "rgba(" + tone + "," + (tone - 2) + "," + (tone - 3) + ",0.42)";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
    }
    // Delicate diagonal micro-fold lines
    for (var k = 0; k < 58; k++) {
      var sx = (k * 43) % 256;
      var sy = (k * 89) % 256;
      var ex = sx + (((k * 31) % 70) - 35);
      var ey = sy + (((k * 59) % 70) - 35);
      ctx.strokeStyle = k % 2 === 0 ? "rgba(255,255,255,0.68)" : "rgba(205,194,196,0.34)";
      ctx.lineWidth = k % 3 === 0 ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    crinkledTissueTexture = new THREE.CanvasTexture(canvas);
    crinkledTissueTexture.wrapS = THREE.RepeatWrapping;
    crinkledTissueTexture.wrapT = THREE.RepeatWrapping;
    crinkledTissueTexture.repeat.set(1.5, 1.5);
    return crinkledTissueTexture;
  }

  // Tall watercolor dusty-rose floral & butterfly editorial backer card texture
  function createWatercolorBackerTexture(tintHex) {
    if (typeof document === "undefined" || typeof THREE === "undefined") return null;
    var canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 896;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;

    var base = tintHex ? hexToRgb(tintHex) : { r: 214, g: 158, b: 170 };
    var deep = mixRgb(base, { r: 146, g: 92, b: 106 }, 0.44);
    var light = mixRgb(base, { r: 242, g: 210, b: 218 }, 0.48);
    var warm = mixRgb(base, { r: 186, g: 126, b: 142 }, 0.46);
    var ink = mixRgb(base, { r: 58, g: 34, b: 44 }, 0.86);

    // Rich horizontal watercolor dusty-rose wash (deeper mauve left -> soft luminous rose right)
    var bgGrad = ctx.createLinearGradient(0, 0, 768, 896);
    bgGrad.addColorStop(0, rgbStr(deep));
    bgGrad.addColorStop(0.38, rgbStr(warm));
    bgGrad.addColorStop(0.72, rgbStr(light));
    bgGrad.addColorStop(1, rgbStr(base));
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 768, 896);

    // Layered translucent watercolor clouds
    var washes = [
      { x: 150, y: 240, r: 290, c: deep, a: 0.42 },
      { x: 560, y: 180, r: 260, c: light, a: 0.56 },
      { x: 420, y: 420, r: 290, c: light, a: 0.58 },
      { x: 190, y: 520, r: 250, c: deep, a: 0.36 },
      { x: 610, y: 510, r: 260, c: warm, a: 0.38 },
      { x: 384, y: 740, r: 320, c: light, a: 0.28 }
    ];
    washes.forEach(function (w) {
      var rg = ctx.createRadialGradient(w.x, w.y, 10, w.x, w.y, w.r);
      rg.addColorStop(0, rgbStr(w.c, w.a));
      rg.addColorStop(0.6, rgbStr(w.c, w.a * 0.45));
      rg.addColorStop(1, rgbStr(w.c, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 768, 896);
    });

    // Subtle translucent watercolor floral blooms
    function drawBloom(bx, by, br, col, alpha) {
      for (var p = 0; p < 6; p++) {
        var ang = (p / 6) * Math.PI * 2;
        var px = bx + Math.cos(ang) * br * 0.48;
        var py = by + Math.sin(ang) * br * 0.48;
        ctx.fillStyle = rgbStr(col, alpha);
        ctx.beginPath();
        ctx.ellipse(px, py, br * 0.48, br * 0.34, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = rgbStr(deep, alpha * 0.92);
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    drawBloom(350, 320, 78, light, 0.48);
    drawBloom(265, 395, 64, light, 0.40);
    drawBloom(430, 410, 70, light, 0.42);
    drawBloom(315, 495, 84, light, 0.36);
    drawBloom(485, 310, 54, warm, 0.32);

    // 3 soft faded butterfly silhouettes
    function drawButterfly(x, y, scale, rot, col, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(scale, scale);
      ctx.fillStyle = rgbStr(col, alpha);
      // Left upper/lower wings
      ctx.beginPath();
      ctx.ellipse(-20, -14, 24, 15, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-14, 10, 15, 11, 0.35, 0, Math.PI * 2);
      ctx.fill();
      // Right upper/lower wings
      ctx.beginPath();
      ctx.ellipse(20, -14, 24, 15, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(14, 10, 15, 11, -0.35, 0, Math.PI * 2);
      ctx.fill();
      // Tiny body
      ctx.fillStyle = rgbStr(ink, alpha * 0.9);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.5, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawButterfly(418, 178, 1.12, -0.22, deep, 0.56);
    drawButterfly(225, 378, 0.92, 0.34, deep, 0.52);
    drawButterfly(495, 292, 0.66, -0.38, warm, 0.44);

    // Subtle paper grain speckles
    for (var s = 0; s < 900; s++) {
      var sx = (s * 131) % 768;
      var sy = (s * 223) % 896;
      ctx.fillStyle = s % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(120,85,95,0.05)";
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Tall condensed editorial serif headline: "LUCKY IS TO HAVE YOU"
    ctx.save();
    ctx.fillStyle = rgbStr(ink, 0.96);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.scale(0.84, 1.24);
    ctx.font = "400 62px 'Bodoni MT', 'Didot', Georgia, serif";
    ctx.fillText("LUCKY IS TO HAVE YOU", 768 / (2 * 0.84), 86 / 1.24);
    ctx.restore();

    // Crisp editorial italic subcopy aligned right under headline
    ctx.save();
    ctx.fillStyle = rgbStr(ink, 0.88);
    ctx.textAlign = "right";
    ctx.font = "italic 600 26px Georgia, serif";
    ctx.fillText("All your gentleness", 720, 170);
    ctx.fillText("and kindness", 720, 206);
    ctx.fillText("deserves to be", 720, 242);
    ctx.restore();

    // Delicate inner hairline edge frame
    ctx.strokeStyle = rgbStr(light, 0.42);
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 748, 876);

    var tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    return tex;
  }

  // Shared plush chenille/velvet material helper
  function createChenilleMaterial(colorHex, opts) {
    var o = opts || {};
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: o.roughness !== undefined ? o.roughness : 0.88,
      metalness: o.metalness !== undefined ? o.metalness : 0.02,
      bumpMap: createChenilleFiberTexture(),
      bumpScale: o.bumpScale !== undefined ? o.bumpScale : 0.045,
      side: o.side !== undefined ? o.side : THREE.DoubleSide
    });
  }

  var STEM_PIVOT_ARM = 6.5;

  function applyStemTransform(flower, stem) {
    var stemLen = Number.isFinite(stem.scale) ? Math.max(0.75, Math.min(1.25, stem.scale)) : 1;
    var sizeScale = Number.isFinite(stem.sizeScale) ? Math.max(0.75, Math.min(1.35, stem.sizeScale)) : 1;
    var yOffset = Math.max(-0.85, Math.min(1.55, stem.y || 0));
    var baseAnchorY = (flower && flower.userData && Number.isFinite(flower.userData.baseAnchorY))
      ? flower.userData.baseAnchorY
      : 0;

    var stemX = Number.isFinite(stem.x) ? stem.x : 0;
    var stemZ = Number.isFinite(stem.z) ? stem.z : 0;
    var baseTiltZ = Number.isFinite(stem.tilt) ? stem.tilt : 0;
    var baseRotX = Number.isFinite(stem.rotationX) ? stem.rotationX : 0;
    var spinY = Number.isFinite(stem.rotation) ? stem.rotation : 0;

    var rotZ = Math.max(-0.28, Math.min(0.28, baseTiltZ - Math.atan2(stemX, STEM_PIVOT_ARM)));
    var rotX = Math.max(-0.34, Math.min(0.34, baseRotX + Math.atan2(stemZ, STEM_PIVOT_ARM)));

    flower.position.set(0, baseAnchorY + yOffset, 0);
    var stemParts = flower.userData && flower.userData.stemLengthParts;
    if (stemParts && stemParts.stemMesh && stemParts.stemHeight > 0) {
      var heightDelta = (stemLen - 1) * 2.4;
      var nextStemScaleY = stemParts.baseScaleY + heightDelta / stemParts.stemHeight;
      stemParts.stemMesh.scale.y = nextStemScaleY;
      stemParts.stemMesh.position.y = stemParts.basePositionY +
        stemParts.stemMinY * (stemParts.baseScaleY - nextStemScaleY);
      stemParts.followNodes.forEach(function (part) {
        part.node.position.y = part.baseY + heightDelta;
      });
    }
    if (flower.rotation) {
      flower.rotation.order = "XZY";
      flower.rotation.set(rotX, spinY, rotZ, "XZY");
    }
    flower.scale.setScalar(sizeScale);
    return flower;
  }

  // -------------------------------------------------------------------------
  // Flower Model Registry (Cleared — awaiting new reference-based 3D models)
  // -------------------------------------------------------------------------
  function createEmptyFlowerSlot() {
    return new THREE.Group();
  }

  var flowerBuilders = {};

  // -------------------------------------------------------------------------
  // Photorealistic Korean Rolled-Cone Bouquet Wrap Helpers
  // -------------------------------------------------------------------------

  // 1. True 3D Hollow Archimedean Spiral Rolled Korean Paper Cone with Baked Warm AO
  function createPaperScrollFold(height, rBottom, rTop, material, opts) {
    var o = opts || {};
    var curlSpan = o.curlSpan !== undefined ? o.curlSpan : 5.45; // radians (310°..350° hollow tube)
    var spiralTight = o.spiralTight !== undefined ? o.spiralTight : 0.14; // inward radial tuck per lap
    var zScale = o.zScale !== undefined ? o.zScale : 0.84;
    var slantAmp = o.slantAmp !== undefined ? o.slantAmp : 0.52;
    var slantPhase = o.slantPhase !== undefined ? o.slantPhase : 0.0;
    var thetaOffset = o.thetaOffset !== undefined ? o.thetaOffset : -curlSpan * 0.5;
    var curveX = o.curveX !== undefined ? o.curveX : 0.0;
    var curveZ = o.curveZ !== undefined ? o.curveZ : 0.0;
    var lipFlare = o.lipFlare !== undefined ? o.lipFlare : 0.08;
    var rows = 20;
    var cols = 34;
    var positions = [];
    var uvs = [];
    var colors = [];
    var indices = [];

    for (var r = 0; r <= rows; r++) {
      var u = r / rows; // 0 = pinched waist base, 1 = open angled circular mouth
      var radiusProfile = rBottom + (rTop - rBottom) * Math.pow(u, 0.86) + lipFlare * Math.pow(u, 4.0);
      var bendX = curveX * Math.pow(u, 1.65);
      var bendZ = curveZ * Math.pow(u, 1.55);

      for (var c = 0; c <= cols; c++) {
        var frac = c / cols;
        var theta = thetaOffset + frac * curlSpan;
        // Archimedean spiral inward tuck avoids self-overlap z-fighting at seam
        var spiralScale = 1 - spiralTight * frac * (0.35 + 0.65 * u);
        var rad = radiusProfile * spiralScale;

        var x = Math.sin(theta) * rad + bendX;
        var z = Math.cos(theta) * rad * zScale + bendZ;
        // Oblique diagonal florist cut at top mouth so hollow opening faces viewer cleanly
        var slant = Math.cos(theta - slantPhase) * slantAmp * Math.pow(u, 1.25);
        var y = u * height + slant;

        positions.push(x, y, z);
        uvs.push(frac, u);

        // Baked warm rose-peach Ambient Occlusion (gentle shadow preserving silky peach tone)
        var waistAO = 0.86 + 0.14 * Math.min(1, u / 0.35);
        var seamAO = frac > 0.62 ? 1 - 0.18 * Math.pow((frac - 0.62) / 0.38, 1.35) : 1.0;
        var backAO = 0.91 + 0.09 * Math.max(0, Math.cos(theta));
        var ao = Math.max(0.76, Math.min(1.0, waistAO * seamAO * backAO));
        var cr = ao + (1 - ao) * 0.18;
        var cg = ao;
        var cb = ao * 0.94;
        colors.push(Math.min(1, cr), Math.min(1, cg), Math.min(1, cb));
      }
    }

    for (var ri = 0; ri < rows; ri++) {
      for (var ci = 0; ci < cols; ci++) {
        var a = ri * (cols + 1) + ci;
        var b = a + cols + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    var mesh = new THREE.Mesh(geom, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // 2. Tall Curved Watercolor Backer Card ("LUCKY IS TO HAVE YOU") with unprinted solid BackSide
  function createBouquetBackerSheet(backerMatFront, backerMatRear) {
    var rows = 14;
    var cols = 18;
    var width = 6.1;
    var height = 7.2;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var r = 0; r <= rows; r++) {
      var u = r / rows;
      var wScale = 0.64 + 0.36 * u;
      for (var c = 0; c <= cols; c++) {
        var v = (c / cols) * 2 - 1;
        var x = v * (width * 0.5) * wScale;
        var cornerDip = Math.pow(Math.abs(v), 3.6) * 0.14 * u;
        var y = u * height - cornerDip;
        // Soft concave dish curve matching the real florist card cradling the pocket
        var z = 0.38 * v * v * (0.35 + 0.65 * u) - 0.14 * u;
        positions.push(x, y, z);
        uvs.push((v + 1) * 0.5, u);
      }
    }

    for (var ri = 0; ri < rows; ri++) {
      for (var ci = 0; ci < cols; ci++) {
        var a = ri * (cols + 1) + ci;
        var b = a + cols + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    var sheetGroup = new THREE.Group();
    var frontMesh = new THREE.Mesh(geom, backerMatFront);
    frontMesh.castShadow = true;
    frontMesh.receiveShadow = true;
    sheetGroup.add(frontMesh);
    if (backerMatRear) {
      var rearMesh = new THREE.Mesh(geom, backerMatRear);
      rearMesh.position.z = -0.02;
      rearMesh.receiveShadow = true;
      sheetGroup.add(rearMesh);
    }
    return sheetGroup;
  }

  // 3. Crinkled White Korean Tissue Paper Inner Liner (asymmetrical folded tissue peaks in V-pocket)
  function createTulleRuffleLiner(width, height, material, opts) {
    var o = opts || {};
    var crinkleSeed = o.seed || 0;
    var foldAmp = o.foldAmp !== undefined ? o.foldAmp : 0.36;
    var cupDepth = o.cupDepth !== undefined ? o.cupDepth : 0.42;
    var rows = 16;
    var cols = 22;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var r = 0; r <= rows; r++) {
      var u = r / rows;
      var wScale = 0.28 + 0.72 * Math.pow(u, 0.78);
      for (var c = 0; c <= cols; c++) {
        var v = (c / cols) * 2 - 1;
        var x = v * (width * 0.5) * wScale;
        // Organic hand-crinkled tissue waves
        var wave1 = Math.sin(v * Math.PI * 2.4 + crinkleSeed) * foldAmp * u;
        var wave2 = Math.cos(v * Math.PI * 4.8 + u * 3.1 + crinkleSeed * 1.7) * foldAmp * 0.28 * Math.pow(u, 0.9);
        var cup = (1 - v * v) * -cupDepth * u;
        var peakProfile = (1 - Math.abs(v) * 0.55) + 0.28 * Math.sin(v * 3.5 + crinkleSeed) * u;
        var y = u * height * (0.78 + 0.28 * peakProfile);
        var z = wave1 + wave2 + cup;
        positions.push(x, y, z);
        uvs.push((v + 1) * 0.5, u);
      }
    }

    for (var ri = 0; ri < rows; ri++) {
      for (var ci = 0; ci < cols; ci++) {
        var a = ri * (cols + 1) + ci;
        var b = a + cols + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    var mesh = new THREE.Mesh(geom, material);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return mesh;
  }

  // 4. Sleek Smooth Draped Bell Lower Skirt (broad soft silk folds + front overlap crease, baked AO)
  function createPleatedSkirt(waistRadius, hemRadius, height, material, opts) {
    var o = opts || {};
    var pleats = o.pleats || 3.5;
    var pleatAmp = o.pleatAmp !== undefined ? o.pleatAmp : 0.14;
    var zRatio = o.zRatio !== undefined ? o.zRatio : 0.90;
    var rows = 20;
    var cols = 64;
    var positions = [];
    var uvs = [];
    var colors = [];
    var indices = [];

    for (var r = 0; r <= rows; r++) {
      var u = r / rows; // 0 = pinched ribbon waist, 1 = smooth flared bell hem
      // Slight gentle rounded bell curve matching real Korean paper skirt tension
      var flare = Math.sin(u * Math.PI * 0.54) / Math.sin(Math.PI * 0.54);
      var baseR = waistRadius + (hemRadius - waistRadius) * flare;

      for (var c = 0; c <= cols; c++) {
        var frac = c / cols;
        var theta = frac * Math.PI * 2;
        // Soft broad organic silk undulations (not sharp accordion pleats)
        var softDrape =
          Math.sin(theta * pleats + 0.55) * pleatAmp * flare +
          Math.cos(theta * 2.0 - 0.8) * pleatAmp * 0.55 * flare;
        var tensionPinch = -0.06 * Math.pow(1 - u, 2.2) * Math.sin(theta * 5.0);
        var rad = baseR + softDrape + tensionPinch;
        var hemCurve = Math.cos(theta * 2.0 - 0.5) * 0.08 * Math.pow(u, 1.5);
        var x = Math.sin(theta) * rad;
        var z = Math.cos(theta) * rad * zRatio;
        var y = -u * height + hemCurve;
        positions.push(x, y, z);
        uvs.push(frac, 1 - u);

        // Warm peach AO: slightly shaded right beneath the cinched ribbon waist and near bottom hem
        var topAO = 0.84 + 0.16 * Math.min(1, u / 0.24);
        var sideAO = 0.92 + 0.08 * Math.max(0, Math.cos(theta - 0.20));
        var botAO = 1.0 - 0.06 * Math.pow(u, 2.4);
        var ao = Math.max(0.78, Math.min(1.0, topAO * sideAO * botAO));
        colors.push(Math.min(1, ao + (1 - ao) * 0.16), ao, ao * 0.95);
      }
    }

    for (var ri = 0; ri < rows; ri++) {
      for (var ci = 0; ci < cols; ci++) {
        var a = ri * (cols + 1) + ci;
        var b = a + cols + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    var mesh = new THREE.Mesh(geom, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Front wrap overlap panel giving the sleek skirt a realistic layered paper edge seam
  function createSkirtOverlapPanel(waistRadius, hemRadius, height, material) {
    var rows = 16;
    var cols = 20;
    var positions = [];
    var uvs = [];
    var colors = [];
    var indices = [];

    for (var r = 0; r <= rows; r++) {
      var u = r / rows;
      var flare = Math.sin(u * Math.PI * 0.54) / Math.sin(Math.PI * 0.54);
      var rad = waistRadius + (hemRadius - waistRadius) * flare + 0.06;
      for (var c = 0; c <= cols; c++) {
        var v = c / cols; // sweeps from center-left (-0.55) to right front edge (+0.85)
        var theta = -0.58 + v * (1.18 + 0.28 * flare);
        var x = Math.sin(theta) * rad;
        var z = Math.cos(theta) * rad * 0.90 + 0.03 * Math.sin(v * Math.PI);
        var y = -u * height + (1 - v) * 0.06 * u;
        positions.push(x, y, z);
        uvs.push(v, 1 - u);

        var topAO = 0.82 + 0.18 * Math.min(1, u / 0.25);
        var edgeHighlight = v > 0.82 ? 1.0 : 0.95 + 0.05 * Math.sin(v * Math.PI);
        var ao = Math.min(1.0, topAO * edgeHighlight);
        colors.push(ao, Math.pow(ao, 1.22), Math.pow(ao, 1.18));
      }
    }

    for (var ri = 0; ri < rows; ri++) {
      for (var ci = 0; ci < cols; ci++) {
        var a = ri * (cols + 1) + ci;
        var b = a + cols + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    var mesh = new THREE.Mesh(geom, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // -------------------------------------------------------------------------
  // 3D Wrapping Paper Assembly (Ref: User "LUCKY IS TO HAVE YOU" Photo)
  // -------------------------------------------------------------------------
  function buildWrapping(wrapColorHex, foldColorHex) {
    var group = new THREE.Group();
    var grainTex = createPaperGrainTexture();

    var wrapColor = toHex(wrapColorHex || 0xf2bebd);
    var foldColor = toHex(foldColorHex || 0xdfa09f);

    // Silky matte-pearlescent waterproof Korean paper materials with baked vertex AO
    var paperMatMain = new THREE.MeshStandardMaterial({
      color: wrapColor,
      roughness: 0.38,
      metalness: 0.06,
      vertexColors: true,
      bumpMap: grainTex,
      bumpScale: 0.008,
      side: THREE.DoubleSide
    });

    var paperMatFold = new THREE.MeshStandardMaterial({
      color: foldColor,
      roughness: 0.42,
      metalness: 0.05,
      vertexColors: true,
      bumpMap: grainTex,
      bumpScale: 0.009,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      side: THREE.DoubleSide
    });

    // Editorial Watercolor Backer Card Textures
    var luckyBackerTexture = createWatercolorBackerTexture(wrapColor);

    // Crisp Vintage Newspaper CanvasTexture
    var printCanvas = document.createElement("canvas");
    printCanvas.width = 512;
    printCanvas.height = 512;
    var print = printCanvas.getContext("2d");
    if (print) {
      print.fillStyle = "#e6dcc8";
      print.fillRect(0, 0, 512, 512);
      print.fillStyle = "rgba(52, 42, 34, 0.72)";
      print.font = "bold 20px Georgia";
      for (var line = 0; line < 17; line++) {
        print.fillText(line % 3 === 0 ? "THE DAILY FLOWER  ✿" : "LOVE  •  GARDEN  •  BOTANICAL", 14, 30 + line * 29);
        print.fillRect(14, 37 + line * 29, 270 + (line % 4) * 42, 1.5);
      }
    }
    var newspaperTexture = new THREE.CanvasTexture(printCanvas);
    newspaperTexture.wrapS = THREE.RepeatWrapping;
    newspaperTexture.wrapT = THREE.RepeatWrapping;

    var backerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: luckyBackerTexture,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.FrontSide
    });

    // Solid unprinted rear backing so text never mirrors backwards in Back view
    var backerRearMat = new THREE.MeshStandardMaterial({
      color: 0xeaccd0,
      roughness: 0.84,
      metalness: 0.0,
      side: THREE.BackSide
    });

    // Soft gauzy crinkled white Korean tissue liner material
    var tissueTex = createCrinkledTissueTexture();
    var tissueMat = new THREE.MeshStandardMaterial({
      color: 0xfffdfb,
      map: tissueTex,
      bumpMap: tissueTex,
      bumpScale: 0.018,
      emissive: 0xfffaf6,
      emissiveIntensity: 0.16,
      roughness: 0.90,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    });

    // 1. Tall Watercolor Dusty-Rose Backer Card ("LUCKY IS TO HAVE YOU")
    var backerSheet = createBouquetBackerSheet(backerMat, backerRearMat);
    backerSheet.position.set(0, 1.45, -1.72);
    backerSheet.rotation.x = -0.10;
    group.add(backerSheet);

    // 2. 10 Hollow Archimedean Spiral Rolled Korean Paper Cones (full overlapping rolls — zero lip notch!)
    // Back Tall Outer Cones (L1, R1) flanking left & right edges of backer card
    var coneBackL1 = createPaperScrollFold(8.7, 0.26, 0.94, paperMatMain, {
      curlSpan: 6.38, spiralTight: 0.12, slantAmp: 0.50, slantPhase: 3.0, thetaOffset: 0.0, curveX: -0.24, curveZ: -0.16
    });
    coneBackL1.position.set(-0.76, -0.92, -1.62);
    coneBackL1.rotation.set(-0.06, 0.26, 0.46);
    group.add(coneBackL1);

    var coneBackR1 = createPaperScrollFold(8.7, 0.26, 0.94, paperMatMain, {
      curlSpan: 6.38, spiralTight: 0.12, slantAmp: 0.50, slantPhase: 3.0, thetaOffset: 0.0, curveX: 0.24, curveZ: -0.16
    });
    coneBackR1.position.set(0.76, -0.92, -1.66);
    coneBackR1.rotation.set(-0.06, -0.26, -0.46);
    group.add(coneBackR1);

    // Mid-Outer Cones (L2, R2) fanning wider left & right with crisp hollow mouths
    var coneMidOutL2 = createPaperScrollFold(7.4, 0.28, 1.04, paperMatFold, {
      curlSpan: 6.35, spiralTight: 0.13, slantAmp: 0.52, slantPhase: 3.1, thetaOffset: -0.2, curveX: -0.32, curveZ: 0.14
    });
    coneMidOutL2.position.set(-0.90, -0.95, -1.04);
    coneMidOutL2.rotation.set(0.14, 0.38, 0.78);
    group.add(coneMidOutL2);

    var coneMidOutR2 = createPaperScrollFold(7.4, 0.28, 1.04, paperMatFold, {
      curlSpan: 6.35, spiralTight: 0.13, slantAmp: 0.52, slantPhase: 3.1, thetaOffset: 0.2, curveX: 0.32, curveZ: 0.14
    });
    coneMidOutR2.position.set(0.90, -0.95, -1.06);
    coneMidOutR2.rotation.set(0.14, -0.38, -0.78);
    group.add(coneMidOutR2);

    // Mid-Front Open-Mouth Cones (L3, R3) looking straight into curved rosy spiral cavities
    var coneMidFrontL3 = createPaperScrollFold(6.4, 0.32, 1.18, paperMatMain, {
      curlSpan: 6.28, spiralTight: 0.14, slantAmp: 0.58, slantPhase: 3.1, thetaOffset: 0.0, curveX: -0.20, curveZ: 0.28
    });
    coneMidFrontL3.position.set(-0.80, -0.96, -0.32);
    coneMidFrontL3.rotation.set(0.24, 0.30, 0.58);
    group.add(coneMidFrontL3);

    var coneMidFrontR3 = createPaperScrollFold(6.4, 0.32, 1.18, paperMatMain, {
      curlSpan: 6.28, spiralTight: 0.14, slantAmp: 0.58, slantPhase: 3.1, thetaOffset: 0.0, curveX: 0.20, curveZ: 0.28
    });
    coneMidFrontR3.position.set(0.80, -0.96, -0.34);
    coneMidFrontR3.rotation.set(0.24, -0.30, -0.58);
    group.add(coneMidFrontR3);

    // Inner Pocket Cones (L4, R4) cupping sides beneath the crinkled white tissue paper
    var coneInnerL4 = createPaperScrollFold(5.4, 0.34, 1.08, paperMatFold, {
      curlSpan: 6.25, spiralTight: 0.14, slantAmp: 0.48, slantPhase: 3.0, thetaOffset: 0.0, curveX: -0.10, curveZ: 0.16
    });
    coneInnerL4.position.set(-0.56, -0.90, -0.76);
    coneInnerL4.rotation.set(0.18, 0.18, 0.34);
    group.add(coneInnerL4);

    var coneInnerR4 = createPaperScrollFold(5.4, 0.34, 1.08, paperMatFold, {
      curlSpan: 6.25, spiralTight: 0.14, slantAmp: 0.48, slantPhase: 3.0, thetaOffset: 0.0, curveX: 0.10, curveZ: 0.16
    });
    coneInnerR4.position.set(0.56, -0.90, -0.78);
    coneInnerR4.rotation.set(0.18, -0.18, -0.34);
    group.add(coneInnerR4);

    // Hero Crossing Front Collar Cones (wider, fuller crossing V-collar hugging the waist)
    var coneFrontR = createPaperScrollFold(5.9, 0.40, 1.38, paperMatMain, {
      curlSpan: 6.38, spiralTight: 0.15, slantAmp: 0.62, slantPhase: 3.1, thetaOffset: 0.0, curveX: 0.24, curveZ: 0.30, lipFlare: 0.12
    });
    coneFrontR.position.set(-0.24, -1.04, 0.52);
    coneFrontR.rotation.set(0.24, -0.22, -0.60);
    group.add(coneFrontR);

    var coneFrontL = createPaperScrollFold(5.7, 0.40, 1.32, paperMatFold, {
      curlSpan: 6.35, spiralTight: 0.15, slantAmp: 0.58, slantPhase: 3.1, thetaOffset: 0.0, curveX: -0.26, curveZ: 0.34, lipFlare: 0.12
    });
    coneFrontL.position.set(0.22, -1.04, 0.72);
    coneFrontL.rotation.set(0.22, 0.20, 0.54);
    group.add(coneFrontL);

    // 3. Soft Gauzy Crinkled White Korean Tissue Paper Peaks (3 asymmetrical soft sheets nestled inside V-pocket)
    var tissueLeft = createTulleRuffleLiner(2.95, 3.65, tissueMat, { seed: 0.4, foldAmp: 0.20, cupDepth: 0.28 });
    tissueLeft.position.set(-0.92, 0.52, -1.06);
    tissueLeft.rotation.set(0.18, 0.22, 0.24);
    group.add(tissueLeft);

    var tissueCenter = createTulleRuffleLiner(3.25, 3.85, tissueMat, { seed: 2.1, foldAmp: 0.18, cupDepth: 0.32 });
    tissueCenter.position.set(0.08, 0.44, -1.16);
    tissueCenter.rotation.set(0.14, -0.10, -0.06);
    group.add(tissueCenter);

    var tissueRight = createTulleRuffleLiner(2.75, 3.35, tissueMat, { seed: 3.9, foldAmp: 0.19, cupDepth: 0.26 });
    tissueRight.position.set(1.06, 0.58, -1.02);
    tissueRight.rotation.set(0.20, -0.26, -0.28);
    group.add(tissueRight);

    // 4. Sleek Smooth Draped Bell Lower Skirt + Realistic Front Wrap Overlap Panel
    var skirt = createPleatedSkirt(1.26, 2.66, 3.92, paperMatMain, { pleats: 3.5, pleatAmp: 0.14, zRatio: 0.90 });
    skirt.position.set(0, -0.82, 0.0);
    group.add(skirt);

    var skirtOverlap = createSkirtOverlapPanel(1.27, 2.67, 3.88, paperMatFold);
    skirtOverlap.position.set(0, -0.82, 0.0);
    group.add(skirtOverlap);

    // 5. Soft Studio Floor Contact Shadow + Real-Time ShadowMaterial Floor Receiver
    var shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    var sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      var radGrad = sCtx.createRadialGradient(128, 128, 22, 128, 128, 120);
      radGrad.addColorStop(0, "rgba(52, 30, 38, 0.32)");
      radGrad.addColorStop(0.50, "rgba(52, 30, 38, 0.13)");
      radGrad.addColorStop(1, "rgba(52, 30, 38, 0)");
      sCtx.fillStyle = radGrad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    var shadowTex = new THREE.CanvasTexture(shadowCanvas);
    var bouquetShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(7.8, 7.8),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    bouquetShadow.rotation.x = -Math.PI / 2;
    bouquetShadow.position.set(0, -4.82, 0.04);
    group.add(bouquetShadow);

    var shadowFloor = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 36),
      new THREE.ShadowMaterial({ opacity: 0.08 })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.set(0, -4.80, 0.04);
    shadowFloor.receiveShadow = true;
    group.add(shadowFloor);

    group.userData = {
      paperMatMain: paperMatMain,
      paperMatFold: paperMatFold,
      backerMat: backerMat,
      backerRearMat: backerRearMat,
      luckyBackerTexture: luckyBackerTexture,
      newspaperTexture: newspaperTexture
    };

    return group;
  }

  // -------------------------------------------------------------------------
  // Wired Sheer Organza Double Bow + S-Curled Tails + 3-Strand Pearl Chain
  // -------------------------------------------------------------------------
  function skirtFrontZInRibbonSpace(u, clearance) {
    // Exact outer surface envelope of the smooth bell skirt in ribbonGroup local space
    var flare = Math.sin(u * Math.PI * 0.54) / Math.sin(Math.PI * 0.54);
    var rad = 1.26 + (2.66 - 1.26) * flare;
    return -2.35 + rad * 0.90 + (clearance !== undefined ? clearance : 0.18);
  }

  function createRibbonBowLoop(length, maxWidth, loopHeight, material, sideSign, opts) {
    var o = opts || {};
    var yTilt = o.yTilt !== undefined ? o.yTilt : 0.0;
    var droop = o.droop !== undefined ? o.droop : 0.0;
    var rows = 28;
    var cols = 10;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var r = 0; r <= rows; r++) {
      var t = r / rows; // 0 -> 1 around full loop from knot back to knot
      var a = t * Math.PI * 2;
      var loopR = Math.sin(t * Math.PI);
      var cx = sideSign * (length * 0.52 * (1 - Math.cos(a)) * (0.76 + 0.24 * loopR));
      var cy = Math.sin(a) * loopHeight * (0.72 + 0.28 * loopR) - droop * Math.pow(loopR, 1.4) + yTilt * Math.abs(cx);
      var cz = Math.sin(t * Math.PI) * 0.52 + (t < 0.5 ? 0.16 : -0.10) * loopR;

      var halfW = maxWidth * 0.5 * (0.24 + 0.76 * Math.pow(loopR, 0.52));

      for (var c = 0; c <= cols; c++) {
        var v = (c / cols) * 2 - 1;
        var cup = (1 - v * v) * 0.09 * loopR;
        var x = cx;
        var y = cy + v * halfW * 0.44;
        var z = cz + v * halfW * 0.90 + cup;
        positions.push(x, y, z);
        uvs.push(t, (v + 1) * 0.5);
      }
    }

    for (var ri = 0; ri < rows; ri++) {
      for (var ci = 0; ci < cols; ci++) {
        var idxA = ri * (cols + 1) + ci;
        var idxB = idxA + cols + 1;
        var idxD = idxA + 1;
        var idxNext = idxB + 1;
        indices.push(idxA, idxD, idxB, idxD, idxNext, idxB);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return new THREE.Mesh(geom, material);
  }

  function createCurvedRibbonTail(length, width, material, opts) {
    var o = opts || {};
    var sideSign = o.sideSign !== undefined ? o.sideSign : 1;
    var flareX = o.flareX !== undefined ? o.flareX : 2.15;
    var curlIn = o.curlIn !== undefined ? o.curlIn : 1.05; // sweeps wide then curls gracefully inward near hem
    var clearance = o.clearance !== undefined ? o.clearance : 0.24;
    var twistAmp = o.twistAmp !== undefined ? o.twistAmp : 0.52;
    var waveZ = o.waveZ !== undefined ? o.waveZ : 0.22;
    var isSatin = !!o.isSatin;
    var rows = 30;
    var cols = 8;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var r = 0; r <= rows; r++) {
      var u = r / rows; // 0 = bow knot, 1 = bottom curled tip
      var skirtU = Math.min(1, u * (length / 3.92));
      var w = width * (0.58 + 0.42 * Math.pow(u, 0.35));

      var cx;
      if (curlIn > 0) {
        // Signature coiled S-curve: sweeps outward past mid-skirt then curls gracefully back inward
        cx = sideSign * (flareX * Math.sin(u * Math.PI * 0.78) - curlIn * Math.pow(Math.max(0, u - 0.52) / 0.48, 1.55));
      } else {
        cx = sideSign * flareX * Math.pow(u, 0.88);
      }

      var cy = -u * length;
      var cz = skirtFrontZInRibbonSpace(skirtU, clearance) + waveZ * Math.sin(u * Math.PI * 1.45);
      var twist = sideSign * twistAmp * Math.sin(u * Math.PI * 1.25);

      for (var c = 0; c <= cols; c++) {
        var v = (c / cols) * 2 - 1;
        var dx = v * w * 0.5 * Math.cos(twist);
        var dz = v * w * 0.5 * Math.sin(twist);
        var vNotch = isSatin && u > 0.90 ? (1 - Math.abs(v)) * 0.22 * ((u - 0.90) / 0.10) : 0;
        positions.push(cx + dx, cy + vNotch, cz + dz);
        uvs.push(u, (v + 1) * 0.5);
      }
    }

    for (var ri = 0; ri < rows; ri++) {
      for (var ci = 0; ci < cols; ci++) {
        var a = ri * (cols + 1) + ci;
        var b = a + cols + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return new THREE.Mesh(geom, material);
  }

  // 3-Strand Vertical Cascading Luminous White Pearl Chain from Center Bow Knot
  function createCascadingPearlStrands() {
    var pearlGroup = new THREE.Group();
    var pearlMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf9,
      roughness: 0.14,
      metalness: 0.18
    });
    var pearlGeom = new THREE.SphereGeometry(0.080, 10, 8);

    // 1. Delicate shorter upper pearl loop (~45% down skirt)
    var loopCount = 14;
    for (var i = 0; i <= loopCount; i++) {
      var t = i / loopCount;
      var ang = t * Math.PI;
      var uSkirt = Math.min(1, (Math.sin(ang) * 1.82) / 3.92);
      var pm = new THREE.Mesh(pearlGeom, pearlMat);
      pm.position.set(
        -0.14 + Math.cos(ang) * 0.24 - Math.sin(ang) * 0.08,
        -0.14 - Math.sin(ang) * 1.82,
        skirtFrontZInRibbonSpace(uSkirt, 0.26)
      );
      pm.castShadow = true;
      pearlGroup.add(pm);
    }

    // 2. Medium vertical cascading strand (~78% down skirt)
    var midCount = 18;
    for (var m = 0; m < midCount; m++) {
      var fm = m / (midCount - 1);
      var lenM = 3.12;
      var ym = -0.14 - fm * lenM;
      var uM = Math.min(1, (fm * lenM) / 3.92);
      var pmM = new THREE.Mesh(pearlGeom, pearlMat);
      pmM.position.set(
        0.04 + Math.sin(fm * Math.PI * 1.5) * 0.08,
        ym,
        skirtFrontZInRibbonSpace(uM, 0.28)
      );
      pmM.castShadow = true;
      pearlGroup.add(pmM);
    }

    // 3. Hero long trailing pearl strand curving gracefully past the bottom hem of the skirt
    var longCount = 26;
    for (var l = 0; l < longCount; l++) {
      var fl = l / (longCount - 1);
      var lenL = 4.48;
      var yl = -0.14 - fl * lenL;
      var uL = Math.min(1, (fl * lenL) / 3.92);
      var extraOut = fl > 0.85 ? (fl - 0.85) * 0.45 : 0;
      var pmL = new THREE.Mesh(pearlGeom, pearlMat);
      pmL.position.set(
        0.16 - Math.pow(fl, 1.35) * 0.28 + Math.sin(fl * Math.PI * 2.1) * 0.07,
        yl,
        skirtFrontZInRibbonSpace(uL, 0.30) + extraOut
      );
      pmL.castShadow = true;
      pearlGroup.add(pmL);
    }

    return pearlGroup;
  }

  function buildRibbon(ribbonColorHex) {
    var group = new THREE.Group();
    group.position.set(0, -0.85, 2.35);

    var col = toHex(ribbonColorHex || 0xd4a373);
    var ribbonMat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.34,
      metalness: 0.10,
      side: THREE.DoubleSide
    });

    // Wired sheer Korean organza texture: gossamer transparent center + crisp gleaming white wired satin edges
    var orgCanvas = document.createElement("canvas");
    orgCanvas.width = 128;
    orgCanvas.height = 128;
    var oCtx = orgCanvas.getContext("2d");
    if (oCtx) {
      oCtx.clearRect(0, 0, 128, 128);
      // Translucent wispy sheer center
      oCtx.fillStyle = "rgba(255, 255, 255, 0.24)";
      oCtx.fillRect(0, 0, 128, 128);
      // Crisp luminous wired satin selvedge borders on top & bottom edges (along ribbon V axis)
      oCtx.fillStyle = "rgba(255, 255, 255, 0.96)";
      oCtx.fillRect(0, 0, 128, 11);
      oCtx.fillRect(0, 117, 128, 11);
      // Subtle translucent edge feathering
      var topGrad = oCtx.createLinearGradient(0, 11, 0, 24);
      topGrad.addColorStop(0, "rgba(255,255,255,0.52)");
      topGrad.addColorStop(1, "rgba(255,255,255,0)");
      oCtx.fillStyle = topGrad;
      oCtx.fillRect(0, 11, 128, 13);

      var botGrad = oCtx.createLinearGradient(0, 117, 0, 104);
      botGrad.addColorStop(0, "rgba(255,255,255,0.52)");
      botGrad.addColorStop(1, "rgba(255,255,255,0)");
      oCtx.fillStyle = botGrad;
      oCtx.fillRect(0, 104, 128, 13);
    }
    var organzaTex = new THREE.CanvasTexture(orgCanvas);
    var organzaBowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: organzaTex,
      roughness: 0.24,
      metalness: 0.08,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    // Narrow opaque satin bottom tails texture with subtle woven "JUST FOR YOU" detail
    var satinTailMat = new THREE.MeshStandardMaterial({
      color: 0xfbf8f5,
      roughness: 0.34,
      metalness: 0.08,
      side: THREE.DoubleSide
    });

    // Cinched waist ribbon band hugging the bouquet neck cleanly
    var waistGeom = new THREE.CylinderGeometry(1.33, 1.29, 0.38, 36, 1, true);
    var waistBand = new THREE.Mesh(waistGeom, ribbonMat);
    waistBand.position.set(0, 0.04, -2.35);
    waistBand.scale.z = 0.92;
    group.add(waistBand);

    var waistOrganzaBand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.32, 0.44, 36, 1, true),
      organzaBowMat
    );
    waistOrganzaBand.position.set(0, 0.04, -2.35);
    waistOrganzaBand.scale.z = 0.93;
    group.add(waistOrganzaBand);

    // Pinched center bow knot sitting flush against front waist
    var knotZ = skirtFrontZInRibbonSpace(0, 0.14);
    var knotGeom = new THREE.SphereGeometry(0.32, 16, 12);
    knotGeom.scale(1.24, 0.88, 0.72);
    var knot = new THREE.Mesh(knotGeom, ribbonMat);
    knot.position.set(0, 0.04, knotZ);
    group.add(knot);

    var knotOverlay = new THREE.Mesh(knotGeom, organzaBowMat);
    knotOverlay.scale.set(1.08, 1.08, 1.06);
    knotOverlay.position.set(0, 0.04, knotZ + 0.04);
    group.add(knotOverlay);

    // 2 Subtle inner color-tinted satin loops (reflects user's selected ribbon color!)
    var satinLoopL = createRibbonBowLoop(1.62, 0.48, 0.62, ribbonMat, -1, { yTilt: 0.04, droop: 0.14 });
    satinLoopL.position.set(-0.08, 0.04, knotZ - 0.08);
    satinLoopL.rotation.set(-0.06, -0.22, 0.12);
    group.add(satinLoopL);

    var satinLoopR = createRibbonBowLoop(1.62, 0.48, 0.62, ribbonMat, 1, { yTilt: 0.04, droop: 0.14 });
    satinLoopR.position.set(0.08, 0.04, knotZ - 0.08);
    satinLoopR.rotation.set(-0.06, 0.22, -0.12);
    group.add(satinLoopR);

    // 4 Wide Airy Wired Sheer Organza Loops (2 upper + 2 wide lower drooping loops)
    var orgUpperL = createRibbonBowLoop(2.38, 0.78, 0.86, organzaBowMat, -1, { yTilt: 0.08, droop: 0.06 });
    orgUpperL.position.set(-0.10, 0.14, knotZ - 0.10);
    orgUpperL.rotation.set(-0.10, -0.20, 0.26);
    group.add(orgUpperL);

    var orgUpperR = createRibbonBowLoop(2.38, 0.78, 0.86, organzaBowMat, 1, { yTilt: 0.08, droop: 0.06 });
    orgUpperR.position.set(0.10, 0.14, knotZ - 0.10);
    orgUpperR.rotation.set(-0.10, 0.20, -0.26);
    group.add(orgUpperR);

    var orgLowerL = createRibbonBowLoop(2.72, 0.88, 0.92, organzaBowMat, -1, { yTilt: -0.12, droop: 0.34 });
    orgLowerL.position.set(-0.12, -0.06, knotZ - 0.06);
    orgLowerL.rotation.set(0.08, -0.28, -0.26);
    group.add(orgLowerL);

    var orgLowerR = createRibbonBowLoop(2.72, 0.88, 0.92, organzaBowMat, 1, { yTilt: -0.12, droop: 0.34 });
    orgLowerR.position.set(0.12, -0.06, knotZ - 0.06);
    orgLowerR.rotation.set(0.08, 0.28, 0.26);
    group.add(orgLowerR);

    // 2 Dramatic Wide Sweeping S-Curled Wired Organza Ribbon Tails hugging the bell skirt sides
    var organzaTailL = createCurvedRibbonTail(3.68, 0.72, organzaBowMat, {
      sideSign: -1, flareX: 2.28, curlIn: 1.18, clearance: 0.26, twistAmp: 0.62, waveZ: 0.26
    });
    organzaTailL.position.set(-0.14, -0.02, 0);
    group.add(organzaTailL);

    var organzaTailR = createCurvedRibbonTail(3.76, 0.72, organzaBowMat, {
      sideSign: 1, flareX: 2.34, curlIn: 1.24, clearance: 0.28, twistAmp: 0.64, waveZ: 0.26
    });
    organzaTailR.position.set(0.14, -0.02, 0);
    group.add(organzaTailR);

    // 2 Narrow Satin Bottom Ribbon Ends (BOTH bound to ribbonMat so color changes apply symmetrically!)
    var satinTailL = createCurvedRibbonTail(4.36, 0.24, ribbonMat, {
      sideSign: -1, flareX: 1.08, curlIn: 0, clearance: 0.15, twistAmp: 0.18, waveZ: 0.08, isSatin: true
    });
    satinTailL.position.set(-0.10, -0.04, 0);
    group.add(satinTailL);

    var satinTailR = createCurvedRibbonTail(4.28, 0.24, ribbonMat, {
      sideSign: 1, flareX: 1.88, curlIn: 0, clearance: 0.16, twistAmp: 0.22, waveZ: 0.09, isSatin: true
    });
    satinTailR.position.set(0.10, -0.04, 0);
    group.add(satinTailR);

    // 3-Strand Cascading Luminous White Pearl Chain from center bow knot
    group.add(createCascadingPearlStrands());

    // Woven rose-cream satin "JUST FOR YOU" streamer tag tucked gracefully beside bow (clears center pearls!)
    var labelCanvas = document.createElement("canvas");
    labelCanvas.width = 512;
    labelCanvas.height = 128;
    var labelContext = labelCanvas.getContext("2d");
    if (labelContext) {
      labelContext.fillStyle = "#fbf3f2";
      labelContext.fillRect(0, 0, 512, 128);
      labelContext.strokeStyle = "#c9a0a8";
      labelContext.lineWidth = 4;
      labelContext.strokeRect(6, 6, 500, 116);
      labelContext.fillStyle = "#5c3f44";
      labelContext.font = "italic bold 48px Georgia";
      labelContext.textAlign = "center";
      labelContext.fillText("JUST FOR YOU", 256, 80);
    }
    var labelTexture = new THREE.CanvasTexture(labelCanvas);
    var label = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.28),
      new THREE.MeshStandardMaterial({ map: labelTexture, transparent: true, opacity: 0.88, roughness: 0.68, side: THREE.DoubleSide })
    );
    label.position.set(-1.12, -1.16, skirtFrontZInRibbonSpace(0.30, 0.12));
    label.rotation.set(-0.20, -0.34, -0.42);
    group.add(label);

    group.userData = {
      ribbonMat: ribbonMat
    };

    return group;
  }

  // -------------------------------------------------------------------------
  // 3D Greeting Card with CanvasTexture & Pin (offset cleanly outside right cone fan)
  // -------------------------------------------------------------------------
  function buildGreetingCard(initialMessage) {
    var group = new THREE.Group();
    group.position.set(2.65, 2.5, 3.45);
    group.rotation.set(-0.08, 0.20, 0.05);

    var canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 360;
    var ctx = canvas.getContext("2d");

    var texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;

    function renderCardCanvas(msg) {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = "#f2bebd";
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

      ctx.strokeStyle = "#eadde2";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);
      ctx.setLineDash([]);

      ctx.fillStyle = "#725d65";
      ctx.font = "bold 24px 'Segoe UI', Tahoma, sans-serif";
      ctx.fillText("💌 To: คนสำคัญ ✨", 38, 68);

      ctx.fillStyle = "#2b2d42";
      ctx.font = "bold 26px 'Segoe UI', Tahoma, sans-serif";
      var text = msg || "สุขสันต์วันพิเศษ มีความสุขมากๆ น้า 💐";

      var maxWidth = 436;
      var lineHeight = 36;
      var tokens = [];
      if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
        var segmenter = new Intl.Segmenter("th", { granularity: "word" });
        var segs = segmenter.segment(text);
        Array.from(segs).forEach(function (item) {
          if (item && item.segment) tokens.push(item.segment);
        });
      } else {
        tokens = Array.from(text);
      }

      var lines = [];
      var line = "";
      for (var n = 0; n < tokens.length; n++) {
        var tok = tokens[n];
        if (ctx.measureText(tok).width > maxWidth) {
          var chars = Array.from(tok);
          for (var c = 0; c < chars.length; c++) {
            var testCharLine = line + chars[c];
            if (ctx.measureText(testCharLine).width > maxWidth && line) {
              lines.push(line);
              line = chars[c];
            } else {
              line = testCharLine;
            }
          }
          continue;
        }
        var testLine = line + tok;
        if (ctx.measureText(testLine).width > maxWidth && line) {
          lines.push(line);
          line = tok.trimStart ? tok.trimStart() : tok;
        } else {
          line = testLine;
        }
      }
      if (line) lines.push(line);

      var y = lines.length >= 3 ? 124 : 135;
      lines.slice(0, 4).forEach(function (ln, idx) {
        ctx.fillText(ln, 38, y + idx * lineHeight);
      });

      ctx.fillStyle = "#a88190";
      ctx.font = "bold 20px 'Segoe UI', Tahoma, sans-serif";
      ctx.fillText("From: LoVe Gift 🌸", 270, 315);

      texture.needsUpdate = true;
    }

    renderCardCanvas(initialMessage);

    var cardGeom = new THREE.PlaneGeometry(2.75, 1.92);
    var cardMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.65,
      metalness: 0.04,
      side: THREE.FrontSide
    });
    var cardHolder = new THREE.Group();
    cardHolder.position.set(-0.35, 1.15, -0.65);
    cardHolder.scale.setScalar(0.76);

    var cardFront = new THREE.Mesh(cardGeom, cardMat);
    cardFront.castShadow = true;
    cardHolder.add(cardFront);

    var cardBack = new THREE.Mesh(
      cardGeom,
      new THREE.MeshStandardMaterial({ color: 0xfdf8f4, roughness: 0.78, side: THREE.BackSide })
    );
    cardBack.position.z = -0.02;
    cardHolder.add(cardBack);

    var pinGeom = new THREE.SphereGeometry(0.16, 12, 10);
    var pinMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.85
    });
    var pin = new THREE.Mesh(pinGeom, pinMat);
    pin.position.set(0, 0.86, 0.06);
    cardHolder.add(pin);

    group.add(cardHolder);

    group.userData = {
      updateMessage: function (newMsg) {
        renderCardCanvas(newMsg);
      }
    };

    return group;
  }

  // -------------------------------------------------------------------------
  // Main Bouquet3D Visualizer Controller
  // -------------------------------------------------------------------------
  function Visualizer(container, options) {
    this.container = container;
    this.options = options || {};
    this.isSupported = isSupported();

    if (!this.isSupported) {
      console.warn("[LoVe Gift 3D] WebGL or Three.js is not available. Using SVG fallback.");
      throw new Error("Three.js or WebGL not available");
    }

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.bouquetGroup = null;
    this.stemsGroup = null;
    this.wrapGroup = null;
    this.ribbonGroup = null;
    this.cardGroup = null;

    this.isDragging = false;
    this.prevPointerX = 0;
    this.prevPointerY = 0;
    this.targetRotY = 0;
    this.targetRotX = 0;
    this.currentRotY = 0;
    this.currentRotX = 0;
    this.time = 0;
    this.animationFrameId = null;

    this.prefersReducedMotion = false;
    if (typeof window !== "undefined" && window.matchMedia) {
      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.prefersReducedMotion = mq.matches;
      var self = this;
      if (mq.addEventListener) {
        mq.addEventListener("change", function (e) {
          self.prefersReducedMotion = e.matches;
        });
      }
    }

    this.init();
  }

  Visualizer.prototype.init = function () {
    var width = this.container.clientWidth || 340;
    var height = this.container.clientHeight || 380;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.camera.position.set(0, 3.6, 31.5);
    this.camera.lookAt(0, 1.8, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2));
    this.renderer.outputEncoding = THREE.sRGBEncoding || 3001;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (typeof THREE.ACESFilmicToneMapping !== "undefined") {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.02;
    }

    var canvas = this.renderer.domElement;
    canvas.className = "bouquet-3d-canvas";
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("tabindex", "0");
    canvas.setAttribute(
      "aria-label",
      "โมเดลช่อดอกไม้ 3 มิติ ใช้ปุ่มลูกศรซ้ายขวาเพื่อหมุนช่อ ลูกศรขึ้นลงเพื่อปรับมุมมอง และปุ่ม Home เพื่อรีเซ็ตหน้าตรง"
    );
    this.container.appendChild(canvas);

    // Real PBR softbox studio environment map for silky Korean paper & pearl reflections
    this.studioEnv = createStudioEnvironment(this.renderer);
    if (this.studioEnv) {
      this.scene.environment = this.studioEnv;
    }

    this.bouquetGroup = new THREE.Group();
    this.bouquetGroup.position.set(0, -1.2, 0);
    this.scene.add(this.bouquetGroup);

    // Primary true 360° Blender 5.3 sculpted empty bouquet (.glb + PMREM studio lighting)
    this.glbBouquet = loadBlenderBouquetModel(this);
    this.bouquetGroup.add(this.glbBouquet.group);

    // Balanced boutique studio lighting (paired with dark-walled PMREM softbox reflections for rich color!)
    var hemiLight = new THREE.HemisphereLight(0xfff6f2, 0xb88d8a, 0.28);
    this.scene.add(hemiLight);

    var keyLight = new THREE.DirectionalLight(0xfffaf6, 0.92);
    keyLight.position.set(6, 18, 15);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 45;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 11;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0012;
    keyLight.shadow.normalBias = 0.08;
    keyLight.shadow.radius = 3;
    this.scene.add(keyLight);

    var fillLight = new THREE.PointLight(0xffebe4, 0.24, 42);
    fillLight.position.set(-11, 7, 13);
    this.scene.add(fillLight);

    var rimLight = new THREE.DirectionalLight(0xffe0da, 0.28);
    rimLight.position.set(-8, 11, -11);
    this.scene.add(rimLight);

    // Layered studio photo fallback (deferred unless Blender .glb fails to load — zero refresh flash!)
    this.studioGroup = buildStudioPhotoWrap(this, { deferLoad: true });
    this.studioGroup.backHolder.visible = false;
    this.studioGroup.frontHolder.visible = false;
    this.bouquetGroup.add(this.studioGroup.backHolder);

    this.stemsGroup = new THREE.Group();
    this.bouquetGroup.add(this.stemsGroup);

    this.bouquetGroup.add(this.studioGroup.frontHolder);

    // Procedural 3D fallback wrap, ribbon & greeting card are constructed lazily only when needed
    this.wrapGroup = null;
    this.ribbonGroup = null;
    this.cardGroup = null;
    this.lastCardMessage = null;

    this.lastPackagingArgs = null;
    this.lastUpdateArgs = null;
    this.modelStates = Object.create(null);

    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };
    this.onStemSelect = null;
    this.onEmptyClick = null;

    this.bindEvents();

    this.animate = this.animate.bind(this);
    this.inView = typeof IntersectionObserver === "undefined";
    this.syncAnimation = () => {
      if (document.hidden || !this.inView) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      } else if (this.animationFrameId === null) {
        this.animationFrameId = requestAnimationFrame(this.animate);
      }
    };
    document.addEventListener("visibilitychange", this.syncAnimation);
    if (!this.inView) {
      this.viewObserver = new IntersectionObserver(entries => {
        this.inView = entries[entries.length - 1].isIntersecting;
        this.syncAnimation();
      });
      this.viewObserver.observe(this.container);
    }
    this.syncAnimation();
  };

  Visualizer.prototype.bindEvents = function () {
    var self = this;
    var canvas = this.renderer.domElement;

    canvas.addEventListener("pointerdown", function (e) {
      self.isDragging = true;
      self.prevPointerX = e.clientX;
      self.prevPointerY = e.clientY;
      self.pointerDownPos = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = "grabbing";
      if (canvas.setPointerCapture) {
        canvas.setPointerCapture(e.pointerId);
      }
      var hint = document.getElementById("drag-hint-pill");
      if (hint) hint.classList.add("is-faded");
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!self.isDragging) return;
      var dx = e.clientX - self.prevPointerX;
      var dy = e.clientY - self.prevPointerY;
      self.prevPointerX = e.clientX;
      self.prevPointerY = e.clientY;

      self.targetRotY += dx * 0.009;
      self.targetRotX += dy * 0.007;
      var usingStudioFlat = self.studioGroup && self.studioGroup.visible && !(self.glbBouquet && self.glbBouquet.loaded);
      if (usingStudioFlat) {
        self.targetRotY = Math.max(-0.24, Math.min(0.24, self.targetRotY));
        self.targetRotX = Math.max(-0.12, Math.min(0.12, self.targetRotX));
      } else {
        // Full unclamped 360° horizontal rotation + ~85° overhead top-down tilt (1.48 rad)
        self.targetRotX = Math.max(-0.45, Math.min(1.48, self.targetRotX));
      }
    });

    var endDrag = function (e) {
      var wasDragging = self.isDragging;
      self.isDragging = false;
      canvas.style.cursor = "grab";
      if (canvas.releasePointerCapture && e.pointerId) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      if (wasDragging && self.raycaster && self.stemsGroup && self.camera) {
        var moved = Math.hypot(e.clientX - self.pointerDownPos.x, e.clientY - self.pointerDownPos.y);
        if (moved < 6) {
          var rect = canvas.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            var ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            self.raycaster.setFromCamera(new THREE.Vector2(nx, ny), self.camera);
            var hits = self.raycaster.intersectObjects(self.stemsGroup.children, true);
            var pickedIdx = null;
            for (var h = 0; h < hits.length; h++) {
              var obj = hits[h].object;
              // Three r128 raycasts invisible descendants, including hidden leaves.
              var ancestor = obj;
              while (ancestor && ancestor.visible !== false) ancestor = ancestor.parent;
              if (ancestor) continue;
              while (obj && obj !== self.stemsGroup) {
                if (obj.userData && typeof obj.userData.stemIndex === "number") {
                  pickedIdx = obj.userData.stemIndex;
                  break;
                }
                obj = obj.parent;
              }
              if (pickedIdx !== null) break;
            }
            if (pickedIdx !== null) {
              if (typeof self.onStemSelect === "function") self.onStemSelect(pickedIdx);
            } else {
              if (typeof self.onEmptyClick === "function") self.onEmptyClick();
            }
          }
        }
      }
    };

    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener("keydown", function (e) {
      var stepYaw = 0.12;
      var stepPitch = 0.08;
      var handled = false;
      switch (e.key) {
        case "ArrowLeft": self.targetRotY -= stepYaw; handled = true; break;
        case "ArrowRight": self.targetRotY += stepYaw; handled = true; break;
        case "ArrowUp": self.targetRotX += stepPitch; handled = true; break;
        case "ArrowDown": self.targetRotX -= stepPitch; handled = true; break;
        case "Home": self.resetView(); handled = true; break;
      }
      var usingStudioFlat = self.studioGroup && self.studioGroup.visible && !(self.glbBouquet && self.glbBouquet.loaded);
      if (usingStudioFlat) {
        self.targetRotY = Math.max(-0.24, Math.min(0.24, self.targetRotY));
        self.targetRotX = Math.max(-0.12, Math.min(0.12, self.targetRotX));
      } else {
        // Full unclamped 360° horizontal rotation + ~85° overhead top-down tilt (1.48 rad)
        self.targetRotX = Math.max(-0.45, Math.min(1.48, self.targetRotX));
      }
      if (handled) {
        e.preventDefault();
        var hint = self.container.querySelector(".drag-hint-pill");
        if (hint) hint.classList.add("is-faded");
      }
    });

    this.handleResize = function () {
      if (!self.container || !self.renderer || !self.camera) return;
      var w = self.container.clientWidth;
      var h = self.container.clientHeight;
      if (w === 0 || h === 0) return;
      self.camera.aspect = w / h;
      self.camera.updateProjectionMatrix();
      self.renderer.setSize(w, h);
    };

    if (typeof window !== "undefined") {
      window.addEventListener("resize", this.handleResize);
    }
    if (typeof ResizeObserver !== "undefined" && this.container) {
      this.resizeObserver = new ResizeObserver(function () {
        self.handleResize();
      });
      this.resizeObserver.observe(this.container);
    }
  };

  Visualizer.prototype.resetView = function () {
    this.targetRotY = 0;
    this.targetRotX = 0;
  };

  Visualizer.prototype.setStemTransform = function (index, stem) {
    var flower = this.stemsGroup && this.stemsGroup.children[index];
    if (flower) applyStemTransform(flower, stem);
  };

  Visualizer.prototype.update = function (state, flowerDefs, wrapColors, ribbonColors) {
    if (!this.isSupported || !this.bouquetGroup) return;
    this.lastUpdateArgs = { state: state, flowerDefs: flowerDefs, wrapColors: wrapColors, ribbonColors: ribbonColors };

    this.loadFlowers(state.stems || []);
    clearGroup(this.stemsGroup);

    var mainCount = (state.stems || []).filter(function (stem) { return stem.type !== "eucalyptus"; }).length;
    if (mainCount === 0) {
      this.updatePackaging(state, wrapColors, ribbonColors);
      return;
    }

    var stemList = state.stems || [];
    for (var idx = 0; idx < Math.min(stemList.length, 24); idx++) {
      var item = stemList[idx];
      var def = flowerDefs[item.type];
      var variantId = item.variantId || (def && def.activeVariant) || item.type;
      var builder = flowerBuilders[item.type];
      var variantColor = null;
      if (def && def.variants) {
        var matched = def.variants.find(function (v) { return v.id === item.variant; });
        if (!matched) matched = def.variants.find(function (v) { return v.id === variantId; });
        if (matched) variantColor = matched.color;
      }
      var flowerMesh = builder ? builder(variantColor) : createEmptyFlowerSlot();
      applyStemTransform(flowerMesh, item);
      flowerMesh.userData.stemIndex = idx;
      this.stemsGroup.add(flowerMesh);
    }

    this.updatePackaging(state, wrapColors, ribbonColors);
  };

  Visualizer.prototype.ensureProceduralFallback = function () {
    if (!this.bouquetGroup) return;
    if (!this.wrapGroup) {
      this.wrapGroup = buildWrapping(0xf2bebd, 0xdfa09f);
      this.wrapGroup.visible = false;
      this.bouquetGroup.add(this.wrapGroup);
    }
    if (!this.ribbonGroup) {
      this.ribbonGroup = buildRibbon(0xd4a373);
      this.ribbonGroup.visible = false;
      this.bouquetGroup.add(this.ribbonGroup);
    }
    if (this.lastPackagingArgs) {
      this.updatePackaging(
        this.lastPackagingArgs.state,
        this.lastPackagingArgs.wrapColors,
        this.lastPackagingArgs.ribbonColors
      );
    }
  };

  Visualizer.prototype.updatePackaging = function (state, wrapColors, ribbonColors) {
    if (!state) return;
    this.lastPackagingArgs = { state: state, wrapColors: wrapColors, ribbonColors: ribbonColors };

    var wrapId = state.wrap || "blush";
    var wrapDef = (wrapColors && wrapColors.find(function (w) { return w.id === wrapId; })) || { color: 0xf2bebd, fold: 0xdfa09f };
    var ribbonId = state.ribbon || "white";
    var ribbonDef = (ribbonColors && ribbonColors.find(function (r) { return r.id === ribbonId; })) || { color: 0xf7f7f7 };

    // Update true 360° Blender .glb bouquet materials dynamically
    if (this.glbBouquet && typeof this.glbBouquet.applyColors === "function") {
      this.glbBouquet.applyColors(wrapId, wrapDef.color, wrapDef.fold || wrapDef.color, ribbonId, ribbonDef.color);
    }

    // Update layered photo fallback only when Blender .glb is not active
    if (this.studioGroup && !(this.glbBouquet && this.glbBouquet.loaded) && typeof this.studioGroup.applyColors === "function") {
      this.studioGroup.applyColors(wrapId, wrapDef.color, ribbonId, ribbonDef.color);
    }

    // Keep procedural fallback materials synchronized
    if (this.wrapGroup && this.wrapGroup.userData) {
      if (this.wrapGroup.userData.paperMatMain) {
        this.wrapGroup.userData.paperMatMain.color.setHex(toHex(wrapDef.color));
        this.wrapGroup.userData.paperMatMain.map = wrapId === "newspaper" ? this.wrapGroup.userData.newspaperTexture : null;
        this.wrapGroup.userData.paperMatMain.needsUpdate = true;
      }
      if (this.wrapGroup.userData.paperMatFold) {
        this.wrapGroup.userData.paperMatFold.color.setHex(toHex(wrapDef.fold || wrapDef.color));
        this.wrapGroup.userData.paperMatFold.map = wrapId === "newspaper" ? this.wrapGroup.userData.newspaperTexture : null;
        this.wrapGroup.userData.paperMatFold.needsUpdate = true;
      }
      if (this.wrapGroup.userData.backerMat) {
        if (wrapId === "newspaper") {
          this.wrapGroup.userData.backerMat.map = this.wrapGroup.userData.newspaperTexture;
          this.wrapGroup.userData.backerMat.color.setHex(0xffffff);
        } else {
          this.wrapGroup.userData.backerMat.map = this.wrapGroup.userData.luckyBackerTexture;
          if (wrapId === "blush") {
            this.wrapGroup.userData.backerMat.color.setHex(0xffffff);
          } else {
            var targetRgb = hexToRgb(wrapDef.color);
            var harmonized = mixRgb({ r: 245, g: 240, b: 242 }, targetRgb, 0.55);
            this.wrapGroup.userData.backerMat.color.setRGB(harmonized.r / 255, harmonized.g / 255, harmonized.b / 255);
          }
        }
        this.wrapGroup.userData.backerMat.needsUpdate = true;
      }
      if (this.wrapGroup.userData.backerRearMat) {
        this.wrapGroup.userData.backerRearMat.color.setHex(toHex(wrapDef.fold || wrapDef.color));
        this.wrapGroup.userData.backerRearMat.needsUpdate = true;
      }
    }

    if (this.ribbonGroup && this.ribbonGroup.userData && this.ribbonGroup.userData.ribbonMat) {
      this.ribbonGroup.userData.ribbonMat.color.setHex(toHex(ribbonDef.color));
    }

    this.updateCard(state);
  };

  Visualizer.prototype.updateCard = function (state) {
    var mainCount = (state.stems || []).filter(function (s) { return s.type !== "eucalyptus"; }).length;
    var showCard = mainCount > 0 && state.includeCard === true;
    if (showCard && !this.cardGroup && this.bouquetGroup) {
      this.cardGroup = buildGreetingCard(state.message || "สุขสันต์วันพิเศษ มีความสุขมากๆ น้า 💐");
      this.lastCardMessage = state.message || "สุขสันต์วันพิเศษ มีความสุขมากๆ น้า 💐";
      this.bouquetGroup.add(this.cardGroup);
    }
    if (this.cardGroup) {
      this.cardGroup.visible = showCard;
      if (showCard && this.cardGroup.userData && this.cardGroup.userData.updateMessage && this.lastCardMessage !== state.message) {
        this.lastCardMessage = state.message;
        this.cardGroup.userData.updateMessage(state.message);
      }
    }
  };

  Visualizer.prototype.animate = function () {
    this.animationFrameId = requestAnimationFrame(this.animate);
    this.time += 0.02;

    this.currentRotY += (this.targetRotY - this.currentRotY) * 0.12;
    this.currentRotX += (this.targetRotX - this.currentRotX) * 0.12;

    var windSwayZ = 0;
    var windSwayX = 0;
    if (!this.prefersReducedMotion) {
      windSwayZ = Math.sin(this.time * 1.5) * 0.024;
      windSwayX = Math.cos(this.time * 1.2) * 0.015;
    }

    if (this.bouquetGroup) {
      this.bouquetGroup.rotation.y = this.currentRotY;
      this.bouquetGroup.rotation.x = this.currentRotX + windSwayX;
      this.bouquetGroup.rotation.z = windSwayZ;
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  Visualizer.prototype.destroy = function () {
    this.lastUpdateArgs = null;
    if (this.viewObserver) this.viewObserver.disconnect();
    document.removeEventListener("visibilitychange", this.syncAnimation);
    cancelAnimationFrame(this.animationFrameId);
    if (typeof window !== "undefined") window.removeEventListener("resize", this.handleResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  };

  // -------------------------------------------------------------------------
  // Photorealistic Layered Real-Photo Bouquet Studio (Approach A)
  // -------------------------------------------------------------------------
  function createNewspaperPatternData() {
    if (typeof document === "undefined") return null;
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#e8dfd0";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(58, 46, 36, 0.58)";
    ctx.font = "bold 12px Georgia, serif";
    for (var y = 14; y < 256; y += 16) {
      var line = y % 48 === 14 ? "THE DAILY FLOWER  •  LOVE GIFT" : "BOTANICAL  •  BLOOM  •  GARDEN";
      ctx.fillText(line, 6, y);
      ctx.fillRect(6, y + 4, 180 + ((y * 13) % 60), 0.9);
    }
    return ctx.getImageData(0, 0, 256, 256);
  }

  function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v;
  }

  function recolorStudioLayer(baseImageData, outCanvas, wrapId, wrapHex, ribbonId, ribbonHex, newspaperPatternData) {
    if (!baseImageData || !outCanvas) return;
    var ctx = outCanvas.getContext("2d");
    if (!ctx) return;

    var w = baseImageData.width;
    var h = baseImageData.height;
    var src = baseImageData.data;

    // Fast path: untouched original peach-blush photo with satin white ribbon
    if ((!wrapId || wrapId === "blush") && (!ribbonId || ribbonId === "white")) {
      ctx.putImageData(baseImageData, 0, 0);
      return;
    }

    var out = ctx.createImageData(w, h);
    var dst = out.data;

    var wrapRgb = hexToRgb(wrapHex || 0xf2bebd);
    var ribbonRgb = hexToRgb(ribbonHex || 0xf7f7f7);
    var isBlackWrap = wrapId === "black";
    var isNewspaper = wrapId === "newspaper" && newspaperPatternData;
    var npData = isNewspaper ? newspaperPatternData.data : null;
    var npW = isNewspaper ? newspaperPatternData.width : 256;
    var npH = isNewspaper ? newspaperPatternData.height : 256;

    var doWrapRecolor = wrapId && wrapId !== "blush";
    var doRibbonRecolor = ribbonId && ribbonId !== "white";

    for (var y = 0; y < h; y++) {
      var ny = y / h;
      var rowOffset = y * w * 4;
      for (var x = 0; x < w; x++) {
        var idx = rowOffset + x * 4;
        var a = src[idx + 3];
        if (a === 0) {
          dst[idx] = 0;
          dst[idx + 1] = 0;
          dst[idx + 2] = 0;
          dst[idx + 3] = 0;
          continue;
        }

        var r = src[idx];
        var g = src[idx + 1];
        var b = src[idx + 2];
        var nr = r;
        var ng = g;
        var nb = b;

        var nx = x / w;
        var lum = 0.299 * r + 0.587 * g + 0.114 * b;
        var maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
        var minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
        var sat = maxC - minC;
        var pinkness = (r - b) + 0.45 * (r - g);

        var inBowZone = ny > 0.53 && ny < 0.93 && Math.abs(nx - 0.49) < 0.30;
        var isPearl = inBowZone && Math.abs(nx - 0.478) < 0.048 && ny > 0.56 && lum > 205 && sat < 26;
        var inTissueZone = ny > 0.24 && ny < 0.49 && Math.abs(nx - 0.50) < 0.26 && sat < 20 && lum > 195;

        // 1. Paper & Watercolor Backer photographic recoloring
        if (doWrapRecolor && !inTissueZone && !isPearl) {
          var paperWeight = (pinkness - 10) / 26;
          if (paperWeight > 0) {
            if (paperWeight > 1) paperWeight = 1;
            // Attenuate slightly inside bow sheer organza highlights so white wired edges pop
            if (inBowZone && lum > 224 && sat < 22) {
              paperWeight *= 0.25;
            }
            var shade = lum / 206;
            if (shade < 0.32) shade = 0.32;
            if (shade > 1.24) shade = 1.24;
            var spec = lum > 224 ? (lum - 224) / 31 : 0;

            var tr, tg, tb;
            if (isBlackWrap) {
              // Rich velvety matte-black Korean paper with silky grey specular sheen
              var blkShade = (lum - 70) / 175;
              if (blkShade < 0) blkShade = 0;
              if (blkShade > 1) blkShade = 1;
              tr = 20 + blkShade * 54 + spec * 34;
              tg = 18 + blkShade * 50 + spec * 34;
              tb = 24 + blkShade * 62 + spec * 38;
            } else if (isNewspaper) {
              var npIdx = ((y % npH) * npW + (x % npW)) * 4;
              var npShade = 0.34 + 0.72 * Math.min(1.12, shade);
              tr = npData[npIdx] * npShade + spec * 28;
              tg = npData[npIdx + 1] * npShade + spec * 28;
              tb = npData[npIdx + 2] * npShade + spec * 28;
            } else {
              tr = wrapRgb.r * shade + spec * 44;
              tg = wrapRgb.g * shade + spec * 44;
              tb = wrapRgb.b * shade + spec * 44;
            }

            nr = r + (tr - r) * paperWeight;
            ng = g + (tg - g) * paperWeight;
            nb = b + (tb - b) * paperWeight;
          }
        }

        // 2. Sheer Organza / Satin Ribbon color-grading (preserves sparkling white center pearls!)
        if (doRibbonRecolor && inBowZone && !isPearl) {
          var ribSat = sat;
          var ribLum = lum;
          // Target neutral/white organza loops, wired edges, and bottom satin tails
          if (ribLum > 145 && ribSat < 32 && pinkness < 28) {
            var ribW = (32 - ribSat) / 22;
            if (ribW > 1) ribW = 1;
            var ribShade = 0.55 + 0.52 * (ribLum / 245);
            var rSpec = ribLum > 236 ? (ribLum - 236) / 19 : 0;
            var tintStrength = ribW * (ribLum > 226 ? 0.58 : 0.74);
            var rr = ribbonRgb.r * ribShade + rSpec * 38;
            var rg = ribbonRgb.g * ribShade + rSpec * 38;
            var rb = ribbonRgb.b * ribShade + rSpec * 38;
            nr = nr + (rr - nr) * tintStrength;
            ng = ng + (rg - ng) * tintStrength;
            nb = nb + (rb - nb) * tintStrength;
          }
        }

        dst[idx] = clampByte(nr);
        dst[idx + 1] = clampByte(ng);
        dst[idx + 2] = clampByte(nb);
        dst[idx + 3] = a;
      }
    }

    ctx.putImageData(out, 0, 0);
  }

  function buildStudioPhotoWrap(visualizer, opts) {
    var deferLoad = !!(opts && opts.deferLoad);
    var startedLoad = false;
    var initialized = false;
    var backHolder = new THREE.Group();
    var frontHolder = new THREE.Group();
    var visible = false;

    backHolder.visible = false;
    frontHolder.visible = false;

    var backCanvas = null;
    var frontCanvas = null;
    var backTex = null;
    var frontTex = null;
    var baseBackData = null;
    var baseFrontData = null;
    var loadedCount = 0;
    var newspaperPatternData = null;
    var lastColorKey = "";

    var pendingWrapId = "blush";
    var pendingWrapHex = 0xf2bebd;
    var pendingRibbonId = "white";
    var pendingRibbonHex = 0xf7f7f7;

    function ensureAssets() {
      if (initialized) return;
      initialized = true;

      backCanvas = document.createElement("canvas");
      frontCanvas = document.createElement("canvas");
      backCanvas.width = 1024;
      backCanvas.height = 1200;
      frontCanvas.width = 1024;
      frontCanvas.height = 1200;

      backTex = new THREE.CanvasTexture(backCanvas);
      frontTex = new THREE.CanvasTexture(frontCanvas);
      backTex.minFilter = THREE.LinearFilter;
      frontTex.minFilter = THREE.LinearFilter;
      if (visualizer && visualizer.renderer && visualizer.renderer.capabilities) {
        var maxAniso = visualizer.renderer.capabilities.getMaxAnisotropy();
        backTex.anisotropy = Math.min(4, maxAniso);
        frontTex.anisotropy = Math.min(4, maxAniso);
      }

      var planeW = 17.6;
      var planeH = 20.625; // exact 1024:1200 aspect ratio

      var backPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(planeW, planeH),
        new THREE.MeshBasicMaterial({
          map: backTex,
          transparent: true,
          alphaTest: 0.01,
          toneMapped: false
        })
      );
      backPlane.position.set(0, 2.8, -0.85);
      backHolder.add(backPlane);

      var frontPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(planeW, planeH),
        new THREE.MeshBasicMaterial({
          map: frontTex,
          transparent: true,
          alphaTest: 0.01,
          toneMapped: false
        })
      );
      frontPlane.position.set(0, 2.8, 0.85);
      frontHolder.add(frontPlane);

      // Subtle soft studio contact shadow grounding the bell skirt cleanly
      var shCanvas = document.createElement("canvas");
      shCanvas.width = 256;
      shCanvas.height = 128;
      var shCtx = shCanvas.getContext("2d");
      if (shCtx) {
        var sg = shCtx.createRadialGradient(128, 64, 14, 128, 64, 118);
        sg.addColorStop(0, "rgba(72, 46, 54, 0.22)");
        sg.addColorStop(0.55, "rgba(72, 46, 54, 0.09)");
        sg.addColorStop(1, "rgba(72, 46, 54, 0)");
        shCtx.fillStyle = sg;
        shCtx.fillRect(0, 0, 256, 128);
      }
      var studioShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(9.6, 3.6),
        new THREE.MeshBasicMaterial({
          map: new THREE.CanvasTexture(shCanvas),
          transparent: true,
          depthWrite: false,
          toneMapped: false
        })
      );
      studioShadow.position.set(0, -5.55, -1.05);
      backHolder.add(studioShadow);

      newspaperPatternData = createNewspaperPatternData();
    }

    function applyColors(wrapId, wrapHex, ribbonId, ribbonHex, force) {
      pendingWrapId = wrapId || "blush";
      pendingWrapHex = wrapHex || 0xf2bebd;
      pendingRibbonId = ribbonId || "white";
      pendingRibbonHex = ribbonHex || 0xf7f7f7;
      if (!baseBackData || !baseFrontData) return;

      var key = pendingWrapId + "|" + toHex(pendingWrapHex) + "|" + pendingRibbonId + "|" + toHex(pendingRibbonHex);
      if (!force && key === lastColorKey) return;
      lastColorKey = key;

      recolorStudioLayer(baseBackData, backCanvas, pendingWrapId, pendingWrapHex, pendingRibbonId, pendingRibbonHex, newspaperPatternData);
      recolorStudioLayer(baseFrontData, frontCanvas, pendingWrapId, pendingWrapHex, pendingRibbonId, pendingRibbonHex, newspaperPatternData);
      backTex.needsUpdate = true;
      frontTex.needsUpdate = true;
    }

    function extractImageData(img, targetCanvas) {
      var tmp = document.createElement("canvas");
      tmp.width = 1024;
      tmp.height = 1200;
      var tCtx = tmp.getContext("2d");
      tCtx.drawImage(img, 0, 0, 1024, 1200);
      targetCanvas.width = 1024;
      targetCanvas.height = 1200;
      return tCtx.getImageData(0, 0, 1024, 1200);
    }

    function onBothReady() {
      if (visualizer && visualizer.glbBouquet && !visualizer.glbBouquet.failed) {
        // Keep photo fallback hidden while Blender .glb is loading or active
        backHolder.visible = false;
        frontHolder.visible = false;
        visible = false;
        return;
      }
      visible = true;
      backHolder.visible = true;
      frontHolder.visible = true;
      if (visualizer) {
        if (visualizer.wrapGroup) visualizer.wrapGroup.visible = false;
        if (visualizer.ribbonGroup) visualizer.ribbonGroup.visible = false;
        if (visualizer.lastPackagingArgs) {
          var args = visualizer.lastPackagingArgs;
          var wId = (args.state && args.state.wrap) || "blush";
          var wDef = (args.wrapColors && args.wrapColors.find(function (w) { return w.id === wId; })) || { color: 0xf2bebd };
          var rId = (args.state && args.state.ribbon) || "white";
          var rDef = (args.ribbonColors && args.ribbonColors.find(function (r) { return r.id === rId; })) || { color: 0xf7f7f7 };
          applyColors(wId, wDef.color, rId, rDef.color, true);
        } else {
          applyColors(pendingWrapId, pendingWrapHex, pendingRibbonId, pendingRibbonHex, true);
        }
      } else {
        applyColors(pendingWrapId, pendingWrapHex, pendingRibbonId, pendingRibbonHex, true);
      }
    }

    function loadLayer(url, onLoad) {
      if (typeof Image === "undefined") return;
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        onLoad(img);
        loadedCount++;
        if (loadedCount === 2) onBothReady();
      };
      img.onerror = function () {
        // Gracefully reveal procedural 3D fallback wrap if studio photos cannot load
        if (visualizer) {
          if (typeof visualizer.ensureProceduralFallback === "function") {
            visualizer.ensureProceduralFallback();
          }
          if (visualizer.wrapGroup) visualizer.wrapGroup.visible = true;
          if (visualizer.ribbonGroup) visualizer.ribbonGroup.visible = true;
        }
      };
      img.src = url;
    }

    function loadNow() {
      if (startedLoad) return;
      startedLoad = true;
      ensureAssets();
      loadLayer("assets/images/bouquet-studio-back.png?v=20261226a", function (img) {
        baseBackData = extractImageData(img, backCanvas);
      });
      loadLayer("assets/images/bouquet-studio-front.png?v=20261226a", function (img) {
        baseFrontData = extractImageData(img, frontCanvas);
      });
    }

    if (!deferLoad) {
      loadNow();
    }

    return {
      backHolder: backHolder,
      frontHolder: frontHolder,
      get visible() { return visible; },
      applyColors: applyColors,
      loadNow: loadNow
    };
  }

  // -------------------------------------------------------------------------
  // True 360° Blender 5.3 Sculpted Bouquet (.glb + PMREM Studio Reflections)
  // -------------------------------------------------------------------------
  function createStudioEnvironment(renderer) {
    if (typeof THREE === "undefined" || !THREE.PMREMGenerator || !renderer) return null;
    try {
      var pmrem = new THREE.PMREMGenerator(renderer);

      var envScene = new THREE.Scene();
      // Mid-dark studio walls so glowing softboxes create authentic silky highlights & rich color contrast!
      envScene.background = new THREE.Color(0x3a2e30);

      var overhead = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
      );
      overhead.position.set(0, 13, 3);
      overhead.rotation.x = Math.PI / 2;
      envScene.add(overhead);

      var keyBox = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff4ec, side: THREE.DoubleSide })
      );
      keyBox.position.set(11, 7, 10);
      keyBox.lookAt(0, 0, 0);
      envScene.add(keyBox);

      var fillBox = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 7),
        new THREE.MeshBasicMaterial({ color: 0xdcc8c6, side: THREE.DoubleSide })
      );
      fillBox.position.set(-12, 4, 9);
      fillBox.lookAt(0, 0, 0);
      envScene.add(fillBox);

      var backRim = new THREE.Mesh(
        new THREE.PlaneGeometry(11, 6),
        new THREE.MeshBasicMaterial({ color: 0xdcb8b8, side: THREE.DoubleSide })
      );
      backRim.position.set(0, 8, -12);
      backRim.lookAt(0, 0, 0);
      envScene.add(backRim);

      var floorBounce = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        new THREE.MeshBasicMaterial({ color: 0x5c4244, side: THREE.DoubleSide })
      );
      floorBounce.position.set(0, -10, 0);
      floorBounce.rotation.x = -Math.PI / 2;
      envScene.add(floorBounce);

      var envRT = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      return envRT.texture;
    } catch (e) {
      return null;
    }
  }

  function createWiredOrganzaTexture() {
    if (typeof document === "undefined" || typeof THREE === "undefined") return null;
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.fillRect(0, 0, 128, 12);
    ctx.fillRect(0, 116, 128, 12);
    var gTop = ctx.createLinearGradient(0, 12, 0, 26);
    gTop.addColorStop(0, "rgba(255,255,255,0.52)");
    gTop.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gTop;
    ctx.fillRect(0, 12, 128, 14);
    var gBot = ctx.createLinearGradient(0, 116, 0, 102);
    gBot.addColorStop(0, "rgba(255,255,255,0.52)");
    gBot.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gBot;
    ctx.fillRect(0, 102, 128, 14);
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function createNewsprintTexture3D() {
    if (typeof document === "undefined" || typeof THREE === "undefined") return null;
    var c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#e8dfd0";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "rgba(50, 40, 32, 0.72)";
    ctx.font = "bold 20px Georgia, serif";
    for (var line = 0; line < 17; line++) {
      ctx.fillText(line % 3 === 0 ? "THE DAILY FLOWER  ✿" : "LOVE  •  GARDEN  •  BOTANICAL", 14, 30 + line * 29);
      ctx.fillRect(14, 37 + line * 29, 270 + (line % 4) * 42, 1.5);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // Keep the original GLBs usable on browsers without the WebAssembly decoder.
  function loadModel(url, onLoad, onProgress, onError) {
    const loadOriginal = () => new THREE.GLTFLoader().setPath("assets/models/")
      .load(url, onLoad, onProgress, onError);
    if (typeof MeshoptDecoder === "undefined" || !MeshoptDecoder.supported) {
      return loadOriginal();
    }
    const loader = new THREE.GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.setPath("assets/models/packed/");
    loader.load(url, gltf => {
      if (gltf.scene && gltf.scene.getObjectByProperty("isMesh", true)) onLoad(gltf);
      else loadOriginal();
    }, onProgress, loadOriginal);
  }

  function loadBlenderBouquetModel(visualizer) {
    var group = new THREE.Group();
    group.visible = false;
    var loaded = false;
    var failed = false;

    var mats = {
      wrapMain: null,
      wrapFold: null,
      backerFront: null,
      backerRear: null,
      tissue: null,
      ribbonSatin: null,
      ribbonOrganza: null,
      innerCore: null,
      pearls: null
    };

    var grainTex = null;
    var tissueTex = null;
    var organzaTex = null;
    var newsprintTex = null;
    var luckyTex = null;

    var pendingArgs = { wrapId: "blush", wrapHex: 0xf2bebd, foldHex: 0xdfa09f, ribbonId: "white", ribbonHex: 0xf7f7f7 };

    var floorShadow = null;

    function ensureNewsprintTex() {
      if (!newsprintTex) newsprintTex = createNewsprintTexture3D();
      return newsprintTex;
    }

    function applyColors(wrapId, wrapHex, foldHex, ribbonId, ribbonHex) {
      pendingArgs = {
        wrapId: wrapId || "blush",
        wrapHex: wrapHex || 0xf2bebd,
        foldHex: foldHex || wrapHex || 0xdfa09f,
        ribbonId: ribbonId || "white",
        ribbonHex: ribbonHex || 0xf7f7f7
      };
      if (!loaded) return;

      var isBlack = pendingArgs.wrapId === "black";
      var isNews = pendingArgs.wrapId === "newspaper";
      var mainCol = isBlack ? 0x201d26 : (pendingArgs.wrapId === "blush" ? 0xf0adaa : toHex(pendingArgs.wrapHex));
      var foldCol = isBlack ? 0x141218 : (pendingArgs.wrapId === "blush" ? 0xd98f8c : toHex(pendingArgs.foldHex));

      function setLinearColor(mat, hex) {
        mat.color.setHex(toHex(hex));
        if (typeof mat.color.convertSRGBToLinear === "function") {
          mat.color.convertSRGBToLinear();
        }
      }

      if (mats.wrapMain) {
        setLinearColor(mats.wrapMain, mainCol);
        mats.wrapMain.map = isNews ? ensureNewsprintTex() : null;
        mats.wrapMain.roughness = isBlack ? 0.56 : 0.38;
        mats.wrapMain.needsUpdate = true;
      }
      if (mats.wrapFold) {
        setLinearColor(mats.wrapFold, foldCol);
        mats.wrapFold.map = isNews ? ensureNewsprintTex() : null;
        mats.wrapFold.roughness = isBlack ? 0.60 : 0.42;
        mats.wrapFold.needsUpdate = true;
      }
      if (mats.backerFront) {
        if (isNews) {
          mats.backerFront.map = ensureNewsprintTex();
          mats.backerFront.color.setHex(0xffffff);
        } else {
          mats.backerFront.map = luckyTex;
          if (pendingArgs.wrapId === "blush") {
            mats.backerFront.color.setHex(0xffffff);
          } else {
            var wr = hexToRgb(pendingArgs.wrapHex);
            var blend = mixRgb({ r: 242, g: 236, b: 238 }, wr, 0.58);
            mats.backerFront.color.setRGB(blend.r / 255, blend.g / 255, blend.b / 255);
            if (typeof mats.backerFront.color.convertSRGBToLinear === "function") {
              mats.backerFront.color.convertSRGBToLinear();
            }
          }
        }
        mats.backerFront.needsUpdate = true;
      }
      if (mats.backerRear) {
        setLinearColor(mats.backerRear, foldCol);
        mats.backerRear.needsUpdate = true;
      }
      if (mats.ribbonSatin) {
        setLinearColor(mats.ribbonSatin, pendingArgs.ribbonHex);
        mats.ribbonSatin.needsUpdate = true;
      }
      if (mats.innerCore) {
        setLinearColor(mats.innerCore, pendingArgs.ribbonHex);
        mats.innerCore.needsUpdate = true;
      }
      if (mats.ribbonOrganza) {
        if (pendingArgs.ribbonId === "white") {
          mats.ribbonOrganza.color.setHex(0xffffff);
        } else {
          var rr = hexToRgb(pendingArgs.ribbonHex);
          var sheerTint = mixRgb({ r: 255, g: 255, b: 255 }, rr, 0.62);
          mats.ribbonOrganza.color.setRGB(sheerTint.r / 255, sheerTint.g / 255, sheerTint.b / 255);
          if (typeof mats.ribbonOrganza.color.convertSRGBToLinear === "function") {
            mats.ribbonOrganza.color.convertSRGBToLinear();
          }
        }
        mats.ribbonOrganza.needsUpdate = true;
      }
    }

    if (typeof THREE !== "undefined" && typeof THREE.GLTFLoader === "function") {
      loadModel(
        "bouquet-empty-wrap.glb?v=20261230b",
        function (gltf) {
          var root = gltf.scene;
          root.scale.setScalar(1.52);
          root.position.set(0, 1.45, 0);

          grainTex = createPaperGrainTexture();
          tissueTex = createCrinkledTissueTexture();
          organzaTex = createWiredOrganzaTexture();

          var shCanvas = document.createElement("canvas");
          shCanvas.width = 256;
          shCanvas.height = 256;
          var shCtx = shCanvas.getContext("2d");
          if (shCtx) {
            var sg = shCtx.createRadialGradient(128, 128, 22, 128, 128, 118);
            sg.addColorStop(0, "rgba(65, 38, 46, 0.28)");
            sg.addColorStop(0.55, "rgba(65, 38, 46, 0.11)");
            sg.addColorStop(1, "rgba(65, 38, 46, 0)");
            shCtx.fillStyle = sg;
            shCtx.fillRect(0, 0, 256, 256);
          }
          floorShadow = new THREE.Mesh(
            new THREE.PlaneGeometry(8.2, 8.2),
            new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCanvas), transparent: true, depthWrite: false })
          );
          floorShadow.rotation.x = -Math.PI / 2;
          floorShadow.position.set(0, -4.45, 0);
          floorShadow.scale.setScalar(0.88);
          group.add(floorShadow);

          mats.wrapMain = new THREE.MeshPhysicalMaterial({
            color: 0xf0adaa,
            roughness: 0.46,
            metalness: 0.03,
            clearcoat: 0.12,
            clearcoatRoughness: 0.50,
            bumpMap: grainTex,
            bumpScale: 0.006,
            vertexColors: true,
            envMapIntensity: 0.34,
            side: THREE.DoubleSide
          });
          mats.wrapFold = new THREE.MeshPhysicalMaterial({
            color: 0xd98f8c,
            roughness: 0.48,
            metalness: 0.02,
            clearcoat: 0.10,
            clearcoatRoughness: 0.52,
            bumpMap: grainTex,
            bumpScale: 0.006,
            vertexColors: true,
            envMapIntensity: 0.32,
            side: THREE.DoubleSide
          });
          mats.backerRear = new THREE.MeshStandardMaterial({
            color: 0xdfa09f,
            roughness: 0.72,
            metalness: 0.02,
            side: THREE.DoubleSide
          });
          mats.tissue = new THREE.MeshStandardMaterial({
            color: 0xfffdfb,
            map: tissueTex,
            bumpMap: tissueTex,
            bumpScale: 0.016,
            emissive: 0xfffaf6,
            emissiveIntensity: 0.16,
            roughness: 0.88,
            metalness: 0.0,
            side: THREE.DoubleSide
          });
          mats.ribbonSatin = new THREE.MeshPhysicalMaterial({
            color: 0xf7f7f7,
            roughness: 0.30,
            metalness: 0.08,
            clearcoat: 0.24,
            clearcoatRoughness: 0.36,
            envMapIntensity: 1.0,
            side: THREE.DoubleSide
          });
          mats.ribbonOrganza = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: organzaTex,
            roughness: 0.22,
            metalness: 0.06,
            transparent: true,
            opacity: 0.94,
            depthWrite: false,
            envMapIntensity: 1.1,
            side: THREE.DoubleSide
          });
          mats.pearls = new THREE.MeshPhysicalMaterial({
            color: 0xfffdf9,
            roughness: 0.12,
            metalness: 0.18,
            clearcoat: 0.85,
            clearcoatRoughness: 0.14,
            envMapIntensity: 1.3
          });
          mats.innerCore = new THREE.MeshStandardMaterial({
            color: 0xf28482,
            roughness: 0.72,
            metalness: 0.02
          });

          root.traverse(function (node) {
            if (!node.isMesh || !node.material) return;
            var mName = node.material.name || "";
            if (mName === "mat_wrap_main") {
              node.material = mats.wrapMain;
              node.castShadow = true;
              node.receiveShadow = true;
            } else if (mName === "mat_wrap_fold") {
              node.material = mats.wrapFold;
              node.castShadow = true;
              node.receiveShadow = true;
            } else if (mName === "mat_backer_front") {
              luckyTex = node.material.map;
              mats.backerFront = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                map: luckyTex,
                roughness: 0.80,
                metalness: 0.0,
                side: THREE.FrontSide
              });
              node.material = mats.backerFront;
              node.receiveShadow = true;
            } else if (mName === "mat_backer_rear") {
              node.material = mats.backerRear;
              node.receiveShadow = true;
            } else if (mName === "mat_tissue") {
              node.material = mats.tissue;
            } else if (mName === "mat_ribbon_satin") {
              node.material = mats.ribbonSatin;
            } else if (mName === "mat_ribbon_organza") {
              node.material = mats.ribbonOrganza;
            } else if (mName === "mat_inner_core") {
              node.material = mats.innerCore;
            } else if (mName === "mat_pearls") {
              node.material = mats.pearls;
            }
          });

          group.add(root);
          loaded = true;
          if (visualizer.onModelChange) visualizer.onModelChange();
          group.visible = true;

          if (visualizer) {
            if (visualizer.studioGroup) {
              visualizer.studioGroup.backHolder.visible = false;
              visualizer.studioGroup.frontHolder.visible = false;
            }
            if (visualizer.wrapGroup) visualizer.wrapGroup.visible = false;
            if (visualizer.ribbonGroup) visualizer.ribbonGroup.visible = false;
            if (visualizer.lastPackagingArgs) {
              var a = visualizer.lastPackagingArgs;
              var wId = (a.state && a.state.wrap) || "blush";
              var wDef = (a.wrapColors && a.wrapColors.find(function (w) { return w.id === wId; })) || { color: 0xf2bebd, fold: 0xdfa09f };
              var rId = (a.state && a.state.ribbon) || "white";
              var rDef = (a.ribbonColors && a.ribbonColors.find(function (r) { return r.id === rId; })) || { color: 0xf7f7f7 };
              applyColors(wId, wDef.color, wDef.fold || wDef.color, rId, rDef.color);
            } else {
              applyColors(pendingArgs.wrapId, pendingArgs.wrapHex, pendingArgs.foldHex, pendingArgs.ribbonId, pendingArgs.ribbonHex);
            }
          }
        },
        undefined,
        function () {
          failed = true;
          if (visualizer.onModelChange) visualizer.onModelChange();
          if (visualizer && visualizer.studioGroup && typeof visualizer.studioGroup.loadNow === "function") {
            visualizer.studioGroup.loadNow();
          }
        }
      );
    } else {
      failed = true;
      if (visualizer && visualizer.studioGroup && typeof visualizer.studioGroup.loadNow === "function") {
        visualizer.studioGroup.loadNow();
      }
    }

    return {
      group: group,
      get loaded() { return loaded; },
      get failed() { return failed; },
      applyColors: applyColors
    };
  }

  // -------------------------------------------------------------------------
  // Blender 5.3 Sculpted Flower Models (.glb) — Per-Stem Independent Materials
  // -------------------------------------------------------------------------
  var blenderFlowerTemplates = {};

  function makeLinearPhysicalMat(hex, opts) {
    var o = opts || {};
    var mat = new THREE.MeshPhysicalMaterial({
      color: toHex(hex),
      roughness: o.roughness !== undefined ? o.roughness : 0.65,
      metalness: o.metalness !== undefined ? o.metalness : 0.02,
      clearcoat: o.clearcoat !== undefined ? o.clearcoat : 0.06,
      clearcoatRoughness: o.clearcoatRoughness !== undefined ? o.clearcoatRoughness : 0.64,
      bumpMap: o.noBump ? null : createChenilleFiberTexture(),
      bumpScale: o.bumpScale !== undefined ? o.bumpScale : 0.012,
      vertexColors: o.vertexColors !== undefined ? o.vertexColors : true,
      envMapIntensity: o.envMapIntensity !== undefined ? o.envMapIntensity : 0.36,
      side: THREE.DoubleSide
    });
    if (typeof mat.color.convertSRGBToLinear === "function") {
      mat.color.convertSRGBToLinear();
    }
    return mat;
  }

  function makeLinearStandardMat(hex, opts) {
    var o = opts || {};
    var mat = new THREE.MeshStandardMaterial({
      color: toHex(hex),
      roughness: o.roughness !== undefined ? o.roughness : 0.58,
      metalness: o.metalness !== undefined ? o.metalness : 0.02,
      bumpMap: o.useBump ? createChenilleFiberTexture() : null,
      bumpScale: o.bumpScale !== undefined ? o.bumpScale : 0.012,
      vertexColors: o.vertexColors !== undefined ? o.vertexColors : true,
      envMapIntensity: o.envMapIntensity !== undefined ? o.envMapIntensity : 0.34,
      side: THREE.DoubleSide
    });
    if (typeof mat.color.convertSRGBToLinear === "function") {
      mat.color.convertSRGBToLinear();
    }
    return mat;
  }

  function instantiateFlowerGlb(templateKey, materialMap) {
    var template = blenderFlowerTemplates[templateKey];
    if (!template) return createEmptyFlowerSlot();

    var clone = template.clone(true);
    var stemMesh = null;
    clone.traverse(function (node) {
      if (templateKey !== "eucalyptus" && /leaf/i.test(node.name || "")) {
        node.visible = false;
      }
      if (node.isMesh && /stem$/i.test(node.name || "")) stemMesh = node;
      if (!node.isMesh || !node.material) return;
      node.userData = Object.assign({}, node.userData, { sharedGeometry: true });
      var mName = node.material.name || "";
      if (materialMap[mName]) {
        node.material = materialMap[mName];
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    var pivotGroup = new THREE.Group();
    clone.position.y = -0.42;
    pivotGroup.userData.baseAnchorY = 0.42;
    if (stemMesh && stemMesh.geometry) {
      if (!stemMesh.geometry.boundingBox) stemMesh.geometry.computeBoundingBox();
      var bounds = stemMesh.geometry.boundingBox;
      var stemHeight = bounds ? bounds.max.y - bounds.min.y : 0;
      if (bounds && Number.isFinite(stemHeight) && stemHeight > 0) {
        // Eucalyptus branches attach at several heights. Stretch their shared parent.
        var foliage = templateKey === "eucalyptus";
        var stretchTarget = foliage ? clone : stemMesh;
        pivotGroup.userData.stemLengthParts = {
          stemMesh: stretchTarget,
          stemMinY: foliage ? stemMesh.position.y + bounds.min.y * stemMesh.scale.y : bounds.min.y,
          stemHeight: foliage ? stemHeight * stemMesh.scale.y : stemHeight,
          baseScaleY: stretchTarget.scale.y,
          basePositionY: stretchTarget.position.y,
          followNodes: foliage ? [] : clone.children.filter(function (node) {
            return node !== stemMesh && !/leaf/i.test(node.name || "");
          }).map(function (node) {
            return { node: node, baseY: node.position.y };
          })
        };
      }
    }
    pivotGroup.add(clone);
    return pivotGroup;
  }

  function createRoseFromGlb(colorHex) {
    return instantiateFlowerGlb("rose", {
      mat_rose_petal: makeLinearPhysicalMat(colorHex || 0x8c0b1c, { roughness: 0.66 }),
      mat_rose_leaf: makeLinearStandardMat(0x3b6e3c, { roughness: 0.56 }),
      mat_rose_stem: makeLinearStandardMat(0x386638, { roughness: 0.62 })
    });
  }

  function createTulipFromGlb(colorHex) {
    return instantiateFlowerGlb("tulip", {
      mat_tulip_petal: makeLinearPhysicalMat(colorHex || 0xe91e63, { roughness: 0.62, clearcoat: 0.08 }),
      mat_tulip_leaf: makeLinearStandardMat(0x3a7236, { roughness: 0.54 }),
      mat_tulip_stem: makeLinearStandardMat(0x3f7a3a, { roughness: 0.60 })
    });
  }

  function createSunflowerFromGlb(colorHex) {
    return instantiateFlowerGlb("sunflower", {
      mat_sunflower_petal: makeLinearPhysicalMat(colorHex || 0xffb703, { roughness: 0.62 }),
      mat_sunflower_center: makeLinearStandardMat(0x462214, { roughness: 0.84, useBump: true, bumpScale: 0.016 }),
      mat_sunflower_leaf: makeLinearStandardMat(0x356b34, { roughness: 0.56 }),
      mat_sunflower_stem: makeLinearStandardMat(0x3a7237, { roughness: 0.62 })
    });
  }

  function createVelvetGerberaFromGlb(colorHex) {
    return instantiateFlowerGlb("velvetGerbera", {
      velvet_cream: makeLinearPhysicalMat(colorHex || 0xfff1d2, { roughness: .94, clearcoat: 0, bumpScale: .022 }),
      velvet_orange: makeLinearStandardMat(0xe38a42, { roughness: .90, useBump: true }),
      velvet_dark: makeLinearStandardMat(0x211816, { roughness: .96, useBump: true }),
      velvet_green: makeLinearStandardMat(0x678832, { roughness: .88, useBump: true })
    });
  }

  function createGerberaFromGlb(colorHex) {
    return instantiateFlowerGlb("gerbera", {
      mat_gerbera_petal: makeLinearPhysicalMat(colorHex || 0xf497b6, { roughness: 0.64 }),
      mat_gerbera_center: makeLinearStandardMat(0xf7c616, { roughness: 0.66, useBump: true }),
      mat_gerbera_ring: makeLinearStandardMat(0xfbf8f3, { roughness: 0.74, useBump: true }),
      mat_gerbera_stem: makeLinearStandardMat(0x3d7a39, { roughness: 0.60 })
    });
  }

  function createDaisyFromGlb(colorHex) {
    return instantiateFlowerGlb("daisy", {
      mat_daisy_petal: makeLinearPhysicalMat(colorHex || 0xffffff, { roughness: 0.62 }),
      mat_daisy_center: makeLinearStandardMat(0xffbe0b, { roughness: 0.64, useBump: true }),
      mat_daisy_leaf: makeLinearStandardMat(0x3b7638, { roughness: 0.56 }),
      mat_daisy_stem: makeLinearStandardMat(0x3f7c3b, { roughness: 0.62 })
    });
  }

  function createLilyFromGlb(colorHex) {
    return instantiateFlowerGlb("lily", {
      mat_lily_petal: makeLinearPhysicalMat(colorHex || 0xf8bbd0, { roughness: 0.58, clearcoat: 0.08 }),
      mat_lily_anther: makeLinearStandardMat(0x421916, { roughness: 0.78 }),
      mat_lily_leaf: makeLinearStandardMat(0x336a31, { roughness: 0.50 }),
      mat_lily_stem: makeLinearStandardMat(0x3a7436, { roughness: 0.58 })
    });
  }

  function createPoppyFromGlb(colorHex) {
    return instantiateFlowerGlb("poppy", {
      mat_poppy_petal: makeLinearPhysicalMat(colorHex || 0xf8bbd0, { roughness: 0.62 }),
      mat_poppy_center: makeLinearStandardMat(0xf7f2e4, { roughness: 0.62 }),
      mat_poppy_pearl: makeLinearPhysicalMat(0xfffdf9, { roughness: 0.16, metalness: 0.12, clearcoat: 0.80, noBump: true, envMapIntensity: 0.9 }),
      mat_poppy_leaf: makeLinearStandardMat(0x376e35, { roughness: 0.56 }),
      mat_poppy_stem: makeLinearStandardMat(0x3b7438, { roughness: 0.62 })
    });
  }

  function createLavenderFromGlb(colorHex) {
    return instantiateFlowerGlb("lavender", {
      mat_lavender_petal: makeLinearPhysicalMat(colorHex || 0x9575cd, { roughness: 0.68, bumpScale: 0.016 }),
      mat_lavender_leaf: makeLinearStandardMat(0x4b7945, { roughness: 0.60 }),
      mat_lavender_stem: makeLinearStandardMat(0x3a6438, { roughness: 0.64 })
    });
  }

  function createEucalyptusFromGlb(colorHex) {
    return instantiateFlowerGlb("eucalyptus", {
      mat_eucalyptus_leaf: makeLinearPhysicalMat(colorHex || 0x6b9071, { roughness: 0.58, clearcoat: 0.06, bumpScale: 0.006 }),
      mat_eucalyptus_stem: makeLinearStandardMat(0x4c6449, { roughness: 0.66 })
    });
  }

  flowerBuilders.rose = createRoseFromGlb;
  flowerBuilders.tulip = createTulipFromGlb;
  flowerBuilders.sunflower = createSunflowerFromGlb;
  flowerBuilders.velvetGerbera = createVelvetGerberaFromGlb;
  flowerBuilders.gerbera = createGerberaFromGlb;
  flowerBuilders.daisy = createDaisyFromGlb;
  flowerBuilders.lily = createLilyFromGlb;
  flowerBuilders.poppy = createPoppyFromGlb;
  flowerBuilders.lavender = createLavenderFromGlb;
  flowerBuilders.eucalyptus = createEucalyptusFromGlb;

  var BLENDER_FLOWER_SPECS = [
    { key: "rose", url: "flower-rose.glb?v=20261230b" },
    { key: "tulip", url: "flower-tulip.glb?v=20261230b" },
    { key: "sunflower", url: "flower-sunflower.glb?v=20261230b" },
    { key: "velvetGerbera", url: "flower-velvet-gerbera.glb?v=20270102d" },
    { key: "gerbera", url: "flower-gerbera.glb?v=20261230b" },
    { key: "daisy", url: "flower-daisy.glb?v=20261230b" },
    { key: "lily", url: "flower-lily.glb?v=20261230b" },
    { key: "poppy", url: "flower-poppy.glb?v=20261230b" },
    { key: "lavender", url: "flower-lavender.glb?v=20261230b" },
    { key: "eucalyptus", url: "flower-eucalyptus.glb?v=20261230b" }
  ];

  Visualizer.prototype.loadFlowers = function (stems) {
    const selected = new Set(stems.map(stem => stem.type));
    for (const {key, url} of BLENDER_FLOWER_SPECS) {
      if (!selected.has(key) || this.modelStates[key]) continue;
      if (blenderFlowerTemplates[key]) {
        this.modelStates[key] = "ready";
        continue;
      }
      this.modelStates[key] = "loading";
      const finish = scene => {
        if (scene) blenderFlowerTemplates[key] = scene;
        this.modelStates[key] = scene ? "ready" : "failed";
        const args = this.lastUpdateArgs;
        if (!args || !args.state.stems.some(s => s.type === key)) return;
        if (scene) this.update(args.state, args.flowerDefs, args.wrapColors, args.ribbonColors);
        if (this.onModelChange) this.onModelChange();
      };
      loadModel(url, gltf => {
        const root = gltf.scene;
        finish(root && root.getObjectByProperty("isMesh", true) ? root : null);
      }, undefined, () => finish(null));
    }
  };

  Visualizer.prototype.retryFlowers = function () {
    const args = this.lastUpdateArgs;
    if (!args) return;
    if (this.glbBouquet.failed) {
      this.bouquetGroup.remove(this.glbBouquet.group);
      this.glbBouquet = loadBlenderBouquetModel(this);
      this.bouquetGroup.add(this.glbBouquet.group);
      this.updatePackaging(args.state, args.wrapColors, args.ribbonColors);
    }
    for (const {type} of args.state.stems) {
      if (this.modelStates[type] === "failed") delete this.modelStates[type];
    }
    this.loadFlowers(args.state.stems);
    if (this.onModelChange) this.onModelChange();
  };

  return {
    isSupported: isSupported,
    Visualizer: Visualizer,
    applyStemTransform: applyStemTransform,
    hasFlowerModel: function (type) { return Boolean(flowerBuilders[type]); }
  };
});
