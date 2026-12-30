#!/usr/bin/env python3
"""Build a box model (.glb) from six flat images. Needs Pillow, not Blender.

    pip install pillow
    python scripts/build_cereal_box.py <art folder> public/models/cereal_box_<name>.glb

The folder holds front, back, left, right, top and bottom as .png, .jpg or .webp. Draw
each one upright, as you see it facing that side of the box. "left" and "right" are the
viewer's, facing the front. Top and bottom read from the front.

Run with --sizes to print the size to draw each image at. For another shape, such as a
carton, pass --size WIDTH HEIGHT DEPTH. The default matches the Dayger and Kaylin boxes,
so the same modelScale (0.18) and modelRotation ([0, 0, 0]) work in aisles.js.
"""
import argparse
import io
import json
import struct
import sys
from pathlib import Path

from PIL import Image

ATLAS = 2048  # px, the largest texture the site allows
BLEED = 8  # px of edge color around each face, so seams don't show
MAX_KB = 500
EXTENSIONS = ('.png', '.jpg', '.jpeg', '.webp')


def layout(w, h, d):
    """Where each face goes in the atlas: {name: (x, y, width, height)} in px."""
    scale = min((ATLAS - 8 * BLEED) / (2 * (w + d)), (ATLAS - 6 * BLEED) / (h + 2 * d))
    pw, ph, pd = (int(side * scale) for side in (w, h, d))
    pad = 2 * BLEED
    middle = BLEED + pd + pad
    back, left = BLEED + pd + pad, BLEED + pd + pad + pw + pad
    front = left + pd + pad
    return {
        'right': (BLEED, middle, pd, ph),
        'back': (back, middle, pw, ph),
        'left': (left, middle, pd, ph),
        'front': (front, middle, pw, ph),
        'top': (back, BLEED, pw, pd),
        'bottom': (front, middle + ph + pad, pw, pd),
    }


def corners(w, h, d):
    """Each face's normal and its corners: top left, bottom left, bottom right, top right."""
    x, y, z = w / 2, h / 2, d / 2
    return {
        'front': ((0, 0, 1), [(-x, y, z), (-x, -y, z), (x, -y, z), (x, y, z)]),
        'back': ((0, 0, -1), [(x, y, -z), (x, -y, -z), (-x, -y, -z), (-x, y, -z)]),
        'right': ((1, 0, 0), [(x, y, z), (x, -y, z), (x, -y, -z), (x, y, -z)]),
        'left': ((-1, 0, 0), [(-x, y, -z), (-x, -y, -z), (-x, -y, z), (-x, y, z)]),
        'top': ((0, 1, 0), [(-x, y, -z), (-x, y, z), (x, y, z), (x, y, -z)]),
        'bottom': ((0, -1, 0), [(-x, -y, z), (-x, -y, -z), (x, -y, -z), (x, -y, z)]),
    }


def load_face(folder, name, width, height):
    path = next((p for e in EXTENSIONS if (p := folder / f'{name}{e}').exists()), None)
    if path is None:
        sys.exit(f'Missing {name} image in {folder}. Every side needs art, because boxes turn.')
    image = Image.open(path)
    if image.convert('RGBA').getextrema()[3][0] < 255:
        sys.exit(f'{path.name} has transparent areas. Fill the background.')
    if abs((image.width / image.height) / (width / height) - 1) > 0.02:
        sys.exit(f'{path.name} is {image.width}x{image.height}, which would stretch. '
                 f'Use the proportions {width}x{height}.')
    if image.width < width * 0.98:
        print(f'Warning: {path.name} is smaller than {width}x{height} and will look soft.')
    return image.convert('RGB').resize((width, height), Image.Resampling.LANCZOS)


def build_atlas(folder, rects):
    atlas = Image.new('RGB', (ATLAS, ATLAS))
    for name, (x, y, w, h) in rects.items():
        face = load_face(folder, name, w, h)
        # Repeat the outermost pixels into the bleed.
        right, bottom = w + BLEED, h + BLEED
        padded = Image.new('RGB', (w + 2 * BLEED, h + 2 * BLEED))
        padded.paste(face.crop((0, 0, w, 1)).resize((w, BLEED)), (BLEED, 0))
        padded.paste(face.crop((0, h - 1, w, h)).resize((w, BLEED)), (BLEED, bottom))
        padded.paste(face, (BLEED, BLEED))
        tall = h + 2 * BLEED
        padded.paste(padded.crop((BLEED, 0, BLEED + 1, tall)).resize((BLEED, tall)), (0, 0))
        padded.paste(padded.crop((right - 1, 0, right, tall)).resize((BLEED, tall)), (right, 0))
        atlas.paste(padded, (x - BLEED, y - BLEED))
    data = io.BytesIO()
    atlas.save(data, 'WEBP', quality=90, method=6)
    return data.getvalue()


