"""Render Devlarion's copper ribbon with Blender or bpy 5.2.

Run "blender -b -P scripts/render-copper-turntable.py -- OUTPUT --save-scene"
or run this file with Python and bpy 5.2 installed. The output contains PNG
frames 1–240 and, with --save-scene, devlarion-copper-turntable.blend.
"""

import argparse
import math
from pathlib import Path
import sys
import time

import bpy
from mathutils import Vector

FRAMES = 240
FPS = 30
UV_MAP = 'Brush along the bend'
DEFAULT_SAMPLES = 40


def ribbon_point(angle):
    radius = 1.46 * (1 + 0.038 * math.cos(2 * angle - 0.9) + 0.038 * math.sin(3 * angle + 0.65))
    return Vector((
        radius * (math.cos(angle) + 0.13 * math.sin(angle)),
        0.15 * math.sin(2 * angle - 0.65) + 0.065 * math.cos(angle + 0.4),
        1.025 * radius * math.sin(angle),
    ))


def bevel_profile(width, thickness):
    """Trace the four rounded corners and sample the two broad faces."""
    half_width = width / 2
    half_thickness = thickness / 2
    bevel = thickness * 0.41
    edge = half_width - bevel
    shoulder = half_thickness - bevel
    corners = ((edge, shoulder), (-edge, shoulder), (-edge, -shoulder), (edge, -shoulder))
    points = []
    for corner, (x, y) in enumerate(corners):
        for step in range(6):
            angle = (corner + step / 5) * math.pi / 2
            points.append((x + bevel * math.cos(angle), y + bevel * math.sin(angle)))
        if corner in (0, 2):
            sign = 1 if corner == 0 else -1
            for step in range(1, 13):
                points.append((sign * edge * (1 - 2 * step / 13), sign * half_thickness))
    return points


def make_ribbon(material):
    segments = 384
    vertices, uv_coordinates, faces = [], [], []
    for segment in range(segments):
        angle = math.tau * segment / segments
        center = ribbon_point(angle)
        tangent = (ribbon_point(angle + 0.0001) - ribbon_point(angle - 0.0001)).normalized()
        depth = Vector((0, 1, 0))
        depth = (depth - tangent * depth.dot(tangent)).normalized()
        radial = depth.cross(tangent).normalized()
        twist = 0.39 * math.sin(angle + 0.5) + 0.18 * math.cos(2 * angle - 0.3) + 0.21
        across = depth * math.cos(twist) + radial * math.sin(twist)
        normal = across.cross(tangent).normalized()
        width = 1.17 * (1 + 0.095 * math.cos(angle + 1.15) - 0.045 * math.cos(2 * angle + 0.45))
        profile = bevel_profile(width, 0.022)
        for lateral, level in profile:
            crown = 0.013 * (1 - (2 * lateral / width) ** 2)
            vertices.append(center + across * lateral + normal * (level + crown))
            uv_coordinates.append((segment / segments, lateral / width + 0.5))

    profile_size = len(profile)
    for segment in range(segments):
        start = segment * profile_size
        next_start = ((segment + 1) % segments) * profile_size
        for point in range(profile_size):
            next_point = (point + 1) % profile_size
            faces.append((start + point, next_start + point, next_start + next_point, start + next_point))

    mesh = bpy.data.meshes.new('Continuous bent strip with rolled edges')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uv_layer = mesh.uv_layers.new(name=UV_MAP)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        wraps = polygon.index // profile_size == segments - 1
        for loop_index in polygon.loop_indices:
            vertex_index = mesh.loops[loop_index].vertex_index
            u, v = uv_coordinates[vertex_index]
            uv_layer.data[loop_index].uv = (1 if wraps and vertex_index < profile_size else u, v)

    ribbon = bpy.data.objects.new('Brushed copper ribbon', mesh)
    bpy.context.collection.objects.link(ribbon)
    ribbon.data.materials.append(material)
    ribbon.location.z = -min(vertex.z for vertex in vertices) + 0.004
    return ribbon


