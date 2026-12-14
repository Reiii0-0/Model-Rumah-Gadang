import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { findChromiumExecutable } from './lib/find-chromium.mjs';

const executablePath = findChromiumExecutable();
const webglBackend = process.env.E2E_WEBGL_BACKEND ?? 'swiftshader';
const graphicsOptions = {
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  vulkan: ['--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface'],
};
if (!Object.hasOwn(graphicsOptions, webglBackend)) {
  throw new Error(`Unsupported E2E_WEBGL_BACKEND: ${webglBackend}`);
}
const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } });
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', ...graphicsOptions[webglBackend]],
});

const results = [];
const errors = [];
const warnings = [];
let page;

const outputDir = 'test-results/e2e';
await fs.mkdir(outputDir, { recursive: true });

const snapshot = () => page.evaluate(() => window.__app.snapshot());
const distance = (s) => Math.hypot(...s.camera.map((v, i) => v - s.target[i]));
const delta = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

async function waitForCondition(fn, arg = undefined, timeout = 60000) {
  await page.waitForFunction(fn, arg, { timeout });
}

async function capturePng(filePath, fullPage = false) {
  await page.evaluate(() => {
    window.__app.setPaused(true);
    window.__app.renderNow();
  });
  try {
    await page.screenshot({ path: filePath, fullPage, animations: 'disabled', timeout: 240000 });
  } finally {
    await page.evaluate(() => window.__app.setPaused(false));
  }
}

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, status: 'pass' });
    console.log('PASS', name);
  } catch (e) {
    // Name the failing line: several checks share the same wait helpers and messages.
    const at = e.stack?.split('\n').find((l) => l.includes('test-browser.mjs'))?.trim() ?? '';
    results.push({ name, status: 'fail', error: `${e.message} ${at}`.trim() });
    console.error('FAIL', name, e.stack ?? e.message);
  }
}

function monitor(p) {
  // Software WebGL renders a frame every few seconds, and Playwright's click/tap checks wait on frames.
  p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error('BROWSER', e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.error('CONSOLE', m.text());
    }
    if (m.type() === 'warning') warnings.push(m.text());
  });
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
}

async function ready(p) {
  try {
    await p.waitForFunction(() => window.__app?.snapshot().frameCount > 5, {}, { timeout: 120000 });
  } catch (e) {
    await p.screenshot({ path: join(outputDir, 'startup-error.png'), timeout: 60000 }).catch(() => {});
    console.error(errors);
    throw e;
  }
}

