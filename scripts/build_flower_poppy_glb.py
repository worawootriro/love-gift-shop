"""
Sculpt a realistic 3D Ruffled Velvet Poppy with Pearl-Swirl Stamen Center (.glb) in Blender 5.3.1.
Ref: assets/images/shop/imgi_20_830325176...jpg ("กลีบใหญ่เกสรขดมุกขาว") & poppy.png
- 5 broad cupped fan-heart velvet petals in 2 overlapping tiers (2 inner + 3 outer)
  with delicate crinkle-pleat ribs and ruffled upper rims
- Coiled ivory-cream spiral center cushion ringed by 14 slender filaments with luminous white pearl stamen beads
- Slender gently nodding stem + 2 lobed botanical poppy leaves
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler

sys.path.insert(0, os.path.dirname(__file__))
from _flower_common import (
    clear_scene,
    make_material,
    finalize_mesh,
    place_radial,
    build_stem,
    build_lathe,
    export_glb,
    render_4angle_sheet,
)


def build_poppy_petal(name, width, height, cup_depth, crinkle_amp, ao_base, seed, mat, parent, rows=13, cols=15):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Wide fan-heart poppy petal (narrow claw -> generous rounded fan upper margin with slight central cleft)
        w_prof = 0.20 + 0.84 * (u ** 0.58)
        if u > 0.82:
            wt = (u - 0.82) / 0.18
            w_prof *= max(0.25, math.cos(wt * math.pi * 0.36))
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * (width * 0.5) * w_prof

            cup = cup_depth * (v * v) * math.sin(u * math.pi * 0.88)
            belly = 0.22 * height * math.sin(u * math.pi * 0.80)
            # Signature radial velvet crinkle ribs + wavy upper margin!
            pleat = crinkle_amp * math.cos(v * math.pi * 4.5 + seed) * (u ** 1.15)
            lip_wave = 0.045 * math.sin(v * math.pi * 3.0 + seed * 0.7) * (u ** 2.2)
            y = belly - cup + pleat + lip_wave

            # Rounded fan rim with gentle sweetheart dip at v=0
            rim_curve = -0.14 * height * (v * v) * (u ** 1.5)
            heart_dip = -0.05 * height * max(0.0, 1.0 - abs(v) * 3.2) * (u ** 2.6)
            z = u * height + rim_curve + heart_dip
            row_v.append((bm.verts.new((x, y, z)), frac, u))
        grid.append(row_v)

    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([item[0] for item in vs])
            for loop, item in zip(f.loops, vs):
                loop[uv_layer].uv = (item[1], item[2])

    def ao_fn(_co, uv):
        u = uv[1]
        pleat_ao = 0.95 + 0.05 * math.cos((uv[0] * 2.0 - 1.0) * math.pi * 4.5 + seed)
        a = max(0.40, min(1.0, (ao_base + (1.0 - ao_base) * (u ** 0.62)) * pleat_ao))
        return (min(1.0, a + (1.0 - a) * 0.07), a * 0.96, a * 0.98)

    return finalize_mesh(name, bm, mat, ao_fn, solidify=0.013, parent=parent)


def build_spiral_cushion(mat_center, parent):
    """Coiled ivory-cream spiral center dome matching shop poppy photo."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rings_n, segs = 12, 24
    grid = []
    max_r = 0.34
    for ri in range(rings_n + 1):
        t = ri / rings_n
        rad = max(0.006, t * max_r)
        row = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            # Spiral ridge emboss!
            spiral_wave = 0.022 * math.sin(t * math.pi * 7.0 - ang) * math.sin(t * math.pi)
            cz = 0.22 + 0.16 * math.cos(t * math.pi * 0.5) + spiral_wave
            row.append((bm.verts.new((math.cos(ang) * rad, math.sin(ang) * rad, cz)), s / segs, t))
        grid.append(row)
    for ri in range(rings_n):
        for s in range(segs):
            sn = (s + 1) % segs
            vs = [grid[ri][s], grid[ri][sn], grid[ri + 1][sn], grid[ri + 1][s]]
            f = bm.faces.new([q[0] for q in vs])
            for loop, q in zip(f.loops, vs):
                loop[uv_layer].uv = (q[1], q[2])

    def ao_c(co, uv):
        t = uv[1]
        ang = uv[0] * math.pi * 2.0
        groove = 0.88 + 0.12 * math.sin(t * math.pi * 7.0 - ang)
        a = (0.78 + 0.22 * (1.0 - t * 0.4)) * groove
        return (a, a * 0.98, a * 0.93)

    return finalize_mesh("Poppy_Spiral_Center", bm, mat_center, ao_c, parent=parent)


