/**
 * Shared dimensions of the PDIKM reconstruction. Coordinates are blockout units;
 * the model is converted to world metres with separate horizontal and vertical factors.
 * The target dimensions are estimates from the group's plan/elevation sketch, not a survey.
 *
 * The renderer (house.ts, interior.ts, main.ts) and the walk-mode collision world
 * read the same numbers, so collider boxes cannot drift away from the visible geometry.
 * Only dimensions that affect where a visitor can stand or walk live here; purely
 * decorative offsets stay as literals next to the geometry they describe.
 */

type Vec3 = readonly [number, number, number];

/** Top face of a box given its center height and full height. */
export const topOf = (centerY: number, height: number) => centerY + height / 2;

// --- Structure -----------------------------------------------------------------------

// The supplied plan has nine main bays and two 2½-bay wings.
// The facade length follows the reconstruction; depth uses the supplied 12.7 m plan.
export const GRID = 22.4 / 14;
export const WING_EDGE = 4.5*GRID;
/** Plan dimensions calibrate the footprint; the photo's outer span/peak ratio calibrates height. */
export const MODEL_SCALE_XZ = 2.5;
export const PHOTO_SPAN_TO_PEAK_RATIO = 1.9;
export const MODEL_SCALE_Y = 56/(PHOTO_SPAN_TO_PEAK_RATIO*12.85);

/** Convert a model-space point/box corner to the physical scene coordinates. */
export function scaleToWorldInPlace<T extends {x:number;y:number;z:number}>(v:T):T {
  v.x*=MODEL_SCALE_XZ;v.y*=MODEL_SCALE_Y;v.z*=MODEL_SCALE_XZ;
  return v;
}
/** Convert a physical scene point back to model-space coordinates. */
export function scaleToModelInPlace<T extends {x:number;y:number;z:number}>(v:T):T {
  v.x/=MODEL_SCALE_XZ;v.y/=MODEL_SCALE_Y;v.z/=MODEL_SCALE_XZ;
  return v;
}
const HALF_DEPTH = 22.4 * (12.7/56) / 2;
export const COLUMN_X = Array.from({length:10},(_,i)=>(i-4.5)*GRID);
export const COLUMN_Z = [-HALF_DEPTH+.13,-HALF_DEPTH/3,HALF_DEPTH/3,HALF_DEPTH-.13];
export const ENTRY_SHIFT = HALF_DEPTH-4;
/** Ground-anchored column, before FLOOR_LIFT; house.ts extends it upward by the lift. */
export const COLUMN = { size: 0.28, height: 5.25, centerY: 2.7 } as const;

/** Raised timber floor slab that carries the whole house. */
export const FLOOR = { length: 22.4, depth: 2*HALF_DEPTH, thickness: 0.28, centerY: 1.9 } as const;
export const FLOOR_TOP = topOf(FLOOR.centerY, FLOOR.thickness);

/**
 * Raised kolong. The house above the floor is built in floor-relative coordinates and
 * lifted as a whole by FLOOR_LIFT; columns and stairs stay on the ground. Every Y value
 * in this file is floor-relative except the ground-anchored ones (COLUMN, STAIRS, SITE).
 *
 * Design assumptions, not a survey: underside of the floor beams KOLONG_CLEAR above the
 * ground, beams BEAM_DEPTH deep below the slab. The lift moves the slab underside from its
 * floor-relative height up to KOLONG_CLEAR + BEAM_DEPTH (about 0.39 m).
 */
export const KOLONG_CLEAR = 2.0;
export const BEAM_DEPTH = 0.15;
export const FLOOR_LIFT = KOLONG_CLEAR + BEAM_DEPTH - (FLOOR.centerY - FLOOR.thickness / 2);

/**
 * Carved skirt hanging from the front and back floor edge, in front of the column rows at
 * z = ±rowZ. One arch spans each pair of neighbouring columns: the pointed tips meet at the
 * columns, tipY above the ground (absolute), and the crown at mid-span meets the slab
 * underside. The bays on either side of the entrance stay open.
 *
 * Only the part of each arch within lowHalfWidth of a column hangs below 1.75 m (0.146 m
 * for the curve in house.ts, plus the trim tube), so walk mode blocks just that strip and
 * the kolong stays open between the columns.
 */
export const SKIRT = { rowZ: HALF_DEPTH-.01, tipY: 1.5, lowHalfWidth: 0.17 } as const;

