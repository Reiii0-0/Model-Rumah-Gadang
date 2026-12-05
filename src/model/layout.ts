/**
 * Shared dimensions of the PDIKM reconstruction. One unit is nominally one meter;
 * values are visual estimates from the reference photos, not a survey.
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

/** Column grid: 11 bays along X, three rows along Z (front, center, back). */
export const COLUMN_X = [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10] as const;
export const COLUMN_Z = [-3.65, 0, 3.65] as const;
// Keep the central entrance aisle clear; navigation adaptation, not a surveyed structural plan.
export const hasColumn = (x: number, z: number) => !(x === 0 && z >= 0);
/** Ground-anchored column, before FLOOR_LIFT; house.ts extends it upward by the lift. */
export const COLUMN = { size: 0.28, height: 5.25, centerY: 2.7 } as const;

/** Raised timber floor slab that carries the whole house. */
export const FLOOR = { length: 22.4, depth: 8, thickness: 0.28, centerY: 1.9 } as const;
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
export const SKIRT = { rowZ: 3.99, tipY: 1.5, lowHalfWidth: 0.17 } as const;

/** Skirt bays as [xLeft, xRight] column pairs; `front` skips the bays beside the entrance. */
export const skirtBays = (front: boolean) =>
  COLUMN_X.slice(1)
    .map((b, i) => [COLUMN_X[i], b] as const)
    .filter(([a, b]) => !front || (hasColumn(a, 1) && hasColumn(b, 1)));

/** Long facade walls sit at z = ±WALL.z; gable end walls at x = ±WALL.endX. */
export const WALL = { z: 4, endX: 11.1, thickness: 0.22 } as const;

/** Per-bay wall pieces, offset from the bay's column x. */
export const WALL_BAY = {
  pier: { offset: -0.62, width: 0.76 },
  ret: { offset: 0.85, width: 0.3 },
} as const;

/** The front facade leaves this bay open as the entrance into the hall. */
export const FRONT_DOOR_BAY = 5;
/** Clear opening in the front wall, between the neighbouring bays' return and pier. */
export const FRONT_OPENING = {
  xMin: COLUMN_X[FRONT_DOOR_BAY - 1] + WALL_BAY.ret.offset + WALL_BAY.ret.width / 2,
  xMax: COLUMN_X[FRONT_DOOR_BAY + 1] + WALL_BAY.pier.offset - WALL_BAY.pier.width / 2,
} as const;

/**
 * Red sill band along the facade. It also runs across the entrance, forming the
 * traditional raised threshold that visitors step over.
 */
export const SILL = { centerY: 2.25, height: 0.48 } as const;
export const SILL_TOP = topOf(SILL.centerY, SILL.height);

// --- Interior ------------------------------------------------------------------------

/** Woven bamboo lining just inside the facade (z) and end walls (x). */
export const INNER_LINING = { z: 3.84, endX: 10.94 } as const;

/** Rattan mat covering the main hall floor. */
export const HALL_FLOOR = { length: 16.6, depth: 7.68, thickness: 0.03, centerY: 2.055 } as const;
export const HALL_FLOOR_TOP = topOf(HALL_FLOOR.centerY, HALL_FLOOR.thickness);

/** Raised anjuang platforms at both ends of the hall (mirrored at ±x). */
export const ANJUANG = {
  floor: { x: 9.7, width: 2.7, thickness: 0.03, centerY: 2.565 },
  riser: { x: 8.32, width: 0.28, height: 0.52, centerY: 2.3 },
  /** Intermediate step in the balustrade opening. */
  step: { x: 8.12, size: [0.26, 0.26, 2.4] as Vec3, centerY: 2.17 },
  rail: {
    x: 8.35,
    /** Z spans of the balustrade; the gap between them is the way up. */
    spans: [
      [-3.5, -1.2],
      [1.2, 3.5],
    ] as ReadonlyArray<readonly [number, number]>,
    topY: 3.25,
    topHeight: 0.07,
  },
} as const;
export const ANJUANG_FLOOR_TOP = topOf(ANJUANG.floor.centerY, ANJUANG.floor.thickness);
export const ANJUANG_STEP_TOP = topOf(ANJUANG.step.centerY, ANJUANG.step.size[1]);

