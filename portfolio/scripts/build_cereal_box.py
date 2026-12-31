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

--shape carton builds a milk carton of the same total height instead. It has no top, and
needs three more images: roof (the front and back slopes), gable (the two ends) and fin
(the strip along the top). Roof and gable are drawn as full rectangles, then cut to shape.
"""
import argparse
import io
import json
import struct
import sys
from math import hypot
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


def rectangles(size, rects):
    """A plain box: (image, normal, corners, uv corners) for each face."""
    return [(name, normal, points, rect_uvs(rects[name]))
            for name, (normal, points) in corners(*size).items()]


def rect_uvs(rect, top=1):
    """The image's corners, in the same order as corners(). top narrows the upper edge."""
    x, y, w, h = rect
    inset = w * (1 - top) / 2
    return [(x + inset, y), (x, y + h), (x + w, y + h), (x + w - inset, y)]


# Milk carton, in the same units as the box: 8 wide and 12 tall.
CARTON_W, CARTON_D, CARTON_BODY, CARTON_RISE, CARTON_FIN = 8, 7, 8.6, 2.5, 0.9
CARTON_RIDGE, CARTON_FOLD = 6.6, 0.24  # the fin's width and thickness


def carton_layout():
    slope = hypot((CARTON_D - CARTON_FOLD) / 2, CARTON_RISE)
    end = hypot((CARTON_W - CARTON_RIDGE) / 2, CARTON_RISE)
    pad = 2 * BLEED
    scale = (ATLAS - 3 * pad) / (2 * CARTON_W + CARTON_D)
    w, d, h, slope, end, ridge, fin = (
        int(side * scale) for side in (CARTON_W, CARTON_D, CARTON_BODY, slope, end, CARTON_RIDGE, CARTON_FIN))
    second, third, low = BLEED + d + pad, BLEED + d + pad + w + pad, BLEED + h + pad
    return {
        'left': (BLEED, BLEED, d, h),
        'front': (second, BLEED, w, h),
        'back': (third, BLEED, w, h),
        'right': (BLEED, low, d, h),
        'roof': (second, low, w, slope),
        'gable': (second, low + slope + pad, d, end),
        'fin': (second, low + slope + pad + end + pad, ridge, fin),
        'bottom': (third, low, w, d),
    }


def carton_faces(rects):
    x, z = CARTON_W / 2, CARTON_D / 2
    ridge, fold = CARTON_RIDGE / 2, CARTON_FOLD / 2
    top = (CARTON_BODY + CARTON_RISE + CARTON_FIN) / 2
    bottom, eave, seam = -top, -top + CARTON_BODY, top - CARTON_FIN
    body = corners(CARTON_W, CARTON_BODY, CARTON_D)
    drop = (bottom + eave) / 2
    faces = []
    for name in ('front', 'back', 'left', 'right', 'bottom'):
        normal, points = body[name]
        faces.append((name, normal, [(a, b + drop, c) for a, b, c in points], rect_uvs(rects[name])))
    run = z - fold
    slope = hypot(run, CARTON_RISE)
    side = x - ridge
    end = hypot(side, CARTON_RISE)
    for sign in (1, -1):  # front and right, then back and left
        faces += [
            ('roof', (0, run / slope, sign * CARTON_RISE / slope),
             [(-sign * ridge, seam, sign * fold), (-sign * x, eave, sign * z),
              (sign * x, eave, sign * z), (sign * ridge, seam, sign * fold)],
             rect_uvs(rects['roof'], ridge / x)),
            ('gable', (sign * CARTON_RISE / end, side / end, 0),
             [(sign * ridge, seam, sign * fold), (sign * x, eave, sign * z),
              (sign * x, eave, -sign * z), (sign * ridge, seam, -sign * fold)],
             rect_uvs(rects['gable'], fold / z)),
            ('fin', (0, 0, sign),
             [(-sign * ridge, top, sign * fold), (-sign * ridge, seam, sign * fold),
              (sign * ridge, seam, sign * fold), (sign * ridge, top, sign * fold)],
             rect_uvs(rects['fin'])),
            # The fin's thin ends take the color at the edge of its image.
            ('fin', (sign, 0, 0),
             [(sign * ridge, top, sign * fold), (sign * ridge, seam, sign * fold),
              (sign * ridge, seam, -sign * fold), (sign * ridge, top, -sign * fold)],
             rect_uvs((*rects['fin'][:2], 2, rects['fin'][3]))),
        ]
    x0, y0, width, _ = rects['fin']
    faces.append(('fin', (0, 1, 0),
                  [(-ridge, top, -fold), (-ridge, top, fold), (ridge, top, fold), (ridge, top, -fold)],
                  rect_uvs((x0, y0, width, 2))))
    return faces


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


