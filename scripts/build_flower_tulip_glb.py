"""
Sculpt a realistic 3D velvet Dutch Goblet Tulip (.glb) in Blender 5.3.1.
Ref: assets/images/tulip.png & hero-bouquet-clean.png
- 6 plump spoon-cupped overlapping tepals in 2 whorls (3 inner + 3 outer offset 60°)
  with soft vertical velvet ribs and gently inward-kissing rounded tips
- Subtle pale-green inner ovary & 6 dark stamen tips nestled inside the goblet
- 2 graceful sheathing V-channel tulip lance leaves embracing the stem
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


def build_tulip_tepal(name, width, height, cup_depth, tip_tuck, rib_amp, ao_base, mat, parent, rows=13, cols=13):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Classic plump egg-shaped tulip tepal silhouette (broad smooth belly -> soft rounded tip)
        w_prof = 0.26 + 0.78 * math.sin(min(1.0, u * 1.04) * math.pi * 0.62)
        if u > 0.74:
            wt = (u - 0.74) / 0.26
            w_prof *= max(0.14, math.cos(wt * math.pi * 0.44))
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * (width * 0.5) * w_prof

            # Deep inward spoon cup (-Y) + plump outward egg belly (+Y) + inward-tucked upper tip (-Y)
            cup = cup_depth * (v * v) * math.sin(u * math.pi * 0.88)
            belly = 0.26 * height * math.sin(u * math.pi * 0.84)
            tuck_t = max(0.0, (u - 0.62) / 0.38)
            tuck = tip_tuck * (tuck_t ** 1.7) * (1.0 - 0.25 * v * v)
            # Soft plush chenille/velvet vertical fluting ribs matching tulip.png!
            rib = rib_amp * math.cos(v * math.pi * 5.0) * math.sin(u * math.pi)
            y = belly - cup - tuck + rib

            top_round = -0.08 * height * (v * v) * (u ** 1.8)
            z = u * height + top_round - tuck * 0.20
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
        v = abs(uv[0] * 2.0 - 1.0)
        rib_ao = 0.96 + 0.04 * math.cos((uv[0] * 2.0 - 1.0) * math.pi * 5.0)
        a = (ao_base + (1.0 - ao_base) * (u ** 0.68)) * (0.95 + 0.05 * v) * rib_ao
        a = max(0.36, min(1.0, a))
        return (min(1.0, a + (1.0 - a) * 0.06), a * 0.97, min(1.0, a + (1.0 - a) * 0.04))

    return finalize_mesh(name, bm, mat, ao_fn, solidify=0.015, parent=parent)


def build_tulip_leaf(name, z_base, length, max_w, az_deg, arch_deg, mat_leaf, rows=14, cols=8):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []
    for r in range(rows + 1):
        u = r / rows
        w = max_w * (0.36 + 0.64 * math.sin(u * math.pi * 0.78)) * ((1.0 - u * 0.88) ** 0.52)
        # Sheathing base hugs stem, then arches gracefully outward
        y_arch = 0.08 + length * (0.18 * u + 0.28 * (u ** 1.9))
        z_rise = length * (0.92 * u - 0.14 * (u ** 2.4))
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * w * 0.5
            # Classic V-folded tulip leaf blade cupping inward toward stem
            v_cup = 0.14 * w * (1.0 - abs(v)) + 0.08 * w * (v * v)
            y = y_arch - v_cup
            z = z_rise
            row_v.append((bm.verts.new((x, y, z)), frac, u))
        grid.append(row_v)

    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([item[0] for item in vs])
            for loop, item in zip(f.loops, vs):
                loop[uv_layer].uv = (item[1], item[2])

    def ao_leaf(_co, uv):
        u = uv[1]
        a = 0.62 + 0.38 * (u ** 0.65)
        return (a * 0.90, a, a * 0.86)

    obj = finalize_mesh(name, bm, mat_leaf, ao_leaf, solidify=0.015)
    place_radial(obj, math.radians(az_deg), 0.05, z_base, math.radians(arch_deg))
    return obj


def main():
    clear_scene()

    mat_petal = make_material("mat_tulip_petal", (0.90, 0.34, 0.56, 1.0), roughness=0.64, metallic=0.02)
    mat_leaf = make_material("mat_tulip_leaf", (0.17, 0.36, 0.16, 1.0), roughness=0.56, metallic=0.02)
    mat_stem = make_material("mat_tulip_stem", (0.19, 0.39, 0.18, 1.0), roughness=0.60, metallic=0.02)

    stem_top = build_stem("Tulip_Stem", mat_stem, z_start=0.42, z_end=6.35, r_base=0.095, r_top=0.082, sway_x=0.05, sway_y=0.07)

    bloom_root = bpy.data.objects.new("Tulip_Bloom_Root", None)
    bpy.context.collection.objects.link(bloom_root)
    bloom_root.location = Vector((stem_top[0], stem_top[1], stem_top[2] - 0.02))
    bloom_root.rotation_euler = Euler((math.radians(17.0), 0.0, math.radians(8.0)), "XYZ")

    # Small green receptacle base + central 3-lobed tulip ovary column inside cup
    build_lathe(
        "Tulip_Receptacle",
        [(-0.03, 0.082), (0.08, 0.14), (0.20, 0.22), (0.30, 0.18)],
        16,
        mat_stem,
        lambda co, _u: (0.76, 0.86, 0.74),
        parent=bloom_root,
    )
    build_lathe(
        "Tulip_Pistil",
        [(0.18, 0.07), (0.55, 0.085), (0.88, 0.065), (0.96, 0.10), (1.02, 0.02)],
        12,
        mat_leaf,
        lambda _c, _u: (0.85, 0.96, 0.72),
        parent=bloom_root,
        cap_top=True,
    )

    # Inner whorl: 3 plump upright cupped tepals
    for i in range(3):
        az = math.radians(i * 120.0 + 30.0)
        tp = build_tulip_tepal(
            f"Tulip_Inner_{i + 1}",
            width=1.08,
            height=1.74,
            cup_depth=0.38,
            tip_tuck=0.26,
            rib_amp=0.018,
            ao_base=0.46,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(tp, az, 0.15, 0.18, math.radians(11.0), roll_rad=math.radians(-4.0))

    # Outer whorl: 3 slightly broader embracing tepals offset by 60°
    for i in range(3):
        az = math.radians(i * 120.0 + 90.0)
        tp = build_tulip_tepal(
            f"Tulip_Outer_{i + 1}",
            width=1.20,
            height=1.78,
            cup_depth=0.36,
            tip_tuck=0.20,
            rib_amp=0.020,
            ao_base=0.58,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(tp, az, 0.20, 0.15, math.radians(16.5), roll_rad=math.radians(3.0))

    # 2 signature tulip sheathing lance leaves rising up alongside the bloom
    build_tulip_leaf("Tulip_Leaf_L", z_base=3.25, length=3.15, max_w=0.68, az_deg=96.0, arch_deg=14.0, mat_leaf=mat_leaf)
    build_tulip_leaf("Tulip_Leaf_R", z_base=3.65, length=2.85, max_w=0.62, az_deg=-94.0, arch_deg=16.0, mat_leaf=mat_leaf)

    export_glb("flower-tulip.glb")
    render_4angle_sheet("tulip", focus_z=6.6, cam_dist=6.0)


if __name__ == "__main__":
    main()
