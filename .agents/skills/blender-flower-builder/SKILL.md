---
name: blender-flower-builder
description: >-
  Builds realistic single-stem 3D botanical flowers (.glb) in headless Blender 5.3.1
  and integrates them into the LoVe Gift Three.js r128 bouquet builder with stem-tip
  bloom pivots, baked vertex-color AO, per-stem independent MeshPhysicalMaterial
  colors, TDD verification, and 4-angle close-up visual QA. Use when the user asks
  to create, design, sculpt, rebuild, or refine a 3D flower model (e.g., "สร้างดอกไม้",
  "ปั้นดอก...", "ออกแบบดอกไม้", "ทำดอก...ใน Blender", rose, tulip, sunflower,
  gerbera, daisy, lily, poppy, lavender, eucalyptus).
---

# Blender Flower Builder

Dedicated 5-stage workflow (**Planner → TDD Red → Blender 5.3.1 Sculpt & EEVEE Gate → Three.js Per-Stem Integration → Reviewer & Browser QA**) for authoring realistic, lightweight, single-stem 3D botanical flowers in headless **Blender 5.3.1** and wiring them into **LoVe Gift** (`bouquet3d.js`).

> [!IMPORTANT]
> Read these references before writing Blender or Three.js flower code:
> - Flower anatomy recipes & pitfall table: [flower-anatomy-patterns.md](./references/flower-anatomy-patterns.md)
> - Shared bouquet wrap coordinate system, `Inner_Core` anchors & studio PBR rules: [coordinate-and-material-spec.md](../blender-bouquet-builder/references/coordinate-and-material-spec.md)
>
> For empty bouquet wraps, paper folds, or satin ribbons, use [blender-bouquet-builder](../blender-bouquet-builder/SKILL.md) instead.

## Proven Reference Template

Copy and adapt the garden rose generator instead of starting from scratch:
- [build_flower_rose_glb.py](../../../scripts/build_flower_rose_glb.py) → `assets/models/flower-rose.glb` (`629 KB`)

## 5-Stage Flower Workflow

### 1. Planner (Study Reference & Define Anatomy)
1. Inspect every reference photo/video frame at high resolution (`read_file` with `MediaResolution: "high"`).
2. Break down the exact botanical anatomy: petal tiers/count, phyllotaxis angle, cup depth vs. lip recurve, center/disc/stamens, calyx/receptacle & sepal droop, stem curvature & thickness, and leaf/sprig structure.
3. Keep the asset compact (target **`< 900 KB`** binary `.glb`) and list exact named material slots (e.g. `mat_<type>_petal`, `mat_<type>_center`, `mat_<type>_leaf`, `mat_<type>_stem`).

### 2. TDD Red First (`test_audit.js`)
1. Append a new numbered section to `test_audit.js` asserting:
   - `assets/models/flower-<type>.glb` exists (`> 30 KB`) with valid binary `"glTF"` header.
   - `scripts/build_flower_<type>_glb.py` defines its key builder functions.
   - `bouquet3d.js` loads `flower-<type>.glb`, defines `create<Type>FromGlb`, and registers `flowerBuilders.<type>`.
2. **Guard Section 10 naming rule**: NEVER name factory functions `function buildRose`..`buildEucalyptus` — always use `create<Type>FromGlb`.
3. Run `node test_audit.js` and verify the new section **fails (Red)** before sculpting or editing `bouquet3d.js`.

### 3. Blender 5.3.1 Sculpt, Export & 4-Angle EEVEE Gate
1. Author `scripts/build_flower_<type>_glb.py` in Blender Z-up (`-Y` = viewer front):
   - Stem spans **`z = +0.42`** (seated cleanly in bouquet `Inner_Core`) to **`z = +6.45`**.
   - Pivot `<Type>_Bloom_Root` **directly at the stem tip** `(stem_top[0], stem_top[1], stem_top[2] - 0.02)` and tilt **`+18°` to `+24°` around `+X`** so the bloom faces toward the `-Y` front viewer.
   - Use smooth shading, `mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")` (no removed `use_auto_smooth` in Blender 5.3), and subtle `Solidify` thickness (`0.013–0.016`) on petals and leaves.
   - Bake a soft dark-to-light vertex-color AO gradient into `Col` (deeper at claw base / inner throat, brighter toward petal lip).
