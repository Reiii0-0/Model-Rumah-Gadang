/**
 * Shared dimensions of the PDIKM reconstruction, in world metres. The house is built
 * directly in these units: no scale factor sits between this file and the scene.
 *
 * The renderer (house.ts, interior.ts, main.ts) and the walk-mode collision world
 * read the same numbers, so collider boxes cannot drift away from the visible geometry.
 * Positions derive from the structural grid (GRID along x, LANJAR along z) rather than
 * from literals. The dimensions that follow the human body (doors, windows, rails,
 * stairs) are ergonomic assumptions, not a survey of the PDIKM building.
 */

type Vec3 = readonly [number, number, number];

/** Top face of a box given its center height and full height. */
export const topOf = (centerY: number, height: number) => centerY + height / 2;

// --- Site (garden, paths, rangkiang) ---------------------------------------------------

/**
 * Top of the stone terrace under the kolong, where the house columns stand, in metres.
 * Every house height starts here.
 */
export const GROUND_Y = 0.16;
/** Top of the lawn terrace, just below the stone terrace and the garden paving. */
export const LAWN_TOP = GROUND_Y - 0.041;

/**
 * Uniform scale of each rangkiang from its authored model units: peak about 7.6 m, kolong
 * about 1.7 m, body about 1.7 × 1.9 m. Proportions are unchanged.
 */
export const RANGKIANG_SCALE = 1.6;
/**
 * World height of a rangkiang's origin. The lawn top sits 0.07 model units above it, as on
 * the old site, so the pad stays partly sunk into the grass.
 */
export const RANGKIANG_BASE_Y = LAWN_TOP - 0.07 * RANGKIANG_SCALE;
/**
 * Four Rangkiang (lumbung padi) in front of the house, ground-anchored; the kolong stays
 * open underneath between the four corner pillars. `positionsX` and `z` are world metres
 * (between the plaza and the side paths, in front of the cross paths); every other value
 * is in model units, multiplied by RANGKIANG_SCALE.
 */
export const RANGKIANG = {
  positionsX: [-18.06, -13.26, 13.26, 18.06] as readonly number[],
  z: 17.12,
  pad: { width: 1.55, depth: 1.7, thickness: 0.08, topY: 0.095 },
  pillar: { offsetX: 0.46, offsetZ: 0.52, size: 0.13 },
  kolongClear: 1.05,
  beamDepth: 0.14,
  body: { bottomW: 1.04, bottomD: 1.16, topW: 1.24, topD: 1.38, height: 1.15 },
  roof: { halfX: 1.24, halfZ: 1.28, eaveY: 2.38, ridgeY: 3.55, tipY: 4.75, finialHeight: 0.55 },
} as const;

/**
 * Break points [old site unit, new metres] of the piecewise-linear map that moved the site
 * from its own units into world metres around the metre house. Each axis must increase.
 * Between two breaks the map is linear, so anything that lay inside a bed bounded by paths
 * stays inside the same bed, and anything outside stays outside.
 */
const SITE_BREAKS_X: ReadonlyArray<readonly [number, number]> = [
  [0, 0], // centre line
  [1.3, 2], // edge of the main path
  [5.2, 9.75], // edge of the plaza
  [16, 27], // side path axis (6 m beyond the wing end)
  [20, 33], // outer edge of the site
];
const SITE_BREAKS_Z: ReadonlyArray<readonly [number, number]> = [
  [-14, -20], // back edge of the site
  [-7.8, -11.5], // back path axis
  [-2.54, -4.5], // back wall of the house
  [2.54, 4.5], // front wall of the house
  [8.58, 11.4], // foot of the old entry stair
  [9.3, 12], // back edge of the plaza
  [10, 12.8], // cross path axis
  [15.7, 24], // front edge of the plaza
  [25.3, 39], // end of the main path
  [30, 46], // front edge of the site
];
function piecewise(breaks: ReadonlyArray<readonly [number, number]>, v: number): number {
  for (let i = 1; i < breaks.length; i++) {
    if (v <= breaks[i][0] || i === breaks.length - 1) {
      const [a, A] = breaks[i - 1], [c, C] = breaks[i];
      return A + ((v - a) * (C - A)) / (c - a);
    }
  }
  return v;
}
/**
 * Map an old site position (site units) to world metres; symmetric about x = 0. This is the
 * conversion the metre site constants below were derived with; the scene does not call it.
 */
export function remapSite(x: number, z: number): [number, number] {
  return [Math.sign(x) * piecewise(SITE_BREAKS_X, Math.abs(x)), piecewise(SITE_BREAKS_Z, z)];
}