def build_pearl_stamens(mat_center, mat_pearl, parent, count=14):
    for i in range(count):
        az = (i / count) * math.pi * 2.0 + (i % 2) * 0.12
        lean = math.radians(34.0 + (i % 3) * 7.0)
        ln = 0.46 + (i % 2) * 0.07
        # Slender filament stalk
        bm_f = bmesh.new()
        bmesh.ops.create_cone(bm_f, cap_ends=True, cap_tris=False, segments=6, radius1=0.013, radius2=0.010, depth=ln)
        for v in bm_f.verts:
            v.co.z += ln * 0.5
        fil = finalize_mesh(f"Poppy_Fil_{i + 1}", bm_f, mat_center, lambda _c, _u: (0.94, 0.93, 0.88), parent=parent)
        place_radial(fil, az, 0.28, 0.22, lean)

        # Round pearl bead tip
        bm_p = bmesh.new()
        bmesh.ops.create_uvsphere(bm_p, u_segments=10, v_segments=8, radius=0.044)
        prl = finalize_mesh(f"Poppy_Pearl_{i + 1}", bm_p, mat_pearl, lambda _c, _u: (1.0, 0.99, 0.97), parent=parent)
        out_r = 0.28 + math.sin(lean) * ln
        out_z = 0.22 + math.cos(lean) * ln
        prl.location = Vector((-math.sin(az) * out_r, math.cos(az) * out_r, out_z))


def build_poppy_leaf(name, z_base, az_deg, length, mat_leaf):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rows, cols = 12, 8
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Scalloped pinnate-lobed poppy leaf silhouette
        lobes = 0.72 + 0.28 * abs(math.sin(u * math.pi * 3.5))
        w = 0.52 * math.sin((u ** 0.75) * math.pi) * lobes
        y = 0.05 + length * u * 0.88
        z = length * (0.34 * math.sin(u * math.pi * 0.7) - 0.16 * (u ** 2.1))
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            row_v.append((bm.verts.new((v * w * 0.5, y, z + 0.04 * (v * v))), frac, u))
        grid.append(row_v)
    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([item[0] for item in vs])
            for loop, item in zip(f.loops, vs):
                loop[uv_layer].uv = (item[1], item[2])
    obj = finalize_mesh(name, bm, mat_leaf, lambda _c, uv: (0.65 + 0.34 * uv[1], 0.74 + 0.26 * uv[1], 0.64 + 0.30 * uv[1]), solidify=0.013)
    place_radial(obj, math.radians(az_deg), 0.05, z_base, 0.0)
    return obj


def main():
    clear_scene()

    mat_petal = make_material("mat_poppy_petal", (0.96, 0.68, 0.76, 1.0), roughness=0.64, metallic=0.02)
    mat_center = make_material("mat_poppy_center", (0.97, 0.95, 0.89, 1.0), roughness=0.58, metallic=0.02)
    mat_pearl = make_material("mat_poppy_pearl", (0.99, 0.98, 0.96, 1.0), roughness=0.22, metallic=0.10)
    mat_leaf = make_material("mat_poppy_leaf", (0.17, 0.35, 0.16, 1.0), roughness=0.56, metallic=0.02)
    mat_stem = make_material("mat_poppy_stem", (0.19, 0.38, 0.18, 1.0), roughness=0.62, metallic=0.02)

    stem_top = build_stem("Poppy_Stem", mat_stem, z_start=0.42, z_end=6.42, r_base=0.088, r_top=0.072, sway_x=0.08, sway_y=0.10)

    bloom_root = bpy.data.objects.new("Poppy_Bloom_Root", None)
    bpy.context.collection.objects.link(bloom_root)
    bloom_root.location = Vector((stem_top[0], stem_top[1], stem_top[2] - 0.02))
    bloom_root.rotation_euler = Euler((math.radians(28.0), 0.0, math.radians(-6.0)), "XYZ")

    build_lathe(
        "Poppy_Calyx",
        [(-0.03, 0.072), (0.08, 0.15), (0.20, 0.30), (0.26, 0.26)],
        16,
        mat_stem,
        lambda _c, _u: (0.75, 0.86, 0.72),
        parent=bloom_root,
    )

    build_spiral_cushion(mat_center, bloom_root)
    build_pearl_stamens(mat_center, mat_pearl, bloom_root, count=14)

    # 3 Inner cupped ruffled petals + 5 Evenly-spaced broad outer fan-heart petals (full 360° lush overlap matching imgi_20!)
    for i in range(3):
        az = math.radians(i * 120.0 + 36.0)
        pt = build_poppy_petal(
            f"Poppy_Inner_{i + 1}",
            width=1.34,
            height=1.26,
            cup_depth=0.32,
            crinkle_amp=0.025,
            ao_base=0.52,
            seed=i * 2.1,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(pt, az, 0.17, 0.19, math.radians(40.0))

    for i in range(5):
        az = math.radians(i * 72.0)
        pt = build_poppy_petal(
            f"Poppy_Outer_{i + 1}",
            width=1.52,
            height=1.40,
            cup_depth=0.28,
            crinkle_amp=0.030,
            ao_base=0.60,
            seed=i * 1.6 + 0.8,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(pt, az, 0.21, 0.15, math.radians(52.0 + (i % 2) * 3.0))

    build_poppy_leaf("Poppy_Leaf_L", 4.45, 122.0, 1.48, mat_leaf)
    build_poppy_leaf("Poppy_Leaf_R", 4.95, -116.0, 1.38, mat_leaf)

    export_glb("flower-poppy.glb")
    render_4angle_sheet("poppy", focus_z=6.7, cam_dist=6.1)


if __name__ == "__main__":
    main()
