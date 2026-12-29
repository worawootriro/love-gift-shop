"""
Sculpt a realistic 3D Silver-Dollar Eucalyptus Filler Sprig (.glb) in Blender 5.3.1.
Ref: assets/images/shop/imgi_12_839531345...jpg (ใบแซม)
- Slender woody-green main arching stem extending up to z = 7.35 + 2 graceful angled side branchlets
- 16 cupped round/ovate silver-sage coin leaves arranged in alternating 3D twisted pairs up the main stem & twigs
  so bouquet filler foliage frames hero blooms organically from every 360° angle
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

sys.path.insert(0, os.path.dirname(__file__))
from _flower_common import (
    clear_scene,
    make_material,
    finalize_mesh,
    build_stem,
    export_glb,
    render_4angle_sheet,
)


def main_stem_point(t, z_start=0.42, z_end=7.35):
    z = z_start + (z_end - z_start) * t
    cx = 0.11 * math.sin(t * math.pi * 1.15)
    cy = -0.16 * (t ** 1.85) + 0.05 * math.sin(t * math.pi)
    return Vector((cx, cy, z))


def build_arching_branch(name, pt_fn, steps, r_base, r_tip, mat_stem):
    bm = bmesh.new()
    segs = 10
    rings = []
    for i in range(steps + 1):
        t = i / steps
        p = pt_fn(t)
        p_next = pt_fn(min(1.0, t + 0.02)) if t < 0.99 else p
        p_prev = pt_fn(max(0.0, t - 0.02)) if t > 0.01 else p
        tang = (p_next - p_prev).normalized()
        ref = Vector((1.0, 0.0, 0.0)) if abs(tang.x) < 0.9 else Vector((0.0, 1.0, 0.0))
        s1 = tang.cross(ref).normalized()
        s2 = tang.cross(s1).normalized()
        r = r_base + (r_tip - r_base) * t
        ring = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            ring.append(bm.verts.new(p + (s1 * math.cos(a) + s2 * math.sin(a)) * r))
        rings.append(ring)
    for ri in range(steps):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]))
    bot = bm.verts.new(pt_fn(0.0))
    top = bm.verts.new(pt_fn(1.0))
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((rings[0][sn], rings[0][s], bot))
        bm.faces.new((rings[-1][s], rings[-1][sn], top))

    return finalize_mesh(name, bm, mat_stem, lambda co, _u: (0.68, 0.78, 0.68))


def build_coin_leaf(name, radius_w, length, attach_pt, az_deg, pitch_deg, roll_deg, mat_leaf):
    """Cupped round/ovate silver-dollar eucalyptus leaf with subtle central vein & frosted edge AO."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rows, cols = 9, 9
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Classic plump coin/heart-ovate eucalyptus silhouette
        w_prof = math.sin(max(0.03, min(0.98, u)) * math.pi) ** 0.62
        row = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * radius_w * w_prof
            y = 0.04 + u * length
            # Gentle saucer cup + slight longitudinal arch + subtle midrib crease
            cup = 0.12 * radius_w * (v * v) * math.sin(u * math.pi)
            arch = -0.07 * length * (u ** 1.8)
            vein = -0.015 * (1.0 - min(1.0, abs(v) * 3.0)) * math.sin(u * math.pi)
            z = cup + arch + vein
            row.append((bm.verts.new((x, y, z)), frac, u))
        grid.append(row)

    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([q[0] for q in vs])
            for lp, q in zip(f.loops, vs):
                lp[uv].uv = (q[1], q[2])

    def ao_coin(_co, uv2):
        u = uv2[1]
        v = abs(uv2[0] * 2.0 - 1.0)
        # Deeper sage at stem node -> silvery frosted highlight toward outer rim!
        a = (0.64 + 0.30 * (u ** 0.6)) * (0.94 + 0.08 * v)
        a = max(0.50, min(1.0, a))
        return (a * 0.94, a, a * 0.96)

    obj = finalize_mesh(name, bm, mat_leaf, ao_coin, solidify=0.013)
    obj.location = attach_pt
    rot_z = Matrix.Rotation(math.radians(az_deg), 4, "Z")
    rot_x = Matrix.Rotation(math.radians(pitch_deg), 4, "X")
    rot_y = Matrix.Rotation(math.radians(roll_deg), 4, "Y")
    obj.rotation_euler = (rot_z @ rot_x @ rot_y).to_euler("XYZ")
    return obj


