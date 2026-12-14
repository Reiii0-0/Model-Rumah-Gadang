import * as THREE from 'three';
import { createShutters, type WindowOpening } from './windows';
import { panelCapUV } from './ornament';
import type { PartId } from './parts';
import {createSurfaceMaterials,createSignMaterial} from './materials';
import {buildInterior} from './interior';
import {buildRangkiang} from './rangkiang';
import {mergeStaticPart} from './merge-static';
import {
  ANJUANG_FLOOR_TOP, ANJUANG_RISE, BEAM_BOTTOM, BEAM_DEPTH, COLUMN, COLUMN_FOOT, COLUMN_X, COLUMN_Z,
  DOOR, DOOR_HEAD, END_WINDOWS, FINIAL, FLOOR_BOTTOM, FLOOR_TOP, FRONT_OPENING, GROUND_Y, HALF_DEPTH, HALL_HALF,
  PORCH, REVEAL, ROOFS, SHOULDER, SKIRT, STAIRS, THRESHOLD, WALL, WALL_TOP, WINDOW, WING_COLUMN_X,
  WING_END, WING_HALF_DEPTH, PORCH_EMERGE_Z, PORCH_ROOF, endBoards, frontBays, frontBoards, porchRoofY, roofCovers, roofHidden, roofTopAt, roofY,
  shoulderBoards, skirtBays, stepCenterZ, stepTop, supports, wallTopAt, windowBoards, wingSkirtBays,
  type RoofSpec,
} from './layout';
import type {FurnitureBounds} from './interior';
import { cappedTubeGeometry } from './tube';

export type ModelPhase = 'blockout' | 'form' | 'lookdev' | 'interaction';
export interface House {
  root: THREE.Group; parts: Record<PartId, THREE.Group>; doorLeft: THREE.Group; doorRight: THREE.Group; ceilingGroup: THREE.Group;
  /** World boxes of free-standing interior furniture, measured before static merging. */
  furniture: FurnitureBounds[];
  shutters: ReturnType<typeof createShutters>;
  lampLights: THREE.Light[]; lampMaterials: THREE.MeshStandardMaterial[];
}

