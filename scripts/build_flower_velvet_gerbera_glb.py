"""Build the cream loop-petal gerbera and a catalogue render in Blender 5.3."""
import math
import random
import os
import sys
from math import sin, cos, tau
import bpy
import bmesh
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(__file__))
from _flower_common import (ROOT_DIR, clear_scene, make_material, build_stem,
                            build_lathe, finalize_mesh, export_glb)


def loop(bm, angle, start, length, width, thickness, height, lift):
    # Sweep a round chenille wire out and back. Its two halves touch along the fold.
    radial = Vector((cos(angle), sin(angle), 0))
    side = Vector((-sin(angle), cos(angle), 0))
    up = Vector((0, 0, 1))
    points = []
    for j in range(32):
        t = j * tau / 32
        u = (1 - cos(t)) / 2
        points.append(radial * (start + length*u) + side * (width*sin(t)) +
                      up * (height + lift*u + .045*sin(t)**2))
    rings = []
    for j, p in enumerate(points):
        tangent = (points[(j+1) % 32] - points[j-1]).normalized()
        normal = tangent.cross(up).normalized()
        other = tangent.cross(normal)
        ring = []
        for k in range(10):
            a = tau*k/10
            radius = thickness * (1 + .035*sin(3*a + j*1.6))
            ring.append(bm.verts.new(p + radius*(normal*cos(a) + other*sin(a))))
        rings.append(ring)
    uv = bm.loops.layers.uv.verify()
    for j, ring in enumerate(rings):
        prev = rings[j-1]
        for k in range(10):
            face = bm.faces.new((prev[k-1], prev[k], ring[k], ring[k-1]))
            for corner, (x,y) in zip(face.loops, [(k,j),(k+1,j),(k+1,j+1),(k,j+1)]):
                corner[uv].uv = (x/10, y/32)


def build():
    clear_scene()
    cream = make_material("velvet_cream", (1, .835, .57, 1), .93)
    orange = make_material("velvet_orange", (.87, .289, .047, 1), .89)
    dark = make_material("velvet_dark", (.009, .005, .004, 1), .97)
    green = make_material("velvet_green", (.14, .28, .025, 1), .87)
    top = build_stem("Velvet_Stem", green, z_end=6.42, r_top=.075, sway_x=.13, sway_y=.18)
    root = bpy.data.objects.new("Velvet_Bloom_Root", None)
    bpy.context.collection.objects.link(root)
    root.location = Vector(top) - Vector((0, 0, .025))
    root.rotation_euler.x = math.radians(44)
    build_lathe("Velvet_Base", [(-.09,.075), (.02,.26), (.13,.43), (.25,.39)],
                28, green, parent=root, cap_top=True)
    petals = bmesh.new()
    for i in range(18):
        loop(petals, tau*i/18, .32, .79+.024*cos(5*i), .106, .118,
             .225+.025*(-1)**i, .115+.04*sin(i*4))
    def shade(v, _uv):
        r = math.hypot(v.x, v.y)
        a = min(1, .59 + .37*r + .08*sin(75*v.z+v.x*9))
        return (a, a*.97, a*.92)
    finalize_mesh("Cream_Loops", petals, cream, shade, parent=root)
    sepals = bmesh.new()
    for i in range(7):
        loop(sepals, tau*i/7, .06, .57, .073, .098, .025, .11)
    finalize_mesh("Green_Sepals", sepals, green, parent=root)
    build_lathe("Dark_Disc", [(.2,.19),(.37,.25),(.45,.21),(.48,.1),(.485,.02)],
                32, dark, parent=root, cap_top=True)
    build_lathe("Amber_Ring", [(.27,.24),(.28,.46),(.4,.48),(.46,.4),(.46,.25),(.3,.23)],
                48, orange, parent=root, cap_bottom=False)
    florets = bmesh.new()
    for row, count in enumerate([36, 42, 48]):
        for i in range(count):
            a = tau*(i+row*.43)/count
            r = .266 + .078*row
            p = (r*cos(a), r*sin(a), .465+.015*sin(17*a)-.023*(row-1)**2)
            bmesh.ops.create_icosphere(florets, subdivisions=1, radius=.055,
                                       matrix=Matrix.Translation(p))
    finalize_mesh("Amber_Florets", florets, orange, parent=root)
    export_glb("flower-velvet-gerbera.glb")
    return root


def add_fuzz(obj, rng):
    # Render-only fibres. The interactive asset uses a bump texture instead.
    vertices, faces = [], []
    mesh = obj.data
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        a,b,c = [mesh.vertices[i] for i in tri.vertices]
        for _ in range(int(tri.area*4300 + rng.random())):
            x,y = rng.random(), rng.random()
            if x+y > 1:
                x,y = 1-x,1-y
            p = a.co*(1-x-y) + b.co*x + c.co*y
            n = (a.normal*(1-x-y) + b.normal*x + c.normal*y).normalized()
            side = Vector([rng.uniform(-1,1) for _ in range(3)])
            w = n.cross(side).normalized()*.0024
            i = len(vertices)
            vertices.extend([p-w, p+w, p+n*rng.uniform(.015,.048)+side*.023])
            faces.append((i,i+1,i+2))
    fluff = bpy.data.meshes.new(obj.name+"_fibre")
    fluff.from_pydata(vertices, [], faces)
    material = obj.data.materials[0]
    color = material.node_tree.nodes.get("Mix").inputs["A"].default_value
    fluff.materials.append(make_material("Fibre", color, .96, 0, False))
    hair = bpy.data.objects.new(fluff.name, fluff)
    bpy.context.collection.objects.link(hair)
    hair.parent = obj


def catalogue(root):
    rng = random.Random(18)
    for name in ("Cream_Loops", "Amber_Florets", "Dark_Disc", "Velvet_Stem"):
        add_fuzz(bpy.data.objects[name], rng)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = 800, 600
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.color = (.44, .39, .36)
    scene.render.film_transparent = True
    target = root.location + Vector((0, 0, -.18))
    bpy.ops.object.camera_add(location=target+Vector((2.6,-8,4.6)))
    cam = scene.camera = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 4.35
    cam.rotation_euler = (target-cam.location).to_track_quat('-Z','Y').to_euler()
    for offset, power in [((-3,-4,6), 420), ((4,2,4), 330)]:
        bpy.ops.object.light_add(type='AREA', location=target+Vector(offset))
        light = bpy.context.object
        light.data.energy = power
        light.data.size = 4
        light.rotation_euler = (target-light.location).to_track_quat('-Z','Y').to_euler()
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 92
    scene.render.filepath = os.path.join(ROOT_DIR, "assets/images/velvet-gerbera.webp")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    catalogue(build())
