import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DoorState } from './doors';
import { ornamentSourceStatus, setHDTexture } from './model/ornament';
import { buildHouse } from './model/house';
import type { ModelPhase } from './model/house';
import { createDaylight } from './scene/daylight';
import { buildGarden } from './scene/garden';
import { PLAYER_HEIGHT, EYE_HEIGHT } from './walk/collision';
import { ANJUANG_EDGE_X,BEAM_BOTTOM,DOOR,FLOOR_TOP,GROUND_Y,HALF_DEPTH,HALL_HALF,HOUSE_LENGTH,PORCH,PORCH_ROOF,STAIRS,WALL,WING_END,WING_HALF_DEPTH } from './model/layout';
import { WalkMode } from './walk/walkMode';
import { partInfo, uiText } from './model/parts';
import type { Lang, PartId } from './model/parts';
import './style.css';

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
if (params.has('capture')) document.body.classList.add('capture');

const viewport = el('viewport');
let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
} catch {
  el('loading').textContent =
    'WebGL tidak tersedia. Aktifkan akselerasi grafis pada peramban, lalu muat ulang halaman.';
  throw new Error('WebGL unavailable');
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.domElement.setAttribute(
  'aria-label',
  'Model 3D Rumah Gadang PDIKM. Geser untuk memutar dan klik untuk memilih bagian.'
);
renderer.domElement.setAttribute('role', 'img');
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e8e2d5');
// Fog starts behind the farthest orbit preset (about 160 m out), so the house and the
// 66 × 66 m site stay clear; it hides the edge of the open ground plane.
scene.fog = new THREE.Fog('#e8e2d5', 162, 400);
/** Orbit distance range for the whole-house presets, in metres. */
const ORBIT_MIN = 22.5;
const ORBIT_MAX = 178;
/** Orbit target height for the whole-house views: a little above the wall heads. */
const ORBIT_TARGET_Y = FLOOR_TOP + 3.5;

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 250);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 12;
controls.maxDistance = 95;
controls.maxPolarAngle = Math.PI / 2 - 0.035;
controls.minPolarAngle = 0.12;
controls.touches.ONE = THREE.TOUCH.ROTATE;
controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
controls.autoRotateSpeed = 1.0;

const daylight = createDaylight(scene);
const {sun,hemi} = daylight;
/** Lamp kinds, each switched by intensity (lights) and emissive (glass); never by `visible`. */
type LampKind = 'gantung' | 'tabung' | 'taman' | 'jalan';
const LAMP_KINDS: LampKind[] = ['gantung', 'tabung', 'taman', 'jalan'];
const LAMP_GROUPS = { indoor: ['gantung', 'tabung'], outdoor: ['taman', 'jalan'] } as const satisfies Record<string, readonly LampKind[]>;
const lampOn: Record<LampKind, boolean> = { gantung: true, tabung: true, taman: true, jalan: true };
const lampLevel: Record<LampKind, number> = { gantung: 0, tabung: 0, taman: 0, jalan: 0 };
/** Automatic: every lamp follows the time of day, on from dusk to night. */
let lampAuto = true;
/** Quick time chips in the Waktu panel (hours). */
const TIME_PRESETS = [7, 12, 17.75, 20] as const;
let lightPresetTarget: number | null = 10;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const phase = (params.get('phase') || 'interaction') as ModelPhase;
const house = buildHouse(phase);
scene.add(house.root);
// The site (garden, paths, lamps) is authored in world metres like the house.
const siteRoot = new THREE.Group();
siteRoot.name = 'site';
scene.add(siteRoot);

const garden = buildGarden(siteRoot, scene);
/** Highest roof point, for the dimension line in the reference dialog. */
const roofTop = new THREE.Box3().setFromObject(house.parts.roof).max.y;

// Fake ambient occlusion under the raised floor: a soft dark patch on the platform. The sky
// fill (hemisphere) otherwise lights the kolong ground as brightly as the open yard.
const kolongShade = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.filter = 'blur(10px)';
  ctx.fillStyle = '#fff';
  const size = { x: 2 * WING_END + 3, z: 2 * HALF_DEPTH + 3 };
  const sx = canvas.width / size.x, sz = canvas.height / size.z;
  for (const [width, depth] of [[2 * HALL_HALF, 2 * HALF_DEPTH], [2 * WING_END, 2 * WING_HALF_DEPTH]]) {
    ctx.fillRect((canvas.width - width * sx) / 2, (canvas.height - depth * sz) / 2, width * sx, depth * sz);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size.x, size.z),
    new THREE.MeshBasicMaterial({
      color: '#000',
      alphaMap: new THREE.CanvasTexture(canvas),
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  mesh.name = 'kolong-shade';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = GROUND_Y + 0.02;
  mesh.raycast = () => {}; // decoration only: never blocks clicks or selection
  return mesh;
})();
scene.add(kolongShade);

type View = 'perspective' | 'front' | 'side' | 'back' | 'masuk' | 'interior' | 'kolong' | 'ukiran';
/** Close-up presets: their own framing, not the whole-house orbit distance. */
const isCloseView = (v: View) => v === 'interior' || v === 'kolong' || v === 'ukiran' || v === 'masuk';
let lang: Lang = params.get('lang') === 'min' ? 'min' : 'id';
let activeView: View = 'perspective';
let selected: PartId | null = null;
let cutaway = false;
let night = false;
let nightMix = 0;
let touring = false;
const door = new DoorState();

/** Keys meant for the app, not for a focused slider, an open dialog or a browser shortcut. */
function isAppShortcut(e: KeyboardEvent) {
  return !(
    e.target instanceof HTMLInputElement ||
    document.querySelector('dialog[open]') ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  );
}

const walk = new WalkMode({
  canvas: renderer.domElement,
  camera,
  scene,
  house,
  door,
  hud: el('walk-hud'),
  text: () => ({ doorBlocked: uiText[lang].walkDoorBlocked, doorOpen: uiText[lang].walkDoorOpen, doorClose: uiText[lang].walkDoorClose, doorApproach: uiText[lang].walkDoorApproach }),
  toggleDoor: () => toggleDoor(),
  selectFromObject,
  acceptKey: isAppShortcut,
  allowDebug: params.has('debug'),
});

const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
const highlightMaterials: THREE.Material[] = [];

