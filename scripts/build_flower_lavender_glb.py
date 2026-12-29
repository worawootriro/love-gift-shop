"""
Sculpt a realistic 3D Velvet Lavender Spike (.glb) in Blender 5.3.1.
Ref: assets/images/lavender.png
- Slender gently arching stem topped with a plush 2.45-unit braided/whorled lavender flower spike
  (11 stacked spiraling whorls of plump sculpted velvet teardrop floret buds + apical crown bud)
- 4 long gracefully outward-arching slender sage-green linear leaves hugging the spike base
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
    export_glb,
    render_4angle_sheet,
)


def make_floret_bmesh(bm, uv_layer, center, dir_vec, length, radius, u_tier):
    """Add one plump sculpted teardrop velvet lavender bud directly into a single combined spike bmesh!"""
    segs, rings_n = 8, 6
    up = dir_vec.normalized()
    ref = Vector((0.0, 0.0, 1.0)) if abs(up.z) < 0.92 else Vector((1.0, 0.0, 0.0))
    side1 = up.cross(ref).normalized()
    side2 = up.cross(side1).normalized()

    rings = []
    for ri in range(rings_n + 1):
        t = ri / rings_n
        # Plump ovoid teardrop profile (rounded base -> full belly at t=0.55 -> soft tapered bud tip)
        prof = math.sin(max(0.04, min(0.98, t)) * math.pi) ** 0.72
        prof *= (0.82 + 0.32 * t)
        p_center = center + up * (t * length)
        ring = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            offset = (side1 * math.cos(a) + side2 * math.sin(a)) * (radius * prof)
            v = bm.verts.new(p_center + offset)
            ring.append((v, t, u_tier))
        rings.append(ring)

    for ri in range(rings_n):
        for s in range(segs):
            sn = (s + 1) % segs
            quad = [rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]]
            f = bm.faces.new([q[0] for q in quad])
            for loop, q in zip(f.loops, quad):
                loop[uv_layer].uv = (q[1], q[2])


def build_lavender_spike(mat_petal, parent):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    whorls = 11
    spike_len = 2.48
    for wi in range(whorls):
        u = wi / max(1, whorls - 1)
        # Gentle organic forward curve along the spike matching lavender.png!
        cz = u * spike_len
        cy = -0.18 * (u ** 1.75)  # curves gently toward -Y front viewer
        cx = 0.05 * math.sin(u * math.pi * 1.3)
        axis_pt = Vector((cx, cy, cz))

        bud_count = 6 if wi < 8 else (5 if wi < 10 else 4)
        scale = 1.0 - 0.36 * (u ** 1.45)
        bud_len = 0.40 * scale
        bud_rad = 0.145 * scale
        twist = wi * 0.56

        for bi in range(bud_count):
            ang = (bi / bud_count) * math.pi * 2.0 + twist
            radial = Vector((math.cos(ang), math.sin(ang), 0.0))
            base = axis_pt + radial * (0.048 * scale)
            # Point outward and upward at ~42° so buds shingle richly like braided chenille lavender!
            dir_v = (radial * 0.68 + Vector((0.0, -0.10 * u, 1.0)) * 0.86).normalized()
            make_floret_bmesh(bm, uv_layer, base, dir_v, bud_len, bud_rad, u)

    # Apical crown bud at very tip
    tip_pt = Vector((0.0, -0.18, spike_len - 0.04))
    make_floret_bmesh(bm, uv_layer, tip_pt, Vector((0.0, -0.16, 1.0)), 0.32, 0.115, 1.0)

    def ao_spike(_co, uv):
        bud_t = uv[0]   # 0 = inner stalk attachment, 1 = outer plump bud tip
        tier_u = uv[1]  # 0 = bottom whorl, 1 = top whorl
        a = (0.48 + 0.52 * (bud_t ** 0.65)) * (0.88 + 0.12 * tier_u)
        a = max(0.38, min(1.0, a))
        return (min(1.0, a + (1.0 - a) * 0.05), a * 0.95, min(1.0, a + (1.0 - a) * 0.08))

    return finalize_mesh("Lavender_Spike", bm, mat_petal, ao_spike, solidify=0.0, parent=parent)


def build_lavender_leaf(name, z_base, az_deg, length, arch_drop, mat_leaf):
    """Long slender arching plush sage-green blade matching lavender.png."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    segs, steps = 8, 14
    rings = []
    for i in range(steps + 1):
        u = i / steps
        # Rises sharply alongside spike, then arches outward and droops softly at the rounded tip!
        y = 0.06 + length * (0.22 * u + 0.58 * (u ** 1.85))
        z = length * (0.82 * math.sin(u * math.pi * 0.64) - arch_drop * (u ** 2.6))
        r = 0.062 * (0.85 + 0.25 * math.sin(u * math.pi)) * (1.0 - 0.42 * (u ** 2.4))
        ring = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            ring.append((bm.verts.new((math.cos(a) * r * 1.25, y + math.sin(a) * r * 0.55, z)), s / segs, u))
        rings.append(ring)
    for ri in range(steps):
        for s in range(segs):
            sn = (s + 1) % segs
            quad = [rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]]
            f = bm.faces.new([q[0] for q in quad])
            for loop, q in zip(f.loops, quad):
                loop[uv_layer].uv = (q[1], q[2])
    tip_c = bm.verts.new((0.0, rings[-1][0][0].co.y + 0.03, rings[-1][0][0].co.z - 0.02))
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((rings[-1][s][0], rings[-1][sn][0], tip_c))

    obj = finalize_mesh(name, bm, mat_leaf, lambda _c, uv: (0.64 + 0.34 * uv[1], 0.74 + 0.26 * uv[1], 0.60 + 0.30 * uv[1]))
    place_radial(obj, math.radians(az_deg), 0.04, z_base, 0.0)
    return obj


