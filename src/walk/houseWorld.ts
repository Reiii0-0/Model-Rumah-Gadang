import { Box3, Vector3 } from 'three';
import type { FurnitureBounds } from '../model/interior';
import {
  apronLift, frontBays, supports, WING_EDGE,
  ANJUANG,
  ANJUANG_FLOOR_TOP,
  COLUMN,
  FLOOR,
  FLOOR_LIFT,
  FLOOR_TOP,
  FRONT_OPENING,
  HALL_FLOOR_TOP,
  INNER_LINING,
  MODEL_SCALE_XZ,
  MODEL_SCALE_Y,
  scaleToModelInPlace,
  scaleToWorldInPlace,
  KOLONG_CLEAR,
  PORCH,
  PORCH_TOP,
  RANGKIANG,
  SITE,
  SKIRT,
  STAIRS,
  WALL,
  stepCenterZ,
  stepTop,
  skirtBays,
  topOf,
} from '../model/layout';
import type { Pose } from './controller';
import { STEP_HEIGHT } from './collision';
import type { Collidable, WalkWorld } from './types';

/**
 * Dunia jalan Rumah Gadang PDIKM: collider AABB + fungsi tinggi pijakan.
 *
 * Tampak atas dapat dilihat pada docs/denah-model.svg, yang diturunkan dari geometri.
 * Tangga berada di +Z. Anjuang menjorok di kedua ujung sumbu X.
 *
 * Kolong (tanah, kaki ~0.07) terbuka di bawah aula dan serambi: tiang dan penyangga
 * serambi menghalangi, dasar balok 2.0 m di atas kepala. Lantai di atasnya tidak bisa
 * dicapai dari bawah karena getGroundHeight hanya memilih permukaan dalam STEP_HEIGHT.
 *
 * Murni data (Box3 + fungsi), tanpa mesh dan WebGL, supaya bisa diuji headless.
 * Semua ukuran arsitektur dibaca dari layout.ts, yang juga dipakai house.ts untuk menggambar.
 */

/** Batas dunia: dinding tak terlihat. Kabut mulai di 65 m, jadi tepinya tidak terlihat. */
const WORLD_HALF = 25;
/** Tepi luar badan rumah, termasuk tiang sudut fasad dan ukiran kolong. */
const HOUSE_OUTER = { x: 11.25, z: WALL.z } as const;
/** Puncak dinding (bawah frieze atas). Cukup di atas kepala dari lantai mana pun. */
const WALL_TOP = 5.4;
/** Tiang di dalam rumah dibungkus cincin ukir selebar ini, setinggi dada. */
const COLUMN_BAND = 0.33;
/** Pegangan tangga tertinggi (ujung atas pipa pegangan + 0.1), sama dengan house.ts. */
const STAIR_RAIL_TOP = stepTop(STAIRS.steps - 1) + STAIRS.rail.topRise + 0.1;



// --- Tangga --------------------------------------------------------------------------
// Tiap anak tangga adalah permukaan pijakan datar sekaligus collider blok padat. Kaki naik
// per rise 0.2 m (< STEP_HEIGHT); tinggi mata dihaluskan controller, jadi tetap terasa landai.
const stairFootEdge = stepCenterZ(0) + STAIRS.depth / 2;
const stairTopEdge = stepCenterZ(STAIRS.steps - 1) - STAIRS.depth / 2;

/**
 * Bagian rumah di atas lantai dimodelkan relatif terhadap lantai lalu diangkat FLOOR_LIFT
 * (lihat layout.ts); tiang kolong dan tangga tetap di tanah. Semua collider dan tinggi
 * pijakan bagian atas lewat helper ini, sehingga mengikuti geometri yang terangkat.
 */
