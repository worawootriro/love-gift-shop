"""
Shared headless Blender 5.3.1 botanical velvet sculpting utilities for LoVe Gift (.glb).

Coordinate & radial convention:
- World: Blender Z-up, -Y = front (facing viewer). Exported with export_yup=True -> Three.js (x, z, -y).
- Stem base: (0, 0, +0.42) seated cleanly in bouquet Inner_Core; stem top around z = +6.35..+6.55.
- Radial placement helper `place_radial(obj, az, rad, z_off, lean_rad, roll_rad=0.0)`:
  Author petal/bract in local space where:
    * Origin (0,0,0) = base attachment
    * +Z = upward along petal length
    * +Y = OUTWARD away from bloom center (-Y = INWARD hugging bloom heart!)
  `place_radial` places base at `Rz(az) @ (0, +rad, z_off)` and rotates by `Rz(az) @ Rx(-lean_rad) @ Ry(roll_rad)`,
  so `lean_rad = 0` stands upright, `lean_rad = 35°` forms a tulip goblet, and `lean_rad = 82°` radiates horizontally outward!
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MODELS_DIR = os.path.join(ROOT_DIR, "assets", "models")
PREVIEW_DIR = r"C:\Users\user\.gemini\antigravity\brain\75f17620-c8aa-498a-a1ae-03daaf6e7cdf\scratch"
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)

GOLDEN_ANGLE = math.radians(137.508)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_color=(0.85, 0.35, 0.52, 1.0), roughness=0.64, metallic=0.02, use_vertex_color=True):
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


def finalize_mesh(name, bm, mat, ao_fn=None, solidify=0.0, parent=None):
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
            ao = ao_fn(v, uv) if ao_fn else (1.0, 1.0, 1.0)
            col_attr.data[loop_idx].color = (ao[0], ao[1], ao[2], 1.0)
    if solidify > 0.0:
        sol = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
        sol.thickness = solidify
        sol.offset = 0.0
        sol.use_even_offset = False
    if parent is not None:
        obj.parent = parent
    return obj


def place_radial(obj, az, rad, z_off, lean_rad, roll_rad=0.0):
    rot_z = Matrix.Rotation(az, 4, "Z")
    rot_x = Matrix.Rotation(-lean_rad, 4, "X")
    rot_y = Matrix.Rotation(roll_rad, 4, "Y")
    obj.location = Vector((-math.sin(az) * rad, math.cos(az) * rad, z_off))
    obj.rotation_euler = (rot_z @ rot_x @ rot_y).to_euler("XYZ")
    return obj


def build_stem(
    name,
    mat_stem,
    z_start=0.42,
    z_end=6.45,
    r_base=0.095,
    r_top=0.076,
    sway_x=0.07,
    sway_y=0.09,
    segs=12,
    steps=18,
):
    bm = bmesh.new()
    rings = []
    top_xy = (0.0, 0.0)
    for i in range(steps + 1):
        t = i / steps
        z = z_start + (z_end - z_start) * t
        cx = sway_x * math.sin(t * math.pi * 1.12)
        cy = sway_y * (t ** 1.8) - (sway_y * 0.35) * math.sin(t * math.pi)
        if i == steps:
            top_xy = (cx, cy)
        r = r_base + (r_top - r_base) * t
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
    top_c = bm.verts.new((top_xy[0], top_xy[1], z_end))
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((rings[0][sn], rings[0][s], bot_c))
        bm.faces.new((rings[-1][s], rings[-1][sn], top_c))

    def ao_stem(co, _uv):
        t = max(0.0, min(1.0, (co.z - z_start) / max(0.1, z_end - z_start)))
        a = 0.66 + 0.34 * t
        return (a * 0.91, a, a * 0.87)

    finalize_mesh(name, bm, mat_stem, ao_stem, solidify=0.0)
    return (top_xy[0], top_xy[1], z_end)


def build_lathe(name, profile, segs, mat, ao_fn=None, parent=None, cap_bottom=True, cap_top=False):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rings = []
    n_p = max(1, len(profile) - 1)
    for pi, (pz, pr) in enumerate(profile):
        v_coord = pi / n_p
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            vert = bm.verts.new((math.cos(ang) * pr, math.sin(ang) * pr, pz))
            ring.append((vert, s / segs, v_coord))
        rings.append(ring)
    for ri in range(len(rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            quad = [rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]]
            f = bm.faces.new([q[0] for q in quad])
            for loop, q in zip(f.loops, quad):
                loop[uv_layer].uv = (q[1], q[2])
    if cap_bottom and profile[0][1] > 1e-4:
        bc = bm.verts.new((0.0, 0.0, profile[0][0]))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[0][sn][0], rings[0][s][0], bc))
    if cap_top and profile[-1][1] > 1e-4:
        tc = bm.verts.new((0.0, 0.0, profile[-1][0]))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[-1][s][0], rings[-1][sn][0], tc))
    return finalize_mesh(name, bm, mat, ao_fn, solidify=0.0, parent=parent)


def export_glb(filename):
    out_path = os.path.join(MODELS_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        use_selection=False,
    )
    print(f"EXPORTED GLB: {out_path} ({os.path.getsize(out_path)} bytes)")
    return out_path


def render_4angle_sheet(slug, focus_z=6.7, cam_dist=6.2):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.view_settings.view_transform = "Standard"
    res = 520
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.image_settings.file_format = "PNG"
    scene.world = bpy.data.worlds.new(f"{slug}_World")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.985, 0.975, 0.972, 1.0)
        bg.inputs[1].default_value = 0.70

    def add_light(name, loc, energy, color, rot_deg, size=5.2):
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.color = color
        ld.size = size
        lo = bpy.data.objects.new(name=name, object_data=ld)
        bpy.context.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler([math.radians(a) for a in rot_deg], "XYZ")

    add_light("Key", (4.6, -5.6, 11.2), 340.0, (1.0, 0.97, 0.95), (38, 0, 32))
    add_light("Fill", (-5.0, -4.8, 7.6), 145.0, (0.98, 0.93, 0.94), (62, 0, -40), size=6.0)
    add_light("Rim", (0.0, 5.6, 9.6), 165.0, (1.0, 0.95, 0.96), (-45, 0, 180))

    cd = bpy.data.cameras.new("PreviewCam")
    cd.lens = 55.0
    cam = bpy.data.objects.new("PreviewCam", cd)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam

    views = [
        ("front", (0.0, -cam_dist, focus_z + 0.3), (0.0, 0.0, focus_z)),
        ("top", (0.0, -1.5, focus_z + cam_dist * 0.88), (0.0, 0.0, focus_z + 0.2)),
        ("34", (cam_dist * 0.68, -cam_dist * 0.74, focus_z + 1.9), (0.0, 0.0, focus_z)),
        ("side", (cam_dist, 0.0, focus_z - 0.5), (0.0, 0.0, focus_z - 0.8)),
    ]
    paths = []
    for tag, pos, target in views:
        cam.location = Vector(pos)
        direction = Vector(target) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        fp = os.path.join(PREVIEW_DIR, f"{slug}_{tag}.png")
        scene.render.filepath = fp
        bpy.ops.render.render(write_still=True)
        paths.append(fp)

    # Stitch 2x2 contact sheet (Top-Left: front, Top-Right: top, Bottom-Left: 34, Bottom-Right: side)
    quad_w = res * 2
    quad = bpy.data.images.new(f"{slug}_quad", width=quad_w, height=quad_w, alpha=True)
    quad.colorspace_settings.name = "Non-Color"
    buf = [0.98] * (quad_w * quad_w * 4)
    offsets = [
        (0, res),     # Top-Left (Blender image origin is bottom-left!) -> front
        (res, res),   # Top-Right -> top
        (0, 0),       # Bottom-Left -> 34
        (res, 0),     # Bottom-Right -> side
    ]
    for fp, (ox, oy) in zip(paths, offsets):
        im = bpy.data.images.load(fp)
        im.colorspace_settings.name = "Non-Color"
        px = list(im.pixels)
        for row in range(res):
            src_start = row * res * 4
            dst_start = ((oy + row) * quad_w + ox) * 4
            buf[dst_start:dst_start + res * 4] = px[src_start:src_start + res * 4]
        bpy.data.images.remove(im)
    quad.pixels = buf
    quad_path = os.path.join(PREVIEW_DIR, f"{slug}_quad.png")
    quad.filepath_raw = quad_path
    quad.file_format = "PNG"
    quad.save()
    bpy.data.images.remove(quad)
    print(f"SAVED 4-ANGLE SHEET: {quad_path}")
    return quad_path
