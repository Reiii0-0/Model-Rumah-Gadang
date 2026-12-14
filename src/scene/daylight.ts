import * as THREE from 'three';
import { SITE } from '../model/layout';

/** Centre of the 66 × 66 m site; the sun's shadow frustum is centred on it. */
const SITE_CENTER = new THREE.Vector3(0, 5, (SITE.bounds.zMin + SITE.bounds.zMax) / 2);
/** Half size of the shadow frustum: the site plus the crowns of the tallest trees. */
const SHADOW_HALF = SITE.bounds.halfX + 12;
/** Distance of the sun and moon lights from the site centre. */
const LIGHT_DISTANCE = 90;
/**
 * The sun and moon discs are drawn on a sky sphere centred on the camera, so they keep the
 * same apparent size at every zoom level and never fall outside the camera's far plane (250).
 */
const SKY_DISTANCE = 200;
/** Angular radius of the discs (larger than the real 0.27° so they read on screen). */
const SUN_RADIUS = SKY_DISTANCE * Math.tan(THREE.MathUtils.degToRad(.53));
const MOON_RADIUS = SKY_DISTANCE * Math.tan(THREE.MathUtils.degToRad(.4));
/** Sunrise point on the horizon: behind the house (−z), so the facade gets the afternoon sun. */
const EAST = new THREE.Vector3(0, 0, -1);
/** The daily arc leans this far from the zenith toward +x (a near-equatorial site). */
const ARC_TILT = THREE.MathUtils.degToRad(20);
const NOON = new THREE.Vector3(Math.sin(ARC_TILT), Math.cos(ARC_TILT), 0);

/**
 * Direction to the sun at a given hour: a circle through east (06:00), the tilted noon point
 * (12:00) and west (18:00), swept at a constant 15° per hour, as the real sun moves.
 */
export function sunDirection(hour: number, target = new THREE.Vector3()) {
  const angle = (hour - 6) / 24 * Math.PI * 2;
  return target.copy(EAST).multiplyScalar(Math.cos(angle)).addScaledVector(NOON, Math.sin(angle));
}

/** An accelerated day cycle for demonstration, not a geographic ephemeris. */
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
  // Sky discs: drawn first, without depth, so every part of the scene covers them like a backdrop.
  const discMaterial = (color: string) => new THREE.MeshBasicMaterial({color,fog:false,toneMapped:false,depthTest:false,depthWrite:false});
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(SUN_RADIUS,24,16),discMaterial('#ffe4a0'));
  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(MOON_RADIUS,24,16),discMaterial('#d7e5ff'));
  sunDisc.name='visible-sun';moonDisc.name='visible-moon';
  const direction = new THREE.Vector3(), moonDirection = new THREE.Vector3();
  let eye: THREE.Vector3 | null = null;
  for (const [disc, dir] of [[sunDisc, direction], [moonDisc, moonDirection]] as const) {
    disc.renderOrder = -1000; disc.frustumCulled = false;
    disc.onBeforeRender = (_r, _s, camera) => {
      eye = camera.position;
      disc.position.copy(dir).multiplyScalar(SKY_DISTANCE).add(camera.position);
      disc.updateMatrixWorld();
    };
  }
  scene.add(sunDisc,moonDisc);
  const day=new THREE.Color('#aec8d6'), dusk=new THREE.Color('#b27665'), dark=new THREE.Color('#101a31');
  const warm=new THREE.Color('#ffc084'), noon=new THREE.Color('#fff0d0');
  let hour=10, running=false;
  const sky = new THREE.Color();
  function update(dt:number) {
    if(running) hour=(hour+dt/10)%24; // full cycle in four minutes
    sunDirection(hour, direction);
    // A full moon, opposite the sun: it rises in the east as the sun sets in the west.
    moonDirection.copy(direction).negate();
    const elevation=direction.y;
    sun.position.copy(direction).multiplyScalar(LIGHT_DISTANCE).add(SITE_CENTER);
    moon.position.copy(moonDirection).multiplyScalar(LIGHT_DISTANCE).add(SITE_CENTER);
    // Hidden once the whole disc is under the horizon.
    sunDisc.visible=elevation>-.01;moonDisc.visible=-elevation>-.01;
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
  /** Disc position as seen from the last rendered camera (for screen projection checks). */
  const discPosition = (dir: THREE.Vector3) => dir.clone().multiplyScalar(SKY_DISTANCE).add(eye ?? new THREE.Vector3()).toArray();
  return {sun,moon,hemi,ambient,update,setHour:(h:number)=>{hour=((h%24)+24)%24;},setRunning:(v:boolean)=>{running=v;},snapshot:()=>({hour,running,sunDiscPosition:discPosition(direction),moonDiscPosition:discPosition(moonDirection),sunPosition:sun.position.toArray(),moonVisible:moonDisc.visible,sunVisible:sunDisc.visible})};
}