def build_glb(size, rects, texture):
    positions, normals, uvs, indices = [], [], [], []
    for name, (normal, points) in corners(*size).items():
        x, y, w, h = rects[name]
        start = len(positions)
        positions += points
        normals += [normal] * 4
        uvs += [(u / ATLAS, v / ATLAS) for u, v in ((x, y), (x, y + h), (x + w, y + h), (x + w, y))]
        indices += [start + i for i in (0, 1, 2, 0, 2, 3)]

    def floats(rows):
        return b''.join(struct.pack(f'<{len(row)}f', *row) for row in rows)

    chunks = [floats(positions), floats(normals), floats(uvs),
              struct.pack(f'<{len(indices)}H', *indices), texture]
    binary, views = b'', []
    for chunk, target in zip(chunks, (34962, 34962, 34962, 34963, None)):  # vertices, then indices
        view = {'buffer': 0, 'byteOffset': len(binary), 'byteLength': len(chunk)}
        views.append(view | {'target': target} if target else view)
        binary += chunk + b'\0' * (-len(chunk) % 4)

    half = [side / 2 for side in size]
    count = len(positions)
    gltf = {
        'asset': {'version': '2.0', 'generator': 'build_cereal_box.py'},
        'extensionsUsed': ['EXT_texture_webp'],
        'extensionsRequired': ['EXT_texture_webp'],
        'scene': 0,
        'scenes': [{'nodes': [0]}],
        'nodes': [{'name': 'CerealBox', 'mesh': 0}],
        'meshes': [{'name': 'Box', 'primitives': [{
            'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
        'materials': [{'name': 'BoxAtlas', 'pbrMetallicRoughness': {
            'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.82}}],
        'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}],
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
        'images': [{'name': 'atlas', 'mimeType': 'image/webp', 'bufferView': 4}],
        'accessors': [
            {'bufferView': 0, 'componentType': 5126, 'count': count, 'type': 'VEC3',
             'min': [-side for side in half], 'max': half},
            {'bufferView': 1, 'componentType': 5126, 'count': count, 'type': 'VEC3'},
            {'bufferView': 2, 'componentType': 5126, 'count': count, 'type': 'VEC2'},
            {'bufferView': 3, 'componentType': 5123, 'count': len(indices), 'type': 'SCALAR'},
        ],
        'bufferViews': views,
        'buffers': [{'byteLength': len(binary)}],
    }
    header = json.dumps(gltf, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    return (struct.pack('<4sII', b'glTF', 2, 28 + len(header) + len(binary))
            + struct.pack('<I4s', len(header), b'JSON') + header
            + struct.pack('<I4s', len(binary), b'BIN\0') + binary)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('art', nargs='?', type=Path, help='folder with the six images')
    parser.add_argument('output', nargs='?', type=Path, help='the .glb to write')
    parser.add_argument('--size', nargs=3, type=float, default=(8, 12, 2.5), metavar=('W', 'H', 'D'))
    parser.add_argument('--sizes', action='store_true', help='print the size of each image and stop')
    args = parser.parse_args()
    if min(args.size) <= 0:
        parser.error('--size needs three positive numbers')

    rects = layout(*args.size)
    if args.sizes:
        for name, (_, _, w, h) in rects.items():
            print(f'{name:<7}{w} x {h}')
        return
    if not args.art or not args.output:
        parser.error('give the art folder and the output file, or --sizes')

    glb = build_glb(args.size, rects, build_atlas(args.art, rects))
    args.output.write_bytes(glb)
    print(f'Wrote {args.output} ({len(glb) / 1024:.0f} KB)')
    if len(glb) > MAX_KB * 1024:
        print(f'Warning: over the {MAX_KB} KB limit.')


if __name__ == '__main__':
    main()
