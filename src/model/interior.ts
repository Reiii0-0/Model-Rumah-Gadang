import * as THREE from 'three';
import { createArchivalPhotoMaterial, createPlaqueMaterial } from './materials';
import { frontBays, frontBoards, endBoards, supports, WING_EDGE, WALL, ANJUANG, ANJUANG_FLOOR_TOP, HALL_FLOOR_TOP, COLUMN_X, COLUMN_Z, HALL_FLOOR, INNER_LINING, MODEL_SCALE_XZ, MODEL_SCALE_Y } from './layout';

/** Axis-aligned world box around one free-standing furniture assembly. */
export interface FurnitureBounds {
  name: string;
  box: THREE.Box3;
}

export interface InteriorBuild {
  group: THREE.Group;
  ceilingGroup: THREE.Group;
  /**
   * Measured here, before mergeStaticPart() fuses the meshes and the per-object
   * extents are lost. Rotated assemblies get a conservative (larger) box.
   */
  furniture: FurnitureBounds[];
  lampLights: THREE.Light[];
  lampMaterials: THREE.MeshStandardMaterial[];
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
  box(group, 'main-hall-rattan-floor', [HALL_FLOOR.length, HALL_FLOOR.thickness, HALL_FLOOR.depth], [0, HALL_FLOOR.centerY, 0], rattan);
  for (const x of COLUMN_X) {
    box(group, `floor-batten-x-${x}`, [.08,.036,HALL_FLOOR.depth], [x, 2.058, 0], timber);
  }
  for (const z of COLUMN_Z) {
    box(group, `floor-batten-z-${z}`, [HALL_FLOOR.length,.036,.08], [0, 2.058, z], timber);
  }
  for (const sign of [-1, 1]) {
    const { floor, riser, step, rail } = ANJUANG;
    box(group, `anjuang-rattan-floor-${sign}`, [floor.width, floor.thickness, ANJUANG.wallZ*2-.18], [sign * floor.x, floor.centerY, 0], rattan);
    box(group, `anjuang-step-riser-${sign}`, [riser.width, riser.height, ANJUANG.wallZ*2], [sign * riser.x, riser.centerY, 0], timber);
    const stepCount=5, stepWidth=step.size[0]/stepCount;
    for(let i=0;i<stepCount;i++) {
      const top=HALL_FLOOR_TOP+(ANJUANG_FLOOR_TOP-HALL_FLOOR_TOP)*(i+1)/stepCount;
      const centerX=step.x-step.size[0]/2+(i+.5)*stepWidth;
      box(group,`anjuang-step-${sign}-${i+1}`,[stepWidth,top-HALL_FLOOR_TOP,step.size[2]],[sign*centerX,(top+HALL_FLOOR_TOP)/2,0],mahogany);
    }
    // Low wooden balustrade on the anjuang edge with central opening
    for (const zRange of rail.spans) {
      const zCenter = (zRange[0] + zRange[1]) / 2;
      const zLen = zRange[1] - zRange[0];
      box(group, `anjuang-rail-top-${sign}-${zCenter}`, [0.09, rail.topHeight, zLen], [sign * rail.x, rail.topY, zCenter], mahogany);
      box(group, `anjuang-rail-bot-${sign}-${zCenter}`, [0.07, 0.06, zLen], [sign * rail.x, 2.68, zCenter], timber);
      for (let p = 0; p <= 5; p++) {
        const zp = zRange[0] + (zLen * p) / 5;
        box(group, `anjuang-baluster-${sign}-${zCenter}-${p}`, [0.05, 0.55, 0.05], [sign * rail.x, 2.96, zp], timber);
      }
    }
  }

