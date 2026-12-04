"""Bake the DevLarion Blender ribbon into a single WebGL asset pack.

Requires NumPy and Pillow in the calling Python environment and Blender 5.2
(either an executable or a separate Python environment with bpy installed).

Example:
  python scripts/bake-copper-scene.py --blender /path/to/blender \
    --scene /path/to/copper.blend --masters /path/to/png-frames \
    --output /path/to/copper-scene.bin

Use the 240-frame output of render-copper-turntable.py. An optional frame
241 supplies the closing view; otherwise the first pose closes the turn.
"""
import argparse
import gzip
import io
import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile

WIDTH, HEIGHT = (960, 640)
RING_SEGMENTS = 384
PROFILE_POINTS = 48
SOURCE_FRAMES = list(range(1, 241, 4)) + [241]
COLOR_SIZE = (448, 448)
REFLECTION_SIZE = (192, 48)
REFLECTION_RECT = (320, 495, 960, 640)


def export_blender(scene_path, output):
    import bpy

    bpy.ops.wm.open_mainfile(filepath=str(scene_path))
    scene = bpy.context.scene
    scene.frame_set(1)
    ribbon = scene.objects['Brushed copper ribbon']
    camera = scene.camera
    if len(ribbon.data.vertices) != RING_SEGMENTS * PROFILE_POINTS:
        raise ValueError('Expected the original DevLarion ribbon mesh')
    matrix = camera.calc_matrix_camera(
        bpy.context.evaluated_depsgraph_get(), x=WIDTH, y=HEIGHT, scale_x=1, scale_y=1
    ) @ camera.matrix_world.inverted()
    points = bytearray()
    for vertex in ribbon.data.vertices:
        points.extend(struct.pack('<ffffff', *vertex.co, *vertex.normal))
    (output / 'points.dat').write_bytes(points)
    config = {
        'viewProjection': [matrix[row][column] for column in range(4) for row in range(4)],
        'lift': ribbon.location.z, 'clip': [camera.data.clip_start, camera.data.clip_end],
        'width': WIDTH, 'height': HEIGHT, 'frames': SOURCE_FRAMES,
    }
    (output / 'scene.json').write_text(json.dumps(config), encoding='utf8')
    ribbon.hide_render = True
    scene.render.resolution_x = WIDTH
    scene.render.resolution_y = HEIGHT
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = str(output / 'background.png')
    bpy.ops.render.render(write_still=True)