const references = [
  {
    file: 'pdikm-official.jpg',
    titleId: 'Fasad Utama · Kemdikbud RI',
    titleMin: 'Fasad Utamo · Kemdikbud RI',
    license: 'Domain publik (Commons)',
    page: 'Rumah_Gadang_Minangkabau_PDIKM,_Padang_Panjang.jpg',
  },
  {
    file: 'pdikm-rhmtdns-depan.jpg',
    titleId: 'Singkok Serambi dan Jendela Depan · Rhmtdns',
    titleMin: 'Singkok Surambi jo Jandela Muko · Rhmtdns',
    license: 'CC BY-SA 4.0',
    page: 'PDIKM_saat_dipotret_digitalisasi.jpg',
  },
  {
    file: 'pdikm-center.jpg',
    titleId: 'Siluet Gonjong & Fasad · Detlef Langer',
    titleMin: 'Siluet Gonjong & Muko · Detlef Langer',
    license: 'CC BY-SA 3.0',
    page: 'Minangkabau_Center.JPG',
  },
  {
    file: 'pdikm-view-2.jpg',
    titleId: 'Sudut Tiga Perempat · Pemkot Padang Panjang',
    titleMin: 'Suduik Tigo Parampat · Pemkot Padang Panjang',
    license: 'Domain publik (Commons)',
    page: 'Pdikm_padangpanjang_2.jpg',
  },
  {
    file: 'pdikm-view-3.jpg',
    titleId: 'Serambi & Sayap Anjuang · Pemkot Padang Panjang',
    titleMin: 'Surambi & Anjuang · Pemkot Padang Panjang',
    license: 'Domain publik (Commons)',
    page: 'Pdikm_padangpanjang_3.jpg',
  },
  {
    file: 'pdikm-carving.jpg',
    titleId: 'Detail Ukiran Dinding · Pemkot Padang Panjang',
    titleMin: 'Ragam Ukiran Dindiang · Pemkot Padang Panjang',
    license: 'Domain publik (Commons)',
    page: 'Rumitnya_Ukiran_Minang.jpg',
  },
  {
    file: 'pdikm-interior.jpg',
    titleId: 'Ruang Pamer Dalam · SpartacksCompatriot',
    titleMin: 'Ruang Pamer Dalam · SpartacksCompatriot',
    license: 'CC BY-SA 3.0',
    page: 'Inside_the_PDIKM.JPG',
  },
];

function renderReferenceGallery() {
  const gallery = el('reference-gallery');
  gallery.innerHTML = '';
  const t = uiText[lang];
  for (const item of references) {
    const title = lang === 'min' ? item.titleMin : item.titleId;
    const figure = document.createElement('figure');
    figure.innerHTML = `<img src="${import.meta.env.BASE_URL}references/photos/${item.file}" alt="${title}" loading="lazy"/><figcaption><strong>${title}</strong><span>${item.license}</span><a href="https://commons.wikimedia.org/wiki/File:${item.page}" target="_blank" rel="noopener">${t.refSourceLink}</a></figcaption>`;
    gallery.appendChild(figure);
  }
}

type PartTab = 'architecture' | 'museum';
const PART_IDS = Object.keys(partInfo) as PartId[];
const tabOf = (id: PartId): PartTab => (id.startsWith('museum') ? 'museum' : 'architecture');
let partTab: PartTab = 'architecture';
/** Orbit: the list button focuses the camera on the part. */
const FOCUS_ICON = '<svg class="part-arrow" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="4.2"/><path d="M7 1v2.3M7 10.7V13M1 7h2.3M10.7 7H13"/><circle cx="7" cy="7" r=".8"/></svg>';
/** Walk: the list button only shows the details. */
const INFO_ICON = '<svg class="part-arrow" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.6"/><path d="M7 6.3v3.8M7 4.1v.3"/></svg>';