def make_copper_material():
    material = bpy.data.materials.new('Brushed copper')
    material.diffuse_color = (0.66, 0.27, 0.15, 1)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    link = material.node_tree.links.new
    surface = nodes.get('Principled BSDF')
    surface.inputs['Metallic'].default_value = 0.985
    surface.inputs['Anisotropic'].default_value = 0.45

    coordinates = nodes.new('ShaderNodeTexCoord')
    tangent = nodes.new('ShaderNodeTangent')
    tangent.direction_type = 'UV_MAP'
    tangent.uv_map = UV_MAP
    link(tangent.outputs[0], surface.inputs['Tangent'])

    patina = nodes.new('ShaderNodeTexNoise')
    patina.inputs['Scale'].default_value = 4.8
    patina.inputs['Detail'].default_value = 3.0
    link(coordinates.outputs['Object'], patina.inputs['Vector'])

    colors = nodes.new('ShaderNodeValToRGB')
    colors.color_ramp.elements[0].color = (0.565, 0.217, 0.108, 1)
    colors.color_ramp.elements[1].color = (0.76, 0.35, 0.187, 1)
    link(patina.outputs['Fac'], colors.inputs[0])
    link(colors.outputs['Color'], surface.inputs['Base Color'])

    # Wrap the brush texture around the loop to avoid a visible seam.
    uv_axes = nodes.new('ShaderNodeSeparateXYZ')
    link(coordinates.outputs['UV'], uv_axes.inputs[0])
    angle = nodes.new('ShaderNodeMath')
    angle.operation = 'MULTIPLY'
    angle.inputs[1].default_value = math.tau
    link(uv_axes.outputs['X'], angle.inputs[0])
    wrapped_uv = nodes.new('ShaderNodeCombineXYZ')
    for axis, operation in [('X', 'COSINE'), ('Y', 'SINE')]:
        wave = nodes.new('ShaderNodeMath')
        wave.operation = operation
        link(angle.outputs[0], wave.inputs[0])
        link(wave.outputs[0], wrapped_uv.inputs[axis])
    link(uv_axes.outputs['Y'], wrapped_uv.inputs['Z'])

    brush_scale = nodes.new('ShaderNodeVectorMath')
    brush_scale.operation = 'MULTIPLY'
    brush_scale.inputs[1].default_value = (8.9, 8.9, 315)
    link(wrapped_uv.outputs[0], brush_scale.inputs[0])
    brush = nodes.new('ShaderNodeTexNoise')
    brush.inputs['Scale'].default_value = 1
    brush.inputs['Detail'].default_value = 2.2
    brush.inputs['Roughness'].default_value = 0.58
    link(brush_scale.outputs[0], brush.inputs['Vector'])

    roughness = nodes.new('ShaderNodeMapRange')
    roughness.inputs['To Min'].default_value = 0.225
    roughness.inputs['To Max'].default_value = 0.42
    link(brush.outputs['Fac'], roughness.inputs[0])
    link(roughness.outputs[0], surface.inputs['Roughness'])

    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.11
    bump.inputs['Distance'].default_value = 0.0013
    link(brush.outputs['Fac'], bump.inputs['Height'])
    link(bump.outputs[0], surface.inputs['Normal'])
    return material


def make_cyclorama_material():
    material = bpy.data.materials.new('Graphite with a soft reflection')
    material.use_nodes = True
    nodes = material.node_tree.nodes
    link = material.node_tree.links.new
    surface = nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value = (0.012, 0.020, 0.032, 1)
    surface.inputs['Metallic'].default_value = 0.48
    surface.inputs['Specular IOR Level'].default_value = 0.31

    texture_coordinates = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 8.5
    noise.inputs['Detail'].default_value = 3
    link(texture_coordinates.outputs['Object'], noise.inputs['Vector'])
    roughness = nodes.new('ShaderNodeMapRange')
    roughness.inputs['To Min'].default_value = 0.255
    roughness.inputs['To Max'].default_value = 0.355
    link(noise.outputs['Fac'], roughness.inputs[0])

    geometry = nodes.new('ShaderNodeNewGeometry')
    position = nodes.new('ShaderNodeSeparateXYZ')
    link(geometry.outputs['Position'], position.inputs[0])
    depth = nodes.new('ShaderNodeMapRange')
    depth.inputs['From Min'].default_value = 0.85
    depth.inputs['From Max'].default_value = 4.2
    link(position.outputs['Y'], depth.inputs[0])

    background_roughness = nodes.new('ShaderNodeMixRGB')
    background_roughness.inputs[2].default_value = (0.85, 0.85, 0.85, 1)
    link(depth.outputs[0], background_roughness.inputs[0])
    link(roughness.outputs[0], background_roughness.inputs[1])
    link(background_roughness.outputs[0], surface.inputs['Roughness'])

    metallic = nodes.new('ShaderNodeMath')
    metallic.operation = 'MULTIPLY_ADD'
    metallic.inputs[1].default_value = -0.46
    metallic.inputs[2].default_value = 0.48
    link(depth.outputs[0], metallic.inputs[0])
    link(metallic.outputs[0], surface.inputs['Metallic'])

    specular = nodes.new('ShaderNodeMath')
    specular.operation = 'MULTIPLY_ADD'
    specular.inputs[1].default_value = -0.26
    specular.inputs[2].default_value = 0.31
    link(depth.outputs[0], specular.inputs[0])
    link(specular.outputs[0], surface.inputs['Specular IOR Level'])

    haze = nodes.new('ShaderNodeTexNoise')
    haze.inputs['Scale'].default_value = 0.69
    haze.inputs['Detail'].default_value = 2.5
    link(geometry.outputs['Position'], haze.inputs['Vector'])
    haze_colors = nodes.new('ShaderNodeValToRGB')
    haze_colors.color_ramp.elements[0].color = (0.004, 0.008, 0.013, 1)
    haze_colors.color_ramp.elements[1].color = (0.012, 0.020, 0.032, 1)
    link(haze.outputs['Fac'], haze_colors.inputs[0])
    link(haze_colors.outputs[0], surface.inputs['Emission Color'])
    link(depth.outputs[0], surface.inputs['Emission Strength'])
    return material


