# Coordinate, Anchor & Material Spec

Reference specification linking headless **Blender 5.3.1** scripts with **Three.js r128** (`bouquet3d.js`) in the LoVe Gift project.

## 1. Coordinate Conversion (Blender → glTF → Three.js)

Blender scripts author geometry in **Z-up, `-Y` front (facing viewer)**. Exporting with `export_yup=True` maps coordinates automatically to Three.js:

| Axis | Blender | Three.js | Meaning |
| :--- | :--- | :--- | :--- |
| Left / Right | `±X` | `±X` | `+X` is viewer right |
| Vertical | `+Z` | `+Y` | `+Y` is upward |
| Depth | `-Y` (front) / `+Y` (back) | `+Z` (front) / `-Z` (back) | Camera sits at `(0, 3.6, 31.5)` looking at `(0, 1.8, 0)` |

### Right-Hand Rule Reminder
- Rotating `+θ` around Blender `+X` tilts `+Z` (top) toward `-Y` (**forward toward the viewer**).
- Use `bloom_root.rotation_euler = Euler((math.radians(24.0), 0.0, ...), "XYZ")` so Front (`0°`) looks into the bloom center/heart.

## 2. Bouquet Wrap Anchors (`bouquet-empty-wrap.glb`)

Author values in `scripts/build_empty_bouquet_glb.py`:
- `Z_BOTTOM = -3.85`, `Z_WAIST = -0.85`, `Z_TOP = 4.15`
- `R_BOTTOM = 1.26`, `R_WAIST = 0.65`, `R_TOP = 2.28`
- `Inner_Core` disc: `radius = 0.60`, centered at `z = Z_WAIST + 0.06` (`-0.79`)
- Paper `Solidify` thickness: `0.010–0.011` (razor-thin nested layers)

In Three.js (`loadBlenderBouquetModel`):
- `root.scale.setScalar(1.52)`
- `root.position.set(0, 1.45, 0)`
- Resulting local Y inside `bouquetGroup`:
  - Bottom skirt hem: `-3.85 * 1.52 + 1.45 = -4.40` (soft floor shadow at `y = -4.45`)
  - Top of `Inner_Core`: `-0.72 * 1.52 + 1.45 = +0.36`
  - Upper wrap rim: `+4.15 * 1.52 + 1.45 = +7.76`

## 3. Flower Stem & Bloom Calibration (`flower-<type>.glb`)

All flowers live in `stemsGroup` inside `bouquetGroup` (same parent space as the wrap):
- **Stem base**: start at Blender `z = +0.42` (seated cleanly onto `Inner_Core` at `y = +0.36`, never poking through the bottom skirt).
- **Stem top**: end around Blender `z = +6.45` (subtle organic S-bend, radius `~0.095` tapering to `~0.075`).
- **Bloom pivot (`<Name>_Bloom_Root`)**: place **directly on the stem tip** `(stem_top[0], stem_top[1], stem_top[2] - 0.02)` and build receptacle/sepals/petals upward from local `z = 0` so tilting never detaches the head from the stem.
- **Bloom height**: center around Blender `z = +6.95..+8.45` so blooms peek proudly out of the `y = +7.76` bouquet mouth.
- **Bloom diameter**: target `~2.2–2.6` units for hero flowers (M size) so 1–3 stems compose naturally inside the mouth; keep file size `< 900 KB` for smooth 60fps multi-stem rendering.

## 4. Named Material Slot Conventions

Blender materials must use exact names so `bouquet3d.js` upgrades and recolors them dynamically:

### Bouquet Wrap (`bouquet-empty-wrap.glb`)
- `mat_wrap_main` — Outer hourglass wrapper (`MeshPhysicalMaterial`, `roughness: 0.46`, `clearcoat: 0.12`, `vertexColors: true`, `envMapIntensity: 0.34`, `side: THREE.DoubleSide`)
- `mat_wrap_fold` — Inner nested liner (`roughness: 0.48`, `clearcoat: 0.10`, `vertexColors: true`, `envMapIntensity: 0.32`)
- `mat_ribbon_satin` — Waist band, knot, bow loops & both tails (`roughness: 0.30`, `clearcoat: 0.22`)
- `mat_inner_core` — Circular core disc inside throat (tinted with selected ribbon color)

### Flowers (`flower-<type>.glb`)
- `mat_<type>_petal` — Cloned **freshly per stem** (`MeshPhysicalMaterial`, `roughness: 0.66`, `clearcoat: 0.06`, `bumpMap: createChenilleFiberTexture()`, `bumpScale: 0.012`, `vertexColors: true`, `envMapIntensity: 0.36`, `side: THREE.DoubleSide`)
- `mat_<type>_leaf` — Botanical satin-matte green (`roughness: 0.56`, `vertexColors: true`, `side: THREE.DoubleSide`)
- `mat_<type>_stem` — Botanical matte green (`roughness: 0.62`, `vertexColors: true`, `side: THREE.DoubleSide`)

## 5. Mandatory Three.js r128 PBR Rules

1. **Always convert sRGB hex → Linear**:
   ```js
   mat.color.setHex(toHex(hex));
   if (typeof mat.color.convertSRGBToLinear === "function") {
     mat.color.convertSRGBToLinear();
   }
   ```
   Without this, pastel colors bleach nearly pure white under `sRGBEncoding` + `ACESFilmicToneMapping`.
2. **Dark-Walled Studio PMREM**: Keep `envScene.background = new THREE.Color(0x3a2e30)` so only the softbox planes cast silky highlights; a bright white `envScene.background` overexposes every color.
3. **Preserve `test_audit.js` Section 10**: Name factory functions `create<Flower>FromGlb`, **never** `function buildRose` / `buildTulip` / `buildSunflower` / `buildDaisy` / `buildLily` / `buildPoppy` / `buildLavender` / `buildGerbera` / `buildEucalyptus`.
4. **Vertex Color Attribute Name**: In Blender 5.3 use `mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")` (and skip removed `mesh.use_auto_smooth`).
5. **Async Refresh**: Save `this.lastUpdateArgs` inside `Visualizer.prototype.update(...)` so when a `.glb` flower finishes loading asynchronously, the bouquet re-renders immediately.
6. **Zero-Flash Startup**: Keep `class="bouquet-display has-3d-active"` on `#bouquet-display` in `index.html` and pass `{ deferLoad: true }` to `buildStudioPhotoWrap` so fallback assets never flash on refresh.
