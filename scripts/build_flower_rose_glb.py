"""
Sculpt a photorealistic 3D velvet Hybrid Tea garden rose (.glb) in Blender 5.3.1.

Anatomy:
- 28 individually sculpted curved petals across 5 golden-angle phyllotaxis tiers
  with true compound spoon-cup + recurved pointed rose-lip profiles & baked AO gradient
- Bulbous green receptacle calyx + 5 slender curling sepals
- Gently S-curved florist stem seated cleanly on bouquet Inner_Core
- 2 realistic compound-style serrated rose leaf sprigs (3 leaflets each!)

Coordinate convention:
- Built in Blender Z-up, -Y = front (facing viewer).
- Exported via glTF Y-up -> Three.js (x, y, z) = Blender (x, z, -y).
  * Stem base: z = +0.42 (tucked neatly into Inner_Core at y = +0.36)
  * Bloom center: z = +6.95 (peeking proudly above J-scroll bouquet mouth y = +7.76)
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
GLB_OUT_PATH = os.path.join(ROOT_DIR, "assets", "models", "flower-rose.glb")
PREVIEW_DIR = r"C:\Users\user\.gemini\antigravity\brain\75f17620-c8aa-498a-a1ae-03daaf6e7cdf\scratch"
os.makedirs(os.path.dirname(GLB_OUT_PATH), exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)

GOLDEN_ANGLE = math.radians(137.508)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_color=(0.55, 0.04, 0.11, 1.0), roughness=0.64, metallic=0.02, use_vertex_color=True):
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


def finalize_mesh(name, bm, mat, ao_fn, solidify=0.0, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth = True
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    col_attr = mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")
    uv_data = mesh.uv_layers[0].data
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            uv = uv_data[loop_idx].uv
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index].co
            ao = ao_fn(v, uv)
            col_attr.data[loop_idx].color = (ao[0], ao[1], ao[2], 1.0)
    if solidify > 0:
        sol = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
        sol.thickness = solidify
        sol.offset = 0.0
        sol.use_even_offset = False
    if parent:
        obj.parent = parent
    return obj


def build_rose_petal(
    name,
    width,
    height,
    cup_depth,
    lip_roll,
    point_strength,
    ruffle_amp,
    tier_ao_base,
    seed,
    mat,
    parent,
    rows=11,
    cols=13,
):
    """
    Build one velvety Hybrid Tea rose petal in local petal space:
    - Origin (0,0,0) = base claw attachment
    - +Z = upward along petal spine
    - -Y = inward toward bloom heart, +Y = outward away from bloom heart
    """
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    grid = []
    for r in range(rows + 1):
        u = r / rows  # 0 = claw base, 1 = upper petal lip
        # Broad rounded heart/spoon rose petal silhouette (narrow base -> plump belly -> broad curved top)
        w_profile = 0.24 + 0.76 * math.sin(min(1.0, u * 1.12) * math.pi * 0.5)
        if u > 0.78:
            wt = (u - 0.78) / 0.22
            w_profile *= 1.0 - 0.14 * (wt ** 1.6)
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0  # -1..+1 across petal width

            x = v * (width * 0.5) * w_profile

            # Deep transverse spoon cup hugging the inner rose heart (-Y = inward)
            cup = cup_depth * (v * v) * math.sin(u * math.pi * 0.85)
            # Belly bows slightly outward (+Y), then upper rim REVERSES gracefully outward/backward!
            belly = 0.18 * height * math.sin(u * math.pi * 0.78)
            lip_t = max(0.0, u - 0.58) / 0.42
            # Classic pointed velvet rose lip curl: sharper rollback near top center!
            point_factor = 0.62 + 0.58 * ((1.0 - abs(v)) ** 1.25) * point_strength
            recurve = lip_roll * (lip_t ** 1.85) * point_factor
            # Gentle organic micro-ruffle along top edge
            ruffle = ruffle_amp * math.sin(v * math.pi * 2.0 + seed) * (u ** 1.8)

            # In local space: petal starts at y=0, curves inward (-Y) as it wraps, then top lip curls outward (+Y)
            y = belly - cup + recurve + ruffle

            # Slight rounded upper shoulder + delicate central heart/point tip
            top_round = -0.10 * height * (v * v) * (u ** 1.6)
            center_point = 0.065 * height * point_strength * max(0.0, 1.0 - abs(v) * 1.8) * (u ** 2.2)
            z = u * height + top_round + center_point - abs(recurve) * 0.28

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
        # Rich deep velvety throat shadow at claw -> full luminous velvet color on recurved upper lip
        depth_ao = tier_ao_base + (1.0 - tier_ao_base) * (u ** 0.72)
        edge_lift = 0.94 + 0.06 * v
        a = max(0.32, min(1.0, depth_ao * edge_lift))
        # Keep shadows slightly warm rich velvet (never dead grey)
        return (min(1.0, a + (1.0 - a) * 0.08), a * 0.96, a * 0.97)

    return finalize_mesh(name, bm, mat, ao_fn, solidify=0.013, parent=parent)


def build_rose_bloom(mat_petal, bloom_root):
    """5 concentric golden-angle spiral tiers (28 petals) for lush authentic Hybrid Tea swirl."""
    tiers = [
        # (count, radius, width, height, lean_deg_min, lean_deg_max, cup_depth, lip_roll, point_str, ruffle, ao_base, z_off)
        # Positive cup_depth wraps petal left/right edges INWARD (-Y) hugging the rose heart!
        (4, 0.10, 0.72, 1.06, 6.0, 12.0, 0.34, -0.06, 0.25, 0.02, 0.28, 0.10),   # Tight swirled inner heart cone
        (5, 0.17, 0.96, 1.20, 17.0, 24.0, 0.38, 0.20, 0.55, 0.03, 0.40, 0.06),  # Inner cupped hugging petals
        (6, 0.24, 1.24, 1.34, 30.0, 38.0, 0.36, 0.38, 0.90, 0.04, 0.54, 0.02),  # Mid-bloom lush recurved petals
        (7, 0.32, 1.48, 1.40, 44.0, 53.0, 0.32, 0.52, 1.15, 0.05, 0.68, -0.03), # Full outer pointed petals
        (6, 0.38, 1.62, 1.30, 58.0, 66.0, 0.26, 0.58, 1.05, 0.05, 0.78, -0.09), # Soft opening guard petals
    ]

    petal_idx = 0
    for t_i, (count, rad, w, h, lean_min, lean_max, cup, lip, pt, ruf, ao_b, z_off) in enumerate(tiers):
        for i in range(count):
            petal_idx += 1
            az = petal_idx * GOLDEN_ANGLE + t_i * 0.42
            frac = i / max(1, count - 1) if count > 1 else 0.5
            lean = math.radians(lean_min + (lean_max - lean_min) * frac)
            w_var = w * (0.94 + 0.12 * ((petal_idx * 37) % 10) / 10.0)
            h_var = h * (0.95 + 0.10 * ((petal_idx * 53) % 10) / 10.0)
            p_obj = build_rose_petal(
                f"Petal_T{t_i + 1}_{i + 1}",
                w_var,
                h_var,
                cup,
                lip,
                pt,
                ruf,
                ao_b,
                petal_idx * 1.37,
                mat_petal,
                bloom_root,
            )
            # Offset +0.68 up from stem-pivot origin so receptacle joins stem seamlessly!
            p_obj.location = Vector((math.sin(az) * rad, -math.cos(az) * rad, 0.68 + z_off))
            rot_z = Matrix.Rotation(az, 4, "Z")
            rot_x = Matrix.Rotation(-lean, 4, "X")
            rot_y = Matrix.Rotation(math.radians(-10.0 if t_i < 2 else -5.0), 4, "Y")
            p_obj.rotation_euler = (rot_z @ rot_x @ rot_y).to_euler("XYZ")


def build_rose_calyx(mat_leaf, bloom_root):
    """Plump urn-shaped green receptacle + 5 slender curling sepals cradling the guard petals."""
    # 1. Lathe receptacle shifted +0.68 so bottom sits right on stem-pivot origin (0,0,0)!
    bm_r = bmesh.new()
    segs = 20
    profile = [
        (-0.04, 0.088),
        (0.12, 0.135),
        (0.30, 0.24),
        (0.48, 0.36),
        (0.64, 0.44),
        (0.74, 0.36),
    ]
    rings = []
    for pz, pr in profile:
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            ring.append(bm_r.verts.new((math.sin(ang) * pr, -math.cos(ang) * pr, pz)))
        rings.append(ring)
    for ri in range(len(rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm_r.faces.new((rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]))
    bot_c = bm_r.verts.new((0, 0, -0.06))
    for s in range(segs):
        sn = (s + 1) % segs
        bm_r.faces.new((rings[0][sn], rings[0][s], bot_c))

    def ao_recept(co, _uv):
        t = max(0.0, min(1.0, co.z / 0.78))
        a = 0.68 + 0.32 * t
        return (a * 0.94, a, a * 0.90)

    finalize_mesh("Rose_Receptacle", bm_r, mat_leaf, ao_recept, solidify=0.0, parent=bloom_root)

    # 2. 5 Slender tapering curling sepals cradling neatly underneath guard petals (zero poke-through)
    for i in range(5):
        bm_s = bmesh.new()
        uv_s = bm_s.loops.layers.uv.new("UVMap")
        rows, cols = 10, 6
        grid = []
        length, max_w = 1.04, 0.32
        for r in range(rows + 1):
            u = r / rows
            w = max_w * ((1.0 - u) ** 0.78) * (1.0 + 0.25 * math.sin(u * math.pi))
            y = 0.40 + u * length * 0.88
            z = 0.50 - (u ** 1.25) * 0.72 + 0.08 * math.sin(u * math.pi)
            row_v = []
            for c in range(cols + 1):
                frac = c / cols
                v = frac * 2.0 - 1.0
                x = v * w * 0.5
                cup = 0.03 * (v * v) * (1.0 - u * 0.5)
                row_v.append((bm_s.verts.new((x, y, z + cup)), frac, u))
            grid.append(row_v)
        for r in range(rows):
            for c in range(cols):
                vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
                f = bm_s.faces.new([item[0] for item in vs])
                for loop, item in zip(f.loops, vs):
                    loop[uv_s].uv = (item[1], item[2])

        def ao_sep(_co, uv):
            a = 0.62 + 0.38 * uv[1]
            return (a * 0.92, a, a * 0.88)

        sep = finalize_mesh(f"Rose_Sepal_{i + 1}", bm_s, mat_leaf, ao_sep, solidify=0.015, parent=bloom_root)
        sep.rotation_euler = Euler((0.0, 0.0, (i / 5.0) * math.pi * 2.0 + 0.25), "XYZ")


def build_single_leaflet(name, length, width, mat, parent):
    """Build one arched V-folded rose leaflet with central midrib groove & serrated edge wave."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rows, cols = 12, 8
    grid = []
    for r in range(rows + 1):
        u = r / rows
        # Classic ovate rose leaflet silhouette with crisp pointed tip + subtle serrated ripple
        base_w = math.sin(u * math.pi) ** 0.72
        serrate = 1.0 + 0.07 * math.sin(u * math.pi * 9.0) * math.sin(u * math.pi)
        w = width * base_w * serrate
        y = u * length
        # Graceful downward arch along leaflet spine
        z_arch = 0.14 * math.sin(u * math.pi * 0.9) - 0.28 * (u ** 1.8)
        row_v = []
        for c in range(cols + 1):
            frac = c / cols
            v = frac * 2.0 - 1.0
            x = v * w * 0.5
            # V-fold midrib + delicate lateral vein waves
            v_fold = 0.085 * abs(v) * math.sin(u * math.pi * 0.85)
            vein = 0.016 * math.sin(u * math.pi * 8.0 - abs(v) * 2.5) * abs(v)
            row_v.append((bm.verts.new((x, y, z_arch + v_fold + vein)), frac, u))
        grid.append(row_v)

    for r in range(rows):
        for c in range(cols):
            vs = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]
            f = bm.faces.new([item[0] for item in vs])
            for loop, item in zip(f.loops, vs):
                loop[uv_layer].uv = (item[1], item[2])

    def ao_leaf(_co, uv):
        u = uv[1]
        v = abs(uv[0] * 2.0 - 1.0)
        # Slightly darker midrib/base green fading to brighter sunlit margins
        a = 0.66 + 0.22 * u + 0.12 * v
        return (a * 0.92, min(1.0, a), a * 0.86)

    return finalize_mesh(name, bm, mat, ao_leaf, solidify=0.015, parent=parent)