def make_cyclorama():
    curve = [(-32, 0), (2.6, 0)]
    for step in range(1, 33):
        angle = math.pi * 0.5 * step / 32
        curve.append((2.6 + 3.1 * math.sin(angle), 3.1 * (1 - math.cos(angle))))
    curve.append((5.7, 30))
    vertices = [(x, y, z) for y, z in curve for x in (-40, 40)]
    faces = [(i, i + 1, i + 3, i + 2) for i in range(0, len(vertices) - 2, 2)]
    mesh = bpy.data.meshes.new('Seamless studio sweep')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()

    cyclorama = bpy.data.objects.new('Midnight slate studio', mesh)
    bpy.context.collection.objects.link(cyclorama)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    cyclorama.data.materials.append(make_cyclorama_material())
    return cyclorama


def aim_at(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def add_camera(scene):
    camera_data = bpy.data.cameras.new('Studio 49 mm')
    camera = bpy.data.objects.new('Fixed camera', camera_data)
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    camera.location = (0, -9.6, 2.57)
    aim_at(camera, (0, 0, 1.56))
    camera_data.lens = 49
    camera_data.shift_x = -0.174
    camera_data.clip_end = 160


def add_area_light(name, location, target, color, power, width, height):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy = power
    data.color = color
    data.shape = 'RECTANGLE'
    data.size = width
    data.size_y = height
    lamp = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(lamp)
    lamp.location = location
    aim_at(lamp, target)
    return lamp


def light_studio(scene, ribbon, cyclorama):
    world = bpy.data.worlds.new('Navy studio fill')
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get('Background')
    background.inputs['Color'].default_value = (0.16, 0.205, 0.28, 1)
    background.inputs['Strength'].default_value = 0.25

    softboxes = (
        add_area_light('Silk key', (-4.4, -3.65, 5.25), (0, 0, 1.55), (1, 0.88, 0.79), 465, 3.8, 4.6),
        add_area_light('Vertical strip', (-3.9, 1.1, 2.85), (0, 0, 1.45), (1, 0.87, 0.79), 230, 0.85, 4.9),
        add_area_light('Cool rim', (3.8, 2.2, 3.7), (0, 0, 1.55), (0.78, 0.87, 1), 480, 1.6, 4.25),
        add_area_light('Ceiling silk', (0.35, 0.2, 6.6), (0, 0, 1.5), (1, 0.94, 0.87), 260, 3.6, 1.7),
        add_area_light('Front bounce', (3.35, -4.7, 2.0), (0, 0, 1.40), (0.91, 0.95, 1), 105, 2.5, 2.7),
    )
    ribbon_receivers = bpy.data.collections.new('Softboxes flagged off the background')
    scene.collection.children.link(ribbon_receivers)
    ribbon_receivers.objects.link(ribbon)
    floor_receivers = bpy.data.collections.new('Cyclorama lighting')
    scene.collection.children.link(floor_receivers)
    floor_receivers.objects.link(cyclorama)
    for lamp in softboxes:
        lamp.light_linking.receiver_collection = ribbon_receivers

    floor_lights = (
        add_area_light('Floor bounce', (-2.2, -4.1, 5.9), (0, 0, 0.1), (0.81, 0.88, 1), 390, 4.7, 4),
        add_area_light('Sweep wash', (2.4, 0.8, 4.6), (1, 5.3, 1.5), (0.65, 0.77, 1), 100, 4, 3.8),
    )
    for lamp in floor_lights:
        lamp.light_linking.receiver_collection = floor_receivers
        lamp.data.specular_factor = 0


def animate_ribbon(scene, ribbon):
    start_angle = math.radians(27)
    scene.frame_start = 1
    scene.frame_end = FRAMES
    scene.render.fps = FPS
    # The final keyframe closes the loop without rendering a duplicate pose.
    for frame, angle in ((1, start_angle), (FRAMES + 1, start_angle + math.tau)):
        ribbon.rotation_euler[2] = angle
        ribbon.keyframe_insert(data_path='rotation_euler', index=2, frame=frame)

    action = ribbon.animation_data.action
    for layer in action.layers:
        for strip in layer.strips:
            for channel_bag in strip.channelbags:
                for curve in channel_bag.fcurves:
                    curve.extrapolation = 'LINEAR'
                    for key in curve.keyframe_points:
                        key.interpolation = 'LINEAR'
    scene.frame_set(1)


def configure_render(scene):
    scene.render.engine = 'CYCLES'
    preferences = bpy.context.preferences.addons['cycles'].preferences
    try:
        preferences.compute_device_type = 'METAL'
        preferences.refresh_devices()
        for device in preferences.devices:
            device.use = device.type == 'METAL'
        if any(device.use for device in preferences.devices):
            scene.cycles.device = 'GPU'
    except TypeError:
        pass  # Leave Cycles on the CPU where Metal is unavailable.

    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.32
    scene.cycles.samples = DEFAULT_SAMPLES
    scene.cycles.use_denoising = True
    scene.cycles.use_animated_seed = False
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.028
    scene.cycles.adaptive_min_samples = 8
    scene.cycles.max_bounces = 5
    scene.cycles.glossy_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.transparent_max_bounces = 2

    scene.render.use_persistent_data = True
    scene.render.resolution_x = 1536
    scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = -0.25

    image_settings = scene.render.image_settings
    image_settings.file_format = 'PNG'
    image_settings.color_mode = 'RGB'
    image_settings.color_depth = '16'
    image_settings.compression = 18


def configure_viewport(ribbon):
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                viewport = area.spaces.active
                viewport.region_3d.view_perspective = 'CAMERA'
                viewport.shading.color_type = 'MATERIAL'
    bpy.context.view_layer.objects.active = ribbon
    ribbon.select_set(True)


def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    ribbon = make_ribbon(make_copper_material())
    cyclorama = make_cyclorama()
    animate_ribbon(scene, ribbon)
    add_camera(scene)
    light_studio(scene, ribbon, cyclorama)
    configure_render(scene)
    configure_viewport(ribbon)
    return scene


def render_frames(scene, destination, frames):
    for frame in frames:
        scene.frame_set(frame)
        scene.render.filepath = str(destination / f'copper-{frame:04d}.png')
        started = time.monotonic()
        bpy.ops.render.render(write_still=True)
        print(f'Frame {frame:03} in {time.monotonic() - started:.2f} s', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--frames', type=int, nargs='+')
    parser.add_argument('--percentage', type=int, default=100)
    parser.add_argument('--samples', type=int, default=DEFAULT_SAMPLES)
    parser.add_argument('--save-scene', action='store_true')
    script_args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    args = parser.parse_args(script_args)
    destination = args.output.resolve()
    destination.mkdir(parents=True, exist_ok=True)

    scene = studio()
    scene.cycles.samples = args.samples
    scene.render.resolution_percentage = args.percentage
    if args.save_scene:
        scene.render.filepath = '//frames/copper-'
        bpy.ops.wm.save_as_mainfile(filepath=str(destination / 'devlarion-copper-turntable.blend'), compress=True)
    render_frames(scene, destination, args.frames or range(1, FRAMES + 1))


if __name__ == '__main__':
    main()