// --- Grid ------------------------------------------------------------------------------

/** Structural bay (ruang) along x, and lanjar along z. */
export const GRID = 3;
export const LANJAR = 3;
/** Nine bays of hall: x = ±HALL_HALF. */
export const HALL_BAYS = 9;
export const HALL_HALF = HALL_BAYS * GRID / 2;
/** Each wing (anjuang) is two full bays and a half bay; the half bay floats without columns. */
export const WING_BAYS = 2.5;
export const WING_END = HALL_HALF + WING_BAYS * GRID;
/** Total length of the house body. */
export const HOUSE_LENGTH = 2 * WING_END;
/** Three lanjar deep: z = ±HALF_DEPTH. The wings fill only the middle lanjar. */
export const HALF_DEPTH = 1.5 * LANJAR;
export const WING_HALF_DEPTH = LANJAR / 2;

/** Column lines across the hall (x) and column rows (z). */
export const COLUMN_X = Array.from({ length: HALL_BAYS + 1 }, (_, i) => (i - HALL_BAYS / 2) * GRID);
export const WING_COLUMN_X = [HALL_HALF + GRID, HALL_HALF + 2 * GRID] as const;
export const COLUMN_Z = [-HALF_DEPTH, -WING_HALF_DEPTH, WING_HALF_DEPTH, HALF_DEPTH] as const;

/** True for |x| inside a wing (beyond the hall). */
export const inWing = (x: number) => Math.abs(x) > HALL_HALF + 1e-6;

// --- Heights ---------------------------------------------------------------------------

/** Clear height of the kolong, from the platform to the underside of the floor beams. */
export const KOLONG_CLEAR = 2.0;
export const BEAM_DEPTH = 0.15;
export const SLAB_THICKNESS = 0.15;
/** Underside of the floor beams. */
export const BEAM_BOTTOM = GROUND_Y + KOLONG_CLEAR;
export const FLOOR_BOTTOM = BEAM_BOTTOM + BEAM_DEPTH;
/** Top of the hall floor: 2.3 m above the platform. */
export const FLOOR_TOP = FLOOR_BOTTOM + SLAB_THICKNESS;
/** The anjuang floors sit this much higher than the hall floor. */
export const ANJUANG_RISE = 0.5;
export const ANJUANG_FLOOR_TOP = FLOOR_TOP + ANJUANG_RISE;
/** Floor-to-wall-top height; the wing walls follow their raised floor. */
export const WALL_HEIGHT = 3.3;
export const WALL_TOP = FLOOR_TOP + WALL_HEIGHT;
/** Floor level of the zone containing x. */
export const floorTopAt = (x: number) => (inWing(x) ? ANJUANG_FLOOR_TOP : FLOOR_TOP);
/** Wall top of the zone containing x. */
export const wallTopAt = (x: number) => floorTopAt(x) + WALL_HEIGHT;

export const COLUMN = { size: 0.3 } as const;
/** Stone foot (umpak) under every column. */
export const COLUMN_FOOT = { size: 0.5, height: 0.22 } as const;

// --- Walls and openings ----------------------------------------------------------------

/**
 * Long walls on the column rows z = ±WALL.z, wing walls on z = ±WALL.wingZ, end walls at
 * x = ±WALL.endX. Walls are centred on their column line.
 */
export const WALL = { z: HALF_DEPTH, wingZ: WING_HALF_DEPTH, endX: WING_END, thickness: 0.15 } as const;
/** Inner face of a wall centred on `line`, on the side facing the origin. */
export const innerFace = (line: number) => Math.sign(line) * (Math.abs(line) - WALL.thickness / 2);

/** Woven bamboo lining, just inside the walls. */
export const LINING = { thickness: 0.03, gap: 0.005 } as const;
const liningOffset = WALL.thickness / 2 + LINING.gap + LINING.thickness / 2;
export const INNER_LINING = {
  z: HALF_DEPTH - liningOffset,
  wingZ: WING_HALF_DEPTH - liningOffset,
  endX: WING_END - liningOffset,
  /** Inner face of the lining (the room boundary) on each wall. */
  faceZ: HALF_DEPTH - liningOffset - LINING.thickness / 2,
  faceWingZ: WING_HALF_DEPTH - liningOffset - LINING.thickness / 2,
  faceEndX: WING_END - liningOffset - LINING.thickness / 2,
} as const;

/** Window: width × height, sill above its own floor. */
export const WINDOW = { width: 0.8, height: 1.4, sill: 0.8 } as const;
/**
 * Wall boards and linings stop this far back from a frame's reveal face (window frames,
 * door posts), so a frame and the board behind it never share one plane and flicker.
 */
