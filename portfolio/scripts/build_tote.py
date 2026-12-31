#!/usr/bin/env python3
"""Build the store's tote bag (.glb) from flat images. Needs Pillow, not Blender.

    node scripts/build-box.mjs tote

runs this for you. The folder holds front, back, strap, bread, leaf and lining. The shape
is cloth: every surface is a grid bent by a formula, with soft shading in the vertex
colors, because the store's lights cast no shadows.

Units match build_cereal_box.py. The bag is about 10 wide and 11 tall, plus handles.
"""
import sys
from math import cos, exp, pi, sin, sqrt
from pathlib import Path

from build_cereal_box import MAX_KB, build_atlas, write_glb

RECTS = {  # x, y, width, height in the atlas, px
    'front': (8, 8, 980, 1078),
    'back': (1004, 8, 980, 1078),
    'strap': (8, 1110, 1420, 96),
    'bread': (8, 1230, 520, 240),
    'leaf': (560, 1230, 520, 120),
    'lining': (1110, 1230, 120, 120),
}
TOP, BOTTOM = 5.5, -5.5
CLOTH = 0.1  # thickness
STRAP_AT = 0.5  # where the handles are sewn, as a share of the half width
STRAP_WIDTH, STRAP_HEIGHT, SEWN = 0.98, 4.9, 1.15


def smooth(value):
    value = min(1, max(0, value))
    return value * value * (3 - 2 * value)


class Mesh:
    def __init__(self):
        self.positions, self.normals, self.uvs, self.colors, self.indices = [], [], [], [], []

    def grid(self, point, shade, rect, columns, rows, flip=False):
        """A bent sheet. point and shade take u (across) and v (down), both 0 to 1.
        flip turns the side it faces."""
        x, y, width, height = RECTS[rect]
        start, step = len(self.positions), 1e-3
        for row in range(rows + 1):
            for column in range(columns + 1):
                u, v = column / columns, row / rows
                across = [b - a for a, b in zip(point(u - step, v), point(u + step, v))]
                down = [b - a for a, b in zip(point(u, v - step), point(u, v + step))]
                normal = (down[1] * across[2] - down[2] * across[1],
                          down[2] * across[0] - down[0] * across[2],
                          down[0] * across[1] - down[1] * across[0])
                length = sqrt(sum(n * n for n in normal)) or 1
                sign = -1 if flip else 1
                self.positions.append(point(u, v))
                self.normals.append(tuple(sign * n / length for n in normal))
                self.uvs.append((x + u * width, y + v * height))
                self.colors.append((shade(u, v),) * 3)
        for row in range(rows):
            for column in range(columns):
                a = start + row * (columns + 1) + column
                b, c, d = a + columns + 1, a + columns + 2, a + 1
                self.indices += (a, c, b, a, d, c) if flip else (a, b, c, a, c, d)


def folds(across, v):
    """Creases that fan out from where the handles pull the cloth up."""
    total = 0
    for side in (-1, 1):
        away = across - side * STRAP_AT
        total += cos(away * 17 / (0.55 + v)) * exp(-3.2 * v) * exp(-(away * 2.6) ** 2)
    total += 0.55 * sin(across * 5 + v * 7) * v * (1 - v)  # loose cloth lower down
    return total


def cloth(across, v, inset=0.0):
    """The front of the bag. across is -1 to 1, v is 0 at the rim and 1 at the bottom."""
    edge = min(1, abs(across))
    half = 4.85 + 0.35 * v - 0.3 * sin(pi * v) - inset
    droop = 0.55 * smooth((edge - STRAP_AT) / (1 - STRAP_AT)) + 0.2 * cos(edge * pi / 2 / STRAP_AT) ** 2 * (edge < STRAP_AT)
    rim = TOP - droop
    base = BOTTOM + 0.5 * edge ** 5
    belly = 1.3 * (1 - v) + 0.35 * v + 0.75 * max(0, sin(pi * v)) ** 0.8
    depth = belly * (1 - edge ** 3) + 0.09 * folds(across, v) * (1 - edge ** 6)
    return across * half, rim + (base - rim) * v, max(0, depth - inset)


def cloth_shade(across, v):
    edge = abs(across)
    return 1 - 0.2 * edge ** 7 - 0.14 * smooth((v - 0.86) / 0.14) - 0.075 * (1 - folds(across, v)) * exp(-2.2 * v)


def add_body(mesh):
    for name, side in (('front', 1), ('back', -1)):
        def outside(u, v, side=side):
            x, y, z = cloth(2 * u - 1, v)
            return side * x, y, side * z

        def inside(u, v, side=side):
            x, y, z = cloth(2 * u - 1, v * 0.6, CLOTH)
            return side * x, y, side * z

        def hem(u, v, side=side):
            x, y, z = cloth(2 * u - 1, 0, CLOTH * (1 - v))
            return side * x, y, side * z

        mesh.grid(outside, lambda u, v: cloth_shade(2 * u - 1, v), name, 44, 36)
        mesh.grid(inside, lambda u, v: 0.8 - 0.6 * smooth(v * 2.5), 'lining', 24, 8, flip=True)
        mesh.grid(hem, lambda u, v: 1, 'lining', 44, 1)