function renderPartButtons() {
  const t = uiText[lang];
  el('part-tabs').setAttribute('aria-label', t.partListLabel);
  for (const tab of ['architecture', 'museum'] as const) {
    const button = el(`tab-${tab}`);
    const on = tab === partTab;
    button.setAttribute('aria-selected', String(on));
    button.tabIndex = on ? 0 : -1;
    button.querySelector('.tab-name')!.textContent = tab === 'architecture' ? t.tabArchitecture : t.tabMuseum;
    button.querySelector('.tab-count')!.textContent = String(PART_IDS.filter((id) => tabOf(id) === tab).length);
  }
  const container = el('parts-list');
  container.setAttribute('aria-labelledby', `tab-${partTab}`);
  container.replaceChildren();
  for (const id of PART_IDS.filter((p) => tabOf(p) === partTab)) {
    const entry = partInfo[id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'part-button';
    b.dataset.part = id;
    b.title = walk.active ? t.infoTitle : t.focusTitle;
    const isSelected = selected === id;
    b.classList.toggle('active', isSelected);
    b.setAttribute('aria-pressed', String(isSelected));
    b.innerHTML = `<span class="part-meta"><span class="part-tag">${entry.tag}</span><span class="part-name">${entry[lang].title}</span></span>${walk.active ? INFO_ICON : FOCUS_ICON}`;
    b.addEventListener('click', () => {
      if (selected === id) return selectPart(null);
      selectPart(id);
      if (!walk.active) focusPart(id);
    });
    container.appendChild(b);
  }
}

function setPartTab(tab: PartTab, moveFocus = false) {
  partTab = tab;
  renderPartButtons();
  if (moveFocus) el(`tab-${tab}`).focus();
}

/** Orbit only: aim the camera at a part and frame it; parts inside the house open the roof. */
function focusPart(id: PartId) {
  const box = new THREE.Box3().setFromObject(house.parts[id]);
  if (box.isEmpty()) return;
  stopTour();
  const inside = id === 'interior' || id.startsWith('museum');
  if (inside && !cutaway) setCutaway(true);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const direction = inside
    ? new THREE.Vector3(0.35, 1, 0.75)
    : camera.position.clone().sub(controls.target);
  const distance = Math.max(3, (sphere.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.1);
  const prevDamping = controls.enableDamping;
  controls.enableDamping = false;
  controls.minDistance = 0.5;
  controls.maxDistance = ORBIT_MAX;
  controls.target.copy(sphere.center);
  camera.position.copy(sphere.center).add(direction.normalize().multiplyScalar(distance));
  controls.update();
  controls.enableDamping = prevDamping;
  camera.updateMatrixWorld();
}

function updateDetailCard() {
  const t = uiText[lang];
  el('clear-selection').hidden = !selected;
  if (!selected) {
    el('detail-index').textContent = t.defaultCategory;
    el('detail-title').textContent = t.defaultTitle;
    el('detail-description').textContent = t.defaultDescription;
    el('detail-evidence').textContent = t.defaultEvidence;
    return;
  }
  const entry = partInfo[selected];
  const tr = entry[lang];
  el('detail-index').textContent = `${entry.tag} · ${tr.category}`;
  el('detail-title').textContent = tr.title;
  el('detail-description').textContent = tr.description;
  el('detail-evidence').textContent = tr.evidence;
}

type Zone = keyof (typeof uiText)['id']['zones'];
/** Area name for the walk-mode context label, from simple bounds in layout.ts. */
function walkZone(): Zone {
  const w = walk.snapshot();
  const x = w.x ?? 0, z = w.z ?? 0, feet = w.feet ?? FLOOR_TOP;
  const wing = Math.abs(x) > HALL_HALF;
  if (feet < FLOOR_TOP - 0.5 && Math.abs(x) < WING_END && Math.abs(z) < (wing ? WING_HALF_DEPTH : HALF_DEPTH)) return 'kolong';
  if (w.indoors) return Math.abs(x) > ANJUANG_EDGE_X ? 'anjuang' : 'aula';
  if (Math.abs(x) <= PORCH.halfWidth && z >= PORCH.zMin && z <= STAIRS.firstZ + STAIRS.depth / 2) return 'serambi';
  return z > HALF_DEPTH ? 'halamanDepan' : 'halaman';
}

let shownZone: Zone | null = null;
/** Header pill: mode · preset or walk area · selected part. */
function updateContextLabel() {
  const t = uiText[lang];
  const label = el('context-label');
  const mode = document.createElement('strong');
  mode.textContent = walk.active ? t.modeWalk : t.modeOrbit;
  shownZone = walk.active ? walkZone() : null;
  const rest: string[] = [shownZone ? t.zones[shownZone] : t.views[activeView]];
  if (selected) rest.push(partInfo[selected][lang].title);
  label.replaceChildren(mode, ` · ${rest.join(' · ')}`);
}

function updateViewLabels() {
  const t = uiText[lang];
  updateContextLabel();
  el('assumption-label').textContent = walk.active
    ? t.assumptions.walk
    : activeView === 'back'
      ? t.assumptions.back
      : activeView === 'interior'
        ? t.assumptions.interior
        : activeView === 'kolong'
          ? t.assumptions.kolong
          : t.assumptions.default;
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => {
    const v = b.dataset.view as View;
    b.textContent = t.viewButtons[v];
  });
}

function updateWindowLabel() {
  const count=house.shutters.states.filter(s=>s.open).length;
  const all=count===house.shutters.states.length;
  const button=el('window-button');
  button.setAttribute('aria-pressed',count===0?'false':all?'true':'mixed');
  el('window-label').textContent=lang==='min' ? (all?'Tutuik jandela':'Bukak jandela') : (all?'Tutup jendela':'Buka jendela');
}

function updateToolbarLabels() {
  updateWindowLabel();
  const t = uiText[lang];
  el('door-label').textContent = door.open ? t.doorCloseLabel : t.doorOpenLabel;
  el('cutaway-label').textContent = cutaway ? t.cutawayCloseLabel : t.cutawayOpenLabel;
  el('tour-label').textContent = touring ? t.tourStopLabel : t.tourStartLabel;
  el('reset-label').textContent = t.resetLabel;
  el('exposure-label').textContent = t.exposureLabel;
}

const narrowScreen = matchMedia('(max-width: 900px)');
/** Walk mode needs a keyboard and mouse (group decision): touch-first devices keep Orbit. */
const touchOnly = matchMedia('(pointer: coarse) and (not (any-pointer: fine))');
function syncTouchUi() {
  const off = touchOnly.matches;
  el<HTMLButtonElement>('mode-walk').disabled = off;
  el('mode-walk-note').hidden = !off;
  if (off && walk.active) exitWalk();
}
touchOnly.addEventListener('change', () => {
  syncTouchUi();
  setLanguage(lang);
});

/** Narrow screens: the Waktu and Lampu panels fold to their title row, one open at a time. */
function setPanelOpen(panel: HTMLElement, open: boolean) {
  panel.classList.toggle('folded', !open);
  panel.querySelector('.panel-fold')!.setAttribute('aria-expanded', String(open));
}
function syncPanelsForWidth() {
  for (const panel of document.querySelectorAll<HTMLElement>('.stage-panel')) setPanelOpen(panel, !narrowScreen.matches);
}
document.querySelectorAll<HTMLButtonElement>('.panel-fold').forEach((button) =>
  button.addEventListener('click', () => {
    const panel = button.closest<HTMLElement>('.stage-panel')!;
    const open = panel.classList.contains('folded');
    // Narrow screens keep one panel open at a time; wide screens fold each panel on its own.
    if (open && narrowScreen.matches) for (const other of document.querySelectorAll<HTMLElement>('.stage-panel')) if (other !== panel) setPanelOpen(other, false);
    setPanelOpen(panel, open);
  })
);
narrowScreen.addEventListener('change', syncPanelsForWidth);
/** Hint row under the toolbar: keys as <kbd>, one row for the active mode. */
function renderHint() {
  const t = uiText[lang];
  // Touch screens get touch words; narrow mouse screens drop the last two hints.
  const items = walk.active
    ? t.walkHint
    : touchOnly.matches
      ? t.gestureHintShort
      : narrowScreen.matches
        ? t.gestureHint.slice(0, 4)
        : t.gestureHint;
  const hint = el('gesture-hint');
  hint.replaceChildren();
  items.forEach((item, i) => {
    if (i) hint.append(' · ');
    const span = document.createElement('span');
    span.className = 'hint-item';
    item.keys.forEach((key, j) => {
      if (j) span.append(item.keys.length > 2 ? ' ' : ' / ');
      const kbd = document.createElement('kbd');
      kbd.textContent = key;
      span.append(kbd);
    });
    span.append(`${item.keys.length ? ' ' : ''}${item.text}`);
    hint.append(span);
  });
}
narrowScreen.addEventListener('change', renderHint);

function updateTextureLabel() {
  const hd = ornamentSourceStatus.hdEnabled;
  const t = uiText[lang];
  el('texture-hd').textContent = t.textureHd;
  el('texture-hd').setAttribute('aria-pressed', String(hd));
  el('texture-status').textContent = hd ? t.textureStatusHd : t.textureStatusBasic;
}

function syncTimeUi() {
  const t = uiText[lang];
  const running = daylight.snapshot().running;
  document.querySelectorAll<HTMLButtonElement>('#time-presets [data-hour]').forEach((b) => {
    b.setAttribute('aria-pressed', String(!running && lightPresetTarget === Number(b.dataset.hour)));
  });
  const cycle = el('solar-cycle');
  cycle.setAttribute('aria-pressed', String(running));
  cycle.textContent = running ? t.cycleStop : t.cycleStart;
}

function syncLampUi() {
  el('lamp-auto').setAttribute('aria-pressed', String(lampAuto));
  document.querySelectorAll<HTMLButtonElement>('[data-lamp]').forEach((b) => {
    b.setAttribute('aria-pressed', String(lampOn[b.dataset.lamp as LampKind]));
  });
  for (const [group, kinds] of Object.entries(LAMP_GROUPS)) {
    const on = kinds.filter((k) => lampOn[k]).length;
    el(`lamp-${group}`).setAttribute('aria-pressed', on === kinds.length ? 'true' : on === 0 ? 'false' : 'mixed');
  }
}

function setLanguage(nextLang: Lang) {
  lang = nextLang;
  const t = uiText[lang];
  document.documentElement.lang = lang === 'min' ? 'min' : 'id';
  const isMin = lang === 'min';
  el('time-title').textContent = t.timeTitle;
  el('solar-hour').setAttribute('aria-label', t.timeSlider);
  el('time-presets').setAttribute('aria-label', t.timePresetGroup);
  document.querySelectorAll<HTMLButtonElement>('#time-presets [data-hour]').forEach((b) => {
    b.textContent = t.timePresets[Number(b.dataset.hour) as (typeof TIME_PRESETS)[number]];
  });
  el('solar-cycle').title = t.cycleTitle;
  el('lamp-title').textContent = t.lampTitle;
  el('lamp-auto').textContent = t.lampAuto;
  el('lamp-auto').title = t.lampAutoTitle;
  el('lamp-indoor').textContent = t.lampIndoor;
  el('lamp-outdoor').textContent = t.lampOutdoor;
  document.querySelectorAll<HTMLButtonElement>('[data-lamp]').forEach((b) => {
    b.textContent = t.lampNames[b.dataset.lamp as LampKind];
  });
  el('settings-button').setAttribute('aria-label', t.settingsLabel);
  el('settings-button').title = t.settingsLabel;
  el('settings-title').textContent = t.settingsLabel;
  el('lang-toggle').setAttribute('aria-pressed', String(isMin));
  el('lang-pill-id').classList.toggle('active', !isMin);
  el('lang-pill-min').classList.toggle('active', isMin);
  el('lang-label').textContent = t.langLabel;
  el('mode-switch').setAttribute('aria-label', t.modeGroup);
  el('mode-orbit-label').textContent = t.modeOrbit;
  el('mode-walk-label').textContent = t.modeWalk;
  el('mode-orbit').title = t.modeOrbitTitle;
  el('mode-walk').title = touchOnly.matches ? t.walkTouchTitle : t.modeWalkTitle;
  el('mode-walk-note').textContent = t.walkTouchOnly;
  document.querySelectorAll('.panel-fold').forEach((b) => b.setAttribute('aria-label', t.panelFold));

  el('brand-sub').textContent = t.brandSub;
  el('references-label').textContent = t.referencesBtn;
  el('help-label').textContent = t.helpBtn;
  el('location-label').textContent = t.location;
  el('help-intro').textContent = t.introCopy;
  updateSidebarToggle();
  el('clear-label').textContent = t.clearSelection;
  el('proverb-title').textContent = `“${t.proverbTitle}”`;
  el('proverb-sub').textContent = t.proverbSub;
  el('caption-left').textContent = t.captionLeft;
  el('tools-label').textContent = t.toolsLabel;
  const fmt = (v: number) => v.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  el('ref-dimensions').textContent = t.dimensions
    .replace('{L}', fmt(HOUSE_LENGTH))
    .replace('{D}', fmt(2 * HALF_DEPTH))
    .replace('{F}', fmt(FLOOR_TOP - GROUND_Y))
    .replace('{P}', fmt(roofTop - GROUND_Y));
  renderHint();

  el('help-category').textContent = t.helpCategory;
  el('help-title').textContent = t.helpTitle;
  const helpList = el('help-list');
  helpList.innerHTML = t.helpItems
    .map(([dt, dd]) => `<dt>${dt}</dt><dd>${dd}</dd>`)
    .join('');
  el('help-footer').textContent = t.helpFooter;

  el('ref-category').textContent = t.refCategory;
  el('ref-title').textContent = t.refTitle;
  el('ref-intro').textContent = t.refIntro;
  el('ref-disclosure').textContent = t.refDisclosure;
  el('ref-link').textContent = t.refLink;
  el('ref-plan').textContent = isMin ? 'Denah lantai pamer utamo jo jalan masuak (ukuran pakiroan) ↗' : 'Denah lantai pamer utama dan jalur masuk (ukuran perkiraan) ↗';
  el('ref-material').textContent = isMin ? 'Panel badan mamakai detail foto Pemkot. Singkok HD mamakai foto jo sulur atlas AI.' : 'Panel badan memakai detail foto Pemkot. Pada singkok, mode HD memadukan foto dengan sulur atlas AI.';

  renderPartButtons();
  updateDetailCard();
  updateViewLabels();
  updateToolbarLabels();
  renderReferenceGallery();
  updateTextureLabel();
  syncTimeUi();
}

const SIDEBAR_KEY = 'pdikm.sidebarCollapsed';
let sidebarCollapsed = false;
try {
  sidebarCollapsed = localStorage.getItem(SIDEBAR_KEY) === '1';
} catch {
  // Storage can be blocked (private mode, file://): keep the default.
}

function updateSidebarToggle() {
  const t = uiText[lang];
  const button = el('sidebar-toggle');
  const label = sidebarCollapsed ? t.sidebarExpand : t.sidebarCollapse;
  button.textContent = sidebarCollapsed ? '⟩' : '⟨';
  button.setAttribute('aria-expanded', String(!sidebarCollapsed));
  button.setAttribute('aria-label', label);
  button.title = label;
}

/** Fold the sidebar away so the stage fills the window; the choice is remembered. */
function setSidebarCollapsed(collapsed: boolean, save = true) {
  sidebarCollapsed = collapsed;
  document.body.classList.toggle('sidebar-collapsed', collapsed);
  el('sidebar').toggleAttribute('inert', collapsed);
  updateSidebarToggle();
  if (save) {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
    } catch {
      // Not saved; the sidebar still folds for this visit.
    }
  }
}