def build_rose_leaf(name, stem_attach, side, yaw_deg, pitch_deg, mat_leaf, mat_stem):
    """Build a realistic 3-leaflet rose leaf sprig with slender petiole."""
    sprig_root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(sprig_root)
    sprig_root.location = Vector(stem_attach)
    sprig_root.rotation_euler = Euler((math.radians(pitch_deg), 0.0, math.radians(yaw_deg)), "XYZ")

    # Slender petiole twig
    bm_t = bmesh.new()
    segs = 6
    pts = [(0.0, 0.0, 0.0), (0.0, 0.42, 0.10), (0.0, 0.82, 0.14)]
    rings = []
    for idx, (px, py, pz) in enumerate(pts):
        r_twig = 0.036 * (1.0 - idx * 0.22)
        ring = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            ring.append(bm_t.verts.new((px + math.cos(a) * r_twig, py, pz + math.sin(a) * r_twig)))
        rings.append(ring)
    for ri in range(len(rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm_t.faces.new((rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]))
    finalize_mesh(f"{name}_Petiole", bm_t, mat_stem, lambda _c, _u: (0.85, 0.92, 0.82), parent=sprig_root)

    # Terminal large leaflet
    lead = build_single_leaflet(f"{name}_Leaf_Center", 1.32, 0.78, mat_leaf, sprig_root)
    lead.location = Vector((0.0, 0.78, 0.13))
    lead.rotation_euler = Euler((math.radians(-10), 0.0, 0.0), "XYZ")

    # Paired side leaflets
    for ls, lname in [(-1.0, "L"), (1.0, "R")]:
        lf = build_single_leaflet(f"{name}_Leaf_{lname}", 0.92, 0.56, mat_leaf, sprig_root)
        lf.location = Vector((ls * 0.04, 0.44, 0.09))
        lf.rotation_euler = Euler((math.radians(-14), 0.0, math.radians(-ls * 64.0)), "XYZ")

    return sprig_root


def build_stem(mat_stem):
    """Slender gently S-curved florist stem seated cleanly inside Inner_Core."""
    bm = bmesh.new()
    segs = 12
    steps = 18
    z_start, z_end = 0.42, 6.45
    rings = []
    for i in range(steps + 1):
        t = i / steps
        z = z_start + (z_end - z_start) * t
        # Subtle organic S-bend curve
        cx = 0.08 * math.sin(t * math.pi * 1.15)
        cy = 0.10 * (t ** 1.8) - 0.04 * math.sin(t * math.pi)
        r = 0.095 * (1.0 - 0.18 * t)
        ring = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            ring.append(bm.verts.new((cx + math.cos(a) * r, cy + math.sin(a) * r, z)))
        rings.append(ring)
    for ri in range(len(rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]))
    bot_c = bm.verts.new((0.0, 0.0, z_start))
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((rings[0][sn], rings[0][s], bot_c))

    def ao_stem(co, _uv):
        t = max(0.0, min(1.0, (co.z - z_start) / (z_end - z_start)))
        a = 0.65 + 0.35 * t
        return (a * 0.90, a, a * 0.85)

    finalize_mesh("Rose_Stem", bm, mat_stem, ao_stem, solidify=0.0)
    # Return exact top coordinates of stem so bloom pivots seamlessly right on stem tip!
    return (0.08 * math.sin(math.pi * 1.15), 0.10, z_end)


