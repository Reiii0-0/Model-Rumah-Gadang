import * as THREE from 'three';
import { RANGKIANG, RANGKIANG_BASE_Y, RANGKIANG_SCALE } from './layout';
import { panelCapUV } from './ornament';
import { cappedTubeGeometry } from './tube';

export interface RangkiangMaterials {
  timber: THREE.Material;
  stone: THREE.Material;
  roofMat: THREE.Material;
  silver: THREE.Material;
  carvedGable: THREE.Material;
  carvedRail: THREE.Material;
}

/** Tinggi permukaan atap gonjong rangkiang pada koordinat lokal (x, z); bubungan sepanjang sumbu Z. */
function rangkiangRoofY(x: number, z: number): number {
  const { halfX, halfZ, eaveY, ridgeY, tipY } = RANGKIANG.roof;
  const az = Math.min(1, Math.abs(z) / halfZ);
  const ax = Math.min(1, Math.abs(x) / halfX);
  const ridge = ridgeY + (tipY - ridgeY) * Math.pow(az, 3.0);
  const eave = eaveY + 0.26 * Math.pow(az, 2.6);
  return ridge - (ridge - eave) * Math.pow(ax, 0.58);
}

/**
 * Membangun 4 unit Rangkiang (lumbung padi) di halaman depan Rumah Gadang PDIKM.
 * Berdiri langsung di atas rumput halaman.
 */