/** Everything is built in world metres (see layout.ts); only the rangkiang keep the site scale. */
export function buildHouse(phase: ModelPhase = 'interaction'): House {
  const root = new THREE.Group(); root.name = 'pdikm-house';
  const parts = {} as Record<PartId, THREE.Group>;
  for (const key of ['roof','body','pillars','stairs','doors','windows','ornaments','interior','rangkiang'] as PartId[]) {
    const group = new THREE.Group(); group.name = key; group.userData.partId = key; parts[key] = group; root.add(group);
  }
  // Mode `blockout` hanya memakai warna solid; mode penuh memuat tekstur kanvas dari `materials.ts`.
  const detailed = phase !== 'blockout';
  const surfaces = detailed ? createSurfaceMaterials() : null;
  const mat = (color: string, roughness = 0.82, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  // --- Palet Warna & Tekstur Eksterior ---
  const timber  = surfaces?.wood || mat('#312821');      // Kayu gelap: tiang, lantai panggung, kusen pintu, pegangan tangga
  const red     = mat('#6e352b');                         // Merah marun: lis atas/bawah, pipi tangga, lis tepi atap luar
  const trim    = mat('#c4bca5');                         // Krem pucat: lis lengkung kolong dan serambi
  const roofMat = surfaces?.roof || mat('#363c39', 0.88); // Sirap ijuk gelap ber-bumpMap: 3 lapis atap gonjong & atap serambi
  const stone   = mat('#777b72');                         // Abu batu: umpak penopang tiang & anak tangga depan
  const silver  = mat('#b5ad93', 0.45, 0.32);             // Logam perak kusam: lis tepi atap, kemuncak, & gagang pintu
  roofMat.side = THREE.DoubleSide;
  const boardFinishes = surfaces ? {
    ambang: surfaces.ornament, papan: surfaces.verticalOrnament,
    kepala: surfaces.windowHeader, lis: surfaces.carvedRail,
  } : null;
  const finish = (field: keyof NonNullable<typeof boardFinishes>) => boardFinishes ? boardFinishes[field] : timber;
  const carvedBoards = new Set<THREE.Material>(Object.values(boardFinishes ?? {}));
  const cache = new Map<string, THREE.BoxGeometry>();
  function box(parent: THREE.Object3D, name: string, size: [number,number,number], p: [number,number,number], material: THREE.Material, axis?: 'x' | 'z') {
    const key = size.join(','); let geometry = cache.get(key);
    if (!geometry) { geometry = new THREE.BoxGeometry(...size); cache.set(key,geometry); }
    const decorated = carvedBoards.has(material);
    const mesh = new THREE.Mesh(geometry, decorated ? timber : material);
    mesh.name=name; mesh.position.set(...p); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh);
    if (decorated) {
      // Partition the original six faces. Timber and carving share one solid
      // boundary, including at grazing angles; no offset decals or overlay.
      const endFace = axis ? axis === 'x' : size[0] < size[2];
      const groupIndex = endFace ? (p[0] > 0 ? 0 : 1) : (p[2] > 0 ? 4 : 5);
      const width = endFace ? size[2] : size[0], height = size[1];
      const shell = new THREE.BoxGeometry(...size, endFace ? 1 : 3, 3, endFace ? 3 : 1);
      const pos = shell.attributes.position;
      const margin = Math.min(.045, width*.12, height*.12);
      // Move the interior grid lines to the edge of the painted field. The
      // eight surrounding quads are the unpainted wood of the same plank.
      const rim = (v: number, span: number) => Math.abs(v) < span*.4
        ? Math.sign(v)*(span/2-margin) : v;
      for (let i=0; i<pos.count; i++) {
        pos.setY(i,rim(pos.getY(i),height));
        if (endFace) pos.setZ(i,rim(pos.getZ(i),width));
        else pos.setX(i,rim(pos.getX(i),width));
      }
      const indices = Array.from(shell.index!.array);
      const center = indices.splice(shell.groups[groupIndex].start + 4*6, 6);
      const carved = shell.clone();
      carved.clearGroups();
      carved.setIndex(center);
      const uv = carved.attributes.uv;
      for (const i of new Set(center)) uv.setXY(i,uv.getX(i)*3-1,uv.getY(i)*3-1);
      // Each field includes its complete painted border in local 0–1 UV space.
      shell.clearGroups();
      shell.setIndex(indices);
      mesh.geometry = shell;
      const face = new THREE.Mesh(carved, material);
      face.name = name + '-ukir';
      face.position.copy(mesh.position);
      face.receiveShadow = face.castShadow = true;
      parent.add(face);
    }
    return mesh;
  }
  /** Box spanning y0..y1 (absolute). */
  const span = (parent: THREE.Object3D, name: string, sx: number, y0: number, y1: number, sz: number, x: number, z: number, material: THREE.Material, axis?: 'x'|'z') =>
    box(parent, name, [sx, y1 - y0, sz], [x, (y0 + y1) / 2, z], material, axis);
  function tube(parent: THREE.Object3D, name: string, points: THREE.Vector3[], radius: number, material: THREE.Material) {
    const curve = new THREE.CatmullRomCurve3(points);
    const mesh = new THREE.Mesh(cappedTubeGeometry(curve, Math.max(12,points.length*2), radius, 6), material);
    mesh.name=name; mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }

  // --- 1. Interior (built in interior.ts, merged into parts.interior) ---
  const interiorBuild = buildInterior(surfaces);
  while (interiorBuild.group.children.length > 0) parts.interior.add(interiorBuild.group.children[0]);
  Object.assign(parts, interiorBuild.museumItems);
  const ceilingGroup = interiorBuild.ceilingGroup;

  // --- 2. Tiang, umpak, dan balok kolong ---
  // Columns stand on stone feet on the platform and run up to the wall top of their zone.
  for (const {x,z} of supports) {
    span(parts.pillars,`column-${x}-${z}`,COLUMN.size,GROUND_Y,wallTopAt(x),COLUMN.size,x,z,timber);
    span(parts.pillars,`stone-foot-${x}-${z}`,COLUMN_FOOT.size,GROUND_Y,GROUND_Y+COLUMN_FOOT.height,COLUMN_FOOT.size,x,z,stone);
  }
  // Open kolong: girders along each column row and cross beams on each column line carry the
  // floor. The girder underside is exactly KOLONG_CLEAR above the platform. Cross beams are
  // slightly shallower so their undersides do not coincide with the girders'.
  const crossDepth = BEAM_DEPTH - .03;
  for (const z of COLUMN_Z)
    span(parts.pillars,`kolong-girder-${z}`,2*HALL_HALF,BEAM_BOTTOM,FLOOR_BOTTOM,.2,0,z,timber);
  for (const x of COLUMN_X)
    span(parts.pillars,`kolong-cross-beam-${x}`,.16,FLOOR_BOTTOM-crossDepth,FLOOR_BOTTOM,2*HALF_DEPTH,x,0,timber);
  for (const sign of [-1,1]) {
    // The wing floor is ANJUANG_RISE higher, so its beams are too. The last half bay floats.
    const wingX = (HALL_HALF + WING_END) / 2, wingLength = WING_END - HALL_HALF;
    for (const z of [-WING_HALF_DEPTH, WING_HALF_DEPTH])
      // Stops 1 cm short of the gable end, inside the edge beam, so the end faces never meet.
      span(parts.pillars,'wing-girder',wingLength-.01,BEAM_BOTTOM+ANJUANG_RISE,FLOOR_BOTTOM+ANJUANG_RISE,.2,sign*(wingX-.005),z,timber);
    for (const x of [...WING_COLUMN_X, WING_END - .08])
      span(parts.pillars,'wing-cross-beam',.16,FLOOR_BOTTOM+ANJUANG_RISE-crossDepth,FLOOR_BOTTOM+ANJUANG_RISE,2*WING_HALF_DEPTH,sign*x,0,timber);
    // Raised wing slab.
    span(parts.body,'wing-floor',wingLength,FLOOR_BOTTOM+ANJUANG_RISE,ANJUANG_FLOOR_TOP,2*WING_HALF_DEPTH,sign*wingX,0,timber);
  }
  span(parts.body,'raised-floor',2*HALL_HALF,FLOOR_BOTTOM,FLOOR_TOP,2*HALF_DEPTH,0,0,timber);

  // --- 3. Dinding, jendela, dan kepala dinding ---
  const openings: WindowOpening[] = [];
  /** Window frame centred on the wall plane; yaw 0 faces +z. Shutters hang just inside. */
  function windowAt(x: number, y: number, z: number, yaw: number) {
    const frame = new THREE.Group();
    frame.position.set(x,y,z); frame.rotation.y = yaw; parts.windows.add(frame);
    const {width,height} = WINDOW, depth = WALL.thickness + .06;
    for (const side of [-1,1]) {
      box(frame,'window-jamb',[.06,height+.12,depth],[side*(width+.06)/2,0,0],timber);
      box(frame,'window-rail',[width,.06,depth],[0,side*(height+.06)/2,0],timber);
    }
    const inset = WALL.thickness/2 + .035;
    openings.push({x:x-inset*Math.sin(yaw),y,z:z-inset*Math.cos(yaw),yaw});
  }
  const windowY = (floor: number) => floor + WINDOW.sill + WINDOW.height/2;
  /**
   * Timber infill from a wall top up to the roof underside along a wall line, so no gap shows
   * between the wall head and the roof. `top` gives the infill top at a point on the line.
   */
  function attic(name: string, x0: number, z0: number, x1: number, z1: number, base: number, top = (x: number, z: number) => roofTopAt(x,z) - .02) {
    const length = Math.hypot(x1-x0,z1-z0), profile = new THREE.Shape();
    profile.moveTo(0,base);
    for (let j=0; j<=32; j++) {
      const t = j/32;
      profile.lineTo(t*length, Math.max(base, top(x0+(x1-x0)*t, z0+(z1-z0)*t)));
    }
    profile.lineTo(length,base); profile.closePath();
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:WALL.thickness,bevelEnabled:false}),timber);
    const r = -Math.atan2(z1-z0,x1-x0);
    mesh.name = name; mesh.rotation.y = r;
    mesh.position.set(x0 - Math.sin(r)*WALL.thickness/2, 0, z0 - Math.cos(r)*WALL.thickness/2);
    mesh.castShadow = mesh.receiveShadow = true; parts.body.add(mesh);
  }
  /** Boards of one wall, laid in the x (axis 'z') or z (axis 'x') direction. */
  function boards(name: string, list: ReturnType<typeof windowBoards>, at: number, axis: 'x' | 'z') {
    for (const [j,b] of list.entries()) {
      const carved = boardFinishes ? parts.ornaments : parts.body;
      if (axis === 'z') box(carved,`${name}-${j}`,[b.width,b.height,WALL.thickness],[b.x,b.y,at],finish(b.field),'z');
      else box(carved,`${name}-${j}`,[WALL.thickness,b.height,b.width],[at,b.y,b.x],finish(b.field),'x');
    }
  }
  for (const side of [-1,1]) {
    for (const [i,bay] of frontBays.entries()) {
      const {x,width,floor} = bay, z = side*bay.wallZ;
      // Edge beam covers the slab and girder edge under the wall.
      span(parts.body,`edge-beam-${i}-${side}`,width,floor-SLAB_EDGE,floor,WALL.thickness,x,z,timber);
      boards(`wall-board-${side}-${i}`,frontBoards(bay),z,'z');
      windowAt(x,windowY(floor),z,side>0?0:Math.PI);
      attic(`wall-head-${side}-${i}`,x-width/2,z,x+width/2,z,wallTopAt(x)-.02);
    }
    const centerWidth = FRONT_OPENING.xMax - FRONT_OPENING.xMin, z = side*WALL.z;
    span(parts.body,`center-edge-beam-${side}`,centerWidth,FLOOR_TOP-SLAB_EDGE,FLOOR_TOP,WALL.thickness,0,z,timber);
    if (side < 0) {
      boards('rear-center-board',windowBoards(0,centerWidth,FLOOR_TOP,WALL_TOP),z,'z');
      windowAt(0,windowY(FLOOR_TOP),z,Math.PI);
    } else {
      // Doorway: two leaves of DOOR.hingeX each between plain jambs, on a raised threshold.
      const jamb = (centerWidth/2 - DOOR.hingeX);
      for (const s of [-1,1])
        span(parts.body,`entrance-jamb-${s}`,jamb,FLOOR_TOP,WALL_TOP,WALL.thickness,s*(DOOR.hingeX+jamb/2),z,timber);
      // The head starts inside the lintel, so the two never share the soffit plane.
      span(parts.body,'entrance-head',2*DOOR.hingeX,DOOR_HEAD+.02,WALL_TOP,WALL.thickness,0,z,timber);
      span(parts.doors,'entrance-threshold',2*DOOR.hingeX,FLOOR_TOP,FLOOR_TOP+THRESHOLD.height,THRESHOLD.zMax-THRESHOLD.zMin,0,(THRESHOLD.zMin+THRESHOLD.zMax)/2,red);
      for (const s of [-1,1])
        span(parts.doors,`door-post-${s}`,.08+REVEAL,FLOOR_TOP,DOOR_HEAD,WALL.thickness+.04,s*(DOOR.hingeX+.04-REVEAL/2),z,timber);
      span(parts.doors,'door-lintel',2*DOOR.hingeX+.16,DOOR_HEAD,DOOR_HEAD+.08,WALL.thickness+.04,0,z,timber);
    }
    attic(`central-head-${side}`,-centerWidth/2,z,centerWidth/2,z,WALL_TOP-.02);
    // Shoulder walls close the hall between the wing wall and the facade, at x = ±HALL_HALF.
    for (const sign of [-1,1]) {
      const x = sign*HALL_HALF, zMid = side*(SHOULDER.zMin+SHOULDER.zMax)/2;
      const list = shoulderBoards().map(b => ({...b, x: side*b.x}));
      boards(`shoulder-wall-${sign}-${side}`,list,x,'x');
      span(parts.body,'shoulder-edge-beam',WALL.thickness,FLOOR_TOP-SLAB_EDGE,FLOOR_TOP,SHOULDER.zMax-SHOULDER.zMin,x,zMid,timber);
      windowAt(x,windowY(FLOOR_TOP),zMid,sign*Math.PI/2);
      attic('shoulder-head',x,side*SHOULDER.zMin,x,side*SHOULDER.zMax,WALL_TOP-.02);
    }
  }
  // Gable end walls at x = ±WING_END, two windows each.
  for (const sign of [-1,1]) {
    const x = sign*WALL.endX;
    boards(`end-wall-${sign}`,endBoards(),x,'x');
    // Offset 5 mm at the soffit and 2 mm at the top from the beams and floor it meets at the corners.
    span(parts.body,'end-edge-beam',WALL.thickness,ANJUANG_FLOOR_TOP-SLAB_EDGE+.005,ANJUANG_FLOOR_TOP-.002,2*WING_HALF_DEPTH,x,0,timber);
    for (const z of END_WINDOWS.centers) windowAt(x,windowY(ANJUANG_FLOOR_TOP),z,sign*Math.PI/2);
  }

  // --- 4. Atap ---
  buildRoofs();
  // Close the outer gables between the end wall and the roof underside.
  for (const sign of [-1,1]) {
    // The panel sits within the end wall's thickness: its inner face stays behind the lining.
    const x = sign*(WALL.endX - WALL.thickness/2 + .005), half = WING_HALF_DEPTH + .1, base = wallTopAt(x) - .02;
    const end = new THREE.Shape(); end.moveTo(-half,base);
    for (let i=0; i<=48; i++) { const z = (2*i/48-1)*half; end.lineTo(z, roofY(ROOFS[0],x,z) - .03); }
    end.lineTo(half,base); end.closePath();
    const cap = new THREE.ExtrudeGeometry(end,{depth:.13,bevelEnabled:false});
    panelCapUV(cap);
    const mesh = new THREE.Mesh(cap,[surfaces?.endGable || timber,timber]);
    mesh.rotation.y = sign*Math.PI/2; mesh.position.x = x;
    mesh.castShadow = mesh.receiveShadow = true; mesh.name = `end-gable-${sign}`; parts.body.add(mesh);
  }

  /**
   * Split a polyline into the runs that are not hidden, each extended by one point so the
   * tube still reaches into the roof that covers the rest.
   */
  function visibleRuns(points: THREE.Vector3[], hidden: (p: THREE.Vector3) => boolean) {
    const runs: THREE.Vector3[][] = [];
    let run: THREE.Vector3[] = [];
    points.forEach((p, i) => {
      if (!hidden(p)) { if (!run.length && i > 0) run.push(points[i-1]); run.push(p); }
      else if (run.length) { run.push(p); runs.push(run); run = []; }
    });
    if (run.length) runs.push(run);
    return runs.filter(r => r.length >= 2);
  }
  /** Indexed surface from a grid of points; quads whose four corners are all hidden are left out. */
  function gridSurface(name: string, grid: THREE.Vector3[][], uv: (i: number, j: number) => [number, number], hidden: (p: THREE.Vector3) => boolean, flip: boolean) {
    const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
    const nx = grid.length - 1, nz = grid[0].length - 1;
    grid.forEach((col, i) => col.forEach((p, j) => { positions.push(p.x,p.y,p.z); uvs.push(...uv(i,j)); }));
    const hid = grid.map(col => col.map(hidden));
    for (let i=0; i<nx; i++) for (let j=0; j<nz; j++) {
      if (hid[i][j] && hid[i+1][j] && hid[i][j+1] && hid[i+1][j+1]) continue;
      const a = i*(nz+1)+j, b = a+nz+1;
      if (flip) indices.push(a,b,a+1,b,b+1,a+1); else indices.push(a,a+1,b,b,a+1,b+1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry,roofMat); mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true; parts.roof.add(mesh);
    return mesh;
  }
  function buildRoofs() {
    // Three stacked saddle roofs with continuously curved surfaces. Wherever one roof runs
    // under another it is not built, so stacked shells never overlap or z-fight; the outer
    // roof, for instance, exists only beyond the middle roof's span.
    for (const spec of ROOFS) {
      const nx = 120, nz = 24;
      const point = (u: number, v: number, side: number) => new THREE.Vector3(u*spec.half, roofY(spec,u*spec.half,v*spec.depth), side*v*spec.depth);
      const hidden = (p: THREE.Vector3) => roofHidden(spec,p.x,p.y,p.z);
      for (const side of [-1,1]) {
        const grid = Array.from({length:nx+1},(_,i)=>Array.from({length:nz+1},(_,j)=>point(i/nx*2-1,j/nz,side)));
        gridSurface(`gonjong-${spec.id}-shell-${side}`,grid,(i,j)=>[i/nx*spec.half*.072,j/nz*spec.depth*.2],hidden,side<0);
        const eave = Array.from({length:97},(_,i)=>point(i/48-1,1,side));
        visibleRuns(eave,hidden).forEach((run,k)=>tube(parts.roof,`${spec.id}-eave-${side}-${k}`,run,.05,silver));
        for (const end of [-1,1]) {
          const verge = Array.from({length:33},(_,i)=>point(end,i/32,side));
          visibleRuns(verge,hidden).forEach((run,k)=>tube(parts.roof,`${spec.id}-verge-${side}-${end}-${k}`,run,spec.id==='outer'?.09:.06,spec.id==='outer'?red:silver));
        }
      }
      for (const sign of [-1,1]) {
        if (spec.id !== 'outer') gableFascia(spec, sign);
        finial(sign*spec.half, spec.tip, 0);
      }
    }
    buildPorchRoof();
  }
  /**
   * Porch gonjong facing the front: the ridge runs along z from the middle roof slope to the
   * tip over the porch front. The part behind the line where it meets the middle roof is
   * hidden under that roof and is not built.
   */
  function buildPorchRoof() {
    const middle = ROOFS[1], half = PORCH_ROOF.halfWidth;
    const z0 = PORCH_EMERGE_Z - .3, z1 = PORCH.zMax, nx = 32, nz = 40;
    const hidden = (p: THREE.Vector3) => roofCovers(middle,p.x,p.z) && roofY(middle,p.x,p.z) > p.y + .01;
    const point = (u: number, t: number) => { const x = u*half, z = z0+(z1-z0)*t; return new THREE.Vector3(x,porchRoofY(x,z),z); };
    const grid = Array.from({length:nx+1},(_,i)=>Array.from({length:nz+1},(_,j)=>point(i/nx*2-1,j/nz)));
    gridSurface('porch-roof',grid,(i,j)=>[i/nx*half*.144,j/nz*(z1-z0)*.2],hidden,false);
    for (const s of [-1,1]) {
      const eave = Array.from({length:41},(_,j)=>point(s,j/40));
      visibleRuns(eave,hidden).forEach((run,k)=>tube(parts.roof,`porch-eave-${s}-${k}`,run,.05,silver));
      // Red verge along the front edge, from the eave up to the tip.
      tube(parts.roof,`porch-verge-${s}`,Array.from({length:25},(_,i)=>point(s*(1-i/24),1)),.08,red);
    }
    finial(0,PORCH_ROOF.tipY,PORCH.zMax);
    // Carved gable (singkok) under the front edge, from the lintel up to the roof underside.
    const base = PORCH_ROOF.eaveY - .05, edge = PORCH.halfWidth, gable = new THREE.Shape();
    gable.moveTo(-edge,base);
    for (let i=0; i<=40; i++) { const x = -edge+2*edge*i/40; gable.lineTo(x,porchRoofY(x,PORCH.zMax)-.04); }
    gable.lineTo(edge,base); gable.closePath();
    const geo = new THREE.ExtrudeGeometry(gable,{depth:.1,bevelEnabled:false}); panelCapUV(geo);
    const mesh = new THREE.Mesh(geo,[surfaces?.carvedGable||timber,timber]);
    mesh.position.z = PORCH.zMax - .2; mesh.name = 'porch-gable'; mesh.castShadow = mesh.receiveShadow = true;
    parts.doors.add(mesh);
  }
  /** Fascia closing a stacked roof's gable end down to the roof below it. */
  function gableFascia(spec: RoofSpec, sign: number) {
    const profile = new THREE.Shape(), lower: number[] = [];
    const x = sign*(spec.half-.025);
    for (let j=0; j<=48; j++) {
      const z = spec.depth*(2*j/48-1), high = roofY(spec,x,z);
      if (j===0) profile.moveTo(z,high); else profile.lineTo(z,high);
      const below = ROOFS.filter(r => r.half > spec.half && roofCovers(r,x,z)).map(r => roofY(r,x,z));
      lower.push(Math.min(high-.025, Math.max(spec.eave, ...below)-.035));
    }
    for (let j=48; j>=0; j--) profile.lineTo(spec.depth*(2*j/48-1),lower[j]);
    profile.closePath();
    const fascia = new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:.05,bevelEnabled:false}),timber);
    fascia.rotation.y = Math.PI/2; fascia.position.x = x - .025; fascia.castShadow = fascia.receiveShadow = true;
    fascia.name = `${spec.id}-gable-fascia-${sign}`;
    parts.roof.add(fascia);
  }
  /** Silver finial (puncak) with three beads above a gonjong tip. */
  function finial(x: number, y: number, z: number) {
    tube(parts.roof,'finial',[new THREE.Vector3(x,y,z),new THREE.Vector3(x,y+FINIAL,z)],.03,silver);
    for (let b=0; b<3; b++) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(.09-b*.016,10,8),silver);
      bead.position.set(x,y+.18+b*.22,z); bead.castShadow = true; parts.roof.add(bead);
    }
  }

  // --- 5. Serambi, pintu, dan tangga ---
  // The porch has no side walls: two corner posts carry its roof, a lintel and eave plates
  // tie them to the front wall, and a low balustrade closes the open sides.
  const post = PORCH.post, plateTop = PORCH_ROOF.eaveY - .05;
  for (const s of [-1,1]) {
    const x = s*post.x;
    span(parts.doors,`porch-post-${s}`,post.size,GROUND_Y,plateTop-.01,post.size,x,post.z,timber);
    span(parts.pillars,`porch-post-foot-${s}`,COLUMN_FOOT.size,GROUND_Y,GROUND_Y+COLUMN_FOOT.height,COLUMN_FOOT.size,x,post.z,stone);
    span(parts.doors,`porch-eave-plate-${s}`,.2,plateTop-.22,plateTop,post.z-WALL.z,x,(post.z+WALL.z)/2,timber);
    span(parts.pillars,`porch-girder-${s}`,.2,BEAM_BOTTOM+.01,FLOOR_BOTTOM,PORCH.zMax-WALL.z,x,(PORCH.zMax+WALL.z)/2,timber);
    // Balustrade: top rail, bottom rail and balusters from the wall to the corner post.
    const rx = s*PORCH.rail.x, z0 = WALL.z + WALL.thickness/2, z1 = post.z - post.size/2, len = z1 - z0;
    span(parts.doors,`porch-rail-top-${s}`,PORCH.rail.width,PORCH.top+PORCH.rail.height-.07,PORCH.top+PORCH.rail.height,len,rx,(z0+z1)/2,timber);
    span(parts.doors,`porch-rail-bottom-${s}`,PORCH.rail.width-.02,PORCH.top+.08,PORCH.top+.14,len,rx,(z0+z1)/2,timber);
    const count = Math.round(len/.14);
    for (let i=1; i<count; i++)
      span(parts.doors,`porch-baluster-${s}-${i}`,.04,PORCH.top+.14,PORCH.top+PORCH.rail.height-.07,.04,rx,z0+len*i/count,timber);
  }
  span(parts.pillars,'porch-front-girder',2*PORCH.halfWidth-.02,BEAM_BOTTOM,FLOOR_BOTTOM,.2,0,post.z,timber);
  span(parts.doors,'porch-lintel',2*post.x+post.size-.02,plateTop-.25,plateTop,.24,0,post.z,timber);
  if (detailed) {
    // Carved arcade hanging under the lintel between the corner posts.
    const half = post.x - post.size/2, top = plateTop - .25, low = top - .55, arch = new THREE.Shape();
    arch.moveTo(-half,top); arch.lineTo(half,top); arch.lineTo(half,low);
    arch.bezierCurveTo(half*.85,low+.12,half*.8,top-.18,half*.5,top-.12); arch.quadraticCurveTo(half*.25,top-.08,0,top-.08);
    arch.quadraticCurveTo(-half*.25,top-.08,-half*.5,top-.12); arch.bezierCurveTo(-half*.8,top-.18,-half*.85,low+.12,-half,low); arch.closePath();
    const geo = new THREE.ExtrudeGeometry(arch,{depth:.06,bevelEnabled:false,curveSegments:14}); panelCapUV(geo);
    const mesh = new THREE.Mesh(geo,[surfaces!.arcade,timber]); mesh.position.z = post.z + .02;
    mesh.name = 'porch-arch'; mesh.castShadow = true; parts.doors.add(mesh);
    tube(parts.doors,'porch-arch-trim',[[-1,low],[-.85,top-.3],[-.5,top-.12],[0,top-.08],[.5,top-.12],[.85,top-.3],[1,low]]
      .map(([u,y]) => new THREE.Vector3(u*half,y,post.z+.09)),.025,trim);
  }
  span(parts.doors,'porch-landing',2*PORCH.halfWidth-.02,FLOOR_BOTTOM,PORCH.top,PORCH.zMax-PORCH.zMin-WALL.thickness/2,0,(PORCH.zMin+WALL.thickness/2+PORCH.zMax)/2,timber);
  const doorLeft = new THREE.Group(); doorLeft.name = 'door-left-hinge'; doorLeft.position.set(-DOOR.hingeX,DOOR.hingeY,DOOR.hingeZ); parts.doors.add(doorLeft);
  const doorRight = new THREE.Group(); doorRight.name = 'door-right-hinge'; doorRight.position.set(DOOR.hingeX,DOOR.hingeY,DOOR.hingeZ); parts.doors.add(doorRight);
  const [leafW,leafH,leafT] = DOOR.leaf;
  for (const [pivot,s] of [[doorLeft,1],[doorRight,-1]] as const) {
    box(pivot,`door-leaf-${s}`,[...DOOR.leaf],[s*leafW/2,leafH/2,0],timber);
    // Carved red insets and the handle on the outer (+z) face.
    for (const y of [.55,1.5]) box(pivot,`door-inset-${s}-${y}`,[.56,.78,.02],[s*leafW/2,y,leafT/2+.01],red);
    box(pivot,`door-handle-${s}`,[.03,.18,.05],[s*(leafW-.1),1.0,leafT/2+.03],silver);
  }
  for (let i=0; i<STAIRS.steps; i++) span(parts.stairs,`entry-step-${i}`,STAIRS.width,GROUND_Y,stepTop(i),STAIRS.depth,0,stepCenterZ(i),stone);
  span(parts.stairs,'stair-base-pad',2*PORCH.halfWidth+.3,GROUND_Y-.01,GROUND_Y+.05,.6,0,STAIRS.firstZ+STAIRS.depth/2+.3,stone);
  const last = STAIRS.steps - 1;
  for (const side of [-1,1]) {
    const x = side*STAIRS.cheek.x;
    for (let i=0; i<STAIRS.steps; i++)
      span(parts.stairs,`stair-cheek-${side}-${i}`,STAIRS.cheek.width,GROUND_Y,Math.min(stepTop(i)+STAIRS.cheek.extra,PORCH.top),STAIRS.depth,x,stepCenterZ(i),red);
    // Handrail on the cheek, parallel to the step nosings, from the foot to the porch edge.
    const foot = new THREE.Vector3(x,stepTop(0)+STAIRS.rail.height,stepCenterZ(0));
    const top = new THREE.Vector3(x,stepTop(last)+STAIRS.rail.height,stepCenterZ(last));
    tube(parts.stairs,`stair-handrail-${side}`,[foot,top],.035,timber);
    for (let i=0; i<STAIRS.steps; i+=3) {
      const p = foot.clone().lerp(top,i/last);
      span(parts.stairs,`rail-post-${side}-${i}`,STAIRS.rail.post,stepTop(i),p.y,STAIRS.rail.post,x,stepCenterZ(i),timber);
    }
    span(parts.stairs,`rail-post-${side}-top`,STAIRS.rail.post,stepTop(last),top.y,STAIRS.rail.post,x,stepCenterZ(last),timber);
  }

  // --- 6. Detail eksterior: skirt ukir kolong dan papan nama ---
  if (detailed) {
    // Skirt (see SKIRT in layout.ts). u runs from the bay centre (0) to a column (1), f from
    // the tips (0) to the crown (1); the trim tube follows the same edge. `lift` raises the
    // whole arch with the wing floor.
    function apron(x: number, z: number, yaw: number, width: number, lift: number, carved: boolean) {
      const half = width/2, tip = SKIRT.tipY + lift, crown = BEAM_BOTTOM + lift, top = FLOOR_TOP + lift - .02;
      const at = (u: number, f: number) => [u*half, tip+f*(crown-tip)] as const;
      const arch = new THREE.Shape(); arch.moveTo(-half,top); arch.lineTo(half,top); arch.lineTo(...at(1,0));
      arch.bezierCurveTo(...at(.828,.1125),...at(.929,.5875),...at(.606,.775)); arch.quadraticCurveTo(...at(.303,1),...at(0,1));
      arch.quadraticCurveTo(...at(-.303,1),...at(-.606,.775)); arch.bezierCurveTo(...at(-.929,.5875),...at(-.828,.1125),...at(-1,0)); arch.closePath();
      const section = new THREE.Group(); section.position.set(x,0,z); section.rotation.y = yaw; parts.ornaments.add(section);
      const geo = new THREE.ExtrudeGeometry(arch,{depth:.06,bevelEnabled:false,curveSegments:12}); panelCapUV(geo);
      const fascia = new THREE.Mesh(geo,[carved ? surfaces!.arcade : timber,timber]);
      fascia.castShadow = fascia.receiveShadow = true; section.add(fascia);
      const pts = ([[-1,0],[-.91,.3375],[-.606,.775],[0,1],[.606,.775],[.91,.3375],[1,0]] as const)
        .map(([u,f]) => { const [px,py] = at(u,f); return new THREE.Vector3(px,py,.07); });
      tube(section,'arcade-trim',pts,.03,trim);
    }
    const out = WALL.thickness/2 + SKIRT.offset;
    for (const side of [-1,1]) {
      const yaw = side > 0 ? 0 : Math.PI;
      for (const [a,b] of skirtBays(side>0)) apron((a+b)/2,side*(WALL.z+out),yaw,b-a,0,side>0);
      for (const sign of [-1,1]) {
        for (const [a,b] of wingSkirtBays(sign)) apron((a+b)/2,side*(WALL.wingZ+out),yaw,b-a,ANJUANG_RISE,side>0);
        // Shoulder (hall level) and gable end (wing level) skirts, facing ±x.
        apron(sign*(HALL_HALF+out),side*(SHOULDER.zMin+SHOULDER.zMax)/2,sign*Math.PI/2,SHOULDER.zMax-SHOULDER.zMin,0,side>0);
        apron(sign*(WING_END+out),side*WING_HALF_DEPTH/2,sign*Math.PI/2,WING_HALF_DEPTH,ANJUANG_RISE,true);
      }
    }
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6,.3),createSignMaterial());
    board.position.set(0,DOOR_HEAD+.45,WALL.z+WALL.thickness/2+.01); board.name = 'pdikm-sign'; parts.ornaments.add(board);
  }

  // --- 7. Rangkiang (each unit carries RANGKIANG_SCALE) ---
  buildRangkiang(
    parts.rangkiang,
    {
      timber,
      stone,
      roofMat,
      silver,
      carvedGable: surfaces?.carvedGable || timber,
      carvedRail: surfaces?.carvedRail || timber,
    },
    detailed
  );
  for (const [id,group] of Object.entries(parts)) if (id !== 'doors') mergeStaticPart(group);
  mergeStaticPart(ceilingGroup);
  const shutters = createShutters(openings);
  parts.windows.add(shutters.mesh);
  return {root,parts,shutters,doorLeft,doorRight,ceilingGroup,furniture:interiorBuild.furniture,lampLights:interiorBuild.lampLights,lampMaterials:interiorBuild.lampMaterials};
}

/** Depth of the slab-and-girder fascia under each wall. */
/** Edge beam depth: 1 cm below the girder soffit, so the two bottoms never coincide. */
const SLAB_EDGE = 0.31;