/** The page opens with the camera tour and the day cycle running; the checks need a still scene. */
async function stopIntroMotion(p) {
  const s = await p.evaluate(() => window.__app.snapshot());
  assert.equal(s.touring, true, 'camera tour runs on first load');
  assert.equal(s.solar.running, true, 'day cycle runs on first load');
  await p.locator('#tour-button').click();
  // On phones the Waktu panel starts folded, so press the cycle button directly.
  await p.locator('#solar-cycle').evaluate((b) => b.click());
  await p.locator('#solar-hour').evaluate((input) => {
    input.value = '10';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await p.waitForFunction(() => Math.abs(window.__app.snapshot().solar.hour - 10) < 0.01);
  await p.locator('#reset-camera').click();
}

try {
  page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  monitor(page);
  await page.goto('http://127.0.0.1:4173');
  await ready(page);
  await stopIntroMotion(page);

  await check('WebGL context, nine architectural parts + sixteen museum items, antialias and shadow map', async () => {
    const s = await snapshot();
    const coreParts = ['roof', 'body', 'pillars', 'stairs', 'doors', 'windows', 'ornaments', 'interior', 'rangkiang'];
    for (const id of coreParts) assert.ok(s.parts.includes(id), `missing architectural part ${id}`);
    assert.equal(s.parts.filter((id) => id.startsWith('museum')).length, 16);
    assert.equal(s.parts.length, 25);
    assert.equal(s.antialias, true);
    assert.equal(s.shadowEnabled, true);
    assert.deepEqual(s.shadowMap, [2048, 2048]);
    assert.ok(s.triangles > 1000);
  });

  await capturePng(join(outputDir, 'desktop.png'));

  await check('All nine architectural part buttons and museum exhibit buttons select, highlight and describe their component', async () => {
    for (const id of ['roof', 'body', 'pillars', 'stairs', 'doors', 'windows', 'ornaments', 'interior', 'rangkiang', 'museumSongket']) {
      await page.locator(id.startsWith('museum') ? '#tab-museum' : '#tab-architecture').click();
      await page.locator(`[data-part="${id}"]`).click();
      assert.equal((await snapshot()).selected, id);
      assert.ok((await page.locator('#detail-description').textContent()).length > 40);
    }
    await page.locator('#clear-selection').click();
    assert.equal((await snapshot()).selected, null);
    // Focusing interior or museum parts opens the roof; close it for the next checks.
    if ((await snapshot()).cutaway) await page.locator('#cutaway-button').click();
    await page.locator('#tab-architecture').click();
    await page.locator('#reset-camera').click();
  });

  await check('Bilingual translation toggle switches between Bahasa Indonesia (ID) and Baso Minang (MIN)', async () => {
    assert.equal((await snapshot()).lang, 'id');
    await page.locator('#lang-toggle').click();
    assert.equal((await snapshot()).lang, 'min');
    assert.equal(await page.locator('#mode-walk-label').textContent(), 'Bajalan');
    assert.equal(await page.locator('#time-presets [data-hour="17.75"]').textContent(), 'Sanjo');
    assert.equal(await page.locator('#tab-architecture .tab-name').textContent(), 'Arsitektur');
    await page.locator('[data-part="stairs"]').click();
    assert.equal(await page.locator('#detail-title').textContent(), 'Janjang Naiak');
    assert.ok((await page.locator('#detail-description').textContent()).includes('Janjang batu'));
    await capturePng(join(outputDir, 'minang-ui.png'));
    await page.keyboard.press('l');
    assert.equal((await snapshot()).lang, 'id');
    assert.equal(await page.locator('#detail-title').textContent(), 'Tangga Masuk');
    assert.equal(await page.locator('#mode-walk-label').textContent(), 'Jalan');
    assert.equal(await page.locator('#time-presets [data-hour="17.75"]').textContent(), 'Senja');
    await page.locator('#clear-selection').click();
  });

  await check('Sidebar tabs split architecture and museum parts, keyboard and selection follow', async () => {
    assert.equal(await page.locator('#tab-architecture').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#parts-list [data-part="roof"]').isVisible(), true);
    assert.equal(await page.locator('#parts-list [data-part="museumSongket"]').count(), 0);
    await page.locator('#tab-museum').click();
    assert.equal(await page.locator('#tab-museum').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#parts-list [data-part="museumSongket"]').isVisible(), true);
    assert.match(await page.locator('#tab-museum .tab-count').textContent(), /16/);
    await page.locator('#tab-museum').focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('#tab-architecture').getAttribute('aria-selected'), 'true');
    await page.locator('#reset-camera').click();
  });

  await check('Raycaster selection with a real mouse click on the stairs', async () => {
    await page.locator('[data-view="front"]').click();
    const p = await page.evaluate(() => window.__app.project('stairs'));
    await page.mouse.click(p.x, p.y);
    assert.equal((await snapshot()).selected, 'stairs');
    await page.locator('#clear-selection').click();
  });

  await check('Interior camera preset and cutaway roof toggle work via UI and keyboard', async () => {
    await page.locator('[data-view="interior"]').click();
    let s = await snapshot();
    assert.equal(s.view, 'interior');
    assert.equal(s.cutaway, false);
    assert.equal(s.roofVisible, true);
    assert.equal(s.ceilingVisible, true);
    await page.locator('#reset-camera').click();
    await page.locator('#cutaway-button').click();
    s = await snapshot();
    assert.equal(s.cutaway, true);
    assert.equal(s.roofVisible, false);
    assert.equal(s.ceilingVisible, false);
    await page.keyboard.press('c');
    s = await snapshot();
    assert.equal(s.cutaway, false);
    assert.equal(s.roofVisible, true);
    assert.equal(s.ceilingVisible, true);
  });

  await check('Mouse drag orbits; right drag pans; wheel zooms', async () => {
    await page.locator('#reset-camera').click();
    let before = await snapshot();
    const r = await page.locator('canvas').boundingBox();
    const x = r.x + r.width * 0.55;
    const y = r.y + r.height * 0.6;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 140, y + 30, { steps: 12 });
    await page.mouse.up();
    await waitForCondition(
      (prev) => Math.hypot(...window.__app.snapshot().camera.map((v, i) => v - prev[i])) > 2,
      before.camera
    );
    let after = await snapshot();
    assert.ok(delta(before.camera, after.camera) > 2);

    before = after;
    await page.mouse.move(x, y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(x + 65, y + 35, { steps: 8 });
    await page.mouse.up({ button: 'right' });
    await waitForCondition(
      (prev) => Math.hypot(...window.__app.snapshot().target.map((v, i) => v - prev[i])) > 0.1,
      before.target
    );
    after = await snapshot();
    assert.ok(delta(before.target, after.target) > 0.1);

    before = after;
    const prevDist = distance(before);
    await page.mouse.wheel(0, -240);
    await waitForCondition((d) => {
      const s = window.__app.snapshot();
      return Math.hypot(...s.camera.map((v, i) => v - s.target[i])) < d;
    }, prevDist);
    after = await snapshot();
    assert.ok(distance(after) < distance(before));
  });

  await check('UI zoom and reset', async () => {
    await page.locator('#reset-camera').click();
    const before = await snapshot();
    await page.locator('#zoom-in').click();
    assert.ok(distance(await snapshot()) < distance(before));
    await page.locator('#zoom-out').click();
    await page.locator('#reset-camera').click();
    const reset = await snapshot();
    // The orbit target sits a fixed height above the hall floor (main.ts: ORBIT_TARGET_Y).
    assert.equal(reset.target[0], 0);
    assert.ok(Math.abs(reset.target[1] - reset.orbitTargetY) < 1e-6, `target y=${reset.target[1]}`);
    assert.equal(reset.target[2], 0);
  });

  await check('Door opens and closes around its hinge, including keyboard D', async () => {
    await page.locator('[data-view="front"]').click();
    await page.locator('#door-button').click();
    await waitForCondition(() => window.__app.snapshot().doorAngle > 1.4);
    let s = await snapshot();
    assert.equal(s.doorOpen, true);
    assert.ok(s.doorAngle > 1.4);
    await capturePng(join(outputDir, 'door-open.png'));
    await page.keyboard.press('d');
    await waitForCondition(() => window.__app.snapshot().doorAngle < 0.03);
    s = await snapshot();
    assert.equal(s.doorOpen, false);
    assert.ok(s.doorAngle < 0.03);
  });

  await check('Night mode changes ambient, sun color/intensity and scene', async () => {
    const before = await snapshot();
    await page.locator('#time-presets [data-hour="20"]').click();
    await waitForCondition(() => window.__app.snapshot().nightMix > 0.95);
    const s = await snapshot();
    assert.equal(s.night, true);
    assert.ok(s.nightMix > 0.95);
    assert.ok(s.hemi < before.hemi);
    assert.ok(s.sun < before.sun);
    assert.notEqual(s.sunColor, before.sunColor);
    await capturePng(join(outputDir, 'night.png'));
  });

  await check('Lamp groups switch by intensity only: eleven lamps, no shader recompiles', async () => {
    let s = await snapshot();
    assert.equal(s.lampAuto, true);
    assert.equal(s.lampPositions.length, 11);
    assert.ok(s.lampIntensity.gantung > 0, 'auto lamps on at night');
    const programs = s.programs;
    await page.locator('#lamp-indoor').click();
    s = await snapshot();
    assert.equal(s.lampAuto, false);
    assert.equal(await page.locator('#lamp-auto').getAttribute('aria-pressed'), 'false');
    await waitForCondition(() => window.__app.snapshot().lampIntensity.gantung === 0);
    s = await snapshot();
    assert.equal(s.lampIntensity.tabung, 0);
    assert.ok(s.lampIntensity.taman > 0, 'outdoor group untouched');
    assert.equal(await page.locator('#lamp-indoor').getAttribute('aria-pressed'), 'false');
    await page.locator('[data-lamp="gantung"]').click();
    await waitForCondition(() => window.__app.snapshot().lampIntensity.gantung > 0);
    assert.equal(await page.locator('#lamp-indoor').getAttribute('aria-pressed'), 'mixed');
    await page.locator('#lamp-outdoor').click();
    await waitForCondition(() => window.__app.snapshot().lampLevels.jalan === 0);
    s = await snapshot();
    assert.equal(s.lampIntensity.taman, 0);
    assert.equal(s.lampPositions.length, 11);
    await waitForCondition((f) => window.__app.snapshot().frameCount >= f + 2, s.frameCount);
    assert.equal((await snapshot()).programs, programs, 'lamp toggles must not compile new shaders');
    await page.locator('#lamp-auto').click();
    await waitForCondition(() => window.__app.snapshot().lampIntensity.tabung > 0);
    assert.equal((await snapshot()).lampAuto, true);
  });

  await check('Exposure slider changes the renderer, keyboard accessible', async () => {
    await page.locator('#settings-button').click();
    assert.equal(await page.locator('#settings-button').getAttribute('aria-expanded'), 'true');
    await page.locator('#exposure').focus();
    await page.keyboard.press('Home');
    for (let i = 0; i < 18; i++) await page.keyboard.press('ArrowRight');
    assert.ok(Math.abs((await snapshot()).exposure - 1.4) < 0.01);
    await page.keyboard.press('Home');
    for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#settings-menu').isHidden(), true);
    await page.keyboard.press('n');
    await waitForCondition(() => window.__app.snapshot().nightMix < 0.05);
  });

  await check('Camera tour moves, stops from UI, and stops on manual camera input', async () => {
    await page.locator('#reset-camera').click();
    const before = await snapshot();
    await page.locator('#tour-button').click();
    await waitForCondition(
      (prev) => Math.hypot(...window.__app.snapshot().camera.map((v, i) => v - prev[i])) > 0.2,
      before.camera
    );
    assert.equal((await snapshot()).touring, true);
    assert.ok(delta(before.camera, (await snapshot()).camera) > 0.2);
    await page.locator('#tour-button').click();
    assert.equal((await snapshot()).touring, false);
    await page.locator('#tour-button').click();
    const r = await page.locator('canvas').boundingBox();
    await page.mouse.move(r.x + r.width * 0.5, r.y + r.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * 0.6, r.y + r.height * 0.3, { steps: 5 });
    await page.mouse.up();
    assert.equal((await snapshot()).touring, false);
  });

  // Walk mode. Software WebGL in CI may render only ~1 frame per second, and each frame
  // advances at most 50 ms of walking, so every step waits on a condition, never a duration.
  const walkSnap = () => page.evaluate(() => window.__app.walk.snapshot());
  const {doorZ,wallZ,floorTop,groundY}=await snapshot();
  const teleport = (x, z, yaw = 0) => page.evaluate((p) => window.__app.walk.teleport(...p), [x, z, yaw]);
  async function holdKey(code, condition, arg) {
    await page.keyboard.down(code);
    try {
      await waitForCondition(condition, arg, 300000);
    } finally {
      await page.keyboard.up(code);
    }
  }

  await check('Walk mode: J/button enters first person, WASD moves, closed door blocks, Esc restores orbit', async () => {
    await page.locator('#mode-walk').click();
    await waitForCondition(() => window.__app.snapshot().walking);
    let w = await walkSnap();
    assert.equal(w.active, true);
    assert.deepEqual([w.x, w.z, w.yaw], [0, 35, 0]); // spawn on the path, facing the house
    assert.equal(await page.locator('#zoom-in').isDisabled(), true);
    assert.equal(await page.locator('#mode-walk').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#mode-orbit').getAttribute('aria-pressed'), 'false');
    assert.ok(await page.locator('#gesture-hint kbd').count() > 0);
    assert.match(await page.locator('#gesture-hint').textContent(), /W\s*A\s*S\s*D/);
    assert.match(await page.locator('#context-label').textContent(), /Jalan/);
    await capturePng(join(outputDir, 'walk-entrance.png'));

    await page.locator('canvas').hover();
    await holdKey('KeyW', (threshold) => window.__app.walk.snapshot().z < threshold, 33.75);
    w = await walkSnap();
    assert.ok(w.z < 33.75 && Math.abs(w.x) < 1e-6, 'W walks straight towards the house');

    // From the porch, walking on stops at the closed door leaves
    // (hinge line + half the leaf + collider margin + player radius).
    const doorStop = doorZ + .03 + .02 + .3;
    await teleport(0,doorZ+2.5);
    await holdKey('KeyW', (z) => window.__app.walk.snapshot().z < z, doorStop+.01);
    await page.keyboard.down('KeyW');
    await waitForCondition((f) => window.__app.snapshot().frameCount >= f + 3, (await snapshot()).frameCount, 60000);
    await page.keyboard.up('KeyW');
    w = await walkSnap();
    assert.ok(Math.abs(w.z - doorStop) < 0.01, `stopped at the closed door, z=${w.z}`);
    // The porch floor is level with the hall floor; the red threshold rises above both.
    assert.ok(w.feet > floorTop - 0.01 && w.feet < floorTop + 0.3, `standing at the porch/threshold level, feet=${w.feet}`);

    await page.keyboard.press('Escape');
    await waitForCondition(() => !window.__app.snapshot().walking);
    const s = await snapshot();
    assert.equal(s.view, 'perspective');
    assert.ok(distance(s) > 12, 'orbit camera restored');
    assert.equal(await page.locator('#zoom-in').isDisabled(), false);
    assert.equal(await page.locator('#walk-hud').isHidden(), true);
    assert.equal(await page.locator('#mode-orbit').getAttribute('aria-pressed'), 'true');

    await page.keyboard.press('KeyJ');
    await waitForCondition(() => window.__app.snapshot().walking);
    await page.locator('[data-view="perspective"]').click();
    await waitForCondition(() => !window.__app.snapshot().walking);
  });

  await check('Walk mode: click opens the door, doorway veto, threshold, indoor light, part selection, debug', async () => {
    let restoreAutomaticLighting = false;
    try {
      await page.keyboard.press('KeyJ');
      await waitForCondition(() => window.__app.snapshot().walking);
      await teleport(0,doorZ+1.34);
      const r = await page.locator('canvas').boundingBox();
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      await page.mouse.click(cx, cy); // door leaf at the centre of the visitor's view
      await waitForCondition(() => window.__app.snapshot().doorAngle > 1.4);
      assert.equal((await snapshot()).doorOpen, true);

      await page.keyboard.press('KeyD'); // strafe, not the door shortcut, while walking
      assert.equal((await snapshot()).doorOpen, true);

      await teleport(0,doorZ); // in the doorway: closing would trap the visitor
      await page.locator('#door-button').click();
      await waitForCondition(() => window.__app.walk.snapshot().message !== '');
      assert.equal((await snapshot()).doorOpen, true);
      await waitForCondition(() => document.querySelector('#walk-hud').textContent.includes('»'));

      // Walk through the open porch and the level threshold into the main hall.
      await teleport(.25,wallZ+.60);
      // The threshold reaches past the inner wall face, so keep walking until off it.
      await holdKey('KeyW', (top) => { const w = window.__app.walk.snapshot(); return w.indoors && Math.abs(w.feet - top) < 0.01; }, floorTop);
      // Automatic lamps are off at noon. Switch the indoor group on explicitly.
      await page.locator('#lamp-indoor').click();
      restoreAutomaticLighting = true;
      await waitForCondition(() => {
        const scene = window.__app.snapshot();
        return scene.lampIntensity.gantung > 0 && scene.lampIntensity.tabung > 0;
      });
      const lighting = await snapshot();
      assert.equal(lighting.lampAuto, false);
      assert.equal(lighting.lampPositions.length, 11);
      assert.equal(lighting.lampIntensity.taman, 0);
      const w = await walkSnap();
      assert.ok(w.z < wallZ && Math.abs(w.feet - floorTop) < 0.01, `inside the hall on the floor, z=${w.z} feet=${w.feet}`);
      // The interior preset now starts in the centre aisle and faces down the
      // long axis, so the walkthrough screenshot checks the same useful view.
      await teleport(0,0,-Math.PI/2);
      await capturePng(join(outputDir, 'walk-interior.png'));

      // Stand directly in front of a human-scale vitrine and click its glass.
      await teleport(2.65*13.5/7.2,-.9*4.5/2.54,0); // museum layout is mapped from the legacy plan
      await page.mouse.click(cx, cy);
      await waitForCondition(() => window.__app.snapshot().selected === 'interior');

      // The collider debug view is only available with ?debug in the URL.
      await page.keyboard.press('Backquote');
      assert.equal((await walkSnap()).debug, false);
    } finally {
      if (restoreAutomaticLighting) await page.locator('#lamp-auto').click();
      if ((await snapshot()).walking) {
        await page.keyboard.press('Escape');
        await waitForCondition(() => !window.__app.snapshot().walking);
      }
      if ((await snapshot()).selected) await page.keyboard.press('Escape');
      if ((await snapshot()).doorOpen) {
        await page.locator('#door-button').click();
        await waitForCondition(() => window.__app.snapshot().doorAngle < 0.03);
      }
    }
  });

  await check('Walk mode: entering from the interior preset starts inside, language switch stays available', async () => {
    await page.locator('[data-view="interior"]').click();
    await page.keyboard.press('KeyJ');
    await waitForCondition(() => window.__app.snapshot().walking);
    const w = await walkSnap();
    assert.equal(w.indoors, true);
    assert.ok(Math.abs(w.x) < 0.02 && Math.abs(w.z) < 0.02, `starts at the central interior camera spot x=${w.x} z=${w.z}`);
    assert.equal(await page.locator('.view-switch button.active').count(), 0);

    await page.keyboard.press('KeyL');
    await waitForCondition(() => window.__app.snapshot().lang === 'min');
    assert.equal(await page.locator('#mode-walk').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('#context-label').textContent(), /Bajalan/);
    await page.keyboard.press('KeyL');
    await waitForCondition(() => window.__app.snapshot().lang === 'id');

    await page.locator('#mode-orbit').click();
    await waitForCondition(() => !window.__app.snapshot().walking);
    assert.equal((await snapshot()).view, 'interior');
    await page.locator('#reset-camera').click();
  });

  await check('Entrance regression: centre click, E, continuous straight aisle, calibrated FOV and real carving texture', async () => {
    await waitForCondition(() => window.__app.snapshot().ornamentPhotoLoaded);
    assert.equal((await snapshot()).ornamentPhotoError, '');
    await page.locator('#mode-walk').click();
    await page.keyboard.press('KeyE');
    assert.equal((await snapshot()).doorOpen, false, 'E cannot open a distant door');
    await teleport(0,doorZ+1.34);
    const r = await page.locator('canvas').boundingBox();
    await page.mouse.click(r.x+r.width/2, r.y+r.height/2);
    await waitForCondition(() => window.__app.snapshot().doorAngle > 1.4);
    assert.ok((await snapshot()).fov <= 52, 'walk vertical FOV is capped');
    await page.keyboard.press('KeyE');
    await waitForCondition(() => window.__app.snapshot().doorAngle < 0.01);
    await page.keyboard.press('KeyE');
    await waitForCondition(() => window.__app.snapshot().doorAngle > 1.4);
    await holdKey('KeyW', () => window.__app.walk.snapshot().z < 1.8);
    const p = await walkSnap();
    assert.ok(Math.abs(p.x)<0.01 && p.indoors, 'walk through the whole entrance without sidestepping');
    assert.ok(Math.abs(p.eyeY-p.feet-1.64)<0.03, 'human eye height maintained');
    await capturePng(join(outputDir, 'walk-clear-aisle.png'));
    await teleport(0,wallZ-.45, -0.7);
    await capturePng(join(outputDir, 'walk-human-scale.png'));
    await page.setViewportSize({width:1920,height:800});
    await waitForCondition(() => window.__app.snapshot().fov < 52);
    const rect=await page.locator('canvas').boundingBox();
    const vfov=(await snapshot()).fov;
    assert.ok(2*Math.atan(Math.tan(vfov*Math.PI/360)*rect.width/rect.height)*180/Math.PI<=85.1);
    await page.setViewportSize({width:1440,height:960});
    await page.keyboard.press('Escape');
    await page.locator('#door-button').click();
    await waitForCondition(() => window.__app.snapshot().doorAngle < 0.01);
  });

  await check('Kolong: preset view and walking under the raised floor', async () => {
    await page.locator('[data-view="kolong"]').click();
    const s = await snapshot();
    assert.equal(s.view, 'kolong');
    assert.ok(s.camera[1] < s.kolongClear, `kolong camera below the beams, y=${s.camera[1]}`);

    await page.keyboard.press('KeyJ');
    await waitForCondition(() => window.__app.snapshot().walking);
    // Without a level hint a teleport lands on the floor; with feet = 0 it lands in the kolong.
    await page.evaluate(() => window.__app.walk.teleport(5, 2, 0));
    let w = await walkSnap();
    assert.ok(w.indoors && Math.abs(w.feet - floorTop) < 0.01, `teleport without hint lands on the floor, feet=${w.feet}`);
    await page.evaluate(() => window.__app.walk.teleport(5, 2, 0, 0));
    await page.locator('canvas').hover();
    await holdKey('KeyW', () => window.__app.walk.snapshot().z < 1.5);
    w = await walkSnap();
    assert.ok(w.feet < groundY + 0.05 && !w.indoors, `walking in the kolong, feet=${w.feet} indoors=${w.indoors}`);
    await page.keyboard.press('Escape');
    await waitForCondition(() => !window.__app.snapshot().walking);
    await page.locator('#reset-camera').click();
  });

  await check('Help dialog and seven licensed reference photos work in the production build', async () => {
    await page.locator('#help-button').click();
    assert.equal(await page.locator('#help-dialog').evaluate((e) => e.open), true);
    await page.keyboard.press('Escape');
    await page.locator('#references-button').click();
    await page.waitForFunction(() =>
      [...document.querySelectorAll('#reference-gallery img')].every((i) => i.complete && i.naturalWidth > 0)
    );
    assert.equal(await page.locator('#reference-gallery img').count(), 7);
    const plan = await page.request.get(await page.locator('#ref-plan').evaluate(link => link.href));
    assert.equal(plan.status(), 200);
    assert.match(await plan.text(), /<title>PDIKM main gallery/);
    await page.locator('#references-dialog .dialog-close').click();
    const response = await page.request.get('http://127.0.0.1:4173/references/sources.md');
    assert.equal(response.status(), 200);
    assert.ok((await response.text()).includes('CC BY-SA'));
  });

  await check('Eight camera presets, cutaway view, and full model screenshots', async () => {
    await page.evaluate(() => document.body.classList.add('capture'));
    try {
      await waitForCondition(
        (prev) => window.__app.snapshot().frameCount >= prev + 2,
        (await snapshot()).frameCount
      );
      for (const view of ['front', 'side', 'back', 'perspective', 'masuk', 'interior', 'kolong', 'ukiran']) {
        await page.evaluate((v) => window.__app.screenshotView(v), view);
        await capturePng(join(outputDir, `${view}.png`));
      }
      await page.evaluate(() => {
        window.__app.screenshotView('perspective');
        window.__app.setCutaway(true);
      });
      await capturePng(join(outputDir, 'cutaway.png'));
    } finally {
      await page.evaluate(() => {
        window.__app.setCutaway(false);
        window.__app.screenshotView('perspective');
        document.body.classList.remove('capture');
      });
    }
  });

  for (const [width, height, label] of [
    [1366, 768, 'laptop'],
    [768, 1024, 'tablet'],
  ]) {
    await check(`Responsive ${label} ${width}×${height}`, async () => {
      await page.setViewportSize({ width, height });
      await page.locator('#reset-camera').click();
      await waitForCondition(
        (prev) => window.__app.snapshot().frameCount >= prev + 2,
        (await snapshot()).frameCount
      );
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      const b = await page.locator('#door-button').boundingBox();
      assert.ok(b.y + b.height <= height);
      await capturePng(join(outputDir, `${label}.png`));
    });
  }

  await page.close();

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  page = await mobile.newPage();
  monitor(page);
  await page.goto('http://127.0.0.1:4173');
  await ready(page);
  await stopIntroMotion(page);

  const client = await mobile.newCDPSession(page);
  const touch = async (type, points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points });

  await check('Phone 390×844: responsive layout, tap selection and touch UI', async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator('#mode-walk').isDisabled(), true, 'walk mode needs a keyboard');
    assert.equal(await page.locator('#mode-walk-note').isVisible(), true);
    await page.locator('[data-part="roof"]').tap();
    assert.equal((await snapshot()).selected, 'roof');
    await page.locator('#clear-selection').tap();
    await page.locator('#door-button').tap();
    await waitForCondition(() => window.__app.snapshot().doorAngle > 1.4);
    assert.ok((await snapshot()).doorAngle > 1.4);
    await page.locator('#door-button').tap();
    await waitForCondition(() => window.__app.snapshot().doorAngle < 0.03);
    await capturePng(join(outputDir, 'mobile.png'), true);
  });

  await check('One-finger touch orbit', async () => {
    await page.locator('#reset-camera').tap();
    const r = await page.locator('canvas').boundingBox();
    const x = r.x + r.width * 0.5;
    const y = r.y + r.height * 0.55;
    const before = await snapshot();
    await touch('touchStart', [{ x, y, id: 1 }]);
    for (let i = 1; i <= 10; i++) await touch('touchMove', [{ x: x + i * 7, y: y + i, id: 1 }]);
    await touch('touchEnd', []);
    await waitForCondition(
      (prev) => Math.hypot(...window.__app.snapshot().camera.map((v, i) => v - prev[i])) > 1,
      before.camera
    );
    assert.ok(delta(before.camera, (await snapshot()).camera) > 1);
  });

  await check('Two-finger pinch zoom and two-finger pan', async () => {
    await page.locator('#reset-camera').tap();
    const r = await page.locator('canvas').boundingBox();
    const x = r.x + r.width * 0.5;
    const y = r.y + r.height * 0.6;
    const before = await snapshot();
    await touch('touchStart', [
      { x: x - 30, y, id: 1 },
      { x: x + 30, y, id: 2 },
    ]);
    for (let i = 1; i <= 8; i++) {
      await touch('touchMove', [
        { x: x - 30 - i * 4, y, id: 1 },
        { x: x + 30 + i * 4, y, id: 2 },
      ]);
    }
    await touch('touchEnd', []);
    await waitForCondition((d) => {
      const s = window.__app.snapshot();
      return Math.hypot(...s.camera.map((v, i) => v - s.target[i])) < d;
    }, distance(before));
    const zoomed = await snapshot();
    assert.ok(distance(zoomed) < distance(before));

    await touch('touchStart', [
      { x: x - 30, y, id: 1 },
      { x: x + 30, y, id: 2 },
    ]);
    for (let i = 1; i <= 8; i++) {
      await touch('touchMove', [
        { x: x - 30 + i * 3, y: y + i * 2, id: 1 },
        { x: x + 30 + i * 3, y: y + i * 2, id: 2 },
      ]);
    }
    await touch('touchEnd', []);
    await waitForCondition(
      (prev) => Math.hypot(...window.__app.snapshot().target.map((v, i) => v - prev[i])) > 0.1,
      zoomed.target
    );
    assert.ok(delta(zoomed.target, (await snapshot()).target) > 0.1);
  });

  await check('Small phone 360×740 and landscape 844×390', async () => {
    for (const [width, height] of [
      [360, 740],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.locator('#reset-camera').tap();
      await waitForCondition(
        (prev) => window.__app.snapshot().frameCount >= prev + 2,
        (await snapshot()).frameCount
      );
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await capturePng(join(outputDir, `mobile-${width}x${height}.png`), true);
    }
  });

  await check('No browser errors or failed resource requests', async () => assert.deepEqual(errors, []));

  const stats = await snapshot();
  await fs.writeFile(
    join(outputDir, 'results.json'),
    JSON.stringify(
      {
        testedAt: new Date().toISOString(),
        browser: browser.version(),
        renderer: `Chromium headless / ${webglBackend}; touch emulated through CDP`,
        results,
        errors,
        warnings,
        stats,
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}

if (results.some((r) => r.status === 'fail')) process.exitCode = 1;