export const REVEAL = 0.002;

/** Entrance: the central bay of the front wall (between the columns at x = ±GRID/2). */
export const FRONT_OPENING = { xMin: -GRID / 2, xMax: GRID / 2 } as const;
/**
 * Raised timber threshold (ambang) across the doorway. Visitors step up onto it (it is lower
 * than a walking step) and down again; it spans from the inner lining to the porch floor.
 */
export const THRESHOLD = { height: 0.25, zMin: HALF_DEPTH - WALL.thickness / 2 - 0.05, zMax: HALF_DEPTH + WALL.thickness / 2 + 0.02 } as const;
export const THRESHOLD_TOP = FLOOR_TOP + THRESHOLD.height;

/**
 * Twin door leaves in the front wall line. They swing inward (−z), into the hall:
 * a negative openAngle turns the left hinge (rotation.y = −angle) towards −z.
 */
const DOOR_LEAF = { width: 0.8, height: 2.1, thickness: 0.06 } as const;
export const DOOR = {
  hingeX: DOOR_LEAF.width,
  /** Bottom of the leaves: on the threshold. */
  hingeY: THRESHOLD_TOP,
  /** Hinges on the inner face of the front wall, so the leaves open into the hall. */
  hingeZ: innerFace(HALF_DEPTH) + DOOR_LEAF.thickness / 2,
  // 2 mm meeting overlap avoids a Float32 raycast slit at the centre seam.
  leaf: [DOOR_LEAF.width + 0.002, DOOR_LEAF.height, DOOR_LEAF.thickness] as Vec3,
  openAngle: -Math.PI * 0.48,
} as const;
export const DOOR_HEAD = DOOR.hingeY + DOOR_LEAF.height;

// --- Kolong ----------------------------------------------------------------------------

/**
 * Carved skirt hanging from the front and back floor edge. One arch spans each pair of
 * neighbouring columns: the pointed tips meet at the columns, tipY above the platform, and
 * the crown at mid-span meets the slab underside. The bays beside the entrance stay open.
 *
 * Only the part of each arch within lowHalfWidth of a column hangs below head height, so
 * walk mode blocks just that strip and the kolong stays open between the columns.
 */
/** offset: gap from the wall face to the back of the skirt, so it clears the column faces by 1 cm. */
export const SKIRT = { offset: 0.01 + COLUMN.size / 2 - WALL.thickness / 2, tipY: GROUND_Y + 1.85, lowHalfWidth: 0.2 } as const;

/** Skirt bays as [xLeft, xRight] column pairs along one facade; `front` skips the entrance. */
export function skirtBays(front: boolean): [number, number][] {
  const spans: [number, number][] = [];
  const chain = (xs: number[]) => {
    xs.sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) spans.push([xs[i - 1], xs[i]]);
  };
  if (front) { chain(COLUMN_X.filter((x) => x < 0)); chain(COLUMN_X.filter((x) => x > 0)); }
  else chain([...COLUMN_X]);
  return spans;
}
/** Wing skirt bays (on the wing walls z = ±WALL.wingZ), including the floating half bay. */
export function wingSkirtBays(sign: number): [number, number][] {
  const xs = [HALL_HALF, ...WING_COLUMN_X, WING_END].map((x) => sign * x).sort((a, b) => a - b);
  return xs.slice(1).map((x, i) => [xs[i], x]);
}

// --- Bays and wall boards --------------------------------------------------------------

/** One window bay of a long wall: centre, width, its floor level and wall line. */
export interface FrontBay { x: number; width: number; floor: number; wallZ: number }

/**
 * Window bays along one facade side (mirrored front/back by the caller): four hall bays on
 * each side of the entrance, then the wing bays on the wing wall (two full, one half).
 */
export const frontBays: FrontBay[] = [];
for (const sign of [-1, 1]) {
  for (let i = 0; i < 4; i++) {
    const x0 = GRID / 2 + i * GRID;
    frontBays.push({ x: sign * (x0 + GRID / 2), width: GRID, floor: FLOOR_TOP, wallZ: WALL.z });
  }
  const wing = [HALL_HALF, ...WING_COLUMN_X, WING_END];
  for (let i = 0; i < wing.length - 1; i++)
    frontBays.push({ x: sign * (wing[i] + wing[i + 1]) / 2, width: wing[i + 1] - wing[i], floor: ANJUANG_FLOOR_TOP, wallZ: WALL.wingZ });
}
export const isWingBay = (b: FrontBay) => b.wallZ === WALL.wingZ;