2. Run headless Blender (PowerShell 5.1):
   ```powershell
   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python "scripts/build_flower_<type>_glb.py"
   ```
3. Export binary `.glb` (`export_format="GLB"`, `export_yup=True`, `export_apply=True`, `export_texcoords=True`, `export_normals=True`, `export_materials="EXPORT"`, `use_selection=False`) to `assets/models/flower-<type>.glb`.
4. Render **4 close-up `BLENDER_EEVEE` previews** (`view_transform = "Standard"`, `640×640`) into scratch: **Front**, **Top**, **3/4**, and **Side**.
5. **Visual Gate**: Inspect all 4 renders via `read_file` (`MediaResolution: "high"`). Fix detached stem-to-calyx joints, backward tilt, inverted petal curl, or sepal poke-through **in Blender** and re-export before touching `bouquet3d.js`.

### 4. Three.js r128 Per-Stem Integration
Wire the `.glb` inside `bouquet3d.js` following the exact pattern of `createRoseFromGlb` and `loadBlenderFlowerModels`:
1. Cache the loaded `gltf.scene` inside `blenderFlowerTemplates.<type>`.
2. In `create<Type>FromGlb(colorHex)`:
   - Return `createEmptyFlowerSlot()` if the template is not yet loaded.
   - Call `template.clone(true)` and allocate a **fresh per-stem `MeshPhysicalMaterial`** for petals (e.g., `roughness: 0.66`, `metalness: 0.02`, `clearcoat: 0.06`, `vertexColors: true`, `envMapIntensity: 0.36`, `side: THREE.DoubleSide`, optional `bumpMap: createChenilleFiberTexture()`) so multiple stems keep **independent colors**.
   - Create botanical `MeshStandardMaterial` instances for leaf/stem (`vertexColors: true`, `side: THREE.DoubleSide`).
   - Call `.convertSRGBToLinear()` on **every** dynamic material color.
   - Assign materials by matching `node.material.name` (`mat_<type>_petal`, `mat_<type>_leaf`, `mat_<type>_stem`, etc.) and enable `castShadow = true; receiveShadow = true`.
   - Wrap `clone` in a `THREE.Group()` (`pivotGroup`) with `clone.position.y = -0.42` and `pivotGroup.userData.baseAnchorY = 0.42` so `applyStemTransform` keeps the stem base pinned at center `(0, 0)` while tilting and spinning only the upper flower.
3. Inside `loadBlenderFlowerModels(visualizer)`:
   - Load `"assets/models/flower-<type>.glb?v=YYYYMMDDx"` via `THREE.GLTFLoader`.
   - Register `flowerBuilders.<type> = create<Type>FromGlb`.
   - Re-render immediately using `visualizer.lastUpdateArgs` (`visualizer.update(u.state, u.flowerDefs, u.wrapColors, u.ribbonColors)`).
4. Bump `?v=YYYYMMDDx` on both the `.glb` URL in `bouquet3d.js` and `<script src="bouquet3d.js?v=...">` in `index.html`.

### 5. Reviewer & Live Browser QA
1. Run syntax check and full test suite (PowerShell 5.1):
   ```powershell
   node -c bouquet3d.js; node -c script.js; node test_audit.js
   ```
   Confirm **0 failures**.
2. Verify in a real browser against `http://localhost:8768/index.html?v=...`:
   - **1-stem 4-angle check**: Front, Elevated 3/4, Side, and Top-Down (confirm stem meets calyx seamlessly and bloom faces viewer).
   - **3-stem mixed color test**: Add 3 stems of different colors and verify changing stem 2 does **not** recolor stem 1 or 3.
   - **Direct 3D Raycaster click**: Click individual flower heads to select and recolor.
   - **`Top Spread` slider**: Verify spread updates smoothly (`1.20` ↔ `1.80`) with no floating stems or clipping.
   - **Network & console**: `HTTP 200` on `.glb`, `0` failed requests, `0` console errors.
3. Inspect the final QA screenshot via `read_file` (`MediaResolution: "high"`). Keep changes local (do not push to GitHub unless asked).