function toggleLanguage() {
  setLanguage(lang === 'id' ? 'min' : 'id');
}

function stopTour() {
  touring = false;
  controls.autoRotate = false;
  el('tour-button').setAttribute('aria-pressed', 'false');
  el('tour-label').textContent = uiText[lang].tourStartLabel;
}

function setCutaway(open: boolean) {
  cutaway = open;
  house.parts.roof.visible = !cutaway;
  house.ceilingGroup.visible = !cutaway;
  if (cutaway && !isCloseView(activeView) && !walk.active) {
    const prevDamping = controls.enableDamping;
    controls.enableDamping = false;
    controls.target.set(0, FLOOR_TOP + 1.2, 0);
    camera.position.set(23.4, FLOOR_TOP + 1.2 + 45.75, 40.3);
    controls.update();
    controls.enableDamping = prevDamping;
    camera.updateMatrixWorld();
  }
  el('cutaway-button').setAttribute('aria-pressed', String(cutaway));
  el('cutaway-label').textContent = cutaway
    ? uiText[lang].cutawayCloseLabel
    : uiText[lang].cutawayOpenLabel;
}

function toggleCutaway() {
  setCutaway(!cutaway);
}

function setView(view: View) {
  if (walk.active) leaveWalk();
  stopTour();
  activeView = view;
  if (window.scrollY > 0) window.scrollTo(0, 0);
  const prevDamping = controls.enableDamping;
  controls.enableDamping = false;
  if (view === 'ukiran') {
    if (cutaway) setCutaway(false);
    camera.fov = 36;
    camera.updateProjectionMatrix();
    controls.minDistance = 1;
    controls.maxDistance = 67.5;
    // Facing the carved porch gable under the porch roof.
    const gableY = (PORCH_ROOF.eaveY + PORCH_ROOF.tipY) / 2;
    controls.target.set(0, gableY, PORCH.zMax);
    camera.position.set(1.2, gableY + .5, PORCH.zMax + 13);
    controls.update();
  } else if (view === 'interior') {
    if (cutaway) setCutaway(false);
    camera.fov = 52;
    camera.updateProjectionMatrix();
    controls.minDistance = 0.5;
    controls.maxDistance = 30;
    const eyeY=FLOOR_TOP+EYE_HEIGHT;
    // Start in the central aisle, between the inner support rows, and look down
    // the long axis. The previous pose was only 1.3 m behind the front pillars,
    // so the columns filled most of the visitor's view and made the scaled hall
    // read as a narrow corridor.
    controls.target.set(HALL_HALF-1.5,eyeY-.25,0);
    camera.position.set(0,eyeY,0);
    controls.update();
  } else if (view === 'masuk') {
    // Standing on the porch a step in from the stair head, facing the entrance door.
    if (cutaway) setCutaway(false);
    camera.fov = 52;
    camera.updateProjectionMatrix();
    controls.minDistance = 0.5;
    controls.maxDistance = 12;
    const eyeY = PORCH.top + EYE_HEIGHT;
    controls.target.set(0, eyeY - 0.15, DOOR.hingeZ);
    camera.position.set(0, eyeY, PORCH.zMax - 0.4);
    controls.update();
  } else if (view === 'kolong') {
    // Low view from the front-right yard, under the skirt and along the column rows.
    camera.fov = 52;
    camera.updateProjectionMatrix();
    controls.minDistance = 0.5;
    controls.maxDistance = 37.5;
    controls.target.set(6, GROUND_Y + 1.0, -1);
    camera.position.set(20, GROUND_Y + 1.3, 16);
    controls.update();
  } else {
    camera.fov = 34;
    camera.updateProjectionMatrix();
    controls.minDistance = ORBIT_MIN;
    controls.maxDistance = ORBIT_MAX;
    const aspect = camera.aspect;
    // Distance that fits about 64 m of width, kept between 66 and 167 m.
    const distance = Math.min(
      167,
      Math.max(65.6, 31.9 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect))
    );
    const direction =
      view === 'front'
        ? new THREE.Vector3(0.0001, 0.1, 1)
        : view === 'back'
          ? new THREE.Vector3(0.0001, 0.16, -1)
          : view === 'side'
            ? new THREE.Vector3(1, 0.2, 0.0001)
            : new THREE.Vector3(-1.38, .20, 1.2);
    const d =
      view === 'side' ? Math.max(60, distance * 0.8) : view === 'perspective' ? distance * 1.16 : distance;
    controls.target.set(0, ORBIT_TARGET_Y, 0);
    camera.position.copy(direction.normalize().multiplyScalar(d).add(controls.target));
    controls.update();
  }
  controls.update();
  controls.enableDamping = prevDamping;
  camera.updateMatrixWorld();
  updateViewLabels();
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => {
    const on = b.dataset.view === view;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function resize() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if(width<=0 || height<=0)return;
  const nextAspect=width/height;
  // Preserve horizontal framing when the viewport narrows, without resetting the orbit.
  if(!walk.active && !isCloseView(activeView)) {
    const offset=camera.position.clone().sub(controls.target);
    const length=offset.length();
    if(length>0) camera.position.copy(controls.target).add(offset.multiplyScalar(THREE.MathUtils.clamp(length*camera.aspect/nextAspect,65.6,ORBIT_MAX)/length));
  }
  camera.aspect = nextAspect;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  camera.updateMatrixWorld();
  renderer.render(scene,camera);
}

