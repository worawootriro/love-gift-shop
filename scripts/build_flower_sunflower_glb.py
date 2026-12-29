"""
Sculpt a realistic 3D Velvet Sunflower (.glb) in Blender 5.3.1.
Ref: assets/images/sunflowers.png & shop/imgi_12_839531345...jpg
- Wide plush dark-chocolate raised dome center embossed with 115 Fibonacci golden-angle seed florets
- 34 sculpted golden velvet ray petals in 2 staggered rings (17 inner + 17 outer) with longitudinal ribs & lively arch
- Layered green involucre phyllary bract cup + sturdy stem + 2 broad heart-shaped ribbed sunflower leaves
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler

sys.path.insert(0, os.path.dirname(__file__))
from _flower_common import (
    GOLDEN_ANGLE,
    clear_scene,
    make_material,
    finalize_mesh,
    place_radial,
    build_stem,
    build_lathe,
    export_glb,
    render_4angle_sheet,
)


def build_sunflower_center(mat_center, parent):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # 1. Base dome cushion
    rings_n, segs = 10, 28
    disc_r = 0.64
    grid = []
    for ri in range(rings_n + 1):
        t = ri / rings_n
        rad = max(0.008, t * disc_r)
        cz = 0.18 + 0.22 * math.cos(t * math.pi * 0.52)
        row = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            row.append((bm.verts.new((math.cos(a) * rad, math.sin(a) * rad, cz)), s / segs, t))
        grid.append(row)
    for ri in range(rings_n):
        for s in range(segs):
            sn = (s + 1) % segs
            vs = [grid[ri][s], grid[ri][sn], grid[ri + 1][sn], grid[ri + 1][s]]
            f = bm.faces.new([q[0] for q in vs])
            for loop, q in zip(f.loops, vs):
                loop[uv_layer].uv = (q[1], q[2])

    # 2. 115 Fibonacci golden-angle plush seed floret nubs matching sunflowers.png!
    n_seeds = 115
    for i in range(n_seeds):
        norm_r = math.sqrt((i + 0.5) / n_seeds)
        r = norm_r * (disc_r * 0.93)
        ang = i * GOLDEN_ANGLE
        cx = math.cos(ang) * r
        cy = math.sin(ang) * r
        base_z = 0.18 + 0.22 * math.cos(norm_r * math.pi * 0.52)
        nub_r = 0.048 * (0.85 + 0.25 * norm_r)
        nub_h = 0.058
        b_segs = 6
        ring_b = []
        ring_m = []
        for s in range(b_segs):
            ba = (s / b_segs) * math.pi * 2.0
            ring_b.append((bm.verts.new((cx + math.cos(ba) * nub_r, cy + math.sin(ba) * nub_r, base_z - 0.01)), 0.2, norm_r))
            ring_m.append((bm.verts.new((cx + math.cos(ba) * nub_r * 0.72, cy + math.sin(ba) * nub_r * 0.72, base_z + nub_h * 0.65)), 0.75, norm_r))
        top_v = (bm.verts.new((cx, cy, base_z + nub_h)), 1.0, norm_r)
        for s in range(b_segs):
            sn = (s + 1) % b_segs
            q = [ring_b[s], ring_b[sn], ring_m[sn], ring_m[s]]
            f1 = bm.faces.new([x[0] for x in q])
            for lp, x in zip(f1.loops, q):
                lp[uv_layer].uv = (x[1], x[2])
            t_tri = [ring_m[s], ring_m[sn], top_v]
            f2 = bm.faces.new([x[0] for x in t_tri])
            for lp, x in zip(f2.loops, t_tri):
                lp[uv_layer].uv = (x[1], x[2])

    def ao_disc(_co, uv):
        tip_lift = uv[0]
        radial_t = uv[1]
        a = (0.44 + 0.50 * tip_lift) * (0.84 + 0.16 * radial_t)
        return (min(1.0, a * 1.06), a * 0.88, a * 0.78)

    return finalize_mesh("Sunflower_Center", bm, mat_center, ao_disc, parent=parent)


def build_sunflower_petal(name, width, length, arch_h, tip_droop, ao_base, seed, mat, parent, rows=11, cols=9):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Plump elliptic-pointed sunflower ray petal silhouette
        w_prof = math.sin((u ** 0.72) * math.pi) ** 0.76
        w_prof = max(0.08, 0.22 * (1.0 - u) + 0.92 * w_prof)
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * (width * 0.5) * w_prof

            # Shallow plush channel + ribbed chenille/velvet grooves + lively arch
            channel = 0.08 * width * (v * v) * math.sin(u * math.pi)
            rib = 0.014 * math.cos(v * math.pi * 4.0) * math.sin(u * math.pi)
            arch = -arch_h * math.sin(u * math.pi * 0.88) + tip_droop * (u ** 2.3)
            wave = 0.018 * math.sin(u * math.pi * 2.0 + seed) * v
            y = arch - channel + rib + wave
            z = u * length
            row_v.append((bm.verts.new((x, y, z)), frac, u))
        grid.append(row_v)

    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([item[0] for item in vs])
            for loop, item in zip(f.loops, vs):
                loop[uv_layer].uv = (item[1], item[2])

    def ao_p(_co, uv):
        u = uv[1]
        rib_ao = 0.96 + 0.04 * math.cos((uv[0] * 2.0 - 1.0) * math.pi * 4.0)
        a = max(0.45, min(1.0, (ao_base + (1.0 - ao_base) * (u ** 0.55)) * rib_ao))
        return (min(1.0, a * 1.04), a * 0.95, a * 0.84)

    return finalize_mesh(name, bm, mat, ao_p, solidify=0.013, parent=parent)


def build_sunflower_bracts(mat_leaf, parent, count=16):
    for i in range(count):
        az = (i / count) * math.pi * 2.0
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        rows, cols = 6, 4
        grid = []
        for r in range(rows + 1):
            u = r / rows
            w = 0.24 * (1.0 - u ** 1.15)
            y = 0.04 * math.sin(u * math.pi)
            z = u * 0.52
            row = []
            for c in range(cols + 1):
                frac = c / cols
                v = frac * 2.0 - 1.0
                row.append((bm.verts.new((v * w * 0.5, y - 0.03 * v * v, z)), frac, u))
            grid.append(row)
        for r in range(rows):
            for c in range(cols):
                vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
                f = bm.faces.new([q[0] for q in vs])
                for lp, q in zip(f.loops, vs):
                    lp[uv].uv = (q[1], q[2])
        br = finalize_mesh(f"Sunflower_Bract_{i + 1}", bm, mat_leaf, lambda _c, u2: (0.66 + 0.30 * u2[1], 0.76 + 0.24 * u2[1], 0.62), solidify=0.011, parent=parent)
        place_radial(br, az, 0.36, 0.06, math.radians(72.0))


def build_sunflower_leaf(name, z_base, az_deg, length, width, mat_leaf):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rows, cols = 11, 8
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Broad cordate/heart-lance sunflower leaf with gentle锯齿 serration
        serr = 0.94 + 0.06 * math.sin(u * math.pi * 10.0)
        w = width * (math.sin((u ** 0.62) * math.pi) ** 0.74) * serr
        y = 0.08 + length * u * 0.90
        z = length * (0.28 * math.sin(u * math.pi * 0.68) - 0.20 * (u ** 2.0))
        row = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            row.append((bm.verts.new((v * w * 0.5, y, z + 0.05 * abs(v))), frac, u))
        grid.append(row)
    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([q[0] for q in vs])
            for lp, q in zip(f.loops, vs):
                lp[uv_layer].uv = (q[1], q[2])
    obj = finalize_mesh(name, bm, mat_leaf, lambda _c, uv: (0.64 + 0.34 * uv[1], 0.74 + 0.26 * uv[1], 0.60 + 0.30 * uv[1]), solidify=0.014)
    place_radial(obj, math.radians(az_deg), 0.08, z_base, 0.0)
    return obj


def main():
    clear_scene()

    mat_petal = make_material("mat_sunflower_petal", (1.0, 0.72, 0.04, 1.0), roughness=0.62, metallic=0.02)
    mat_center = make_material("mat_sunflower_center", (0.26, 0.12, 0.06, 1.0), roughness=0.82, metallic=0.02)
    mat_leaf = make_material("mat_sunflower_leaf", (0.15, 0.33, 0.15, 1.0), roughness=0.58, metallic=0.02)
    mat_stem = make_material("mat_sunflower_stem", (0.17, 0.35, 0.16, 1.0), roughness=0.62, metallic=0.02)

    stem_top = build_stem("Sunflower_Stem", mat_stem, z_start=0.42, z_end=6.42, r_base=0.125, r_top=0.105, sway_x=0.05, sway_y=0.07)

    bloom_root = bpy.data.objects.new("Sunflower_Bloom_Root", None)
    bpy.context.collection.objects.link(bloom_root)
    bloom_root.location = Vector((stem_top[0], stem_top[1], stem_top[2] - 0.02))
    # Tilt +34° forward toward -Y viewer so the big cheerful dark-brown disc & golden rays face front!
    bloom_root.rotation_euler = Euler((math.radians(34.0), 0.0, math.radians(5.0)), "XYZ")

    build_lathe(
        "Sunflower_Receptacle",
        [(-0.04, 0.105), (0.04, 0.28), (0.12, 0.50), (0.18, 0.62)],
        22,
        mat_leaf,
        lambda _c, _u: (0.72, 0.84, 0.68),
        parent=bloom_root,
    )
    build_sunflower_bracts(mat_leaf, bloom_root, count=16)
    build_sunflower_center(mat_center, bloom_root)

    # Inner ring: 17 lush golden ray petals
    n_in = 17
    for i in range(n_in):
        az = (i / n_in) * math.pi * 2.0
        lean_j = 70.0 + ((i * 5) % 3 - 1) * 2.5
        pt = build_sunflower_petal(
            f"Sunflower_Petal_In_{i + 1}",
            width=0.36,
            length=0.92,
            arch_h=0.10,
            tip_droop=0.06,
            ao_base=0.64,
            seed=i * 1.1,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(pt, az, 0.56, 0.20, math.radians(lean_j), roll_rad=math.radians(((i % 2) * 2 - 1) * 3.0))

    # Outer staggered ring: 17 longer golden ray petals
    n_out = 17
    for i in range(n_out):
        az = ((i + 0.5) / n_out) * math.pi * 2.0
        lean_j = 79.0 + ((i * 7) % 3 - 1) * 2.5
        pt = build_sunflower_petal(
            f"Sunflower_Petal_Out_{i + 1}",
            width=0.38,
            length=0.98,
            arch_h=0.09,
            tip_droop=0.09,
            ao_base=0.58,
            seed=i * 1.7 + 0.5,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(pt, az, 0.58, 0.16, math.radians(lean_j), roll_rad=math.radians(((i % 2) * 2 - 1) * -2.5))

    build_sunflower_leaf("Sunflower_Leaf_L", 4.45, 116.0, 1.50, 0.86, mat_leaf)
    build_sunflower_leaf("Sunflower_Leaf_R", 4.95, -114.0, 1.42, 0.80, mat_leaf)

    export_glb("flower-sunflower.glb")
    render_4angle_sheet("sunflower", focus_z=6.5, cam_dist=6.2)


if __name__ == "__main__":
    main()
