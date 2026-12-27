# Flower Anatomy Patterns & Blender 5.3.1 Pitfalls

Reusable geometry blueprints for the 9 **LoVe Gift** bouquet flower types, plus hard-won sign-flip and integration rules from sculpting [flower-rose.glb](../../../../assets/models/flower-rose.glb).

## Global Anchor & Export Baseline

| Property | Standard Value | Notes |
|---|---|---|
| Blender coordinate frame | Z-up, `-Y` = front | Exports via `export_yup=True` → Three.js `(x, y, z) = (x, z, -y)` |
| Stem Z span | `z = +0.42` → `+6.45` | Seats into bouquet `Inner_Core` (`y = +0.36` after wrap `scale: 1.52, y: +1.45`) |
| Bloom pivot (`<Type>_Bloom_Root`) | `(stem_top[0], stem_top[1], stem_top[2] - 0.02)` | Pivots directly at stem tip so tilting never detaches calyx |
| Forward presentation tilt | `+18°` to `+24°` around Blender `+X` | Tilts `+Z` bloom forward toward `-Y` viewer |
| Vertex color AO layer | `Col` (`FLOAT_COLOR`, `CORNER`) | `mesh.color_attributes.new(name="Col", ...)` |
| Petal / leaf thickness | `Solidify` `0.013–0.016` (`offset = 0.0`) | Prevents paper-thin clipping while keeping `.glb` `< 900 KB` |
| Material slot naming | `mat_<type>_petal`, `_center`, `_leaf`, `_stem` | Matched directly by `node.material.name` in `bouquet3d.js` |

## Anatomy Recipes by Flower Type

### 1. Rose (`rose`) — *Implemented in `build_flower_rose_glb.py`*
- **Head**: 28 individually sculpted spoon-cup petals across 5 golden-angle (`137.508°`) phyllotaxis tiers.
- **Petal curvature**: Narrow claw base → plump belly (`+Y`) → **positive** inward spoon cup (`-cup`) → sharp recurved pointed lip (`+recurve`) + subtle tip ruffle.
- **Calyx**: Bulbous urn-shaped green receptacle (`z` starting flush on pivot) + 5 slender curling sepals starting beneath guard petals (`z = 0.50` drooping to `-0.22`).
- **Foliage**: 2 compound sprigs, each with 3 serrated leaflets (1 terminal + 2 angled side leaflets at `±64°`) on short curved petioles at `z ≈ 4.75` and `5.25`.
- **Materials**: `mat_rose_petal`, `mat_rose_leaf`, `mat_rose_stem`.

### 2. Tulip (`tulip`)
- **Head**: 6 broad overlapping tepals in 2 whorls (3 inner upright + 3 outer slightly flared, offset `60°`).
- **Petal curvature**: Deep rounded goblet cup (`cup_depth` strong and positive, minimal `lip_roll`), subtle inward-tucked tip for closed bud or gentle flare for open tulip.
- **Calyx**: None needed (tepal claws attach directly around tapered stem top).
- **Foliage**: 1–2 long lance-shaped sheathing leaves rising from lower/mid stem (`z ≈ 1.8–3.2`), curving gently outward with a V-channel cross-section (`Solidify 0.014`).
- **Materials**: `mat_tulip_petal`, `mat_tulip_leaf`, `mat_tulip_stem`.

### 3. Sunflower / Gerbera / Daisy (`sunflower`, `gerbera`, `daisy`)
- **Center disc (`mat_<type>_center`)**: Flattened Fibonacci-spiral dome (sunflower: wide dark brown raised disc with seed bump AO; gerbera: tight golden/dark two-ring cushion; daisy: smooth bright yellow dome).
- **Ray petals**: Radial ring(s) around disc perimeter:
  - *Sunflower*: 2 staggered tiers (20–24 + 16–20) of tapered golden pointed petals with mild longitudinal arch and slight downward tip sweep.
  - *Gerbera*: 2–3 dense overlapping tiers (28–42 slim strap-like petals) slightly spooned upward near center.
  - *Daisy*: 1–2 airy tiers (14–20 clean rounded-tip white petals) with gentle irregular pitch variance.
- **Calyx & stem**: Wide shallow green involucre/bract cup hugging underside of disc; thicker stem for sunflower (`r ≈ 0.14–0.16`), slender for daisy (`r ≈ 0.07–0.08`).
- **Materials**: `mat_<type>_petal`, `mat_<type>_center`, `mat_<type>_leaf`, `mat_<type>_stem`.

