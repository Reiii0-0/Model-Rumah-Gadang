import { Box3, Vector3 } from 'three';
import type { FurnitureBounds } from '../model/interior';
import {
  ANJUANG,
  ANJUANG_EDGE_X,
  ANJUANG_FLOOR_TOP,
  ANJUANG_RISE,
  BEAM_BOTTOM,
  COLUMN,
  DOOR,
  FLOOR_TOP,
  HALF_DEPTH,
  HALL_HALF,
  INNER_LINING,
  PORCH,
  PORCH_ROOF,
  RANGKIANG,
  RANGKIANG_BASE_Y,
  RANGKIANG_SCALE,
  SHOULDER,
  SITE,
  LAWN_TOP,
  SITE_PAVING,
  SITE_SCALE,
  SKIRT,
  STAIRS,
  THRESHOLD,
  THRESHOLD_TOP,
  TIE_BEAM,
  WALL,
  WING_END,
  WING_HALF_DEPTH,
  anjuangRailSpans,
  anjuangStepTop,
  anjuangStepX,
  inWing,
  skirtBays,
  stepCenterZ,
  stepTop,
  supports,
  wallTopAt,
} from '../model/layout';
import type { Pose } from './controller';
import { STEP_HEIGHT } from './collision';
import type { Collidable, WalkWorld } from './types';

/**
 * Dunia jalan Rumah Gadang PDIKM: collider AABB + fungsi tinggi pijakan, dalam meter dunia.
 *
 * Tampak atas dapat dilihat pada docs/denah-model.svg, yang diturunkan dari geometri.
 * Tangga berada di +Z. Anjuang menjorok di kedua ujung sumbu X.
 *
 * Kolong (tanah = puncak platform) terbuka di bawah aula dan serambi: tiang menghalangi,
 * dasar balok KOLONG_CLEAR di atas tanah. Lantai di atasnya tidak bisa dicapai dari bawah
 * karena getGroundHeight hanya memilih permukaan dalam STEP_HEIGHT.
 *
 * Rumah memakai ukuran layout.ts apa adanya. Halaman, semak, dan rangkiang memakai satuan
 * site, jadi dikalikan SITE_SCALE di sini.
 *
 * Murni data (Box3 + fungsi), tanpa mesh dan WebGL, supaya bisa diuji headless.
 */

/** Batas dunia (satuan site): dinding tak terlihat. */
const WORLD_HALF = 25 * SITE_SCALE.xz;
/** Cincin ukir pada tiang di dalam rumah, lebih lebar dari tiangnya. */
const COLUMN_BAND = 0.36;
/** Puncak pegangan tangga tertinggi, sama dengan house.ts. */
const STAIR_RAIL_TOP = stepTop(STAIRS.steps - 1) + STAIRS.rail.height + 0.05;

const site = (v: number) => v * SITE_SCALE.xz;

// --- Tangga --------------------------------------------------------------------------
const stairFootEdge = stepCenterZ(0) + STAIRS.depth / 2;
const stairTopEdge = stepCenterZ(STAIRS.steps - 1) - STAIRS.depth / 2;

export interface HouseWalkWorld extends WalkWorld {
  /** Titik muncul: di jalan setapak, menghadap rumah. */
  spawn: Required<Pose>;
  /**
   * Apakah pemain di (x, z) dengan kaki di `feet` berada di dalam aula/anjuang (untuk mode
   * lampu interior)? Berdiri di kolong, di bawah aula, bukan di dalam.
   */
  isIndoors(x: number, z: number, feet: number): boolean;
}

export interface HouseWalkWorldOptions {
  furniture: readonly FurnitureBounds[];
  /** Collider tambahan yang dikelola di luar, mis. daun pintu (doorColliders.ts). */
  extra?: readonly Collidable[];
}