def main():
    clear_scene()

    mat_leaf = make_material("mat_eucalyptus_leaf", (0.42, 0.57, 0.45, 1.0), roughness=0.58, metallic=0.02)
    mat_stem = make_material("mat_eucalyptus_stem", (0.26, 0.36, 0.25, 1.0), roughness=0.66, metallic=0.02)

    # Main arching stem
    build_arching_branch("Eucalyptus_Main_Stem", main_stem_point, steps=20, r_base=0.072, r_tip=0.034, mat_stem=mat_stem)

    # 2 side branchlets for full 3D bouquet volume
    p_b1 = main_stem_point(0.60)
    def branch1_pt(t):
        return p_b1 + Vector((-0.62 * (t ** 1.15), -0.18 * t, 1.35 * t - 0.14 * (t ** 2)))

    p_b2 = main_stem_point(0.70)
    def branch2_pt(t):
        return p_b2 + Vector((0.58 * (t ** 1.15), -0.14 * t, 1.20 * t - 0.12 * (t ** 2)))

    build_arching_branch("Eucalyptus_Twig_L", branch1_pt, steps=10, r_base=0.044, r_tip=0.024, mat_stem=mat_stem)
    build_arching_branch("Eucalyptus_Twig_R", branch2_pt, steps=10, r_base=0.042, r_tip=0.024, mat_stem=mat_stem)

    # 10 Coin leaves spiraling up the main stem
    main_nodes = [
        (0.56, 75.0, 22.0, 18.0, 1.00),
        (0.61, -82.0, 20.0, -16.0, 0.96),
        (0.67, 138.0, 24.0, 14.0, 0.92),
        (0.72, -36.0, 26.0, -18.0, 0.88),
        (0.78, 88.0, 28.0, 16.0, 0.82),
        (0.83, -98.0, 30.0, -15.0, 0.76),
        (0.88, 32.0, 34.0, 12.0, 0.70),
        (0.93, -148.0, 32.0, -12.0, 0.64),
        (0.97, 102.0, 38.0, 10.0, 0.56),
        (1.00, -15.0, 48.0, 0.0, 0.48),
    ]
    for idx, (t_pos, az, pitch, roll, sc) in enumerate(main_nodes):
        build_coin_leaf(
            f"Eucalyptus_Leaf_M{idx + 1}",
            radius_w=0.40 * sc,
            length=0.72 * sc,
            attach_pt=main_stem_point(t_pos),
            az_deg=az,
            pitch_deg=pitch,
            roll_deg=roll,
            mat_leaf=mat_leaf,
        )

    # 3 Coin leaves on Left Twig + 3 Coin leaves on Right Twig (16 leaves total!)
    for idx, (tp, az, pitch, sc) in enumerate([(0.42, 165.0, 24.0, 0.78), (0.74, 48.0, 28.0, 0.70), (1.0, 118.0, 40.0, 0.58)]):
        build_coin_leaf(f"Eucalyptus_Leaf_L{idx + 1}", 0.38 * sc, 0.68 * sc, branch1_pt(tp), az, pitch, 14.0, mat_leaf)

    for idx, (tp, az, pitch, sc) in enumerate([(0.45, -160.0, 24.0, 0.76), (0.76, -44.0, 28.0, 0.68), (1.0, -112.0, 40.0, 0.56)]):
        build_coin_leaf(f"Eucalyptus_Leaf_R{idx + 1}", 0.38 * sc, 0.68 * sc, branch2_pt(tp), az, pitch, -14.0, mat_leaf)

    export_glb("flower-eucalyptus.glb")
    render_4angle_sheet("eucalyptus", focus_z=6.0, cam_dist=6.2)


if __name__ == "__main__":
    main()
