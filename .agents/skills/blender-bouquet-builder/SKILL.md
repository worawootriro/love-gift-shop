---
name: blender-bouquet-builder
description: >-
  Builds realistic 360-degree 3D bouquet wraps, satin ribbons, and botanical flowers
  in headless Blender 5.3.1, exports compact binary .glb assets, and integrates them
  into the LoVe Gift Three.js r128 bouquet builder with PMREM studio lighting,
  per-stem independent colors, TDD verification, and multi-angle browser QA.
  Use when the user asks to create, sculpt, rebuild, or refine a 3D flower, wrap,
  ribbon, or bouquet model (e.g., "สร้างช่อ", "ปั้นดอกไม้", "ทำดอก...ใน Blender",
  "ปั้น .glb", or rebuilding bouquet geometry from a photo or video reference).
---

# Blender Bouquet Builder

End-to-end 4-role workflow (**Planner → Builder TDD → Reviewer → Browser QA**) for authoring realistic, lightweight, 360°-rotatable 3D bouquet wraps and flowers in headless **Blender 5.3.1** and loading them into **Three.js r128** (`bouquet3d.js`).

> [!IMPORTANT]
> Always read the matching reference docs before writing Blender or Three.js code:
> - Coordinates, anchors, materials & PBR rules: [coordinate-and-material-spec.md](./references/coordinate-and-material-spec.md)
> - EEVEE preview gate, known sign-flip bugs & browser QA matrix: [qa-checklist.md](./references/qa-checklist.md)
> - For standalone botanical flower sculpting, use [blender-flower-builder](../blender-flower-builder/SKILL.md).

## Existing Template Scripts

Copy and adapt these proven project generators instead of starting from scratch:
- Empty bouquet wrap template: [build_empty_bouquet_glb.py](../../../scripts/build_empty_bouquet_glb.py)
- Botanical multi-tier flower template: [build_flower_rose_glb.py](../../../scripts/build_flower_rose_glb.py)

## Step-by-Step Workflow

### 1. Planner (Write Plan + Study Reference)
1. Inspect every user-provided reference photo or video frame at high resolution (`read_file` with `MediaResolution: "high"`).
2. Break down the exact anatomy: silhouette proportions, layer/petal count, curl/recurve direction, calyx/sepals, leaf structure, and attachment height inside the bouquet wrap.
3. Write the implementation plan to `Shared/plan-blender-<asset>-glb.md` covering geometry parameters, named material slots, `.glb` size target (`< 1 MB`), and Three.js integration points.

### 2. Builder — TDD Red First
1. Append a new numbered section to `test_audit.js` asserting:
   - `assets/models/<asset>.glb` exists (`> 30KB`) with valid binary `"glTF"` header.
   - `scripts/build_<asset>_glb.py` defines its key builder functions.
   - `bouquet3d.js` loads `<asset>.glb` and registers `flowerBuilders.<type>` (for flowers) or material handlers (for wraps).
2. Run `node test_audit.js` and confirm the new assertions **fail (Red)** before creating the model or editing `bouquet3d.js`.

### 3. Blender 5.3.1 Sculpt, Export & Mandatory EEVEE Preview Gate
1. Write `scripts/build_<asset>_glb.py` using Blender Z-up (`-Y` = viewer front), smooth shading, corner `Col` vertex-color AO gradients, subtle `Solidify` thickness, and exact named materials (`mat_...`).
2. Run headless Blender (PowerShell 5.1):
   ```powershell
   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python "scripts/build_<asset>_glb.py"
   ```
3. Export binary `.glb` (`export_format="GLB"`, `export_yup=True`, `export_apply=True`, `export_texcoords=True`, `export_normals=True`, `export_materials="EXPORT"`) to `assets/models/<asset>.glb`.
4. Render **4–5 sanity previews** using `BLENDER_EEVEE` with `view_transform = "Standard"` into scratch (Front, Elevated Front/3/4, Side, Back, Top-Down).
5. **Visual Gate**: Inspect **every** preview render via `read_file` (`MediaResolution: "high"`). Fix any detached joints, inverted curls, asymmetry, poke-through sepals, or rear gaps **inside Blender** and re-export before touching Three.js.

### 4. Three.js r128 Integration & Cache Busting
1. Wire the `.glb` inside `bouquet3d.js` using `THREE.GLTFLoader` (`assets/vendor/GLTFLoader.js`):
   - Call `.convertSRGBToLinear()` on every dynamic material color.
   - Pair with the dark-walled `PMREMGenerator` softbox studio environment (`createStudioEnvironment`).
   - For flowers: clone `template.clone(true)`, allocate a **fresh per-stem petal material** so stems in the same bouquet keep independent colors, register `flowerBuilders.<type> = create<Type>FromGlb` (never `function buildRose`..`buildEucalyptus`), and call `visualizer.update(...)` with `this.lastUpdateArgs` on async load completion.
   - For wraps: keep `deferLoad: true` on `buildStudioPhotoWrap` and `has-3d-active` on `#bouquet-display` to prevent refresh flashes.
2. Bump cache-busting query strings (`?v=YYYYMMDDx`) on both the `.glb` URL in `bouquet3d.js` and `<script src="bouquet3d.js?v=...">` in `index.html`.

### 5. Reviewer & Browser QA Verification
1. Run syntax check and full test suite (PowerShell 5.1):
   ```powershell
   node -c bouquet3d.js; node -c script.js; node test_audit.js
   ```
   Confirm **0 failures** (all sections Green).
2. Run live browser QA against `http://localhost:8768/index.html?v=...` following [qa-checklist.md](./references/qa-checklist.md).
3. Inspect the browser QA final screenshot directly with `read_file` (`MediaResolution: "high"`). Confirm `HTTP 200` on `.glb` assets, `0` failed requests, and `0` console errors.
4. Keep changes local (do not push to GitHub unless explicitly asked).