  // 2. Column plinth bases (umpak dalam), carved neck bands (cincin ukir tiang), and tie-beams (balok tarik)
  for (const {x,z,rise} of supports) {
    const floorY = Math.abs(x)>WING_EDGE ? 2.56 : 2.05;
    const width = rise>0 ? .20 : .42;
    box(group, `pillar-plinth-${x}-${z}`, [width,.14,width], [x,floorY+.07,z], darkBronze);
    box(group, `pillar-carved-band-${x}-${z}`, [width*.8,.14,width*.8], [x,floorY+1.05,z], timber);
    box(group, `pillar-capital-${x}-${z}`, [width*.9,.12,width*.9], [x,5.06+rise,z], timber);
  }
  for (const x of COLUMN_X) {
    // Transverse tie beam (balok tarik melintang) connecting front, center, and back columns
    box(group, `tie-beam-transverse-${x}`, [0.22, 0.22, Math.abs(x)>WING_EDGE ? 2*ANJUANG.wallZ : HALL_FLOOR.depth], [x, 5.22, 0], timber);
    // King post rising to ceiling ridge
    box(ceilingGroup, `king-post-${x}`, [0.16, 1.05, 0.16], [x, 5.82, 0], timber);
  }
  for (const z of COLUMN_Z) {
    box(group, `tie-beam-longitudinal-${z}`, [2*WING_EDGE, 0.2, 0.22], [0, 5.22, z], timber);
  }

  // 3. Pitched woven-bamboo ceiling (plafon anyaman bilik bambu miring) + rafters (kasau) inside ceilingGroup
  for(const wing of [-1,0,1]) {
    const depth=wing===0? WALL.z : ANJUANG.wallZ;
    const width=wing===0? HALL_FLOOR.length : ANJUANG.floor.width;
    const center=wing*ANJUANG.floor.x;
    const ridge=wing===0?6.32:6.58;
    for(const side of [-1,1]) {
      const panel=box(ceilingGroup,'woven-ceiling',[width,.04,Math.hypot(depth,.72)],
        [center,ridge-.36,side*depth/2],bamboo);
      panel.rotation.x=side*Math.atan2(.72,depth);
      box(ceilingGroup,'ceiling-purlin',[width,.08,.09],[center,ridge-.40,side*depth/2],timber);
    }
    box(ceilingGroup,'ceiling-ridge-beam',[width,.14,.18],[center,ridge,0],timber);
  }

  // 4. Interior woven-bamboo wall lining (panel bilik bambu dinding dalam) with window & door cutouts
  for (const sign of [-1,1]) {
    for (const [i,bay] of frontBays.entries()) {
      const z=sign*(bay.wallZ-(WALL.z-INNER_LINING.z));
      for(const [j,b] of frontBoards(bay).entries())
        box(group,`wall-lining-${sign}-${i}-${j}`,[b.width,b.height,.03],[b.x,b.y,z],bamboo);
      // Hang the archival frames on solid timber above the inner rear windows.
      if(sign<0 && bay.wallZ===WALL.z) {
        const y=4.64;
        box(group,`wall-photo-frame-${i}`,[.58,.58,.04],[bay.x,y,z+.036],timber);
        box(group,`wall-photo-print-${i}`,[.51,.51,.025],[bay.x,y,z+.07],i%2?photoMat0:photoMat1);
      }
    }
  }

  // End walls interior bamboo lining
  for (const sign of [-1, 1]) {
    const x = sign * INNER_LINING.endX;
    for (const [j,b] of endBoards().entries()) {
      box(group,`inner-end-bamboo-${sign}-${j}`,[.03,b.height,b.width],[x,b.y,b.x],bamboo);
    }
    // Large historical frame on each end wall
    box(group, `end-wall-frame-${sign}`, [0.04, 0.96, 0.78], [sign * (WALL.endX-.19), 5.70, 0], timber);
    box(group, `end-wall-pic-${sign}`, [0.045, 0.84, 0.66], [sign * (WALL.endX-.215), 5.70, 0], photoMat0);
  }

  // The national emblem is omitted until a faithful, verified asset is available.

  // Pillar-mounted archival frames (seen on foreground pillars in pdikm-interior.jpg). The photo
  // also shows small lantern sconces on these pillars; they are left out because they would
  // glow without lighting anything.
  for (const x of COLUMN_X.filter(x=>Math.abs(x)>1 && Math.abs(x)<5)) {
    box(group, `pillar-notice-frame-${x}`, [0.34, 0.44, 0.03], [x,3.38,COLUMN_Z[1]+.16], timber);
    box(group, `pillar-notice-pic-${x}`, [0.28, 0.38, 0.035], [x,3.38,COLUMN_Z[1]+.185], photoMat1);
  }

