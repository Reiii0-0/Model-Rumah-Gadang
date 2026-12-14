// Check the garden layout in metres: the entry path chain, the side paths, the rangkiang
// and every plant, bollard and lamp post against the paving, the house and the rangkiang.
//
//   node scripts/check-site.mjs
import assert from 'node:assert/strict';
import {Matrix4,Object3D,Scene,Vector3} from 'three';
import {createServer} from 'vite';

const noop=new Proxy(()=>{}, {get:(_,key)=>key===Symbol.toPrimitive?()=>0:noop,apply:()=>noop});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>noop,style:{}})};
const server=await createServer({logLevel:'error',server:{middlewareMode:true,hmr:false},appType:'custom'});
try {
  const L=await server.ssrLoadModule('/src/model/layout.ts');
  const {buildGarden}=await server.ssrLoadModule('/src/scene/garden.ts');
  const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-9,`${msg}: ${a} ≠ ${b}`);

  // 1. Stair → apron → plaza → main path, without gaps or overlaps.
  const stairFoot=L.STAIRS.firstZ+L.STAIRS.depth/2, stairTop=L.STAIRS.topZ-L.STAIRS.depth/2;
  assert.ok(L.STAIR_APRON.zMin<=stairTop && stairFoot<=L.STAIR_APRON.zMax,'tangga berdiri di atas apron');
  assert.ok(L.STAIR_APRON.halfWidth>=L.STAIRS.width/2,'apron selebar tangga');
  near(L.STAIR_APRON.zMin,L.KOLONG_PAD.halfZ,'apron menyambung pelataran kolong');
  near(L.STAIR_APRON.zMax,L.PLAZA.zMin,'apron menyambung plaza');
  near(L.MAIN_PATH.zMin,L.PLAZA.zMax,'jalan utama menyambung plaza');
  near(L.SIDE_PATH.zMax,L.MAIN_PATH.zMax,'jalan samping sejajar ujung jalan utama');
  near(L.CROSS_PATH.xMin,L.PLAZA.halfX,'jalan melintang mulai di tepi plaza');
  near(L.CROSS_PATH.z-L.CROSS_PATH.halfWidth,L.PLAZA.zMin,'tepi belakang jalan melintang segaris sisi plaza di depan tangga');
  near(L.CROSS_PATH.xMax,L.SIDE_PATH.x-L.SIDE_PATH.halfWidth,'jalan melintang sampai tepi dalam jalan samping');
  near(L.SIDE_PATH.zMin,L.BACK_PATH.z+L.BACK_PATH.halfWidth,'jalan samping mulai di tepi depan jalan belakang');
  // No two paving slabs overlap: junctions only touch along an edge.
  for(let i=0;i<L.SITE_PAVING.length;i++) for(const b of L.SITE_PAVING.slice(i+1)) {
    const a=L.SITE_PAVING[i];
    const ox=Math.min(a.x[1],b.x[1])-Math.max(a.x[0],b.x[0]), oz=Math.min(a.z[1],b.z[1])-Math.max(a.z[0],b.z[0]);
    assert.ok(ox<=1e-9 || oz<=1e-9,`${a.name} menimpa ${b.name} (${ox.toFixed(2)} x ${oz.toFixed(2)} m)`);
  }

  const paving=L.SITE_PAVING.filter(p=>p.name!=='kolong-stone-terrace');
  const inBox=(x,z,b,margin=0)=>x>b.x[0]-margin && x<b.x[1]+margin && z>b.z[0]-margin && z<b.z[1]+margin;
  const onPaving=(x,z,margin=0)=>paving.find(p=>inBox(x,z,p,margin))?.name;

  // 2. Rangkiang: roof and pad footprints stay off every path and inside the side paths.
  const S=L.RANGKIANG_SCALE;
  const rkBoxes=L.RANGKIANG.positionsX.map(x=>{
    const hx=Math.max(L.RANGKIANG.roof.halfX,L.RANGKIANG.pad.width/2)*S, hz=Math.max(L.RANGKIANG.roof.halfZ,L.RANGKIANG.pad.depth/2)*S;
    return {x:[x-hx,x+hx],z:[L.RANGKIANG.z-hz,L.RANGKIANG.z+hz]};
  });
  const overlaps=(a,b)=>a.x[0]<b.x[1] && b.x[0]<a.x[1] && a.z[0]<b.z[1] && b.z[0]<a.z[1];
  for(const [i,b] of rkBoxes.entries()) {
    for(const p of L.SITE_PAVING) assert.ok(!overlaps(b,p),`rangkiang ${i+1} menimpa ${p.name}`);
    assert.ok(Math.abs(b.x[0])<L.SIDE_PATH.x && Math.abs(b.x[1])<L.SIDE_PATH.x,`rangkiang ${i+1} di dalam jalan samping`);
    assert.ok(b.z[0]>L.CROSS_PATH.z+L.CROSS_PATH.halfWidth,`rangkiang ${i+1} di depan jalan melintang`);
  }

  // 3. Every garden object near the ground: off the paving, the house and the rangkiang.
  const scene=new Scene(), root=new Object3D();
  scene.add(root);
  buildGarden(root,scene);
  root.updateMatrixWorld(true);
  const house=[
    {x:[-L.HALL_HALF,L.HALL_HALF],z:[-L.HALF_DEPTH,L.HALF_DEPTH]},
    {x:[-L.WING_END,L.WING_END],z:[-L.WING_HALF_DEPTH,L.WING_HALF_DEPTH]},
    {x:[-L.PORCH.halfWidth,L.PORCH.halfWidth],z:[L.PORCH.zMin,L.PORCH.zMax]},
  ];
  const points=[];
  const m=new Matrix4(), p=new Vector3();
  root.traverse(o=>{
    if(o.isInstancedMesh) {
      for(let i=0;i<o.count;i++) {
        o.getMatrixAt(i,m); p.setFromMatrixPosition(m.premultiply(o.matrixWorld));
        // Tree crowns hang over paths overhead; only ground plants are checked.
        if(p.y<1.6) points.push({name:`${o.name}[${i}]`,x:p.x,z:p.z});
      }
    } else if(/^(ornamental-tree|cemara-trunk|back-tree-trunk|pucuk-stem|garden-bollard|front-lamp|side-lamp)/.test(o.name)) {
      p.setFromMatrixPosition(o.matrixWorld);
      points.push({name:o.name,x:p.x,z:p.z});
    }
  });
  assert.ok(points.length>500,`objek taman terkumpul: ${points.length}`);
  const problems=[];
  for(const q of points) {
    const path=onPaving(q.x,q.z);
    if(path) problems.push(`${q.name} di atas ${path} (${q.x.toFixed(2)}, ${q.z.toFixed(2)})`);
    if(house.some(b=>inBox(q.x,q.z,b,.3))) problems.push(`${q.name} menembus rumah`);
    if(rkBoxes.some(b=>inBox(q.x,q.z,b))) problems.push(`${q.name} menembus rangkiang`);
    if(Math.abs(q.x)>L.SITE.bounds.halfX || q.z<L.SITE.bounds.zMin || q.z>L.SITE.bounds.zMax) problems.push(`${q.name} di luar site`);
  }
  assert.deepEqual(problems.slice(0,20),[],`${problems.length} objek bermasalah`);
  console.log(`PASS: rantai tangga–apron–plaza–jalan utama, jalan melintang segaris sisi plaza, perkerasan tanpa tumpang tindih, jalan samping sejajar ujung jalan utama, 4 rangkiang di luar jalan, ${points.length} objek taman bebas dari jalan, rumah, dan rangkiang.`);
} finally {await server.close();}
