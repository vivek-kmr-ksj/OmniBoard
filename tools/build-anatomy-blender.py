"""Build the offline atlas from the project meshes with Blender's background Python."""
import bpy
import bmesh
import argparse
import base64
import json
import math
import struct
import sys
from pathlib import Path
from zipfile import ZipFile

from mathutils import Matrix, Quaternion, Vector

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("root", type=Path)
parser.add_argument("blend_path", type=Path)
parser.add_argument("recipes", nargs="?", type=Path)
parser.add_argument("--refine-rigs-from", type=Path)
parser.add_argument("--assets-output", type=Path)
parser.add_argument("--bodyparts-archive", type=Path)
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
blend_path = args.blend_path
atlas = args.root / "public" / "anatomy"
assets = args.assets_output or atlas
full_atlas = assets / "blender-atlas"
bodyparts = ZipFile(args.bodyparts_archive) if args.bodyparts_archive else None
obj_paths = {item.replace("\\", "/").rsplit("/", 1)[-1][:-4]: item
             for item in bodyparts.namelist() if item.lower().endswith(".obj")} if bodyparts else {}
source_upgrades = set()
if args.refine_rigs_from:
    bpy.ops.wm.open_mainfile(filepath=str(args.refine_rigs_from), use_scripts=False)
    bpy.context.window.scene = bpy.data.scenes["Heart cutaway"]
    for name in ("Elbow flexion", "Shoulder abduction", "Knee flexion"):
        scene = bpy.data.scenes[name]
        for obj in list(scene.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.scenes.remove(scene)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
assets.mkdir(parents=True, exist_ok=True)

def load(name):
    return json.loads((atlas / (name + ".json")).read_text())

def archived_geometry(part):
    path = obj_paths.get(part.get("id"))
    if not path:
        return None
    vertices, polygons = [], []
    for line in bodyparts.read(path).splitlines():
        if line.startswith(b"v "):
            vertices.append(tuple(map(float, line.split()[1:4])))
        elif line.startswith(b"f "):
            polygon = [int(item.split(b"/", 1)[0]) for item in line.split()[1:]]
            polygons.append(tuple(i-1 if i > 0 else len(vertices)+i for i in polygon))
    if len(vertices) <= len(part["v"]) or not polygons:
        return None
    old_bounds = [(min(axis), max(axis)) for axis in zip(*part["v"])]
    new_bounds = [(min(axis), max(axis)) for axis in zip(*vertices)]
    scale = max(hi-lo for lo, hi in old_bounds)
    if any(abs(old-new) > max(1, scale*.06) for a, b in zip(old_bounds, new_bounds)
           for old, new in zip(a, b)):
        return None
    source_upgrades.add(part["id"])
    return vertices, polygons

def mesh_obj(part, color=None, *, detailed=False, vertex_limit=2400):
    high_detail = archived_geometry(part) if detailed else None
    vertices, faces = high_detail or (part["v"], part["f"])
    mesh = bpy.data.meshes.new(part["name"])
    mesh.from_pydata([tuple(x / 1000 for x in v) for v in vertices], [], faces)
    mesh.validate()
    mesh.update()
    obj = bpy.data.objects.new(part["name"], mesh)
    bpy.context.scene.collection.objects.link(obj)
    color = color or part["color"]
    rgba = tuple((int(color[i:i+2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (1.0,)
    material = bpy.data.materials.new(part["name"])
    material.diffuse_color = rgba
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = rgba
    shader.inputs["Roughness"].default_value = 0.46
    obj.data.materials.append(material)
    for face in mesh.polygons:
        face.use_smooth = True
    if high_detail:
        bpy.context.view_layer.objects.active = obj
        if len(vertices) > vertex_limit:
            reduce = obj.modifiers.new("Preserve detail within the atlas mesh budget", 'DECIMATE')
            reduce.ratio = vertex_limit / len(vertices)
            bpy.ops.object.modifier_apply(modifier=reduce.name)
        return obj, color
    smooth = obj.modifiers.new("Mesh smoothing", "SMOOTH")
    smooth.factor = 0.32
    smooth.iterations = 2
    return obj, color

def scene_for(title):
    scene = bpy.data.scenes.new(title)
    bpy.context.window.scene = scene
    scene.unit_settings.system = 'METRIC'
    scene.frame_start = 1
    scene.frame_end = 49
    scene.render.fps = 24
    return scene

def mesh_frame(obj):
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = evaluated.to_mesh()
    mesh.calc_loop_triangles()
    positions = [tuple(round(x * 1000, 2) for x in obj.matrix_world @ v.co) for v in mesh.vertices]
    normals = [tuple(v.normal.normalized()) for v in mesh.vertices]
    faces = [tuple(t.vertices) for t in mesh.loop_triangles]
    evaluated.to_mesh_clear()
    return positions, normals, faces

def write(name, value):
    (assets / (name + ".json")).write_text(json.dumps(value, separators=(",", ":")) + "\n")

def light(scene, name, pos, center, energy, size, tint):
    data = bpy.data.lights.new(name, type='AREA')
    data.energy, data.shape, data.size, data.color = energy, 'DISK', size, tint
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = pos
    obj.rotation_euler = (center - pos).to_track_quat('-Z', 'Y').to_euler()

def render(scene, name, points, view, skip=(), destination=assets):
    bounds = [Vector(tuple(op(p[i] for p in points) / 1000 for i in range(3))) for op in (min, max)]
    center = (bounds[0] + bounds[1]) * 0.5
    extent = max(bounds[1] - bounds[0])
    camera = bpy.data.objects.new("Atlas camera", bpy.data.cameras.new("Atlas camera"))
    scene.collection.objects.link(camera)
    camera.location = center + Vector(view).normalized() * (extent * 3 + 0.3)
    camera.rotation_euler = (center - camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.type = 'ORTHO'
    orientation = camera.rotation_euler.to_matrix()
    right, up = orientation.col[0], orientation.col[1]
    projected = [[(Vector(v) / 1000 - center).dot(basis) for v in points] for basis in (right, up)]
    screen = [(min(values), max(values)) for values in projected]
    offset = right * (sum(screen[0]) / 2) + up * (sum(screen[1]) / 2)
    camera.location += offset
    camera.data.ortho_scale = max(screen[0][1] - screen[0][0], (screen[1][1] - screen[1][0]) * 480 / 270) * 1.18
    scene.camera = camera
    key = max(0.1, extent)
    light(scene, "Key light", center + Vector((-1, -1.8, 2)) * key, center, 110 * key**2, 2 * key, (1, .86, .75))
    light(scene, "Fill light", center + Vector((1.8, -1.4, .45)) * key, center, 60 * key**2, 1.6 * key, (.7, .83, 1))
    light(scene, "Rim light", center + Vector((.9, 1, 1.55)) * key, center, 105 * key**2, key, (1, .71, .63))
    world = bpy.data.worlds.new("Atlas background")
    world.use_nodes = True
    world.node_tree.nodes.get("Background").inputs[0].default_value = (.075, .131, .166, 1)
    world.node_tree.nodes.get("Background").inputs[1].default_value = .65
    scene.world = world
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 480, 270
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = str(destination / (name + ".png"))
    for obj in skip:
        obj.hide_render = True
    bpy.ops.render.render(write_still=True)
    for obj in skip:
        obj.hide_render = False

def crop_knee(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    for z, normal in ((-.47, (0, 0, -1)), (-.29, (0, 0, 1))):
        geometry = [*bm.verts, *bm.edges, *bm.faces]
        bmesh.ops.bisect_plane(bm, geom=geometry, dist=1e-6, plane_co=(0, 0, z),
                              plane_no=normal, clear_outer=True)
    bmesh.ops.delete(bm, geom=[vertex for vertex in bm.verts if not vertex.link_faces], context='VERTS')
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

def diagram(name, title, source, angle, hidden):
    scene = scene_for(title)
    objects = []
    for part in load(source):
        color = None
        if name == 'blender-heart':
            if part['name'].endswith('valve'):
                color = '#d99c7b'
            if part['name'] in {'Right cardiac atrium', 'Heart right ventricle'}:
                color = '#936269'
        obj, color = mesh_obj(part, color)
        if name == 'blender-knee':
            crop_knee(obj)
        if obj.data.vertices:
            objects.append((part, obj, color))
        else:
            bpy.data.objects.remove(obj, do_unlink=True)
    bpy.context.view_layer.update()
    parts = []
    for part, obj, color in objects:
        v, _, f = mesh_frame(obj)
        parts.append(dict(id=part["id"], name=part["name"], color=color, v=v, f=f))
    write(name, parts)
    render(scene, name, [v for part in parts if part["name"] not in hidden for v in part["v"]], angle,
           [obj for part, obj, _ in objects if part["name"] in hidden])

def armature(pivot, axis):
    data = bpy.data.armatures.new("Joint armature")
    arm = bpy.data.objects.new("Joint armature", data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.show_in_front = True
    bpy.ops.object.mode_set(mode='EDIT')
    for name in ('Proximal', 'Distal'):
        bone = data.edit_bones.new(name)
        bone.head = pivot
        bone.tail = pivot + Vector((0, 0, -.14 if name == 'Distal' else .14))
    bpy.ops.object.mode_set(mode='OBJECT')
    joint = arm.pose.bones['Distal']
    local_axis = joint.bone.matrix_local.to_3x3().inverted() @ Vector(axis)
    return arm, joint, local_axis

def set_skin(obj, arm, weight_at):
    proximal = obj.vertex_groups.new(name='Proximal')
    distal = obj.vertex_groups.new(name='Distal')
    for vertex in obj.data.vertices:
        weight = weight_at(vertex.co.z * 1000)
        if weight < 1:
            proximal.add([vertex.index], 1 - weight, 'REPLACE')
        if weight > 0:
            distal.add([vertex.index], weight, 'REPLACE')
    modifier = obj.modifiers.new("Joint deformation", 'ARMATURE')
    modifier.object = arm
    modifier.use_deform_preserve_volume = True

def refine_muscle_surface(obj):
    # The input scan contains overlapping triangles and non-manifold seams.
    # A fresh voxel surface removes both before the skin weights are assigned.
    bpy.context.view_layer.objects.active = obj
    obj.modifiers.clear()
    spans = [max(v.co[axis] for v in obj.data.vertices) - min(v.co[axis] for v in obj.data.vertices)
             for axis in range(3)]
    voxel_size = max(.00065, min(.00175, min(spans) / 16))
    remesh = obj.modifiers.new("Continuous muscle surface", 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = voxel_size
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    assert obj.data.vertices, obj.name
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    remaining = set(bm.verts)
    components = []
    while remaining:
        stack = [remaining.pop()]
        group = []
        while stack:
            vertex = stack.pop()
            group.append(vertex)
            for edge in vertex.link_edges:
                neighbor = edge.other_vert(vertex)
                if neighbor in remaining:
                    remaining.remove(neighbor)
                    stack.append(neighbor)
        components.append(group)
    largest = max(map(len, components))
    fragments = [vertex for group in components if len(group) < largest * .025 for vertex in group]
    bmesh.ops.delete(bm, geom=fragments, context='VERTS')
    bm.to_mesh(obj.data)
    bm.free()

    smooth = obj.modifiers.new("Rounded muscle surface", 'SMOOTH')
    smooth.factor = .75
    smooth.iterations = 6
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    if len(obj.data.vertices) > 2200:
        reduce = obj.modifiers.new("Reduce mesh for offline playback", 'DECIMATE')
        reduce.ratio = 2200 / len(obj.data.vertices)
        bpy.ops.object.modifier_apply(modifier=reduce.name)
    for face in obj.data.polygons:
        face.use_smooth = True

def pose_scene(key, title, pivot, axis, travel, fixed, moving, patterns, angle):
    scene = scene_for(title)
    pivot_m = Vector(tuple(x / 1000 for x in pivot))
    arm, joint, local_axis = armature(pivot_m, axis)
    joint.rotation_mode = 'QUATERNION'
    for frame, degrees in ((1, 0), (25, travel), (49, 0)):
        joint.rotation_quaternion = Quaternion(local_axis, math.radians(degrees))
        joint.keyframe_insert(data_path='rotation_quaternion', frame=frame)

    entries = []
    for part in skeleton:
        if part["name"] in fixed + moving:
            obj, color = mesh_obj(part, '#e8d8bb', detailed=True, vertex_limit=1800)
            if part["name"] in moving:
                set_skin(obj, arm, lambda _: 1)
            entries.append((part, obj, color, 0, part["name"] in moving))

    muscular = [m for m in muscles if 'right ' in m["name"].lower() and any(k in m["name"].lower() for k in patterns)]
    assert len(muscular) >= 3
    for part in muscular:
        obj, color = mesh_obj(part, '#a74a45', detailed=True, vertex_limit=3600)
        refine_muscle_surface(obj)
        zmin = min(v[2] for v in part["v"])
        zmax = max(v[2] for v in part["v"])
        # Redistribute weights gradually across the tissue. The exact
        # origins, insertions and pulley paths are simplified for teaching.
        distal_weight = 0.95 if zmin < pivot[2] - 9 else 0.32
        def weight(z):
            amount = max(0, min(1, (zmax-z) / (zmax-zmin)))
            return distal_weight * amount**2 * (3 - 2*amount)
        set_skin(obj, arm, weight)
        polish = obj.modifiers.new("Smooth joint deformation", 'CORRECTIVE_SMOOTH')
        polish.factor = .35
        polish.iterations = 3
        entries.append((part, obj, color, 1, True))

    parts, tracks = [], []
    low, high = [math.inf]*3, [-math.inf]*3
    frame_numbers = list(range(1, 26, 2))
    for frame in frame_numbers:
        scene.frame_set(frame)
        for index, (part, obj, color, layer, animated) in enumerate(entries):
            if frame != 1 and not animated:
                continue
            v, normals, f = mesh_frame(obj)
            for point in v:
                for axis_index in range(3):
                    low[axis_index] = min(low[axis_index], point[axis_index] - 15)
                    high[axis_index] = max(high[axis_index], point[axis_index] + 15)
            if frame == 1:
                parts.append(dict(id=part["id"], name=part["name"], color=color, layer=layer, v=v, f=f))
                tracks.append([] if animated else None)
            if animated:
                assert len(v) == len(parts[index]["v"]), obj.name
                packed = bytearray()
                for point, normal in zip(v, normals):
                    offset = [round((axis_value - center) * 10) for axis_value, center in zip(point, pivot)]
                    packed.extend(struct.pack('<6h', *offset, *(round(max(-1, min(1, k))*32767) for k in normal)))
                tracks[index].append(base64.b64encode(packed).decode("ascii"))
    write(key, dict(parts=parts, tracks=tracks, origin=pivot, bounds=[low, high], frameCount=len(frame_numbers)))
    scene.frame_set(15)
    render(scene, key, [v for _, obj, _, _, _ in entries for v in mesh_frame(obj)[0]], angle)
    scene.frame_set(1)

def rebuild_studies(studies):
    sources = {}
    for study in studies:
        scene = scene_for(study["title"])
        allowed = set(study["names"] or [])
        hidden = set(study["hidden"])
        visible_points, hidden_objects = [], []
        for source in study["sources"]:
            if source not in sources:
                inputs = load(source)
                budget = 1750 if source.startswith("system-") else 3200
                objects = [mesh_obj(part, detailed=True, vertex_limit=max(budget, len(part["v"])))[0]
                           for part in inputs]
                bpy.context.view_layer.update()
                converted = []
                for part, obj in zip(inputs, objects):
                    vertices, _, faces = mesh_frame(obj)
                    converted.append({**part, "v": vertices, "f": faces})
                (full_atlas / (source + ".json")).write_text(
                    json.dumps(converted, separators=(",", ":")) + "\n")
                sources[source] = list(zip(converted, objects))
                for obj in objects:
                    scene.collection.objects.unlink(obj)
            for part, original in sources[source]:
                if allowed and part["name"] not in allowed:
                    continue
                obj = original.copy()
                scene.collection.objects.link(obj)
                if (part.get("id") in hidden or part["name"] in hidden
                        or study["id"] == "whole-body" and source == "system-integumentary"):
                    hidden_objects.append(obj)
                else:
                    visible_points.extend(part["v"])
        assert visible_points, study["id"]
        render(scene, study["id"], visible_points, (.23, -1, .13), hidden_objects, full_atlas)
        for obj in hidden_objects:
            obj.hide_set(True)
    for parts in sources.values():
        for _, obj in parts:
            bpy.data.objects.remove(obj, do_unlink=True)

def transform_in_metres(values):
    transform = Matrix(tuple(tuple(values[col * 4 + row] for col in range(4)) for row in range(4)))
    transform.translation *= .001
    return transform

def transform_in_millimetres(matrix):
    return [round(matrix[row][col] * (1000 if col == 3 and row < 3 else 1), 6)
            for col in range(4) for row in range(4)]

def rebuild_movements(recipes):
    for recipe in recipes:
        scene = scene_for("Motion · " + recipe["title"])
        controls = recipe["poses"]
        scene.frame_end = len(controls) if recipe["cycle"] else len(controls) * 2 - 1
        objects = [mesh_obj(part, detailed=True, vertex_limit=1100)[0] for part in recipe["parts"]]
        animated = [matrix is not None for matrix in controls[0]]
        for index in range(scene.frame_end):
            sample = min(index, scene.frame_end - 1 - index) if not recipe["cycle"] else index
            for obj, values in zip(objects, controls[sample]):
                if values is None:
                    continue
                obj.rotation_mode = 'QUATERNION'
                obj.matrix_world = transform_in_metres(values)
                for channel in ("location", "rotation_quaternion", "scale"):
                    obj.keyframe_insert(data_path=channel, frame=index + 1)
        baked = []
        for index in range(len(controls)):
            scene.frame_set(index + 1)
            baked.append([transform_in_millimetres(obj.matrix_world) if moves else None
                          for obj, moves in zip(objects, animated)])
        scene.frame_set(1)
        parts = []
        for part, obj in zip(recipe["parts"], objects):
            mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            mesh.calc_loop_triangles()
            parts.append({**part,
                          "v": [[round(c * 1000, 3) for c in vertex.co] for vertex in mesh.vertices],
                          "f": [tuple(face.vertices) for face in mesh.loop_triangles]})
        key = "motion-" + recipe["id"]
        (full_atlas / (key + ".json")).write_text(
            json.dumps({"parts": parts, "bounds": recipe["bounds"], "poses": baked},
                       separators=(",", ":")) + "\n")
        scene.frame_set(13 if recipe["id"] != "walking" else 7)
        render(scene, key, [v for obj in objects for v in mesh_frame(obj)[0]], (.4, -1, .2),
               destination=full_atlas)
        scene.frame_set(1)

skeleton = load('system-skeletal')
muscles = load('system-muscular')
if not args.refine_rigs_from:
    diagram('blender-heart', 'Heart cutaway', 'hra-heart', (.35, -1, .23),
            {'Heart left ventricle', 'Heart right ventricle'})
    diagram('blender-knee', 'Knee joint surfaces', 'hra-knee', (.62, -1, .13), {'Right femur'})
pose_scene('blender-elbow', 'Elbow flexion', [-214, -69, 1054], (1, 0, 0), -115,
           ['Right humerus'], ['Right radius', 'Right ulna'],
           ('biceps brachii', 'triceps brachii', 'right brachialis'), (-1, -.62, .21))
pose_scene('blender-shoulder', 'Shoulder abduction', [-162, -68, 1326], (0, 1, 0), 80,
           ['Right clavicle', 'Right scapula'], ['Right humerus', 'Right radius', 'Right ulna'],
           ('deltoid', 'supraspinatus', 'infraspinatus', 'subscapularis'), (.24, -1, .17))
pose_scene('blender-knee-flexion', 'Knee flexion', [-87, -75, 411], (1, 0, 0), 105,
           ['Right femur', 'Right patella'], ['Right tibia', 'Right fibula'],
           ('vastus', 'rectus femoris', 'biceps femoris', 'semitendinosus'), (-1, -.45, .2))
if args.recipes:
    full_atlas.mkdir(exist_ok=True)
    recipes = json.loads(args.recipes.read_text())
    rebuild_studies(recipes["staticScenes"])
    rebuild_movements(recipes["motions"])
print(f"Used {len(source_upgrades)} higher-detail BodyParts3D source meshes")
for scene in list(bpy.data.scenes):
    if not scene.objects:
        bpy.data.scenes.remove(scene)
bpy.context.window.scene = bpy.data.scenes['Elbow flexion']
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.color_type = 'MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