export function buildHouseWalkWorld(opts: HouseWalkWorldOptions): HouseWalkWorld {
  const collidables: Collidable[] = [];
  const add = (name: string, min: [number, number, number], max: [number, number, number]) => {
    collidables.push({ name, enabled: true, box: new Box3(new Vector3(...min), new Vector3(...max)) });
  };
  /** Tambah kotak dan cerminannya di sumbu X (xMin, xMax di sisi +X). */
  const addMirrored = (name: string, xMin: number, xMax: number, y: [number, number], z: [number, number]) => {
    add(`${name} kanan`, [xMin, y[0], z[0]], [xMax, y[1], z[1]]);
    add(`${name} kiri`, [-xMax, y[0], z[0]], [-xMin, y[1], z[1]]);
  };

  // --- Batas dunia -------------------------------------------------------------------
  const w = WORLD_HALF;
  add('batas belakang', [-w, -1, -w - 1], [w, 10, -w]);
  add('batas depan', [-w, -1, w], [w, 10, w + 1]);
  add('batas kiri', [-w - 1, -1, -w], [-w, 10, w]);
  add('batas kanan', [w, -1, -w], [w + 1, 10, w]);

  // --- Halaman (satuan site) -----------------------------------------------------------
  const hedge = SITE.shrubs;
  const hedgeZ: [number, number] = [hedge.zStart - hedge.radius, hedge.zEnd + hedge.radius];
  // Semak digambar dengan goyangan x ±wobble; kotaknya mencakup goyangan itu.
  addMirrored('semak', hedge.x - hedge.wobble - hedge.radius, hedge.x + hedge.wobble + hedge.radius, [-1, LAWN_TOP + hedge.height], hedgeZ);

  // Empat Rangkiang: 4 tiang sudut menghalangi, kolong di antaranya tetap terbuka.
  // Ukuran rangkiang dalam satuan model, dikali RANGKIANG_SCALE di atas RANGKIANG_BASE_Y.
  const rk = (v: number) => v * RANGKIANG_SCALE;
  const rkY = (v: number) => RANGKIANG_BASE_Y + rk(v);
  const rkHalfP = rk(RANGKIANG.pillar.size / 2);
  const rkBodyTop = rkY(RANGKIANG.kolongClear + RANGKIANG.beamDepth + RANGKIANG.body.height + 0.16);
  const rkHalfW = rk(RANGKIANG.body.topW / 2);
  const rkHalfD = rk(RANGKIANG.body.topD / 2);
  const rkZ = RANGKIANG.z;
  for (const [idx, rx] of RANGKIANG.positionsX.entries()) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = rx + sx * rk(RANGKIANG.pillar.offsetX);
        const pz = rkZ + sz * rk(RANGKIANG.pillar.offsetZ);
        add(`tiang rangkiang ${idx + 1} (${sx},${sz})`, [px - rkHalfP, -1, pz - rkHalfP], [px + rkHalfP, rkY(RANGKIANG.kolongClear), pz + rkHalfP]);
      }
    }
    add(`badan rangkiang ${idx + 1}`, [rx - rkHalfW, rkY(RANGKIANG.kolongClear), rkZ - rkHalfD], [rx + rkHalfW, rkBodyTop, rkZ + rkHalfD]);
  }

  // --- Badan rumah -------------------------------------------------------------------
  // Panggung: slab dari dasar balok sampai puncak lantai. Dari kolong dasarnya di atas
  // kepala, jadi tidak menghalangi; dari lantai puncaknya = kaki pemain, jadi diabaikan.
  // Panggung anjuang lebih tinggi ANJUANG_RISE: dari aula ia menjadi riser yang menghalangi.
  add('panggung', [-HALL_HALF, BEAM_BOTTOM, -HALF_DEPTH], [HALL_HALF, FLOOR_TOP, HALF_DEPTH]);
  addMirrored('panggung anjuang', ANJUANG_EDGE_X, WING_END, [BEAM_BOTTOM + ANJUANG_RISE, ANJUANG_FLOOR_TOP], [-WING_HALF_DEPTH, WING_HALF_DEPTH]);
  const porchFloorZ: [number, number] = [WALL.z + WALL.thickness / 2, PORCH.zMax];
  add('lantai serambi', [-PORCH.halfWidth, BEAM_BOTTOM, porchFloorZ[0]], [PORCH.halfWidth, PORCH.top, porchFloorZ[1]]);

  // Kolong: tiang dari tanah sampai dasar balok. Umpak batu lebih rendah dari STEP_HEIGHT.
  const c = COLUMN.size / 2;
  for (const { x, z } of supports)
    add(`tiang kolong ${x},${z}`, [x - c, -1, z - c], [x + c, BEAM_BOTTOM + (inWing(x) ? ANJUANG_RISE : 0), z + c]);
  const post = PORCH.post;
  addMirrored('tiang serambi', post.x - post.size / 2, post.x + post.size / 2, [-1, PORCH_ROOF.eaveY], [post.z - post.size / 2, post.z + post.size / 2]);
  // Serambi tanpa dinding samping: pagar rendah menutup kedua sisi yang terbuka.
  addMirrored('pagar sisi serambi', PORCH.rail.x - PORCH.rail.width / 2, PORCH.rail.x + PORCH.rail.width / 2,
    [PORCH.top, PORCH.top + PORCH.rail.height], [WALL.z, post.z]);

  // Dinding: dari muka lapisan bambu dalam sampai muka luar dinding.
  const outer = (line: number) => line + WALL.thickness / 2;
  const hallY: [number, number] = [FLOOR_TOP, wallTopAt(0)];
  const wingY: [number, number] = [ANJUANG_FLOOR_TOP, wallTopAt(WING_END)];
  add('dinding belakang', [-HALL_HALF, hallY[0], -outer(WALL.z)], [HALL_HALF, hallY[1], -INNER_LINING.faceZ]);
  // Dinding depan berlubang selebar daun pintu; ambangnya ditangani tinggi pijakan.
  add('dinding depan kiri', [-HALL_HALF, hallY[0], INNER_LINING.faceZ], [-DOOR.hingeX, hallY[1], outer(WALL.z)]);
  add('dinding depan kanan', [DOOR.hingeX, hallY[0], INNER_LINING.faceZ], [HALL_HALF, hallY[1], outer(WALL.z)]);
  // Dinding bahu di x = ±HALL_HALF, antara dinding anjuang dan fasad, di depan dan belakang.
  const liningDepth = HALF_DEPTH - INNER_LINING.faceZ;
  for (const side of [-1, 1]) {
    const z: [number, number] = side > 0 ? [SHOULDER.zMin, outer(SHOULDER.zMax)] : [-outer(SHOULDER.zMax), -SHOULDER.zMin];
    addMirrored(`dinding bahu ${side > 0 ? 'depan' : 'belakang'}`, HALL_HALF - liningDepth, outer(HALL_HALF), hallY, z);
  }
  addMirrored('dinding anjuang depan', HALL_HALF, outer(WING_END), wingY, [INNER_LINING.faceWingZ, outer(WALL.wingZ)]);
  addMirrored('dinding anjuang belakang', HALL_HALF, outer(WING_END), wingY, [-outer(WALL.wingZ), -INNER_LINING.faceWingZ]);
  addMirrored('dinding ujung', INNER_LINING.faceEndX, outer(WING_END), wingY, [-WING_HALF_DEPTH, WING_HALF_DEPTH]);

  // Tiang di dalam rumah, dengan cincin ukir, dari lantai sampai balok tarik.
  const h = COLUMN_BAND / 2;
  for (const { x, z } of supports) {
    const floor = inWing(x) ? ANJUANG_FLOOR_TOP : FLOOR_TOP;
    add(`tiang ${x},${z}`, [x - h, floor, z - h], [x + h, TIE_BEAM.top + (inWing(x) ? ANJUANG_RISE : 0), z + h]);
  }

  // Pagar anjuang di tepi panggung, dengan celah di atas undakan.
  const railX: [number, number] = [ANJUANG.rail.x - 0.05, ANJUANG.rail.x + 0.05];
  for (const [z0, z1] of anjuangRailSpans())
    addMirrored(`pagar anjuang ${z0 < 0 ? 'belakang' : 'depan'}`, railX[0], railX[1], [ANJUANG_FLOOR_TOP, ANJUANG_FLOOR_TOP + ANJUANG.rail.height], [z0, z1]);

  // --- Serambi dan tangga ------------------------------------------------------------
  // Anak tangga: blok batu padat dari tanah. Dari anak tangga di bawahnya puncaknya hanya
  // satu rise di atas kaki, jadi bisa dinaiki; dari kolong blok teratas menutup ruang.
  for (let i = 0; i < STAIRS.steps; i++) {
    const z0 = stepCenterZ(i) - STAIRS.depth / 2;
    add(`anak tangga ${i + 1}`, [-STAIRS.width / 2, -1, z0], [STAIRS.width / 2, stepTop(i), z0 + STAIRS.depth]);
  }
  // Pipi dan pegangan tangga: satu kotak tegak setinggi pegangan (pegangan aslinya miring).
  const cheekX: [number, number] = [STAIRS.cheek.x - STAIRS.cheek.width / 2, STAIRS.cheek.x + STAIRS.cheek.width / 2];
  addMirrored('pipi tangga', cheekX[0], cheekX[1], [-1, STAIR_RAIL_TOP], [stairTopEdge, stairFootEdge]);

  // Ujung skirt ukir menggantung sampai SKIRT.tipY di depan tiap tiang fasad. Hanya jalur
  // selebar lowHalfWidth di tiang itu yang lebih rendah dari kepala; di antara tiang bebas.
  const skirtZ: [number, number] = [WALL.thickness / 2 + SKIRT.offset - 0.02, WALL.thickness / 2 + SKIRT.offset + 0.12];
  const tipY: [number, number] = [SKIRT.tipY - 0.03, BEAM_BOTTOM];
  for (const front of [true, false]) {
    const s = front ? 1 : -1;
    const z = [WALL.z + skirtZ[0], WALL.z + skirtZ[1]].map((v) => s * v).sort((a, b) => a - b) as [number, number];
    for (const x of new Set(skirtBays(front).flat()))
      add(`ujung skirt ${x},${s}`, [x - SKIRT.lowHalfWidth, tipY[0], z[0]], [x + SKIRT.lowHalfWidth, tipY[1], z[1]]);
    for (const sign of [-1, 1]) {
      const x = [HALL_HALF + skirtZ[0], HALL_HALF + skirtZ[1]].map((v) => sign * v).sort((a, b) => a - b) as [number, number];
      for (const zc of [SHOULDER.zMin, SHOULDER.zMax])
        add(`ujung skirt bahu ${sign},${s * zc}`, [x[0], tipY[0], s * zc - SKIRT.lowHalfWidth], [x[1], tipY[1], s * zc + SKIRT.lowHalfWidth]);
    }
  }

  // --- Interior ----------------------------------------------------------------------
  for (const f of opts.furniture) collidables.push({ name: f.name, enabled: true, box: f.box.clone() });
  if (opts.extra) collidables.push(...opts.extra);

  // --- Tinggi pijakan ----------------------------------------------------------------
  // Permukaan pijakan di atas tanah, masing-masing persegi panjang datar di bidang XZ.
  const surfaces: Surface[] = [];
  const surface = (name: string, x: [number, number], z: [number, number], top: number) => surfaces.push({ name, x, z, top });
  surface('aula', [-HALL_HALF, HALL_HALF], [-INNER_LINING.faceZ, INNER_LINING.faceZ], FLOOR_TOP);
  for (const s of [-1, 1]) {
    const xs = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
    for (let i = 0; i < ANJUANG.steps.count; i++) {
      const [x0, x1] = anjuangStepX(i);
      surface(`undakan anjuang ${s}-${i + 1}`, xs(x0, x1), [-ANJUANG.steps.halfWidth, ANJUANG.steps.halfWidth], anjuangStepTop(i));
    }
    surface(`anjuang ${s}`, xs(ANJUANG_EDGE_X, INNER_LINING.faceEndX), [-INNER_LINING.faceWingZ, INNER_LINING.faceWingZ], ANJUANG_FLOOR_TOP);
  }
  // Ambang pintu: naik satu langkah rendah, lalu turun lagi ke lantai serambi atau aula.
  surface('ambang', [-DOOR.hingeX, DOOR.hingeX], [THRESHOLD.zMin, THRESHOLD.zMax], THRESHOLD_TOP);
  surface('serambi', [-PORCH.halfWidth, PORCH.halfWidth], [WALL.z, PORCH.zMax], PORCH.top);
  for (let i = 0; i < STAIRS.steps; i++) {
    const z0 = stepCenterZ(i) - STAIRS.depth / 2;
    surface(`anak tangga ${i + 1}`, [-STAIRS.width / 2, STAIRS.width / 2], [z0, z0 + STAIRS.depth], stepTop(i));
  }
  for (const [idx, rx] of RANGKIANG.positionsX.entries()) {
    const { width, depth, topY } = RANGKIANG.pad;
    surface(
      `alas rangkiang ${idx + 1}`,
      [rx - (width / 2) * RANGKIANG_SCALE, rx + (width / 2) * RANGKIANG_SCALE],
      [RANGKIANG.z - (depth / 2) * RANGKIANG_SCALE, RANGKIANG.z + (depth / 2) * RANGKIANG_SCALE],
      RANGKIANG_BASE_Y + topY * RANGKIANG_SCALE
    );
  }

  function getGroundHeight(x: number, z: number, feet = Infinity): number {
    // Permukaan tertinggi di (x, z) yang bisa dicapai dari kaki sekarang. Tanah selalu ada.
    let best = siteHeight(x, z);
    const reach = feet + STEP_HEIGHT;
    for (const s of surfaces) {
      if (s.top > best && s.top <= reach && x >= s.x[0] && x <= s.x[1] && z >= s.z[0] && z <= s.z[1]) best = s.top;
    }
    return best;
  }

  /** Kaki pada lantai rumah, bukan di kolong. */
  const onFloor = FLOOR_TOP - 0.1;
  function isIndoors(x: number, z: number, feet: number): boolean {
    if (feet < onFloor) return false;
    const ax = Math.abs(x), az = Math.abs(z);
    if (ax <= HALL_HALF) return az < INNER_LINING.faceZ;
    return ax < INNER_LINING.faceEndX && az < INNER_LINING.faceWingZ;
  }

  return {
    collidables,
    interactables: [],
    getGroundHeight,
    isIndoors,
    spawn: { x: 0, z: site(14), yaw: 0, feet: 0 },
  };
}

interface Surface {
  name: string;
  x: [number, number];
  z: [number, number];
  top: number;
}

/** Tanah, teras rumput, dan perkerasan taman (SITE_PAVING, sama dengan garden.ts). */
function siteHeight(x: number, z: number): number {
  let top = -Infinity;
  for (const p of SITE_PAVING) {
    if (p.top > top && x >= p.x[0] && x <= p.x[1] && z >= p.z[0] && z <= p.z[1]) top = p.top;
  }
  if (top > -Infinity) return top;
  const { lawn } = SITE;
  if (Math.abs(x) <= lawn.halfX && z >= lawn.zMin && z <= lawn.zMax) return LAWN_TOP;
  return SITE.groundY;
}