### 4. Lily (`lily`)
- **Head**: 6 dramatic pointed tepals in 2 staggered whorls of 3 (`60°` offset) forming an open trumpet with strong graceful backward tip recurve and a raised central midrib ridge.
- **Center details**: 6 slender curving filaments radiating from throat with small elongated dark/amber anthers + 1 longer central pistil.
- **Foliage**: 3–5 narrow whorled lanceolate leaves angling outward along upper half of stem.
- **Materials**: `mat_lily_petal`, `mat_lily_stamen` (or `_center`), `mat_lily_leaf`, `mat_lily_stem`.

### 5. Poppy (`poppy`)
- **Head**: 4 broad tissue-thin ruffled saucer petals in 2 crossed pairs (2 inner + 2 outer rotated `90°`).
- **Petal curvature**: Wide fan silhouette with high-frequency radial crinkle/ruffle sine waves along the upper `35%` margin; thin `Solidify 0.011–0.013`.
- **Center**: Compact ribbed seed-pod dome ringed by dense short dark stamens.
- **Stem**: Slender gently nodding stem (`+22°`–`+28°` bloom tilt), minimal fine foliage.
- **Materials**: `mat_poppy_petal`, `mat_poppy_center`, `mat_poppy_stem`.

### 6. Lavender (`lavender`)
- **Spike**: Upright slender tapering flower spike spanning upper `~2.2–2.8` units of the stem.
- **Florets**: 6–8 stacked verticillasters (whorls of 4–6 tiny plump ovoid calyx/budlets) spiraling upward, slightly smaller toward tip; vertex-color AO darkens inner stalk and brightens outer bud tips.
- **Foliage**: Narrow opposite grey-green linear leaves low on stem (`z ≈ 2.2–3.8`).
- **Materials**: `mat_lavender_petal`, `mat_lavender_leaf`, `mat_lavender_stem`.

### 7. Eucalyptus (`eucalyptus`)
- **Habit**: Woody slender arching branch (or slight fork with 1–2 short side twigs) acting as airy bouquet filler.
- **Foliage**: 10–14 paired opposite rounded/coin-shaped silver-sage leaves along upper `60%` of stem, progressively smaller toward tip, each slightly cupped (`Solidify 0.013`) and subtly twisted around its node so silhouettes read richly from all 360° angles.
- **Materials**: `mat_eucalyptus_leaf` (or primary tint slot if recolorable), `mat_eucalyptus_stem`.

## Common Pitfalls & Fixes

| Symptom | Root Cause | Fix |
|---|---|---|
| Petals splay outward like an "X" from top view | Negative `cup_depth` pushed lateral edges away from bloom heart | Use **positive** `cup_depth` (`+0.26..+0.38`) in `y = belly - cup + recurve` |
| Stem looks detached from calyx in Side view | `<Type>_Bloom_Root` placed at bloom center (`+0.56`) instead of stem tip | Pivot `bloom_root` directly at `(stem_top[0], stem_top[1], stem_top[2] - 0.02)` and shift receptacle/petals up locally |
| Front view shows underside/calyx instead of flower heart | Negative X rotation tilted bloom toward `+Y` back | Use **positive** `+18°` to `+24°` around Blender `+X` so `+Z` tilts toward `-Y` front viewer |
| Sepals poke through outer petals | Sepal attachment started too high or angled inward | Start sepals lower (`z = 0.50`) and droop outward/downward (to `z = -0.22`) beneath guard petals |
| `AttributeError: 'Mesh' object has no attribute 'use_auto_smooth'` | Removed in Blender 5.3 API | Set `poly.use_smooth = True` and use `mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")` |
| Washed-out / bleached flower colors in Three.js | Missing sRGB→Linear conversion in r128 or bright white PMREM background | Call `.convertSRGBToLinear()` on every dynamic material color and keep `envScene.background = 0x3a2e30` |
| Changing stem 2's color also recolors stem 1 | Reusing shared `gltf` material across cloned stems | Allocate a **fresh `THREE.MeshPhysicalMaterial` per stem** inside `create<Type>FromGlb(colorHex)` |
| `test_audit.js` Section 10 fails unexpectedly | Factory named `function buildRose`..`buildEucalyptus` | Always name `.glb` factories `create<Type>FromGlb` |
