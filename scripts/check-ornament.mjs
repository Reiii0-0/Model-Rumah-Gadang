import {chromium} from '@playwright/test';
import {preview} from 'vite';
import {findChromiumExecutable} from './lib/find-chromium.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=await preview({preview:{host:'127.0.0.1',port:4176,strictPort:true}});
const browser=await chromium.launch({executablePath:findChromiumExecutable(),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],shots=[];
try {
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 page.on('pageerror',e=>errors.push(e.message));
 await fs.mkdir('evidence/ornament',{recursive:true});
 await page.goto('http://127.0.0.1:4176');
 await page.waitForFunction(()=>window.__app?.snapshot().ornamentHDLoaded);
 for(const view of ['front','side','back','perspective']) {
  await page.evaluate(v=>window.__app.screenshotView(v),view);await page.waitForTimeout(800);
  await page.evaluate(()=>{window.__app.setPaused(true);window.__app.renderNow()});
  await page.screenshot({path:`evidence/ornament/${view}.png`});shots.push(view);
  await page.evaluate(()=>window.__app.setPaused(false));
 }
 await page.evaluate(()=>{window.__app.walk.enter();window.__app.walk.teleport(-4,7.5,0)});await page.waitForTimeout(400);
 await page.evaluate(()=>{window.__app.setPaused(true);window.__app.renderNow()});
 const first=await page.screenshot({path:'evidence/ornament/close-front.png'});
 await page.waitForTimeout(400);await page.evaluate(()=>window.__app.renderNow());
 assert.ok(first.equals(await page.screenshot()),'fixed view must produce identical pixels');
 await page.evaluate(()=>{window.__app.walk.teleport(-4,7.5,.7);window.__app.renderNow()});
 await page.screenshot({path:'evidence/ornament/close-oblique.png'});
 await page.evaluate(()=>{window.__app.walk.exit();window.__app.setPaused(false)});
 for(const width of [768,390]) {
  await page.setViewportSize({width,height:960});await page.waitForTimeout(500);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`evidence/ornament/width-${width}.png`});
 }
 assert.deepEqual(errors,[]);
 const report={shots,errors,checks:['front/side/back/perspective','close and oblique','identical pixels at fixed camera across time','tablet and mobile overflow'],snapshot:await page.evaluate(()=>window.__app.snapshot()),renderer:'Chromium SwiftShader'};
 await fs.writeFile('evidence/ornament/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
} finally {await browser.close();await server.httpServer.close();}