function selectPart(id: PartId | null) {
  originalMaterials.forEach((m, obj) => {
    obj.material = m;
  });
  originalMaterials.clear();
  highlightMaterials.splice(0).forEach((m) => m.dispose());
  selected = id;
  if (id && tabOf(id) !== partTab) setPartTab(tabOf(id));
  document.querySelectorAll<HTMLButtonElement>('.part-button').forEach((b) => {
    const on = b.dataset.part === id;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  updateDetailCard();
  updateContextLabel();
  if (!id) return;
  const clones = new Map<THREE.Material, THREE.Material>();
  house.parts[id].traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    originalMaterials.set(obj, obj.material);
    const transform = (m: THREE.Material) => {
      if (!clones.has(m)) {
        const c = m.clone();
        if (c instanceof THREE.MeshStandardMaterial) {
          c.emissive.set('#b8892e');
          c.emissiveIntensity = 0.34;
        }
        clones.set(m, c);
        highlightMaterials.push(c);
      }
      return clones.get(m)!;
    };
    obj.material = Array.isArray(obj.material) ? obj.material.map(transform) : transform(obj.material);
  });
}

setLanguage(lang);
setSidebarCollapsed(sidebarCollapsed, false);
syncTouchUi();
syncPanelsForWidth();
new ResizeObserver(resize).observe(viewport);
resize();
setView((params.get('view') as View) || 'perspective');
if (params.get('cutaway') === '1') setCutaway(true);
// First visit opens in motion: the camera tour and the day cycle both run, unless motion is reduced.
if (!reducedMotion.matches) {
  if (!params.has('view')) toggleTour();
  daylight.setRunning(true);
  syncTimeUi();
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerStart: { x: number; y: number; id: number } | null = null;
const activePointers = new Set<number>();
let gestureWasMulti = false;

renderer.domElement.addEventListener('pointerdown', (event) => {
  activePointers.add(event.pointerId);
  if (activePointers.size > 1) {
    gestureWasMulti = true;
  } else {
    gestureWasMulti = false;
    pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }
});

renderer.domElement.addEventListener('pointercancel', (e) => {
  activePointers.delete(e.pointerId);
  pointerStart = null;
});

renderer.domElement.addEventListener('pointerup', (event) => {
  activePointers.delete(event.pointerId);
  if (walk.active) return; // walk mode handles its own clicks (walk/input.ts)
  const start = pointerStart;
  if (
    !start ||
    start.id !== event.pointerId ||
    gestureWasMulti ||
    Math.hypot(event.clientX - start.x, event.clientY - start.y) > 7 ||
    event.button > 0
  )
    return;
  pointerStart = null;
  camera.updateMatrixWorld();
  house.root.updateMatrixWorld(true);
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(
    ((event.clientX - r.left) / r.width) * 2 - 1,
    -((event.clientY - r.top) / r.height) * 2 + 1
  );
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(house.root, true)[0];
  selectFromObject(hit?.object || null,hit?.instanceId,hit?.point);
});

/** Select the semantic part that owns a clicked mesh, or clear the selection. */
function selectFromObject(hitObject: THREE.Object3D | null, instance?:number, point?:THREE.Vector3) {
  let obj = hitObject;
  while (obj && !obj.userData.partId) obj = obj.parent;
  if (obj===house.parts.windows && point) {
    const local=house.parts.windows.worldToLocal(point.clone());
    let index=instance===undefined ? -1 : Math.floor(instance/2);
    if(index<0) {
      let nearest=Infinity;
      house.shutters.openings.forEach((_,i)=>{
        const distance=house.shutters.center(i).distanceToSquared(local);
        if(distance<nearest) {nearest=distance;index=i;}
      });
    }
    if(index>=0) { house.shutters.toggle(index); updateWindowLabel(); }
  }
  selectPart(obj ? (obj.userData.partId as PartId) : null);
}

function syncWalkUi() {
  const on = walk.active;
  document.body.classList.toggle('walking', on);
  el('mode-walk').setAttribute('aria-pressed', String(on));
  el('mode-orbit').setAttribute('aria-pressed', String(!on));
  // Zoom and the orbit tour have no meaning in first person.
  for (const id of ['zoom-in', 'zoom-out', 'tour-button']) el<HTMLButtonElement>(id).disabled = on;
  // No orbit preset is active while walking; setView() re-marks the chosen one on exit.
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => {
    const active = !on && b.dataset.view === activeView;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  renderHint();
  renderPartButtons();
  updateToolbarLabels();
  updateViewLabels();
}

function enterWalk() {
  if (walk.active || touchOnly.matches) return;
  stopTour();
  if (cutaway) setCutaway(false);
  // OrbitControls.update() moves the camera even when disabled, so it is also skipped in frame().
  controls.enabled = false;
  walk.enter();
  syncWalkUi();
}

/** Leave walk mode without choosing a camera; callers set the orbit view next. */
function leaveWalk() {
  walk.exit();
  controls.enabled = true;
  syncWalkUi();
}

function exitWalk() {
  if (!walk.active) return;
  leaveWalk();
  setView(activeView);
}

controls.addEventListener('start', stopTour);

/** Returns the veto reason when closing is refused (walk mode), otherwise null. */
function toggleDoor(): string | null {
  const refused = door.toggle();
  el('door-button').setAttribute('aria-pressed', String(door.open));
  el('door-label').textContent = door.open
    ? uiText[lang].doorCloseLabel
    : uiText[lang].doorOpenLabel;
  return refused;
}

/** Move the sun to a fixed hour (time chips); the frame loop eases toward it. */
function goToHour(hour: number) {
  daylight.setRunning(false);
  lightPresetTarget = hour;
  syncTimeUi();
}

/** N: alternate between the Siang and Malam chips. */
function toggleNight() {
  const goNight = lightPresetTarget === 20 ? false : lightPresetTarget === 12 ? true : nightMix <= 0.5;
  goToHour(goNight ? 20 : 12);
}

function toggleTour() {
  touring = !touring;
  controls.autoRotate = touring;
  el('tour-button').setAttribute('aria-pressed', String(touring));
  el('tour-label').textContent = touring
    ? uiText[lang].tourStopLabel
    : uiText[lang].tourStartLabel;
}

function zoom(factor: number) {
  stopTour();
  const prevDamping = controls.enableDamping;
  controls.enableDamping = false;
  const offset = camera.position.clone().sub(controls.target);
  offset.setLength(
    THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance)
  );
  camera.position.copy(controls.target).add(offset);
  controls.update();
  controls.enableDamping = prevDamping;
  camera.updateMatrixWorld();
}

document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) =>
  b.addEventListener('click', () => setView(b.dataset.view as View))
);
el('lang-toggle').addEventListener('click', toggleLanguage);
el('reset-camera').addEventListener('click', () => setView('perspective'));
el<HTMLInputElement>('solar-hour').addEventListener('input',(event)=>{
  daylight.setRunning(false);lightPresetTarget=null;
  daylight.setHour(Number((event.target as HTMLInputElement).value));
  nightMix = daylight.update(0);
  syncTimeUi();
});
document.querySelectorAll<HTMLButtonElement>('#time-presets [data-hour]').forEach((b) =>
  b.addEventListener('click', () => goToHour(Number(b.dataset.hour)))
);
el('solar-cycle').addEventListener('click',()=>{
  const running=!daylight.snapshot().running;daylight.setRunning(running);lightPresetTarget=null;
  syncTimeUi();
});
reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){daylight.setRunning(false);syncTimeUi();}});
el('lamp-auto').addEventListener('click', () => {
  lampAuto = !lampAuto;
  syncLampUi();
});
document.querySelectorAll<HTMLButtonElement>('[data-lamp]').forEach((b) =>
  b.addEventListener('click', () => {
    const kind = b.dataset.lamp as LampKind;
    lampAuto = false;
    lampOn[kind] = !lampOn[kind];
    syncLampUi();
  })
);
for (const [group, kinds] of Object.entries(LAMP_GROUPS)) {
  el(`lamp-${group}`).addEventListener('click', () => {
    const on = !kinds.every((k) => lampOn[k]);
    lampAuto = false;
    for (const k of kinds) lampOn[k] = on;
    syncLampUi();
  });
}
const settingsMenu = el('settings-menu');
function setSettingsOpen(open: boolean) {
  settingsMenu.hidden = !open;
  el('settings-button').setAttribute('aria-expanded', String(open));
}
el('settings-button').addEventListener('click', () => setSettingsOpen(settingsMenu.hidden !== false));
document.addEventListener('pointerdown', (e) => {
  if (!settingsMenu.hidden && !(e.target instanceof Node && el('settings-button').parentElement!.contains(e.target))) setSettingsOpen(false);
});
el('texture-hd').addEventListener('click',()=>{
  const enabled=!ornamentSourceStatus.hdEnabled;setHDTexture(enabled);
  updateTextureLabel();
});
el('window-button').addEventListener('click',()=>{
  house.shutters.toggle();
  updateWindowLabel();
});
el('door-button').addEventListener('click', () => {
  const refused = toggleDoor();
  if (refused) walk.showMessage(refused);
});
el('cutaway-button').addEventListener('click', toggleCutaway);
el('tour-button').addEventListener('click', toggleTour);
el('mode-walk').addEventListener('click', enterWalk);
el('mode-orbit').addEventListener('click', exitWalk);
el('clear-selection').addEventListener('click', () => selectPart(null));
const tabOrder: PartTab[] = ['architecture', 'museum'];
for (const tab of tabOrder) {
  const button = el(`tab-${tab}`);
  button.addEventListener('click', () => setPartTab(tab));
  button.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (step) {
      e.preventDefault();
      setPartTab(tabOrder[(tabOrder.indexOf(tab) + step + tabOrder.length) % tabOrder.length], true);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      setPartTab(e.key === 'Home' ? tabOrder[0] : tabOrder[tabOrder.length - 1], true);
    }
  });
}
el('sidebar-toggle').addEventListener('click', () => setSidebarCollapsed(!sidebarCollapsed));
document.querySelector('.workspace')!.addEventListener('transitionend', (e) => {
  if (e.target === e.currentTarget) resize();
});
el('zoom-in').addEventListener('click', () => zoom(0.82));
el('zoom-out').addEventListener('click', () => zoom(1.22));