def build_glb(faces, texture):
    positions, normals, uvs, indices = [], [], [], []
    for _, normal, points, spots in faces:
        start = len(positions)
        positions += points
        normals += [normal] * 4
        uvs += spots
        indices += [start + i for i in (0, 1, 2, 0, 2, 3)]
    return write_glb('Box', positions, normals, uvs, indices, texture)


def write_glb(name, positions, normals, uvs, indices, texture, colors=None):
    """One mesh with one texture. uvs are in atlas px. colors, 0 to 1, shade each vertex."""
    uvs = [(u / ATLAS, v / ATLAS) for u, v in uvs]

    def floats(rows):
        return b''.join(struct.pack(f'<{len(row)}f', *row) for row in rows)

    chunks = [floats(positions), floats(normals), floats(uvs),
              struct.pack(f'<{len(indices)}H', *indices), texture]
    targets = [34962, 34962, 34962, 34963, None]
    if colors:
        chunks.append(floats(colors))
        targets.append(34962)
    binary, views = b'', []
    for chunk, target in zip(chunks, targets):  # vertices, then indices
        view = {'buffer': 0, 'byteOffset': len(binary), 'byteLength': len(chunk)}
        views.append(view | {'target': target} if target else view)
        binary += chunk + b'\0' * (-len(chunk) % 4)

    axes = list(zip(*positions))
    count = len(positions)
    gltf = {
        'asset': {'version': '2.0', 'generator': 'build_cereal_box.py'},
        'extensionsUsed': ['EXT_texture_webp'],
        'extensionsRequired': ['EXT_texture_webp'],
        'scene': 0,
        'scenes': [{'nodes': [0]}],
        'nodes': [{'name': name, 'mesh': 0}],
        'meshes': [{'name': name, 'primitives': [{
            'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
        'materials': [{'name': 'BoxAtlas', 'pbrMetallicRoughness': {
            'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.82}}],
        'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}],
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
        'images': [{'name': 'atlas', 'mimeType': 'image/webp', 'bufferView': 4}],
        'accessors': [
            {'bufferView': 0, 'componentType': 5126, 'count': count, 'type': 'VEC3',
             'min': [min(axis) for axis in axes], 'max': [max(axis) for axis in axes]},
            {'bufferView': 1, 'componentType': 5126, 'count': count, 'type': 'VEC3'},
            {'bufferView': 2, 'componentType': 5126, 'count': count, 'type': 'VEC2'},
            {'bufferView': 3, 'componentType': 5123, 'count': len(indices), 'type': 'SCALAR'},
        ],
        'bufferViews': views,
        'buffers': [{'byteLength': len(binary)}],
    }
    if colors:
        gltf['accessors'].append({'bufferView': 5, 'componentType': 5126, 'count': count, 'type': 'VEC3'})
        gltf['meshes'][0]['primitives'][0]['attributes']['COLOR_0'] = 4
    header = json.dumps(gltf, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    return (struct.pack('<4sII', b'glTF', 2, 28 + len(header) + len(binary))
            + struct.pack('<I4s', len(header), b'JSON') + header
            + struct.pack('<I4s', len(binary), b'BIN\0') + binary)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('art', nargs='?', type=Path, help='folder with the images')
    parser.add_argument('output', nargs='?', type=Path, help='the .glb to write')
    parser.add_argument('--size', nargs=3, type=float, default=(8, 12, 2.5), metavar=('W', 'H', 'D'))
    parser.add_argument('--shape', choices=('box', 'carton'), default='box')
    parser.add_argument('--sizes', action='store_true', help='print the size of each image and stop')
    args = parser.parse_args()
    if min(args.size) <= 0:
        parser.error('--size needs three positive numbers')

    carton = args.shape == 'carton'
    rects = carton_layout() if carton else layout(*args.size)
    if args.sizes:
        for name, (_, _, w, h) in rects.items():
            print(f'{name:<7}{w} x {h}')
        return
    if not args.art or not args.output:
        parser.error('give the art folder and the output file, or --sizes')

    faces = carton_faces(rects) if carton else rectangles(args.size, rects)
    glb = build_glb(faces, build_atlas(args.art, rects))
    args.output.write_bytes(glb)
    print(f'Wrote {args.output} ({len(glb) / 1024:.0f} KB)')
    if len(glb) > MAX_KB * 1024:
        print(f'Warning: over the {MAX_KB} KB limit.')


if __name__ == '__main__':
    main()
