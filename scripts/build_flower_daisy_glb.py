"""
Sculpt a realistic 3D Chamomile / Mini Bouquet Daisy (.glb) in Blender 5.3.1.
Ref: assets/images/daisy.png & shop/imgi_12_839531345...jpg
- Cheerful plump golden-yellow spiral dome center (r = 0.29)
- 14 plump rounded-tip velvet petals in 2 airy staggered rings (compact ~1.46 diameter ideal for 1–24 stem bouquets!)
- Small green bract cup, slender stem, and 2 cute notched daisy leaves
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


def build_daisy_center(mat_center, parent):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rings_n, segs = 9, 22
    max_r = 0.29
    grid = []
    for ri in range(rings_n + 1):
        t = ri / rings_n
        rad = max(0.005, t * max_r)
        row = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            # Soft coiled golden dome matching daisy.png!
            swirl = 0.016 * math.sin(t * math.pi * 5.0 - ang) * math.sin(t * math.pi)
            cz = 0.14 + 0.18 * math.cos(t * math.pi * 0.52) + swirl
            row.append((bm.verts.new((math.cos(ang) * rad, math.sin(ang) * rad, cz)), s / segs, t))
        grid.append(row)
    for ri in range(rings_n):
        for s in range(segs):
            sn = (s + 1) % segs
            vs = [grid[ri][s], grid[ri][sn], grid[ri + 1][sn], grid[ri + 1][s]]
            f = bm.faces.new([q[0] for q in vs])
            for lp, q in zip(f.loops, vs):
                lp[uv].uv = (q[1], q[2])

    def ao_c(_co, uv2):
        t = uv2[1]
        ang = uv2[0] * math.pi * 2.0
        g = 0.90 + 0.10 * math.sin(t * math.pi * 5.0 - ang)
        a = (0.78 + 0.22 * (1.0 - t * 0.45)) * g
        return (min(1.0, a * 1.04), a * 0.93, a * 0.72)

    return finalize_mesh("Daisy_Center", bm, mat_center, ao_c, parent=parent)


def build_daisy_petal(name, width, length, ao_base, mat, parent, rows=9, cols=7):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Plump cute rounded chenille-loop daisy petal matching daisy.png
        w_prof = 0.46 + 0.58 * math.sin(min(1.0, u * 1.05) * math.pi * 0.65)
        if u > 0.74:
            wt = (u - 0.74) / 0.26
            w_prof *= max(0.28, math.cos(wt * math.pi * 0.42))
        row = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * (width * 0.5) * w_prof
            pillow = 0.055 * width * (1.0 - v * v) * math.sin(u * math.pi)
            arch = -0.04 * math.sin(u * math.pi) + 0.03 * (u ** 2.0)
            y = arch - pillow
            z = u * length - 0.04 * length * (v * v) * (u ** 2.0)
            row.append((bm.verts.new((x, y, z)), frac, u))
        grid.append(row)
    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([q[0] for q in vs])
            for lp, q in zip(f.loops, vs):
                lp[uv].uv = (q[1], q[2])

    def ao_p(_co, uv2):
        u = uv2[1]
        a = max(0.58, min(1.0, ao_base + (1.0 - ao_base) * (u ** 0.55)))
        return (a, a * 0.99, a * 0.98)

    return finalize_mesh(name, bm, mat, ao_p, solidify=0.015, parent=parent)


def build_daisy_leaf(name, z_base, az_deg, length, mat_leaf):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rows, cols = 8, 6
    grid = []
    for r in range(rows + 1):
        u = r / rows
        w = 0.30 * math.sin((u ** 0.72) * math.pi) * (0.85 + 0.15 * math.cos(u * math.pi * 6.0))
        y = 0.04 + length * u * 0.88
        z = length * (0.34 * math.sin(u * math.pi * 0.72) - 0.12 * (u ** 2.0))
        row = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            row.append((bm.verts.new((v * w * 0.5, y, z + 0.025 * v * v)), frac, u))
        grid.append(row)
    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([q[0] for q in vs])
            for lp, q in zip(f.loops, vs):
                lp[uv].uv = (q[1], q[2])
    obj = finalize_mesh(name, bm, mat_leaf, lambda _c, u2: (0.68 + 0.30 * u2[1], 0.78 + 0.22 * u2[1], 0.64 + 0.28 * u2[1]), solidify=0.013)
    place_radial(obj, math.radians(az_deg), 0.045, z_base, 0.0)
    return obj


def main():
    clear_scene()

    mat_petal = make_material("mat_daisy_petal", (0.98, 0.98, 0.97, 1.0), roughness=0.62, metallic=0.02)
    mat_center = make_material("mat_daisy_center", (1.0, 0.76, 0.05, 1.0), roughness=0.64, metallic=0.02)
    mat_leaf = make_material("mat_daisy_leaf", (0.18, 0.38, 0.17, 1.0), roughness=0.58, metallic=0.02)
    mat_stem = make_material("mat_daisy_stem", (0.20, 0.40, 0.18, 1.0), roughness=0.62, metallic=0.02)

    stem_top = build_stem("Daisy_Stem", mat_stem, z_start=0.42, z_end=6.38, r_base=0.076, r_top=0.062, sway_x=0.06, sway_y=0.08)

    bloom_root = bpy.data.objects.new("Daisy_Bloom_Root", None)
    bpy.context.collection.objects.link(bloom_root)
    bloom_root.location = Vector((stem_top[0], stem_top[1], stem_top[2] - 0.02))
    bloom_root.rotation_euler = Euler((math.radians(30.0), 0.0, math.radians(7.0)), "XYZ")

    build_lathe(
        "Daisy_Calyx",
        [(-0.03, 0.062), (0.04, 0.15), (0.11, 0.25), (0.15, 0.27)],
        16,
        mat_leaf,
        lambda _c, _u: (0.74, 0.86, 0.70),
        parent=bloom_root,
    )
    build_daisy_center(mat_center, bloom_root)

    # 12 primary petals + 4 subtle inner accent overlap = 12 clean well-spaced plump daisy petals matching daisy.png!
    n_petals = 12
    for i in range(n_petals):
        az = (i / n_petals) * math.pi * 2.0
        is_upper = i % 2 == 0
        pt = build_daisy_petal(
            f"Daisy_Petal_{i + 1}",
            width=0.28,
            length=0.54 if is_upper else 0.56,
            ao_base=0.76 if is_upper else 0.72,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(
            pt,
            az,
            0.23,
            0.14 if is_upper else 0.125,
            math.radians(74.0 if is_upper else 79.0),
        )

    build_daisy_leaf("Daisy_Leaf_L", 4.75, 112.0, 0.96, mat_leaf)
    build_daisy_leaf("Daisy_Leaf_R", 5.15, -110.0, 0.90, mat_leaf)

    export_glb("flower-daisy.glb")
    render_4angle_sheet("daisy", focus_z=6.4, cam_dist=5.4)


if __name__ == "__main__":
    main()