export type BoardField = 'ambang' | 'lis' | 'papan' | 'kepala';
/** A wall board in the plane of its wall: x runs along the wall, y is absolute. */
export type WallPanel = { x: number; y: number; width: number; height: number; field: BoardField };

const RAIL = 0.085;
function sillBoards(x: number, width: number, base: number, sill: number): WallPanel[] {
  return [
    { x, y: (base + sill - RAIL) / 2, width, height: sill - base - RAIL, field: 'ambang' },
    { x, y: sill - RAIL / 2, width, height: RAIL, field: 'lis' },
  ];
}

/**
 * Boards around one window: carved sill band below, header above, plain jambs beside.
 * `x`/`width` give the bay along the wall, `windowX` the window centre within it, and
 * `top` the wall top of the bay.
 */
export function windowBoards(x: number, width: number, floor: number, top: number, windowX = x): WallPanel[] {
  // The boards leave the opening REVEAL wider on every side; the window frame covers it.
  const opening = WINDOW.width + 2 * REVEAL;
  const sill = floor + WINDOW.sill - REVEAL, head = floor + WINDOW.sill + WINDOW.height + REVEAL;
  const jambs: [number, number][] = [[x - width / 2, windowX - opening / 2], [windowX + opening / 2, x + width / 2]];
  return [
    ...sillBoards(x, width, floor, sill),
    { x: windowX, y: (head + top) / 2, width: opening, height: top - head, field: 'kepala' },
    ...jambs.map(([a, b]) => ({ x: (a + b) / 2, y: (sill + top) / 2, width: b - a, height: top - sill, field: 'papan' as const })),
  ];
}
export const frontBoards = (bay: FrontBay) => windowBoards(bay.x, bay.width, bay.floor, bay.floor + WALL_HEIGHT);

/**
 * End-wall windows at x = ±WALL.endX; centres are z positions along the end wall. They sit
 * towards the middle of the wall so their leaves clear the leaves of the last facade
 * window in the corner while both swing inwards.
 */
export const END_WINDOWS = { centers: [-0.5, 0.5] as const, width: WINDOW.width } as const;
/** End wall boards (z along the wall): one window per half of the end wall. */
export function endBoards(): WallPanel[] {
  return END_WINDOWS.centers.map((z) => [Math.sign(z) * WING_HALF_DEPTH / 2, z]).flatMap(([half, z]) =>
    windowBoards(half, WING_HALF_DEPTH, ANJUANG_FLOOR_TOP, ANJUANG_FLOOR_TOP + WALL_HEIGHT, z));
}
/** Shoulder walls at x = ±HALL_HALF close the hall between the wing wall and the facade. */
export const SHOULDER = { zMin: WING_HALF_DEPTH, zMax: HALF_DEPTH } as const;
export const shoulderBoards = () => windowBoards((SHOULDER.zMin + SHOULDER.zMax) / 2, SHOULDER.zMax - SHOULDER.zMin, FLOOR_TOP, WALL_TOP);

/** Every column: the hall grid plus the two wing column lines on the middle lanjar. */
export const supports: { x: number; z: number }[] = [
  ...COLUMN_X.flatMap((x) => COLUMN_Z.map((z) => ({ x, z }))),
  ...[-1, 1].flatMap((s) => WING_COLUMN_X.flatMap((x) => [-1, 1].map((side) => ({ x: s * x, z: side * WING_HALF_DEPTH })))),
];

// --- Interior --------------------------------------------------------------------------

/** Raised anjuang platforms at both ends of the hall (mirrored at ±x). */
export const ANJUANG = {
  /** Low steps rise from the hall to the anjuang through the balustrade opening. */
  steps: { count: 3, depth: 0.3, halfWidth: 0.6 },
  rail: {
    /** Balustrade on the anjuang edge, just behind the riser face. */
    x: HALL_HALF + 0.06,
    /** Height of the top rail above the anjuang floor. */
    height: 1.0,
    /** Half-width of the opening at the top of the steps. */
    openingHalf: 0.6,
  },
} as const;
/** z spans of the anjuang balustrade, leaving the opening above the steps. */
export const anjuangRailSpans = (): [number, number][] => {
  const inner = INNER_LINING.faceWingZ, open = ANJUANG.rail.openingHalf;
  return [[-inner, -open], [open, inner]];
};
/** x of the riser face (hall side of the anjuang platform). */
export const ANJUANG_EDGE_X = HALL_HALF;
export const anjuangStepTop = (i: number) => FLOOR_TOP + (ANJUANG_RISE * (i + 1)) / (ANJUANG.steps.count + 1);
/** Steps run from the riser into the hall: step i spans x ∈ [edge − (count−i)·depth, edge − (count−i−1)·depth]. */
export const anjuangStepX = (i: number): [number, number] => {
  const { count, depth } = ANJUANG.steps;
  return [ANJUANG_EDGE_X - (count - i) * depth, ANJUANG_EDGE_X - (count - i - 1) * depth];
};

