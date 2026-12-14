// Check the physical openings on the built model and draw its floor plan from the same dimensions.
// All model dimensions are in metres (src/model/layout.ts).
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {Matrix4,Raycaster,Vector3} from 'three';
import {OBB} from 'three/addons/math/OBB.js';
import {createServer} from 'vite';

const noop=new Proxy(()=>{}, {get:(_,key)=>key===Symbol.toPrimitive?()=>0:noop,apply:()=>noop});
globalThis.document={createElement:()=>({getContext:()=>noop,style:{}})};
const server=await createServer({logLevel:'error',server:{middlewareMode:true,hmr:false},appType:'custom'});
try {
  const L=await server.ssrLoadModule('/src/model/layout.ts');
  const {buildHouse}=await server.ssrLoadModule('/src/model/house.ts');
  const {root,furniture,shutters}=buildHouse();
  root.updateMatrixWorld(true);
  const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-8,`${msg}: ${a} ≠ ${b}`);
  near(2*L.WALL.endX,42,'badan 14 ruang × 3 m');
  near(2*L.WALL.z,9,'badan utama tiga lanjar × 3 m');
  near(L.ROOFS[0].peak-L.GROUND_Y,2*L.WALL.endX/L.ROOF_RATIO,'puncak atap = panjang / ROOF_RATIO');
  near(L.FLOOR_TOP-L.GROUND_Y,2.3,'lantai 2,3 m di atas tanah');
  const hits=(pos,dir,far)=>new Raycaster(new Vector3(...pos),new Vector3(...dir),0,far).intersectObject(root,true);
  assert.equal(L.supports.length,48);
  assert.equal(new Set(L.supports.map(p=>[p.x,p.z].join(','))).size,48);
  const openings=shutters.openings.length;
  function windowRay(o, offset, height, far=.5) {
    const nx=Math.sin(o.yaw), nz=Math.cos(o.yaw);
    return hits([o.x+.35*nx+offset*nz,o.y+height,o.z+.35*nz-offset*nx],[-nx,0,-nz],far);
  }
  for(const o of shutters.openings) {
    for(const offset of [-.14,.14]) assert.equal(windowRay(o,offset,0,.38).length,0,JSON.stringify({o,offset,hits:windowRay(o,offset,0,.38).map(h=>[h.object.name,h.distance])}));
    for(const dy of [-1,1]) assert.ok(windowRay(o,0,dy*(L.WINDOW.height/2+.035)).length,'ambang dan kepala kusen');
    for(const dx of [-1,1]) assert.ok(windowRay(o,dx*(L.WINDOW.width/2+.035),0).length,'kedua tiang kusen');
  }
  // Check both pairs of leaves throughout the sweep, where testing just the open aperture
  // can miss a clash.
  shutters.toggle();
  shutters.mesh.geometry.computeBoundingBox();
  const leafBounds=new OBB().fromBox3(shutters.mesh.geometry.boundingBox);
  leafBounds.halfSize.addScalar(-.001); // closed leaves intentionally share a meeting edge
  for(let sample=0;sample<28;sample++) {
    shutters.update(1/90,false);
    const boxes=Array.from({length:shutters.mesh.count},(_,i)=>{
      const matrix=new Matrix4();
      shutters.mesh.getMatrixAt(i,matrix);
      return leafBounds.clone().applyMatrix4(matrix);
    });
    for(let i=0;i<boxes.length;i++) for(let j=i+1;j<boxes.length;j++)
      assert.ok(!boxes[i].intersectsOBB(boxes[j]),`daun ${i} dan ${j} bersinggungan saat ayunan`);
  }
  shutters.update(1,true);
  for(const o of shutters.openings)
    for(const dx of [-.15,.15]) assert.equal(windowRay(o,dx,0)[0]?.object,shutters.mesh,'daun menutup kedua sisi bukaan');
  shutters.toggle(); shutters.update(1,true);

  const zones=[];
  const rect=(x,z,w,h,fill,stroke='none')=>zones.push(`<rect x="${x}" y="${z}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width=".05"/>`);
  const label=(x,z,caption,size=.5)=>zones.push(`<text x="${x}" y="${z}" fill="#34281e" font-family="sans-serif" font-size="${size}" text-anchor="middle">${caption}</text>`);
  rect(-L.HALL_HALF,-L.WALL.z,2*L.HALL_HALF,2*L.WALL.z,'#f1e5d2','#443426');
  for (const sign of [-1,1]) {
    const x0=sign>0?L.HALL_HALF:-L.WALL.endX;
    rect(x0,-L.WALL.wingZ,L.WALL.endX-L.HALL_HALF,2*L.WALL.wingZ,'#d4af80','#443426');
    for(let i=0;i<L.ANJUANG.steps.count;i++) {
      const [a,b]=L.anjuangStepX(i);
      rect(sign>0?a:-b,-L.ANJUANG.steps.halfWidth,b-a,2*L.ANJUANG.steps.halfWidth,'#ac774a');
    }
    for(const [start,end] of L.anjuangRailSpans()) rect(sign*L.ANJUANG.rail.x-.045,start,.09,end-start,'#583c2a');
    for(const z of L.END_WINDOWS.centers)
      rect(sign*L.WALL.endX-.09,z-L.END_WINDOWS.width/2,.18,L.END_WINDOWS.width,'#568389');
    for (const bay of L.frontBays.filter(b=>Math.sign(b.x)===sign)) {
      const boards=L.frontBoards(bay);
      for(let i=0;i<boards.length;i++) for(const b of boards.slice(i+1)) {
        const a=boards[i];
        const overlapX=(a.width+b.width)/2-Math.abs(a.x-b.x);
        const overlapY=(a.height+b.height)/2-Math.abs(a.y-b.y);
        assert.ok(overlapX<1e-6 || overlapY<1e-6,'bidang ukiran saling menimpa');
      }
    }
  }
  for(const o of shutters.openings) {
    const along=Math.abs(Math.cos(o.yaw))>.5;
    if(along) rect(o.x-L.WINDOW.width/2,o.z-.08,L.WINDOW.width,.16,'#568389');
    else if(Math.abs(o.x)<L.WALL.endX-.3) rect(o.x-.08,o.z-L.WINDOW.width/2,.16,L.WINDOW.width,'#568389');
  }
  for(const item of furniture) {
    const {min,max}=item.box;
    rect(min.x,min.z,max.x-min.x,max.z-min.z,'#a68f79');
  }
  for(const {x,z} of L.supports)
    rect(x-L.COLUMN.size/2,z-L.COLUMN.size/2,L.COLUMN.size,L.COLUMN.size,'#423730');
  for(const sign of [-1,1]) label(sign*(L.HALL_HALF+L.WALL.endX)/2,.18,'Anjuang');
  label(0,-1.8,'Main hall');
  rect(-L.PORCH.halfWidth,L.PORCH.zMin,2*L.PORCH.halfWidth,L.PORCH.zMax-L.PORCH.zMin,'#d8bd9a','#443426');
  for(const x of [-1,1]) rect(x*L.PORCH.post.x-L.PORCH.post.size/2,L.PORCH.post.z-L.PORCH.post.size/2,L.PORCH.post.size,L.PORCH.post.size,'#423730');
  for(const x of [-L.DOOR.hingeX,L.DOOR.hingeX])
    rect(x-.035,L.DOOR.hingeZ-L.DOOR.leaf[0],.07,L.DOOR.leaf[0],'#583c2a');
  for(let i=0;i<L.STAIRS.steps;i++) rect(-L.STAIRS.width/2,L.stepCenterZ(i)-L.STAIRS.pitch/2,L.STAIRS.width,L.STAIRS.pitch,'#ede0cf','#826951');
  const stairEnd=L.STAIRS.firstZ+L.STAIRS.depth/2;
  zones.push(`<path d="M0 ${stairEnd+.4} V${L.WALL.z-1.2}" stroke="#963a2c" fill="none" stroke-width=".09" stroke-dasharray=".18 .12"/><path d="M-.17 ${L.WALL.z-1} 0 ${L.WALL.z-1.35} .17 ${L.WALL.z-1}" fill="none" stroke="#963a2c" stroke-width=".09"/>`);
  label(0,stairEnd+1,'Entrance stairs');
  label(0,-L.WALL.z-1,`Main gallery · footprint ${2*L.WALL.endX} × ${2*L.WALL.z} m, grid ${L.GRID} m`);
  label(0,stairEnd+2,'Blue: windows   ·   Brown: furniture   ·   Red line: entrance route',.45);
  const pad=2, minX=-L.WALL.endX-pad, minZ=-L.WALL.z-2.5, w=2*(L.WALL.endX+pad), h=stairEnd+3-minZ;
  await mkdir('docs',{recursive:true});
  await writeFile('docs/model-floor-plan.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minZ} ${w} ${h}" width="${Math.round(w*22)}" height="${Math.round(h*22)}" role="img"><title>PDIKM main gallery and entrance route (approximate dimensions)</title><rect x="${minX}" y="${minZ}" width="${w}" height="${h}" fill="#fcf8f1"/>${zones.join('\n')}</svg>\n`);
  console.log(`PASS: 48 tiang, ${openings} bukaan, ${2*openings} daun, panel fasad, anjuang dan jalur masuk. Denah model tersimpan.`);
} finally {await server.close();}
