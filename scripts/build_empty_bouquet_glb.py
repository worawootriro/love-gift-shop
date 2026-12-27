"""
Frame-for-frame Blender 5.3.1 sculptor matching Recording_2026-12-27_061551.mp4:
- Slender chic hourglass proportions (r_waist=0.65, r_bottom=1.26, r_top=2.28)
- 2 razor-thin nested continuous open-front sheets (Wrap_Outer, Wrap_Inner) with
  progressive ~210° outward-backward J-hook / S-scroll front lapels (NO boxy flaps)
- Tidy circular Inner_Core disc at pinched waist throat
- Minimalist flat satin ribbon bow with long tails & crisp oblique diagonal cuts

Coordinate convention:
- Built in Blender Z-up, -Y = front (facing viewer).
- Exported via glTF Y-up -> Three.js (x, y, z) = Blender (x, z, -y).
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
GLB_OUT_PATH = os.path.join(ROOT_DIR, "assets", "models", "bouquet-empty-wrap.glb")
PREVIEW_DIR = r"C:\Users\user\.gemini\antigravity\brain\75f17620-c8aa-498a-a1ae-03daaf6e7cdf\scratch"
os.makedirs(os.path.dirname(GLB_OUT_PATH), exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)

Z_BOTTOM = -3.85
Z_WAIST = -0.85
Z_TOP = 4.15
R_BOTTOM = 1.26
R_WAIST = 0.65
R_TOP = 2.28


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_color=(0.95, 0.92, 0.88, 1.0), roughness=0.46, metallic=0.03, use_vertex_color=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    if use_vertex_color:
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Col"
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        mix.inputs["A"].default_value = base_color
        nt.links.new(vc.outputs["Color"], mix.inputs["B"])
        nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def set_smooth_and_ao(obj, ao_fn):
    mesh = obj.data
    for p in mesh.polygons:
        p.use_smooth = True
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    col_attr = mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index].co
            ao = ao_fn(v)
            col_attr.data[loop_idx].color = (ao[0], ao[1], ao[2], 1.0)


def apply_solidify(obj, thickness=0.011):
    sol = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
    sol.thickness = thickness
    sol.offset = 0.0
    sol.use_even_offset = False


def slender_hourglass_radius(z):
    """Exact slender chic silhouette from Recording_2026-12-27_061551.mp4."""
    if z <= Z_WAIST:
        t = max(0.0, min(1.0, (Z_WAIST - z) / (Z_WAIST - Z_BOTTOM)))
        # Straight-tapered sleek cone with subtle soft shoulder curve into waist pinch
        return R_WAIST + (R_BOTTOM - R_WAIST) * (t ** 0.84)
    else:
        t = max(0.0, min(1.0, (z - Z_WAIST) / (Z_TOP - Z_WAIST)))
        # Clean slender cone flaring smoothly upward (~62% of total height)
        return R_WAIST + (R_TOP - R_WAIST) * (t ** 0.96)


def j_scroll_curve(s, tu, rad_base, bowl_deg=116.0, curl_angle_deg=205.0, lapel_len_frac=0.58, scroll_sign=1.0, y_scale=0.92):
    """
    Evaluate 2D cross-section point (x, y) for normalized sheet coordinate s in [-1, +1]
    at upper height fraction tu in [0, 1] (0 = pinched waist, 1 = top rim).
    - s = 0 is DEAD BACK (+Y)
    - |s| <= 0.66: wide smooth rounded bowl cradling the flowers
    - |s| in [0.66, 1.0]: open front lapel sweeping inward then rolling outward & backward
      into a crisp ~205° J-hook / S-scroll!
    """
    sign = 1.0 if s >= 0 else -1.0
    a_s = abs(s)
    bowl_rad = math.radians(bowl_deg)

    if a_s <= 0.66:
        t_bowl = a_s / 0.66
        ang = sign * t_bowl * bowl_rad
        # Subtle soft back wave matching 00:01-00:04 & 00:05-00:06
        wave = 0.06 * math.cos(t_bowl * math.pi * 2.0) * (tu ** 1.3)
        r = rad_base + wave
        return math.sin(ang) * r, math.cos(ang) * r * y_scale

    # Open front J-scroll roll integrated smoothly from shoulder point
    t_curl = (a_s - 0.66) / 0.34
    ang0 = sign * bowl_rad
    x = math.sin(ang0) * rad_base
    y = math.cos(ang0) * rad_base * y_scale

    # Exact forward tangent heading pointing front-inward toward bow knot (SYMMETRIC left & right!)
    tx0 = sign * math.cos(bowl_rad)
    ty0 = -math.sin(bowl_rad) * y_scale
    heading = math.atan2(ty0, tx0)

    # Arc length grows from snug waist overlap to wide graceful scrolled lip at top rim
    total_len = rad_base * (0.42 + lapel_len_frac * (tu ** 0.85))
    # Progressive J-hook curl angle: nearly straight wrapping in front at waist, full ~205° roll at top!
    max_turn = math.radians(curl_angle_deg) * (tu ** 0.92) * scroll_sign

    steps = 14
    ds = (t_curl * total_len) / steps
    for k in range(steps):
        f = (k + 0.5) / steps * t_curl
        # Hold initial inward-forward V-slope briefly, then curl smoothly outward & backward
        if f < 0.28:
            turn_rate = 0.22 * (f / 0.28)
        else:
            ft = (f - 0.28) / 0.72
            turn_rate = 0.22 + 1.55 * (ft ** 1.1)
        # Positive sign turns CCW on +X (outward-right/back) and CW on -X (outward-left/back)!
        h_local = heading + sign * max_turn * (turn_rate / 1.77) * f * 1.45
        x += math.cos(h_local) * ds
        y += math.sin(h_local) * ds

    return x, y


def build_continuous_hourglass_wrap(
    name,
    mat,
    r_offset=0.0,
    z_top_offset=0.0,
    bowl_deg=116.0,
    curl_angle_deg=205.0,
    lapel_len_frac=0.58,
    scallop_amp=0.18,
    phase=0.0,
    pleat_amp=0.055,
    add_bottom_cap=False,
    thickness=0.011,
    rows_lower=18,
    rows_upper=24,
    cols=80,
    ao_min=0.82,
):
    """
    Razor-thin continuous hourglass Korean bouquet sheet:
    - Lower section: closed 360° slender tapered conical skirt with subtle waist gathers.
    - Upper section: open-front bowl transitioning smoothly into outward-curled J-scroll lapels!
    """
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # 1. Build closed 360° slender lower conical skirt
    skirt_grid = []
    for r in range(rows_lower + 1):
        tu = r / rows_lower  # 0 = bottom hem, 1 = cinched waist
        z = Z_BOTTOM + (Z_WAIST - Z_BOTTOM) * tu
        rad_base = slender_hourglass_radius(z) + r_offset
        row_v = []
        for c in range(cols):
            frac = c / cols
            # Start at dead front (theta=0 -> -Y) and sweep around back (+Y)
            theta = frac * math.pi * 2.0
            gather = pleat_amp * (math.sin(theta * 6.0 + 0.3) * 0.65 + math.cos(theta * 9.0 - 0.5) * 0.35) * (tu ** 1.2)
            rad = rad_base + gather
            x = math.sin(theta) * rad
            y = -math.cos(theta) * rad * 0.92
            row_v.append((bm.verts.new((x, y, z)), frac, tu * 0.38))
        skirt_grid.append(row_v)

    for r in range(rows_lower):
        for c in range(cols):
            c_n = (c + 1) % cols
            v0, u0, t0 = skirt_grid[r][c]
            v1, u1, t1 = skirt_grid[r][c_n]
            v2, u2, t2 = skirt_grid[r + 1][c_n]
            v3, u3, t3 = skirt_grid[r + 1][c]
            f = bm.faces.new((v0, v1, v2, v3))
            u1_f = 1.0 if c_n == 0 else u1
            u2_f = 1.0 if c_n == 0 else u2
            for loop, uv in zip(f.loops, [(u0, t0), (u1_f, t1), (u2_f, t2), (u3, t3)]):
                loop[uv_layer].uv = uv

    if add_bottom_cap:
        cap_c = bm.verts.new((0.0, 0.0, Z_BOTTOM + 0.05))
        for c in range(cols):
            c_n = (c + 1) % cols
            bm.faces.new((skirt_grid[0][c_n][0], skirt_grid[0][c][0], cap_c))

    # 2. Build open-front upper J-scroll bowl seamlessly meeting the waist band!
    upper_grid = []
    for r in range(rows_upper + 1):
        tu = r / rows_upper  # 0 = cinched waist, 1 = upper rim
        z_nominal = Z_WAIST + (Z_TOP + z_top_offset - Z_WAIST) * tu
        rad_base = slender_hourglass_radius(min(Z_TOP, z_nominal)) + r_offset + 0.015 * tu
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            s = frac * 2.0 - 1.0  # -1 = front-left edge, 0 = dead back (+Y), +1 = front-right edge
            a_s = abs(s)

            x, y = j_scroll_curve(
                s,
                tu,
                rad_base,
                bowl_deg=bowl_deg,
                curl_angle_deg=curl_angle_deg,
                lapel_len_frac=lapel_len_frac,
                scroll_sign=1.0,
                y_scale=0.92,
            )

            # Soft gentle rim height contour matching 00:00 (wide smooth back bowl) & 00:09 (chic crisp lapel peaks!)
            back_dome = 0.24 * math.cos(s * math.pi * 0.5)
            shoulder_peak = scallop_amp * math.exp(-(((a_s - 0.72) / 0.20) ** 2))
            edge_dip = -0.34 * (max(0.0, a_s - 0.76) / 0.24) ** 1.4
            side_wave = 0.14 * math.sin(s * math.pi * 2.5 + phase) * (1.0 - max(0.0, a_s - 0.75) * 3.0)
            z = z_nominal + (back_dome + shoulder_peak + edge_dip + side_wave) * (tu ** 1.15)

            row_v.append((bm.verts.new((x, y, z)), frac, 0.38 + tu * 0.62))
        upper_grid.append(row_v)

    for r in range(rows_upper):
        for c in range(cols):
            v0, u0, t0 = upper_grid[r][c]
            v1, u1, t1 = upper_grid[r][c + 1]
            v2, u2, t2 = upper_grid[r + 1][c + 1]
            v3, u3, t3 = upper_grid[r + 1][c]
            f = bm.faces.new((v0, v1, v2, v3))
            for loop, uv in zip(f.loops, [(u0, t0), (u1, t1), (u2, t2), (u3, t3)]):
                loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)

    def ao_fn(co):
        dist_w = abs(co.z - Z_WAIST)
        w_ao = ao_min + (1.0 - ao_min) * min(1.0, dist_w / 1.35)
        inner_ao = 0.92 + 0.08 * min(1.0, math.hypot(co.x, co.y) / 1.8)
        a = max(ao_min, min(1.0, w_ao * inner_ao))
        return (min(1.0, a + (1.0 - a) * 0.14), a, a * 0.96)

    set_smooth_and_ao(obj, ao_fn)
    apply_solidify(obj, thickness=thickness)
    return obj


def build_inner_core(mat_core):
    """Neat circular pink floral core disc nestled cleanly inside the pinched waist throat."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.60, depth=0.14, location=(0.0, 0.0, Z_WAIST + 0.06))
    core = bpy.context.active_object
    core.name = "Inner_Core"
    core.scale = (1.0, 0.92, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    core.data.materials.append(mat_core)
    for p in core.data.polygons:
        p.use_smooth = True
    return core


def build_exact_satin_bow(mat_satin):
    """Exact flat satin ribbon bow matching Recording_2026-12-27_061551.mp4 (00:00-00:11)."""
    # 1. Thin snug flat waist band hugging r_waist=0.65 cleanly 360°
    bm = bmesh.new()
    segs = 52
    z_top, z_bot = Z_WAIST + 0.085, Z_WAIST - 0.085
    ring_t, ring_b = [], []
    for i in range(segs):
        th = (i / segs) * math.pi * 2.0
        r_t = slender_hourglass_radius(z_top) + 0.055
        r_b = slender_hourglass_radius(z_bot) + 0.055
        ring_t.append(bm.verts.new((math.sin(th) * r_t, -math.cos(th) * r_t * 0.92, z_top)))
        ring_b.append(bm.verts.new((math.sin(th) * r_b, -math.cos(th) * r_b * 0.92, z_bot)))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((ring_t[i], ring_t[j], ring_b[j], ring_b[i]))
    m_w = bpy.data.meshes.new("Waist_Band")
    bm.to_mesh(m_w)
    bm.free()
    wb = bpy.data.objects.new("Waist_Band", m_w)
    bpy.context.collection.objects.link(wb)
    wb.data.materials.append(mat_satin)
    for p in m_w.polygons:
        p.use_smooth = True
    apply_solidify(wb, thickness=0.018)

    # 2. Compact gathered flat-square center knot sitting flush at front center waist
    knot_y = -R_WAIST * 0.92 - 0.11
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.17, location=(0.0, knot_y, Z_WAIST))
    knot = bpy.context.active_object
    knot.name = "Bow_Knot"
    knot.scale = (1.05, 0.72, 0.80)
    bpy.ops.object.transform_apply(scale=True)
    knot.data.materials.append(mat_satin)
    for p in knot.data.polygons:
        p.use_smooth = True

    # 3. 2 Plump Horizontal Flat-Ribbon Teardrop Bow Loops (crisp open loop centers)
    for side, name in [(-1.0, "Bow_Loop_L"), (1.0, "Bow_Loop_R")]:
        bm_l = bmesh.new()
        uv_l = bm_l.loops.layers.uv.new("UVMap")
        rows, cols = 28, 10
        grid = []
        length, max_w, loop_h = 1.54, 0.34, 0.42
        for r in range(rows + 1):
            t = r / rows
            a = t * math.pi * 2.0
            lr = math.sin(t * math.pi)
            cx = side * (length * 0.50 * (1.0 - math.cos(a)) * (0.76 + 0.24 * lr))
            cz = math.sin(a) * loop_h * (0.72 + 0.28 * lr) - 0.08 * lr
            # Sits neatly forward in Side view (00:01-00:02, 00:08)
            cy = -math.sin(t * math.pi) * 0.28 + (cx * cx) * 0.11
            hw = max_w * 0.5 * (0.34 + 0.66 * (lr ** 0.5))
            row_v = []
            for c in range(cols + 1):
                frac = c / cols
                v = frac * 2.0 - 1.0
                px = cx
                py = cy + v * hw * 0.76
                pz = cz + v * hw * 0.48
                row_v.append((bm_l.verts.new((px, py, pz)), t, frac))
            grid.append(row_v)
        for r in range(rows):
            for c in range(cols):
                vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
                f = bm_l.faces.new([item[0] for item in vs])
                for loop, item in zip(f.loops, vs):
                    loop[uv_l].uv = (item[1], item[2])
        m_l = bpy.data.meshes.new(name)
        bm_l.to_mesh(m_l)
        bm_l.free()
        o_l = bpy.data.objects.new(name, m_l)
        bpy.context.collection.objects.link(o_l)
        o_l.data.materials.append(mat_satin)
        o_l.location = Vector((side * 0.06, knot_y + 0.02, Z_WAIST + 0.01))
        o_l.rotation_euler = Euler((0.0, math.radians(-side * 8.0), math.radians(side * 4.0)), "XYZ")
        for p in m_l.polygons:
            p.use_smooth = True
        apply_solidify(o_l, thickness=0.012)

    # 4. 2 Long Smooth Flat Satin Ribbon Tails extending past bottom hem with oblique diagonal cuts!
    for side, name in [(-1.0, "Tail_Satin_L"), (1.0, "Tail_Satin_R")]:
        bm_t = bmesh.new()
        uv_t = bm_t.loops.layers.uv.new("UVMap")
        rows, cols = 28, 8
        grid = []
        tail_len, base_w = 3.72, 0.34
        for r in range(rows + 1):
            u = r / rows
            z = Z_WAIST - 0.02 - u * tail_len
            w = base_w * (0.82 + 0.42 * (u ** 0.55))
            ang = side * (0.10 + 0.54 * (u ** 0.85))
            rad = slender_hourglass_radius(max(Z_BOTTOM, z)) + 0.11 + 0.08 * math.sin(u * math.pi * 0.85)
            cx = math.sin(ang) * rad
            cy = -math.cos(ang) * rad * 0.92
            twist = side * 0.12 * math.sin(u * math.pi)
            row_v = []
            for c in range(cols + 1):
                frac = c / cols
                v = frac * 2.0 - 1.0
                dx = v * w * 0.5 * math.cos(twist)
                dy = v * w * 0.5 * math.sin(twist)
                # Crisp oblique single-point diagonal end cut (matching 00:00 & 00:09-00:11!)
                z_slant = z + (side * v * 0.18 if u > 0.85 else 0.0) * (max(0.0, u - 0.85) / 0.15)
                row_v.append((bm_t.verts.new((cx + dx, cy + dy, z_slant)), u, frac))
            grid.append(row_v)
        for r in range(rows):
            for c in range(cols):
                vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
                f = bm_t.faces.new([item[0] for item in vs])
                for loop, item in zip(f.loops, vs):
                    loop[uv_t].uv = (item[1], item[2])
        m_t = bpy.data.meshes.new(name)
        bm_t.to_mesh(m_t)
        bm_t.free()
        o_t = bpy.data.objects.new(name, m_t)
        bpy.context.collection.objects.link(o_t)
        o_t.data.materials.append(mat_satin)
        for p in m_t.polygons:
            p.use_smooth = True
        apply_solidify(o_t, thickness=0.011)