/**
 * Pitched woven ceiling: 5.6 m at the long walls rising to 6.8 m on the axis (z = 0).
 * The wing ceiling has the same shape, raised with the anjuang floor.
 */
export const CEILING_RISE = 1.2;
export function ceilingY(x: number, z: number) {
  const t = Math.min(1, Math.abs(z) / HALF_DEPTH);
  return wallTopAt(x) + CEILING_RISE * (1 - t);
}
/** Tie beams under the ceiling: underside and depth. */
export const TIE_BEAM = { top: WALL_TOP - 0.1, depth: 0.22, width: 0.2 } as const;
export const tieBeamTopAt = (x: number) => TIE_BEAM.top + (inWing(x) ? ANJUANG_RISE : 0);
export const tieBeamBottomAt = (x: number) => tieBeamTopAt(x) - TIE_BEAM.depth;

// --- Lamps -----------------------------------------------------------------------------

/** Lowest point of any lamp above the floor it hangs over. */
export const LAMP_MIN_CLEARANCE = 2.1;
/** Chandelier: rod below the tie beam, and the depth of the arms below the hub. */
export const CHANDELIER = { rod: 0.55, drop: 0.26 } as const;
export const chandelierHubY = (x: number) => tieBeamBottomAt(x) - CHANDELIER.rod;
/** Wing pendant: height of the light above the anjuang floor (shade bottom + 0.08). */
export const WING_PENDANT_LIGHT_Y = ANJUANG_FLOOR_TOP + LAMP_MIN_CLEARANCE + 0.18;
/**
 * Unshadowed point lights shine through the floor. Their range ends just short of the
 * nearest kolong girder (on the lanjar row z = ±WING_HALF_DEPTH, right under the slab), so
 * nothing below the floor or outside the walls is lit.
 */
const reachToGirder = (lightY: number, girderTop: number) => Math.hypot(WING_HALF_DEPTH - 0.1, lightY - girderTop) - 0.03;
/** Lamp positions, derived from the column lines (COLUMN_X indices). */
export const LAMPS = {
  /** Hall chandeliers below the tie beams at x = ±4.5, ±10.5. */
  chandelierX: [1, 3, 6, 8].map((i) => COLUMN_X[i]),
  chandelierDistance: reachToGirder(tieBeamBottomAt(0) - CHANDELIER.rod, FLOOR_BOTTOM),
  /** Tube fixtures under the tie beams at x = ±7.5, centred in the front and back lanjar. */
  tubeX: [2, 7].map((i) => COLUMN_X[i]),
  tubeZ: [-(HALF_DEPTH + WING_HALF_DEPTH) / 2, (HALF_DEPTH + WING_HALF_DEPTH) / 2],
  /** Wing pendants from the wing ceiling ridge (assumed position). */
  wingX: 17.25,
  wingDistance: reachToGirder(WING_PENDANT_LIGHT_Y, FLOOR_BOTTOM + ANJUANG_RISE),
} as const;

// --- Entrance --------------------------------------------------------------------------

/** Porch (surambi): one 3 × 3 m bay in front of the entrance, open at the sides. */
export const PORCH = {
  halfWidth: GRID / 2,
  zMin: HALF_DEPTH,
  zMax: HALF_DEPTH + GRID,
  /** Same level as the hall floor. */
  top: FLOOR_TOP,
  /** Two posts on the front corners carry the porch roof. */
  post: { x: GRID / 2 - COLUMN.size / 2, z: HALF_DEPTH + GRID - COLUMN.size / 2, size: COLUMN.size },
  /** Low balustrade on the open sides, between the front wall and the corner posts. */
  rail: { x: GRID / 2 - 0.05, height: 1.0, width: 0.08 },
} as const;
export const PORCH_TOP = PORCH.top;

/**
 * Stone entry stair rising from the platform (+z) to the porch (−z). The riser count
 * follows the floor height; no riser is higher than STAIR_MAX_RISE. The highest block is
 * flush with the porch floor.
 *
 * The tread equals the walker's radius (0.3 m), so a visitor standing on one step already
 * touches the step after next. Two risers must therefore stay below the walk-mode step
 * limit (STEP_HEIGHT 0.35 m in src/walk/collision.ts), or the stair blocks the climb.
 */
