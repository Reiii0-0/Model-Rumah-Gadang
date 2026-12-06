// Check the physical openings on the built model and draw its floor plan from the same dimensions.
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
  assert.equal(2*L.WALL.endX*L.MODEL_SCALE_XZ,56,'badan utama mengikuti panjang denah 56 m');
  assert.ok(Math.abs(2*L.WALL.z*L.MODEL_SCALE_XZ-12.7)<1e-8,'badan utama mengikuti lebar denah 12,7 m');
  assert.ok(Math.abs(L.ROOFS[0].peak*L.MODEL_SCALE_Y-56/L.PHOTO_SPAN_TO_PEAK_RATIO)<1e-8,'tinggi mengikuti rasio bentang/tinggi dari foto');
  const hits=(pos,dir,far)=>new Raycaster(L.scaleToWorldInPlace(new Vector3(...pos)),new Vector3(...dir),0,far*L.MODEL_SCALE_XZ).intersectObject(root,true);
  assert.equal(shutters.openings.length,37);
  assert.equal(L.supports.length,48);
  assert.equal(new Set(L.supports.map(p=>[p.x,p.z].join(','))).size,48);
  for (const sign of [-1,1]) for(const side of [-1,1]) {
    const row=L.supports.filter(p=>Math.sign(p.x)===sign && Math.sign(p.z)===side && p.rise>0)
      .sort((a,b)=>Math.abs(a.x)-Math.abs(b.x));
    assert.deepEqual(row.map(p=>p.rise),[.40,.66,.92]);
  }
  for(const [i,r] of L.ROOFS.entries()) {
    assert.ok(Math.abs(r.half/L.ROOFS[0].half-[1,36/56,20/56][i])<1e-8);
    assert.ok(Math.abs(r.tip+.8+L.FLOOR_LIFT-r.peak)<1e-8);
  }
  function windowRay(o, offset, height, far=.62) {
    const nx=Math.sin(o.yaw), nz=Math.cos(o.yaw);
    return hits([o.x+.45*nx+offset*nz,L.FLOOR_LIFT+o.y+height,o.z+.45*nz-offset*nx],[-nx,0,-nz],far);
  }
  for(const o of shutters.openings) {
    for(const offset of [-.14,.14]) assert.equal(windowRay(o,offset,0,.47).length,0,JSON.stringify({o,offset,hits:windowRay(o,offset,0,.47).map(h=>[h.object.name,h.distance])}));
    for(const dy of [-1,1]) assert.ok(windowRay(o,0,dy*(L.WINDOW.height/2+.035)).length,'ambang dan kepala kusen');
    for(const dx of [-1,1]) assert.ok(windowRay(o,dx*(L.WINDOW.width/2+.035),0).length,'kedua tiang kusen');
  }
  // The end wall meets the last half-bay at a right angle. Check both pairs of leaves
  // throughout the sweep, where testing just the open aperture can miss a clash.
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
  const label=(x,z,caption)=>zones.push(`<text x="${x}" y="${z}" fill="#34281e" font-family="sans-serif" font-size=".38" text-anchor="middle">${caption}</text>`);
  rect(-L.WING_EDGE,-L.FLOOR.depth/2,2*L.WING_EDGE,L.FLOOR.depth,'#f1e5d2','#443426');
  const edge=L.ANJUANG.floor.x-L.ANJUANG.floor.width/2;
  for (const sign of [-1,1]) {
    const wing=L.frontBays.filter(b=>Math.sign(b.x)===sign);
    assert.equal(wing.length,7);
    assert.ok(Math.abs(Math.abs(wing[4].x)-wing[4].width/2-edge)<1e-7);
    rect(sign*L.ANJUANG.floor.x-L.ANJUANG.floor.width/2,-L.ANJUANG.wallZ,L.ANJUANG.floor.width,2*L.ANJUANG.wallZ,'#d4af80');
    const {step,rail}=L.ANJUANG;
    rect(sign*step.x-step.size[0]/2,-step.size[2]/2,step.size[0],step.size[2],'#ac774a');
    for(const [start,end] of rail.spans) rect(sign*rail.x-.045,start,.09,end-start,'#583c2a');
    for(const z of L.END_WINDOWS.centers) {
      rect(sign*L.WALL.endX-.09,z-L.END_WINDOWS.width/2,.18,L.END_WINDOWS.width,'#568389');
    }
    for (const bay of wing) {
      const boards=L.frontBoards(bay);
      assert.deepEqual(boards.map(b=>b.field),['ambang','lis','kepala','papan','papan']);
      for(let i=0;i<boards.length;i++) for(const b of boards.slice(i+1)) {
        const a=boards[i];
        const overlapX=(a.width+b.width)/2-Math.abs(a.x-b.x);
        const overlapY=(a.height+b.height)/2-Math.abs(a.y-b.y);
        assert.ok(overlapX<1e-6 || overlapY<1e-6,'bidang ukiran saling menimpa');
      }
      for(const side of [-1,1]) {
        rect(bay.x-L.WINDOW.width/2,side*bay.wallZ-.08,L.WINDOW.width,.16,'#568389');
        for(const y of [2.05+L.apronLift(bay.x),5.33+bay.rise])
          assert.ok(hits([bay.x,y+L.FLOOR_LIFT,side*(bay.wallZ+.40)],[0,0,-side],.65).length,'sambungan papan bawah/atas');
      }
    }
  }
  for(const o of shutters.openings) {
    const side=Math.round(Math.cos(o.yaw));
    if(!side && Math.abs(o.x)<L.WALL.endX-.3)
      rect(o.x-.08,o.z-L.WINDOW.width/2,.16,L.WINDOW.width,'#568389');
    if(o.x===0 && side===-1) rect(-L.WINDOW.width/2,-L.WALL.z-.08,L.WINDOW.width,.16,'#568389');
  }
  for(const item of furniture) {
    const {min,max}=item.box;
    rect(min.x,min.z,max.x-min.x,max.z-min.z,'#a68f79');
  }
  for(const {x,z} of L.supports)
    rect(x-.14,z-.14,.28,.28,'#423730');
  for(const sign of [-1,1]) label(sign*9.25,.18,'Anjuang');
  label(0,-1,'Aula');
  const landing=L.PORCH.landing;
  rect(-landing.size[0]/2,landing.center[2]-landing.size[2]/2,landing.size[0],landing.size[2],'#d8bd9a','#443426');
  for(const x of [-L.DOOR.hingeX,L.DOOR.hingeX])
    rect(x-.035,L.DOOR.hingeZ,.07,L.DOOR.leaf[0],'#583c2a');
  for(let i=0;i<L.STAIRS.steps;i++) rect(-L.STAIRS.width/2,L.stepCenterZ(i)-L.STAIRS.pitch/2,L.STAIRS.width,L.STAIRS.pitch,'#ede0cf','#826951');
  zones.push('<path d="M0 8.6 V1.3" stroke="#963a2c" fill="none" stroke-width=".09" stroke-dasharray=".18 .12"/><path d="M-.17 1.5 0 1.15 .17 1.5" fill="none" stroke="#963a2c" stroke-width=".09"/>');
  label(0,10.9,'Tangga masuk');
  label(0,-6.72,'Lantai pamer utama · badan model ±56 × 12,7 m');
  label(0,12,'Biru: jendela   ·   Cokelat: perabot   ·   Garis merah: akses');
  await mkdir('docs',{recursive:true});
  await writeFile('docs/denah-model.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -18 64 58" width="960" height="870" role="img"><title>Lantai pamer utama PDIKM dan jalur masuk, ukuran rekonstruksi</title><rect x="-32" y="-18" width="64" height="58" fill="#fcf8f1"/><g transform="scale(${L.MODEL_SCALE_XZ})">${zones.join('\n')}</g></svg>\n`);
  console.log('PASS: 48 tiang, 37 bukaan, 74 daun, panel dan sambungan fasad, dua transisi anjuang. Denah model tersimpan.');
} finally {await server.close();}