def render_previews():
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
        bg.inputs[0].default_value = (0.985, 0.975, 0.970, 1.0)
        bg.inputs[1].default_value = 0.65

    def add_light(name, loc, energy, color, rot_deg, size=5.0):
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.color = color
        ld.size = size
        lo = bpy.data.objects.new(name=name, object_data=ld)
        bpy.context.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler([math.radians(a) for a in rot_deg], "XYZ")

    add_light("Key", (4.5, -5.5, 11.0), 340.0, (1.0, 0.96, 0.94), (38, 0, 32), size=5.0)
    add_light("Fill", (-5.0, -5.0, 7.5), 140.0, (0.98, 0.92, 0.93), (62, 0, -40), size=6.0)
    add_light("Rim", (0.0, 5.5, 9.5), 160.0, (1.0, 0.94, 0.95), (-45, 0, 180), size=5.0)

    cd = bpy.data.cameras.new("PreviewCam")
    cd.lens = 55.0
    cam = bpy.data.objects.new("PreviewCam", cd)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("rose_front.png", (0.0, -6.2, 7.0), (0.0, 0.0, 6.7)),
        ("rose_top.png", (0.0, -1.6, 12.2), (0.0, 0.0, 7.0)),
        ("rose_34.png", (4.2, -4.6, 8.6), (0.0, 0.0, 6.7)),
        ("rose_side.png", (6.2, 0.0, 6.2), (0.0, 0.0, 5.8)),
    ]
    for fname, pos, target in views:
        cam.location = Vector(pos)
        direction = Vector(target) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(PREVIEW_DIR, fname)
        bpy.ops.render.render(write_still=True)