export const lifted = (y: number) => y + FLOOR_LIFT;
/** Salinan kotak yang digeser FLOOR_LIFT, untuk kotak yang diukur di ruang lantai. */
export const liftedBox = (box: Box3) => box.clone().translate(new Vector3(0, FLOOR_LIFT, 0));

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
  add('batas belakang', [-w, -1, -w - 1], [w, 4, -w]);
  add('batas depan', [-w, -1, w], [w, 4, w + 1]);
  add('batas kiri', [-w - 1, -1, -w], [-w, 4, w]);
  add('batas kanan', [w, -1, -w], [w + 1, 4, w]);

  // --- Halaman -----------------------------------------------------------------------
  const hedge = SITE.shrubs;
  const hedgeZ: [number, number] = [hedge.zStart - hedge.radius, hedge.zStart + (hedge.perSide - 1) * hedge.zStep + hedge.radius];
  // Semak digambar dengan goyangan x ±0.16 m; kotaknya mencakup goyangan itu.
  addMirrored('semak', hedge.x - 0.16 - hedge.radius, hedge.x + 0.16 + hedge.radius, [-1, 0.8], hedgeZ);

  // Empat Rangkiang (lumbung) di halaman depan: 4 tiang sudut menghalangi, kolong di antaranya
  // tetap terbuka setinggi RANGKIANG.kolongClear (~2,4 m) agar pengunjung bisa berdiri di bawahnya.
  const rkHalfP = RANGKIANG.pillar.size / 2;
  const rkBodyTop = RANGKIANG.kolongClear + RANGKIANG.beamDepth + RANGKIANG.body.height + 0.16;
  const rkHalfW = RANGKIANG.body.topW / 2;
  const rkHalfD = RANGKIANG.body.topD / 2;
  for (const [idx, rx] of RANGKIANG.positionsX.entries()) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = rx + sx * RANGKIANG.pillar.offsetX;
        const pz = RANGKIANG.z + sz * RANGKIANG.pillar.offsetZ;
        add(`tiang rangkiang ${idx + 1} (${sx},${sz})`, [px - rkHalfP, -1, pz - rkHalfP], [px + rkHalfP, RANGKIANG.kolongClear, pz + rkHalfP]);
      }
    }
    add(`badan rangkiang ${idx + 1}`, [rx - rkHalfW, RANGKIANG.kolongClear, RANGKIANG.z - rkHalfD], [rx + rkHalfW, rkBodyTop, RANGKIANG.z + rkHalfD]);
  }

  // --- Badan rumah -------------------------------------------------------------------
  // Panggung: slab dari dasar balok sampai puncak lantai. Dari kolong dasarnya (2.0 m) di atas
  // kepala, jadi tidak menghalangi; dari lantai puncaknya = kaki pemain, jadi diabaikan.
  add('panggung', [-WING_EDGE,KOLONG_CLEAR,-WALL.z],[WING_EDGE,lifted(FLOOR_TOP),WALL.z]);
  for(const bay of frontBays.filter(b=>b.x>0 && b.wallZ===ANJUANG.wallZ))
    addMirrored('panggung anjuang',bay.x-bay.width/2,bay.x+bay.width/2,
      [KOLONG_CLEAR+apronLift(bay.x),lifted(ANJUANG_FLOOR_TOP)],[-ANJUANG.wallZ,ANJUANG.wallZ]);
  // Lantai serambi: slab papan serambi; di bawahnya terbuka (hanya tiang penyangga).
  const [landW, landH, landD] = PORCH.landing.size;
  const [, landY, landZ] = PORCH.landing.center;
  const porchX = landW / 2;
  const porchZ: [number, number] = [landZ - landD / 2, landZ + landD / 2];
  add('lantai serambi', [-porchX, lifted(landY - landH / 2), porchZ[0]], [porchX, lifted(PORCH_TOP), porchZ[1]]);

  // Kolong: tiang dan tiang penyangga serambi dari tanah sampai dasar balok. Umpak batu
  // (0.24 m) lebih rendah dari STEP_HEIGHT, jadi cukup batang tiangnya.
  const c = COLUMN.size / 2;
  for (const {x,z} of supports)
    add(`tiang kolong ${x},${z}`,[x-c,-1,z-c],[x+c,KOLONG_CLEAR,z+c]);
  for (const side of [-1, 1]) {
    const px = side * PORCH.pillar.x;
    add(`penyangga serambi ${side}`, [px - 0.125, -1, PORCH.pillar.z - 0.15], [px + 0.125, lifted(landY - landH / 2), PORCH.pillar.z + 0.15]);
  }

  // Dinding fasad: dari lapisan bambu dalam sampai muka luar dinding. Dinding depan
  // berlubang selebar FRONT_OPENING; ambang (sill) di lubang itu ditangani tinggi pijakan.
  const wallOuterZ = WALL.z + WALL.thickness / 2;
  const liningZ = INNER_LINING.z - 0.015;
  const wallY: [number, number] = [lifted(FLOOR_TOP), lifted(WALL_TOP)];
  add('dinding belakang', [-WING_EDGE, wallY[0], -wallOuterZ], [WING_EDGE, wallY[1], -liningZ]);
  add('dinding depan kiri', [-WING_EDGE, wallY[0], liningZ], [FRONT_OPENING.xMin, wallY[1], wallOuterZ]);
  add('dinding depan kanan', [FRONT_OPENING.xMax, wallY[0], liningZ], [WING_EDGE, wallY[1], wallOuterZ]);
  const wingInsideZ=ANJUANG.wallZ-(WALL.z-liningZ);
  for (const side of [-1,1]) {
    const bounds=(a:number,b:number):[number,number]=>side>0?[a,b]:[-b,-a];
    addMirrored('dinding anjuang',WING_EDGE,HOUSE_OUTER.x,wallY,bounds(wingInsideZ,ANJUANG.wallZ+WALL.thickness/2));
    addMirrored('dinding bahu',WING_EDGE-WALL.thickness/2,WING_EDGE+WALL.thickness/2,wallY,bounds(wingInsideZ,wallOuterZ));
  }
  const endInnerX = INNER_LINING.endX - 0.015;
  addMirrored('dinding ujung', endInnerX, HOUSE_OUTER.x, wallY, [-ANJUANG.wallZ, ANJUANG.wallZ]);

  // Tiang di atas lantai, dengan cincin ukir. Bagian di kolong ditambahkan terpisah di atas.
  const columnTop = topOf(COLUMN.centerY, COLUMN.height);
  const h = COLUMN_BAND / 2;
  for (const {x,z,rise} of supports)
    add(`tiang ${x},${z}`,[x-h,lifted(FLOOR_TOP),z-h],[x+h,lifted(columnTop+rise),z+h]);

  // Anjuang: riser + pagar digabung menjadi satu kotak per bentang pagar. Dari aula ia
  // menghalangi (riser 0.51 m > STEP_HEIGHT); dari anjuang pagarnya yang menghalangi.
  // Di celah pagar tidak ada collider: undakan tengah ditangani tinggi pijakan.
  const { riser, rail, step } = ANJUANG;
  const riserX: [number, number] = [riser.x - riser.width / 2, riser.x + riser.width / 2];
  const railTop = rail.topY + rail.topHeight / 2;
  const [spanBack, spanFront] = rail.spans;
  const anjuangX = step.x + step.size[0] / 2;
  addMirrored('pagar anjuang belakang', riserX[0], riserX[1], [lifted(FLOOR_TOP), lifted(railTop)], [-ANJUANG.wallZ, spanBack[1]]);
  addMirrored('pagar anjuang depan', riserX[0], riserX[1], [lifted(FLOOR_TOP), lifted(railTop)], [spanFront[0], ANJUANG.wallZ]);

  // --- Serambi dan tangga ------------------------------------------------------------
  // Solid panelled passage sides, including the inner lining and outer ornament.
  addMirrored(
    'dinding sisi serambi',
    PORCH.sideWall.innerX,
    PORCH.sideWall.outerX,
    [lifted(FLOOR_TOP), lifted(PORCH.sideWall.topY)],
    [PORCH.sideWall.zMin, PORCH.sideWall.zMax],
  );
  // Tiang dan panel ukir serambi mengapit pintu.
  const pillar = PORCH.pillar;
  const panel = PORCH.sidePanel;
  addMirrored(
    'tiang serambi',
    panel.x - panel.size[0] / 2,
    pillar.x + pillar.size[0] / 2,
    [lifted(FLOOR_TOP), lifted(topOf(pillar.centerY, pillar.size[1]))],
    [pillar.z - pillar.size[2] / 2, pillar.z + pillar.size[2] / 2],
  );
  // Anak tangga: blok batu padat dari tanah. Dari anak tangga di bawahnya, puncaknya hanya
  // satu rise (0.2 m < STEP_HEIGHT) di atas kaki, jadi bisa dinaiki; dari kolong di bawah
  // serambi, blok teratas menutup ruang di bawah tangga.
  for (let i = 0; i < STAIRS.steps; i++) {
    const z0 = stepCenterZ(i) - STAIRS.depth / 2;
    add(`anak tangga ${i + 1}`, [-STAIRS.width / 2, -1, z0], [STAIRS.width / 2, stepTop(i), z0 + STAIRS.depth]);
  }
  // Pipi dan pegangan tangga: satu kotak tegak setinggi pegangan (pegangan aslinya miring).
  const cheekX: [number, number] = [STAIRS.cheek.x - STAIRS.cheek.width / 2, STAIRS.cheek.x + STAIRS.cheek.width / 2];
  addMirrored('pipi tangga', cheekX[0], cheekX[1], [-1, STAIR_RAIL_TOP], [stairTopEdge, stairFootEdge]);

  // Ujung skirt ukir menggantung sampai SKIRT.tipY di depan tiap tiang fasad. Hanya jalur
  // selebar lowHalfWidth di tiang itu yang lebih rendah dari kepala; di antara tiang bebas.
  const skirtTop = lifted(FLOOR.centerY - FLOOR.thickness / 2);
  for (const sign of [-1,1]) {
    for(const [a,b] of skirtBays(sign>0)) {
      const z=sign*(Math.abs((a+b)/2)>WING_EDGE ? ANJUANG.wallZ-.01 : SKIRT.rowZ);
      const zs=[z+.12*sign,z+.26*sign].sort((a,b)=>a-b);
      for (const x of [a,b])
        add(`ujung skirt ${x},${z}`,[x-SKIRT.lowHalfWidth,SKIRT.tipY+apronLift((a+b)/2)-.03,zs[0]],[x+SKIRT.lowHalfWidth,skirtTop,zs[1]]);
    }
  }
  // --- Interior ----------------------------------------------------------------------
  for (const f of opts.furniture) collidables.push({ name: f.name, enabled: true, box: liftedBox(f.box) });

  const extraSet=new Set(opts.extra ?? []);
  if (opts.extra) collidables.push(...opts.extra);

  // --- Tinggi pijakan ----------------------------------------------------------------
  const insideX = endInnerX;
  const insideZ = WALL.z - WALL.thickness / 2;
  const stepZ = step.size[2] / 2;

  // Permukaan pijakan di atas tanah, masing-masing persegi panjang datar di bidang XZ.
  // Anjuang dan undakannya dicerminkan di ±x.
  const surfaces: Surface[] = [];
  const surface = (name: string, x: [number, number], z: [number, number], top: number) => surfaces.push({ name, x, z, top });
  surface('aula', [-WING_EDGE, WING_EDGE], [-insideZ, insideZ], lifted(HALL_FLOOR_TOP));
  for (const s of [-1, 1]) {
    const xs = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
    for(let i=0;i<5;i++) {
      const x0=step.x-step.size[0]/2+i*step.size[0]/5;
      const x1=x0+step.size[0]/5;
      const top=HALL_FLOOR_TOP+(ANJUANG_FLOOR_TOP-HALL_FLOOR_TOP)*(i+1)/5;
      surface(`undakan anjuang ${s}-${i+1}`,xs(x0,x1),[-stepZ,stepZ],lifted(top));
    }
    surface(`anjuang ${s}`, xs(anjuangX, insideX), [-wingInsideZ, wingInsideZ], lifted(ANJUANG_FLOOR_TOP));
  }
  // Clear, level connection from porch to hall; the red band stops at the opening.
  surface('ambang', [FRONT_OPENING.xMin, FRONT_OPENING.xMax], [insideZ, wallOuterZ], lifted(HALL_FLOOR_TOP));
  surface('serambi', [-porchX, porchX], [wallOuterZ, porchZ[1]], lifted(PORCH_TOP));
  for (let i = 0; i < STAIRS.steps; i++) {
    const z0 = stepCenterZ(i) - STAIRS.depth / 2;
    surface(`anak tangga ${i + 1}`, [-STAIRS.width / 2, STAIRS.width / 2], [z0, z0 + STAIRS.depth], stepTop(i));
  }
  for (const [idx, rx] of RANGKIANG.positionsX.entries()) {
    surface(
      `alas rangkiang ${idx + 1}`,
      [rx - RANGKIANG.pad.width / 2, rx + RANGKIANG.pad.width / 2],
      [RANGKIANG.z - RANGKIANG.pad.depth / 2, RANGKIANG.z + RANGKIANG.pad.depth / 2],
      RANGKIANG.pad.topY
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
  const onFloor = lifted(FLOOR_TOP) - 0.1;
  function isIndoors(x: number, z: number, feet: number): boolean {
    return feet >= onFloor && Math.abs(x) < insideX && Math.abs(z) < (Math.abs(x)>WING_EDGE ? wingInsideZ : insideZ);
  }

  const physicalCollidables=collidables.map((collidable)=>{
    if(extraSet.has(collidable))return collidable;
    const box=collidable.box.clone();
    scaleToWorldInPlace(box.min);scaleToWorldInPlace(box.max);
    return {...collidable,box};
  });
  const modelPoint=(x:number,z:number,feet?:number)=>scaleToModelInPlace(new Vector3(x,feet??0,z));
  return {
    collidables: physicalCollidables,
    interactables: [],
    getGroundHeight:(x,z,feet)=>{
      const p=modelPoint(x,z,feet);
      return getGroundHeight(p.x,p.z,feet===undefined?undefined:p.y)*MODEL_SCALE_Y;
    },
    isIndoors:(x,z,feet)=>{
      const p=modelPoint(x,z,feet);
      return isIndoors(p.x,p.z,p.y);
    },
    spawn: { x: 0, z: 14*MODEL_SCALE_XZ, yaw: 0, feet: 0 },
  };
}

interface Surface {
  name: string;
  x: [number, number];
  z: [number, number];
  top: number;
}

/** Tanah, platform batu, dan jalan setapak (lihat main.ts). */
function siteHeight(x: number, z: number): number {
  const inBox = (b: { size: readonly number[]; center: readonly number[] }) =>
    Math.abs(x - b.center[0]) <= b.size[0] / 2 && Math.abs(z - b.center[2]) <= b.size[2] / 2;
  if (inBox(SITE.path)) return topOf(SITE.path.center[1], SITE.path.size[1]);
  if (inBox(SITE.platform)) return topOf(SITE.platform.center[1], SITE.platform.size[1]);
  return SITE.groundY;
}
