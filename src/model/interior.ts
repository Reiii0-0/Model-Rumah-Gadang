import * as THREE from 'three';
import { createArchivalPhotoMaterial, createPlaqueMaterial } from './materials';
import {
  ANJUANG, ANJUANG_EDGE_X, ANJUANG_FLOOR_TOP, ANJUANG_RISE, COLUMN, COLUMN_X, COLUMN_Z, DOOR, DOOR_HEAD, FLOOR_TOP, GRID,
  CHANDELIER, HALF_DEPTH, HALL_HALF, INNER_LINING, LAMP_MIN_CLEARANCE, LAMPS, WING_PENDANT_LIGHT_Y, chandelierHubY, LINING, PORCH, WALL_TOP, WINDOW, WING_END, WING_HALF_DEPTH,
  TIE_BEAM, WING_COLUMN_X, anjuangRailSpans, anjuangStepTop, anjuangStepX, ceilingY, endBoards, floorTopAt, frontBays,
  frontBoards, inWing, isWingBay, porchRidgeY, shoulderBoards, supports, tieBeamBottomAt, tieBeamTopAt, wallTopAt, windowBoards,
  FINIAL, FLOOR_BOTTOM, GROUND_Y, KOLONG_PAD, PORCH_EMERGE_Z, PORCH_ROOF, REVEAL, ROOFS, SLAB_THICKNESS, WALL_HEIGHT, porchRoofY, roofY,
} from './layout';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cappedTubeGeometry } from './tube';

/** Museum furniture is squashed to this share of its authored depth to fit the hall bays. */
const VITRINE_DEPTH_SCALE = .76;

/** Axis-aligned world box around one free-standing furniture assembly. */
export interface FurnitureBounds {
  name: string;
  box: THREE.Box3;
}

export interface InteriorBuild {
	group: THREE.Group;
	ceilingGroup: THREE.Group;
	furniture: FurnitureBounds[];
	lampLights: THREE.Light[];
	lampMaterials: THREE.MeshStandardMaterial[];
	museumItems: Record<string, THREE.Group>;
}