// --- Entrance ------------------------------------------------------------------------

/** Porch (surambi) in front of the entrance, under the seventh gonjong. */
export const PORCH = {
  landing: { size: [2.75, 0.23, 1.8] as Vec3, center: [0, 1.93, 4.8] as Vec3 },
  pillar: { x: 1.33, z: 5.58, size: [0.25, 3.55, 0.3] as Vec3, centerY: 3.64 },
  sideWall: { innerX: 1.24, outerX: 1.44, topY: 5.025, zMin: 4.05, zMax: 5.7 },
  sidePanel: { x: 1.08, z: 5.58, size: [0.45, 3.1, 0.22] as Vec3, centerY: 3.57 },
} as const;
export const PORCH_TOP = topOf(PORCH.landing.center[1], PORCH.landing.size[1]);

/** Twin hinged door leaves at the porch front; they swing outward (+z). */
export const DOOR = {
  hingeX: 0.82,
  hingeY: 2.04,
  hingeZ: 5.26,
  // 2 mm meeting overlap avoids a Float32 raycast slit at the centre seam.
  leaf: [0.822, 2.68, 0.12] as Vec3,
  openAngle: Math.PI * 0.48,
} as const;

/**
 * Stone entry stair rising from the path (+z) to the porch (-z). Ground-anchored.
 * The top step stays at topZ next to the porch; the step count follows the lifted porch
 * height, so the stair grows towards the path as FLOOR_LIFT increases.
 */
const STAIR_RISE = 0.2;
const STAIR_PITCH = 0.36;
const STAIR_TOP_Z = 5.86;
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
  rail: { footRise: 0.75, footZOffset: 0.1, topRise: 0.85, topZ: 5.7, postHeight: 0.85, postDrop: 0.45 },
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

/** Elevation study requested for the model. Four bays lead to three rising outer
 * bays on each wing; the third outer front window is a reconstruction assumption. */
export interface FrontBay { x: number; width: number; rise: number }
export const frontBays: FrontBay[] = [];
for (const sign of [-1, 1]) {
  const inner = FRONT_OPENING.xMax;
  const transition = ANJUANG.floor.x - ANJUANG.floor.width / 2;
  const outer = WALL.endX;
  const edges = [inner, ...Array.from({length: 4}, (_, i) => inner + (transition-inner)*(i+1)/4),
    ...Array.from({length: 3}, (_, i) => transition + (outer-transition)*(i+1)/3)];
  for (let i = 0; i < edges.length-1; i++) {
    frontBays.push({x: sign*(edges[i]+edges[i+1])/2, width: edges[i+1]-edges[i],
      rise: [.08,.08,.08,.08,.34,.49,.64][i]});
  }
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
  const openingWidth = width*.53;
  const jambWidth = (width-openingWidth)/2;
  const sill = 2.48+rise, head = 3.96+rise, base = 1.95+rise, top = 5.31+rise;
  return [
    ...sillBoards(x,width,base,sill),
    {x,y:(head+top)/2,width:openingWidth,height:top-head,field:'kepala'},
    ...[-1,1].map(sign => ({x:x+sign*(openingWidth+jambWidth)/2,y:(sill+top)/2,
      width:jambWidth,height:top-sill,field:'papan' as const})),
  ];
}

/** Coordinates use the Z axis on the gable ends. Positions on the opposite
 * end are mirrored because only one end is sufficiently visible in the photos. */
export const END_WINDOWS = {centers:[-1.75,1.75], width:1.13, sill:3.02, head:4.56} as const;
export function endBoards(): WallPanel[] {
  const {centers,width,sill,head} = END_WINDOWS;
  const base=1.925, top=5.575;
  const edges=[-4, centers[0]-width/2,centers[0]+width/2,centers[1]-width/2,centers[1]+width/2,4];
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