def add_handle(mesh, side):
    """One flat strap, sewn on at both ends and looped over the nail."""
    span = STRAP_AT * 4.85
    lean = 0 if side > 0 else 0.22  # the far handle shows a little beside the near one
    sewn_share = 0.09

    def center(t):
        end = -1 if t < 0.5 else 1
        along = min(t, 1 - t)
        if along < sewn_share:  # flat on the bag
            v = SEWN * (1 - along / sewn_share) / (TOP - BOTTOM)
            x, y, z = cloth(end * STRAP_AT, v)
            return x, y, z + 0.04
        angle = pi * (along - sewn_share) / (1 - 2 * sewn_share)  # 0 at the bag, half pi on the nail
        rim = cloth(STRAP_AT, 0)
        x = end * span * max(0, cos(angle)) ** 0.82
        rise = sin(angle)
        return x + lean * rise * (1 - rise) * 4, rim[1] + STRAP_HEIGHT * rise, (rim[2] + 0.04) * (1 - rise) + 0.12 * rise

    def edge(t, offset, lift):
        ax, ay, _ = center(max(0, t - 0.004))
        bx, by, _ = center(min(1, t + 0.004))
        x, y, z = center(min(1, max(0, t)))
        length = sqrt((bx - ax) ** 2 + (by - ay) ** 2) or 1
        x, y = x - (by - ay) / length * offset, y + (bx - ax) / length * offset
        return side * x, y, side * (z + lift)

    half, thick = STRAP_WIDTH / 2, 0.16
    shade = lambda t, _: 0.8 + 0.2 * smooth(abs(t - 0.5) * 5) if side > 0 else 0.86
    mesh.grid(lambda t, v: edge(t, half - v * 2 * half, thick), shade, 'strap', 72, 1)
    mesh.grid(lambda t, v: edge(t, half - v * 2 * half, 0), lambda t, v: 0.62, 'strap', 72, 1, flip=True)
    mesh.grid(lambda t, v: edge(t, half, thick * v), lambda t, v: 0.72, 'strap', 72, 1)
    mesh.grid(lambda t, v: edge(t, -half, thick * (1 - v)), lambda t, v: 0.62, 'strap', 72, 1)


def add_bread(mesh, x, y, z, lean, length=8, radius=0.78):
    """A baguette standing in the bag."""
    def crust(u, v):
        around = 2 * pi * v + pi / 2
        along = 2 * u - 1
        size = radius * max(0.002, 1 - abs(along) ** 3.4) ** 0.5
        a, b, c = length / 2 * along, size * cos(around), size * sin(around)
        return x + a * sin(lean) + b * cos(lean), y + a * cos(lean) - b * sin(lean), z - c * 0.8
    # Stops just short of the tips, where the surface has no direction
    mesh.grid(lambda u, v: crust(0.004 + 0.992 * u, v), lambda u, v: 0.55 + 0.45 * smooth((u - 0.45) * 4), 'bread', 28, 20)


def add_leaf(mesh, x, z, lean, length, width, bend):
    """One leek leaf: a ribbon that folds along its middle and curls over at the tip."""
    def blade(u, v, back=0):
        half = width * (0.72 + 0.28 * sin(pi * u)) * (1 - max(0, u - 0.62) / 0.38 * 0.93)
        off = (0.5 - v) * 2 * half
        tilt = lean + bend * u * u
        cx, cy = x + length * u * sin(tilt), 3.4 + length * u * cos(tilt)
        return cx - off * cos(tilt), cy + off * sin(tilt), z + abs(off) * 0.45 + 0.4 * u * u * (1 if z > 0 else -1) - back
    shade = lambda u, v: 0.6 + 0.4 * smooth((u - 0.3) * 3)
    mesh.grid(blade, shade, 'leaf', 14, 4)
    mesh.grid(lambda u, v: blade(u, v, 0.03), lambda u, v: shade(u, v) * 0.85, 'leaf', 14, 4, flip=True)


def main():
    if len(sys.argv) < 3:
        sys.exit('usage: build_tote.py <art folder> <output.glb>')
    art, output = Path(sys.argv[1]), Path(sys.argv[2])
    mesh = Mesh()
    add_body(mesh)
    add_handle(mesh, 1)
    add_handle(mesh, -1)
    add_bread(mesh, 2.95, 4.3, 0, 0.36)
    for leaf in ((-3.0, 0.12, -0.12, 3.9, 0.6, -0.5), (-2.8, -0.15, -0.06, 5.8, 0.62, -0.22),
                 (-2.1, 0.0, 0.0, 4.5, 0.55, 0.1), (-3.1, -0.2, -0.1, 2.7, 0.5, -1.2)):
        add_leaf(mesh, *leaf)
    glb = write_glb('Tote', mesh.positions, mesh.normals, mesh.uvs, mesh.indices, build_atlas(art, RECTS), mesh.colors)
    output.write_bytes(glb)
    # The site centers models on their full width, so keep the groceries even on both sides
    print('Reaches from {:.1f} to {:.1f} across'.format(*(f(p[0] for p in mesh.positions) for f in (min, max))))
    print(f'Wrote {output} ({len(glb) / 1024:.0f} KB)')
    if len(glb) > MAX_KB * 1024:
        print(f'Warning: over the {MAX_KB} KB limit.')


if __name__ == '__main__':
    main()