const STAIR_MAX_RISE = 0.17;
const STAIR_HEIGHT = PORCH_TOP - GROUND_Y;
const STAIR_STEPS = Math.ceil(STAIR_HEIGHT / STAIR_MAX_RISE);
const STAIR_TREAD = 0.3;
const STAIR_CHEEK = 0.14;
export const STAIRS = {
  steps: STAIR_STEPS,
  rise: STAIR_HEIGHT / STAIR_STEPS,
  /** Center-to-center distance between steps along z (the tread). */
  pitch: STAIR_TREAD,
  depth: STAIR_TREAD,
  /** Overall width to the outside of the cheeks equals the porch width. */
  width: 2 * PORCH.halfWidth - 2 * STAIR_CHEEK,
  /** Center z of the highest step, against the porch edge. */
  topZ: PORCH.zMax + STAIR_TREAD / 2,
  /** Center z of the lowest step. */
  firstZ: PORCH.zMax + STAIR_TREAD / 2 + (STAIR_STEPS - 1) * STAIR_TREAD,
  cheek: { x: PORCH.halfWidth - STAIR_CHEEK / 2, width: STAIR_CHEEK, extra: 0.1 },
  /** Handrails on the cheeks: height above the step nose, and post spacing. */
  rail: { height: 0.9, post: 0.06 },
} as const;
export const stepCenterZ = (i: number) => STAIRS.firstZ - i * STAIRS.pitch;
/** Absolute top of step i (0 = lowest). */
export const stepTop = (i: number) => GROUND_Y + (i + 1) * STAIRS.rise;

// --- Roofs -----------------------------------------------------------------------------

/** The outer roof's gonjong peaks (finial tops) stand HOUSE_LENGTH / ROOF_RATIO above the platform. */
export const ROOF_RATIO = 3;
export const ROOF_PEAK = GROUND_Y + HOUSE_LENGTH / ROOF_RATIO;
/** Finial (puncak) length above the end of each gonjong surface. */
export const FINIAL = 0.9;
/** Rise of the eave line towards the gonjong ends. */
export const EAVE_CURL = 0.55;
/** Minimum gap between a roof underside and the ceiling or wall head below it. */
export const ROOF_CLEARANCE = 0.25;

export interface RoofSpec {
  id: 'outer' | 'middle' | 'inner';
  /** Half span along x and half depth along z (to the eave). */
  half: number; depth: number;
  ridge: number; eave: number; tip: number; peak: number;
  /** Faces with |x| below start are hidden under a higher roof and are not built. */
  start: number;
}
/**
 * Three stacked saddle roofs. The outer one spans the house and covers the middle lanjar;
 * the middle one covers the whole hall; the inner one the central bays. Heights are taken
 * relative to the wall top; see the table in the plan.
 */
const roof = (id: RoofSpec['id'], half: number, depth: number, eave: number, ridge: number, peak: number, start = 0): RoofSpec =>
  ({ id, half, depth, eave, ridge, peak, tip: peak - FINIAL, start });
export const ROOFS: RoofSpec[] = [
  // The part of the outer roof inside the middle roof's span is hidden under it and is cut.
  roof('outer', WING_END, WING_HALF_DEPTH + 1.0, WALL_TOP + 0.8, WALL_TOP + 3.0, ROOF_PEAK, HALL_HALF - 0.75),
  roof('middle', HALL_HALF, HALF_DEPTH + 1.8, WALL_TOP - 0.3, WALL_TOP + 3.2, GROUND_Y + 13.0),
  roof('inner', 2.5 * GRID, WING_HALF_DEPTH + 1.0, WALL_TOP + 0.5, WALL_TOP + 3.6, GROUND_Y + 11.7),
];
/** Gonjong saddle: the ridge rises to the tip at |x| = half, the eave curls up slightly. */
export function roofY(spec: RoofSpec, x: number, z: number) {
  const a = Math.min(1, Math.abs(x) / spec.half);
  const ridge = spec.ridge + (spec.tip - spec.ridge) * a ** 3.4;
  const eave = spec.eave + EAVE_CURL * a ** 3;
  return ridge - (ridge - eave) * Math.min(1, Math.abs(z) / spec.depth) ** 0.56;
}
/** Does the built part of roof r cover (x, z)? */
export const roofCovers = (r: RoofSpec, x: number, z: number) =>
  Math.abs(x) <= r.half && Math.abs(x) >= r.start && Math.abs(z) <= r.depth;
