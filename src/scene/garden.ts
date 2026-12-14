import * as THREE from 'three';
import { cappedTubeGeometry } from '../model/tube';
import {
  CROSS_PATH, GARDEN_LAMP, KOLONG_PAD, LAWN_TOP, MAIN_PATH, PLANT_SIZE, PLAZA, SIDE_PATH, SITE, STAIR_APRON, pavingNamed, plantScaleAt, type SitePaving,
} from '../model/layout';

export interface GardenBuild {
  lampMaterials: THREE.MeshStandardMaterial[];
  groundMaterial: THREE.MeshStandardMaterial;
  /**
   * Terangkan lampu taman (tiang) dan lampu jalan (bollard) dengan tingkat 0–1. Lampu diatur
   * lewat intensitas, bukan `visible`, agar jumlah lampu tetap dan shader tidak dikompilasi ulang.
   */
  updateLamps: (taman: number, jalan: number) => void;
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** PRNG deterministik agar penempatan variasi rumput & tanaman selalu konsisten. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tekstur rumput taman hijau tropis dengan variasi warna halus. */
function createGrassTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d')!;
  const rng = mulberry32(2026);
  ctx.fillStyle = '#567e35';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 1.0 + rng() * 2.8;
    const g = 108 + Math.floor(rng() * 38);
    const rv = 70 + Math.floor(rng() * 30);
    const b = 38 + Math.floor(rng() * 20);
    ctx.fillStyle = `rgba(${rv},${g},${b},0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Tekstur rumpun daun realistis (alpha-cutout) berisi puluhan helai daun tropis
 * bertumpuk dengan tulang daun halus, untuk tajuk pohon & semak hias.
 */
function createLeafClusterTexture(
  palette: readonly string[],
  seed: number,
  leafCount = 40
): THREE.CanvasTexture {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < leafCount; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.pow(rng(), 0.65) * (size * 0.34);
    const cx = size / 2 + Math.cos(angle) * dist;
    const cy = size / 2 + Math.sin(angle) * dist;
    const len = 14 + rng() * 15;
    const wid = 5.5 + rng() * 6;
    const rot = angle + (rng() - 0.5) * 1.1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.55, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,235,0.18)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-len * 0.35, 0);
    ctx.lineTo(len * 0.42, 0);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Tekstur rumpun rumput hias & bunga tepi (alang-alang hias + bunga biru/ungu kecil)
 * seperti barisan tanaman di pinggir jalan setapak pada foto referensi.
 */
function createOrnamentalGrassTexture(withFlowers: boolean, seed: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, w, h);

  // Helai daun ramping melengkung ke atas
  const greens = ['#355e24', '#46742d', '#588a35', '#6b9a3d', '#2b4f1d'];
  for (let i = 0; i < 65; i++) {
    const bx = 18 + rng() * (w - 36);
    const tipX = bx + (rng() - 0.5) * 90;
    const tipY = 24 + rng() * 110;
    const ctrlX = (bx + tipX) * 0.5 + (rng() - 0.5) * 24;
    const ctrlY = (h + tipY) * 0.5 - 20;
    const width = 4 + rng() * 4.5;

    ctx.fillStyle = greens[Math.floor(rng() * greens.length)];
    ctx.beginPath();
    ctx.moveTo(bx - width / 2, h);
    ctx.quadraticCurveTo(ctrlX - width * 0.3, ctrlY, tipX, tipY);
    ctx.quadraticCurveTo(ctrlX + width * 0.3, ctrlY, bx + width / 2, h);
    ctx.closePath();
    ctx.fill();
  }

  if (withFlowers) {
    // Bunga kecil biru-ungu & putih di sela daun (seperti referensi)
    const blooms = ['#4b6fd4', '#6d7be8', '#8a8cf2', '#dce2ff', '#5f52b8'];
    for (let i = 0; i < 34; i++) {
      const fx = 22 + rng() * (w - 44);
      const fy = 62 + rng() * 120;
      const fr = 3.5 + rng() * 4.5;
      ctx.fillStyle = blooms[Math.floor(rng() * blooms.length)];
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Tekstur cabang jarum pohon cemara / araucaria untuk tajuk bertingkat yang lebih alami. */
function createPineFrondTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const rng = mulberry32(7331);
  ctx.clearRect(0, 0, size, size);

  // Ranting utama
  ctx.strokeStyle = '#3d3022';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(size / 2, size - 8);
  ctx.lineTo(size / 2, 18);
  ctx.stroke();

  const greens = ['#234920', '#2c5927', '#386b30', '#457a37', '#1d3e1b'];
  for (let i = 0; i < 165; i++) {
    const t = i / 165;
    const y = size - 10 - t * (size - 20);
    const span = Math.pow(1 - t, 0.85) * 114;
    for (const side of [-1, 1]) {
      const len = span * (0.72 + rng() * 0.35);
      const angle = side * (0.48 + rng() * 0.45);
      ctx.strokeStyle = greens[Math.floor(rng() * greens.length)];
      ctx.lineWidth = Math.max(1.8, 4.2 - t * 2.2);
      ctx.beginPath();
      ctx.moveTo(size / 2, y);
      ctx.quadraticCurveTo(
        size / 2 + Math.sin(angle) * len * 0.52,
        y - len * 0.24,
        size / 2 + Math.sin(angle) * len,
        y - len * 0.32 + rng() * 12
      );
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Tekstur halo cahaya hangat radial (additive) untuk bola lampu taman saat malam. */
function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 246, 210, 1)');
  grad.addColorStop(0.28, 'rgba(255, 206, 120, 0.72)');
  grad.addColorStop(0.62, 'rgba(255, 168, 72, 0.22)');
  grad.addColorStop(1, 'rgba(255, 145, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tekstur jalan setapak abu gelap bermotif belah ketupat putih (diamond lattice)
 * khas halaman taman PDIKM Padang Panjang, lengkap dengan kanstin putih di kedua tepi.
 */
function createDiamondPathTexture(repeatX: number, repeatY: number) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e555d';
  ctx.fillRect(0, 0, 256, 256);

  const rng = mulberry32(8841);
  for (let i = 0; i < 900; i++) {
    const v = 64 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 6},0.28)`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }

  ctx.fillStyle = '#e7e5dd';
  ctx.fillRect(0, 0, 14, 256);
  ctx.fillRect(242, 0, 14, 256);

  ctx.strokeStyle = '#eceae2';
  ctx.lineWidth = 7;
  const x0 = 18;
  const x1 = 238;
  const cw = (x1 - x0) / 2;
  const ch = 128;
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      const cx = x0 + (col + 0.5) * cw;
      const cy = (r + 0.5) * ch;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ch / 2);
      ctx.lineTo(cx + cw / 2, cy);
      ctx.lineTo(cx, cy + ch / 2);
      ctx.lineTo(cx - cw / 2, cy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Tekstur Alun-Alun Tengah PDIKM: pelataran batu abu gelap berbingkai putih
 * dengan motif Bintang Delapan (8-pointed compass star) berwarna krem batu di tengahnya.
 */
function createStarPlazaTexture(cols: number, rows: number) {
  const size = 1024;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const rng = mulberry32(4099);

  // 1. Latar batu andesit abu gelap
  ctx.fillStyle = '#4c535b';
  ctx.fillRect(0, 0, size, size);

  // Variasi warna tipis antar-ubin kotak (cols x rows, sekitar 1 m x 1 m di dunia)
  const cw = size / cols;
  const ch = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const delta = Math.floor((rng() - 0.5) * 14);
      ctx.fillStyle = `rgb(${76 + delta}, ${83 + delta}, ${91 + delta})`;
      ctx.fillRect(col * cw, r * ch, cw, ch);
    }
  }

  // 2. Motif Bintang Delapan menyatu dengan lantai ubin
  const cx = size / 2;
  const cy = size / 2;
  const outerMain = size * 0.39;
  const outerDiag = size * 0.24;
  const innerR = size * 0.105;

  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, outerMain);
  grad.addColorStop(0, '#ead9bd');
  grad.addColorStop(0.55, '#e6ddca');
  grad.addColorStop(1, '#dbd3c1');

  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    const r = i % 2 === 1 ? innerR : i % 4 === 0 ? outerMain : outerDiag;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(130, 122, 108, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Butiran batu halus di seluruh permukaan (termasuk di atas bintang agar menyatu)
  for (let i = 0; i < 4500; i++) {
    const dark = rng() > 0.5;
    ctx.fillStyle = dark ? 'rgba(28, 32, 36, 0.14)' : 'rgba(255, 250, 240, 0.1)';
    ctx.fillRect(rng() * size, rng() * size, 3, 3);
  }

  // 3. Grid nat ubin kotak-kotak digambar DI ATAS seluruh lantai & bintang
  ctx.strokeStyle = 'rgba(28, 32, 36, 0.52)';
  ctx.lineWidth = 2.5;
  for (let col = 0; col <= cols; col++) {
    const x = col * cw;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    const y = r * ch;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // 4. Bingkai kanstin tepi putih bersih
  ctx.strokeStyle = '#eae7df';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Geometri 3 bidang bersilang untuk rumpun daun bertekstur alpha-cutout agar tampak rimbun dari segala arah. */
function createFoliageCardGeometry(size: number): THREE.BufferGeometry {
  const planes: THREE.PlaneGeometry[] = [
    new THREE.PlaneGeometry(size, size),
    new THREE.PlaneGeometry(size, size),
    new THREE.PlaneGeometry(size, size),
  ];
  planes[1].rotateY(Math.PI / 3);
  planes[2].rotateY((2 * Math.PI) / 3);
  // Gabungkan atribut posisi, normal, uv, dan indeks secara manual tanpa ketergantungan tambahan
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let vOffset = 0;
  for (const g of planes) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u.getX(i), u.getY(i));
    }
    const gi = g.index!;
    for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + vOffset);
    vOffset += p.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  merged.setIndex(idx);
  merged.computeBoundingSphere();
  return merged;
}