export function buildRangkiang(
  parent: THREE.Group,
  mats: RangkiangMaterials,
  detailed: boolean
): void {
  const { pad, pillar, kolongClear, beamDepth, body, roof } = RANGKIANG;
  const bodyBaseY = kolongClear + beamDepth;
  const bodyTopY = bodyBaseY + body.height;
  const friezeH = 0.16;
  const friezeTopY = bodyTopY + friezeH;

  // Panel putih pucat untuk pola belang vertikal hitam-putih khas rangkiang PDIKM.
  const whitePanel = new THREE.MeshStandardMaterial({ color: '#e9e7df', roughness: 0.88 });
  const darkRecess = new THREE.MeshStandardMaterial({ color: '#1b1613', roughness: 0.94 });
  const finialMat = new THREE.MeshStandardMaterial({ color: '#c4a464', roughness: 0.38, metalness: 0.55 });

  const boxCache = new Map<string, THREE.BoxGeometry>();
  function addBox(
    host: THREE.Object3D,
    name: string,
    size: [number, number, number],
    pos: [number, number, number],
    material: THREE.Material
  ) {
    const key = size.join(',');
    let geo = boxCache.get(key);
    if (!geo) {
      geo = new THREE.BoxGeometry(...size);
      boxCache.set(key, geo);
    }
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.position.set(...pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    host.add(mesh);
    return mesh;
  }

  function addTube(
    host: THREE.Object3D,
    name: string,
    points: THREE.Vector3[],
    radius: number,
    material: THREE.Material
  ) {
    const curve = new THREE.CatmullRomCurve3(points);
    const mesh = new THREE.Mesh(
      cappedTubeGeometry(curve, Math.max(12, points.length * 2), radius, 5),
      material
    );
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    host.add(mesh);
    return mesh;
  }

  // Geometri atap gonjong 2 puncak (dibangun sekali, dipakai ulang pada keempat rangkiang).
  const roofGeo = (() => {
    const nx = 18;
    const nz = 40;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (const side of [-1, 1]) {
      const offset = positions.length / 3;
      for (let j = 0; j <= nz; j++) {
        for (let i = 0; i <= nx; i++) {
          const vz = (j / nz) * 2 - 1;
          const vx = i / nx;
          const x = side * vx * roof.halfX;
          const z = vz * roof.halfZ;
          const y = rangkiangRoofY(x, z);
          positions.push(x, y, z);
          uvs.push((j / nz) * 2.4, vx * 1.4);
        }
      }
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const a = offset + j * (nx + 1) + i;
          const b = a + nx + 1;
          if (side === 1) indices.push(a, b, a + 1, b, b + 1, a + 1);
          else indices.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  })();

  // Geometri singkok (gable segitiga melengkung di bawah atap, depan & belakang).
  const gableZ = body.topD / 2;
  const gableGeo = (() => {
    const shape = new THREE.Shape();
    const halfSpan = body.topW / 2 + 0.14;
    shape.moveTo(-halfSpan, friezeTopY);
    for (let i = 0; i <= 24; i++) {
      const x = ((i / 24) * 2 - 1) * halfSpan;
      shape.lineTo(x, Math.max(friezeTopY + 0.02, rangkiangRoofY(x, gableZ) + 0.02));
    }
    shape.lineTo(halfSpan, friezeTopY);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false });
    panelCapUV(geo);
    return geo;
  })();

  const flareX = (body.topW - body.bottomW) / 2;
  const flareZ = (body.topD - body.bottomD) / 2;
  const tiltX = Math.atan2(flareX, body.height);
  const tiltZ = Math.atan2(flareZ, body.height);
  const slantH = Math.hypot(body.height, Math.max(flareX, flareZ));
  const midY = (bodyBaseY + bodyTopY) / 2;
  const midW = (body.bottomW + body.topW) / 2;
  const midD = (body.bottomD + body.topD) / 2;

  for (const [idx, rx] of RANGKIANG.positionsX.entries()) {
    const unit = new THREE.Group();
    unit.name = `rangkiang-${idx + 1}`;
    unit.position.set(rx, RANGKIANG_BASE_Y, RANGKIANG.z);
    unit.scale.setScalar(RANGKIANG_SCALE);
    parent.add(unit);

    // 1. Alas pelat batu/beton persegi di halaman
    addBox(unit, `rk-${idx}-pad`, [pad.width, pad.thickness, pad.depth], [0, pad.topY - pad.thickness / 2, 0], mats.stone);

    // 2. Empat tiang kayu gelap (tonggak) + umpak batu sandi
    const pillarH = kolongClear - pad.topY + beamDepth;
    const pillarCenterY = pad.topY + pillarH / 2;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = sx * pillar.offsetX;
        const pz = sz * pillar.offsetZ;
        addBox(unit, `rk-${idx}-foot-${sx}-${sz}`, [0.24, 0.1, 0.24], [px, pad.topY + 0.05, pz], mats.stone);
        addBox(unit, `rk-${idx}-pillar-${sx}-${sz}`, [pillar.size, pillarH, pillar.size], [px, pillarCenterY, pz], mats.timber);
      }
    }

    // 3. Balok pengikat kolong (palang induk & melintang) + lantai dasar lumbung
    const beamY = kolongClear + beamDepth / 2;
    for (const sz of [-1, 1]) {
      addBox(unit, `rk-${idx}-beam-x-${sz}`, [body.bottomW + 0.24, beamDepth, 0.12], [0, beamY, sz * pillar.offsetZ], mats.timber);
    }
    for (const sx of [-1, 1]) {
      addBox(unit, `rk-${idx}-beam-z-${sx}`, [0.12, beamDepth, body.bottomD + 0.24], [sx * pillar.offsetX, beamY, 0], mats.timber);
    }
    // Balok lantai kecil (joist) di bawah badan lumbung
    for (const u of [-0.26, 0, 0.26]) {
      addBox(unit, `rk-${idx}-joist-${u}`, [0.06, 0.08, body.bottomD + 0.1], [u * body.bottomW, beamY + 0.02, 0], mats.timber);
    }
    addBox(unit, `rk-${idx}-floor`, [body.bottomW, 0.06, body.bottomD], [0, bodyBaseY + 0.02, 0], mats.timber);

    // 4. Badan lumbung miring keluar dengan papan vertikal belang hitam-putih
    // Sisi depan (+Z) dan belakang (-Z)
    for (const sz of [-1, 1]) {
      const wall = new THREE.Group();
      wall.position.set(0, midY, sz * (midD / 2));
      wall.rotation.x = sz * tiltZ;
      unit.add(wall);
      addBox(wall, `rk-${idx}-wall-fb-${sz}`, [midW, slantH, 0.055], [0, 0, 0], whitePanel);
      const battenCount = 7;
      for (let i = 0; i <= battenCount; i++) {
        const bx = ((i / battenCount) - 0.5) * (midW - 0.06);
        addBox(wall, `rk-${idx}-batten-fb-${sz}-${i}`, [0.055, slantH + 0.02, 0.08], [bx, 0, sz * 0.012], mats.timber);
      }
      // Tiang tengah vertikal lebih tegas (terlihat pada foto referensi 2)
      addBox(wall, `rk-${idx}-midpost-fb-${sz}`, [0.085, slantH + 0.02, 0.095], [0, 0, sz * 0.014], mats.timber);
    }

    // Sisi kiri (-X) dan kanan (+X)
    for (const sx of [-1, 1]) {
      const wall = new THREE.Group();
      wall.position.set(sx * (midW / 2), midY, 0);
      wall.rotation.z = -sx * tiltX;
      unit.add(wall);
      addBox(wall, `rk-${idx}-wall-lr-${sx}`, [0.055, slantH, midD], [0, 0, 0], whitePanel);
      const battenCount = 8;
      for (let i = 0; i <= battenCount; i++) {
        const bz = ((i / battenCount) - 0.5) * (midD - 0.06);
        addBox(wall, `rk-${idx}-batten-lr-${sx}-${i}`, [0.08, slantH + 0.02, 0.055], [sx * 0.012, 0, bz], mats.timber);
      }
    }

    // 4 tiang sudut miring yang menutup sambungan antarsisi
    const up = new THREE.Vector3(0, 1, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const p0 = new THREE.Vector3(sx * (body.bottomW / 2), bodyBaseY, sz * (body.bottomD / 2));
        const p1 = new THREE.Vector3(sx * (body.topW / 2), bodyTopY, sz * (body.topD / 2));
        const dir = p1.clone().sub(p0);
        const len = dir.length();
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.095, len + 0.04, 0.095),
          mats.timber
        );
        post.name = `rk-${idx}-corner-${sx}-${sz}`;
        post.position.copy(p0).add(p1).multiplyScalar(0.5);
        post.quaternion.setFromUnitVectors(up, dir.normalize());
        post.castShadow = true;
        post.receiveShadow = true;
        unit.add(post);
      }
    }

    // Bingkai atas & bawah badan lumbung + lis ukiran (frieze)
    addBox(unit, `rk-${idx}-top-rail-n`, [body.topW + 0.1, 0.08, 0.1], [0, bodyTopY, -body.topD / 2], mats.timber);
    addBox(unit, `rk-${idx}-top-rail-s`, [body.topW + 0.1, 0.08, 0.1], [0, bodyTopY, body.topD / 2], mats.timber);
    addBox(unit, `rk-${idx}-top-rail-w`, [0.1, 0.08, body.topD + 0.1], [-body.topW / 2, bodyTopY, 0], mats.timber);
    addBox(unit, `rk-${idx}-top-rail-e`, [0.1, 0.08, body.topD + 0.1], [body.topW / 2, bodyTopY, 0], mats.timber);

    const friezeMat = detailed ? mats.carvedRail : mats.timber;
    addBox(unit, `rk-${idx}-frieze`, [body.topW + 0.14, friezeH, body.topD + 0.14], [0, bodyTopY + friezeH / 2, 0], friezeMat);

    // 5. Singkok (gable segitiga melengkung) depan & belakang + bukaan pintu lumbung
    const gableMats = detailed ? [mats.carvedGable, mats.timber] : [mats.timber, mats.timber];
    for (const sz of [-1, 1]) {
      const gable = new THREE.Mesh(gableGeo, gableMats);
      gable.name = `rk-${idx}-gable-${sz}`;
      gable.position.z = sz > 0 ? gableZ - 0.035 : -gableZ - 0.035;
      gable.castShadow = true;
      gable.receiveShadow = true;
      unit.add(gable);
    }
    // Bukaan kecil pintu lumbung di sisi depan (+Z)
    addBox(unit, `rk-${idx}-door-frame`, [0.38, 0.44, 0.06], [0, friezeTopY + 0.42, gableZ + 0.025], mats.timber);
    addBox(unit, `rk-${idx}-door-opening`, [0.3, 0.36, 0.05], [0, friezeTopY + 0.42, gableZ + 0.04], darkRecess);

    // 6. Atap gonjong 2 puncak + lis tepi perak (verge & eave) + kemuncak (finial)
    const roofMesh = new THREE.Mesh(roofGeo, mats.roofMat);
    roofMesh.name = `rk-${idx}-roof`;
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    unit.add(roofMesh);

    for (const side of [-1, 1]) {
      // Lis tepi atap bawah (eave) sepanjang sumbu Z
      const eavePts = Array.from({ length: 25 }, (_, i) => {
        const z = ((i / 24) * 2 - 1) * roof.halfZ;
        const x = side * roof.halfX;
        return new THREE.Vector3(x, rangkiangRoofY(x, z), z);
      });
      addTube(unit, `rk-${idx}-eave-${side}`, eavePts, 0.028, mats.silver);

      // Lis tepi melengkung depan & belakang (verge) dari eave ke puncak gonjong
      for (const end of [-1, 1]) {
        const vergePts = Array.from({ length: 21 }, (_, i) => {
          const x = side * (i / 20) * roof.halfX;
          const z = end * roof.halfZ;
          return new THREE.Vector3(x, rangkiangRoofY(x, z), z);
        });
        addTube(unit, `rk-${idx}-verge-${side}-${end}`, vergePts, 0.042, mats.silver);
      }
    }

    // Kemuncak (finial) runcing berbola di puncak gonjong depan & belakang
    for (const end of [-1, 1]) {
      const z = end * roof.halfZ;
      addTube(
        unit,
        `rk-${idx}-finial-${end}`,
        [new THREE.Vector3(0, roof.tipY - 0.04, z), new THREE.Vector3(0, roof.tipY + roof.finialHeight, z)],
        0.016,
        finialMat
      );
      for (let b = 0; b < 3; b++) {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.045 - b * 0.008, 8, 6), finialMat);
        bead.name = `rk-${idx}-finial-bead-${end}-${b}`;
        bead.position.set(0, roof.tipY + 0.1 + b * 0.12, z);
        bead.castShadow = true;
        unit.add(bead);
      }
    }
  }
}