/** Highest built roof surface over (x, z), or −∞ when no roof covers the point. */
export function roofTopAt(x: number, z: number, except?: RoofSpec) {
  let best = -Infinity;
  for (const r of ROOFS) if (r !== except && roofCovers(r, x, z)) best = Math.max(best, roofY(r, x, z));
  return best;
}
/** A point of roof `spec` lies under another roof and cannot be seen from outside. */
export const roofHidden = (spec: RoofSpec, x: number, y: number, z: number) => roofTopAt(x, z, spec) > y + 0.01;

/**
 * Porch roof: a gonjong facing the front. Its ridge runs along z, emerges from the middle
 * roof at emergeY and curves up to the tip over the porch front (z = PORCH.zMax).
 * emergeY must stay below the middle roof's ridge.
 */
export const PORCH_ROOF = { emergeY: GROUND_Y + 7.0, tipY: GROUND_Y + 9.0, eaveY: GROUND_Y + 6.0, halfWidth: PORCH.halfWidth + 0.5 } as const;
/** z where the porch ridge leaves the middle roof slope (solved on the axis). */
export const PORCH_EMERGE_Z = (() => {
  const m = ROOFS[1];
  // roofY(m, 0, z) = emergeY  →  (z / depth)^0.56 = (ridge − emergeY) / (ridge − eave)
  return m.depth * ((m.ridge - PORCH_ROOF.emergeY) / (m.ridge - m.eave)) ** (1 / 0.56);
})();
export function porchRidgeY(z: number) {
  const t = Math.max(0, (z - PORCH_EMERGE_Z) / (PORCH.zMax - PORCH_EMERGE_Z));
  return PORCH_ROOF.emergeY + (PORCH_ROOF.tipY - PORCH_ROOF.emergeY) * Math.min(1, t) ** 2.2;
}
export function porchRoofY(x: number, z: number) {
  const ridge = porchRidgeY(z);
  return ridge - (ridge - PORCH_ROOF.eaveY) * Math.min(1, Math.abs(x) / PORCH_ROOF.halfWidth) ** 0.56;
}

// --- Site layout, in world metres -------------------------------------------------------
// Positions were moved with remapSite; widths and sizes are written in metres. These are
// visual assumptions for the reconstruction, not a survey of the PDIKM grounds.

/** Distance from the wing end to the side path axis. */
export const SIDE_PATH_OFFSET = 6;
export const PATH_WIDTH = { main: 4, minor: 2.5 } as const;
/** Eight-pointed star plaza in front of the stair (19.5 × 12 m). */
export const PLAZA = { halfX: 9.75, zMin: 12, zMax: 24, tile: 1 } as const;
export const MAIN_PATH = { halfWidth: PATH_WIDTH.main / 2, zMin: PLAZA.zMax, zMax: 39 } as const;
export const SIDE_PATH_X = WING_END + SIDE_PATH_OFFSET;
export const BACK_PATH = { z: -11.5, halfWidth: PATH_WIDTH.minor / 2, halfX: SIDE_PATH_X + PATH_WIDTH.minor / 2 } as const;
/**
 * Cross paths from the plaza sides out to the side paths (mirrored at ±x). Their back edge
 * runs in line with the plaza edge that meets the stair apron. They stop at the inner edge
 * of the side paths, so no two paving slabs overlap.
 */
export const CROSS_PATH = {
  z: PLAZA.zMin + PATH_WIDTH.minor / 2,
  halfWidth: PATH_WIDTH.minor / 2,
  xMin: PLAZA.halfX,
  xMax: SIDE_PATH_X - PATH_WIDTH.minor / 2,
} as const;
/** Side paths (mirrored at ±x), from the front edge of the back path to the end of the main path. */
export const SIDE_PATH = {
  x: SIDE_PATH_X,
  halfWidth: PATH_WIDTH.minor / 2,
  zMin: BACK_PATH.z + PATH_WIDTH.minor / 2,
  zMax: MAIN_PATH.zMax,
} as const;
/** Stone terrace under the kolong: the house footprint plus 1 m. */
export const KOLONG_PAD = { halfX: WING_END + 1, halfZ: HALF_DEPTH + 1 } as const;
/**
 * Stone apron under the porch posts and the entry stair, from the kolong terrace to the
 * plaza, so the stone continues without a lawn gap under the porch.
 */
export const STAIR_APRON = { halfWidth: 2.25, zMin: KOLONG_PAD.halfZ, zMax: PLAZA.zMin } as const;