def render_clip_comparisons():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = "PNG"
    scene.world = bpy.data.worlds.new("StudioWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.992, 0.990, 0.985, 1.0)
        bg.inputs[1].default_value = 0.72

    def add_light(name, loc, energy, color, rot_deg, size=7.0):
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.color = color
        ld.size = size
        lo = bpy.data.objects.new(name=name, object_data=ld)
        bpy.context.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler([math.radians(a) for a in rot_deg], "XYZ")

    add_light("Key", (6.5, -10.5, 11.5), 520.0, (1.0, 0.98, 0.96), (48, 0, 30), size=8.0)
    add_light("Fill", (-8.5, -9.0, 6.0), 260.0, (0.98, 0.97, 0.96), (62, 0, -40), size=9.0)
    add_light("Rim", (-3.0, 11.0, 9.0), 240.0, (1.0, 0.97, 0.96), (-50, 0, 165), size=7.0)

    cd = bpy.data.cameras.new("PreviewCam")
    cd.lens = 50.0
    cam = bpy.data.objects.new("PreviewCam", cd)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("clip_00_elevated_front.png", (0.0, -15.5, 6.2), (0.0, 0.0, 0.2)),
        ("clip_01_side.png", (16.5, -1.5, 1.4), (0.0, 0.0, 0.1)),
        ("clip_03_back.png", (0.0, 16.5, 1.2), (0.0, 0.0, 0.1)),
        ("clip_05_top.png", (0.0, -2.5, 16.0), (0.0, 0.0, -0.6)),
        ("clip_09_straight_front.png", (0.0, -16.5, 0.2), (0.0, 0.0, 0.0)),
    ]
    for fname, pos, target in views:
        cam.location = Vector(pos)
        direction = Vector(target) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, fname)
        bpy.ops.render.render(write_still=True)


