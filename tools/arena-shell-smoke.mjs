import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';

const port = Number(process.env.ARENA_SMOKE_PORT??4192);
const screenshots = 'browser-tests/_current/arena-shell'+(port===4192?'':'-'+port);
const outDir = screenshots+'/dist';
await mkdir(screenshots,{recursive:true});
await build({logLevel:'error',build:{outDir},plugins:[{
  name:'private-shell-observation',
  transform(code,id){
    if(id.endsWith('/src/main.js'))return code+`
      window.__shellPosition=()=>pedestrian.model.position.toArray();
      window.__shellKeyCount=()=>pedestrian.keys.size;
      window.__shellPeeking=()=>vehiclePicker.renderCamera!==camera;
    `;
  },
}]});
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port,strictPort:true}});
const ws=spawn(process.execPath,['server/multiplayer.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
const endpointPromise=new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('WebSocket test server did not start')),10000);
  ws.on('error',error=>{clearTimeout(timer);reject(error);});
  let output='';
  ws.stdout.on('data',data=>{
    output+=data;
    const endpoint=output.match(/ws:\/\/127\.0\.0\.1:\d+\/ws/)?.[0];
    if(endpoint){clearTimeout(timer);resolve(endpoint);}
  });
});
let browser;
const errors=[];
async function throttleSoftwareRendering(page) {
  await page.addInitScript(() => {
    const native=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>native(()=>setTimeout(()=>callback(performance.now()),90));
  });
}
async function photo(page,name) {
  if(process.argv.includes('--shots'))await page.screenshot({path:screenshots+'/'+name+'.png',timeout:85000});
}
try {
  const endpoint=await endpointPromise;
  const executablePath=process.env.ARENA_CHROMIUM_BINARY;
  browser=await chromium.launch({
    ...(executablePath?{executablePath}:{channel:'chrome'}),
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  const url='http://127.0.0.1:'+port+'/';
  const desktop=await browser.newPage({viewport:{width:1080,height:680}});
  desktop.on('pageerror',error=>{errors.push(String(error));console.error('Desktop page error:',error.message);});
  await throttleSoftwareRendering(desktop);
  await desktop.goto(url,{waitUntil:'domcontentloaded'});
  const el=id=>desktop.locator('#'+id);
  await el('arenaCamera').waitFor({timeout:35000});
  assert.equal(await el('full-hud').isHidden(),true);
  assert.equal(await el('multiplayerPanel').isHidden(),true);
  await photo(desktop,'desktop-play');
  await el('arenaCamera').click();
  assert.equal(await el('full-hud').isVisible(),true);
  await el('day').click();
  assert.match(await el('day').textContent(),/Ночь/);
  await desktop.keyboard.press('Escape');
  assert.equal(await el('full-hud').isHidden(),true);
  await el('vehiclePickerToggle').click();
  assert.equal(await el('vehiclePickerList').locator('button').count(),19);
  await el('vehiclePickerSearch').fill('Golf');
  assert.equal(await el('vehiclePickerList').locator('button').count(),2);
  await desktop.locator('[data-vehicle-id="parked-golf-red"]').click();
  await el('vehiclePickerLook').click();
  assert.equal(await desktop.evaluate(()=>window.__shellPeeking()),true);
  await photo(desktop,'desktop-garage');
  await desktop.locator('[data-arena-page="friends"]').click();
  assert.equal(await el('vehiclePickerPanel').isHidden(),true);
  assert.equal(await desktop.evaluate(()=>window.__shellPeeking()),false);
  await el('mpServer').fill(endpoint);
  await el('mpNickname').fill('Тест гаража');
  await el('mpCreate').click();
  await el('mpLink').waitFor({timeout:15000});
  const link=new URL(await el('mpLink').inputValue());
  assert(link.searchParams.get('room'));
  await desktop.locator('[data-arena-page="play"]').click();
  assert.equal(await el('multiplayerPanel').isHidden(),true);
  assert.match(await el('multiplayerToggle').textContent(),/1\/2/);
  await el('multiplayerToggle').click();
  await el('mpLeave').click();
  await el('mpClose').click();
  assert.equal(await el('full-hud').isHidden(),true);
  await desktop.close();
  console.log('PASS desktop: compact settings, 19 cars/search, camera, garage → friends, room and invite');

  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  mobile.on('pageerror',error=>{errors.push(String(error));console.error('Mobile page error:',error.message);});
  await throttleSoftwareRendering(mobile);
  await mobile.goto(url,{waitUntil:'domcontentloaded'});
  await mobile.locator('#walk').tap({timeout:30000});
  const stick=mobile.locator('.arena-walk-stick');
  await stick.waitFor();
  const box=await stick.boundingBox();
  assert(box && box.width>=44);
  const cdp=await mobile.context().newCDPSession(mobile);
  const x=box.x+box.width/2,y=box.y+13;
  const from=await mobile.evaluate(()=>window.__shellPosition());
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await mobile.waitForFunction(from=>Math.hypot(...window.__shellPosition().map((p,i)=>p-from[i]))>.15,from,{timeout:13000});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(await mobile.evaluate(()=>window.__shellKeyCount()),0);
  await photo(mobile,'mobile-play');
  await mobile.locator('#vehiclePickerToggle').tap();
  const garage=mobile.locator('#vehiclePickerPanel');
  const g=await garage.boundingBox();
  assert(g && g.y>100 && Math.abs(g.y+g.height-844)<3 && g.width<=391);
  assert.notEqual(await mobile.evaluate(()=>document.activeElement?.id),'vehiclePickerSearch');
  await stick.waitFor({state:'hidden',timeout:12000});
  await photo(mobile,'mobile-garage');
  await mobile.locator('#vehiclePickerClose').tap();
  assert.equal(await garage.isHidden(),true);
  await stick.waitFor({state:'visible',timeout:12000});
  assert.deepEqual(errors,[]);
  console.log('PASS mobile: reachable bottom sheet, no forced keyboard, touch walking and release, no browser errors');
}finally{
  await browser?.close();
  ws.kill('SIGTERM');
  await new Promise(done=>server.httpServer.close(done));
}
