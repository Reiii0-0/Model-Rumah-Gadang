import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from '@playwright/test';
import {PerspectiveCamera, Vector3} from 'three';
import {preview} from 'vite';
import {findChromiumExecutable} from './lib/find-chromium.mjs';

const dir='evidence/anjuang-study';
await fs.mkdir(dir,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4187,strictPort:true}});
const browser=await chromium.launch({executablePath:findChromiumExecutable(),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1366,height:850},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
  await page.goto('http://127.0.0.1:4187/?view=front');
  await page.waitForFunction(()=>window.__app?.snapshot().ornamentHDLoaded);
  const snap=()=>page.evaluate(()=>window.__app.snapshot());
  const settled=open=>page.waitForFunction(open=>window.__app.snapshot().windows.every(w=>w.open===open && (open?w.angle>1.35:w.angle===0)),open);
  const button=page.locator('#window-button');
  const canvas=page.locator('canvas');
  async function capture(view,name) {
    await page.evaluate(v=>{window.__app.screenshotView(v);window.__app.renderNow();},view);
    await canvas.screenshot({path:`${dir}/${name}.png`,timeout:60000});
  }
  for(const view of ['perspective','side','back','front']) await capture(view,view);
  await button.focus();await page.keyboard.press('Enter');await settled(false);
  await capture('front','front-closed');
  const s=await snap(), r=await canvas.boundingBox();
  const camera=new PerspectiveCamera(s.fov,r.width/r.height,.1,500);
  camera.position.fromArray(s.camera);camera.lookAt(new Vector3(...s.target));camera.updateMatrixWorld();
  const target=new Vector3(4.83*s.modelScaleXZ,3.30*s.modelScaleY+s.floorLift,s.wallZ-.14*s.modelScaleXZ).project(camera);
  await page.mouse.click(r.x+(target.x+1)*r.width/2,r.y+(1-target.y)*r.height/2);
  await page.waitForFunction(()=>window.__app.snapshot().windows.filter(w=>w.open).length===1);
  assert.equal(await button.getAttribute('aria-pressed'),'mixed');
  await button.click();await settled(true);
  await capture('interior','interior');
  await page.locator('#time-presets [data-hour="20"]').click();
  await page.waitForFunction(()=>window.__app.snapshot().nightMix>.99);
  await capture('perspective','night');
  await page.locator('#time-presets [data-hour="12"]').click();
  await page.waitForFunction(()=>window.__app.snapshot().nightMix<.01);
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [768,390]) {
    await page.setViewportSize({width,height:844});
    await button.tap();await settled(false);
    assert.equal(await button.getAttribute('aria-pressed'),'false');
    await button.tap();await settled(true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:`${dir}/width-${width}.png`,fullPage:true,timeout:60000});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: front/side/rear/interior, individual pick, keyboard, touch, mixed state, night, reduced motion, tablet/phone.',s.drawCalls,'draw calls and',s.triangles,'triangles (SwiftShader).');
} finally {await browser.close(); await server.httpServer.close();}
