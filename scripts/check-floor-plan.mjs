// Check the physical openings on the built model and draw its floor plan from the same dimensions.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {Raycaster,Vector3} from 'three';
import {createServer} from 'vite';

const noop=new Proxy(()=>{}, {get:(_,key)=>key===Symbol.toPrimitive?()=>0:noop,apply:()=>noop});
globalThis.document={createElement:()=>({getContext:()=>noop,style:{}})};
const server=await createServer({logLevel:'error',server:{middlewareMode:true,hmr:false},appType:'custom'});
try {
  const L=await server.ssrLoadModule('/src/model/layout.ts');
  const {buildHouse}=await server.ssrLoadModule('/src/model/house.ts');
  const {root,furniture}=buildHouse();
  root.updateMatrixWorld(true);
  const hits=(pos,dir,far)=>new Raycaster(new Vector3(...pos),new Vector3(...dir),0,far).intersectObject(root,true);
  const y=L.FLOOR_LIFT+3.8;
  const zones=[];
  const rect=(x,z,w,h,fill,stroke='none')=>zones.push(`<rect x="${x}" y="${z}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width=".05"/>`);
  const label=(x,z,caption)=>zones.push(`<text x="${x}" y="${z}" fill="#34281e" font-family="sans-serif" font-size=".38" text-anchor="middle">${caption}</text>`);
  rect(-L.FLOOR.length/2,-L.FLOOR.depth/2,L.FLOOR.length,L.FLOOR.depth,'#f1e5d2','#443426');
  const edge=L.ANJUANG.floor.x-L.ANJUANG.floor.width/2;
  for (const sign of [-1,1]) {
    const wing=L.frontBays.filter(b=>Math.sign(b.x)===sign);
    assert.equal(wing.length,7);
    assert.ok(Math.abs(Math.abs(wing[4].x)-wing[4].width/2-edge)<1e-7);
    rect(sign*L.ANJUANG.floor.x-L.ANJUANG.floor.width/2,-L.HALL_FLOOR.depth/2,L.ANJUANG.floor.width,L.HALL_FLOOR.depth,'#d4af80');
    const {step,rail}=L.ANJUANG;
    rect(sign*step.x-step.size[0]/2,-step.size[2]/2,step.size[0],step.size[2],'#ac774a');
    for(const [start,end] of rail.spans) rect(sign*rail.x-.045,start,.09,end-start,'#583c2a');
    for(const z of L.END_WINDOWS.centers) {
      assert.equal(hits([sign*11.65,y,z+.22],[-sign,0,0],.88).length,0);
      assert.ok(hits([sign*11.65,y,z],[-sign,0,0],.88).length);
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
      rect(bay.x-bay.width*.265,3.92,bay.width*.53,.16,'#568389');
    }
  }
  for(const item of furniture) {
    const {min,max}=item.box;
    rect(min.x,min.z,max.x-min.x,max.z-min.z,'#a68f79');
  }
  for(const x of L.COLUMN_X) for(const z of L.COLUMN_Z) if(L.hasColumn(x,z))
    rect(x-.14,z-.14,.28,.28,'#423730');
  for(const sign of [-1,1]) label(sign*9.7,-1,'Anjuang');
  label(0,-1,'Aula');
  const landing=L.PORCH.landing;
  rect(-landing.size[0]/2,landing.center[2]-landing.size[2]/2,landing.size[0],landing.size[2],'#d8bd9a','#443426');
  for(const x of [-L.DOOR.hingeX,L.DOOR.hingeX])
    rect(x-.035,L.DOOR.hingeZ,.07,L.DOOR.leaf[0],'#583c2a');
  for(let i=0;i<L.STAIRS.steps;i++) rect(-L.STAIRS.width/2,L.stepCenterZ(i)-L.STAIRS.pitch/2,L.STAIRS.width,L.STAIRS.pitch,'#ede0cf','#826951');
  zones.push('<path d="M0 10.1 V1.3" stroke="#963a2c" fill="none" stroke-width=".09" stroke-dasharray=".18 .12"/><path d="M-.17 1.5 0 1.15 .17 1.5" fill="none" stroke="#963a2c" stroke-width=".09"/>');
  label(0,10.9,'Tangga masuk');
  label(0,-4.7,'Lantai pamer utama · badan model ±22,4 × 8 m');
  label(0,12,'Biru: jendela depan dan ujung   ·   Cokelat: perabot   ·   Garis merah: akses');
  await mkdir('docs',{recursive:true});
  await writeFile('docs/denah-model.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -5.5 24 18.2" width="960" height="728" role="img"><title>Lantai pamer utama PDIKM dan jalur masuk, ukuran rekonstruksi</title><rect x="-12" y="-5.5" width="24" height="18.2" fill="#fcf8f1"/>${zones.join('\n')}</svg>\n`);
  console.log('PASS: empat bukaan ujung, dua transisi anjuang dan bidang papan 14 jendela depan. Denah model tersimpan.');
} finally {await server.close();}