export function buildInterior(
  surfaces: {
    wood: THREE.MeshStandardMaterial;
    ornament: THREE.MeshStandardMaterial;
    bambooWeave: THREE.MeshStandardMaterial;
    rattanMat: THREE.MeshStandardMaterial;
    mahogany: THREE.MeshStandardMaterial;
  } | null
): InteriorBuild {
  const lampLights: THREE.Light[] = [];
  const group = new THREE.Group();
  const museumItems: Record<string, THREE.Group> = {};
  group.name = 'interior';
  group.userData.partId = 'interior';

  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'interior-ceiling-vault';
  ceilingGroup.userData.partId = 'interior';
  ceilingGroup.userData.keepSeparateGroup = true;
  group.add(ceilingGroup);

  const mat = (color: string, roughness = 0.78, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const timber = surfaces?.wood || mat('#312821', 0.84);
  const mahogany = surfaces?.mahogany || mat('#6d2e1b', 0.42);
  const bamboo = surfaces?.bambooWeave || mat('#d8ceb8', 0.9);
  const rattan = surfaces?.rattanMat || mat('#c8b289', 0.76);
  const brass = mat('#c8a951', 0.32, 0.68);
  const darkBronze = mat('#3b3024', 0.45, 0.55);
  const greenStand = mat('#2e6b47', 0.65);
  const redStand = mat('#8a2c24', 0.6);
  const creamShelf = mat('#efeae0', 0.85);
  const lampGlass = new THREE.MeshStandardMaterial({
    color: '#fff3d6',
    emissive: '#ffbe6b',
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  // One glowing material per lamp group, so each group can be dimmed on its own.
  lampGlass.userData.lampGroup = 'gantung';
  const tubeGlass = lampGlass.clone();
  tubeGlass.userData.lampGroup = 'tabung';
  const lanternGlass = lampGlass.clone();
  lanternGlass.userData.lampGroup = 'taman';
  const vitrineGlass = new THREE.MeshStandardMaterial({
    color: '#dce8e6',
    transparent: true,
    opacity: 0.28,
    roughness: 0.15,
    metalness: 0.08,
    depthWrite: false,
  });
  const plaqueMat = createPlaqueMaterial();
  const photoMat0 = createArchivalPhotoMaterial(0);
  const photoMat1 = createArchivalPhotoMaterial(1);

  const geoCache = new Map<string, THREE.BoxGeometry>();
  function box(
    parent: THREE.Object3D,
    name: string,
    size: [number, number, number],
    pos: [number, number, number],
    material: THREE.Material,
    rotY = 0
  ) {
    const key = size.join(',');
    let g = geoCache.get(key);
    if (!g) {
      g = new THREE.BoxGeometry(...size);
      geoCache.set(key, g);
    }
    const m = new THREE.Mesh(g, material);
    m.name = name;
    m.position.set(...pos);
    if (rotY !== 0) m.rotation.y = rotY;
    m.castShadow = material !== vitrineGlass;
    m.receiveShadow = material !== vitrineGlass;
    parent.add(m);
    return m;
  }

  // 1. Woven rattan floor mat (tikar rotan) & stepped-up Anjuang platforms
  const MAT = 0.02;
  const hallZ = INNER_LINING.faceZ;
  const matY = (floor: number) => floor + MAT / 2;
  box(group, 'main-hall-rattan-floor', [2 * HALL_HALF, MAT, 2 * hallZ], [0, matY(FLOOR_TOP), 0], rattan);
  for (const x of COLUMN_X) box(group, `floor-batten-x-${x}`, [.08, .025, 2 * hallZ], [x, FLOOR_TOP + MAT + .0125, 0], timber);
  for (const z of COLUMN_Z.filter((z) => Math.abs(z) < HALF_DEPTH)) box(group, `floor-batten-z-${z}`, [2 * HALL_HALF, .025, .08], [0, FLOOR_TOP + MAT + .0125, z], timber);
  for (const sign of [-1, 1]) {
    const { rail } = ANJUANG;
    const wingLength = INNER_LINING.faceEndX - ANJUANG_EDGE_X;
    box(group, `anjuang-rattan-floor-${sign}`, [wingLength, MAT, 2 * INNER_LINING.faceWingZ], [sign * (ANJUANG_EDGE_X + wingLength / 2), matY(ANJUANG_FLOOR_TOP), 0], rattan);
    // Riser face of the raised anjuang, across the middle lanjar.
    box(group, `anjuang-step-riser-${sign}`, [.06, ANJUANG_RISE, 2 * WING_HALF_DEPTH], [sign * (ANJUANG_EDGE_X + .03 - REVEAL), FLOOR_TOP + ANJUANG_RISE / 2, 0], timber);
    for (let i = 0; i < ANJUANG.steps.count; i++) {
      const top = anjuangStepTop(i), [x0, x1] = anjuangStepX(i);
      box(group, `anjuang-step-${sign}-${i + 1}`, [x1 - x0, top - FLOOR_TOP, 2 * ANJUANG.steps.halfWidth], [sign * (x0 + x1) / 2, (top + FLOOR_TOP) / 2, 0], mahogany);
    }
    // Low wooden balustrade on the anjuang edge with the opening above the steps.
    const railTop = ANJUANG_FLOOR_TOP + rail.height;
    for (const [z0, z1] of anjuangRailSpans()) {
      const zCenter = (z0 + z1) / 2, zLen = z1 - z0;
      box(group, `anjuang-rail-top-${sign}-${zCenter}`, [.09, .07, zLen], [sign * rail.x, railTop - .035, zCenter], mahogany);
      box(group, `anjuang-rail-bot-${sign}-${zCenter}`, [.07, .06, zLen], [sign * rail.x, ANJUANG_FLOOR_TOP + .12, zCenter], timber);
      // Balusters stand between the rail ends and the corner column faces, clear of both.
      const face = WING_HALF_DEPTH - COLUMN.size / 2;
      const b0 = Math.max(z0, -face) + .025, b1 = Math.min(z1, face) - .025;
      const posts = Math.max(2, Math.round((b1 - b0) / .12));
      for (let p = 0; p <= posts; p++)
        box(group, `anjuang-baluster-${sign}-${zCenter}-${p}`, [.04, rail.height - .09, .04], [sign * rail.x, ANJUANG_FLOOR_TOP + MAT + (rail.height - .09) / 2, b0 + (b1 - b0) * p / posts], timber);
    }
  }

  // 2. Column plinth bases (umpak dalam) and carved neck bands (cincin ukir tiang)
  for (const { x, z } of supports) {
    if (Math.abs(z) > HALF_DEPTH - .01 || (inWing(x) && Math.abs(z) > WING_HALF_DEPTH - .01)) continue; // inside the walls
    // Corner columns where the shoulder wall meets the wing wall: a ring would stick out of the corner.
    if (Math.abs(x) > HALL_HALF - .01 && Math.abs(z) > WING_HALF_DEPTH - .01) continue;
    const floor = floorTopAt(x);
    box(group, `pillar-plinth-${x}-${z}`, [.42, .12, .42], [x, floor + .06, z], darkBronze);
    box(group, `pillar-carved-band-${x}-${z}`, [.36, .14, .36], [x, floor + 1.1, z], timber);
  }

  // 3. Tie beams (balok tarik), longitudinal beams, king posts, and the pitched woven ceiling
  //    (plafon anyaman bilik bambu). The ceiling follows ceilingY(); the bamboo lining of every
  //    wall continues up to it, so no open band remains between wall and ceiling.
  /**
   * Flat panel in a vertical wall plane from (x0, z0) to (x1, z1), between bottom(x, z) and
   * top(x, z), centred on the line with the given thickness.
   */
  function wallPanel(parent: THREE.Object3D, name: string, material: THREE.Material, x0: number, z0: number, x1: number, z1: number,
    bottom: (x: number, z: number) => number, top: (x: number, z: number) => number, thickness: number) {
    const length = Math.hypot(x1 - x0, z1 - z0), shape = new THREE.Shape(), n = 24;
    const at = (t: number) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t] as const;
    shape.moveTo(0, bottom(...at(0)));
    for (let i = 0; i <= n; i++) shape.lineTo(length * i / n, top(...at(i / n)));
    for (let i = n; i >= 0; i--) shape.lineTo(length * i / n, bottom(...at(i / n)));
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }), material);
    const r = -Math.atan2(z1 - z0, x1 - x0);
    mesh.name = name; mesh.rotation.y = r;
    mesh.position.set(x0 - Math.sin(r) * thickness / 2, 0, z0 - Math.cos(r) * thickness / 2);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  }
  const hallBeams = { top: tieBeamTopAt(0), bottom: tieBeamBottomAt(0) };
  for (const x of COLUMN_X)
    box(group, `tie-beam-transverse-${x}`, [TIE_BEAM.width, TIE_BEAM.depth, 2 * HALF_DEPTH], [x, (hallBeams.top + hallBeams.bottom) / 2, 0], timber);
  for (const sign of [-1, 1]) for (const wx of WING_COLUMN_X) {
    const x = sign * wx;
    box(group, `tie-beam-wing-${x}`, [TIE_BEAM.width, TIE_BEAM.depth, 2 * WING_HALF_DEPTH], [x, (tieBeamTopAt(x) + tieBeamBottomAt(x)) / 2, 0], timber);
  }
  // Longitudinal beams on the lanjar boundaries, just under the tie beams.
  for (const z of [-WING_HALF_DEPTH, WING_HALF_DEPTH])
    box(group, `tie-beam-longitudinal-${z}`, [2 * HALL_HALF, 0.2, 0.2], [0, hallBeams.bottom + .1 - .03, z], timber);

  const RIDGE_BEAM = 0.18;
  for (const wing of [-1, 0, 1]) {
    const x0 = wing === 0 ? -HALL_HALF : wing * HALL_HALF, x1 = wing === 0 ? HALL_HALF : wing * WING_END;
    const width = Math.abs(x1 - x0), center = (x0 + x1) / 2;
    // Each slope runs from the ridge to the wall centre line, where it ends inside the wall head.
    const edgeZ = wing === 0 ? HALF_DEPTH : WING_HALF_DEPTH;
    const ridge = ceilingY(center, 0), edge = ceilingY(center, edgeZ);
    for (const side of [-1, 1]) {
      const panel = box(ceilingGroup, `woven-ceiling-${wing}-${side}`, [width, .03, Math.hypot(edgeZ, ridge - edge)], [center, (ridge + edge) / 2 + .015, side * edgeZ / 2], bamboo);
      panel.rotation.x = side * Math.atan2(ridge - edge, edgeZ);
      // Purlin halfway down each slope.
      box(ceilingGroup, `ceiling-purlin-${wing}-${side}`, [width, .08, .09], [center, ceilingY(center, edgeZ / 2) - .04, side * edgeZ / 2], timber);
    }
    box(ceilingGroup, `ceiling-ridge-beam-${wing}`, [width, RIDGE_BEAM, RIDGE_BEAM], [center, ridge - RIDGE_BEAM / 2, 0], timber);
  }
  // King posts from each tie beam up to the ceiling ridge beam, in the hall and the wings.
  for (const x of [...COLUMN_X, ...WING_COLUMN_X.flatMap((x) => [-x, x])]) {
    const y0 = tieBeamTopAt(x), y1 = ceilingY(x, 0) - RIDGE_BEAM;
    box(ceilingGroup, `king-post-${x}`, [0.16, y1 - y0, 0.16], [x, (y0 + y1) / 2, 0], timber);
  }
  // Board closing the height step between the hall and the raised wing ceilings.
  for (const sign of [-1, 1]) {
    const x = sign * HALL_HALF;
    wallPanel(ceilingGroup, `ceiling-step-board-${sign}`, timber, x, -WING_HALF_DEPTH, x, WING_HALF_DEPTH,
      (_x, z) => ceilingY(x - sign * .01, z) - .02, (_x, z) => ceilingY(x + sign * .01, z) + .03, .04);
  }
  // Bamboo lining from each wall top up to the ceiling.
  const liningTop = (x: number, z: number) => ceilingY(x, z) + .01;
  for (const side of [-1, 1]) {
    wallPanel(group, `lining-head-hall-${side}`, bamboo, -HALL_HALF, side * INNER_LINING.z, HALL_HALF, side * INNER_LINING.z, () => WALL_TOP, liningTop, LINING.thickness);
    for (const sign of [-1, 1]) {
      const z = side * INNER_LINING.wingZ, x = sign * (HALL_HALF - (HALF_DEPTH - INNER_LINING.z));
      wallPanel(group, `lining-head-wing-${sign}-${side}`, bamboo, sign * HALL_HALF, z, sign * INNER_LINING.endX, z, (px) => wallTopAt(px), liningTop, LINING.thickness);
      wallPanel(group, `lining-head-shoulder-${sign}-${side}`, bamboo, x, side * WING_HALF_DEPTH, x, side * INNER_LINING.z, () => WALL_TOP, liningTop, LINING.thickness);
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * INNER_LINING.endX;
    wallPanel(group, `lining-head-end-${sign}`, bamboo, x, -INNER_LINING.wingZ, x, INNER_LINING.wingZ, (px) => wallTopAt(px), liningTop, LINING.thickness);
  }

  // 4. Interior woven-bamboo wall lining (panel bilik bambu dinding dalam) with window & door cutouts
  for (const sign of [-1, 1]) {
    for (const [i, bay] of frontBays.entries()) {
      const z = sign * (isWingBay(bay) ? INNER_LINING.wingZ : INNER_LINING.z);
      for (const [j, b] of frontBoards(bay).entries())
        box(group, `wall-lining-${sign}-${i}-${j}`, [b.width, b.height, LINING.thickness], [b.x, b.y, z], bamboo);
      // Hang the archival frames on the solid wall above the inner rear windows.
      if (sign < 0 && !isWingBay(bay)) {
        const y = bay.floor + WINDOW.sill + WINDOW.height + .5;
        box(group, `wall-photo-frame-${i}`, [.58, .58, .04], [bay.x, y, z + .036], timber);
        box(group, `wall-photo-print-${i}`, [.51, .51, .025], [bay.x, y, z + .07], i % 2 ? photoMat0 : photoMat1);
      }
    }
    // Shoulder walls (x = ±HALL_HALF, both lanjar sides) and the rear centre bay.
    for (const side of [-1, 1])
      for (const [j, b] of shoulderBoards().entries())
        box(group, `shoulder-lining-${sign}-${side}-${j}`, [LINING.thickness, b.height, b.width], [sign * (HALL_HALF - (HALF_DEPTH - INNER_LINING.z)), b.y, side * b.x], bamboo);
  }
  for (const [j, b] of windowBoards(0, GRID, FLOOR_TOP, WALL_TOP).entries())
    box(group, `rear-center-lining-${j}`, [b.width, b.height, LINING.thickness], [b.x, b.y, -INNER_LINING.z], bamboo);
  // Front centre bay: lining beside and above the doorway.
  for (const s of [-1, 1]) {
    const jamb = GRID / 2 - DOOR.hingeX;
    box(group, `door-side-lining-${s}`, [jamb, WALL_TOP - FLOOR_TOP, LINING.thickness], [s * (DOOR.hingeX + jamb / 2), (FLOOR_TOP + WALL_TOP) / 2, INNER_LINING.z], bamboo);
  }
  box(group, 'door-head-lining', [2 * DOOR.hingeX, WALL_TOP - DOOR_HEAD - REVEAL, LINING.thickness], [0, (DOOR_HEAD + REVEAL + WALL_TOP) / 2, INNER_LINING.z], bamboo);

  // End walls interior bamboo lining
  for (const sign of [-1, 1]) {
    const x = sign * INNER_LINING.endX;
    for (const [j, b] of endBoards().entries()) {
      box(group, `inner-end-bamboo-${sign}-${j}`, [LINING.thickness, b.height, b.width], [x, b.y, b.x], bamboo);
    }
    // Large historical frame on each end wall, above and between the two windows.
    const y = ANJUANG_FLOOR_TOP + WINDOW.sill + WINDOW.height + .55;
    box(group, `end-wall-frame-${sign}`, [0.04, 0.96, 0.78], [sign * (INNER_LINING.faceEndX - .02), y, 0], timber);
    box(group, `end-wall-pic-${sign}`, [0.045, 0.84, 0.66], [sign * (INNER_LINING.faceEndX - .045), y, 0], photoMat0);
  }

  // The national emblem is omitted until a faithful, verified asset is available.

  // Pillar-mounted archival frames (seen on foreground pillars in pdikm-interior.jpg). The photo
  // also shows small lantern sconces on these pillars; they are left out because they would
  // glow without lighting anything.
  for (const x of COLUMN_X.filter(x=>Math.abs(x)>1 && Math.abs(x)<5)) {
    box(group, `pillar-notice-frame-${x}`, [0.34, 0.44, 0.03], [x, FLOOR_TOP + 1.6, -WING_HALF_DEPTH + COLUMN.size / 2 + .015], timber);
    box(group, `pillar-notice-pic-${x}`, [0.28, 0.38, 0.035], [x, FLOOR_TOP + 1.6, -WING_HALF_DEPTH + COLUMN.size / 2 + .04], photoMat1);
  }

  // 5. Lamps. Every fixture hangs from a structural member (tie beam or ceiling ridge beam),
  //    never closer than LAMP_MIN_CLEARANCE to the floor below it. Unshadowed point lights
  //    have a range that ends above the kolong ground and inside the walls; the fixed
  //    downlights cast static shadows (rendered once) so the floor blocks them from the kolong.
  /** Record a lamp: its intensity is restored from baseIntensity when lamps are switched on. */
  const addLamp = (light: THREE.Light, parent: THREE.Object3D, lampGroup: 'gantung' | 'tabung' | 'taman') => {
    light.userData.baseIntensity = light.intensity;
    light.userData.lampGroup = lampGroup;
    lampLights.push(light); parent.add(light);
    return light;
  };
  const staticShadow = (light: THREE.SpotLight) => {
    light.castShadow = true;
    light.shadow.mapSize.set(512, 512); light.shadow.bias = -.0002; light.shadow.normalBias = .025;
    light.shadow.autoUpdate = false; light.shadow.needsUpdate = true;
  };
  /** Multi-arm chandelier (seen in pdikm-interior.jpg) hanging from hangY with its hub at `hub`. */
  function chandelier(name: string, x: number, z: number, hangY: number, hub: number, floor: number, distance: number, intensity: number) {
    if (hub - CHANDELIER.drop < floor + LAMP_MIN_CLEARANCE - 1e-6) throw new Error(`${name} hangs too low`);
    const ch = new THREE.Group();
    ch.name = name;
    ch.position.set(x, hub, z);
    group.add(ch);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, hangY - hub, 8), darkBronze);
    rod.position.y = (hangY - hub) / 2;
    ch.add(rod);
    ch.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), brass));
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3;
      const rx = Math.cos(ang) * 0.42, rz = Math.sin(ang) * 0.42;
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(rx * .6, -.24, rz * .6), new THREE.Vector3(rx, -.1, rz), new THREE.Vector3(rx, .02, rz)]);
      ch.add(new THREE.Mesh(cappedTubeGeometry(curve, 12, .018, 6), darkBronze));
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), lampGlass);
      cup.scale.set(1, .7, 1);
      cup.position.set(rx, 0.05, rz);
      cup.name = `${name}-shade-${a}`;
      ch.add(cup);
    }
    const light = new THREE.PointLight('#ffe0b1', intensity, distance, 2);
    light.position.set(x, hub, z); light.name = `${name}-source`;
    addLamp(light, group, 'gantung');
  }
  // Hall chandeliers straight below the tie beams at x = ±4.5, ±10.5.
  for (const x of LAMPS.chandelierX) chandelier(`chandelier-${x}`, x, 0, tieBeamBottomAt(x), chandelierHubY(x), FLOOR_TOP, LAMPS.chandelierDistance, 45);

  // Wing pendants from the wing ceiling ridge beam, centred in each anjuang.
  for (const sign of [-1, 1]) {
    const x = sign * LAMPS.wingX, top = ceilingY(x, 0) - .18;
    const bottom = WING_PENDANT_LIGHT_Y - .08, shade = .36;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, top - (bottom + shade), 8), darkBronze);
    rod.position.set(x, (top + bottom + shade) / 2, 0); rod.name = `wing-pendant-rod-${sign}`; group.add(rod);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.1, .2, shade, 12, 1, true), brass);
    body.position.set(x, bottom + shade / 2, 0); body.name = `wing-pendant-shade-${sign}`; group.add(body);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), lampGlass);
    bulb.position.set(x, bottom + .08, 0); group.add(bulb);
    const light = new THREE.PointLight('#ffe0b1', 20, LAMPS.wingDistance, 2);
    light.position.set(x, bottom + .08, 0); light.name = `wing-pendant-source-${sign}`;
    addLamp(light, group, 'gantung');
  }

  // Tube fixtures fixed under the tie beams (Inside_the_PDIKM.JPG), the housing running along z.
  for (const x of LAMPS.tubeX) for (const z of LAMPS.tubeZ) {
    const y = tieBeamBottomAt(x);
    box(group, `tube-housing-${x}-${z}`, [.16, .08, 1.3], [x, y - .04, z], creamShelf);
    box(group, `tube-diffuser-${x}-${z}`, [.09, .035, 1.18], [x, y - .0975, z], tubeGlass);
    const light = new THREE.SpotLight('#fff1d8', 55, 6, Math.PI * .44, .65, 2);
    light.position.set(x, y - .12, z); light.target.position.set(x, FLOOR_TOP, z);
    light.name = `tube-source-${x}-${z}`;
    staticShadow(light);
    addLamp(light, group, 'tabung'); group.add(light.target);
  }

  // Porch lantern hanging from the porch roof ridge over the middle of the porch. It casts a
  // static shadow so the porch floor blocks it from the kolong; house.ts refreshes the
  // shadow while the door leaves swing (userData.followsDoor).
  {
    const z = (PORCH.zMin + PORCH.zMax) / 2, top = porchRidgeY(z) - .12;
    const bottom = PORCH.top + LAMP_MIN_CLEARANCE + .5, height = .45;
    const lantern = new THREE.Group(); lantern.name = 'porch-lantern'; group.add(lantern);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, top - (bottom + height), 8), darkBronze);
    chain.position.set(0, (top + bottom + height) / 2, z); lantern.add(chain);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, height, 6, 1, true), darkBronze);
    cage.position.set(0, bottom + height / 2, z); lantern.add(cage);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(.22, .14, 6), darkBronze);
    roof.position.set(0, bottom + height + .07, z); lantern.add(roof);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(.12, .09, height - .08, 6), lanternGlass);
    glow.position.set(0, bottom + height / 2, z); lantern.add(glow);
    const light = new THREE.SpotLight('#ffd9a0', 30, 6, Math.PI * .45, .6, 2);
    light.position.set(0, bottom + .05, z); light.target.position.set(0, PORCH.top, z);
    light.name = 'porch-lantern-source'; light.userData.followsDoor = true;
    staticShadow(light);
    addLamp(light, group, 'taman'); group.add(light.target);
  }

  // 6. Inauguration Plaque on Carved Green-and-Red Minang Stand (prasasti peresmian PDIKM in foreground)
  const plaqueGroup = new THREE.Group();
  plaqueGroup.name = 'inauguration-plaque-stand';
  plaqueGroup.position.set(-1.05, 2.05, 1.55);
  plaqueGroup.rotation.y = 0.38;
  group.add(plaqueGroup);
  box(plaqueGroup, 'plaque-base-tier1', [0.68, 0.1, 0.54], [0, 0.05, 0], redStand);
  box(plaqueGroup, 'plaque-base-tier2', [0.56, 0.12, 0.42], [0, 0.16, 0], greenStand);
  const easel = new THREE.Group();
  easel.position.set(0, 0.7615, 0);
  easel.rotation.x = -0.18;
  plaqueGroup.add(easel);
  box(easel, 'plaque-frame-green', [0.62, 1.08, 0.07], [0, 0, -0.02], greenStand);
  box(easel, 'plaque-frame-red', [0.56, 1.0, 0.08], [0, 0, 0], redStand);
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.88), plaqueMat);
  slab.position.set(0, 0, 0.045);
  slab.name = 'plaque-inscription-face';
  easel.add(slab);
  // Twin miniature gonjong horns crowning the plaque stand
  for (const s of [-1, 1]) {
    box(easel, `plaque-gonjong-horn-${s}`, [0.08, 0.24, 0.06], [s * 0.22, 0.6, 0], brass, s * 0.2);
  }

  // 7. Polished Mahogany Reception & Guestbook Desk (meja penerima tamu di kanan depan)
  const deskGroup = new THREE.Group();
  deskGroup.name = 'reception-desk-assembly';
  deskGroup.position.set(3.1, 2.05, 1.85);
  group.add(deskGroup);
  // Front counter & side return counter
  box(deskGroup, 'reception-front-body', [2.35, 0.82, 0.68], [0, 0.41, 0], mahogany);
  box(deskGroup, 'reception-front-top', [2.46, 0.06, 0.76], [0, 0.85, 0], timber);
  box(deskGroup, 'reception-side-body', [0.68, 0.96, 1.65], [-1.35, 0.48, -0.48], mahogany);
  box(deskGroup, 'reception-side-top', [0.76, 0.06, 1.74], [-1.35, 0.99, -0.48], timber);
  // Guestbook on counter
  box(deskGroup, 'guestbook-cover', [0.36, 0.03, 0.26], [0.35, 0.895, 0], redStand, 0.12);
  box(deskGroup, 'guestbook-pages', [0.33, 0.035, 0.23], [0.35, 0.9, 0], creamShelf, 0.12);
  // Two reception chairs behind the counter
  for (const cx of [-0.45, 0.55]) {
    box(deskGroup, `reception-chair-seat-${cx}`, [0.46, 0.06, 0.44], [cx, 0.46, -0.62], mahogany);
    box(deskGroup, `reception-chair-back-${cx}`, [0.44, 0.48, 0.06], [cx, 0.72, -0.82], creamShelf);
    for (const lx of [-0.19, 0.19])
      for (const lz of [-0.18, 0.18])
        box(deskGroup, `reception-chair-leg-${cx}-${lx}-${lz}`, [0.05, 0.45, 0.05], [cx + lx, 0.225, -0.62 + lz], timber);
  }


  // 8. Glass-and-Timber Museum Display Vitrines with Minangkabau artifacts
  const vitrines: THREE.Group[] = [];

  const artifactRed = mat('#782e2b', 0.82);
  const artifactGold = mat('#c8a951', 0.32, 0.68);
  const artifactPaper = mat('#e8d9b8', 0.94);
  const artifactInk = mat('#493426', 0.9);
  const artifactClay = mat('#a65335', 0.78);
  const artifactGreen = mat('#536d3e', 0.88);
  const artifactBlack = mat('#29251f', 0.7);
  const artifactBamboo = mat('#c7a66c', 0.84);

  function exhibitMesh(
    parent: THREE.Object3D,
    name: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    pos: [number, number, number],
    rot: [number, number, number] = [0, 0, 0]
  ) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function exhibitCylinder(
    parent: THREE.Object3D,
    name: string,
    radiusTop: number,
    radiusBottom: number,
    height: number,
    pos: [number, number, number],
    material: THREE.Material,
    rot: [number, number, number] = [0, 0, 0],
    segments = 10
  ) {
    return exhibitMesh(
      parent,
      name,
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
      material,
      pos,
      rot
    );
  }

  function exhibitLathe(
    parent: THREE.Object3D,
    name: string,
    profile: [number, number][],
    pos: [number, number, number],
    material: THREE.Material,
    segments = 12
  ) {
    const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));

    return exhibitMesh(
      parent,
      name,
      new THREE.LatheGeometry(points, segments),
      material,
      pos
    );
  }

  function exhibitTorus(
    parent: THREE.Object3D,
    name: string,
    radius: number,
    tube: number,
    pos: [number, number, number],
    material: THREE.Material,
    rot: [number, number, number] = [0, 0, 0]
  ) {
    return exhibitMesh(
      parent,
      name,
      new THREE.TorusGeometry(radius, tube, 6, 16),
      material,
      pos,
      rot
    );
  }

  function exhibitBlade(
    parent: THREE.Object3D,
    name: string,
    points: [number, number][],
    pos: [number, number, number],
    material: THREE.Material
  ) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);

    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i][0], points[i][1]);
    }

    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.004,
      bevelThickness: 0.003,
    });

    return exhibitMesh(parent, name, geometry, material, pos);
  }

  /**
   * Scale model of the house for a vitrine shelf, merged into one mesh per material. Every
   * dimension comes from layout.ts, so the miniature follows the full-size model.
   */
  function buildMiniRumahGadang(vitrine: THREE.Group, shelfTop: number) {
    const S = 1 / 35;
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const add = (m: THREE.Material, g: THREE.BufferGeometry) => {
      if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
      (parts.get(m) ?? parts.set(m, []).get(m)!).push(g);
    };
    const cube = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      add(m, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    /** Body whose walls lean outward toward the top, as the rumah gadang body does. */
    const flaredBody = (m: THREE.Material, cx: number, hx: number, hz: number, y0: number, y1: number, flare: number) => {
      const g = new THREE.BoxGeometry(2 * hx, y1 - y0, 2 * hz);
      const pos = g.getAttribute('position');
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) {
        pos.setX(i, pos.getX(i) + Math.sign(pos.getX(i)) * flare);
        pos.setZ(i, pos.getZ(i) + Math.sign(pos.getZ(i)) * flare);
      }
      g.computeVertexNormals();
      add(m, g.translate(cx, (y0 + y1) / 2, 0));
    };
    /** Grid surface (u, v) ∈ [0, 1]² → point; used for the curved roofs. */
    const surface = (m: THREE.Material, at: (u: number, v: number) => [number, number, number], nu: number, nv: number) => {
      const position: number[] = [], index: number[] = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) position.push(...at(i / nu, j / nv));
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        index.push(a, c, b, b, c, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      g.setIndex(index); g.computeVertexNormals();
      add(m, g);
    };
    /** Gable under a gonjong end: wall top up to the roof line, in the plane x = const. */
    const gable = (m: THREE.Material, x: number, hz: number, bottom: number, top: (z: number) => number) => {
      const shape = new THREE.Shape();
      shape.moveTo(-hz, bottom);
      for (let i = 0; i <= 16; i++) { const z = -hz + 2 * hz * i / 16; shape.lineTo(z, Math.max(bottom, top(z))); }
      shape.lineTo(hz, bottom);
      // Shape x becomes world −z after the quarter turn; the roof line is symmetric in z.
      add(m, new THREE.ShapeGeometry(shape).rotateY(Math.PI / 2).translate(x, 0, 0));
    };
    const stone = mat('#8b8478', 0.92), wood = mat('#4a3626', 0.8), floor = mat('#5e2a19', 0.6);
    const wall = mat('#7a2e26', 0.8); wall.side = THREE.DoubleSide;
    const roofMat = mat('#2b2620', 0.85); roofMat.side = THREE.DoubleSide;
    const gold = artifactGold, glazing = mat('#1f1a15', 0.5);

    // Stone terrace and the kolong columns.
    cube(stone, -KOLONG_PAD.halfX, KOLONG_PAD.halfX, 0, GROUND_Y, -KOLONG_PAD.halfZ, KOLONG_PAD.halfZ);
    const post = 0.45;
    for (const { x, z } of supports) cube(wood, x - post / 2, x + post / 2, GROUND_Y, floorTopAt(x) - SLAB_THICKNESS, z - post / 2, z + post / 2);
    // Floors: the hall, and the anjuang raised at each end.
    cube(floor, -HALL_HALF, HALL_HALF, FLOOR_BOTTOM, FLOOR_TOP, -HALF_DEPTH - .2, HALF_DEPTH + .2);
    for (const s of [-1, 1]) {
      const [x0, x1] = [s * HALL_HALF, s * (WING_END + .2)].sort((a, b) => a - b);
      cube(floor, x0, x1, ANJUANG_FLOOR_TOP - .35, ANJUANG_FLOOR_TOP, -WING_HALF_DEPTH - .2, WING_HALF_DEPTH + .2);
    }
    // Body walls, flaring out toward the eaves, with dark bands at floor and wall head.
    const flare = 0.35;
    flaredBody(wall, 0, HALL_HALF, HALF_DEPTH, FLOOR_TOP, WALL_TOP, flare);
    cube(floor, -HALL_HALF - .1, HALL_HALF + .1, FLOOR_TOP - .05, FLOOR_TOP + .3, -HALF_DEPTH - .1, HALF_DEPTH + .1);
    cube(floor, -HALL_HALF - flare - .1, HALL_HALF + flare + .1, WALL_TOP - .25, WALL_TOP, -HALF_DEPTH - flare - .1, HALF_DEPTH + flare + .1);
    for (const s of [-1, 1]) {
      const cx = s * (HALL_HALF + WING_END) / 2, hx = (WING_END - HALL_HALF) / 2, top = wallTopAt(cx);
      flaredBody(wall, cx, hx, WING_HALF_DEPTH, ANJUANG_FLOOR_TOP, top, flare);
      cube(floor, cx - hx - .1, cx + hx + .1, ANJUANG_FLOOR_TOP - .05, ANJUANG_FLOOR_TOP + .3, -WING_HALF_DEPTH - .1, WING_HALF_DEPTH + .1);
      cube(floor, cx - hx - flare - .1, cx + hx + flare + .1, top - .25, top, -WING_HALF_DEPTH - flare - .1, WING_HALF_DEPTH + flare + .1);
    }
    // Windows in every bay of the front and back walls, set on the flared face; door in the middle.
    const faceAt = (hz: number, y0: number, y: number) => hz + flare * (y - y0) / WALL_HEIGHT + .04;
    const pane = (x: number, z: number, y0: number, w: number, h: number) => cube(glazing, x - w / 2, x + w / 2, y0, y0 + h, z - .04, z + .04);
    for (let i = 0; i < COLUMN_X.length - 1; i++) {
      const x = (COLUMN_X[i] + COLUMN_X[i + 1]) / 2, y = FLOOR_TOP + .8;
      for (const s of [-1, 1]) if (s < 0 || Math.abs(x) > GRID / 2) pane(x, s * faceAt(HALF_DEPTH, FLOOR_TOP, y + .7), y, 1.1, 1.4);
    }
    pane(0, faceAt(HALF_DEPTH, FLOOR_TOP, FLOOR_TOP + 1), FLOOR_TOP, 1.6, 2.1);
    for (const s of [-1, 1]) for (const x of [HALL_HALF + GRID / 2, HALL_HALF + 1.5 * GRID]) {
      const y = ANJUANG_FLOOR_TOP + .8;
      for (const side of [-1, 1]) pane(s * x, side * faceAt(WING_HALF_DEPTH, ANJUANG_FLOOR_TOP, y + .7), y, 1.1, 1.4);
    }
    // The three gonjong roofs, their end gables and finials.
    for (const r of ROOFS) {
      const spans: [number, number][] = r.start > 0 ? [[r.start, r.half], [-r.half, -r.start]] : [[-r.half, r.half]];
      for (const [x0, x1] of spans) surface(roofMat, (u, v) => {
        const x = x0 + (x1 - x0) * u, z = -r.depth + 2 * r.depth * v;
        return [x, roofY(r, x, z), z];
      }, 32, 16);
      const hz = r.id === 'middle' ? HALF_DEPTH : WING_HALF_DEPTH;
      for (const s of [-1, 1]) {
        const x = s * (r.half - .8);
        gable(wall, x, hz, wallTopAt(x) - .3, (z) => roofY(r, x, z) - .1);
        add(gold, new THREE.ConeGeometry(.16, FINIAL, 8).translate(s * r.half, r.tip + FINIAL / 2, 0));
      }
    }
    // Porch with its own gonjong pointing to the front, posts and stair.
    cube(floor, -PORCH.halfWidth, PORCH.halfWidth, FLOOR_BOTTOM, PORCH.top, PORCH.zMin, PORCH.zMax);
    for (const s of [-1, 1]) {
      cube(wood, s * PORCH.post.x - post / 2, s * PORCH.post.x + post / 2, GROUND_Y, PORCH_ROOF.eaveY, PORCH.post.z - post / 2, PORCH.post.z + post / 2);
      cube(wood, s * PORCH.post.x - post / 2, s * PORCH.post.x + post / 2, GROUND_Y, PORCH.top, PORCH.zMin + post / 2, PORCH.zMin + post);
    }
    surface(roofMat, (u, v) => {
      const x = -PORCH_ROOF.halfWidth + 2 * PORCH_ROOF.halfWidth * u, z = PORCH_EMERGE_Z + (PORCH.zMax + .3 - PORCH_EMERGE_Z) * v;
      return [x, porchRoofY(x, z), z];
    }, 16, 16);
    {
      const shape = new THREE.Shape(), hw = PORCH.halfWidth, z = PORCH.zMax - .1;
      shape.moveTo(-hw, PORCH_ROOF.eaveY - .2);
      for (let i = 0; i <= 12; i++) { const x = -hw + 2 * hw * i / 12; shape.lineTo(x, porchRoofY(x, z) - .1); }
      shape.lineTo(hw, PORCH_ROOF.eaveY - .2);
      add(wall, new THREE.ShapeGeometry(shape).translate(0, 0, z));
      add(gold, new THREE.ConeGeometry(.14, FINIAL * .8, 8).translate(0, PORCH_ROOF.tipY + FINIAL * .4, PORCH.zMax));
    }
    // A short straight stair (the miniature shortens its run to fit the vitrine).
    const steps = 6, run = 1.6, rise = (PORCH.top - GROUND_Y) / (steps + 1);
    for (let k = 0; k < steps; k++) {
      const z = PORCH.zMax + run - (k + 1) * run / steps;
      cube(wood, -1, 1, GROUND_Y, GROUND_Y + (k + 1) * rise, z, z + run / steps);
    }

    // Undo the vitrine's depth squash so the model keeps its true proportions.
    const zOffset = -.025;
    for (const [m, geometries] of parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geometries), m);
      geometries.forEach((g) => g.dispose());
      mesh.name = `mini-rumah-gadang-${(m as THREE.MeshStandardMaterial).color.getHexString()}`;
      mesh.scale.set(S, S, S / VITRINE_DEPTH_SCALE);
      mesh.position.set(0, shelfTop, zOffset / VITRINE_DEPTH_SCALE);
      mesh.castShadow = false; mesh.receiveShadow = true;
      vitrine.add(mesh);
    }
  }

  function addVitrine(id: string, x: number, z: number, w: number, d: number, h = 1.62) {
    const v = new THREE.Group();
    v.name = `vitrine-${id}`;
    v.position.set(x, 2.05, z);
    group.add(v);
    vitrines.push(v);

    // Base cabinet, shelves, and top frame
    // 2 mm inside the corner posts' outer faces, so post and cabinet never share a face.
    box(v, `${id}-base`, [w - 0.004, 0.38, d - 0.004], [0, 0.19, 0], mahogany);
    box(v, `${id}-shelf-1`, [w - 0.08, 0.035, d - 0.08], [0, 0.82, 0], creamShelf);
    box(v, `${id}-shelf-2`, [w - 0.08, 0.035, d - 0.08], [0, 1.22, 0], creamShelf);
    box(v, `${id}-top-frame`, [w + 0.04, 0.06, d + 0.04], [0, h, 0], timber);

    // Corner posts
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(
          v,
          `${id}-post-${sx}-${sz}`,
          [0.06, h, 0.06],
          [sx * (w / 2 - 0.03), h / 2, sz * (d / 2 - 0.03)],
          timber
        );
      }
    }

    // Transparent glass enclosure
    const glassGroup = new THREE.Group();
    glassGroup.name = `${id}-glass-layer`;
    glassGroup.userData.keepSeparateGroup = true;
    v.add(glassGroup);

    const glass = box(
      glassGroup,
      `${id}-glass`,
      [w - 0.04, h - 0.42, d - 0.04],
      [0, 0.38 + (h - 0.42) / 2, 0],
      vitrineGlass
    );

    // Allow clicks to pass through the glass to the displayed artifacts
    glass.raycast = () => {};

    return v;
  }

  // Vitrine 1: Traditional clothing, songket, and jewelry
  const clothingVitrine = addVitrine('rear-left-1', -5.8, -3.15, 1.85, 0.68, 1.72);

  // Folded songket fabric
  box(clothingVitrine, 'songket-display-base', [0.7, 0.025, 0.34], [-0.4, 0.85, 0], darkBronze);
  box(clothingVitrine, 'folded-songket-bottom', [0.62, 0.07, 0.3], [-0.4, 0.8975, 0], artifactRed);
  box(clothingVitrine, 'folded-songket-top', [0.56, 0.025, 0.3], [-0.4, 0.945, 0], mahogany);

  for (let i = 0; i < 7; i++) {
    box(
      clothingVitrine,
      `songket-gold-thread-${i}`,
      [0.012, 0.006, 0.28],
      [-0.65 + i * 0.085, 0.9605, 0],
      artifactGold
    );
  }

  for (let i = 0; i < 3; i++) {
    box(
      clothingVitrine,
      `songket-cross-pattern-${i}`,
      [0.54, 0.006, 0.012],
      [-0.4, 0.9615, -0.08 + i * 0.08],
      artifactGold
    );
  }

  // Suntiang golden bridal headdress
  box(clothingVitrine, 'suntiang-display-stand', [0.48, 0.025, 0.2], [0.42, 1.25, 0], darkBronze);

  exhibitMesh(
    clothingVitrine,
    'suntiang-main-arch',
    new THREE.TorusGeometry(0.16, 0.012, 6, 24, Math.PI),
    artifactGold,
    [0.42, 1.2975, 0]
  );

  for (let i = 0; i <= 8; i++) {
    const angle = (Math.PI * i) / 8;
    const x = 0.42 + Math.cos(angle) * 0.16;
    const y = 1.2975 + Math.sin(angle) * 0.16;

    const ornament = exhibitMesh(
      clothingVitrine,
      `suntiang-golden-ornament-${i}`,
      new THREE.SphereGeometry(1, 8, 6),
      artifactGold,
      [x, y, 0]
    );

    ornament.scale.set(0.035, 0.065, 0.025);
    ornament.rotation.z = angle - Math.PI / 2;
  }

  const suntiangCenter = exhibitMesh(
    clothingVitrine,
    'suntiang-center-ornament',
    new THREE.SphereGeometry(0.045, 12, 8),
    artifactRed,
    [0.42, 1.2975, 0.025]
  );
  suntiangCenter.scale.set(1, 1.15, 0.55);

  // Traditional bracelets
  exhibitTorus(
    clothingVitrine,
    'traditional-bracelet-1',
    0.075,
    0.012,
    [0.2, 0.8495, 0],
    artifactGold,
    [Math.PI / 2, 0, 0]
  );

  exhibitTorus(
    clothingVitrine,
    'traditional-bracelet-2',
    0.05,
    0.01,
    [0.2, 0.8475, 0],
    brass,
    [Math.PI / 2, 0, 0]
  );

  // Traditional necklace
  exhibitTorus(
    clothingVitrine,
    'traditional-necklace',
    0.11,
    0.012,
    [0.42, 0.962, 0.025],
    artifactGold
  );

  // Vitrine 2: Traditional weapons
  const weaponVitrine = addVitrine('rear-left-2', -3.2, -3.15, 1.85, 0.68, 1.72);

  // Keris
  box(weaponVitrine, 'keris-display-base', [0.95, 0.025, 0.2], [0, 1.25, 0], darkBronze);

  exhibitBlade(
    weaponVitrine,
    'keris-wavy-blade',
    [
      [-0.28, -0.02],
      [-0.18, -0.035],
      [-0.1, 0.025],
      [-0.02, 0.035],
      [0.07, -0.03],
      [0.17, -0.025],
      [0.3, 0],
      [0.17, 0.025],
      [0.07, 0.03],
      [-0.02, 0.075],
      [-0.1, 0.065],
      [-0.18, 0.015],
      [-0.28, 0.02],
    ],
    [0.08, 1.3025, -0.012],
    artifactBlack
  );

  box(weaponVitrine, 'keris-handle', [0.18, 0.045, 0.055], [-0.39, 1.3025, 0], mahogany, -0.12);

  exhibitMesh(
    weaponVitrine,
    'keris-handle-end',
    new THREE.SphereGeometry(0.04, 10, 8),
    artifactGold,
    [-0.48, 1.3025, 0]
  );

  box(weaponVitrine, 'keris-guard', [0.1, 0.025, 0.06], [-0.25, 1.3025, 0], artifactGold);

  // Klewang
  box(weaponVitrine, 'klewang-display-base', [0.95, 0.025, 0.2], [0, 0.85, 0], darkBronze);

  exhibitBlade(
    weaponVitrine,
    'klewang-blade',
    [
      [-0.3, -0.025],
      [0.2, -0.025],
      [0.34, 0],
      [0.2, 0.035],
      [-0.3, 0.035],
    ],
    [0.1, 0.9125, -0.012],
    artifactBlack
  );

  box(weaponVitrine, 'klewang-handle', [0.17, 0.05, 0.055], [-0.38, 0.9125, 0], mahogany);
  box(weaponVitrine, 'klewang-guard', [0.035, 0.1, 0.06], [-0.27, 0.9125, 0], artifactGold);

  exhibitMesh(
    weaponVitrine,
    'klewang-pommel',
    new THREE.SphereGeometry(0.035, 10, 8),
    artifactGold,
    [-0.47, 0.9125, 0]
  );

  // Vitrine 3: Traditional musical instruments
  const musicVitrine = addVitrine('center-right-1', 2.65, -1.5, 2.1, 0.7, 1.65);

  // Talempong kettle gongs
  for (let i = 0; i < 3; i++) {
    const x = -0.45 + i * 0.45;

    box(musicVitrine, `talempong-stand-${i}`, [0.28, 0.025, 0.22], [x, 1.25, 0], timber);

    exhibitLathe(
      musicVitrine,
      `talempong-body-${i}`,
      [
        [0, 0],
        [0.045, 0],
        [0.075, 0.025],
        [0.085, 0.07],
        [0.07, 0.105],
        [0.035, 0.12],
        [0, 0.12],
      ],
      [x, 1.2625, 0],
      artifactGold
    );

    exhibitMesh(
      musicVitrine,
      `talempong-boss-${i}`,
      new THREE.SphereGeometry(0.026, 10, 8),
      brass,
      [x, 1.4025, 0]
    );
  }

  // Gandang drum
  exhibitCylinder(
    musicVitrine,
    'gandang-drum-body',
    0.095,
    0.11,
    0.25,
    [-0.52, 0.9625, 0],
    mahogany,
    [0, 0, 0],
    16
  );

  exhibitCylinder(
    musicVitrine,
    'gandang-drum-head',
    0.097,
    0.097,
    0.012,
    [-0.52, 1.0925, 0],
    artifactPaper,
    [0, 0, 0],
    16
  );

  exhibitTorus(
    musicVitrine,
    'gandang-rope-band-top',
    0.1,
    0.009,
    [-0.52, 1.0125, 0],
    artifactPaper,
    [Math.PI / 2, 0, 0]
  );

  exhibitTorus(
    musicVitrine,
    'gandang-rope-band-bottom',
    0.1,
    0.009,
    [-0.52, 0.9025, 0],
    artifactPaper,
    [Math.PI / 2, 0, 0]
  );

  // Saluang bamboo flute
  exhibitCylinder(
    musicVitrine,
    'saluang-bamboo-flute',
    0.024,
    0.024,
    0.62,
    [0.22, 0.862, 0],
    artifactBamboo,
    [0, 0, Math.PI / 2],
    12
  );

  for (let i = 0; i < 5; i++) {
    exhibitMesh(
      musicVitrine,
      `saluang-finger-hole-${i}`,
      new THREE.SphereGeometry(0.009, 8, 6),
      artifactBlack,
      [0.01 + i * 0.09, 0.882, 0.025]
    );
  }

  // Vitrine 4: Ceremonial objects and betel presentation
  const ceremonyVitrine = addVitrine('center-right-2', 5.25, -1.5, 2.1, 0.7, 1.65);

  // Carano ceremonial betel container
  exhibitCylinder(
    ceremonyVitrine,
    'carano-pedestal',
    0.11,
    0.13,
    0.045,
    [0, 1.26, 0],
    artifactGold
  );

  exhibitLathe(
    ceremonyVitrine,
    'carano-bowl',
    [
      [0, 0],
      [0.07, 0],
      [0.13, 0.035],
      [0.17, 0.11],
      [0.155, 0.14],
      [0.12, 0.15],
      [0, 0.15],
    ],
    [0, 1.28, 0],
    brass,
    20
  );

  exhibitTorus(
    ceremonyVitrine,
    'carano-rim',
    0.145,
    0.012,
    [0, 1.43, 0],
    artifactGold,
    [Math.PI / 2, 0, 0]
  );

  // Betel leaves
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;

    const leaf = exhibitMesh(
      ceremonyVitrine,
      `carano-betel-leaf-${i}`,
      new THREE.SphereGeometry(1, 10, 8),
      artifactGreen,
      [Math.cos(angle) * 0.07, 1.45, Math.sin(angle) * 0.07]
    );

    leaf.scale.set(0.085, 0.012, 0.035);
    leaf.rotation.y = angle;
    leaf.rotation.z = -0.18;
  }

  // Small containers for betel ingredients
  for (let i = 0; i < 2; i++) {
    const x = -0.35 + i * 0.7;

    exhibitCylinder(
      ceremonyVitrine,
      `sirih-container-${i}`,
      0.075,
      0.065,
      0.14,
      [x, 0.9075, 0],
      i === 0 ? artifactRed : artifactGold
    );

    exhibitCylinder(
      ceremonyVitrine,
      `sirih-container-lid-${i}`,
      0.08,
      0.08,
      0.025,
      [x, 0.9875, 0],
      artifactGold
    );
  }

  // Vitrine 5: History, manuscripts, and architecture
  const historyVitrine = addVitrine('rear-right-1', 3.2, -3.15, 1.85, 0.68, 1.72);

  // Miniature Rumah Gadang: the house itself at 1:35, built from the same layout figures
  // (column grid, flared body, raised anjuang, the three gonjong roofs, porch and stair).
  buildMiniRumahGadang(historyVitrine, 1.2375);

  // Tambo manuscript
  box(historyVitrine, 'tambo-book-cover-left', [0.28, 0.025, 0.22], [-0.18, 0.85, 0], artifactRed);
  box(historyVitrine, 'tambo-book-cover-right', [0.28, 0.025, 0.22], [0.1, 0.85, 0], mahogany);
  box(historyVitrine, 'tambo-book-pages-left', [0.26, 0.018, 0.2], [-0.18, 0.8715, 0], artifactPaper);
  box(historyVitrine, 'tambo-book-pages-right', [0.26, 0.018, 0.2], [0.1, 0.8715, 0], artifactPaper);

  for (let i = 0; i < 4; i++) {
    box(
      historyVitrine,
      `tambo-manuscript-line-left-${i}`,
      [0.17, 0.003, 0.005],
      [-0.18, 0.882, -0.06 + i * 0.035],
      artifactInk
    );

    box(
      historyVitrine,
      `tambo-manuscript-line-right-${i}`,
      [0.17, 0.003, 0.005],
      [0.1, 0.882, -0.06 + i * 0.035],
      artifactInk
    );
  }

  // Rolled manuscript
  exhibitCylinder(
    historyVitrine,
    'rolled-manuscript',
    0.035,
    0.035,
    0.34,
    [0.58, 0.873, 0],
    artifactPaper,
    [0, 0, Math.PI / 2]
  );

  // Manuscript tie
  exhibitCylinder(
    historyVitrine,
    'rolled-manuscript-tie',
    0.008,
    0.008,
    0.035,
    [0.58, 0.873, 0],
    artifactRed,
    [0, 0, Math.PI / 2]
  );

  // Vitrine 6: Traditional household life, cooking, and weaving
  const dailyLifeVitrine = addVitrine('rear-right-2', 5.8, -3.15, 1.85, 0.68, 1.72);

  // Traditional clay cooking pot
  exhibitLathe(
    dailyLifeVitrine,
    'traditional-clay-pot',
    [
      [0, 0],
      [0.07, 0],
      [0.12, 0.035],
      [0.15, 0.12],
      [0.14, 0.19],
      [0.095, 0.23],
      [0.075, 0.23],
      [0.07, 0.19],
      [0, 0.19],
    ],
    [-0.35, 1.2375, 0],
    artifactClay
  );

  exhibitTorus(
    dailyLifeVitrine,
    'traditional-pot-rim',
    0.09,
    0.012,
    [-0.35, 1.4675, 0],
    artifactClay,
    [Math.PI / 2, 0, 0]
  );

  exhibitMesh(
    dailyLifeVitrine,
    'traditional-pot-lid',
    new THREE.SphereGeometry(0.075, 12, 8),
    mahogany,
    [-0.35, 1.4675, 0]
  ).scale.set(1, 0.28, 1);

  // Sanduak: half coconut shell bowl with a flat bamboo handle bound to its back. It lies
  // face down on the upper shelf, tipped so the rim and the handle end both rest on it.
  {
    const R = 0.065, H = 0.05, T = 0.005, L = 0.34, STRIP = [0.006, 0.022] as const;
    const arc = (r: number, h: number, from: number, to: number) =>
      Array.from({ length: 9 }, (_, k) => {
        const phi = from + ((to - from) * k) / 8;
        return new THREE.Vector2(Math.max(r * Math.cos(phi), 0), h * Math.sin(phi));
      });
    const outer = new THREE.LatheGeometry(arc(R, H, 0, Math.PI / 2), 18);
    const inner = new THREE.LatheGeometry([...arc(R - T, H - T, Math.PI / 2, 0), new THREE.Vector2(R, 0)], 18);
    const handle = new THREE.BoxGeometry(L + 0.025, STRIP[0], STRIP[1]).translate((L - 0.025) / 2, H + STRIP[0] / 2, 0);
    const tilt = Math.atan2(H, L - R);
    const place = new THREE.Matrix4()
      .makeTranslation(-0.08, 1.2375 + R * Math.sin(tilt) + 0.0005, 0)
      .multiply(new THREE.Matrix4().makeScale(1, 1, 1 / VITRINE_DEPTH_SCALE))
      .multiply(new THREE.Matrix4().makeRotationZ(-tilt));
    const shellOuter = mat('#4a3020', 0.72);
    const shellInner = mat('#c9ad86', 0.85);
    const bambooStrip = mat('#b08a55', 0.7);
    exhibitMesh(dailyLifeVitrine, 'traditional-cooking-paddle-shell', outer.applyMatrix4(place), shellOuter, [0, 0, 0]);
    exhibitMesh(dailyLifeVitrine, 'traditional-cooking-paddle-shell-inner', inner.applyMatrix4(place), shellInner, [0, 0, 0]);
    exhibitMesh(dailyLifeVitrine, 'traditional-cooking-paddle-handle', handle.applyMatrix4(place), bambooStrip, [0, 0, 0]);
  }

  // Miniature wooden weaving frame
  box(dailyLifeVitrine, 'mini-loom-top-bar', [0.56, 0.035, 0.045], [0.12, 1.0875, 0], timber);
  box(dailyLifeVitrine, 'mini-loom-bottom-bar', [0.56, 0.035, 0.045], [0.12, 0.8575, 0], timber);
  box(dailyLifeVitrine, 'mini-loom-left-post', [0.035, 0.27, 0.05], [-0.16, 0.9725, 0], timber);
  box(dailyLifeVitrine, 'mini-loom-right-post', [0.035, 0.27, 0.05], [0.4, 0.9725, 0], timber);

  for (let i = 0; i < 9; i++) {
    const x = -0.1 + i * 0.055;

    box(
      dailyLifeVitrine,
      `mini-loom-warp-thread-${i}`,
      [0.009, 0.2, 0.012],
      [x, 0.9725, 0.025],
      i % 2 === 0 ? artifactPaper : artifactRed
    );
  }

  // Small bowls representing traditional cooking ingredients
  for (let i = 0; i < 2; i++) {
    exhibitLathe(
      dailyLifeVitrine,
      `traditional-spice-bowl-${i}`,
      [
        [0, 0],
        [0.04, 0],
        [0.075, 0.035],
        [0.07, 0.07],
        [0, 0.07],
      ],
      [i === 0 ? -0.42 : 0.6, 0.8375, 0],
      i === 0 ? artifactClay : artifactGold
    );
  }