/** Skirt bays as [xLeft, xRight] column pairs; `front` skips the bays beside the entrance. */
export function skirtBays(front:boolean): [number,number][] {
  const spans:[number,number][]=[];
  const chain=(xs:number[])=>{
    xs.sort((a,b)=>a-b);
    for(let i=1;i<xs.length;i++) spans.push([xs[i-1],xs[i]]);
  };
  if (front) { chain(COLUMN_X.filter(x=>x<0)); chain(COLUMN_X.filter(x=>x>0)); }
  else chain([...COLUMN_X]);
  for(const s of [-1,1]) chain([WING_EDGE,WING_EDGE+GRID,WING_EDGE+2*GRID,WING_EDGE+2.5*GRID].map(x=>s*x));
  return spans;
}

/** Long facade walls sit at z = ±WALL.z; gable end walls at x = ±WALL.endX. */
export const WALL = { z: HALF_DEPTH, endX: 11.2, thickness: 0.22 } as const;

/** Entrance bay occupies the central gap in the structural grid. */
export const FRONT_OPENING = { xMin: -GRID/2, xMax: GRID/2 } as const;

/**
 * Red sill band along the facade. It also runs across the entrance, forming the
 * traditional raised threshold that visitors step over.
 */
export const SILL = { centerY: 2.25, height: 0.48 } as const;
export const SILL_TOP = topOf(SILL.centerY, SILL.height);

// --- Interior ------------------------------------------------------------------------

/** Woven bamboo lining just inside the facade (z) and end walls (x). */
export const INNER_LINING = { z: HALF_DEPTH-.16, endX: WALL.endX-.16 } as const;

/** Rattan mat covering the main hall floor. */
export const HALL_FLOOR = { length: 2*WING_EDGE, depth: 2*(HALF_DEPTH-.16), thickness: 0.03, centerY: 2.055 } as const;
export const HALL_FLOOR_TOP = topOf(HALL_FLOOR.centerY, HALL_FLOOR.thickness);

/** Raised anjuang platforms at both ends of the hall (mirrored at ±x). */
export const ANJUANG = {
  wallZ: HALF_DEPTH/3+.36,
  floor: { x: (WING_EDGE+WALL.endX)/2, width: WALL.endX-WING_EDGE, thickness: 0.03, centerY: 2.565 },
  riser: { x: WING_EDGE-.03, width: 0.28, height: 0.52, centerY: 2.3 },
  /** Five low steps fill the balustrade opening up to the raised anjuang. */
  step: { x: WING_EDGE-.6, size: [1.2, 0.51, .94] as Vec3, centerY: 2.325 },
  rail: {
    x: WING_EDGE,
    /** Z spans of the balustrade; the gap between them is the way up. */
    spans: [
      [-HALF_DEPTH/3, -.47],
      [.47, HALF_DEPTH/3],
    ] as ReadonlyArray<readonly [number, number]>,
    topY: 3.25,
    topHeight: 0.07,
  },
} as const;
export const ANJUANG_FLOOR_TOP = topOf(ANJUANG.floor.centerY, ANJUANG.floor.thickness);
export const ANJUANG_STEP_TOP = HALL_FLOOR_TOP+(ANJUANG_FLOOR_TOP-HALL_FLOOR_TOP)/5;

// --- Entrance ------------------------------------------------------------------------

/** Porch (surambi) in front of the entrance, under the seventh gonjong. */
export const PORCH = {
  landing: { size: [2.75, 0.23, 1.8] as Vec3, center: [0, 1.93, 4.8+ENTRY_SHIFT] as Vec3 },
  pillar: { x: 1.33, z: 5.58+ENTRY_SHIFT, size: [0.25, 3.55, 0.3] as Vec3, centerY: 3.64 },
  sideWall: { innerX: 1.24, outerX: 1.44, topY: 5.025, zMin: 4.05+ENTRY_SHIFT, zMax: 5.7+ENTRY_SHIFT },
  sidePanel: { x: 1.08, z: 5.58+ENTRY_SHIFT, size: [0.45, 3.1, 0.22] as Vec3, centerY: 3.57 },
} as const;
export const PORCH_TOP = topOf(PORCH.landing.center[1], PORCH.landing.size[1]);

/** Twin hinged door leaves at the porch front; they swing outward (+z). */
export const DOOR = {
  hingeX: 0.82,
  hingeY: 2.04,
  hingeZ: 5.26+ENTRY_SHIFT,
  // 2 mm meeting overlap avoids a Float32 raycast slit at the centre seam.
  leaf: [0.822, 2.68, 0.12] as Vec3,
  openAngle: Math.PI * 0.48,
} as const;