def main():
    clear_scene()

    mat_wrap_main = make_material("mat_wrap_main", (0.95, 0.92, 0.87, 1.0), roughness=0.46, metallic=0.03, use_vertex_color=True)
    mat_wrap_fold = make_material("mat_wrap_fold", (0.91, 0.87, 0.82, 1.0), roughness=0.48, metallic=0.02, use_vertex_color=True)
    mat_ribbon_satin = make_material("mat_ribbon_satin", (0.95, 0.64, 0.72, 1.0), roughness=0.30, metallic=0.06)
    mat_inner_core = make_material("mat_inner_core", (0.94, 0.62, 0.70, 1.0), roughness=0.68, metallic=0.02)

    # 1. Outer razor-thin open-front J-scroll hourglass wrapper (with closed bottom cap)
    build_continuous_hourglass_wrap(
        "Wrap_Outer",
        mat_wrap_main,
        r_offset=0.0,
        z_top_offset=0.0,
        bowl_deg=116.0,
        curl_angle_deg=222.0,
        lapel_len_frac=0.58,
        scallop_amp=0.18,
        phase=0.0,
        pleat_amp=0.055,
        add_bottom_cap=True,
        thickness=0.011,
    )

    # 2. Inner delicate nested paper liner (creates crisp double J-scroll rim in 00:00, 00:05, 00:09!)
    build_continuous_hourglass_wrap(
        "Wrap_Inner",
        mat_wrap_fold,
        r_offset=-0.065,
        z_top_offset=0.22,
        bowl_deg=118.0,
        curl_angle_deg=198.0,
        lapel_len_frac=0.52,
        scallop_amp=0.22,
        phase=0.0,
        pleat_amp=0.035,
        add_bottom_cap=False,
        thickness=0.010,
    )

    # 3. Tidy pink circular Inner_Core disc inside pinched waist throat
    build_inner_core(mat_inner_core)

    # 4. Exact flat satin ribbon bow with long angled-cut tails
    build_exact_satin_bow(mat_ribbon_satin)

    # Export clean binary glTF 2.0
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT_PATH,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        use_selection=False,
    )
    print(f"EXPORTED GLB: {GLB_OUT_PATH} ({os.path.getsize(GLB_OUT_PATH)} bytes)")

    render_clip_comparisons()


if __name__ == "__main__":
    main()
