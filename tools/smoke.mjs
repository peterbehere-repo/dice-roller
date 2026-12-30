import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = process.cwd();
const srv = http.createServer((req,res)=>{ let p=decodeURIComponent(req.url.split('?')[0]); if(p.endsWith('/'))p+='index.html';
  fs.readFile(path.join(root,p),(e,d)=>{ if(e){res.writeHead(404);res.end();return;} const ext=path.extname(p);
    res.writeHead(200,{'Content-Type':ext==='.html'?'text/html':ext==='.js'?'text/javascript':'application/octet-stream'}); res.end(d); }); });
await new Promise(r=>srv.listen(8099,'127.0.0.1',r));
const b=await puppeteer.launch({executablePath:'/usr/bin/chrome-headless-shell',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],defaultViewport:{width:720,height:480}});
const p=await b.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PAGEERROR '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('console '+m.text()); });
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function load(url){
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  for(let i=0;i<60;i++){ if(await p.evaluate(()=>document.querySelectorAll('#types button').length).catch(()=>0)) break; await wait(1000); }
  await wait(500);
}
await load('http://127.0.0.1:8099/staging/index.html?debug=1');
console.log('__test present:', await p.evaluate(()=>!!window.__test), ' __dbg:', await p.evaluate(()=>!!window.__dbg));
console.log('hooks global leak:', await p.evaluate(()=>['getHistory','isRolling','getActiveDice','stepOnce','world','CANNON'].filter(k=>k in window)));

// --- roll d20, time it
await p.evaluate(()=>document.querySelector("#types button[data-sides='20']").click());
let t0=Date.now();
await p.evaluate(()=>document.querySelector('#roll').click());
let done=false; for(let i=0;i<120;i++){ await wait(500); if(!(await p.evaluate(()=>__dbg().rolling))){done=true;break;} }
console.log('d20 roll done:',done,'wall ms',Date.now()-t0, JSON.stringify(await p.evaluate(()=>window.__test.getHistory()[0])));
console.log('geom check:', JSON.stringify(await p.evaluate(()=>window.__test.getGeomCheck())));
console.log('penetration:', await p.evaluate(()=>window.__test.checkPenetration()));

// --- dispose safety: roll again, confirm a die still renders + texture alive
t0=Date.now();
await p.evaluate(()=>document.querySelector('#roll').click());
for(let i=0;i<120;i++){ await wait(500); if(!(await p.evaluate(()=>__dbg().rolling))) break; }
const texInfo = await p.evaluate(()=>{ const d=__dbg().dice[0]; return { map: !!d.mesh.material.map, texUuid: d.mesh.material.map?.uuid, hasImage: !!d.mesh.material.map?.image, geoVerts: d.mesh.geometry.attributes.position.count }; });
console.log('after 2nd roll', JSON.stringify(texInfo), 'ms', Date.now()-t0);

// --- edges change while dice on table updates atlas
await p.evaluate(()=>{ const el=document.getElementById('edges'); el.value=0; el.dispatchEvent(new Event('input')); });
console.log('edges=0 map matches info.tex:', await p.evaluate(()=>{ const d=__dbg().dice[0]; return d.mesh.material.map === d.info.tex && d.mesh.geometry === d.info.geo; }));

// --- settings persistence
await p.evaluate(()=>{ for (const [id,v] of [['weight',325],['gravity',175],['momentum',450],['size',150]]) { const el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('input')); } });
await load('http://127.0.0.1:8099/staging/index.html?debug=1');
console.log('after reload:', JSON.stringify(await p.evaluate(()=>({w:document.getElementById('weight').value, g:document.getElementById('gravity').value, m:document.getElementById('momentum').value, s:document.getElementById('size').value, e:document.getElementById('edges').value, wl:document.getElementById('weightVal').textContent, dbg: { weight: __dbg().weight, edgeMode: __dbg().edgeMode, sizeMul: __dbg().sizeMul }}))));

// --- fog at max zoom: table must still be visible
await p.evaluate(()=>{ const {camera,controls}=__dbg(); const off=camera.position.clone().sub(controls.target).setLength(88); camera.position.copy(controls.target).add(off); controls.update(); });
await wait(600);
const shot = await p.screenshot({encoding:'base64'});
fs.writeFileSync('/tmp/fog-fixed-88.png', Buffer.from(shot,'base64'));
console.log('fog:', JSON.stringify(await p.evaluate(()=>({near:__dbg().scene.fog.near, far:__dbg().scene.fog.far}))));
console.log('errors:', JSON.stringify(errs));
await b.close(); srv.close(); process.exit(0);
