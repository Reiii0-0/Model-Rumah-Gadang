import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { findChromiumExecutable } from './lib/find-chromium.mjs';

const site = new URL(process.argv[2] ?? 'http://localhost:4173/');
const output = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
const browser = await chromium.launch({
  executablePath: findChromiumExecutable(),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

try {
  const captures = [];
  for (const { name, width, height, view, hour, mobile } of [
    { name: 'desktop', width: 1440, height: 920, view: 'perspective', hour: 12 },
    { name: 'interior', width: 1440, height: 920, view: 'interior', hour: 12 },
    { name: 'night', width: 1440, height: 920, view: 'perspective', hour: 20 },
    { name: 'mobile', width: 390, height: 844, view: 'perspective', hour: 12, mobile: true },
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
      isMobile: Boolean(mobile),
      hasTouch: Boolean(mobile),
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const url = new URL(site);
    url.searchParams.set('view', view);
    const response = await page.goto(url.href);
    if (!response?.ok()) throw new Error(`Could not open ${url}: HTTP ${response?.status()}`);

    await page.locator('#viewport canvas').waitFor({ state: 'visible' });
    await page.waitForFunction(() => {
      const scene = window.__app?.snapshot();
      return scene?.frameCount > 8 && scene.ornamentPhotoLoaded && scene.ornamentHDLoaded;
    }, null, { timeout: 60000 });
    await page.locator('#solar-hour').evaluate((slider, value) => {
      slider.value = String(value);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }, hour);
    await page.waitForFunction((target) => (
      Math.abs(window.__app.snapshot().solar.hour - target) < 0.02
    ), hour);
    await page.evaluate(() => document.fonts.ready);
    if (errors.length) throw new Error(`Page errors for ${name}: ${errors.join(', ')}`);

    await page.evaluate(() => {
      window.__app.setPaused(true);
      window.__app.renderNow();
    });
    const image = await page.screenshot({
      type: 'jpeg', quality: 88, animations: 'disabled', timeout: 60000,
    });
    console.log(`Rendered ${name}`);
    captures.push({ name, image });
    await page.close();
  }

  await mkdir(output, { recursive: true });
  for (const { name, image } of captures) {
    await writeFile(join(output, `${name}.jpg`), image);
    console.log(`Captured ${name} from ${site.origin}`);
  }
} finally {
  await browser.close();
}