/** Geometri 2 bidang bersilang berbentuk X untuk rumpun rumput hias & bunga tepi. */
function createCrossCardGeometry(w: number, h: number): THREE.BufferGeometry {
  const a = new THREE.PlaneGeometry(w, h);
  const b = new THREE.PlaneGeometry(w, h);
  b.rotateY(Math.PI / 2);
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let off = 0;
  for (const g of [a, b]) {
    g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u.getX(i), u.getY(i));
    }
    const gi = g.index!;
    for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + off);
    off += p.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  merged.setIndex(idx);
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Membangun lanskap taman depan & samping Rumah Gadang PDIKM Padang Panjang:
 * - Hamparan rumput hijau, pelataran kolong, Alun-Alun Bintang Delapan, & jalan belah ketupat putih
 * - Vegetasi tropis realistis (rumpun daun alpha-cutout, rumput berbunga, roset agave/palem,
 *   pucuk merah berlapis, pohon hias bercabang, & cemara berdaun jarum)
 * - Pencahayaan malam: 2 lampu depan utama berdaya terang + 4 lampu taman samping + deretan bollard jalan
 */
export function buildGarden(siteRoot: THREE.Group, scene: THREE.Scene): GardenBuild {
  const garden = new THREE.Group();
  garden.name = 'pdikm-garden';
  siteRoot.add(garden);

  const rng = mulberry32(90210);
  const platTop = LAWN_TOP;

  // --- Material Dasar Taman ---
  const grassBaseTex = createGrassTexture();
  grassBaseTex.repeat.set(42, 42);
  const groundMaterial = new THREE.MeshStandardMaterial({ map: grassBaseTex, roughness: 0.98 });

  const lawnTex = createGrassTexture();
  lawnTex.repeat.set(14, 14);
  const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.96 });

  const kolongStoneMat = new THREE.MeshStandardMaterial({ color: '#c6c2b4', roughness: 0.94 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#e5e3db', roughness: 0.9 });
  const plazaMat = new THREE.MeshStandardMaterial({
    map: createStarPlazaTexture(Math.round((2 * PLAZA.halfX) / PLAZA.tile), Math.round((PLAZA.zMax - PLAZA.zMin) / PLAZA.tile)),
    roughness: 0.88,
  });

  /** Lempeng perkerasan dari daftar SITE_PAVING: dasarnya sedikit di bawah rumput. */
  const addPaving = (p: SitePaving, mat: THREE.Material) => {
    const bottom = platTop - 0.02;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.x[1] - p.x[0], p.top - bottom, p.z[1] - p.z[0]), mat);
    mesh.name = p.name;
    mesh.position.set((p.x[0] + p.x[1]) / 2, (p.top + bottom) / 2, (p.z[0] + p.z[1]) / 2);
    mesh.receiveShadow = true;
    garden.add(mesh);
    return mesh;
  };
  /**
   * Tekstur belah ketupat dengan perbandingan panjang/lebar petak yang sama seperti
   * sebelumnya; `aspect` = panjang satu petak motif dibagi lebar jalan.
   */
  const diamondMat = (p: SitePaving, alongX: boolean, aspect: number, roughness: number) => {
    const length = alongX ? p.x[1] - p.x[0] : p.z[1] - p.z[0];
    const width = alongX ? p.z[1] - p.z[0] : p.x[1] - p.x[0];
    const tex = createDiamondPathTexture(1, length / (width * aspect));
    if (alongX) {
      tex.center.set(0.5, 0.5);
      tex.rotation = Math.PI / 2;
    }
    return new THREE.MeshStandardMaterial({ map: tex, roughness });
  };

  // 1. Hamparan rumput utama di sekitar kompleks (world-scale)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(350, 350), groundMaterial);
  ground.name = 'garden-ground';
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.position.y = SITE.groundY;
  scene.add(ground);

  // 2. Teras taman hijau, sampai melewati jalan samping dan jalan belakang
  const { lawn } = SITE;
  const parkLawn = new THREE.Mesh(new THREE.BoxGeometry(2 * lawn.halfX, lawn.thickness, lawn.zMax - lawn.zMin), lawnMat);
  parkLawn.name = 'garden-park-lawn';
  parkLawn.position.set(0, platTop - lawn.thickness / 2, (lawn.zMin + lawn.zMax) / 2);
  parkLawn.receiveShadow = true;
  garden.add(parkLawn);

  // 3. Pelataran batu kolong + apron tangga masuk
  addPaving(pavingNamed('kolong-stone-terrace'), kolongStoneMat);
  addPaving(pavingNamed('stair-apron'), kolongStoneMat);

  // 4. Alun-Alun Tengah Bintang Delapan
  addPaving(pavingNamed('star-plaza'), plazaMat);

  // 5. Jalan Setapak Motif Belah Ketupat Putih
  const front = pavingNamed('front-diamond-walkway');
  addPaving(front, diamondMat(front, false, 1.026, 0.9));
  for (const side of [-1, 1]) {
    const cross = pavingNamed(`cross-diamond-walkway-${side}`);
    addPaving(cross, diamondMat(cross, true, 1.85, 0.9));
    const sidePath = pavingNamed(`side-walkway-${side}`);
    addPaving(sidePath, diamondMat(sidePath, false, 3.08, 0.92));
  }
  const back = pavingNamed('back-walkway');
  addPaving(back, diamondMat(back, true, 2.77, 0.92));

  // Kanstin putih di tepi depan pelataran kolong, dari apron tangga sampai ujung pelataran
  const curbHeight = 0.092;
  for (const side of [-1, 1]) {
    const length = KOLONG_PAD.halfX - STAIR_APRON.halfWidth;
    const curb = new THREE.Mesh(new THREE.BoxGeometry(length, curbHeight + 0.02, 0.14), curbMat);
    curb.position.set(side * (STAIR_APRON.halfWidth + length / 2), platTop + curbHeight / 2 - 0.01, KOLONG_PAD.halfZ);
    curb.receiveShadow = true;
    garden.add(curb);
  }

  // --- Material Vegetasi Realistis (Alpha-Cutout Leaf Clusters) ---
  const leafGreenMat = new THREE.MeshStandardMaterial({
    map: createLeafClusterTexture(['#2b5422', '#3a6b2b', '#4d8236', '#5e9541', '#23451b'], 101, 52),
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const leafBrightMat = new THREE.MeshStandardMaterial({
    map: createLeafClusterTexture(['#4a7c2d', '#629839', '#7db042', '#95bd49', '#3b6623'], 202, 48),
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const leafRedMat = new THREE.MeshStandardMaterial({
    map: createLeafClusterTexture(['#a8321e', '#c44426', '#d65c32', '#8f2618', '#52782c'], 303, 52),
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.84,
  });
  const leafMaroonMat = new THREE.MeshStandardMaterial({
    map: createLeafClusterTexture(['#591f2e', '#73293a', '#441623', '#8c3645', '#3c4f24'], 404, 46),
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const grassFlowerMat = new THREE.MeshStandardMaterial({
    map: createOrnamentalGrassTexture(true, 505),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  const grassPlainMat = new THREE.MeshStandardMaterial({
    map: createOrnamentalGrassTexture(false, 606),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  const pineFrondMat = new THREE.MeshStandardMaterial({
    map: createPineFrondTexture(),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.94 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#4c7a30', side: THREE.DoubleSide, roughness: 0.8 });
  const bladeVariegatedMat = new THREE.MeshStandardMaterial({ color: '#7ea23b', side: THREE.DoubleSide, roughness: 0.8 });

  const foliageCardGeo = createFoliageCardGeometry(1);
  const grassCardGeo = createCrossCardGeometry(0.65, 0.44);
  const dummy = new THREE.Object3D();

  // Helper: tambah instanced leaf clusters untuk performa tinggi (1 draw call per material)
  const greenClusters: [number, number, number, number][] = [];
  const brightClusters: [number, number, number, number][] = [];
  const redClusters: [number, number, number, number][] = [];
  const maroonClusters: [number, number, number, number][] = [];

  const pushClusterCloud = (
    target: [number, number, number, number][],
    cx: number,
    cy: number,
    cz: number,
    radiusX: number,
    radiusY: number,
    count: number,
    cardScale: number
  ) => {
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.6) * radiusX;
      const yOff = (rng() - 0.45) * radiusY * 2;
      target.push([
        cx + Math.cos(a) * r,
        cy + yOff,
        cz + Math.sin(a) * r,
        cardScale * (0.78 + rng() * 0.44),
      ]);
    }
  };

  // 6. Barisan Rumput Hias & Bunga Biru-Ungu di tepi jalan setapak & depan kolong (seperti foto referensi!)
  const flowerBorderSpots: [number, number, number][] = [];
  const plainGrassSpots: [number, number, number][] = [];
  // Ujung tiap baris dipetakan dari ujung baris lama; jarak antar-rumpun tetap seperti semula.
  for (const side of [-1, 1]) {
    // Mengapit jalan masuk depan (belah ketupat)
    for (let z = 24.47; z <= 37.59; z += 0.55) {
      flowerBorderSpots.push([side * 2.72, platTop, z]);
      plainGrassSpots.push([side * 3.35, platTop, z + 0.31]);
    }
    // Tepi depan petak rumput dalam, tepat di belakang plaza dan jalan melintang
    for (let x = 3.99; x <= 21.57; x += 0.72) {
      flowerBorderSpots.push([side * x, platTop, CROSS_PATH.z - CROSS_PATH.halfWidth - 0.25]);
    }
    // Tepi belakang petak rumput di depan pelataran kolong
    for (let x = 4.19; x <= 20.29; x += 0.85) {
      plainGrassSpots.push([side * x, platTop, 6.22]);
    }
  }
  const addGrassInstances = (spots: [number, number, number][], mat: THREE.Material, name: string) => {
    const inst = new THREE.InstancedMesh(grassCardGeo, mat, spots.length);
    inst.name = name;
    spots.forEach(([x, y, z], i) => {
      dummy.position.set(x + (rng() - 0.5) * 0.14, y, z + (rng() - 0.5) * 0.14);
      const s = (0.82 + rng() * 0.42) * plantScaleAt(x, z);
      dummy.scale.set(s, s * (0.85 + rng() * 0.35), s);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.castShadow = false;
    inst.receiveShadow = true;
    garden.add(inst);
  };
  addGrassInstances(flowerBorderSpots, grassFlowerMat, 'garden-flower-borders');
  addGrassInstances(plainGrassSpots, grassPlainMat, 'garden-ornamental-grass');

  // 7. Baris Semak Samping Berdaun (`SITE.shrubs`, selaras dengan collider Walk Mode)
  const sideHedge = SITE.shrubs;
  const hedgeStep = (sideHedge.zEnd - sideHedge.zStart) / (sideHedge.perSide - 1);
  for (let i = 0; i < sideHedge.perSide * 2; i++) {
    const side = i < sideHedge.perSide ? -1 : 1;
    const j = i % sideHedge.perSide;
    const sx = side * (sideHedge.x + sideHedge.wobble * Math.sin(j));
    const sz = sideHedge.zStart + j * hedgeStep;
    // Rumpun setinggi sekitar SITE.shrubs.height, berjari-jari SITE.shrubs.radius
    const k = plantScaleAt(sx, sz);
    pushClusterCloud(greenClusters, sx, platTop + 0.45 * k, sz, (sideHedge.radius - 0.05) * k, 0.2 * k, 5, 0.55 * k);
  }

  // 8. Semak Pucuk Merah Realistis (batang kayu + lapisan daun hijau bawah + pucuk merah atas + ring marun)
  const pucukSpots = ([
    [-9.35, 28.53, 1.05],
    [9.35, 28.53, 1.05],
    [-19.33, 27.91, 0.95],
    [19.33, 27.91, 0.95],
  ] as const).map(([x, z, sc]) => [x, z, sc * PLANT_SIZE.pucukMerah * plantScaleAt(x, z)] as const);
  for (const [i, [px, pz, sc]] of pucukSpots.entries()) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * sc, 0.08 * sc, 0.42 * sc, 6), trunkMat);
    stem.name = `pucuk-stem-${i}`;
    stem.position.set(px, platTop + 0.21 * sc, pz);
    stem.castShadow = true;
    garden.add(stem);
    // Ring tanaman marun rendah di dasar
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      maroonClusters.push([px + Math.cos(a) * 0.58 * sc, platTop + 0.14, pz + Math.sin(a) * 0.58 * sc, 0.42 * sc]);
    }
    pushClusterCloud(greenClusters, px, platTop + 0.44 * sc, pz, 0.42 * sc, 0.22 * sc, 7, 0.65 * sc);
    pushClusterCloud(redClusters, px, platTop + 0.84 * sc, pz, 0.36 * sc, 0.24 * sc, 9, 0.62 * sc);
  }

  // 9. Pohon Hias Bercabang (mirip pohon rindang di kanan depan kolong pada foto referensi!)
  const ornamentalTrees = ([
    [11.99, 8.45, 1.05, false],
    [-11.99, 8.45, 1.0, false],
    [17.74, 8.0, 0.85, true],
    [-17.74, 8.0, 0.85, true],
    [6.97, 7.77, 0.68, false],
    [-6.97, 7.77, 0.68, false],
  ] as const).map(([x, z, sc, reddish]) => [x, z, sc * PLANT_SIZE.ornamentalTree * plantScaleAt(x, z), reddish] as const);
  for (const [i, [tx, tz, sc, reddish]] of ornamentalTrees.entries()) {
    const tree = new THREE.Group();
    tree.name = `ornamental-tree-${i}`;
    tree.position.set(tx, platTop, tz);
    // Batang utama sedikit melengkung + 3 cabang
    const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.065 * sc, 0.11 * sc, 1.05 * sc, 7), trunkMat);
    mainTrunk.position.y = 0.52 * sc;
    mainTrunk.castShadow = true;
    tree.add(mainTrunk);

    const branches: [number, number, number][] = [
      [0.34, 1.25, 0.16],
      [-0.32, 1.32, 0.22],
      [0.08, 1.42, -0.32],
    ];
    for (const [bx, by, bz] of branches) {
      const p0 = new THREE.Vector3(0, 0.78 * sc, 0);
      const p1 = new THREE.Vector3(bx * sc, by * sc, bz * sc);
      const dir = p1.clone().sub(p0);
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * sc, 0.055 * sc, dir.length(), 6), trunkMat);
      br.position.copy(p0).add(p1).multiplyScalar(0.5);
      br.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      br.castShadow = true;
      tree.add(br);
      pushClusterCloud(
        reddish ? redClusters : greenClusters,
        tx + bx * sc,
        platTop + by * sc + 0.12 * sc,
        tz + bz * sc,
        0.48 * sc,
        0.3 * sc,
        6,
        0.78 * sc
      );
      pushClusterCloud(
        brightClusters,
        tx + bx * sc,
        platTop + by * sc + 0.25 * sc,
        tz + bz * sc,
        0.36 * sc,
        0.2 * sc,
        3,
        0.64 * sc
      );
    }
    garden.add(tree);
  }

  // 10. Roset Agave / Palem Hias Berdaun Melengkung (di-batch dengan InstancedMesh agar ringan)
  const rosetteBladeGeo = new THREE.PlaneGeometry(0.11, 0.56, 1, 4);
  {
    const p = rosetteBladeGeo.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const py = p.getY(v) + 0.28;
      const t = py / 0.56;
      p.setX(v, p.getX(v) * (1 - t * 0.82));
      p.setY(v, py * (1 - t * 0.22));
      p.setZ(v, t * t * 0.34);
    }
    rosetteBladeGeo.computeVertexNormals();
  }
  const rosetteSpots = ([
    [-6.57, 25.09, 0.95, true],
    [6.57, 25.09, 0.95, true],
    [-10.71, 24.16, 1.15, false],
    [10.71, 24.16, 1.15, false],
    [-14.86, 9.37, 1.0, false],
    [14.86, 9.37, 1.0, false],
    [-7.76, 10.28, 0.85, true],
    [7.76, 10.28, 0.85, true],
  ] as const).map(([x, z, sc, variegated]) => [x, z, sc * PLANT_SIZE.rosette * plantScaleAt(x, z), variegated] as const);
  const rosetteMatrices: { regular: THREE.Matrix4[]; variegated: THREE.Matrix4[] } = {
    regular: [],
    variegated: [],
  };
  const bladeDummy = new THREE.Object3D();
  bladeDummy.rotation.order = 'YXZ';
  for (const [rx, rz, sc, variegated] of rosetteSpots) {
    const target = variegated ? rosetteMatrices.variegated : rosetteMatrices.regular;
    for (let i = 0; i < 12; i++) {
      bladeDummy.position.set(rx, platTop + 0.02, rz);
      bladeDummy.rotation.set(0.28 + (i % 2) * 0.22, (i / 12) * Math.PI * 2 + rng() * 0.2, 0);
      bladeDummy.scale.setScalar(sc);
      bladeDummy.updateMatrix();
      target.push(bladeDummy.matrix.clone());
    }
  }
  for (const [key, mat] of [
    ['regular', bladeMat],
    ['variegated', bladeVariegatedMat],
  ] as const) {
    const list = rosetteMatrices[key];
    const inst = new THREE.InstancedMesh(rosetteBladeGeo, mat, list.length);
    inst.name = `garden-rosettes-${key}`;
    list.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.receiveShadow = true;
    garden.add(inst);
  }

  // Rumpun tanaman marun & semak hias rendah di sekitar taman dalam
  for (const [mx, mz] of [
    [-9.75, 9.82],
    [9.75, 9.82],
    [-19.81, 10.05],
    [19.81, 10.05],
  ]) {
    const k = plantScaleAt(mx, mz);
    pushClusterCloud(maroonClusters, mx, platTop + 0.26 * k, mz, 0.42 * k, 0.18 * k, 6, 0.58 * k);
  }

  // 11. Pohon Pinus / Cemara Realistis (daun jarum rimbun bertingkat, pucuk lancip, 1 InstancedMesh)
  const frondGeo = new THREE.PlaneGeometry(1, 1);
  frondGeo.translate(0, 0.5, 0);
  const cemaraSpots = ([
    [-29.4, -4.43, 1.15],
    [29.4, -3.54, 1.08],
    [-29.4, 7.08, 0.96],
    [29.4, 7.54, 0.98],
  ] as const).map(([x, z, sc]) => [x, z, sc * PLANT_SIZE.cemara * plantScaleAt(x, z)] as const);
  const pineFrondMatrices: THREE.Matrix4[] = [];
  const frondDummy = new THREE.Object3D();
  frondDummy.rotation.order = 'YXZ';
  for (const [i, [tx, tz, sc]] of cemaraSpots.entries()) {
    const totalH = 7.9 * sc;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * sc, 0.22 * sc, totalH, 7), trunkMat);
    trunk.name = `cemara-trunk-${i}`;
    trunk.position.set(tx, platTop + totalH / 2, tz);
    trunk.castShadow = true;
    garden.add(trunk);

    const tiers = 11;
    for (let tier = 0; tier < tiers; tier++) {
      const t = tier / (tiers - 1);
      const y = platTop + (1.15 + t * 6.35) * sc;
      const frondLen = 2.35 * Math.pow(1 - t * 0.84, 0.95) * sc;
      const count = Math.max(4, Math.round(8 - t * 4));
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2 + tier * 0.55;
        frondDummy.position.set(tx, y, tz);
        frondDummy.rotation.set(1.16 - t * 0.62, a, 0);
        frondDummy.scale.set(frondLen * 0.86, frondLen, 1);
        frondDummy.updateMatrix();
        pineFrondMatrices.push(frondDummy.matrix.clone());
      }
    }
    // Pucuk lancip di puncak pohon pinus (4 bidang jarum tegak bersilang meruncing ke ujung)
    for (let k = 0; k < 4; k++) {
      frondDummy.position.set(tx, platTop + 7.2 * sc, tz);
      frondDummy.rotation.set(0, (k / 4) * Math.PI, 0);
      frondDummy.scale.set(0.68 * sc, 1.55 * sc, 1);
      frondDummy.updateMatrix();
      pineFrondMatrices.push(frondDummy.matrix.clone());
    }
  }
  const pineFrondsInst = new THREE.InstancedMesh(frondGeo, pineFrondMat, pineFrondMatrices.length);
  pineFrondsInst.name = 'garden-pine-fronds';
  pineFrondMatrices.forEach((m, i) => pineFrondsInst.setMatrixAt(i, m));
  pineFrondsInst.receiveShadow = true;
  garden.add(pineFrondsInst);

  // 12. Pepohonan Rindang Latar Belakang (batang bercabang + awan daun alpha-cutout)
  const backTreeSpots = ([
    [-23.01, -16.57, 1.2],
    [-13.42, -18.63, 1.35],
    [13.42, -18.9, 1.3],
    [23.49, -16.57, 1.15],
  ] as const).map(([x, z, sc]) => [x, z, sc * PLANT_SIZE.backTree * plantScaleAt(x, z)] as const);
  for (const [i, [tx, tz, sc]] of backTreeSpots.entries()) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.3 * sc, 2.8 * sc, 7), trunkMat);
    trunk.name = `back-tree-trunk-${i}`;
    trunk.position.set(tx, SITE.groundY + 1.4 * sc, tz);
    trunk.castShadow = true;
    garden.add(trunk);
    pushClusterCloud(greenClusters, tx, SITE.groundY + 3.6 * sc, tz, 1.8 * sc, 1.15 * sc, 14, 1.9 * sc);
    pushClusterCloud(brightClusters, tx, SITE.groundY + 4.3 * sc, tz, 1.3 * sc, 0.75 * sc, 7, 1.55 * sc);
  }

  // Bangun 4 InstancedMesh daun (efisien: seluruh dedaunan taman hanya 4 draw call!)
  const emitLeafInstances = (
    list: [number, number, number, number][],
    mat: THREE.Material,
    name: string
  ) => {
    if (list.length === 0) return;
    const inst = new THREE.InstancedMesh(foliageCardGeo, mat, list.length);
    inst.name = name;
    list.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(s);
      dummy.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI * 2, (rng() - 0.5) * 0.35);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.castShadow = false;
    inst.receiveShadow = true;
    garden.add(inst);
  };
  emitLeafInstances(greenClusters, leafGreenMat, 'garden-leaves-green');
  emitLeafInstances(brightClusters, leafBrightMat, 'garden-leaves-bright');
  emitLeafInstances(redClusters, leafRedMat, 'garden-leaves-red');
  emitLeafInstances(maroonClusters, leafMaroonMat, 'garden-leaves-maroon');

  // --- 13. Pencahayaan Malam Taman: 2 Lampu Depan Utama + 4 Lampu Samping + Deretan Bollard ---
  const poleMat = new THREE.MeshStandardMaterial({ color: '#7e868c', roughness: 0.42, metalness: 0.6 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2b3036', roughness: 0.5, metalness: 0.55 });
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: '#fff8e3',
    emissive: '#ffca72',
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });
  // Kaca bollard memakai material sendiri agar bisa dinyalakan terpisah dari tiang lampu.
  const bollardGlassMat = lampHeadMat.clone();
  const glowTex = createGlowTexture();

  const nightLights: { light: THREE.PointLight; baseIntensity: number }[] = [];
  type Glow = { sprite: THREE.Sprite; baseOpacity: number };
  const postGlows: Glow[] = [];
  const bollardGlows: Glow[] = [];

  /**
   * Tambah tiang lampu taman melengkung dengan PointLight nyata dan halo cahaya hangat (tanpa kerucut).
   * (armDirX, armDirZ) adalah arah lengan; kepala lampu menggantung di atas jalan terdekat.
   */
  function addLampPost(
    name: string,
    x: number,
    z: number,
    height: number,
    armDirX: number,
    armDirZ: number,
    intensity: number,
    distance: number
  ) {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, platTop, z);

    // Dudukan dasar tiang
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.22, 8), darkMetalMat);
    base.position.y = 0.11;
    base.castShadow = true;
    group.add(base);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.18, 0),
      new THREE.Vector3(0, height * 0.72, 0),
      new THREE.Vector3(0, height * 0.92, 0),
      new THREE.Vector3(armDirX * 0.34, height * 1.03, armDirZ * 0.34),
      new THREE.Vector3(armDirX * 0.72, height, armDirZ * 0.72),
    ]);
    const pole = new THREE.Mesh(cappedTubeGeometry(curve, 20, 0.042, 6), poleMat);
    pole.castShadow = true;
    group.add(pole);

    const hx = armDirX * 0.76;
    const hy = height - 0.03;
    const hz = armDirZ * 0.76;

    // Tudung lampu atas + kaca pemancar bawah, memanjang searah lengan
    const headYaw = -Math.atan2(armDirZ, armDirX);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.18), darkMetalMat);
    cap.position.set(hx, hy + 0.04, hz);
    cap.rotation.y = headYaw;
    group.add(cap);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.15), lampHeadMat);
    head.position.set(hx, hy - 0.01, hz);
    head.rotation.y = headYaw;
    group.add(head);

    // PointLight nyata (opsional saat intensity > 0 agar shader tetap ringan di WebGL software)
    if (intensity > 0) {
      const light = new THREE.PointLight('#ffcf86', 0, distance, GARDEN_LAMP.decay);
      light.position.set(hx, hy - 0.18, hz);
      group.add(light);
      nightLights.push({ light, baseIntensity: intensity });
    }

    // Halo cahaya hangat pada bola lampu
    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ffda99',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(hx, hy - 0.06, hz);
    sprite.scale.set(1.45, 1.45, 1);
    group.add(sprite);
    postGlows.push({ sprite, baseOpacity: 0.92 });

    garden.add(group);
  }

  const { height: lampH, frontIntensity, frontDistance } = GARDEN_LAMP;
  // 2 Lampu Depan Utama di sudut depan plaza, lengan ke arah plaza (2 PointLight + halo cahaya)
  addLampPost('front-lamp-left', -10.15, 22.82, lampH, 1, 0, frontIntensity, frontDistance);
  addLampPost('front-lamp-right', 10.15, 22.82, lampH, -1, 0, frontIntensity, frontDistance);

  // 4 Lampu Taman Samping (tiang lampu + kepala emisif + halo cahaya terang tanpa menambah PointLight berat)
  // Depan: di belakang jalan melintang, lengan ke arah jalan melintang.
  const crossLampZ = CROSS_PATH.z - CROSS_PATH.halfWidth - 0.45;
  addLampPost('side-lamp-front-left', -22.21, crossLampZ, lampH, 0, 1, 0, 0);
  addLampPost('side-lamp-front-right', 22.21, crossLampZ, lampH, 0, 1, 0, 0);
  // Tengah: antara baris semak dan jalan samping, lengan ke arah jalan samping.
  const sideLampX = SIDE_PATH.x - SIDE_PATH.halfWidth - 0.45;
  addLampPost('side-lamp-mid-left', -sideLampX, 2.48, lampH, -1, 0, 0, 0);
  addLampPost('side-lamp-mid-right', sideLampX, 2.48, lampH, 1, 0, 0, 0);

  // Deretan Lampu Bollard Pendek di tepi jalan setapak belah ketupat (persis seperti foto referensi!)
  const bollardSpots: [number, number][] = [];
  // Jarak antar-bollard jalan samping; bagian jalan samping yang diperpanjang memakai jarak yang sama.
  const sideBollardStep = 7.05;
  for (const side of [-1, 1]) {
    // Sepanjang jalan masuk depan
    for (const z of [25.4, 29.15, 32.9, 36.65]) bollardSpots.push([side * (MAIN_PATH.halfWidth + 0.28), z]);
    // Sepanjang tepi belakang jalan melintang depan
    for (const x of [10.7, 15.5, 20.3]) bollardSpots.push([side * x, CROSS_PATH.z - CROSS_PATH.halfWidth - 0.08]);
    // Sepanjang jalur samping kiri & kanan, sampai sejajar ujung jalan utama
    // Bollard yang jatuh di persimpangan jalan melintang digeser ke tepi depan jalan itu.
    const crossFront = CROSS_PATH.z + CROSS_PATH.halfWidth;
    for (let z = -6.7; z < SIDE_PATH.zMax; z += sideBollardStep) {
      const atCrossing = Math.abs(z - CROSS_PATH.z) < CROSS_PATH.halfWidth + 0.3;
      bollardSpots.push([side * (SIDE_PATH.x - SIDE_PATH.halfWidth - 0.3), atCrossing ? crossFront + 0.3 : z]);
    }
  }
  const bollardBodyGeo = new THREE.BoxGeometry(0.11, 0.28, 0.11);
  const bollardGlassGeo = new THREE.BoxGeometry(0.1, 0.12, 0.1);
  const bollardCapGeo = new THREE.BoxGeometry(0.14, 0.035, 0.14);

  for (const [i, [bx, bz]] of bollardSpots.entries()) {
    const b = new THREE.Group();
    b.name = `garden-bollard-${i}`;
    b.position.set(bx, platTop, bz);

    const body = new THREE.Mesh(bollardBodyGeo, darkMetalMat);
    body.position.y = 0.14;
    body.castShadow = true;
    b.add(body);

    const glass = new THREE.Mesh(bollardGlassGeo, bollardGlassMat);
    glass.position.y = 0.34;
    b.add(glass);

    const cap = new THREE.Mesh(bollardCapGeo, darkMetalMat);
    cap.position.y = 0.415;
    b.add(cap);

    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ffcf7d',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glow = new THREE.Sprite(glowMat);
    glow.position.y = 0.34;
    glow.scale.set(0.68, 0.68, 1);
    b.add(glow);
    bollardGlows.push({ sprite: glow, baseOpacity: 0.78 });

    garden.add(b);
  }

  const glow = (material: THREE.MeshStandardMaterial, sprites: Glow[], level: number) => {
    material.emissiveIntensity = level > 0.01 ? 0.3 + level * 3.2 : 0;
    for (const { sprite, baseOpacity } of sprites) {
      sprite.visible = level > 0.01; // sprite bukan lampu: menyembunyikannya tidak mengompilasi shader
      sprite.material.opacity = baseOpacity * level;
    }
  };

  function updateLamps(taman: number, jalan: number) {
    glow(lampHeadMat, postGlows, taman);
    for (const { light, baseIntensity } of nightLights) light.intensity = baseIntensity * taman;
    glow(bollardGlassMat, bollardGlows, jalan);
  }

  return { lampMaterials: [lampHeadMat, bollardGlassMat], groundMaterial, updateLamps };
}