/** Site dimensions in world metres. */
export const SITE = {
  /** Open grass plane around the site. */
  groundY: -0.07,
  /** Walk-mode limits: the site is 66 × 66 m. */
  bounds: { halfX: 33, zMin: -20, zMax: 46 },
  /** Raised lawn terrace; its top is LAWN_TOP. It reaches past the side and back paths. */
  lawn: { halfX: SIDE_PATH_X + 4, zMin: BACK_PATH.z - 2.5, zMax: MAIN_PATH.zMax + 1, thickness: 0.37 },
  /** Two hedge rows between the wings and the side paths (mirrored at ±x). */
  shrubs: { x: 24.13, zStart: -9.6, zEnd: 9.18, perSide: 14, radius: 0.55, height: 0.9, wobble: 0.16 },
  /** Walk-mode start on the main path, facing the house. */
  spawnZ: 35,
} as const;

/**
 * Factors that turn the authored plant shapes into metres. Each plant keeps its own `scale`
 * as relative variation. Resulting heights: ornamental trees about 3.7–5.8 m, cemara about
 * 9.7–11.6 m, background trees about 13–15 m, pucuk merah about 1.4 m, agave about 0.8 m.
 */
export const PLANT_SIZE = { ornamentalTree: 3.0, cemara: 1.15, backTree: 2.2, pucukMerah: 1.3, rosette: 1.5 } as const;
/** Extra size of every plant inside the ring of garden paths (side, back and main path end). */
export const INNER_PLANT_SCALE = 1.05;
/** Is (x, z) inside the ring formed by the side paths, the back path and the main path end? */
export const insidePathRing = (x: number, z: number) =>
  Math.abs(x) < SIDE_PATH_X - PATH_WIDTH.minor / 2 && z > BACK_PATH.z + BACK_PATH.halfWidth && z < MAIN_PATH.zMax;
/** Size factor for a plant at (x, z): INNER_PLANT_SCALE inside the path ring, else 1. */
export const plantScaleAt = (x: number, z: number) => (insidePathRing(x, z) ? INNER_PLANT_SCALE : 1);

/**
 * Garden lamp posts. Only the two front lamps carry a PointLight; their intensity and range
 * keep about the same light on the plaza as the taller posts of the old site scale.
 */
export const GARDEN_LAMP = { height: 4, frontIntensity: 70, frontDistance: 30, decay: 1.65 } as const;

export interface SitePaving { name: string; x: [number, number]; z: [number, number]; top: number }
/**
 * Hard surfaces on the lawn: one list for the garden meshes and the walk-mode floor. The
 * tops differ by a few millimetres so overlapping junctions never z-fight. The kolong
 * terrace top is GROUND_Y.
 */
export const SITE_PAVING: readonly SitePaving[] = [
  { name: 'kolong-stone-terrace', x: [-KOLONG_PAD.halfX, KOLONG_PAD.halfX], z: [-KOLONG_PAD.halfZ, KOLONG_PAD.halfZ], top: GROUND_Y },
  { name: 'stair-apron', x: [-STAIR_APRON.halfWidth, STAIR_APRON.halfWidth], z: [STAIR_APRON.zMin, STAIR_APRON.zMax], top: LAWN_TOP + 0.044 },
  { name: 'star-plaza', x: [-PLAZA.halfX, PLAZA.halfX], z: [PLAZA.zMin, PLAZA.zMax], top: LAWN_TOP + 0.078 },
  { name: 'front-diamond-walkway', x: [-MAIN_PATH.halfWidth, MAIN_PATH.halfWidth], z: [MAIN_PATH.zMin, MAIN_PATH.zMax], top: LAWN_TOP + 0.073 },
  ...[-1, 1].flatMap((s): SitePaving[] => [
    {
      name: `cross-diamond-walkway-${s}`,
      x: s < 0 ? [-CROSS_PATH.xMax, -CROSS_PATH.xMin] : [CROSS_PATH.xMin, CROSS_PATH.xMax],
      z: [CROSS_PATH.z - CROSS_PATH.halfWidth, CROSS_PATH.z + CROSS_PATH.halfWidth],
      top: LAWN_TOP + 0.069,
    },
    {
      name: `side-walkway-${s}`,
      x: [s * SIDE_PATH.x - SIDE_PATH.halfWidth, s * SIDE_PATH.x + SIDE_PATH.halfWidth],
      z: [SIDE_PATH.zMin, SIDE_PATH.zMax],
      top: LAWN_TOP + 0.06,
    },
  ]),
  { name: 'back-walkway', x: [-BACK_PATH.halfX, BACK_PATH.halfX], z: [BACK_PATH.z - BACK_PATH.halfWidth, BACK_PATH.z + BACK_PATH.halfWidth], top: LAWN_TOP + 0.056 },
];
export const pavingNamed = (name: string) => SITE_PAVING.find((p) => p.name === name)!;
/** Top of the main garden path, where a visitor starts. */
export const PATH_TOP = pavingNamed('front-diamond-walkway').top;
