import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * TubeGeometry with both ends closed. An open tube shows its hollow inside and, with
 * single-sided materials, looks see-through when viewed end-on. Each cap is a fan built
 * on the tube's own end ring, so its rim matches the tube faces exactly.
 */
export function cappedTubeGeometry(
  path: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  radius: number,
  radialSegments: number
) {
  const tube = new THREE.TubeGeometry(path, tubularSegments, radius, radialSegments, false);
  const pos = tube.getAttribute('position');
  const ring = radialSegments + 1;
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const ends = [
    { center: path.getPointAt(0), out: path.getTangentAt(0).negate(), first: 0 },
    { center: path.getPointAt(1), out: path.getTangentAt(1), first: tubularSegments * ring },
  ];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (const { center, out, first } of ends) {
    const base = position.length / 3;
    position.push(center.x, center.y, center.z);
    normal.push(out.x, out.y, out.z);
    uv.push(0.5, 0.5);
    for (let j = 0; j < ring; j++) {
      position.push(pos.getX(first + j), pos.getY(first + j), pos.getZ(first + j));
      normal.push(out.x, out.y, out.z);
      const t = (j / radialSegments) * Math.PI * 2;
      uv.push(0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t));
    }
    a.fromBufferAttribute(pos, first).sub(center);
    b.fromBufferAttribute(pos, first + 1).sub(center);
    const flip = a.cross(b).dot(out) < 0;
    for (let j = 0; j < radialSegments; j++) {
      const v0 = base + 1 + j;
      const v1 = v0 + 1;
      if (flip) index.push(base, v1, v0);
      else index.push(base, v0, v1);
    }
  }
  const caps = new THREE.BufferGeometry();
  caps.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  caps.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  caps.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  caps.setIndex(index);
  const merged = mergeGeometries([tube, caps]);
  tube.dispose();
  caps.dispose();
  return merged;
}
