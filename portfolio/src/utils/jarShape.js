import * as THREE from 'three';

/** The jar's shape, turned on a lathe. In the units of its art (art/spices/jar.js). */
const ART_HEIGHT = 590;
const ART_BOTTOM = 500; // y goes down in the art
export const LID_RADIUS = 164;

// [radius, y] from the lid's edge down to the base. A repeated point makes a sharp edge.
function getProfile() {
  const shoulder = new THREE.CubicBezierCurve(
    new THREE.Vector2(148, 34), new THREE.Vector2(148, 62), new THREE.Vector2(200, 70), new THREE.Vector2(200, 124),
  ).getPoints(14).map(({ x, y }) => [x, y]);
  const corner = (r, y, size, from) => Array.from({ length: 7 }, (_, i) => {
    const a = from + (i * Math.PI) / 12;
    return [r + size * Math.sin(a), y - size * Math.cos(a)];
  });
  return [
    ...corner(LID_RADIUS - 12, -78, 12, 0), [LID_RADIUS, 13], [LID_RADIUS, 13], [149, 15], [149, 15],
    ...shoulder, ...corner(172, 472, 28, Math.PI / 2), [0, 500],
  ];
}

/** `height` is the whole jar's. It stands on 0, with its front toward -z. */
export function createJarShape(height) {
  const unit = height / ART_HEIGHT;
  const profile = getProfile().reverse().map(([r, y]) => new THREE.Vector2(r * unit, (ART_BOTTOM - y) * unit));
  const body = new THREE.LatheGeometry(profile, 56);
  // The art lies flat on the jar: its height is the jar's, not the length of the curve
  const { position, uv } = body.attributes;
  for (let i = 0; i < position.count; i++) uv.setY(i, position.getY(i) / height);

  const outline = body.clone();
  const thickness = 8 * unit;
  const { position: points, normal } = outline.attributes;
  for (let i = 0; i < points.count; i++) {
    points.setXYZ(i, ...['X', 'Y', 'Z'].map((axis) => points[`get${axis}`](i) + normal[`get${axis}`](i) * thickness));
  }
  const lidTop = new THREE.CircleGeometry((LID_RADIUS - 8) * unit, 40).rotateZ(Math.PI).rotateX(-Math.PI / 2).translate(0, height + 0.001, 0);
  return { body, outline, lidTop };
}

const toHeight = (y) => ((ART_BOTTOM - y) / ART_HEIGHT).toFixed(4);

/**
 * Flat like a drawing: one hard shadow down the right side and two streaks of light on the
 * glass. Both stay where they are while the jar turns.
 */
export function shadeJar(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFacing;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacing = normalMatrix * vec3(position.x, 0.0, position.z); // outward, whatever the curve');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vFacing;
float inside(float from, float to, float value) {
  float soft = max(fwidth(value), 0.0001);
  return smoothstep(from - soft, from + soft, value) * (1.0 - smoothstep(to - soft, to + soft, value));
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float across = normalize(vFacing).x;
float light = inside(${toHeight(190)}, ${toHeight(128)}, vMapUv.y) + inside(${toHeight(474)}, ${toHeight(460)}, vMapUv.y);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.85 * light * inside(-0.91, -0.85, across));
diffuseColor.rgb *= mix(1.0, 0.64, inside(0.79, 2.0, across));`);
  };
  return material;
}
