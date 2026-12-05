import * as THREE from 'three';
import { panelCapUV, panelFaceUV } from './ornament';
import type { PartId } from './parts';
import {createSurfaceMaterials,createSignMaterial} from './materials';
import {buildInterior} from './interior';
import {mergeStaticPart} from './merge-static';
import {hasColumn,skirtBays,BEAM_DEPTH,KOLONG_LAMPS,SKIRT,KOLONG_CLEAR,FRONT_OPENING,COLUMN,COLUMN_X,COLUMN_Z,DOOR,FLOOR,FLOOR_LIFT,FRONT_DOOR_BAY,PORCH,SILL,STAIRS,WALL,WALL_BAY,stepCenterZ,stepTop} from './layout';
import type {FurnitureBounds} from './interior';

export type ModelPhase = 'blockout' | 'form' | 'lookdev' | 'interaction';
export interface House {
  root: THREE.Group; parts: Record<PartId, THREE.Group>; doorLeft: THREE.Group; doorRight: THREE.Group; ceilingGroup: THREE.Group;
  /** Floor-relative boxes of free-standing interior furniture, measured before static merging and before FLOOR_LIFT; walk mode lifts them. */
  furniture: FurnitureBounds[];
  lampLights: THREE.Light[]; lampMaterials: THREE.MeshStandardMaterial[];
  /** Night lamps under the floor; main.ts switches them with the interior lamps and the night mix. */
  kolongLights: THREE.PointLight[]; kolongLampMaterial: THREE.MeshStandardMaterial;
}

