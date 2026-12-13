import * as THREE from 'three';
import { SITE } from '../model/layout';

/** Centre of the 66 × 66 m site; the sun's shadow frustum is centred on it. */
const SITE_CENTER = new THREE.Vector3(0, 5, (SITE.bounds.zMin + SITE.bounds.zMax) / 2);
/** Half size of the shadow frustum: the site plus the crowns of the tallest trees. */
const SHADOW_HALF = SITE.bounds.halfX + 12;
/** Distance of the sun and moon lights from the site centre. */
const LIGHT_DISTANCE = 90;
/** Radius of the visible sun and moon discs around the origin (beyond the fog start). */
const SKY_RADIUS = 237.5;

/** A deliberately accelerated solar demonstration, not a geographic ephemeris. */
export function createDaylight(scene: THREE.Scene) {
  const hemi = new THREE.HemisphereLight('#c3d9ee', '#5b4935', .55);
  const ambient = new THREE.AmbientLight('#e0d7c8', .08);
  const sun = new THREE.DirectionalLight('#fff0d0', 3.2);
  const moon = new THREE.DirectionalLight('#92b7ef', .18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-SHADOW_HALF,right:SHADOW_HALF,top:SHADOW_HALF,bottom:-SHADOW_HALF,near:1,far:2*LIGHT_DISTANCE});
  sun.shadow.normalBias=.025; sun.shadow.bias=-.00015;
  sun.target.position.copy(SITE_CENTER); moon.target.position.copy(SITE_CENTER);
  scene.add(hemi,ambient,sun,moon,sun.target,moon.target);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(2.2,24,16),new THREE.MeshBasicMaterial({color:'#ffe4a0',fog:false,toneMapped:false}));
  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(1.65,24,16),new THREE.MeshBasicMaterial({color:'#d7e5ff',fog:false,toneMapped:false}));
  sunDisc.name='visible-sun';moonDisc.name='visible-moon';scene.add(sunDisc,moonDisc);
  const day=new THREE.Color('#aec8d6'), dusk=new THREE.Color('#b27665'), dark=new THREE.Color('#101a31');
  const warm=new THREE.Color('#ffc084'), noon=new THREE.Color('#fff0d0');
  let hour=10, running=false;
  const sky = new THREE.Color();
  function update(dt:number) {
    if(running) hour=(hour+dt/10)%24; // full cycle in four minutes
    const angle=(hour-6)/24*Math.PI*2;
    const elevation=Math.sin(angle);
    // The angled east-west path lights the front timber in the afternoon.
    // At ten the visible disc still sits beyond the roof in the front view.
    const horizon = Math.cos(angle);
    const direction=new THREE.Vector3(-horizon*.5,elevation*.24,-horizon*1.6).normalize();
    // Sky objects orbit outside the reconstructed building and retain a visual orbit radius.
    sun.position.copy(direction).multiplyScalar(LIGHT_DISTANCE).add(SITE_CENTER);
    const moonDirection=direction.clone().negate();
    moon.position.copy(moonDirection).multiplyScalar(LIGHT_DISTANCE).add(SITE_CENTER);
    sunDisc.position.copy(direction).multiplyScalar(SKY_RADIUS);moonDisc.position.copy(moonDirection).multiplyScalar(SKY_RADIUS);
    sunDisc.visible=elevation>-.03;moonDisc.visible=elevation<.03;
    const daylight=THREE.MathUtils.smoothstep(elevation,-.06,.28);
    sun.intensity=3.2*Math.max(0,elevation)**.4;
    sun.color.copy(warm).lerp(noon,Math.max(0,elevation));
    moon.intensity=.65*(1-daylight);
    hemi.intensity=THREE.MathUtils.lerp(.35,1.45,daylight);
    ambient.intensity=THREE.MathUtils.lerp(.1,.18,daylight);
    sky.copy(dark).lerp(dusk,THREE.MathUtils.smoothstep(elevation,-.2,0));
    sky.lerp(day,THREE.MathUtils.smoothstep(elevation,0,.35));
    (scene.background as THREE.Color).copy(sky);(scene.fog as THREE.Fog).color.copy(sky);
    return 1-daylight;
  }
  update(0);
  return {sun,moon,hemi,ambient,update,setHour:(h:number)=>{hour=((h%24)+24)%24;},setRunning:(v:boolean)=>{running=v;},snapshot:()=>({hour,running,sunDiscPosition:sunDisc.position.toArray(),moonDiscPosition:moonDisc.position.toArray(),sunPosition:sun.position.toArray(),moonVisible:moonDisc.visible,sunVisible:sunDisc.visible})};
}