/**
 * Stone entry stair rising from the path (+z) to the porch (-z). Ground-anchored.
 * The top step stays at topZ next to the porch; the step count follows the lifted porch
 * height, so the stair grows towards the path as FLOOR_LIFT increases.
 */
const STAIR_RISE = 0.08;
const STAIR_PITCH = 0.144;
const STAIR_TOP_Z = 5.86+ENTRY_SHIFT;
const STAIR_STEPS = Math.floor((PORCH_TOP + FLOOR_LIFT) / STAIR_RISE);
export const STAIRS = {
  steps: STAIR_STEPS,
  rise: STAIR_RISE,
  /** Center-to-center distance between steps along z. */
  pitch: STAIR_PITCH,
  /** Depth of each step block along z. */
  depth: 0.37,
  width: 2.45,
  /** Center z of the highest step, next to the porch. */
  topZ: STAIR_TOP_Z,
  /** Center z of the lowest step. */
  firstZ: STAIR_TOP_Z + (STAIR_STEPS - 1) * STAIR_PITCH,
  cheek: { x: 1.29, width: 0.14, extra: 0.12 },
  /** Handrail ends: height above the first/last step top, and the porch-side z. */
  rail: { footRise: 0.75, footZOffset: 0.1, topRise: 0.85, topZ: 5.7+ENTRY_SHIFT, postHeight: 0.85, postDrop: 0.45 },
} as const;
export const stepCenterZ = (i: number) => STAIRS.firstZ - i * STAIRS.pitch;
export const stepTop = (i: number) => (i + 1) * STAIRS.rise;

// --- Site ----------------------------------------------------------------------------

export const SITE = {
  groundY: -0.03,
  platform: { size: [31, 0.18, 19] as Vec3, center: [0, -0.02, 0.7] as Vec3 },
  path: { size: [2.6, 0.035, 12] as Vec3, center: [0, 0.085, 12] as Vec3 },
  /** Two hedge rows flanking the house (mirrored at ±x). */
  shrubs: { x: 14.2, zStart: -7.4, zStep: 1.08, perSide: 14, radius: 0.45 },
} as const;

/**
 * Four Rangkiang (lumbung padi) standing symmetrically in front of the Rumah Gadang,
 * two on each side of the central entrance stair and walkway. Ground-anchored (not lifted
 * by FLOOR_LIFT); kolong stays open underneath between the four corner pillars.
 */
export const RANGKIANG = {
  positionsX: [-10.4, -7.4, 7.4, 10.4] as readonly number[],
  z: 12.2,
  pad: { width: 1.55, depth: 1.7, thickness: 0.08, topY: 0.095 },
  pillar: { offsetX: 0.46, offsetZ: 0.52, size: 0.13 },
  kolongClear: 1.05,
  beamDepth: 0.14,
  body: { bottomW: 1.04, bottomD: 1.16, topW: 1.24, topD: 1.38, height: 1.15 },
  roof: { halfX: 1.24, halfZ: 1.28, eaveY: 2.38, ridgeY: 3.55, tipY: 4.75, finialHeight: 0.55 },
} as const;

/** Elevation study requested for the model. Four bays lead to three rising outer
 * bays on each wing; the third outer front window is a reconstruction assumption. */
export interface FrontBay { x: number; width: number; rise: number; wallZ: number }
export const frontBays: FrontBay[] = [];
for (const sign of [-1, 1]) {
  const inner = FRONT_OPENING.xMax;
  const transition = ANJUANG.floor.x - ANJUANG.floor.width / 2;
  const outer = WALL.endX;
  const edges = [inner, ...Array.from({length: 4}, (_, i) => inner + (transition-inner)*(i+1)/4),
    transition+GRID,transition+2*GRID,outer];
  for (let i = 0; i < edges.length-1; i++) {
    frontBays.push({x: sign*(edges[i]+edges[i+1])/2, width: edges[i+1]-edges[i],
      wallZ: i < 4 ? WALL.z : ANJUANG.wallZ, rise: [.08,.08,.08,.08,.40,.66,.92][i]});
  }
}