export function buildHouse(phase: ModelPhase = 'interaction'): House {
  const root = new THREE.Group(); root.name = 'pdikm-house';
  const parts = {} as Record<PartId, THREE.Group>;
  for (const key of ['roof','body','pillars','stairs','doors','windows','ornaments','interior'] as PartId[]) {
    const group = new THREE.Group(); group.name = key; group.userData.partId = key; parts[key] = group; root.add(group);
  }
  const detailed = phase !== 'blockout';
  const surfaces=detailed?createSurfaceMaterials():null;
  const mat = (color: string, roughness = .82, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const timber = surfaces?.wood||mat('#312821'), red = mat('#6e352b'), trim = mat('#c4bca5'), roofMat = surfaces?.roof||mat('#363c39', .88), stone = mat('#777b72'), wall = mat('#5b3229');
  const glass = mat('#1d2725', .3), silver = mat('#b5ad93', .45, .32);
  roofMat.side = THREE.DoubleSide;
  const cache = new Map<string, THREE.BoxGeometry>();
  function box(parent: THREE.Object3D, name: string, size: [number,number,number], p: [number,number,number], material: THREE.Material) {
    const key = size.join(','); let geometry = cache.get(key);
    if (!geometry) { geometry = new THREE.BoxGeometry(...size); cache.set(key,geometry); }
    const decorated = surfaces && (material===surfaces.ornament || material===surfaces.verticalOrnament);
    const mesh = new THREE.Mesh(geometry,decorated ? timber : material); mesh.name=name; mesh.position.set(...p); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh);
    if(decorated) {
      // Only the outward face carries carving. Edges and backs remain solid timber.
      const endFace=size[0]<size[2], width=endFace?size[2]:size[0], height=size[1];
      const vertical=material===surfaces.verticalOrnament;
      const columns=Math.max(1,Math.ceil(width/(vertical?.55:1)));
      const gap=.025, cell=(width-gap*(columns-1))/columns;
      for(let i=0;i<columns;i++) {
        const face=new THREE.Mesh(panelFaceUV(new THREE.PlaneGeometry(cell-.024,height-.024),cell-.024,height-.024,vertical),material);
        face.name=`${name}-inlay-${i}`;
        const along=-width/2+cell/2+i*(cell+gap);
        if(endFace) {face.rotation.y=Math.sign(p[0])*Math.PI/2;face.position.set(Math.sign(p[0])*(size[0]/2+.002),0,along);}
        else {face.rotation.y=p[2]<0?Math.PI:0;face.position.set(along,0,Math.sign(p[2]||1)*(size[2]/2+.002));}
        face.position.add(mesh.position);face.receiveShadow=true;parent.add(face);
      }
    }
    return mesh;
  }
  function tube(parent: THREE.Object3D, name: string, points: THREE.Vector3[], radius: number, material: THREE.Material) {
    const curve = new THREE.CatmullRomCurve3(points);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12,points.length*2), radius, 5, false), material);
    mesh.name=name; mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  // One unit is nominally one meter; dimensions are visual estimates, not a survey (see layout.ts).
  box(parts.body,'raised-floor',[FLOOR.length,FLOOR.thickness,FLOOR.depth],[0,FLOOR.centerY,0],timber);
  const interiorBuild = buildInterior(surfaces);
  while (interiorBuild.group.children.length > 0) {
    parts.interior.add(interiorBuild.group.children[0]);
  }
  const ceilingGroup = interiorBuild.ceilingGroup;
  for (const x of COLUMN_X) for (const z of COLUMN_Z) {
    if (!hasColumn(x,z)) continue;
    // Ground-anchored, extended by the lift so the column still reaches the raised roof.
    box(parts.pillars,`column-${x}-${z}`,[COLUMN.size,COLUMN.height+FLOOR_LIFT,COLUMN.size],[x,COLUMN.centerY+FLOOR_LIFT/2,z],timber);
    box(parts.pillars,`stone-foot-${x}-${z}`,[.52,.24,.52],[x,.12,z],stone);
  }
  // Open kolong: girders along each column row and cross beams along each column line carry
  // the slab. Ground-anchored; the girder underside is exactly KOLONG_CLEAR. Cross beams are
  // slightly shallower so their undersides do not coincide with the girders'.
  const crossDepth=BEAM_DEPTH-.03;
  for(const z of COLUMN_Z)box(parts.pillars,`kolong-girder-${z}`,[FLOOR.length,BEAM_DEPTH,.2],[0,KOLONG_CLEAR+BEAM_DEPTH/2,z],timber);
  for(const x of COLUMN_X)box(parts.pillars,`kolong-cross-beam-${x}`,[.16,crossDepth,FLOOR.depth],[x,KOLONG_CLEAR+BEAM_DEPTH-crossDepth/2,0],timber);
  // Kolong night lamps: a short hanger and bulb under the centre girder, unshadowed point lights.
  const kolongLampMaterial=new THREE.MeshStandardMaterial({color:'#f4e6c8',emissive:'#ffc37a',emissiveIntensity:0,roughness:.4});
  const kolongLights:THREE.PointLight[]=[];
  for(const x of KOLONG_LAMPS.x){
    const bulbY=KOLONG_CLEAR-KOLONG_LAMPS.drop;
    box(parts.pillars,`kolong-lamp-hanger-${x}`,[.02,KOLONG_LAMPS.drop,.02],[x,KOLONG_CLEAR-KOLONG_LAMPS.drop/2,KOLONG_LAMPS.z],timber);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.06,12,8),kolongLampMaterial);bulb.name=`kolong-lamp-bulb-${x}`;bulb.position.set(x,bulbY,KOLONG_LAMPS.z);parts.pillars.add(bulb);
    const light=new THREE.PointLight('#ffd29e',0,7.5,2);light.name=`kolong-lamp-${x}`;light.position.set(x,bulbY-.05,KOLONG_LAMPS.z);light.castShadow=false;light.visible=false;
    parts.pillars.add(light);kolongLights.push(light);
  }
  for (const z of [-WALL.z,WALL.z]) {
    const isFront=z>0;
    if (isFront) {
      for (const [a,b] of [[-FLOOR.length/2,FRONT_OPENING.xMin],[FRONT_OPENING.xMax,FLOOR.length/2]])
        box(parts.body,`sill-band-${z}-${a}`,[b-a,SILL.height,WALL.thickness],[(a+b)/2,SILL.centerY,z],red);
    } else box(parts.body,`sill-band-${z}`,[FLOOR.length,SILL.height,WALL.thickness],[0,SILL.centerY,z],red);
    box(parts.body,`upper-frieze-${z}`,[FLOOR.length,.4,WALL.thickness],[0,5.2,z],red);
    for (let i=0;i<COLUMN_X.length;i++) {
      const x=COLUMN_X[i];
      if(isFront&&i===FRONT_DOOR_BAY) continue;
      const dy=(i===0||i===10)?.26:0;
      box(parts.body,`wall-pier-${z}-${i}`,[WALL_BAY.pier.width,2.65-dy*.4,WALL.thickness],[x+WALL_BAY.pier.offset,3.72+dy*.5,z],wall);
      box(parts.body,`wall-return-${z}-${i}`,[WALL_BAY.ret.width,2.65-dy*.4,WALL.thickness],[x+WALL_BAY.ret.offset,3.72+dy*.5,z],wall);
      box(parts.body,`wall-spandrel-${z}-${i}`,[1.45,1.0-dy*.35,WALL.thickness],[x+.25,4.55+dy*.45,z],red);
      const w=box(parts.windows,`window-recess-${z}-${i}`,[.94,1.42,.07],[x+.23,3.2+dy,z+(isFront?-.07:.07)],glass);
      w.userData.observed=isFront;
      for(const dx of [-.51,.51]) box(parts.windows,`window-jamb-${z}-${i}-${dx}`,[.1,1.58,.16],[x+.23+dx,3.2+dy,z+(isFront?.07:-.07)],trim);
      for(const y of [2.43+dy,3.97+dy]) box(parts.windows,`window-lintel-${z}-${i}-${y}`,[1.12,.09,.16],[x+.23,y,z+(isFront?.07:-.07)],trim);
      box(parts.windows,`window-mullion-${z}-${i}`,[.045,1.42,.08],[x+.23,3.2+dy,z+(isFront?.02:-.02)],timber);
    }
    for(const x of [-WALL.endX,WALL.endX]) box(parts.body,`facade-corner-${z}-${x}`,[.3,3.55,.3],[x,3.7,z],timber);
  }
  for(const x of [-WALL.endX,WALL.endX]) {
    box(parts.body,`end-wall-${x}`,[WALL.thickness,3.65,FLOOR.depth],[x,3.75,0],red);
    box(parts.body,`raised-end-floor-${x}`,[2.8,.3,8],[x>0?9.8:-9.8,2.4,0],timber);
    box(parts.body,`raised-end-facade-${x}`,[2.6,.48,.22],[x>0?9.8:-9.8,5.32,4],red);
  }
  // Three overlapping saddle roofs: six main gonjong tips, continuously curved surfaces.
  const roofSpecs = [
    { id:'outer',half:12.15,depth:4.85,ridge:7.6,eave:5.9,tip:12.05,start:0 },
    { id:'middle',half:8.7,depth:5.0,ridge:7.75,eave:5.1,tip:11.35,start:0 },
    { id:'inner',half:5.0,depth:5.12,ridge:8.0,eave:5.7,tip:10.55,start:0 },
  ];
  for(const spec of roofSpecs) {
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
      for(const end of [-1,1]) tube(parts.roof,`${spec.id}-verge-${side}-${end}`,Array.from({length:33},(_,i)=>point(end,i/32,side)),.052,silver);
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,roofMat);mesh.name=`gonjong-${spec.id}-shell`;mesh.castShadow=true;mesh.receiveShadow=true;parts.roof.add(mesh);
    for(const sign of [-1,1]) {
      tube(parts.roof,`${spec.id}-finial-${sign}`,[new THREE.Vector3(sign*spec.half,spec.tip,0),new THREE.Vector3(sign*spec.half,spec.tip+.8,0)],.022,silver);
      for(let b=0;b<3;b++){const bead=new THREE.Mesh(new THREE.SphereGeometry(.07-b*.012,8,6),silver);bead.position.set(sign*spec.half,spec.tip+.15+b*.18,0);parts.roof.add(bead);}
    }
  }
  // Close the outer gables against the underside of the roof with symmetric clearance so no seam bleeds through.
  for(const sign of [-1,1]) {
    const x=sign*11.12,a=Math.abs(x)/12.15;
    const ridge=7.6+(12.05-7.6)*Math.pow(a,3.4),eave=5.9+.42*Math.pow(a,3);
    const end=new THREE.Shape();end.moveTo(-4,5.35);
    for(let i=0;i<=48;i++){const z=-4+8*i/48;end.lineTo(z,ridge-(ridge-eave)*Math.pow(Math.abs(z)/4.85,.56)-.18);}
    end.lineTo(4,5.35);end.closePath();
    const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(end,{depth:.12,bevelEnabled:false}),red);mesh.rotation.y=Math.PI/2;mesh.position.x=x-.06;mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=`end-gable-${sign}`;parts.body.add(mesh);
  }
  // Central porch gable, whose two concave verges meet at a seventh peak with finial.
  const gable = new THREE.Shape();gable.moveTo(-1.65,5.05);gable.bezierCurveTo(-.65,5.7,-.28,6.75,0,9.1);gable.bezierCurveTo(.28,6.75,.65,5.7,1.65,5.05);gable.closePath();
  const gableGeo=new THREE.ExtrudeGeometry(gable,{depth:.13,bevelEnabled:false,curveSegments:30});
  panelCapUV(gableGeo);
  const gableMesh=new THREE.Mesh(gableGeo,[timber,timber]);gableMesh.position.z=5.6;gableMesh.name='porch-gable';gableMesh.castShadow=true;parts.doors.add(gableMesh);
  if(surfaces) {
    // Framed rows fitted inside the observed concave gable silhouette, not one stretched image.
    for(const [y,count] of [[5.60,7],[6.15,3],[6.70,1],[7.25,1]] as const) {
      for(let i=0;i<count;i++)box(parts.ornaments,`gable-inlay-${y}-${i}`,[.22,.46,.025],[(i-(count-1)/2)*.255,y,5.744],surfaces.verticalOrnament);
      box(parts.ornaments,`gable-divider-${y}`,[count*.255,.035,.03],[0,y-.255,5.75],trim);
    }
  }
  tube(parts.roof,'porch-finial',[new THREE.Vector3(0,9.1,5.7),new THREE.Vector3(0,9.85,5.7)],.024,silver);
  for(let b=0;b<3;b++){const bead=new THREE.Mesh(new THREE.SphereGeometry(.068-b*.012,8,6),silver);bead.position.set(0,9.24+b*.17,5.7);parts.roof.add(bead);}
  for(const side of [-1,1]) {
    const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(side*1.65,5.05,5.7),new THREE.Vector3(side*.65,5.7,5.7),new THREE.Vector3(side*.28,6.75,5.7),new THREE.Vector3(0,9.1,5.7));
    const pts=curve.getPoints(40);tube(parts.roof,`porch-verge-${side}`,pts,.10,silver);
    const p:number[]=[],idx:number[]=[];
    pts.forEach(v=>{const a=Math.abs(v.x)/5;const ridge=8+(10.55-8)*Math.pow(a,3.4),eave=5.7+.42*Math.pow(a,3);const rear=ridge-(ridge-eave)*Math.pow(2.8/5.12,.56)+.025;p.push(v.x,v.y,v.z,v.x,rear,2.8);});
    for(let i=0;i<40;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(pts.flatMap((_,i)=>[i/40,0,i/40,1]),2));geo.setIndex(idx);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,roofMat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=`porch-roof-${side}`;parts.roof.add(mesh);
    box(parts.doors,`porch-pillar-${side}`,[...PORCH.pillar.size],[side*PORCH.pillar.x,PORCH.pillar.centerY,PORCH.pillar.z],timber);
    box(parts.doors,`porch-side-panel-${side}`,[...PORCH.sidePanel.size],[side*PORCH.sidePanel.x,PORCH.sidePanel.centerY,PORCH.sidePanel.z],red);
  }
  for(const side of [-1,1]) {
    box(parts.pillars,`porch-support-${side}`,[.25,1.93+FLOOR_LIFT,.3],[side*PORCH.pillar.x,(1.93+FLOOR_LIFT)/2,PORCH.pillar.z],timber);
    box(parts.pillars,`porch-support-foot-${side}`,[.45,.18,.48],[side*PORCH.pillar.x,.09,PORCH.pillar.z],stone);
    // Close the entrance passage sides; the front doorway remains unobstructed.
    box(parts.doors,`porch-side-wall-${side}`,[.14,2.98,1.65],[side*1.34,3.535,4.875],timber);
    if(surfaces) for(const z of [4.35,4.85,5.35]) {
      box(parts.ornaments,`porch-side-inset-${side}-${z}`,[.025,2.68,.44],[side*1.425,3.535,z],surfaces.verticalOrnament);
      box(parts.doors,`porch-inner-lining-${side}-${z}`,[.025,2.68,.44],[side*1.255,3.535,z],surfaces.bambooWeave);
    }
  }
  box(parts.doors,'porch-landing',[...PORCH.landing.size],[...PORCH.landing.center],timber);
  box(parts.doors,'porch-lintel',[2.6,.26,.3],[0,5.04,5.58],trim);
  const porchArch=new THREE.Shape();porchArch.moveTo(-.9,4.92);porchArch.lineTo(.9,4.92);porchArch.lineTo(.9,3.88);porchArch.bezierCurveTo(.75,4.02,.76,4.42,.48,4.58);porchArch.quadraticCurveTo(.22,4.74,0,4.74);porchArch.quadraticCurveTo(-.22,4.74,-.48,4.58);porchArch.bezierCurveTo(-.76,4.42,-.75,4.02,-.9,3.88);porchArch.closePath();
  const porchArchGeo=new THREE.ExtrudeGeometry(porchArch,{depth:.08,bevelEnabled:false,curveSegments:14});
  panelCapUV(porchArchGeo);
  const porchArchMesh=new THREE.Mesh(porchArchGeo,[red,timber]);porchArchMesh.position.z=5.59;porchArchMesh.castShadow=true;porchArchMesh.name='porch-arch';parts.doors.add(porchArchMesh);
  tube(parts.doors,'porch-arch-trim',[new THREE.Vector3(-.9,3.88,5.68),new THREE.Vector3(-.75,4.28,5.68),new THREE.Vector3(-.48,4.58,5.68),new THREE.Vector3(0,4.74,5.68),new THREE.Vector3(.48,4.58,5.68),new THREE.Vector3(.75,4.28,5.68),new THREE.Vector3(.9,3.88,5.68)],.025,trim);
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
  if(detailed) {
    const ornament=surfaces!.ornament;
    // Skirt (see SKIRT in layout.ts). Heights are floor-relative because parts.ornaments is
    // lifted. Profile: u runs from the bay centre (0) to a column (1), f from the tips (0) to
    // the crown (1); the trim tube follows the same edge.
    const trimR=.026,top=1.94,tip=SKIRT.tipY-FLOOR_LIFT,crown=FLOOR.centerY-FLOOR.thickness/2;
    for(const z of [-SKIRT.rowZ,SKIRT.rowZ]) for(const [a,b] of skirtBays(z>0)) {
      const cx=(a+b)/2,half=(b-a)/2,s=Math.sign(z),at=(u:number,f:number)=>[u*half,tip+f*(crown-tip)] as const;
      const arch=new THREE.Shape();arch.moveTo(-half,top);arch.lineTo(half,top);arch.lineTo(...at(1,0));
      arch.bezierCurveTo(...at(.828,.1125),...at(.929,.5875),...at(.606,.775));arch.quadraticCurveTo(...at(.303,1),...at(0,1));
      arch.quadraticCurveTo(...at(-.303,1),...at(-.606,.775));arch.bezierCurveTo(...at(-.929,.5875),...at(-.828,.1125),...at(-1,0));arch.closePath();
      const geo=new THREE.ExtrudeGeometry(arch,{depth:.08,bevelEnabled:false,curveSegments:12});panelCapUV(geo);
      const fascia=new THREE.Mesh(geo,[red,timber]);fascia.position.set(cx,0,z+.12*s);fascia.castShadow=true;fascia.receiveShadow=true;fascia.name=`arcade-fascia-${cx}-${z}`;parts.ornaments.add(fascia);
      box(parts.ornaments,`arcade-header-${cx}-${z}`,[2*half-.12,top-crown,.025],[cx,(top+crown)/2,z+.215*s],ornament);
      const pts=([[-1,0],[-.91,.3375],[-.606,.775],[0,1],[.606,.775],[.91,.3375],[1,0]] as const).map(([u,f])=>{const [x,y]=at(u,f);return new THREE.Vector3(cx+x,y,z+.23*s);});
      tube(parts.ornaments,`arcade-trim-${cx}-${z}`,pts,trimR,trim);
    }
    for(const z of [-3.99,3.99]) for(const x of COLUMN_X) {
      if(z>0 && x===0)continue;
      const dy=Math.abs(x)===10?.26:0;
      for(const offset of [-.45,.45])box(parts.ornaments,`lower-panel-${x}-${z}-${offset}`,[.86,.37,.035],[x+offset,2.22+dy*.5,z+.15*Math.sign(z)],ornament);
      box(parts.ornaments,`vertical-carving-${x}-${z}`,[.51,2.42-dy*.4,.035],[x-.62,3.73+dy*.5,z+.15*Math.sign(z)],surfaces!.verticalOrnament);
      for(let strip=-1;strip<=1;strip++)box(parts.ornaments,`top-carving-${x}-${z}-${strip}`,[.32,.91-dy*.35,.05],[x+.20+strip*.37,4.55+dy*.45,z+.15*Math.sign(z)],surfaces!.verticalOrnament);
      box(parts.ornaments,`fine-carving-${x}-${z}`,[.13,2.42-dy*.4,.035],[x+.85,3.73+dy*.5,z+.15*Math.sign(z)],surfaces!.verticalOrnament);
    }
    for(const x of [-11.24,11.24]) for(let j=0;j<8;j++)box(parts.ornaments,`end-panel-${x}-${j}`,[.04,3.3,.85],[x,3.75,-3.5+j],surfaces!.verticalOrnament);
    for(const side of [-1,1])box(parts.ornaments,`porch-carving-${side}`,[.38,2.9,.04],[side*1.08,3.55,5.73],surfaces!.verticalOrnament);
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.23,.42),createSignMaterial());sign.position.set(0,5.29,5.76);sign.name='pdikm-sign';parts.ornaments.add(sign);
  }
  for(const [id,group] of Object.entries(parts))if(id!=='doors')mergeStaticPart(group);
  mergeStaticPart(ceilingGroup);
  // Everything above the floor is modelled floor-relative and lifted here. The ceiling vault
  // is a child of parts.interior, so it is lifted with it.
  for(const id of ['roof','body','windows','ornaments','doors','interior'] as PartId[])parts[id].position.y=FLOOR_LIFT;
  return {root,parts,doorLeft,doorRight,ceilingGroup,furniture:interiorBuild.furniture,lampLights:interiorBuild.lampLights,lampMaterials:interiorBuild.lampMaterials,kolongLights,kolongLampMaterial};
}