el<HTMLInputElement>('exposure').addEventListener('input', (event) => {
  const value = Number((event.target as HTMLInputElement).value);
  renderer.toneMappingExposure = value;
  el('exposure-value').textContent = value.toFixed(2);
});

for (const name of ['help', 'references']) {
  const dialog = el<HTMLDialogElement>(`${name}-dialog`);
  el(`${name}-button`).addEventListener('click', () => {
    stopTour();
    dialog.showModal();
  });
  dialog.querySelector('.dialog-close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    }
  });
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !settingsMenu.hidden) {
    setSettingsOpen(false);
    el('settings-button').focus();
    return;
  }
  if (!isAppShortcut(e)) return;
  const key = e.key.toLowerCase();
  if (walk.active) {
    // W A S D (and D for the door) belong to walking; only non-conflicting shortcuts remain.
    if (key === 'escape' || key === 'j') exitWalk();
    else if (key === 'l') toggleLanguage();
    else if (key === 'n') toggleNight();
    return;
  }
  switch (key) {
    case 'r':
      setView('perspective');
      break;
    case 'd':
      toggleDoor();
      break;
    case 'c':
      toggleCutaway();
      break;
    case 'i':
      setView('interior');
      break;
    case 'j':
      enterWalk();
      break;
    case 'n':
      toggleNight();
      break;
    case 't':
      toggleTour();
      break;
    case 'l':
      toggleLanguage();
      break;
    case 'escape':
      selectPart(null);
      break;
  }
});