function registerMuseumItem(
	vitrine: THREE.Group,
	id: string,
	prefixes: string[]
) {
	const meshes = vitrine.children.filter(
		(child): child is THREE.Mesh =>
			child instanceof THREE.Mesh &&
			prefixes.some(prefix => child.name.startsWith(prefix))
	);

	const item = new THREE.Group();
	item.name = `museum-item-${id}`;
	item.userData.partId = id;
	item.userData.keepSeparateGroup = true;

	vitrine.add(item);

	for (const mesh of meshes) {
		mesh.castShadow = false;
		item.add(mesh);
	}

	museumItems[id] = item;
}

// Vitrine 1: Clothing and jewelry
registerMuseumItem(clothingVitrine, 'museumSongket', [
	'songket-',
	'folded-songket-',
]);

registerMuseumItem(clothingVitrine, 'museumSuntiang', [
	'suntiang-',
]);

registerMuseumItem(clothingVitrine, 'museumJewelry', [
	'traditional-bracelet-',
	'traditional-necklace',
]);

// Vitrine 2: Traditional weapons
registerMuseumItem(weaponVitrine, 'museumKeris', [
	'keris-',
]);

registerMuseumItem(weaponVitrine, 'museumKlewang', [
	'klewang-',
]);

// Vitrine 3: Traditional musical instruments
registerMuseumItem(musicVitrine, 'museumTalempong', [
	'talempong-',
]);