  // 5. Three antique multi-arm chandeliers along the central hall axis (seen in pdikm-interior.jpg)
  for (const cx of [-5.2, 0, 5.2]) {
    const ch = new THREE.Group();
    ch.name = `chandelier-${cx}`;
    ch.scale.set(1/MODEL_SCALE_XZ,1/MODEL_SCALE_Y,1/MODEL_SCALE_XZ);
    ch.position.set(cx, 4.78, 0);
    group.add(ch);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.95, 8), darkBronze);
    rod.position.y = 0.48;
    ch.add(rod);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), brass);
    ch.add(hub);
    // Unshadowed point lights shine through the floor. The range (4.6 m) reaches the hall floor
    // 2.6 m below but stops short of the kolong ground (4.65 m + FLOOR_LIFT below); the
    // intensity is raised slightly for the shorter falloff window.
    const light=new THREE.PointLight('#ffe0b1',21,4.6,2);
    light.position.set(cx,4.65,0); light.name=`chandelier-source-${cx}`;
    lampLights.push(light);group.add(light);
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3;
      const rx = Math.cos(ang) * 0.42;
      const rz = Math.sin(ang) * 0.42;
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(rx*.6,-.24,rz*.6),new THREE.Vector3(rx,-.1,rz),new THREE.Vector3(rx,.02,rz)]);
      ch.add(new THREE.Mesh(new THREE.TubeGeometry(curve,12,.018,6,false),darkBronze));
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.12,16,12), lampGlass);
      cup.scale.set(1,.7,1);
      cup.position.set(rx, 0.05, rz);
      cup.name = `ch-shade-${cx}-${a}`;
      ch.add(cup);
    }
  }

  // Tube fixtures seen attached below the cross-beams in Inside_the_PDIKM.JPG.
  // Four fixed downlights approximate their broad emission. All four cast shadows so the floor
  // blocks them from the open kolong below. The lamps and the floor never move, so each
  // shadow map is rendered once (autoUpdate off) instead of every frame.
  for(const x of [-6,-2,2,6]) {
    box(group,`tube-housing-${x}`,[.16,.08,1.3],[x,4.96,-1.9],creamShelf);
    box(group,`tube-diffuser-${x}`,[.09,.035,1.18],[x,4.90,-1.9],lampGlass);
    const light=new THREE.SpotLight('#fff1d8',42,8,Math.PI*.44,.65,2);
    light.position.set(x,4.84,-1.9);light.target.position.set(x,2.05,-1.9);
    light.name=`tube-source-${x}`;light.castShadow=true;
    light.shadow.mapSize.set(512,512);light.shadow.bias=-.0002;light.shadow.normalBias=.025;
    light.shadow.autoUpdate=false;light.shadow.needsUpdate=true;
    lampLights.push(light);group.add(light,light.target);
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
  easel.position.set(0, 0.78, 0);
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

  // 8. Glass-and-Timber Museum Display Vitrines (etalase kaca koleksi naskah & adat)
  const vitrines: THREE.Group[] = [];
  function addVitrine(id: string, x: number, z: number, w: number, d: number, h = 1.62) {
    const v = new THREE.Group();
    v.name = `vitrine-${id}`;
    v.position.set(x, 2.05, z);
    group.add(v);
    vitrines.push(v);
    // Base cabinet, mid shelf, top cap
    box(v, `${id}-base`, [w, 0.38, d], [0, 0.19, 0], mahogany);
    box(v, `${id}-shelf-1`, [w - 0.08, 0.035, d - 0.08], [0, 0.82, 0], creamShelf);
    box(v, `${id}-shelf-2`, [w - 0.08, 0.035, d - 0.08], [0, 1.22, 0], creamShelf);
    box(v, `${id}-top-frame`, [w + 0.04, 0.06, d + 0.04], [0, h, 0], timber);
    // Corner posts
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        box(v, `${id}-post-${sx}-${sz}`, [0.06, h, 0.06], [sx * (w / 2 - 0.03), h / 2, sz * (d / 2 - 0.03)], timber);
      }
    // Exhibited archival manuscripts & artifacts on the shelves
    for (const sx of [-0.28 * w, 0, 0.28 * w]) {
      box(v, `${id}-manuscript-top-${sx}`, [0.26, 0.04, 0.2], [sx, 1.26, 0], creamShelf, 0.08);
      box(v, `${id}-artifact-mid-${sx}`, [0.22, 0.12, 0.18], [sx, 0.9, 0], sx < 0 ? redStand : brass);
    }
    // Transparent glass enclosure
    box(v, `${id}-glass`, [w - 0.04, h - 0.42, d - 0.04], [0, 0.38 + (h - 0.42) / 2, 0], vitrineGlass);
  }
  addVitrine('center-right-1', 2.65, -1.5, 2.1, 0.7, 1.65);
  addVitrine('center-right-2', 5.25, -1.5, 2.1, 0.7, 1.65);
  addVitrine('rear-left-1', -5.8, -3.15, 1.85, 0.68, 1.72);
  addVitrine('rear-left-2', -3.2, -3.15, 1.85, 0.68, 1.72);
  addVitrine('rear-right-1', 3.2, -3.15, 1.85, 0.68, 1.72);
  addVitrine('rear-right-2', 5.8, -3.15, 1.85, 0.68, 1.72);

  // 9. Library Reading Table & 8 Wooden Chairs on the left side of the hall (meja baca perpustakaan)
  const tableGroup = new THREE.Group();
  tableGroup.name = 'reading-table-assembly';
  tableGroup.position.set(-4.65, 2.05, 1.25);
  group.add(tableGroup);
  box(tableGroup, 'reading-table-top', [3.6, 0.07, 1.08], [0, 0.76, 0], mahogany);
  box(tableGroup, 'reading-table-apron', [3.4, 0.1, 0.92], [0, 0.68, 0], timber);
  for (const lx of [-1.62, 0, 1.62])
    for (const lz of [-0.42, 0.42]) {
      box(tableGroup, `reading-table-leg-${lx}-${lz}`, [0.08, 0.74, 0.08], [lx, 0.37, lz], timber);
    }
  // Open archival books on the reading table
  for (const bx of [-1.1, 0, 1.1]) {
    box(tableGroup, `reading-book-${bx}`, [0.34, 0.03, 0.24], [bx, 0.81, 0.18], creamShelf, 0.05);
  }
  // 8 wooden chairs around the reading table
  for (const cx of [-1.25, -0.42, 0.42, 1.25]) {
    for (const side of [-1, 1]) {
      const cz = side * 0.76;
      box(tableGroup, `lib-chair-seat-${cx}-${side}`, [0.44, 0.05, 0.42], [cx, 0.45, cz], mahogany);
      box(
        tableGroup,
        `lib-chair-back-${cx}-${side}`,
        [0.44, 0.46, 0.05],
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

  // Collision footprints for walk mode. The group is still unparented here, so its
  // local frame equals the house frame. Column plinths sit inside the column colliders
  // and the chandeliers hang above head height, so neither needs a box here.
  for (const item of [plaqueGroup,deskGroup,tableGroup,...vitrines]) {
    item.position.z*=WALL.z/4;
    item.scale.z*=.76;
    item.scale.set(item.scale.x/MODEL_SCALE_XZ,item.scale.y/MODEL_SCALE_Y,item.scale.z/MODEL_SCALE_XZ);
  }
  plaqueGroup.position.set(-1.6,2.05,1.48);
  deskGroup.position.z=1.96; deskGroup.scale.z=.57;
  tableGroup.position.z=0; tableGroup.scale.z=.52;
  vitrines.forEach(v=>{v.position.z=v.name.includes('rear') ? -1.62 : 0;});
  group.updateMatrixWorld(true);
  const furniture: FurnitureBounds[] = [plaqueGroup, deskGroup, tableGroup, ...vitrines].map((g) => ({
    name: g.name,
    box: new THREE.Box3().setFromObject(g),
  }));

  return { group, ceilingGroup, furniture, lampLights, lampMaterials: [lampGlass] };
}
