import * as THREE from 'three';
import { createShutters, type WindowOpening } from './windows';
import { panelCapUV } from './ornament';
import type { PartId } from './parts';
import {createSurfaceMaterials,createSignMaterial} from './materials';
import {buildInterior} from './interior';
import {buildRangkiang} from './rangkiang';
import {mergeStaticPart} from './merge-static';
import {apronLift,ROOFS,roofY,PORCH_PEAK,ENTRY_SHIFT,supports,ANJUANG,WING_EDGE,WINDOW,skirtBays,BEAM_DEPTH,SKIRT,KOLONG_CLEAR,frontBays,frontBoards,END_WINDOWS,endBoards,COLUMN,COLUMN_X,COLUMN_Z,DOOR,FLOOR,FLOOR_LIFT,FRONT_OPENING,PORCH,STAIRS,WALL,MODEL_SCALE_XZ,MODEL_SCALE_Y,stepCenterZ,stepTop} from './layout';
import type {FurnitureBounds} from './interior';

export type ModelPhase = 'blockout' | 'form' | 'lookdev' | 'interaction';
export interface House {
  root: THREE.Group; parts: Record<PartId, THREE.Group>; doorLeft: THREE.Group; doorRight: THREE.Group; ceilingGroup: THREE.Group;
  /** Floor-relative boxes of free-standing interior furniture, measured before static merging and before FLOOR_LIFT; walk mode lifts them. */
  furniture: FurnitureBounds[];
  shutters: ReturnType<typeof createShutters>;
  lampLights: THREE.Light[]; lampMaterials: THREE.MeshStandardMaterial[];
}