registerMuseumItem(musicVitrine, 'museumGandang', [
	'gandang-',
]);

registerMuseumItem(musicVitrine, 'museumSaluang', [
	'saluang-',
]);

// Vitrine 4: Ceremonial objects
registerMuseumItem(ceremonyVitrine, 'museumCarano', [
	'carano-',
]);

registerMuseumItem(ceremonyVitrine, 'museumSirihPinang', [
	'sirih-',
]);

// Vitrine 5: History and architecture
registerMuseumItem(historyVitrine, 'museumRumahGadang', [
	'mini-rumah-gadang-',
]);

registerMuseumItem(historyVitrine, 'museumTambo', [
	'tambo-',
	'rolled-manuscript',
]);

// Vitrine 6: Traditional daily life
registerMuseumItem(dailyLifeVitrine, 'museumCookingPot', [
	'traditional-clay-pot',
	'traditional-pot-',
]);

registerMuseumItem(dailyLifeVitrine, 'museumCookingPaddle', [
	'traditional-cooking-paddle-',
]);

registerMuseumItem(dailyLifeVitrine, 'museumWeavingLoom', [
	'mini-loom-',
]);

registerMuseumItem(dailyLifeVitrine, 'museumSpices', [
	'traditional-spice-bowl-',
]);

  // 9. Library Reading Table & 8 Wooden Chairs on the left side of the hall (meja baca perpustakaan)
  const tableGroup = new THREE.Group();
  tableGroup.name = 'reading-table-assembly';
  tableGroup.position.set(-4.65, 2.05, 1.25);
  group.add(tableGroup);
  box(tableGroup, 'reading-table-top', [3.6, 0.07, 1.08], [0, 0.76, 0], mahogany);
  box(tableGroup, 'reading-table-apron', [3.4, 0.1, 0.9], [0, 0.68, 0], timber);
  for (const lx of [-1.62, 0, 1.62])
    for (const lz of [-0.42, 0.42]) {
      box(tableGroup, `reading-table-leg-${lx}-${lz}`, [0.08, 0.74, 0.08], [lx, 0.37, lz], timber);
    }
  // 8 wooden chairs around the reading table
  for (const cx of [-1.25, -0.42, 0.42, 1.25]) {
    for (const side of [-1, 1]) {
      const cz = side * 0.76;
      box(tableGroup, `lib-chair-seat-${cx}-${side}`, [0.44, 0.05, 0.42], [cx, 0.45, cz], mahogany);
      box(
        tableGroup,
        `lib-chair-back-${cx}-${side}`,
        [0.43, 0.46, 0.05],
        [cx, 0.7, cz + side * 0.19],
        mahogany
      );
      for (const sx of [-0.18, 0.18])
        for (const sz of [-0.17, 0.17]) {
          box(
            tableGroup,
            `lib-chair-leg-${cx}-${side}-${sx}-${sz}`,
            [0.045, 0.44, 0.045],
            [cx + sx, 0.22, cz + sz],
            timber
          );
        }
    }
  }

  // Museum contents (other team member's area). The plaque is still authored in the previous
  // layout units, inside a hall of ±7.2 × ±2.54; fromLegacy maps its anchor proportionally into
  // the ±HALL_HALF × ±HALF_DEPTH hall. The desk, table and vitrines are placed in metres on the
  // 3 m bays. Items keep their real-world size; nothing inside them is changed.
  const museumContents = new THREE.Group();
  museumContents.name = 'museum-contents-legacy-layout';
  group.add(museumContents);
  const LEGACY_HALL = { halfX: 7.2, halfZ: 2.54 };
  const fromLegacy = (item: THREE.Object3D, x: number, z: number) => {
    museumContents.add(item);
    item.position.set(x * HALL_HALF / LEGACY_HALL.halfX, FLOOR_TOP, z * HALF_DEPTH / LEGACY_HALL.halfZ);
  };
  // Items placed directly in metres, on the floor.
  const placeAt = (item: THREE.Object3D, x: number, z: number) => {
    museumContents.add(item);
    item.position.set(x, FLOOR_TOP, z);
  };
  for (const item of [plaqueGroup, ...vitrines]) item.scale.z *= VITRINE_DEPTH_SCALE;
  fromLegacy(plaqueGroup, -1.6, 1.48);
  // Reception L-desk in the bay beside the door (x 1.5..4.5), front counter facing the front wall.
  placeAt(deskGroup, 3.25, 3.25);
  // Reading table in bays 3-4 left of the centre bay (x -10.5..-4.5), in the middle lanjar.
  placeAt(tableGroup, -7.46, 0); // middle legs just off the floor batten on the column line
  // Vitrines in bays 3 and 4 on each side (x = ±6, ±9), flanking the tube lamps at x = ±7.5.
  const vitrineX: Record<string, number> = {
    'vitrine-rear-left-1': -9, 'vitrine-rear-left-2': -6,
    'vitrine-rear-right-1': 6, 'vitrine-rear-right-2': 9,
    'vitrine-center-right-1': 6, 'vitrine-center-right-2': 9,
  };
  vitrines.forEach((v) => placeAt(v, vitrineX[v.name], v.name.includes('rear') ? LAMPS.tubeZ[0] : 0));
  // Collision footprints for walk mode, in world coordinates (the interior group is not
  // offset). Column plinths sit inside the column colliders and the lamps hang above head
  // height, so neither needs a box here.
  group.updateMatrixWorld(true);
  const furniture: FurnitureBounds[] = [plaqueGroup, deskGroup, tableGroup, ...vitrines].map((g) => ({
    name: g.name,
    box: new THREE.Box3().setFromObject(g),
  }));

  return {
    group,
    ceilingGroup,
    furniture,
    lampLights,
    lampMaterials: [lampGlass, tubeGlass, lanternGlass],
    museumItems,
  };
}
