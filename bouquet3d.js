/**
 * LoVe Gift Shop - Procedural 3D Bouquet Visualizer (Three.js)
 * -----------------------------------------------------------
 * Procedural 3D geometry engine for hand-tied bouquets:
 * - Rose, Tulip, Sunflower, Daisy, Lily, Eucalyptus
 * - Wrapping cone, layered paper lapels, satin ribbon bow
 * - Dynamic 3D pinned greeting card with CanvasTexture
 * - Gentle swaying wind animation & 360-degree pointer drag rotation
 * - prefers-reduced-motion support & automatic WebGL fallback
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Bouquet3D = factory();
  }
})(typeof window !== "undefined" ? window : this, function () {
  "use strict";

  // Check both Three.js library and WebGL availability safely
  function isSupported() {
    try {
      if (typeof window === "undefined") return false;
      if (typeof THREE === "undefined" || !THREE.WebGLRenderer || !THREE.Scene) {
        return false;
      }
      var canvas = document.createElement("canvas");
      return !!(
        window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
      );
    } catch (e) {
      return false;
    }
  }

  // Safe object disposal to prevent WebGL memory leaks
  function disposeHierarchy(node) {
    if (!node) return;
    for (var i = node.children.length - 1; i >= 0; i--) {
      disposeHierarchy(node.children[i]);
    }
    if (node.geometry && typeof node.geometry.dispose === "function") {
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

  // -------------------------------------------------------------------------
  // Procedural 3D Flower Builders
  // -------------------------------------------------------------------------

  // Shared reusable material cache / palette
  var stemGreen = 0x2e5927;
  var stemDark = 0x1f3f1a;
  var leafGreen = 0x3d6e32;
  var eucaSage = 0x6b9071;
  var eucaStem = 0x4a6b50;

  // Shared plush chenille/velvet material helper for all handmade pipe-cleaner flowers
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

  // A softly cupped petal surface that catches light from more than one angle.
  function createCurvedPetal(length, halfWidth, material, cupDepth, ridgeHeight) {
    var rows = 14;
    var columns = 12;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var row = 0; row <= rows; row++) {
      var t = row / rows;
      var taper = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.82))), 0.62);
      var width = halfWidth * Math.max(0.12, taper);

      for (var column = 0; column <= columns; column++) {
        var across = (column / columns) * 2 - 1;
        var curve = Math.sin(Math.PI * t);
        var z = ridgeHeight * curve * (1 - across * across) - cupDepth * curve * across * across;
        positions.push(across * width, t * length, z);
        uvs.push((across + 1) * 0.5, t);
      }
    }

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < columns; c++) {
        var a = r * (columns + 1) + c;
        var b = a + columns + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }

  function createStem(length, radiusTop, radiusBottom) {
    var geom = new THREE.CylinderGeometry(
      radiusTop || 0.12,
      radiusBottom || 0.14,
      length || 10,
      10
    );
    // Move pivot to bottom of stem
    geom.translate(0, (length || 10) / 2, 0);
    var mat = new THREE.MeshStandardMaterial({
      color: stemGreen,
      roughness: 0.65,
      metalness: 0.05
    });
    return new THREE.Mesh(geom, mat);
  }

  function createLeaf(scaleX, scaleY, scaleZ) {
    var mat = new THREE.MeshStandardMaterial({
      color: leafGreen,
      roughness: 0.6,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    var mesh = createCurvedPetal(2.8, 0.42, mat, 0.12, 0.08);
    mesh.scale.set(scaleX || 0.8, scaleY || 0.8, scaleZ || 0.8);
    return mesh;
  }

  function applyStemTransform(flower, stem) {
    var stemLen = Number.isFinite(stem.scale) ? Math.max(0.75, Math.min(1.25, stem.scale)) : 1;
    var sizeScale = Number.isFinite(stem.sizeScale) ? Math.max(0.75, Math.min(1.35, stem.sizeScale)) : 1;
    var yPos = Math.max(-0.85, Math.min(1.2, (stem.y || 0) + (stemLen - 1) * 2.4));
    flower.position.set(stem.x || 0, yPos, stem.z || 0);
    flower.rotation.set(stem.rotationX || 0, stem.rotation || 0, stem.tilt || 0);
    flower.scale.setScalar(sizeScale);
    return flower;
  }

  // Cylindrical barrel-cupped + 3D rolled-over ruffled-lip chenille rose petal builder (matching assets/images/rose.png)
  function createRoseChenillePetal(cupHeight, arcSpan, radius, material, opts) {
    var o = opts || {};
    var ribCount = o.ribCount !== undefined ? o.ribCount : 5.5;
    var ribAmp = o.ribAmp !== undefined ? o.ribAmp : 0.048;
    var edgeCup = o.edgeCup !== undefined ? o.edgeCup : 0.12;
    var rollRadius = o.rollRadius !== undefined ? o.rollRadius : 0.19;
    var lipFlare = o.lipFlare !== undefined ? o.lipFlare : 0.16;
    var ruffleAmp = o.ruffleAmp !== undefined ? o.ruffleAmp : 0.042;
    var rows = 22;
    var columns = 20;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var row = 0; row <= rows; row++) {
      var s = row / rows;
      var isRoll = s > 0.7;
      var u = isRoll ? 1.0 : s / 0.7;
      var v = isRoll ? (s - 0.7) / 0.3 : 0.0;

      // Broad barrel petal width (stays wide across the rolled top instead of pinching to a pointed tip)
      var baseSpread = 0.58 + 0.42 * Math.pow(Math.sin(Math.min(1, u * 0.85 + 0.15) * Math.PI * 0.5), 0.45);
      var lipRound = 1.0 - 0.14 * v * v;
      var halfAngle = 0.5 * arcSpan * baseSpread * lipRound;

      // Plump rounded barrel belly from base up to neck
      var barrel = 0.66 + 0.4 * Math.sin(u * Math.PI * 0.76 + 0.2);

      for (var column = 0; column <= columns; column++) {
        var across = (column / columns) * 2 - 1;
        var cornerSoft = 1.0 - 0.14 * Math.pow(Math.abs(across), 2.4);
        var theta = across * halfAngle;

        // Thick lengthwise pipe-cleaner ribs up the cup wall
        var rib = ribAmp * Math.cos(across * Math.PI * ribCount) * (0.35 + 0.65 * Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.82));
        var cupIn = -edgeCup * Math.pow(Math.abs(across), 1.8) * (1 - v * 0.4);

        var rNeck = radius * barrel + cupIn + rib;
        var yNeck = u * cupHeight * cornerSoft;

        var r = rNeck;
        var y = yNeck;
        if (isRoll) {
          var phi = v * Math.PI * 0.92;
          var ruffle = ruffleAmp * Math.cos(across * Math.PI * 4.5) * Math.sin(v * Math.PI * 0.9);
          var cornerRoll = 0.72 + 0.28 * (1 - across * across);
          r = rNeck + (rollRadius * (1 - Math.cos(phi)) + lipFlare * v) * cornerRoll + ruffle;
          y = yNeck + rollRadius * Math.sin(phi) * cornerRoll + ruffle * 0.4;
        }

        positions.push(Math.sin(theta) * r, y, Math.cos(theta) * r);
        uvs.push((across + 1) * 0.5, s);
      }
    }

    for (var rIdx = 0; rIdx < rows; rIdx++) {
      for (var cIdx = 0; cIdx < columns; cIdx++) {
        var a = rIdx * (columns + 1) + cIdx;
        var b = a + columns + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }

  // 1. ROSE BUILDER (Authentic handmade chenille barrel-goblet rose: plump vertical-ribbed cup + thick 3D rolled ruffled collar + coiled bud + fluffy green calyx & upper stem leaves matching assets/images/rose.png)
  function buildRose(variantColorHex) {
    var group = new THREE.Group();
    var stemLen = 10.4;
    var bumpTex = createChenilleFiberTexture();
    var stem = createStem(stemLen, 0.11, 0.13);
    group.add(stem);

    // Opposite herringbone chenille rose leaves positioned just below the calyx (matching assets/images/rose.png)
    var leafMat = new THREE.MeshStandardMaterial({
      color: 0x4b7d2c,
      roughness: 0.91,
      metalness: 0.02,
      bumpMap: bumpTex,
      bumpScale: 0.06,
      side: THREE.DoubleSide
    });
    var roseLeafLeft = createChenilleLeaf(2.05, 0.58, leafMat);
    roseLeafLeft.position.set(-0.09, 8.15, 0.05);
    roseLeafLeft.rotation.set(0.2, 0.25, 1.18);
    group.add(roseLeafLeft);

    var roseLeafRight = createChenilleLeaf(2.0, 0.56, leafMat);
    roseLeafRight.position.set(0.09, 8.2, 0.05);
    roseLeafRight.rotation.set(0.18, -0.25, -1.16);
    group.add(roseLeafRight);

    // Rose head group positioned at top of stem, gently angled so viewer sees both plump ribbed barrel & fluffy rolled top whorls
    var head = new THREE.Group();
    head.position.y = stemLen;
    head.rotation.x = 0.3;

    // Plump green chenille receptacle base + 5 fluffy curved green chenille calyx loops sticking out under the cup
    var sepalMat = createChenilleMaterial(0x558b35, { roughness: 0.93, bumpScale: 0.055 });
    var receptacleGeom = new THREE.SphereGeometry(0.56, 14, 10);
    receptacleGeom.scale(1.15, 0.62, 1.15);
    var receptacle = new THREE.Mesh(receptacleGeom, sepalMat);
    receptacle.position.y = 0.02;
    head.add(receptacle);

    var roseSepalCount = 5;
    for (var s = 0; s < roseSepalCount; s++) {
      var sAngle = (s * Math.PI * 2) / roseSepalCount + 0.32;
      var sepal = createRibbedChenillePetal(1.38, 0.38, sepalMat, {
        ribCount: 2.5,
        ribAmp: 0.036,
        cupDepth: 0.12,
        tipCurve: 0.38,
        roundness: 0.36
      });
      sepal.position.set(Math.sin(sAngle) * 0.38, 0.04, Math.cos(sAngle) * 0.38);
      sepal.rotation.y = sAngle;
      sepal.rotation.x = 1.32;
      head.add(sepal);
    }

    // Hue-true velvety chenille shades (keeps red true deep crimson, pink soft rose, white creamy, blue rich)
    var baseCol = toHex(variantColorHex || 0x8c0b1c);
    var colMid = new THREE.Color(baseCol);
    var hsl = { h: 0, s: 0, l: 0 };
    colMid.getHSL(hsl);
    var colDeep = hsl.l > 0.85
      ? new THREE.Color(baseCol).lerp(new THREE.Color(0xe2d8c9), 0.36)
      : new THREE.Color(baseCol).offsetHSL(0, 0.06, -0.1);
    var colOuter = hsl.l > 0.85
      ? new THREE.Color(baseCol)
      : new THREE.Color(baseCol).offsetHSL(0, -0.02, 0.04);

    var matCore = createChenilleMaterial(colDeep.getHex(), { roughness: 0.92, bumpScale: 0.052 });
    var matInner = createChenilleMaterial(colMid.getHex(), { roughness: 0.91, bumpScale: 0.055 });
    var matOuter = createChenilleMaterial(colOuter.getHex(), { roughness: 0.9, bumpScale: 0.058 });

    // Coiled spiral center bud (plump rolled chenille tufts nestled inside the cup mouth)
    var roseSpiralCenter = new THREE.Group();
    var centerBase = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 10), matCore);
    centerBase.scale.set(1.05, 0.95, 1.05);
    centerBase.position.y = 0.56;
    roseSpiralCenter.add(centerBase);

    for (var sp = 0; sp < 3; sp++) {
      var spYaw = (sp * Math.PI * 2) / 3 + 0.15;
      var budPetal = createRoseChenillePetal(1.08, 2.35, 0.34 + sp * 0.045, matCore, {
        ribCount: 4,
        ribAmp: 0.035,
        edgeCup: 0.08,
        rollRadius: 0.14,
        lipFlare: 0.05,
        ruffleAmp: 0.028
      });
      budPetal.position.y = 0.18;
      budPetal.rotation.y = spYaw;
      roseSpiralCenter.add(budPetal);
    }
    head.add(roseSpiralCenter);

    // Whorl 1: 4 inner rolled-rim petals
    for (var i = 0; i < 4; i++) {
      var a1 = (i * Math.PI * 2) / 4 + 0.42;
      var p1 = createRoseChenillePetal(1.16, 1.95, 0.56 + (i % 2) * 0.035, matInner, {
        ribCount: 4.5,
        ribAmp: 0.042,
        edgeCup: 0.1,
        rollRadius: 0.17,
        lipFlare: 0.1,
        ruffleAmp: 0.035
      });
      p1.position.y = 0.12;
      p1.rotation.y = a1;
      head.add(p1);
    }

    // Whorl 2: 5 plump mid-cup rolled-collar petals
    for (var j = 0; j < 5; j++) {
      var a2 = (j * Math.PI * 2) / 5 + 0.78;
      var p2 = createRoseChenillePetal(1.22, 1.72, 0.78 + (j % 2) * 0.04, matInner, {
        ribCount: 5.5,
        ribAmp: 0.048,
        edgeCup: 0.12,
        rollRadius: 0.2,
        lipFlare: 0.15,
        ruffleAmp: 0.042
      });
      p2.position.y = 0.06;
      p2.rotation.y = a2;
      head.add(p2);
    }

    // Whorl 3: 6 broad barrel-plump outer chenille petals forming the thick rolled ruffled collar of rose.png
    for (var k = 0; k < 6; k++) {
      var a3 = (k * Math.PI * 2) / 6 + 0.2;
      var p3 = createRoseChenillePetal(1.2, 1.56, 0.98 + (k % 2) * 0.045, matOuter, {
        ribCount: 6,
        ribAmp: 0.052,
        edgeCup: 0.14,
        rollRadius: 0.22,
        lipFlare: 0.2,
        ruffleAmp: 0.048
      });
      p3.position.y = 0.02;
      p3.rotation.y = a3;
      head.add(p3);
    }

    group.add(head);
    return group;
  }

  // Ribbed pipe-cleaner petal helper (authentic lengthwise chenille ridges)
  function createRibbedChenillePetal(length, halfWidth, material, opts) {
    var o = opts || {};
    var ribCount = o.ribCount !== undefined ? o.ribCount : 4;
    var ribAmp = o.ribAmp !== undefined ? o.ribAmp : 0.042;
    var cupDepth = o.cupDepth !== undefined ? o.cupDepth : 0.16;
    var tipCurve = o.tipCurve !== undefined ? o.tipCurve : 0.18;
    var roundness = o.roundness !== undefined ? o.roundness : 0.56;
    var rows = 16;
    var columns = 16;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var row = 0; row <= rows; row++) {
      var t = row / rows;
      var taper = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.76))), roundness);
      var width = halfWidth * Math.max(0.14, taper);

      for (var column = 0; column <= columns; column++) {
        var across = (column / columns) * 2 - 1;
        var curve = Math.sin(Math.PI * t);
        var rib = ribAmp * Math.cos(across * Math.PI * ribCount) * curve;
        var cup = -cupDepth * curve * across * across;
        var arch = Math.sin(t * Math.PI * 0.85) * 0.14 - Math.pow(t, 2.2) * tipCurve;
        positions.push(across * width, t * length, arch + cup + rib);
        uvs.push((across + 1) * 0.5, t);
      }
    }

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < columns; c++) {
        var a = r * (columns + 1) + c;
        var b = a + columns + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }

  // 2. TULIP BUILDER (Real handmade ribbed chenille closed teardrop bud + 2 upright leaves)
  function buildTulip(variantColorHex) {
    var group = new THREE.Group();
    var stemLen = 10.6;
    var stem = createStem(stemLen, 0.11, 0.13);
    group.add(stem);

    // 2 long slender upright green chenille leaves framing both sides (matching imgi_30)
    var leafMat = createChenilleMaterial(0x3b6e28, { roughness: 0.9, bumpScale: 0.05 });
    var tulipLeafLeft = createRibbedChenillePetal(5.8, 0.32, leafMat, { ribCount: 2, ribAmp: 0.03, cupDepth: 0.12, tipCurve: 0.32 });
    tulipLeafLeft.position.set(-0.14, 5.2, 0.06);
    tulipLeafLeft.rotation.set(0.12, 0.18, 0.42);
    group.add(tulipLeafLeft);

    var tulipLeafRight = createRibbedChenillePetal(5.6, 0.32, leafMat, { ribCount: 2, ribAmp: 0.03, cupDepth: 0.12, tipCurve: 0.32 });
    tulipLeafRight.position.set(0.14, 5.2, 0.06);
    tulipLeafRight.rotation.set(0.12, -0.18, -0.42);
    group.add(tulipLeafRight);

    // Closed plump ribbed chenille teardrop tulip bud
    var head = new THREE.Group();
    head.position.y = stemLen;

    var tulipCol = toHex(variantColorHex || 0xe91e63);
    var tulipMat = createChenilleMaterial(tulipCol, { roughness: 0.9, bumpScale: 0.05 });

    // Inner plump core so bud never looks hollow from top
    var coreGeom = new THREE.SphereGeometry(0.56, 14, 12);
    coreGeom.scale(0.85, 1.38, 0.85);
    var core = new THREE.Mesh(coreGeom, tulipMat);
    core.position.y = 0.82;
    head.add(core);

    // 3 Inner tightly cupped ribbed petals
    for (var i = 0; i < 3; i++) {
      var a1 = (i * Math.PI * 2) / 3;
      var p1 = createRibbedChenillePetal(1.78, 0.58, tulipMat, { ribCount: 3.5, ribAmp: 0.045, cupDepth: 0.32, tipCurve: -0.26, roundness: 0.5 });
      p1.position.set(Math.sin(a1) * 0.24, 0.04, Math.cos(a1) * 0.24);
      p1.rotation.y = a1;
      p1.rotation.x = -0.06;
      head.add(p1);
    }

    // 3 Outer overlapping ribbed petals hugging the teardrop bud
    for (var j = 0; j < 3; j++) {
      var a2 = (j * Math.PI * 2) / 3 + Math.PI / 3;
      var p2 = createRibbedChenillePetal(1.88, 0.64, tulipMat, { ribCount: 4, ribAmp: 0.048, cupDepth: 0.36, tipCurve: -0.22, roundness: 0.48 });
      p2.position.set(Math.sin(a2) * 0.32, 0.0, Math.cos(a2) * 0.32);
      p2.rotation.y = a2;
      p2.rotation.x = -0.02;
      head.add(p2);
    }

    // Green stem collar
    var baseRingGeom = new THREE.CylinderGeometry(0.28, 0.14, 0.38, 10);
    var baseRing = new THREE.Mesh(baseRingGeom, leafMat);
    baseRing.position.y = -0.1;
    head.add(baseRing);

    group.add(head);
    return group;
  }

  // 3. SUNFLOWER BUILDER (Realistic handmade chenille / pipe-cleaner sunflower)
  function createChenilleSunflowerPetal(length, halfWidth, material, options) {
    var opts = options || {};
    var cupArch = opts.cupArch !== undefined ? opts.cupArch : 0.22;
    var tipDroop = opts.tipDroop !== undefined ? opts.tipDroop : 0.34;
    var baseColor = new THREE.Color(opts.baseColor !== undefined ? opts.baseColor : 0xffb703);
    var rimColor = new THREE.Color(opts.rimColor !== undefined ? opts.rimColor : 0xe67700);
    var rows = 16;
    var columns = 14;
    var positions = [];
    var colors = [];
    var indices = [];
    var tmpColor = new THREE.Color();

    for (var row = 0; row <= rows; row++) {
      var t = row / rows;
      var taper = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.72))), 0.56);
      var width = halfWidth * Math.max(0.08, taper);

      for (var column = 0; column <= columns; column++) {
        var across = (column / columns) * 2 - 1;
        var curve = Math.sin(Math.PI * t);
        var rib = 0.032 * Math.cos(across * Math.PI * 3.5) * curve;
        var cup = 0.11 * curve * (1 - across * across);
        var archZ = Math.sin(t * Math.PI * 0.85) * cupArch - Math.pow(t, 2.2) * tipDroop;
        positions.push(across * width, t * length, archZ + cup + rib);

        var edgeMix = Math.min(1, Math.pow(Math.abs(across), 1.6) * 0.65 + Math.pow(t, 2.0) * 0.45);
        tmpColor.copy(baseColor).lerp(rimColor, edgeMix);
        colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < columns; c++) {
        var a = r * (columns + 1) + c;
        var b = a + columns + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }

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

  function createChenilleLeaf(length, halfWidth, material) {
    var rows = 28;
    var columns = 16;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var row = 0; row <= rows; row++) {
      var t = row / rows;
      var baseTaper = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.72))), 0.58);
      var scallop = 0.09 * Math.abs(Math.sin(t * Math.PI * 8)) * Math.sin(Math.PI * t);
      var width = halfWidth * Math.max(0.06, baseTaper) + scallop;

      for (var column = 0; column <= columns; column++) {
        var across = (column / columns) * 2 - 1;
        var curve = Math.sin(Math.PI * t);
        // Herringbone V-chevron ribs angled outward toward leaf tip
        var vCoord = t * 8 - Math.abs(across) * 2.4;
        var ribZ = 0.055 * Math.cos(vCoord * Math.PI * 2) * curve;
        var midribZ = 0.06 * Math.exp(-across * across * 18) * curve;
        var archZ = Math.sin(t * Math.PI * 0.85) * 0.14 - Math.pow(t, 2.1) * 0.22;
        positions.push(across * width, t * length, archZ + ribZ + midribZ);
        uvs.push((across + 1) * 0.5, t);
      }
    }

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < columns; c++) {
        var a = r * (columns + 1) + c;
        var b = a + columns + 1;
        var d = a + 1;
        var next = b + 1;
        indices.push(a, d, b, d, next, b);
      }
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }

  function buildSunflower(variantColorHex) {
    var group = new THREE.Group();
    var stemLen = 10.8;
    var bumpTex = createChenilleFiberTexture();

    // Wrapped matte dark-green chenille stem extending into calyx joint
    var stemGeom = new THREE.CylinderGeometry(0.11, 0.13, stemLen + 0.08, 10);
    stemGeom.translate(0, (stemLen + 0.08) / 2, 0);
    var stemMat = new THREE.MeshStandardMaterial({
      color: 0x2b5320,
      roughness: 0.94,
      metalness: 0.02,
      bumpMap: bumpTex,
      bumpScale: 0.04
    });
    var stem = new THREE.Mesh(stemGeom, stemMat);
    group.add(stem);

    // 2 broad herringbone chenille leaves just below the flower head (visible above wrapper rim)
    var leafMat = new THREE.MeshStandardMaterial({
      color: 0x2f5e24,
      roughness: 0.92,
      metalness: 0.02,
      bumpMap: bumpTex,
      bumpScale: 0.06,
      side: THREE.DoubleSide
    });
    var sunflowerLeafLeft = createChenilleLeaf(2.65, 0.62, leafMat);
    sunflowerLeafLeft.position.set(-0.08, 6.45, 0.04);
    sunflowerLeafLeft.rotation.set(0.26, 0.42, 0.98);
    group.add(sunflowerLeafLeft);

    var sunflowerLeafRight = createChenilleLeaf(2.55, 0.58, leafMat);
    sunflowerLeafRight.position.set(0.08, 6.95, 0.04);
    sunflowerLeafRight.rotation.set(0.24, -0.4, -0.95);
    group.add(sunflowerLeafRight);

    // Flower head group pivoted at stem-calyx joint, tilted slightly upward
    var head = new THREE.Group();
    head.position.set(0, stemLen, 0);
    head.rotation.x = -0.64;

    // Fluffy coiled dark-brown center dome
    var discBaseGeom = new THREE.SphereGeometry(0.88, 20, 14);
    discBaseGeom.scale(1, 1, 0.36);
    var discBaseMat = new THREE.MeshStandardMaterial({
      color: 0x321b12,
      roughness: 0.96,
      metalness: 0.02
    });
    var discBase = new THREE.Mesh(discBaseGeom, discBaseMat);
    discBase.position.z = 0.46;
    head.add(discBase);

    var nubMat1 = new THREE.MeshStandardMaterial({ color: 0x3b2116, roughness: 0.96, metalness: 0.02 });
    var nubMat2 = new THREE.MeshStandardMaterial({ color: 0x29150d, roughness: 0.97, metalness: 0.02 });
    var nubGeom = new THREE.SphereGeometry(0.155, 8, 6);
    nubGeom.scale(1.15, 0.9, 0.85);
    var goldenAngle = 2.39996323;
    var nubCount = 34;
    for (var n = 0; n < nubCount; n++) {
      var nr = 0.78 * Math.sqrt((n + 0.5) / nubCount);
      var na = n * goldenAngle;
      var nz = 0.54 + (1 - (nr / 0.82) * (nr / 0.82)) * 0.24;
      var nub = new THREE.Mesh(nubGeom, n % 2 === 0 ? nubMat1 : nubMat2);
      nub.position.set(Math.cos(na) * nr, Math.sin(na) * nr, nz);
      nub.rotation.z = na;
      head.add(nub);
    }

    // Two staggered tiers of broad, cupped, warm-rimmed chenille petals (7 + 7)
    var baseHex = toHex(variantColorHex || 0xffb703);
    var isPinkSunflower = baseHex === 0xf497b6 || baseHex === 0xf8bbd0;
    var rimHex = new THREE.Color(baseHex).lerp(new THREE.Color(isPinkSunflower ? 0xd84b7e : 0xe67700), 0.68).getHex();
    var petalMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    var tierCount = 7;
    // Inner ray layer (cupped slightly forward)
    for (var i = 0; i < tierCount; i++) {
      var a = (i * Math.PI * 2) / tierCount;
      var pInner = createChenilleSunflowerPetal(1.72, 0.62, petalMat, {
        cupArch: 0.24,
        tipDroop: 0.28,
        baseColor: baseHex,
        rimColor: rimHex
      });
      pInner.position.set(Math.sin(a) * 0.74, Math.cos(a) * 0.74, 0.46);
      pInner.rotation.z = -a;
      pInner.rotation.x = 0.24;
      head.add(pInner);
    }
    // Outer ray layer (staggered, broader, graceful outward droop)
    for (var j = 0; j < tierCount; j++) {
      var aj = (j * Math.PI * 2) / tierCount + Math.PI / tierCount;
      var pOuter = createChenilleSunflowerPetal(1.92, 0.68, petalMat, {
        cupArch: 0.20,
        tipDroop: 0.42,
        baseColor: baseHex,
        rimColor: rimHex
      });
      pOuter.position.set(Math.sin(aj) * 0.82, Math.cos(aj) * 0.82, 0.34);
      pOuter.rotation.z = -aj;
      pOuter.rotation.x = -0.02;
      head.add(pOuter);
    }

    // Back Calyx: 6 plump green chenille sepal loops + seamless stem-collar joint
    var calyxMat = new THREE.MeshStandardMaterial({
      color: 0x3a6b28,
      roughness: 0.92,
      metalness: 0.02,
      bumpMap: bumpTex,
      bumpScale: 0.05
    });
    var sepalGeom = new THREE.SphereGeometry(0.29, 10, 8);
    sepalGeom.scale(1.18, 2.35, 0.7);
    var calyxCount = 6;
    for (var k = 0; k < calyxCount; k++) {
      var ak = (k * Math.PI * 2) / calyxCount;
      var sepal = new THREE.Mesh(sepalGeom, calyxMat);
      sepal.position.set(Math.sin(ak) * 0.62, Math.cos(ak) * 0.62, 0.2);
      sepal.rotation.z = -ak;
      sepal.rotation.x = 0.48;
      head.add(sepal);
    }

    var collarGeom = new THREE.CylinderGeometry(0.26, 0.14, 0.44, 10);
    var collar = new THREE.Mesh(collarGeom, calyxMat);
    collar.position.set(0, 0, 0.10);
    collar.rotation.x = Math.PI / 2;
    head.add(collar);

    var jointGeom = new THREE.SphereGeometry(0.16, 10, 8);
    var joint = new THREE.Mesh(jointGeom, calyxMat);
    joint.position.set(0, 0, -0.02);
    head.add(joint);

    group.add(head);
    return group;
  }

  // 4. DAISY BUILDER (Real handmade 7-petal plump chenille daisy matching imgi_45)
  function buildDaisy(variantColorHex) {
    var group = new THREE.Group();
    var stemLen = 10.6;
    var stem = createStem(stemLen, 0.09, 0.11);
    group.add(stem);

    var leaf = createLeaf(0.52, 0.56, 0.52);
    leaf.position.set(0.12, 6.2, -0.04);
    leaf.rotation.set(-0.2, 0.3, -0.82);
    group.add(leaf);

    var head = new THREE.Group();
    head.position.y = stemLen;
    head.rotation.x = -0.25;

    // Coiled golden-orange chenille center button
    var eyeGeom = new THREE.SphereGeometry(0.46, 16, 12);
    eyeGeom.scale(1.0, 1.0, 0.52);
    var eyeMat = createChenilleMaterial(0xffa700, { roughness: 0.92, bumpScale: 0.05 });
    var eye = new THREE.Mesh(eyeGeom, eyeMat);
    eye.position.z = 0.12;
    head.add(eye);

    var swirlGeom = new THREE.TorusGeometry(0.22, 0.09, 8, 18);
    var swirlMat = createChenilleMaterial(0xfb8500, { roughness: 0.94, bumpScale: 0.05 });
    var swirl = new THREE.Mesh(swirlGeom, swirlMat);
    swirl.position.z = 0.28;
    head.add(swirl);

    // 7 plump rounded chenille loop petals (matching imgi_45)
    var rawDaisyCol = toHex(variantColorHex || 0xfff8ee);
    var daisyCol = rawDaisyCol === 0xffffff ? 0xfff8ee : rawDaisyCol;
    var petalMat = createChenilleMaterial(daisyCol, { roughness: 0.9, bumpScale: 0.05 });

    var daisyPetalCount = 7;
    for (var i = 0; i < daisyPetalCount; i++) {
      var a = (i * Math.PI * 2) / daisyPetalCount;
      var p = createRibbedChenillePetal(1.38, 0.44, petalMat, { ribCount: 2.5, ribAmp: 0.04, cupDepth: 0.08, tipCurve: 0.12, roundness: 0.42 });
      p.position.set(Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0.04);
      p.rotation.z = -a;
      p.rotation.x = 0.08;
      head.add(p);
    }

    // Small green backing calyx
    var calyxMat = createChenilleMaterial(0x3a6b28, { roughness: 0.92 });
    var calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.14, 0.26, 10), calyxMat);
    calyx.position.z = -0.14;
    calyx.rotation.x = Math.PI / 2;
    head.add(calyx);

    group.add(head);
    return group;
  }

  // 5. LILY BUILDER (Real handmade 6-petal broad ribbed chenille star lily + white pearl cluster matching imgi_16)
  function buildLily(variantColorHex) {
    var group = new THREE.Group();
    var stemLen = 11.0;
    var stem = createStem(stemLen, 0.11, 0.13);
    group.add(stem);

    var leaf = createLeaf(0.62, 0.78, 0.62);
    leaf.position.set(-0.12, 6.4, 0.08);
    leaf.rotation.set(0.22, -0.4, 0.88);
    group.add(leaf);

    var head = new THREE.Group();
    head.position.y = stemLen;
    head.rotation.x = -0.22;

    var lilyCol = toHex(variantColorHex || 0xf8bbd0);
    var lilyMat = createChenilleMaterial(lilyCol, { roughness: 0.9, bumpScale: 0.05 });

    // 6 broad ribbed chenille star petals (3 inner + 3 outer staggered)
    for (var i = 0; i < 6; i++) {
      var a = (i * Math.PI * 2) / 6;
      var isOuter = i % 2 === 0;
      var p = createRibbedChenillePetal(isOuter ? 2.15 : 1.98, isOuter ? 0.56 : 0.50, lilyMat, {
        ribCount: 3.5,
        ribAmp: 0.045,
        cupDepth: 0.14,
        tipCurve: 0.28,
        roundness: 0.52
      });
      p.position.set(Math.sin(a) * 0.22, Math.cos(a) * 0.22, isOuter ? 0.04 : 0.12);
      p.rotation.z = -a;
      p.rotation.x = isOuter ? 0.16 : 0.26;
      head.add(p);
    }

    // Tight cluster of tiny white pearl-tipped stamens in the center (matching imgi_16)
    var lilyPearlCluster = new THREE.Group();
    var pearlMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.28, metalness: 0.08 });
    var stemThinMat = new THREE.MeshStandardMaterial({ color: 0xf7e9ed, roughness: 0.75 });
    for (var k = 0; k < 6; k++) {
      var sa = (k * Math.PI * 2) / 6;
      var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 6), stemThinMat);
      stalk.position.set(Math.sin(sa) * 0.12, Math.cos(sa) * 0.12, 0.26);
      stalk.rotation.x = Math.PI / 2 - 0.15;
      stalk.rotation.z = -sa;
      lilyPearlCluster.add(stalk);

      var pearl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), pearlMat);
      pearl.position.set(Math.sin(sa) * 0.18, Math.cos(sa) * 0.18, 0.46);
      lilyPearlCluster.add(pearl);
    }
    head.add(lilyPearlCluster);

    group.add(head);
    return group;
  }

  // 6. POPPY BUILDER (Real handmade 5-petal broad ribbed saucer poppy + white coiled center & white pearls matching imgi_20)
  function buildPoppy(variantColorHex) {
    var group = new THREE.Group();
    var stem = createStem(10.5, 0.11, 0.13);
    group.add(stem);

    var leaf = createLeaf(0.65, 0.75, 0.65);
    leaf.position.set(-0.12, 6.2, 0.05);
    leaf.rotation.set(0.25, 0.35, 0.85);
    group.add(leaf);

    var head = new THREE.Group();
    head.position.y = 10.5;
    head.rotation.x = -0.28;

    var color = toHex(variantColorHex || 0xf8bbd0);
    var petalMat = createChenilleMaterial(color, { roughness: 0.9, bumpScale: 0.052 });

    // 5 wide, rounded, deeply ribbed chenille saucer petals
    for (var i = 0; i < 5; i++) {
      var angle = (i * Math.PI * 2) / 5;
      var petal = createRibbedChenillePetal(2.05, 0.88, petalMat, {
        ribCount: 5,
        ribAmp: 0.05,
        cupDepth: 0.22,
        tipCurve: -0.18,
        roundness: 0.38
      });
      petal.position.set(Math.sin(angle) * 0.34, Math.cos(angle) * 0.34, 0.06 + (i % 2) * 0.04);
      petal.rotation.z = -angle;
      petal.rotation.x = 0.32;
      head.add(petal);
    }

    // White coiled swirl center button (matching imgi_20)
    var poppyCenterWhite = new THREE.Group();
    var whiteCenterMat = createChenilleMaterial(0xfffdf8, { roughness: 0.92, bumpScale: 0.045 });
    var baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.18, 20), whiteCenterMat);
    baseDisc.rotation.x = Math.PI / 2;
    baseDisc.position.z = 0.24;
    poppyCenterWhite.add(baseDisc);

    var coilOuter = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 20), whiteCenterMat);
    coilOuter.position.z = 0.33;
    poppyCenterWhite.add(coilOuter);

    var coilInner = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.075, 8, 16), whiteCenterMat);
    coilInner.position.z = 0.35;
    poppyCenterWhite.add(coilInner);

    // Delicate white pearl-tipped stamens radiating around the white center
    var pearlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.08 });
    for (var j = 0; j < 10; j++) {
      var a = (j * Math.PI * 2) / 10;
      var filament = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), pearlMat);
      filament.position.set(Math.sin(a) * 0.56, Math.cos(a) * 0.56, 0.36);
      filament.rotation.z = -a;
      filament.rotation.x = 0.45;
      poppyCenterWhite.add(filament);

      var tip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), pearlMat);
      tip.position.set(Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0.44);
      poppyCenterWhite.add(tip);
    }
    head.add(poppyCenterWhite);

    group.add(head);
    return group;
  }

  // 7. LAVENDER BUILDER (Real handmade tightly braided chenille tapered spike matching canva_lily_purple_150)
  function buildLavender(variantColorHex) {
    var group = new THREE.Group();
    var stemLen = 11.4;
    group.add(createStem(stemLen, 0.08, 0.10));

    for (var side = -1; side <= 1; side += 2) {
      var leaf = createLeaf(0.4, 0.62, 0.4);
      leaf.position.set(side * 0.18, 5.2 + side * 0.3, 0);
      leaf.rotation.set(0.12, 0.2, side * 0.78);
      group.add(leaf);
    }

    var color = toHex(variantColorHex || 0x9575cd);
    var bloomMat = createChenilleMaterial(color, { roughness: 0.94, bumpScale: 0.06 });
    var lavenderBraidCount = 24;
    for (var i = 0; i < lavenderBraidCount; i++) {
      var t = i / (lavenderBraidCount - 1);
      var r = 0.34 * (1 - t * 0.52);
      var coil = new THREE.Mesh(new THREE.TorusGeometry(r, 0.13 * (1 - t * 0.3), 8, 12), bloomMat);
      coil.position.set(Math.sin(i * 1.4) * 0.05, 7.6 + t * 3.7, Math.cos(i * 1.4) * 0.05);
      coil.rotation.set(Math.PI / 2 + 0.28, i * 0.9, 0.22);
      group.add(coil);
    }
    return group;
  }

  // 6. EUCALYPTUS BUILDER
  function buildEucalyptus(variantColorHex) {
    var group = new THREE.Group();
    var stemLen = 11.5;
    var stemGeom = new THREE.CylinderGeometry(0.08, 0.11, stemLen, 8);
    stemGeom.translate(0, stemLen / 2, 0);
    var stemMat = new THREE.MeshStandardMaterial({
      color: eucaStem,
      roughness: 0.7,
      metalness: 0.05
    });
    group.add(new THREE.Mesh(stemGeom, stemMat));

    // Pairs of softly cupped sage-green chenille eucalyptus leaves
    var leafCol = toHex(variantColorHex || eucaSage);
    var leafMat = createChenilleMaterial(leafCol, { roughness: 0.9, bumpScale: 0.05 });

    var leafLevels = [3.8, 5.2, 6.6, 8.0, 9.4, 10.7];
    leafLevels.forEach(function (y, idx) {
      var scale = 1.0 - idx * 0.08;
      var l1 = createCurvedPetal(1.18 * scale, 0.56 * scale, leafMat, 0.14, 0.06);
      l1.position.set(-0.22 * scale, y, 0);
      l1.rotation.set(0.28, 0.45, 1.02 + idx * 0.04);
      group.add(l1);

      var l2 = createCurvedPetal(1.14 * scale, 0.54 * scale, leafMat, 0.14, 0.06);
      l2.position.set(0.22 * scale, y + 0.18, 0);
      l2.rotation.set(0.24, -0.45, -1.02 - idx * 0.04);
      group.add(l2);
    });

    return group;
  }

  // 8. GERBERA BUILDER (Real handmade chenille Gerbera daisy: 2 staggered rings of plump ribbed loop petals + fluffy white corona ring + golden center eye matching flowers-21_source-065)
  function buildGerbera(variantColorHex) {
    var group = new THREE.Group();
    var stemLen = 10.6;
    group.add(createStem(stemLen, 0.11, 0.13));

    var leafL = createLeaf(0.62, 0.72, 0.62);
    leafL.position.set(-0.14, 6.1, 0.04);
    leafL.rotation.set(0.24, 0.35, 0.88);
    group.add(leafL);

    var leafR = createLeaf(0.58, 0.68, 0.58);
    leafR.position.set(0.14, 6.6, 0.04);
    leafR.rotation.set(0.22, -0.35, -0.84);
    group.add(leafR);

    var head = new THREE.Group();
    head.position.y = stemLen;
    head.rotation.x = -0.36;

    var color = toHex(variantColorHex || 0xf497b6);
    var petalMat = createChenilleMaterial(color, { roughness: 0.9, bumpScale: 0.05 });

    // Outer ring: 12 plump radiating ribbed chenille loop petals
    var outerCount = 12;
    for (var i = 0; i < outerCount; i++) {
      var aOut = (i * Math.PI * 2) / outerCount;
      var pOut = createRibbedChenillePetal(1.58, 0.34, petalMat, {
        ribCount: 2.5,
        ribAmp: 0.04,
        cupDepth: 0.09,
        tipCurve: 0.08,
        roundness: 0.34
      });
      pOut.position.set(Math.sin(aOut) * 0.48, Math.cos(aOut) * 0.48, 0.06);
      pOut.rotation.z = -aOut;
      pOut.rotation.x = 0.08;
      head.add(pOut);
    }

    // Inner staggered ring: 10 slightly shorter plump chenille petals
    var innerCount = 10;
    for (var j = 0; j < innerCount; j++) {
      var aIn = (j * Math.PI * 2) / innerCount + Math.PI / innerCount;
      var pIn = createRibbedChenillePetal(1.28, 0.31, petalMat, {
        ribCount: 2.5,
        ribAmp: 0.038,
        cupDepth: 0.1,
        tipCurve: 0.05,
        roundness: 0.36
      });
      pIn.position.set(Math.sin(aIn) * 0.44, Math.cos(aIn) * 0.44, 0.15);
      pIn.rotation.z = -aIn;
      pIn.rotation.x = 0.18;
      head.add(pIn);
    }

    // Signature fluffy white coiled chenille corona ring around the center eye
    var whiteCoronaMat = createChenilleMaterial(0xfffdf8, { roughness: 0.93, bumpScale: 0.05 });
    var coronaRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.13, 10, 24), whiteCoronaMat);
    coronaRing.position.z = 0.25;
    head.add(coronaRing);

    // Bright golden-yellow fuzzy center disc
    var eyeMat = createChenilleMaterial(0xf4c430, { roughness: 0.94, bumpScale: 0.045 });
    var eyeDomeGeom = new THREE.SphereGeometry(0.36, 16, 12);
    eyeDomeGeom.scale(1, 1, 0.42);
    var eyeDome = new THREE.Mesh(eyeDomeGeom, eyeMat);
    eyeDome.position.z = 0.27;
    head.add(eyeDome);

    var eyeNubMat = createChenilleMaterial(0xffd54f, { roughness: 0.95 });
    var eyeNubGeom = new THREE.SphereGeometry(0.075, 6, 5);
    for (var n = 0; n < 14; n++) {
      var nr = 0.27 * Math.sqrt((n + 0.5) / 14);
      var na = n * 2.39996;
      var nub = new THREE.Mesh(eyeNubGeom, eyeNubMat);
      nub.position.set(Math.cos(na) * nr, Math.sin(na) * nr, 0.38);
      head.add(nub);
    }

    // Back green chenille calyx collar
    var calyxMat = createChenilleMaterial(0x3a6b28, { roughness: 0.92 });
    var calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.15, 0.36, 12), calyxMat);
    calyx.rotation.x = Math.PI / 2;
    calyx.position.z = -0.08;
    head.add(calyx);

    group.add(head);
    return group;
  }

  // Master flower factory dictionary
  var flowerBuilders = {
    rose: buildRose,
    tulip: buildTulip,
    sunflower: buildSunflower,
    daisy: buildDaisy,
    lily: buildLily,
    poppy: buildPoppy,
    lavender: buildLavender,
    gerbera: buildGerbera,
    eucalyptus: buildEucalyptus
  };

  // -------------------------------------------------------------------------
  // 3D Wrapping Paper Cone & Collar
  // -------------------------------------------------------------------------
  function buildWrapping(wrapColorHex, foldColorHex) {
    var group = new THREE.Group();

    var wrapColor = toHex(wrapColorHex || 0xfce4ec);
    var foldColor = toHex(foldColorHex || 0xf8bbd0);

    var paperMatMain = new THREE.MeshStandardMaterial({
      color: wrapColor,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    var paperMatFold = new THREE.MeshStandardMaterial({
      color: foldColor,
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      side: THREE.DoubleSide
    });
    var printCanvas = document.createElement("canvas");
    printCanvas.width = 512;
    printCanvas.height = 512;
    var print = printCanvas.getContext("2d");
    print.fillStyle = "#e8e0d0";
    print.fillRect(0, 0, 512, 512);
    print.fillStyle = "rgba(75, 65, 54, .42)";
    print.font = "bold 18px Georgia";
    for (var line = 0; line < 18; line++) {
      print.fillText(line % 3 === 0 ? "THE DAILY FLOWER  ✿" : "LOVE  •  GARDEN  •  BOTANICAL", 12, 28 + line * 28);
      print.fillRect(12, 34 + line * 28, 250 + (line % 4) * 38, 1);
    }
    var newspaperTexture = new THREE.CanvasTexture(printCanvas);
    newspaperTexture.wrapS = THREE.RepeatWrapping;
    newspaperTexture.wrapT = THREE.RepeatWrapping;

    // 1. Back paper fan / cradle (clean outer shell)
    var backConeGeom = new THREE.CylinderGeometry(5.7, 1.32, 10.5, 20, 1, true, -Math.PI * 0.85, Math.PI * 1.7);
    var backCone = new THREE.Mesh(backConeGeom, paperMatMain);
    backCone.position.set(0, 3.2, -0.58);
    backCone.rotation.x = -0.08;
    group.add(backCone);

    // 2. Front Wrap Left Lapel (distinct inner radius to prevent z-fighting)
    var lapelLGeom = new THREE.CylinderGeometry(4.12, 1.36, 8.4, 14, 1, true, Math.PI * 0.15, Math.PI * 0.62);
    var lapelL = new THREE.Mesh(lapelLGeom, paperMatFold);
    lapelL.position.set(-0.26, 2.4, 0.40);
    lapelL.rotation.set(0.10, 0.25, -0.15);
    group.add(lapelL);

    // 3. Front Wrap Right Lapel (distinct outer radius to prevent z-fighting)
    var lapelRGeom = new THREE.CylinderGeometry(4.42, 1.40, 8.4, 14, 1, true, Math.PI * 0.78, Math.PI * 0.62);
    var lapelR = new THREE.Mesh(lapelRGeom, paperMatMain);
    lapelR.position.set(0.26, 2.3, 0.62);
    lapelR.rotation.set(0.10, -0.25, 0.15);
    group.add(lapelR);

    // 4. Lower Stem Handle / Base cone wrap
    var handleGeom = new THREE.CylinderGeometry(1.2, 0.85, 3.8, 14, 1, true);
    var handle = new THREE.Mesh(handleGeom, paperMatMain);
    handle.position.set(0, -1.9, 0.0);
    group.add(handle);

    // Store references for dynamic color updates
    group.userData = {
      paperMatMain: paperMatMain,
      paperMatFold: paperMatFold,
      newspaperTexture: newspaperTexture
    };

    return group;
  }

  // -------------------------------------------------------------------------
  // 3D Satin Ribbon & Looped Bow
  // -------------------------------------------------------------------------
  function buildRibbon(ribbonColorHex) {
    var group = new THREE.Group();
    group.position.set(0, -0.85, 2.35);

    var col = toHex(ribbonColorHex || 0xd4a373);
    var ribbonMat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.38,
      metalness: 0.22,
      side: THREE.DoubleSide
    });

    // Center knot
    var knotGeom = new THREE.SphereGeometry(0.38, 12, 10);
    knotGeom.scale(1.2, 0.9, 0.9);
    var knot = new THREE.Mesh(knotGeom, ribbonMat);
    group.add(knot);

    // Left bow loop
    var loopLGeom = new THREE.TorusGeometry(0.65, 0.16, 10, 20, Math.PI * 1.55);
    var loopL = new THREE.Mesh(loopLGeom, ribbonMat);
    loopL.position.set(-0.65, 0.08, 0.05);
    loopL.rotation.set(-0.25, -0.5, 0.7);
    group.add(loopL);

    // Right bow loop
    var loopRGeom = new THREE.TorusGeometry(0.65, 0.16, 10, 20, Math.PI * 1.55);
    var loopR = new THREE.Mesh(loopRGeom, ribbonMat);
    loopR.position.set(0.65, 0.08, 0.05);
    loopR.rotation.set(-0.25, 0.5, -0.7);
    group.add(loopR);

    // Left ribbon tail (flat satin ribbon angled cleanly in front of handle)
    var tailLGeom = new THREE.BoxGeometry(0.32, 2.3, 0.05);
    var tailL = new THREE.Mesh(tailLGeom, ribbonMat);
    tailL.position.set(-0.52, -1.25, 0.16);
    tailL.rotation.set(-0.18, 0.12, 0.34);
    group.add(tailL);

    // Right ribbon tail (flat satin ribbon angled cleanly in front of handle)
    var tailRGeom = new THREE.BoxGeometry(0.32, 2.3, 0.05);
    var tailR = new THREE.Mesh(tailRGeom, ribbonMat);
    tailR.position.set(0.52, -1.25, 0.16);
    tailR.rotation.set(-0.18, -0.12, -0.34);
    group.add(tailR);

    // Satin waist collar band hugging the paper wrap
    var waistGeom = new THREE.CylinderGeometry(1.78, 1.56, 0.42, 28, 1, true);
    var waistBand = new THREE.Mesh(waistGeom, ribbonMat);
    waistBand.position.set(0, 0.05, -2.05);
    group.add(waistBand);

    var labelCanvas = document.createElement("canvas");
    labelCanvas.width = 512;
    labelCanvas.height = 128;
    var labelContext = labelCanvas.getContext("2d");
    labelContext.fillStyle = "#fffdf8";
    labelContext.fillRect(0, 0, 512, 128);
    labelContext.strokeStyle = "#b78b97";
    labelContext.lineWidth = 3;
    for (var laceX = 12; laceX < 512; laceX += 18) {
      labelContext.beginPath(); labelContext.arc(laceX, 8, 8, 0, Math.PI * 2); labelContext.stroke();
      labelContext.beginPath(); labelContext.arc(laceX, 120, 8, 0, Math.PI * 2); labelContext.stroke();
    }
    labelContext.fillStyle = "#473a36";
    labelContext.font = "italic bold 52px Georgia";
    labelContext.textAlign = "center";
    labelContext.fillText("JUST FOR YOU", 256, 82);
    var labelTexture = new THREE.CanvasTexture(labelCanvas);
    var label = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48), new THREE.MeshStandardMaterial({ map: labelTexture, transparent: true, roughness: 0.8, side: THREE.DoubleSide }));
    label.position.set(0, -1.05, 0.48);
    group.add(label);

    group.userData = {
      ribbonMat: ribbonMat
    };

    return group;
  }

  // -------------------------------------------------------------------------
  // 3D Greeting Card with CanvasTexture & Pin
  // -------------------------------------------------------------------------
  function buildGreetingCard(initialMessage) {
    var group = new THREE.Group();
    // Position cleanly in front of right lapel following cone slope (zero clipping)
    group.position.set(2.65, 2.5, 3.45);
    group.rotation.set(-0.22, 0.35, 0.08);

    // Offscreen Canvas for crisp text rendering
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

      // Card background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Cute blush border
      ctx.strokeStyle = "#f8bbd0";
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

      // Inner dashed border
      ctx.strokeStyle = "#eadde2";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);
      ctx.setLineDash([]);

      // Top To:
      ctx.fillStyle = "#725d65";
      ctx.font = "bold 24px 'Segoe UI', Tahoma, sans-serif";
      ctx.fillText("💌 To: คนสำคัญ ✨", 38, 68);

      // Message Text (wrapped)
      ctx.fillStyle = "#2b2d42";
      ctx.font = "bold 26px 'Segoe UI', Tahoma, sans-serif";
      var text = msg || "สุขสันต์วันพิเศษ มีความสุขมากๆ น้า 💐";

      // Thai & English safe word/grapheme wrapping (handles continuous 60-char Thai strings without spaces)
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

      // Footer
      ctx.fillStyle = "#a88190";
      ctx.font = "bold 20px 'Segoe UI', Tahoma, sans-serif";
      ctx.fillText("From: LoVe Gift 🌸", 270, 315);

      texture.needsUpdate = true;
    }

    renderCardCanvas(initialMessage);

    // Card Mesh
    var cardGeom = new THREE.PlaneGeometry(3.0, 2.1);
    var cardMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.6,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    var cardMesh = new THREE.Mesh(cardGeom, cardMat);
    group.add(cardMesh);

    // Decorative Pin
    var pinGeom = new THREE.SphereGeometry(0.18, 12, 10);
    var pinMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.85
    });
    var pin = new THREE.Mesh(pinGeom, pinMat);
    pin.position.set(0, 0.95, 0.05);
    group.add(pin);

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

    // Interaction & Animation State
    this.isDragging = false;
    this.prevPointerX = 0;
    this.prevPointerY = 0;
    this.targetRotY = 0;
    this.targetRotX = 0;
    this.currentRotY = 0;
    this.currentRotX = 0;
    this.time = 0;
    this.animationFrameId = null;

    // Reduced motion preference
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

    // 1. Scene
    this.scene = new THREE.Scene();

    // 2. Camera (framed so full bouquet + wrap + ribbon + XL/tall stems fit comfortably)
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.camera.position.set(0, 4.0, 31.5);
    this.camera.lookAt(0, 2.7, 0);

    // 3. Renderer with soft anti-aliasing & drawing buffer preserved for postcard export
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2));
    this.renderer.outputEncoding = THREE.sRGBEncoding || 3001;
    if (typeof THREE.ACESFilmicToneMapping !== "undefined") {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
    }

    // Style the canvas to fit container smoothly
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

    // 4. Lighting: Soft Studio Blush/Cream Tone
    var hemiLight = new THREE.HemisphereLight(0xfff7fa, 0xecd5dc, 0.85);
    this.scene.add(hemiLight);

    var dirLight = new THREE.DirectionalLight(0xffffff, 0.95);
    dirLight.position.set(7, 14, 10);
    this.scene.add(dirLight);

    var backLight = new THREE.DirectionalLight(0xffe6ee, 0.45);
    backLight.position.set(-8, 8, -9);
    this.scene.add(backLight);

    var frontFill = new THREE.PointLight(0xffccd5, 0.35, 30);
    frontFill.position.set(0, 3, 10);
    this.scene.add(frontFill);

    // 5. Bouquet Master Group
    this.bouquetGroup = new THREE.Group();
    // Center of mass offset
    this.bouquetGroup.position.set(0, -1.8, 0);
    this.scene.add(this.bouquetGroup);

    // Subgroups
    this.stemsGroup = new THREE.Group();
    this.bouquetGroup.add(this.stemsGroup);

    // Initial placeholder wrapping and ribbon
    this.wrapGroup = buildWrapping(0xfce4ec, 0xf8bbd0);
    this.bouquetGroup.add(this.wrapGroup);

    this.ribbonGroup = buildRibbon(0xd4a373);
    this.bouquetGroup.add(this.ribbonGroup);

    this.cardGroup = buildGreetingCard("สุขสันต์วันพิเศษ มีความสุขมากๆ น้า 💐");
    this.bouquetGroup.add(this.cardGroup);

    // 6. Raycaster for direct stem picking
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };
    this.onStemSelect = null;
    this.onEmptyClick = null;

    // 7. Bind Interactions
    this.bindEvents();

    // 8. Start Render Loop
    this.animate = this.animate.bind(this);
    this.animate();
  };

  Visualizer.prototype.bindEvents = function () {
    var self = this;
    var canvas = this.renderer.domElement;

    // Pointer Events for Mouse & Mobile Touch (drag to rotate, tap/click to pick stem)
    canvas.addEventListener("pointerdown", function (e) {
      self.isDragging = true;
      self.prevPointerX = e.clientX;
      self.prevPointerY = e.clientY;
      self.pointerDownPos = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = "grabbing";
      if (canvas.setPointerCapture) {
        canvas.setPointerCapture(e.pointerId);
      }
      // Hide hint if present
      var hint = document.getElementById("drag-hint-pill");
      if (hint) {
        hint.classList.add("is-faded");
      }
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!self.isDragging) return;
      var dx = e.clientX - self.prevPointerX;
      var dy = e.clientY - self.prevPointerY;
      self.prevPointerX = e.clientX;
      self.prevPointerY = e.clientY;

      // Rotate Y (yaw) around 360 degrees
      self.targetRotY += dx * 0.009;

      // Tilt X (pitch) clamped between comfortable view angles
      self.targetRotX += dy * 0.007;
      self.targetRotX = Math.max(-0.35, Math.min(0.55, self.targetRotX));
    });

    var endDrag = function (e) {
      var wasDragging = self.isDragging;
      self.isDragging = false;
      canvas.style.cursor = "grab";
      if (canvas.releasePointerCapture && e.pointerId) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch (err) {}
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

    // Keyboard Navigation & Accessibility Controls (Arrow keys to rotate, Home to reset)
    canvas.addEventListener("keydown", function (e) {
      var stepYaw = 0.12;
      var stepPitch = 0.08;
      var handled = false;

      switch (e.key) {
        case "ArrowLeft":
          self.targetRotY -= stepYaw;
          handled = true;
          break;
        case "ArrowRight":
          self.targetRotY += stepYaw;
          handled = true;
          break;
        case "ArrowUp":
          self.targetRotX = Math.min(0.55, self.targetRotX + stepPitch);
          handled = true;
          break;
        case "ArrowDown":
          self.targetRotX = Math.max(-0.35, self.targetRotX - stepPitch);
          handled = true;
          break;
        case "Home":
          self.resetView();
          handled = true;
          break;
      }

      if (handled) {
        e.preventDefault();
        var hint = self.container.querySelector(".drag-hint-pill");
        if (hint) {
          hint.classList.add("is-faded");
        }
      }
    });

    // Handle Window / Container Resize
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

  // Color hex helper
  function toHex(col) {
    if (typeof col === "number") return col;
    if (typeof col === "string") {
      return parseInt(col.replace("#", "0x"), 16);
    }
    return 0xffffff;
  }

  // Update complete bouquet from state
  Visualizer.prototype.update = function (state, flowerDefs, wrapColors, ribbonColors) {
    if (!this.isSupported || !this.bouquetGroup) return;

    // 1. Rebuild Flower Stems cleanly
    clearGroup(this.stemsGroup);

    // Empty Bouquet Protection: if 0 main flowers, keep stems empty
    var mainCount = (state.stems || []).filter(function (stem) { return stem.type !== "eucalyptus"; }).length;

    if (mainCount === 0) {
      // Keep stems empty, continue to update wrap and ribbon
      this.updatePackaging(state, wrapColors, ribbonColors);
      return;
    }

    var stemList = state.stems || [];
    for (var idx = 0; idx < Math.min(stemList.length, 24); idx++) {
      var item = stemList[idx];
      var def = flowerDefs[item.type];
      var variantId = item.variantId || (def && def.activeVariant) || item.type;
      var builder = flowerBuilders[item.type];
      if (builder) {
        var variantColor = null;
        if (def && def.variants) {
          var matched = def.variants.find(function (v) {
            return v.id === item.variant;
          });
          if (!matched) matched = def.variants.find(function (v) { return v.id === variantId; });
          if (matched) variantColor = matched.color;
        }

        var flowerMesh = builder(variantColor);
        applyStemTransform(flowerMesh, item);
        flowerMesh.userData.stemIndex = idx;
        this.stemsGroup.add(flowerMesh);
      }
    }

    // 2. Update Wrapping Paper Colors, Ribbon, and Card
    this.updatePackaging(state, wrapColors, ribbonColors);
  };

  Visualizer.prototype.updatePackaging = function (state, wrapColors, ribbonColors) {
    if (!state) return;
    // Update Wrapping Paper Colors
    var wrapId = state.wrap || "blush";
    var wrapDef = (wrapColors && wrapColors.find(function (w) { return w.id === wrapId; })) || { color: 0xfce4ec, fold: 0xf8bbd0 };
    if (this.wrapGroup && this.wrapGroup.userData) {
      if (this.wrapGroup.userData.paperMatMain) {
        this.wrapGroup.userData.paperMatMain.color.setHex(toHex(wrapDef.color));
        this.wrapGroup.userData.paperMatMain.map = wrapId === "newspaper" ? this.wrapGroup.userData.newspaperTexture : null;
        this.wrapGroup.userData.paperMatMain.needsUpdate = true;
      }
      if (this.wrapGroup.userData.paperMatFold) {
        this.wrapGroup.userData.paperMatFold.color.setHex(toHex(wrapDef.fold || wrapDef.color));
      }
    }

    // Update Ribbon Bow Color
    var ribbonId = state.ribbon || "gold";
    var ribbonDef = (ribbonColors && ribbonColors.find(function (r) { return r.id === ribbonId; })) || { color: 0xd4a373 };
    if (this.ribbonGroup && this.ribbonGroup.userData && this.ribbonGroup.userData.ribbonMat) {
      this.ribbonGroup.userData.ribbonMat.color.setHex(toHex(ribbonDef.color));
    }

    // Update 3D Pinned Card Message
    if (this.cardGroup && this.cardGroup.userData && this.cardGroup.userData.updateMessage) {
      this.cardGroup.userData.updateMessage(state.message);
    }
  };

  Visualizer.prototype.animate = function () {
    var self = this;
    this.animationFrameId = requestAnimationFrame(this.animate);

    this.time += 0.02;

    // Smooth rotational damping toward user target
    this.currentRotY += (this.targetRotY - this.currentRotY) * 0.12;
    this.currentRotX += (this.targetRotX - this.currentRotX) * 0.12;

    // Gentle wind swaying (disabled if prefers-reduced-motion)
    var windSwayZ = 0;
    var windSwayX = 0;
    if (!this.prefersReducedMotion) {
      windSwayZ = Math.sin(this.time * 1.5) * 0.032;
      windSwayX = Math.cos(this.time * 1.2) * 0.02;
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
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("resize", this.handleResize);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  };

  return {
    isSupported: isSupported,
    Visualizer: Visualizer,
    applyStemTransform: applyStemTransform
  };
});