/** Outer floor edge and carved apron rise together; the occupied platform stays level. */
export const apronLift=(x:number)=>{
  const distance=Math.abs(x);
  const wing=frontBays.find(b=> b.x>0 && b.wallZ===ANJUANG.wallZ &&
    distance>=b.x-b.width/2-1e-8 && distance<=b.x+b.width/2+1e-8);
  return wing ? (wing.rise-.08)*.70 : 0;
};
export const WINDOW = {width:.54,height:1.25,sill:2.48} as const;
export const supports=COLUMN_X.flatMap(x=>COLUMN_Z.map(z=>({
  x,z, rise: Math.abs(Math.abs(x)-WING_EDGE)<.001 && Math.abs(z)<HALF_DEPTH/2 ? .40 : 0
})));
for(const sign of [-1,1]) for(const [index,rise] of [.66,.92].entries())
  for(const side of [-1,1])
    supports.push({x:sign*(WING_EDGE+(index+1)*GRID),z:side*HALF_DEPTH/3,rise});

/** Outer roof span follows the plan; peak coordinates retain the blockout silhouette ratio. */
export const ROOF_SPAN = 56/MODEL_SCALE_XZ;
export const ROOFS = [
  // Outer shell must cover both facade edges; the shorter prior depth made roofHeight()
  // undefined at the corners and introduced non-finite gable vertices.
  {id:'outer', half:ROOF_SPAN/2, depth:HALF_DEPTH+.55, ridge:7.6,eave:5.9, peak:12.85},
  {id:'middle',half:ROOF_SPAN*18/56,depth:HALF_DEPTH+1, ridge:7.75,eave:5.1, peak:12.1},
  {id:'inner', half:ROOF_SPAN*10/56,depth:HALF_DEPTH+1.12,ridge:8,eave:5.7, peak:11.1}
].map(r=>({...r,tip:r.peak-FLOOR_LIFT-.8,start:0}));
export const PORCH_PEAK = 10.5-FLOOR_LIFT;
export function roofY(spec: typeof ROOFS[number], x:number,z:number) {
  const a=Math.abs(x)/spec.half;
  const ridge=spec.ridge+(spec.tip-spec.ridge)*a**3.4;
  const eave=spec.eave+.42*a**3;
  return ridge-(ridge-eave)*(Math.abs(z)/spec.depth)**.56;
}
export type BoardField = 'ambang' | 'lis' | 'papan' | 'kepala';
export type WallPanel = {x:number; y:number; width:number; height:number; field:BoardField};

function sillBoards(x:number, width:number, base:number, sill:number): WallPanel[] {
  const rail = .085;
  return [
    {x, y:(base+sill-rail)/2, width, height:sill-base-rail, field:'ambang'},
    {x, y:sill-rail/2, width, height:rail, field:'lis'},
  ];
}

export function frontBoards(bay: FrontBay): WallPanel[] {
  const { x, width, rise } = bay;
  const openingWidth = WINDOW.width;
  const jambWidth = (width-openingWidth)/2;
  const sill = WINDOW.sill+rise, head = sill+WINDOW.height, base = 1.95+rise, top = 5.31+rise;
  return [
    ...sillBoards(x,width,base,sill),
    {x,y:(head+top)/2,width:openingWidth,height:top-head,field:'kepala'},
    ...[-1,1].map(sign => ({x:x+sign*(openingWidth+jambWidth)/2,y:(sill+top)/2,
      width:jambWidth,height:top-sill,field:'papan' as const})),
  ];
}

/** Coordinates use the Z axis on the gable ends. Positions on the opposite
 * end are mirrored because only one end is sufficiently visible in the photos. */
export const END_WINDOWS = {centers:[-.47,.47], width:WINDOW.width, sill:WINDOW.sill+.92, head:WINDOW.sill+.92+WINDOW.height} as const;
export function endBoards(): WallPanel[] {
  const {centers,width,sill,head} = END_WINDOWS;
  const base=2.40, top=6.23;
  const edges=[-ANJUANG.wallZ, centers[0]-width/2,centers[0]+width/2,centers[1]-width/2,centers[1]+width/2,ANJUANG.wallZ];
  const boards: WallPanel[]=[];
  for(let i=0;i<edges.length-1;i++) {
    const left=edges[i], span=edges[i+1]-left;
    if(i%2===1) {
      boards.push(...sillBoards(left+span/2,span,base,sill));
      boards.push({x:left+span/2,y:(head+top)/2,width:span,height:top-head,field:'kepala'});
    } else {
      const count=Math.ceil(span/.55);
      for(let j=0;j<count;j++) boards.push({x:left+(j+.5)*span/count,y:(top+base)/2,
        width:span/count,height:top-base,field:'papan'});
    }
  }
  return boards;
}