let previousTime = performance.now();
let lastDoorAngle = 0;
let frameCount = 0;
let renderPaused = false;

function frame(time: number) {
  const rawDt = Math.max(0, (time - previousTime) / 1000);
  const dt = Math.min(rawDt, 0.5);
  previousTime = time;
  frameCount++;

  door.update(dt);
  house.shutters.update(dt,reducedMotion.matches);
  house.doorLeft.rotation.y = -door.angle;
  house.doorRight.rotation.y = door.angle;

  const skyState=daylight.snapshot();
  if(!skyState.running && lightPresetTarget !== null) {
    const targetHour=lightPresetTarget;
    const diff=targetHour-skyState.hour;
    daylight.setHour(Math.abs(diff)<.01?targetHour:skyState.hour+diff*(1-Math.exp(-5*dt)));
  }
  nightMix=daylight.update(dt);
  if (night !== nightMix > .5) {
    night = nightMix > .5;
    document.body.classList.toggle('night', night);
  }
  // Lamps by intensity and emissive: toggling visible would recompile every lit shader.
  const autoLevel = THREE.MathUtils.smoothstep(nightMix, 0.12, 0.72);
  for (const k of LAMP_KINDS) lampLevel[k] = lampAuto ? autoLevel : lampOn[k] ? 1 : 0;
  if (lampAuto && LAMP_KINDS.some((k) => lampOn[k] !== autoLevel > 0.5)) {
    for (const k of LAMP_KINDS) lampOn[k] = autoLevel > 0.5;
    syncLampUi();
  }
  for (const light of house.lampLights) light.intensity = light.userData.baseIntensity * lampLevel[light.userData.lampGroup as LampKind];
  if(door.angle!==lastDoorAngle) {
    lastDoorAngle=door.angle;
    for(const light of house.lampLights) if(light.userData.followsDoor && light instanceof THREE.SpotLight) light.shadow.needsUpdate=true;
  }
  for (const material of house.lampMaterials) material.emissiveIntensity = 1.8 * lampLevel[material.userData.lampGroup as LampKind];
  garden.updateLamps(lampLevel.taman, lampLevel.jalan);
  const hours=daylight.snapshot().hour;
  if(document.activeElement!==el('solar-hour')) el<HTMLInputElement>('solar-hour').value=String(hours);
  el('solar-time').textContent=`${String(Math.floor(hours)).padStart(2,'0')}:${String(Math.floor(hours%1*60)).padStart(2,'0')}`;

  // Walking keeps the tighter 50 ms step: larger steps could tunnel through thin colliders.
  if (walk.active) {
    walk.update(Math.min(rawDt, 0.05));
    if (walkZone() !== shownZone) updateContextLabel();
  }
  else controls.update(dt);
  renderer.render(scene, camera);
  if (!renderPaused) requestAnimationFrame(frame);
}