def main():
    clear_scene()

    mat_petal = make_material("mat_lavender_petal", (0.62, 0.44, 0.86, 1.0), roughness=0.68, metallic=0.02)
    mat_leaf = make_material("mat_lavender_leaf", (0.25, 0.43, 0.22, 1.0), roughness=0.62, metallic=0.02)
    mat_stem = make_material("mat_lavender_stem", (0.18, 0.34, 0.18, 1.0), roughness=0.64, metallic=0.02)

    # Stem extends inside spike core up to z=7.35 so spike florets wrap seamlessly around stem!
    stem_top = build_stem("Lavender_Stem", mat_stem, z_start=0.42, z_end=5.35, r_base=0.082, r_top=0.064, sway_x=0.05, sway_y=0.07)

    bloom_root = bpy.data.objects.new("Lavender_Bloom_Root", None)
    bpy.context.collection.objects.link(bloom_root)
    bloom_root.location = Vector((stem_top[0], stem_top[1], stem_top[2] - 0.05))
    bloom_root.rotation_euler = Euler((math.radians(10.0), 0.0, math.radians(5.0)), "XYZ")

    # Inner rachis core inside the lavender spike
    bm_r = bmesh.new()
    bmesh.ops.create_cone(bm_r, cap_ends=True, cap_tris=False, segments=8, radius1=0.058, radius2=0.024, depth=2.35)
    for v in bm_r.verts:
        t = (v.co.z + 1.175) / 2.35
        v.co.z += 1.175
        v.co.y -= 0.17 * (t ** 1.75)
    finalize_mesh("Lavender_Rachis", bm_r, mat_stem, lambda _c, _u: (0.72, 0.84, 0.70), parent=bloom_root)

    build_lavender_spike(mat_petal, bloom_root)

    # 4 gracefully arching sage-green chenille blades framing the lavender spike!
    build_lavender_leaf("Lavender_Leaf_1", 4.10, 74.0, 2.25, 0.24, mat_leaf)
    build_lavender_leaf("Lavender_Leaf_2", 4.30, -78.0, 2.15, 0.22, mat_leaf)
    build_lavender_leaf("Lavender_Leaf_3", 4.65, 146.0, 1.95, 0.20, mat_leaf)
    build_lavender_leaf("Lavender_Leaf_4", 4.80, -142.0, 1.85, 0.20, mat_leaf)

    export_glb("flower-lavender.glb")
    render_4angle_sheet("lavender", focus_z=6.3, cam_dist=6.2)


if __name__ == "__main__":
    main()
