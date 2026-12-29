"""
Sculpt a realistic 3D Oriental Star Trumpet Lily (.glb) in Blender 5.3.1.
Ref: assets/images/lily.png & hero-bouquet-clean.png
- 6 dramatic recurved star tepals in 2 whorls (3 inner wide ruffled + 3 outer pointed)
  with raised central midrib and soft throat AO
- 6 long curving filaments topped with dark burgundy-brown T-anthers + 1 taller central 3-lobed lime pistil
- 4 glossy whorled lanceolate leaves along upper stem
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


def build_lily_tepal(name, width, length, recurve_amp, ruffle_amp, ao_base, seed, mat, parent, rows=15, cols=11):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Narrow funnel claw -> broad dramatic elliptic mid-blade -> elegant pointed star tip
        w_prof = math.sin((u ** 0.78) * math.pi) ** 0.82
        w_prof = max(0.06, 0.14 * (1.0 - u) + 0.96 * w_prof)
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * (width * 0.5) * w_prof

            # Trumpet throat bows gently inward/upward, then curves gracefully outward (+Y) toward pointed tip!
            midrib = -0.055 * (1.0 - min(1.0, abs(v) * 2.5)) * math.sin(u * math.pi)
            cup = 0.16 * width * (v * v) * math.sin(u * math.pi * 0.85)
            arch_out = recurve_amp * (u ** 1.85)
            ruffle = ruffle_amp * math.sin(u * math.pi * 3.2 + seed) * (abs(v) ** 1.3) * math.sin(u * math.pi)

            y = arch_out - cup + midrib + ruffle
            z = u * length * (1.0 - 0.18 * (u ** 2.2))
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
        # Warm deeper throat & subtle center-line depth -> bright luminous petal edges & tips
        throat = ao_base + (1.0 - ao_base) * (u ** 0.58)
        rib_tone = 0.93 + 0.07 * v
        a = max(0.38, min(1.0, throat * rib_tone))
        return (min(1.0, a + (1.0 - a) * 0.08), a * 0.96, a * 0.98)

    return finalize_mesh(name, bm, mat, ao_fn, solidify=0.014, parent=parent)


def build_curved_filament(name, length, flare, r_base, r_tip, mat, parent, az_rad):
    bm = bmesh.new()
    segs, steps = 8, 10
    rings = []
    tip_pos = Vector((0.0, 0.0, length))
    for i in range(steps + 1):
        t = i / steps
        cy = flare * (t ** 1.85)
        cz = 0.16 + length * t * (1.0 - 0.08 * (t ** 2))
        if i == steps:
            tip_pos = Vector((0.0, cy, cz))
        r = r_base + (r_tip - r_base) * t
        ring = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            ring.append(bm.verts.new((math.cos(a) * r, cy + math.sin(a) * r * 0.7, cz)))
        rings.append(ring)
    for ri in range(len(rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]))
    obj = finalize_mesh(name, bm, mat, lambda _c, _u: (0.88, 0.96, 0.80), parent=parent)
    place_radial(obj, az_rad, 0.05, 0.0, 0.0)
    return obj, tip_pos


def build_anther_capsule(name, mat_anther, parent, az_rad, tip_local):
    # Elongated plush dark burgundy-chocolate T-bar lily anther matching lily.png!
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=1.0)
    for v in bm.verts:
        v.co.x *= 0.055
        v.co.y *= 0.185
        v.co.z *= 0.052
    obj = finalize_mesh(name, bm, mat_anther, lambda _c, _u: (0.88, 0.82, 0.82), parent=parent)
    world_y = 0.05 + tip_local.y
    obj.location = Vector((-math.sin(az_rad) * world_y, math.cos(az_rad) * world_y, tip_local.z + 0.02))
    obj.rotation_euler = Euler((math.radians(22.0), math.radians(15.0), az_rad), "XYZ")
    return obj


def build_lily_leaf(name, z_base, az_deg, length, width, mat_leaf):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rows, cols = 10, 6
    grid = []
    for r in range(rows + 1):
        u = r / rows
        w = width * math.sin((u ** 0.8) * math.pi)
        y = 0.06 + length * u * 0.88
        z = length * (0.36 * math.sin(u * math.pi * 0.72) - 0.16 * (u ** 2.0))
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            row_v.append((bm.verts.new((v * w * 0.5, y, z + 0.03 * (v * v))), frac, u))
        grid.append(row_v)
    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([item[0] for item in vs])
            for loop, item in zip(f.loops, vs):
                loop[uv_layer].uv = (item[1], item[2])
    obj = finalize_mesh(name, bm, mat_leaf, lambda _c, uv: (0.68 + 0.30 * uv[1], 0.74 + 0.26 * uv[1], 0.66 + 0.28 * uv[1]), solidify=0.013)
    place_radial(obj, math.radians(az_deg), 0.06, z_base, 0.0)
    return obj


def main():
    clear_scene()

    mat_petal = make_material("mat_lily_petal", (0.97, 0.72, 0.80, 1.0), roughness=0.58, metallic=0.02)
    mat_anther = make_material("mat_lily_anther", (0.24, 0.09, 0.08, 1.0), roughness=0.78, metallic=0.02)
    mat_leaf = make_material("mat_lily_leaf", (0.16, 0.34, 0.15, 1.0), roughness=0.52, metallic=0.02)
    mat_stem = make_material("mat_lily_stem", (0.19, 0.38, 0.17, 1.0), roughness=0.58, metallic=0.02)

    stem_top = build_stem("Lily_Stem", mat_stem, z_start=0.42, z_end=6.42, r_base=0.095, r_top=0.078, sway_x=0.06, sway_y=0.08)

    bloom_root = bpy.data.objects.new("Lily_Bloom_Root", None)
    bpy.context.collection.objects.link(bloom_root)
    bloom_root.location = Vector((stem_top[0], stem_top[1], stem_top[2] - 0.02))
    # Tilt +30° forward around +X so the wide 6-star lily trumpet faces the front viewer proudly!
    bloom_root.rotation_euler = Euler((math.radians(30.0), 0.0, math.radians(6.0)), "XYZ")

    # Green tapered trumpet pedicel base
    build_lathe(
        "Lily_Pedicel",
        [(-0.03, 0.078), (0.10, 0.115), (0.24, 0.175), (0.34, 0.14)],
        16,
        mat_stem,
        lambda _c, _u: (0.78, 0.88, 0.74),
        parent=bloom_root,
    )

    # 3 Inner broad ruffled star tepals
    for i in range(3):
        az = math.radians(i * 120.0)
        tp = build_lily_tepal(
            f"Lily_Inner_{i + 1}",
            width=0.96,
            length=1.82,
            recurve_amp=0.52,
            ruffle_amp=0.038,
            ao_base=0.52,
            seed=i * 1.7,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(tp, az, 0.11, 0.22, math.radians(44.0))

    # 3 Outer graceful pointed tepals offset 60°
    for i in range(3):
        az = math.radians(i * 120.0 + 60.0)
        tp = build_lily_tepal(
            f"Lily_Outer_{i + 1}",
            width=0.84,
            length=1.86,
            recurve_amp=0.58,
            ruffle_amp=0.028,
            ao_base=0.60,
            seed=i * 2.3 + 1.0,
            mat=mat_petal,
            parent=bloom_root,
        )
        place_radial(tp, az, 0.13, 0.19, math.radians(50.0))

    # 6 Prominent curving stamens + dark T-anthers
    for i in range(6):
        az = math.radians(i * 60.0 + 30.0)
        _, tip_p = build_curved_filament(f"Lily_Filament_{i + 1}", 1.18, 0.44, 0.022, 0.014, mat_leaf, bloom_root, az)
        build_anther_capsule(f"Lily_Anther_{i + 1}", mat_anther, bloom_root, az, tip_p)

    # Central longer pistil + 3-lobed lime green stigma
    _, p_tip = build_curved_filament("Lily_Style", 1.32, 0.14, 0.030, 0.022, mat_stem, bloom_root, math.radians(15.0))
    for lobe in range(3):
        bm_l = bmesh.new()
        bmesh.ops.create_uvsphere(bm_l, u_segments=8, v_segments=6, radius=0.052)
        la = lobe * math.pi * 2.0 / 3.0
        st = finalize_mesh(f"Lily_Stigma_{lobe + 1}", bm_l, mat_stem, lambda _c, _u: (0.95, 1.0, 0.72), parent=bloom_root)
        st.location = Vector((-math.sin(math.radians(15.0)) * (0.05 + p_tip.y) + math.cos(la) * 0.032,
                              math.cos(math.radians(15.0)) * (0.05 + p_tip.y) + math.sin(la) * 0.032,
                              p_tip.z + 0.02))

    # 4 Whorled lanceolate leaves along upper stem
    for li, (zb, azd, ln) in enumerate([(4.25, 118.0, 1.55), (4.65, -112.0, 1.50), (5.05, 58.0, 1.32), (5.35, -62.0, 1.26)]):
        build_lily_leaf(f"Lily_Leaf_{li + 1}", zb, azd, ln, 0.36, mat_leaf)

    export_glb("flower-lily.glb")
    render_4angle_sheet("lily", focus_z=6.8, cam_dist=6.4)


if __name__ == "__main__":
    main()