el('loading').remove();
requestAnimationFrame(frame);

const diagnostics = {
  snapshot: () => ({
    ready: true,
    floorTop: FLOOR_TOP,
    groundY: GROUND_Y,
    orbitTargetY: ORBIT_TARGET_Y,
    wallZ: WALL.z, doorZ: DOOR.hingeZ, porchZ: PORCH.zMax,
    ornamentHDLoaded:ornamentSourceStatus.hdLoaded,
    ornamentHDEnabled:ornamentSourceStatus.hdEnabled,
    ornamentHDError:ornamentSourceStatus.hdError,
    ornamentPhotoLoaded: ornamentSourceStatus.loaded,
    ornamentPhotoError: ornamentSourceStatus.error,
    phase,
    lang,
    selected,
    night,
    nightMix,
    solar: daylight.snapshot(),
    solarScreen: {
      sun: new THREE.Vector3().fromArray(daylight.snapshot().sunDiscPosition).project(camera).toArray(),
      moon: new THREE.Vector3().fromArray(daylight.snapshot().moonDiscPosition).project(camera).toArray(),
    },
    lampsEnabled: LAMP_KINDS.some((k) => lampLevel[k] > 0),
    lampAuto,
    lampLevels: { ...lampLevel },
    lampIntensity: Object.fromEntries(LAMP_KINDS.map((k) => [k, house.lampLights
      .filter((l) => l.userData.lampGroup === k).reduce((sum, l) => sum + l.intensity, 0)])),
    programs: renderer.info.programs?.length ?? 0,
    kolongClear: BEAM_BOTTOM,
    lampPositions: house.lampLights.map(l=>new THREE.Vector3().setFromMatrixPosition(l.matrixWorld).toArray()),
    playerHeight: PLAYER_HEIGHT,
    eyeHeight: EYE_HEIGHT,
    windows: house.shutters.states.map(s=>({open:s.open, angle:s.angle})),
    doorOpen: door.open,
    doorAngle: Math.abs(door.angle), // swing magnitude; the leaves open inwards (negative angle)
    cutaway,
    roofVisible: house.parts.roof.visible,
    ceilingVisible: house.ceilingGroup.visible,
    touring,
    view: activeView,
    walking: walk.active,
    camera: camera.position.toArray(),
    target: controls.target.toArray(),
    fov: camera.fov,
    exposure: renderer.toneMappingExposure,
    hemi: hemi.intensity,
    sun: sun.intensity,
    sunColor: sun.color.getHexString(),
    shadowEnabled: renderer.shadowMap.enabled,
    shadowMap: sun.shadow.mapSize.toArray(),
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    frameCount,
    canvas: [renderer.domElement.width, renderer.domElement.height],
    parts: Object.keys(house.parts),
    antialias: renderer.getContext().getContextAttributes()?.antialias,
  }),
  project: (part: PartId) => {
    camera.updateMatrixWorld();
    house.root.updateMatrixWorld(true);
    const p = new THREE.Box3()
      .setFromObject(house.parts[part])
      .getCenter(new THREE.Vector3())
      .project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return {
      x: r.left + ((p.x + 1) * r.width) / 2,
      y: r.top + ((1 - p.y) * r.height) / 2,
    };
  },
  screenshotView: (view: View) => setView(view),
  setCutaway: (open: boolean) => setCutaway(open),
  setLanguage: (nextLang: Lang) => setLanguage(nextLang),
  renderNow: () => {
    if (walk.active) walk.update(0);
    else controls.update(0);
    renderer.render(scene, camera);
  },
  walk: {
    enter: () => enterWalk(),
    exit: () => exitWalk(),
    teleport: (x: number, z: number, yaw?: number, feet?: number) => walk.teleport({ x, z, yaw, feet }),
    snapshot: () => walk.snapshot(),
  },
  setPaused: (paused: boolean) => {
    const wasPaused = renderPaused;
    renderPaused = paused;
    if (wasPaused && !paused) {
      previousTime = performance.now();
      requestAnimationFrame(frame);
    }
  },
};
Object.assign(window, { __app: diagnostics });