def main():
    clear_scene()

    # Classic deep crimson velvet rose + botanical sage-forest leaves/stem
    mat_petal = make_material("mat_rose_petal", (0.58, 0.05, 0.12, 1.0), roughness=0.64, metallic=0.02, use_vertex_color=True)
    mat_leaf = make_material("mat_rose_leaf", (0.14, 0.30, 0.15, 1.0), roughness=0.56, metallic=0.02, use_vertex_color=True)
    mat_stem = make_material("mat_rose_stem", (0.16, 0.32, 0.16, 1.0), roughness=0.62, metallic=0.02, use_vertex_color=True)

    stem_top = build_stem(mat_stem)

    # Bloom pivot sits DIRECTLY on stem top; +24° around X tilts bloom forward toward -Y front viewer!
    bloom_root = bpy.data.objects.new("Rose_Bloom_Root", None)
    bpy.context.collection.objects.link(bloom_root)
    bloom_root.location = Vector((stem_top[0], stem_top[1], stem_top[2] - 0.02))
    bloom_root.rotation_euler = Euler((math.radians(24.0), 0.0, math.radians(10.0)), "XYZ")

    build_rose_bloom(mat_petal, bloom_root)
    build_rose_calyx(mat_leaf, bloom_root)

    # 2 compound serrated rose leaf sprigs hugging upper stem naturally
    build_rose_leaf("Rose_Leaf_L", (0.04, 0.04, 4.75), -1.0, 128.0, -8.0, mat_leaf, mat_stem)
    build_rose_leaf("Rose_Leaf_R", (0.05, 0.05, 5.25), 1.0, -124.0, -6.0, mat_leaf, mat_stem)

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
    print(f"EXPORTED ROSE GLB: {GLB_OUT_PATH} ({os.path.getsize(GLB_OUT_PATH)} bytes)")

    render_previews()


if __name__ == "__main__":
    main()
