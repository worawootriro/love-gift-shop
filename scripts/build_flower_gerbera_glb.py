"""
Sculpt a realistic 3D Velvet Gerbera Daisy (.glb) in Blender 5.3.1.
Ref: assets/images/gerbera.png & hero-bouquet-clean.png ("กลีบซ้อนฟูวงเกสรขาวน่ารัก")
- Signature two-tone center: bright golden inner disc cushion surrounded by a fluffy raised ivory-white stamen collar ring!
- 42 slim spooned velvet strap petals across 3 dense staggered tiers (12 inner + 15 mid + 15 outer)
- Cupped green involucre calyx + clean leafless gerbera scape stem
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


def build_gerbera_centers(mat_center, mat_ring, parent):
    # 1. Warm golden inner eye disc (r = 0.25) with micro-floret bumps
    bm_c = bmesh.new()
    uv_c = bm_c.loops.layers.uv.new("UVMap")
    rings_n, segs = 7, 22
    r_eye = 0.25
    grid = []
    for ri in range(rings_n + 1):
        t = ri / rings_n
        rad = max(0.005, t * r_eye)
        cz = 0.22 + 0.10 * math.cos(t * math.pi * 0.5)
        row = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            bump = 0.012 * math.sin(t * math.pi * 6.0) * math.cos(a * 8.0)
            row.append((bm_c.verts.new((math.cos(a) * rad, math.sin(a) * rad, cz + bump)), s / segs, t))
        grid.append(row)
    for ri in range(rings_n):
        for s in range(segs):
            sn = (s + 1) % segs
            vs = [grid[ri][s], grid[ri][sn], grid[ri + 1][sn], grid[ri + 1][s]]
            f = bm_c.faces.new([q[0] for q in vs])
            for lp, q in zip(f.loops, vs):
                lp[uv_c].uv = (q[1], q[2])
    finalize_mesh("Gerbera_Golden_Eye", bm_c, mat_center, lambda _c, uv: (1.0, 0.92 - 0.10 * uv[1], 0.65), parent=parent)

    # 2. Fluffy raised ivory-white stamen collar ring + solid ivory cushion base (no green calyx gaps!)
    build_lathe(
        "Gerbera_Collar_Base",
        [(0.19, 0.22), (0.22, 0.41), (0.19, 0.43)],
        24,
        mat_ring,
        lambda _c, _u: (0.90, 0.89, 0.87),
        parent=parent,
        cap_bottom=False,
    )
    bm_w = bmesh.new()
    uv_w = bm_w.loops.layers.uv.new("UVMap")
    n_loops = 32
    for i in range(n_loops):
        ring_layer = i % 2
        rad = 0.27 + ring_layer * 0.10
        ang = (i / n_loops) * math.pi * 2.0 + ring_layer * 0.08
        cx = math.cos(ang) * rad
        cy = math.sin(ang) * rad
        # Plump upright chenille/stamen puff bead
        b_segs = 6
        rb = 0.058
        rh = 0.125 - ring_layer * 0.015
        bz = 0.19
        ring_1, ring_2 = [], []
        for s in range(b_segs):
            ba = (s / b_segs) * math.pi * 2.0
            ring_1.append((bm_w.verts.new((cx + math.cos(ba) * rb, cy + math.sin(ba) * rb, bz)), 0.3, 0.5))
            ring_2.append((bm_w.verts.new((cx + math.cos(ba) * rb * 0.85, cy + math.sin(ba) * rb * 0.85, bz + rh * 0.72)), 0.82, 0.5))
        tv = (bm_w.verts.new((cx, cy, bz + rh)), 1.0, 0.5)
        for s in range(b_segs):
            sn = (s + 1) % b_segs
            q = [ring_1[s], ring_1[sn], ring_2[sn], ring_2[s]]
            f1 = bm_w.faces.new([x[0] for x in q])
            for lp, x in zip(f1.loops, q):
                lp[uv_w].uv = (x[1], x[2])
            tri = [ring_2[s], ring_2[sn], tv]
            f2 = bm_w.faces.new([x[0] for x in tri])
            for lp, x in zip(f2.loops, tri):
                lp[uv_w].uv = (x[1], x[2])

    finalize_mesh(
        "Gerbera_White_Collar",
        bm_w,
        mat_ring,
        lambda _c, uv: (0.76 + 0.24 * uv[0], 0.75 + 0.25 * uv[0], 0.73 + 0.25 * uv[0]),
        parent=parent,
    )


def build_gerbera_petal(name, width, length, spoon_up, ao_base, mat, parent, rows=10, cols=7):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Narrow strap base -> plump rounded-tip velvet tongue petal matching gerbera.png
        w_prof = 0.42 + 0.62 * math.sin(min(1.0, u * 1.05) * math.pi * 0.64)
        if u > 0.78:
            wt = (u - 0.78) / 0.22
            w_prof *= max(0.24, math.cos(wt * math.pi * 0.42))
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * (width * 0.5) * w_prof
            # Plush rounded pillow cross-section + gentle upward spoon cup (-Y)
            pillow = 0.045 * width * (1.0 - v * v) * math.sin(u * math.pi)
            cup = -spoon_up * (u ** 1.55)
            y = cup - pillow
            top_round = -0.05 * length * (v * v) * (u ** 2.0)
            z = u * length + top_round
            row_v.append((bm.verts.new((x, y, z)), frac, u))
        grid.append(row_v)

    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([item[0] for item in vs])
            for lp, item in zip(f.loops, vs):
                lp[uv_layer].uv = (item[1], item[2])

    def ao_p(_co, uv):
        u = uv[1]
        v = abs(uv[0] * 2.0 - 1.0)
        a = max(0.46, min(1.0, (ao_base + (1.0 - ao_base) * (u ** 0.58)) * (0.97 - 0.05 * v)))
        return (min(1.0, a + (1.0 - a) * 0.08), a * 0.96, a * 0.98)

    return finalize_mesh(name, bm, mat, ao_p, solidify=0.014, parent=parent)


def main():
    clear_scene()

    mat_petal = make_material("mat_gerbera_petal", (0.96, 0.59, 0.71, 1.0), roughness=0.64, metallic=0.02)
    mat_center = make_material("mat_gerbera_center", (0.98, 0.80, 0.08, 1.0), roughness=0.66, metallic=0.02)
    mat_ring = make_material("mat_gerbera_ring", (0.98, 0.97, 0.95, 1.0), roughness=0.72, metallic=0.02)
    mat_stem = make_material("mat_gerbera_stem", (0.19, 0.40, 0.17, 1.0), roughness=0.60, metallic=0.02)

    stem_top = build_stem("Gerbera_Stem", mat_stem, z_start=0.42, z_end=6.42, r_base=0.098, r_top=0.082, sway_x=0.06, sway_y=0.08)

    bloom_root = bpy.data.objects.new("Gerbera_Bloom_Root", None)
    bpy.context.collection.objects.link(bloom_root)
    bloom_root.location = Vector((stem_top[0], stem_top[1], stem_top[2] - 0.02))
    bloom_root.rotation_euler = Euler((math.radians(34.0), 0.0, math.radians(-5.0)), "XYZ")

    build_lathe(
        "Gerbera_Calyx",
        [(-0.04, 0.082), (0.05, 0.20), (0.13, 0.34), (0.17, 0.39)],
        20,
        mat_stem,
        lambda _c, _u: (0.74, 0.86, 0.70),
        parent=bloom_root,
    )

    build_gerbera_centers(mat_center, mat_ring, bloom_root)

    # 3 dense staggered tiers (12 inner short + 15 mid + 15 outer = 42 plush petals!)
    tiers = [
        (12, 0.39, 0.24, 0.56, 62.0, 0.06, 0.68, 0.19, 0.0),
        (15, 0.42, 0.27, 0.76, 73.0, 0.07, 0.62, 0.17, 0.33),
        (15, 0.44, 0.29, 0.84, 81.0, 0.05, 0.56, 0.14, 0.66),
    ]
    for ti, (cnt, rad, w, ln, lean_d, spoon, ao_b, z_o, phase) in enumerate(tiers):
        for i in range(cnt):
            az = ((i + phase) / cnt) * math.pi * 2.0
            pt = build_gerbera_petal(
                f"Gerbera_T{ti + 1}_{i + 1}",
                width=w,
                length=ln,
                spoon_up=spoon,
                ao_base=ao_b,
                mat=mat_petal,
                parent=bloom_root,
            )
            place_radial(pt, az, rad, z_o, math.radians(lean_d + ((i % 3) - 1) * 1.5))

    export_glb("flower-gerbera.glb")
    render_4angle_sheet("gerbera", focus_z=6.5, cam_dist=6.0)


if __name__ == "__main__":
    main()
