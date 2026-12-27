# QA Checklist & Known Pitfalls

Use this checklist before finishing any Blender bouquet wrap or flower `.glb` task.

## 1. Blender 5.3 EEVEE Visual Gate (Before Browser Testing)

Render previews with `scene.render.engine = "BLENDER_EEVEE"` and `scene.view_settings.view_transform = "Standard"`, then inspect **every image** with `read_file` (`MediaResolution: "high"`):

- **For Bouquet Wraps (5 angles)**:
  1. Elevated Front (`~22°`) — balanced neckline, smooth double rim, `Inner_Core` peek behind knot
  2. Side (`~85–90°`) — unbroken continuous contour, zero waist notch/step, snug waist band, hugging tails
  3. Back (`180°`) — 100% closed rear, zero V-gap, symmetrical bow loops peeking
  4. Top-Down (`~80°`) — left/right J-scroll curls perfectly symmetric, tidy circular `Inner_Core` centered
  5. Straight Front (`0°`) — clean chic lapel peaks, open V-valley down to knot, angled ribbon ends
- **For Flowers (4 close-ups)**:
  1. Front (`0°`) — tilted slightly toward viewer so spiral heart/center is visible (not underside calyx)
  2. Top-Down (`~80°`) — organic golden-angle spiral symmetry, inward-cupped petals, zero X-cross gaps
  3. 3/4 Elevated — lush overlap depth, recurved lip silhouette, warm throat AO gradient
  4. Side (`90°`) — stem joins receptacle **seamlessly** with zero gap; sepals cradle underneath without poking through petals

## 2. Known Pitfalls & Exact Fixes

| Symptom | Root Cause | Exact Fix |
| :--- | :--- | :--- |
| Left & right J-scroll curls are asymmetric from Top-Down | `ty0 = -math.sin(ang0)` flips sign when `ang0` is negative | Use `ty0 = -math.sin(bowl_rad) * y_scale` and verify `h_local` turns CCW on `+X` and CW on `-X` |
| Rose petals splay outward like a star/X instead of hugging the bud | Negative `cup_depth` pushed edges outward (`+Y`) | Use **positive `cup_depth`** (`+0.26..+0.38`) in `y = belly - cup + recurve` |
| Stem detaches from calyx when flower head tilts | `bloom_root` origin placed at bloom center instead of stem tip | Pivot `bloom_root` directly at `(stem_top[0], stem_top[1], stem_top[2] - 0.02)` and shift receptacle/petals up inside it |
| Flower looks backward/downward from Front view | Negative X rotation tilts `+Z` toward `+Y` (back) | Use **positive X rotation** (`+18°..+24°`) in Blender Z-up (`-Y` front) |
| All wrap & ribbon colors render bleached white / bubblegum pink | Missing `convertSRGBToLinear()` and/or blinding white `PMREMGenerator` room | Call `.convertSRGBToLinear()` on every dynamic color and set `envScene.background = 0x3a2e30` |
| Brief flash of old 2D SVG or pink photo bouquet on refresh | Missing `has-3d-active` pre-JS or eager `studioGroup` download | Keep `has-3d-active` in `index.html` and pass `{ deferLoad: true }` to `buildStudioPhotoWrap` |
| Sepals clip straight through outer petals | Sepal base placed too high along local Z | Lower sepal start height and droop downward smoothly underneath guard petals |
| `.glb` file too large (`> 2 MB`) | Unnecessary `Subsurf` modifier stacked on dense parametric grids | Use smooth `bmesh` resolution directly with `Solidify` only (keeps wraps `~900 KB`, flowers `~600 KB`) |

## 3. Automated Checks (Windows PowerShell 5.1)

Use `;` instead of `&&`:

```powershell
node -c bouquet3d.js; node -c script.js; node test_audit.js
```

Confirm exit code `0` and **0 failed tests** across all sections (including Section 10 clean-naming parity).

## 4. Live Browser QA Matrix (`browser` subagent, `Model: "flash"`)

Test on `http://localhost:8768/index.html?v=<latest>`:
- Clear bouquet (`ล้างช่อ`) → confirm `0` stems, clean empty wrap framing.
- Orbit check: Front (`0°`), Elevated Front (`~22°`), Side (`~90°`), Back (`180°`), Top-Down (`~70–80°`), Reset View (`↺ รีเซ็ตมุม`).
- Wrap color switches (minimum: `Cream`, `Blush Pink`, `Midnight Black`, `Newspaper`) + Ribbon switches (`Baby Pink`, `Burgundy Wine`, `Champagne Gold`).
- For flowers:
  - Add 1 stem → verify stem stays inside `Inner_Core`, zero skirt/side poke-through, natural bloom scale.
  - Add 2nd & 3rd stems → select each via `#stem-list` or direct 3D canvas click → change each to a **different color** and confirm independent per-stem coloring.
  - Slide **Top Spread (`ความบานทรงช่อ`)** to `1.80` and back to `Auto` (`1.20`).
- Verify `0` console errors, `0` failed network requests, and `HTTP 200` for every `.glb` file.
- Inspect the browser QA final screenshot directly with `read_file` (`MediaResolution: "high"`).