export function buildHouse(phase: ModelPhase = 'interaction'): House {
  const root = new THREE.Group(); root.name = 'pdikm-house';
  root.scale.set(MODEL_SCALE_XZ,MODEL_SCALE_Y,MODEL_SCALE_XZ);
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
  const red     = mat('#6e352b');                         // Merah marun: lis atas/bawah, spandrel, dinding anjuang, pipi tangga, lengkung kolong
  const wall    = mat('#5b3229');                         // Merah kecokelatan: dinding pilar di antara teluk jendela
  const trim    = mat('#c4bca5');                         // Krem pucat: bingkai jendela, ambang serambi, dan lis lengkung
  const roofMat = surfaces?.roof || mat('#363c39', 0.88); // Sirap ijuk gelap ber-bumpMap: 3 lapis atap gonjong & atap serambi
  const stone   = mat('#777b72');                         // Abu batu: umpak penopang tiang & 10 anak tangga depan
  const silver  = mat('#b5ad93', 0.45, 0.32);             // Logam perak kusam: lis tepi atap (eave/verge), kemuncak (finial), & gagang pintu
  roofMat.side = THREE.DoubleSide;
  const boardFinishes = surfaces ? {
    ambang: surfaces.ornament, papan: surfaces.verticalOrnament,
    kepala: surfaces.windowHeader, lis: surfaces.carvedRail,
  } : null;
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
  function tube(parent: THREE.Object3D, name: string, points: THREE.Vector3[], radius: number, material: THREE.Material) {
    const curve = new THREE.CatmullRomCurve3(points);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12,points.length*2), radius, 5, false), material);
    mesh.name=name; mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  // Layout coordinates are blockout units; root maps the plan and photo-derived height to metres.
  box(parts.body,'raised-floor',[2*WING_EDGE,FLOOR.thickness,FLOOR.depth],[0,FLOOR.centerY,0],timber);
  const interiorBuild = buildInterior(surfaces);
  for(const light of interiorBuild.lampLights) {
    light.intensity *= MODEL_SCALE_XZ * MODEL_SCALE_XZ;
    if(light instanceof THREE.PointLight) light.distance *= MODEL_SCALE_XZ;
  }
  while (interiorBuild.group.children.length > 0) {
    parts.interior.add(interiorBuild.group.children[0]);
  }
  Object.assign(parts, interiorBuild.museumItems);
  const ceilingGroup = interiorBuild.ceilingGroup;
  for (const {x,z,rise} of supports) {
    // Ground-anchored, extended by the lift so the column still reaches the raised roof.
    box(parts.pillars,`column-${x}-${z}`,[COLUMN.size,COLUMN.height+FLOOR_LIFT+rise,COLUMN.size],[x,COLUMN.centerY+(FLOOR_LIFT+rise)/2,z],timber);
    box(parts.pillars,`stone-foot-${x}-${z}`,[.52,.24,.52],[x,.12,z],stone);
  }
  // Open kolong: girders along each column row and cross beams along each column line carry
  // the slab. Ground-anchored; the girder underside is exactly KOLONG_CLEAR. Cross beams are
  // slightly shallower so their undersides do not coincide with the girders'.
  const crossDepth=BEAM_DEPTH-.03;
  for(const z of COLUMN_Z)box(parts.pillars,`kolong-girder-${z}`,[2*WING_EDGE,BEAM_DEPTH,.2],[0,KOLONG_CLEAR+BEAM_DEPTH/2,z],timber);
  for(const x of COLUMN_X)box(parts.pillars,`kolong-cross-beam-${x}`,[.16,crossDepth,Math.abs(x)>WING_EDGE ? 2*ANJUANG.wallZ : FLOOR.depth],[x,KOLONG_CLEAR+BEAM_DEPTH-crossDepth/2,0],timber);
  const openings: WindowOpening[]=[];
  function windowAt(x:number,y:number,z:number,yaw:number) {
    const frame=new THREE.Group();
    frame.position.set(x,y,z); frame.rotation.y=yaw; parts.windows.add(frame);
    const {width,height}=WINDOW;
    for(const side of [-1,1]) {
      box(frame,'window-jamb',[.055,height+.12,.25],[side*(width+.055)/2,0,0],timber);
      box(frame,'window-rail',[width,.06,.25],[0,side*(height+.06)/2,0],timber);
    }
    openings.push({x:x-.14*Math.sin(yaw),y,z:z-.14*Math.cos(yaw),yaw});
  }
  // Vertical infill meets the curved outer roof at the wall, including across the inset returns.
  function roofHeight(x:number,z:number) {
    return Math.max(...ROOFS.filter(r=>Math.abs(x)<=r.half && Math.abs(z)<=r.depth).map(r=>roofY(r,x,z)));

  }
  function attic(name:string,x0:number,z0:number,x1:number,z1:number,base:number) {
    const span=Math.hypot(x1-x0,z1-z0), profile=new THREE.Shape();
    profile.moveTo(0,base);
    for(let j=0;j<=24;j++){
      const t=j/24;
      profile.lineTo(t*span,roofHeight(x0+(x1-x0)*t,z0+(z1-z0)*t));
    }
    profile.lineTo(span,base);profile.closePath();
    const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:.085,bevelEnabled:false}),timber);
    mesh.name=name; mesh.position.set(x0,0,z0);
    mesh.rotation.y=-Math.atan2(z1-z0,x1-x0);
    mesh.castShadow=mesh.receiveShadow=true; parts.body.add(mesh);
  }
  for (const side of [-1,1]) {
    for (const [i,bay] of frontBays.entries()) {
      const {x,width,rise}=bay, z=side*bay.wallZ;
      const base=1.95+rise, top=5.31+rise, slabBottom=FLOOR.centerY-FLOOR.thickness/2+apronLift(x);
      box(parts.body,`edge-beam-${i}-${side}`,[width,base-slabBottom,WALL.thickness],[x,(slabBottom+base)/2,z],timber);
      for(const [j,board] of frontBoards(bay).entries()) {
        const finish=boardFinishes ? boardFinishes[board.field] : timber;
        box(boardFinishes ? parts.ornaments : parts.body,`wall-board-${side}-${i}-${j}`,
          [board.width,board.height,WALL.thickness],[board.x,board.y,z],finish,'z');
      }
      windowAt(x,WINDOW.sill+rise+WINDOW.height/2,z,side>0?0:Math.PI);
      attic(`wall-head-${side}-${i}`,x-width/2,z-.045,x+width/2,z-.045,top-.03);
    }
    const centerWidth=FRONT_OPENING.xMax-FRONT_OPENING.xMin;
    if(side<0) {
      const bay={x:0,width:centerWidth,rise:.08,wallZ:WALL.z};
      for(const b of frontBoards(bay))
        box(parts.body,'rear-center-board',[b.width,b.height,WALL.thickness],[b.x,b.y,-WALL.z],timber);
      box(parts.body,'rear-center-foot',[centerWidth,.30,WALL.thickness],[0,1.885,-WALL.z],timber);
      windowAt(0,WINDOW.sill+.08+WINDOW.height/2,-WALL.z,Math.PI);
    } else {
      box(parts.body,'entrance-head',[centerWidth,.51,WALL.thickness],[0,5.16,WALL.z],timber);
    }
    attic('central-head-'+side,-centerWidth/2,side*WALL.z-.045,centerWidth/2,side*WALL.z-.045,5.38);
    for(const sign of [-1,1]) {
      const depth=WALL.z-ANJUANG.wallZ;
      const x=sign*WING_EDGE, z=side*(WALL.z+ANJUANG.wallZ)/2;
      const bay={x:z,width:depth,rise:.08,wallZ:0};
      for(const b of frontBoards(bay))
        box(boardFinishes ? parts.ornaments : parts.body,'shoulder-wall',[WALL.thickness,b.height,b.width],[x,b.y,b.x],boardFinishes ? boardFinishes[b.field] : wall,'x');
      box(parts.body,'shoulder-foot',[WALL.thickness,.3,depth],[x,1.88,z],timber);
      windowAt(x,WINDOW.sill+.08+WINDOW.height/2,z,sign*Math.PI/2);
      attic('shoulder-head',x+.04,side*ANJUANG.wallZ,x+.04,side*WALL.z,5.37);
    }
  }
  for (const sign of [-1,1]) {
    const x=sign*WALL.endX;
    for (const [i,b] of endBoards().entries())
      box(parts.ornaments,`end-timber-${x}-${i}`,[WALL.thickness,b.height,b.width],
        [x,b.y,b.x],boardFinishes?.[b.field] || timber,'x');
    for(const z of END_WINDOWS.centers)
      windowAt(x,(END_WINDOWS.sill+END_WINDOWS.head)/2,z,sign*Math.PI/2);
    for(const bay of frontBays.filter(b=>Math.sign(b.x)===sign && b.wallZ===ANJUANG.wallZ)) {
      const lift=apronLift(bay.x), bottom=FLOOR.centerY-FLOOR.thickness/2+lift;
      const top=ANJUANG.floor.centerY-ANJUANG.floor.thickness/2;
      box(parts.body,'raised-end-floor',[bay.width,top-bottom,2*ANJUANG.wallZ],
        [bay.x,(top+bottom)/2,0],timber);
      for(const side of [-1,1])
        box(parts.pillars,'wing-girder',[bay.width,BEAM_DEPTH,.16],
          [bay.x,KOLONG_CLEAR+BEAM_DEPTH/2+lift,side*ANJUANG.wallZ],timber);
    }

  }
  // Three overlapping saddle roofs: six main gonjong tips, continuously curved surfaces.
  for(const spec of ROOFS) {
    const nx=96,nz=24; const positions:number[]=[],uvs:number[]=[],indices:number[]=[];
    function point(u:number,v:number,side:number) {
      const a=Math.abs(u);
      const ridge=spec.ridge+(spec.tip-spec.ridge)*Math.pow(a,3.4);
      const eave=spec.eave+.42*Math.pow(a,3);
      return new THREE.Vector3(u*spec.half,ridge-(ridge-eave)*Math.pow(v,.56),side*v*spec.depth);
    }
    for(const side of [-1,1]) {
      const offset=positions.length/3;
      for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++) {
        const u=i/nx*2-1,v=j/nz,p=point(u,v,side);positions.push(p.x,p.y,p.z);uvs.push(i/nx*spec.half*.18,v*1.7);
      }
      for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) {
        if(Math.abs(((i+.5)/nx*2-1)*spec.half)<spec.start)continue;
        const a=offset+i*(nz+1)+j,b=a+nz+1;
        if(side===1) indices.push(a,a+1,b,b,a+1,b+1);else indices.push(a,b,a+1,b,b+1,a+1);
      }
      const ranges=spec.start===0?[[-1,1]]:[[-1,-spec.start/spec.half],[spec.start/spec.half,1]];
      ranges.forEach(([lo,hi],k)=>tube(parts.roof,`${spec.id}-eave-${side}-${k}`,Array.from({length:33},(_,i)=>point(lo+(hi-lo)*i/32,1,side)),.045,silver));
      for(const end of [-1,1]) tube(parts.roof,`${spec.id}-verge-${side}-${end}`,Array.from({length:33},(_,i)=>point(end,i/32,side)),spec.id==='outer'?.075:.052,spec.id==='outer'?red:silver);
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,roofMat);mesh.name=`gonjong-${spec.id}-shell`;mesh.castShadow=true;mesh.receiveShadow=true;parts.roof.add(mesh);
    for(const sign of [-1,1]) {
      if(spec.id!=='outer') {
        const profile=new THREE.Shape(), lower:number[]=[];
        const x=sign*(spec.half-.025);
        for(let j=0;j<=48;j++) {
          const z=spec.depth*(2*j/48-1), high=roofY(spec,x,z);
          if(j===0) profile.moveTo(z,high); else profile.lineTo(z,high);
          const below=ROOFS.filter(r=>r.half>spec.half && Math.abs(z)<=r.depth)
            .map(r=>roofY(r,x,z));
          lower.push(Math.min(high-.025, Math.max(spec.eave, ...below)-.035));
        }
        for(let j=48;j>=0;j--) profile.lineTo(spec.depth*(2*j/48-1),lower[j]);
        profile.closePath();
        const fascia=new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:.045,bevelEnabled:false}),timber);
        fascia.rotation.y=Math.PI/2; fascia.position.x=x-.0225; fascia.castShadow=fascia.receiveShadow=true;
        parts.roof.add(fascia);
      }
      tube(parts.roof,`${spec.id}-finial-${sign}`,[new THREE.Vector3(sign*spec.half,spec.tip,0),new THREE.Vector3(sign*spec.half,spec.tip+.8,0)],.022,silver);
      for(let b=0;b<3;b++){const bead=new THREE.Mesh(new THREE.SphereGeometry(.07-b*.012,8,6),silver);bead.position.set(sign*spec.half,spec.tip+.15+b*.18,0);parts.roof.add(bead);}
    }
  }
  // Close the outer gables against the underside of the roof with symmetric clearance so no seam bleeds through.
  for(const sign of [-1,1]) {
    const x=sign*WALL.endX;
    const end=new THREE.Shape();end.moveTo(-ANJUANG.wallZ-.1,6.19);
    for(let i=0;i<=48;i++){const z=(2*i/48-1)*(ANJUANG.wallZ+.1);end.lineTo(z,roofY(ROOFS[0],x,z));}
    end.lineTo(ANJUANG.wallZ+.1,6.19);end.closePath();
    const cap = new THREE.ExtrudeGeometry(end,{depth:.12,bevelEnabled:false});
    panelCapUV(cap);
    const mesh=new THREE.Mesh(cap,[surfaces?.endGable || timber,timber]);mesh.rotation.y=Math.PI/2;mesh.position.x=x-.06;mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=`end-gable-${sign}`;parts.body.add(mesh);
  }
  // Central porch gable, whose two concave verges meet at a seventh peak with finial.
  const gable = new THREE.Shape();gable.moveTo(-1.65,5.05);gable.bezierCurveTo(-.65,5.7,-.28,6.75,0,PORCH_PEAK-.75);gable.bezierCurveTo(.28,6.75,.65,5.7,1.65,5.05);gable.closePath();
  const gableGeo=new THREE.ExtrudeGeometry(gable,{depth:.13,bevelEnabled:false,curveSegments:30});
  panelCapUV(gableGeo);
  const gableMesh=new THREE.Mesh(gableGeo,[surfaces?.carvedGable||timber,timber]);gableMesh.position.z=5.6+ENTRY_SHIFT;gableMesh.name='porch-gable';gableMesh.castShadow=true;gableMesh.receiveShadow=true;parts.doors.add(gableMesh);
  tube(parts.roof,'porch-finial',[new THREE.Vector3(0,PORCH_PEAK-.75,5.7+ENTRY_SHIFT),new THREE.Vector3(0,PORCH_PEAK,5.7+ENTRY_SHIFT)],.024,silver);
  for(let b=0;b<3;b++){const bead=new THREE.Mesh(new THREE.SphereGeometry(.068-b*.012,8,6),silver);bead.position.set(0,PORCH_PEAK-.61+b*.17,5.7+ENTRY_SHIFT);parts.roof.add(bead);}
  for(const side of [-1,1]) {
    const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(side*1.65,5.05,5.7+ENTRY_SHIFT),new THREE.Vector3(side*.65,5.7,5.7+ENTRY_SHIFT),new THREE.Vector3(side*.28,6.75,5.7+ENTRY_SHIFT),new THREE.Vector3(0,PORCH_PEAK-.75,5.7+ENTRY_SHIFT));
    const pts=curve.getPoints(40);tube(parts.roof,`porch-verge-${side}`,pts,.077,red);
    // Close the porch cheek from the top plate to the sloping roof at the same X.
    const wallX=1.34, rearZ=2.8+ENTRY_SHIFT, faceZ=5.7+ENTRY_SHIFT;
    const k=pts.findIndex(v=>Math.abs(v.x)<wallX), a=pts[k-1], b=pts[k];
    const t=(wallX-Math.abs(a.x))/(Math.abs(b.x)-Math.abs(a.x));
    const atFront=a.y+t*(b.y-a.y), atRear=roofY(ROOFS[2],wallX,rearZ)+.025;
    const z0=PORCH.sideWall.zMin, atJoin=atRear+(atFront-atRear)*(z0-rearZ)/(faceZ-rearZ);
    const cheek=new THREE.Shape();
    cheek.moveTo(0,5.01);cheek.lineTo(0,atJoin);cheek.lineTo(faceZ-z0,atFront);
    cheek.lineTo(faceZ-z0,5.01);cheek.closePath();
    const cap=new THREE.Mesh(new THREE.ExtrudeGeometry(cheek,{depth:.09,bevelEnabled:false}),timber);
    cap.rotation.y=-Math.PI/2;cap.position.set(side*wallX+.045,0,z0);
    cap.castShadow=cap.receiveShadow=true;parts.doors.add(cap);
    const p:number[]=[],idx:number[]=[];
    pts.forEach(v=>{const rearZ=2.8+ENTRY_SHIFT;
      p.push(v.x,v.y,v.z,v.x,roofY(ROOFS[2],v.x,rearZ)+.025,rearZ);});
    for(let i=0;i<40;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(pts.flatMap((_,i)=>[i/40,0,i/40,1]),2));geo.setIndex(idx);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,roofMat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=`porch-roof-${side}`;parts.roof.add(mesh);
    box(parts.doors,`porch-pillar-${side}`,[...PORCH.pillar.size],[side*PORCH.pillar.x,PORCH.pillar.centerY,PORCH.pillar.z],timber);
    box(parts.ornaments,`porch-side-panel-${side}`,[...PORCH.sidePanel.size],[side*PORCH.sidePanel.x,PORCH.sidePanel.centerY,PORCH.sidePanel.z],surfaces?.verticalOrnament || timber,'z');
  }
  for(const side of [-1,1]) {
    box(parts.pillars,`porch-support-${side}`,[.25,1.93+FLOOR_LIFT,.3],[side*PORCH.pillar.x,(1.93+FLOOR_LIFT)/2,PORCH.pillar.z],timber);
    box(parts.pillars,`porch-support-foot-${side}`,[.45,.18,.48],[side*PORCH.pillar.x,.09,PORCH.pillar.z],stone);
    // Close the entrance passage sides; the front doorway remains unobstructed.
    // Three structural planks close the passage. Their carved outer face and
    // the inner bamboo lining use opposite sides of the same wall opening.
    const plankDepth = (PORCH.sideWall.zMax-PORCH.sideWall.zMin)/3;
    for (let i=0;i<3;i++) {
      const z = PORCH.sideWall.zMin+(i+.5)*plankDepth;
      box(parts.ornaments,`porch-side-wall-${side}-${i}`,[.14,2.98,plankDepth],[side*1.34,3.535,z],
        surfaces?.verticalOrnament || timber,'x');
      if(surfaces) box(parts.doors,`porch-inner-lining-${side}-${i}`,[.025,2.68,plankDepth],
        [side*1.255,3.535,z],surfaces.bambooWeave);
    }
  }
  box(parts.doors,'porch-landing',[...PORCH.landing.size],[...PORCH.landing.center],timber);
  box(parts.doors,'porch-lintel',[2.6,.19,.3],[0,5.02,5.58+ENTRY_SHIFT],timber);
  const porchArch=new THREE.Shape();porchArch.moveTo(-.9,4.92);porchArch.lineTo(.9,4.92);porchArch.lineTo(.9,3.88);porchArch.bezierCurveTo(.75,4.02,.76,4.42,.48,4.58);porchArch.quadraticCurveTo(.22,4.74,0,4.74);porchArch.quadraticCurveTo(-.22,4.74,-.48,4.58);porchArch.bezierCurveTo(-.76,4.42,-.75,4.02,-.9,3.88);porchArch.closePath();
  const porchArchGeo=new THREE.ExtrudeGeometry(porchArch,{depth:.08,bevelEnabled:false,curveSegments:14});
  panelCapUV(porchArchGeo);
  const porchArchMesh=new THREE.Mesh(porchArchGeo,[surfaces?.arcade || red,timber]);porchArchMesh.position.z=5.59+ENTRY_SHIFT;porchArchMesh.castShadow=true;porchArchMesh.name='porch-arch';parts.doors.add(porchArchMesh);
  tube(parts.doors,'porch-arch-trim',[new THREE.Vector3(-.9,3.88,5.68+ENTRY_SHIFT),new THREE.Vector3(-.75,4.28,5.68+ENTRY_SHIFT),new THREE.Vector3(-.48,4.58,5.68+ENTRY_SHIFT),new THREE.Vector3(0,4.74,5.68+ENTRY_SHIFT),new THREE.Vector3(.48,4.58,5.68+ENTRY_SHIFT),new THREE.Vector3(.75,4.28,5.68+ENTRY_SHIFT),new THREE.Vector3(.9,3.88,5.68+ENTRY_SHIFT)],.025,trim);
  const doorLeft=new THREE.Group();doorLeft.name='door-left-hinge';doorLeft.position.set(-DOOR.hingeX,DOOR.hingeY,DOOR.hingeZ);parts.doors.add(doorLeft);
  const doorRight=new THREE.Group();doorRight.name='door-right-hinge';doorRight.position.set(DOOR.hingeX,DOOR.hingeY,DOOR.hingeZ);parts.doors.add(doorRight);
  const [leafW,leafH]=DOOR.leaf;
  for(const [pivot,s] of [[doorLeft,1],[doorRight,-1]] as const){box(pivot,`door-leaf-${s}`,[...DOOR.leaf],[s*leafW/2,leafH/2,0],timber);for(const y of [.63,1.91]) box(pivot,`door-inset-${s}-${y}`,[.57,1.0,.04],[s*.405,y,.075],red);box(pivot,`door-handle-${s}`,[.035,.2,.08],[s*.69,1.23,.12],silver);}
  for(let i=0;i<STAIRS.steps;i++) {const h=stepTop(i);box(parts.stairs,`entry-step-${i}`,[STAIRS.width,h,STAIRS.depth],[0,h/2,stepCenterZ(i)],stone);}
  box(parts.stairs,'stair-base-pad',[2.95,.14,.85],[0,.07,STAIRS.firstZ+.42],stone);
  const rail=STAIRS.rail,railFoot=new THREE.Vector2(stepTop(0)+rail.footRise,STAIRS.firstZ+rail.footZOffset),railTop=new THREE.Vector2(stepTop(STAIRS.steps-1)+rail.topRise,rail.topZ);
  for(const side of [-1,1]){
    for(let i=0;i<STAIRS.steps;i++){const h=stepTop(i)+STAIRS.cheek.extra;box(parts.stairs,`stair-cheek-${side}-${i}`,[STAIRS.cheek.width,h,.38],[side*STAIRS.cheek.x,h/2,stepCenterZ(i)],red);}
    tube(parts.stairs,`stair-handrail-${side}`,[new THREE.Vector3(side*STAIRS.cheek.x,railFoot.x,railFoot.y),new THREE.Vector3(side*STAIRS.cheek.x,railTop.x,railTop.y)],.045,timber);
    for(const t of [0,.33,.66,1]){const p=railFoot.clone().lerp(railTop,t);box(parts.stairs,`rail-post-${side}-${t}`,[.065,rail.postHeight,.065],[side*STAIRS.cheek.x,p.x-rail.postDrop,p.y],timber);}
  }
  // --- 6. Detail Eksterior: Kolong, Panel Ukiran Fasad/Samping/Serambi, & Papan Nama ---
  if(detailed) {
    // Skirt (see SKIRT in layout.ts). Heights are floor-relative because parts.ornaments is
    // lifted. Profile: u runs from the bay centre (0) to a column (1), f from the tips (0) to
    // the crown (1); the trim tube follows the same edge.
    // Author the scallop once in its own plane; wrap it around the stepped wall perimeter.
    function apron(x:number,z:number,yaw:number,width:number,lift:number,carved:boolean) {
      const half=width/2,tip=SKIRT.tipY-FLOOR_LIFT, crown=FLOOR.centerY-FLOOR.thickness/2;
      const at=(u:number,f:number)=>[u*half,tip+f*(crown-tip)] as const;
      const arch=new THREE.Shape();arch.moveTo(-half,1.94);arch.lineTo(half,1.94);arch.lineTo(...at(1,0));
      arch.bezierCurveTo(...at(.828,.1125),...at(.929,.5875),...at(.606,.775));arch.quadraticCurveTo(...at(.303,1),...at(0,1));
      arch.quadraticCurveTo(...at(-.303,1),...at(-.606,.775));arch.bezierCurveTo(...at(-.929,.5875),...at(-.828,.1125),...at(-1,0));arch.closePath();
      const section=new THREE.Group(); section.position.set(x,lift,z);section.rotation.y=yaw;parts.ornaments.add(section);
      const geo=new THREE.ExtrudeGeometry(arch,{depth:.08,bevelEnabled:false,curveSegments:12}); panelCapUV(geo);
      const fascia=new THREE.Mesh(geo,[carved?surfaces!.arcade:timber,timber]);
      fascia.castShadow=fascia.receiveShadow=true;section.add(fascia);
      const pts=([[-1,0],[-.91,.3375],[-.606,.775],[0,1],[.606,.775],[.91,.3375],[1,0]] as const)
        .map(([u,f])=>{const [x,y]=at(u,f);return new THREE.Vector3(x,y,.09);});
      tube(section,'arcade-trim',pts,.026,trim);
    }
    for(const side of [-1,1]) {
      for(const [a,b] of skirtBays(side>0)) {
        const cx=(a+b)/2;
        const depth=Math.abs(cx)>WING_EDGE ? ANJUANG.wallZ : WALL.z;
        apron(cx,side*(depth+.105),side>0?0:Math.PI,b-a,apronLift(cx),side>0);
      }
      for(const half of [-1,1]) {
        apron(side*(WALL.endX+.1),half*ANJUANG.wallZ/2,side*Math.PI/2,ANJUANG.wallZ,apronLift(WALL.endX),true);
        const width=WALL.z-ANJUANG.wallZ;
        apron(side*(WING_EDGE+.1),half*(ANJUANG.wallZ+width/2),side*Math.PI/2,width,0,half>0);
      }
    }
    // Panel ukiran sisi kiri-kanan bangunan, kiri-kanan serambi, dan papan nama hijau PDIKM

    const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.84,.32),createSignMaterial());sign.position.set(0,5.23,5.76+ENTRY_SHIFT);sign.name='pdikm-sign';parts.ornaments.add(sign);
  }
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
  for(const [id,group] of Object.entries(parts))if(id!=='doors')mergeStaticPart(group);
  mergeStaticPart(ceilingGroup);
  // Everything above the floor is modelled floor-relative and lifted here. The ceiling vault
  // is a child of parts.interior, so it is lifted with it.
  for(const id of ['roof','body','windows','ornaments','doors','interior'] as PartId[])parts[id].position.y=FLOOR_LIFT;
  const shutters=createShutters(openings);
  parts.windows.add(shutters.mesh);
  return {root,parts,shutters,doorLeft,doorRight,ceilingGroup,furniture:interiorBuild.furniture,lampLights:interiorBuild.lampLights,lampMaterials:interiorBuild.lampMaterials};
}
