import { BoxGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WINDOW } from './layout';

export interface WindowOpening { x: number; y: number; z: number; yaw: number }

const fullSwing = 78 * Math.PI / 180;
const leafWidth = WINDOW.width / 2;

/** One reusable timber leaf, with a recessed panel bounded by rails and stiles on both faces. */
function leafGeometry() {
  const pieces: BoxGeometry[] = [];
  function board(w: number, h: number, d: number, x: number, y: number, color: string) {
    const g = new BoxGeometry(w,h,d).translate(x,y,0);
    const tint = new Color(color);
    const colors = Array.from({length:g.attributes.position.count}, () => tint.toArray()).flat();
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    pieces.push(g);
  }
  const rail=.045, h=WINDOW.height;
  for(const side of [-1,1]) {
    board(rail,h,.052,side*(leafWidth-rail)/2,0,'#54392b');
    board(leafWidth-2*rail,rail,.052,0,side*(h-rail)/2,'#54392b');
  }
  board(leafWidth-2*rail,h-2*rail,.031,0,0,'#764c37');
  board(leafWidth-2*rail,.046,.054,0,0,'#493125');
  const merged=mergeGeometries(pieces);
  pieces.forEach(g=>g.dispose());
  return merged;
}

export function createShutters(openings: WindowOpening[]) {
  const mesh = new InstancedMesh(leafGeometry(),new MeshStandardMaterial({vertexColors:true,roughness:.84}),openings.length*2);
  mesh.name='hinged-window-leaves';
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  const states=openings.map(()=>({open:true,angle:fullSwing}));
  const frame=new Object3D(), pivot=new Object3D(), leaf=new Object3D();
  frame.add(pivot); pivot.add(leaf);
  // Offset the hinge pin to the outer face. At small angles the two thick meeting
  // stiles can otherwise overlap even though their centre lines separate.
  pivot.position.z=.028;
  leaf.position.z=-.028;
  function pose(i:number) {
    const o=openings[i];
    frame.position.set(o.x,o.y,o.z); frame.rotation.y=o.yaw;
    for(const [j,side] of [-1,1].entries()) {
      pivot.position.x=side*leafWidth;
      pivot.rotation.y=-side*states[i].angle;
      leaf.position.x=-side*leafWidth/2;
      frame.updateMatrixWorld(true);
      mesh.setMatrixAt(2*i+j,leaf.matrixWorld);
    }
  }
  openings.forEach((_,i)=>pose(i));
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius += WINDOW.width; // encloses the whole swing, even after picking an individual leaf
  mesh.instanceMatrix.needsUpdate=true;
  return {
    mesh, states, openings,
    center(i:number) { const o=openings[i]; return new Vector3(o.x,o.y,o.z); },
    toggle(i?:number) {
      if(i !== undefined) states[i].open=!states[i].open;
      else {const open=!states.every(s=>s.open); states.forEach(s=>{s.open=open;});}
    },
    update(dt:number, instant:boolean) {
      for(const [i,s] of states.entries()) {
        const target=s.open?fullSwing:0;
        if(s.angle===target) continue;
        s.angle += (target-s.angle)*(instant ? 1 : 1-Math.exp(-9*dt));
        if(Math.abs(s.angle-target)<.001) s.angle=target;
        pose(i);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  };
}