def encode_pack(masters, exported, output):
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter

    scene = json.loads((exported / 'scene.json').read_text(encoding='utf8'))
    full = np.fromfile(exported / 'points.dat', '<f4').reshape((RING_SEGMENTS, PROFILE_POINTS, 6))
    segments = RING_SEGMENTS // 2
    vertices = full[::2, :, :].reshape((-1, 6))
    quantized = np.round(vertices[:, :3] * 8192).astype(np.int32)
    position_deltas = np.diff(quantized, axis=0, prepend=np.zeros((1, 3), dtype=np.int32))
    normals = np.round(vertices[:, 3:] * 127).astype(np.int8)
    rings = np.arange(len(vertices), dtype=np.int32).reshape((segments, PROFILE_POINTS))
    other_ring = np.roll(rings, -1, axis=0)
    other_profile = np.roll(rings, -1, axis=1)
    corner = np.roll(other_ring, -1, axis=1)
    indices = np.stack((rings, other_ring, corner, rings, corner, other_profile), axis=-1).ravel()
    index_deltas = np.diff(indices, prepend=0)
    for deltas in [position_deltas, index_deltas]:
        if np.max(np.abs(deltas)) >= 32768:
            raise ValueError('Ribbon position exceeds delta storage')
    geometry = gzip.compress(
        struct.pack('<II', len(vertices), len(indices)) + position_deltas.astype('<i2').tobytes() +
        normals.tobytes() + index_deltas.astype('<i2').tobytes(), compresslevel=9, mtime=0,
    )
    projection = np.array(scene['viewProjection']).reshape((4, 4)).T
    positions = vertices[:, :3]
    triangles = indices.reshape((-1, 3))
    plate = Image.open(exported / 'background.png').convert('RGB')

    def webp(image, quality):
        data = io.BytesIO()
        image.save(data, format='WEBP', quality=quality, method=4)
        return data.getvalue()

    def projected_points(frame):
        angle = np.deg2rad(27 + (frame - 1) * 1.5)
        c, s = np.cos(angle), np.sin(angle)
        world = np.c_[
            c * positions[:, 0] - s * positions[:, 1],
            s * positions[:, 0] + c * positions[:, 1],
            positions[:, 2] + scene['lift'], np.ones(len(positions)),
        ]
        screen = world @ projection.T
        return np.c_[
            (.5 + .5 * screen[:, 0] / screen[:, 3]) * WIDTH,
            (.5 - .5 * screen[:, 1] / screen[:, 3]) * HEIGHT,
        ]

    def crop_fraction(rect):
        left, top, right, bottom = rect
        return [left / WIDTH, top / HEIGHT, (right - left) / WIDTH, (bottom - top) / HEIGHT]

    scene.update({
        'vertices': len(vertices), 'triangles': len(indices) // 3, 'crops': [],
        'colorSize': COLOR_SIZE, 'reflectionSize': REFLECTION_SIZE,
        'reflectionRect': crop_fraction(REFLECTION_RECT),
    })
    layers = [('mesh', geometry), ('background.webp', webp(plate, 90))]
    plate_crop = plate.crop(REFLECTION_RECT)

    for frame in SOURCE_FRAMES:
        path = masters / f'copper-{frame:04d}.png'
        if frame == 241 and not path.exists():
            path = masters / 'copper-0001.png'
        with Image.open(path) as master:
            image = master.convert('RGB').resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
        points = projected_points(frame)
        left, top = np.maximum([0, 0], np.floor(np.min(points, axis=0)).astype(int) - 9)
        right, bottom = np.minimum([WIDTH, HEIGHT], np.ceil(np.max(points, axis=0)).astype(int) + 9)
        crop = (int(left), int(top), int(right), int(bottom))
        scene['crops'].append(crop_fraction(crop))
        color = image.crop(crop).resize(COLOR_SIZE, Image.Resampling.LANCZOS)
        layers.append((f'pose-{frame:03d}.webp', webp(color, 90)))

        # Dilate the mesh footprint to exclude motion-blurred metal edges from the floor plate.
        mask = Image.new('L', (WIDTH, HEIGHT))
        draw = ImageDraw.Draw(mask)
        for triangle in points[triangles]:
            if np.max(triangle[:, 1]) >= REFLECTION_RECT[1] - 8:
                draw.polygon([tuple(point) for point in triangle], fill=255)
        floor = Image.composite(plate_crop, image.crop(REFLECTION_RECT), mask.filter(ImageFilter.MaxFilter(13)).crop(REFLECTION_RECT))
        floor = floor.resize(REFLECTION_SIZE, Image.Resampling.LANCZOS)
        layers.append((f'floor-{frame:03d}.webp', webp(floor, 86)))

    manifest = {'scene': scene, 'files': {}}
    offset = 0
    for name, data in layers:
        manifest['files'][name] = [offset, len(data)]
        offset += len(data)
    descriptor = json.dumps(manifest, separators=(',', ':')).encode()
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('wb') as stream:
        stream.write(struct.pack('<I', len(descriptor)))
        stream.write(descriptor)
        for _, data in layers:
            stream.write(data)
    print(f'{output} ({output.stat().st_size:,} bytes)')


def main(argv):
    if argv and argv[0] == 'export-blender':
        export_blender(Path(argv[1]), Path(argv[2]))
        return
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--scene', required=True, type=Path)
    parser.add_argument('--masters', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    engine = parser.add_mutually_exclusive_group()
    engine.add_argument('--blender', type=Path)
    engine.add_argument('--bpy-python', type=Path)
    args = parser.parse_args(argv)
    script = Path(__file__).resolve()
    if args.bpy_python:
        command = [str(args.bpy_python.absolute()), str(script)]
    elif blender := args.blender or shutil.which('blender'):
        command = [str(Path(blender).resolve()), '-b', '--python-exit-code', '1', '--python', str(script), '--']
    else:
        parser.error('Provide --blender or --bpy-python')
    with tempfile.TemporaryDirectory(prefix='copper-scene-') as scratch:
        subprocess.run([*command, 'export-blender', str(args.scene.resolve()), scratch], check=True)
        encode_pack(args.masters.resolve(), Path(scratch), args.output.resolve())


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    main(args)
