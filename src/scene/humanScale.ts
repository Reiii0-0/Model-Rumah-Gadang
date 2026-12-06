import * as THREE from 'three';
import { PLAYER_HEIGHT } from '../walk/collision';
/** Neutral measuring mannequin, not an inferred museum exhibit or traditional outfit. */
export function createHumanScale() {
  const root=new THREE.Group();root.name='human-height-reference';root.position.set(4.2,.07,9);
  const material=new THREE.MeshStandardMaterial({color:'#375e69',roughness:.9});
  const add=(g:THREE.BufferGeometry,x:number,y:number,z=0)=>{const m=new THREE.Mesh(g,material);m.position.set(x,y,z);m.castShadow=true;root.add(m);return m;};
  add(new THREE.SphereGeometry(.11,16,12),0,PLAYER_HEIGHT-.11);
  add(new THREE.CylinderGeometry(.19,.14,.63,12),0,1.18);
  for(const sign of [-1,1]) {
    add(new THREE.CylinderGeometry(.07,.055,.83,10),sign*.10,.45);
    const arm=add(new THREE.CylinderGeometry(.052,.043,.65,10),sign*.25,1.13);arm.rotation.z=sign*.08;
    add(new THREE.BoxGeometry(.13,.07,.25),sign*.10,.035,.045);
  }
  const points=[new THREE.Vector3(.5,0,0),new THREE.Vector3(.5,PLAYER_HEIGHT,0),new THREE.Vector3(.38,PLAYER_HEIGHT,0),new THREE.Vector3(.62,PLAYER_HEIGHT,0)];
  root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#894331'})));
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const ctx=canvas.getContext('2d')!;ctx.fillStyle='#f7f2e6';ctx.fillRect(0,0,512,96);ctx.fillStyle='#302b27';ctx.textAlign='center';ctx.font='bold 34px sans-serif';ctx.fillText('ACUAN MANUSIA · 175 cm',256,60);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const label=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:true}));label.position.set(0,2.05,0);label.scale.set(1.7,.32,1);root.add(label);
  root.visible=false;return root;
}
