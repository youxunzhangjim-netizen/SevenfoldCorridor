"""Curved granite courses, a recessed water surface and the inn's hinoki windlass."""
from math import cos, pi, sin

import bmesh
import bpy


def material(name, color, grain, roughness, bump, tint):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    links = m.node_tree.links
    surface = nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Roughness"].default_value = roughness
    tex = nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = grain
    tex.inputs["Detail"].default_value = 2.5
    color_ramp = nodes.new("ShaderNodeValToRGB")
    for el, pos, tone in zip(
        color_ramp.color_ramp.elements, (.24, .8), (1 - tint, 1 + tint)
    ):
        el.position = pos
        el.color = (*(min(1.0, v * tone) for v in color), 1)
    links.new(tex.outputs["Fac"], color_ramp.inputs["Fac"])
    links.new(color_ramp.outputs["Color"], surface.inputs["Base Color"])
    relief = nodes.new("ShaderNodeBump")
    relief.inputs["Strength"].default_value = bump
    relief.inputs["Distance"].default_value = .027
    links.new(tex.outputs["Fac"], relief.inputs["Height"])
    links.new(relief.outputs["Normal"], surface.inputs["Normal"])
    return m


def arc(name, start, end, steps, profile, material, closed=False, irregularity=0):
    """Sweep the masonry cross-section around an arc and close the stone ends."""
    count = steps if closed else steps + 1
    verts = []
    for i in range(count):
        angle = start + (end - start) * i / steps
        variation = irregularity * (sin(3 * angle) + .45 * cos(7 * angle))
        for radius, height in profile:
            r = radius + variation
            verts.append((r * cos(angle), r * sin(angle), height))
    stride = len(profile)
    faces = []
    for i in range(steps):
        j = (i + 1) % count
        for point in range(stride):
            next_point = (point + 1) % stride
            faces.append(
                (i * stride + point, j * stride + point,
                 j * stride + next_point, i * stride + next_point)
            )
    if not closed:
        faces.extend((tuple(reversed(range(stride))), tuple(range(len(verts) - stride, len(verts)))))

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    editable = bmesh.new()
    editable.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(editable, faces=list(editable.faces))
    editable.to_mesh(mesh)
    editable.free()
    for index, polygon in enumerate(mesh.polygons):
        polygon.use_smooth = index < steps * stride
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj


def course(name, blocks, subdivisions, shift, profile, palette):
    for i in range(blocks):
        angle = 2 * pi * (i + shift) / blocks
        next_angle = 2 * pi * (i + shift + 1) / blocks
        joint = .009 + .002 * (i % 3)
        arc(f"{name} {i + 1:02}", angle + joint, next_angle - joint,
            subdivisions, profile, palette[(i * 5 + int(shift * 3)) % len(palette)],
            irregularity=.004)


def water_disk(material):
    name = "Water beneath the coping"
    count = 128
    verts = [
        (.503 * cos(2*pi*i/count), .503 * sin(2*pi*i/count), .06)
        for i in range(count)
    ]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], [tuple(range(count))])
    mesh.update()
    mesh.materials.append(material)
    surface = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(surface)


def make_well(cube, cyl):
    stones = [
        material("Granite · warm pale", (.225, .225, .195), 18, .82, .19, .20),
        material("Granite · grey", (.192, .203, .184), 16, .85, .23, .18),
        material("Granite · lichen tint", (.184, .20, .166), 19, .87, .25, .20),
        material("Granite · ochre stain", (.22, .207, .172), 16, .83, .2, .20),
    ]
    mortar = material("Recessed grey lime mortar", (.121, .128, .113), 22, .97, .17, .15)
    timber = material("Weathered hinoki", (.235, .126, .05), 14, .60, .14, .17)
    endgrain = material("Hinoki end grain", (.177, .098, .049), 22, .63, .13, .24)
    rope = material("Hemp rope", (.45, .361, .194), 34, .79, .12, .12)
    water = material("Recessed green water", (.025, .070, .060), 7, .33, .08, .16)

    arc("Inner well and recessed mortar bed", 0, 2*pi, 56, [
        (.661, -.17), (.672, -.146), (.666, .241), (.523, .241),
        (.497, .205), (.495, -.176),
    ], mortar, closed=True)
    course("Lower masonry", 11, 6, .1, [
        (.650, -.166), (.690, -.151), (.701, -.065),
        (.682, -.049), (.651, -.054), (.643, -.152),
    ], stones)
    course("Upper masonry", 11, 7, .56, [
        (.652, -.049), (.690, -.037), (.703, .074),
        (.687, .094), (.651, .092), (.644, -.027),
    ], stones)
    course("Dressed circular coping", 12, 9, .21, [
        (.662, .093), (.701, .107), (.708, .207), (.689, .236),
        (.527, .245), (.507, .221), (.508, .118), (.531, .098),
    ], stones)
    water_disk(water)

    for index, x in enumerate((-.715, .715)):
        cube(f"Hinoki foot {index + 1}", (x, .015, -.113), (.181, .204, .11), endgrain, .013)
        cube(f"Hinoki upright {index + 1}", (x, .01, .424), (.126, .16, 1.04), timber, .014)
        cube(f"Timber tenon {index + 1}", (x, -.079, .848), (.064, .012, .047), endgrain, .003)
    cube("Splayed hinoki crossbeam", (0, .01, .969), (1.644, .169, .11), timber, .024)
    axle = cyl("Wooden windlass", (0, -.003, .827), .043, 1.504, endgrain, 24)
    axle.rotation_euler[1] = pi / 2
    wrap = cyl("Rope wound around windlass", (.027, -.003, .827), .048, .099, rope, 24)
    wrap.rotation_euler[1] = pi / 2
    cyl("Hemp rope falling into the well", (.018, -.042, .492), .0125, .655, rope, 12)
    cube("Hand crank", (.8, -.006, .781), (.066, .041, .173), endgrain, .01)
