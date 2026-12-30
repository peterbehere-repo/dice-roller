import puppeteer from 'puppeteer-core';
import {appendFileSync} from 'fs';
import {existsSync} from 'fs';
const exe=process.env.BROWSER_PATH||'/rool-drive/projects/harness/browser/chrome-headless-shell-linux64/chrome-headless-shell';
const env={...process.env,LD_LIBRARY_PATH:'/rool-drive/projects/harness/debs/root/usr/lib/x86_64-linux-gnu:/rool-drive/projects/harness/debs/root/usr/lib'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LOG='/rool-drive/projects/dice-roller/fairness-staging-log.jsonl';
const log=o=>{ const line=JSON.stringify(o); console.log(line); appendFileSync(LOG,line+'\n'); };
let b=null,p=null;
async function launch(){ if(b)try{await b.close();}catch{} b=null; b=await puppeteer.launch({executablePath:exe,args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],env}); }
async function fresh(){ for(let a=0;a<5;a++){ try{
  if(!b||!b.connected) await launch();
  if(p)try{await p.close();}catch{} p=null;
  p=await b.newPage();
  await p.goto('http://127.0.0.1:8077/staging/index.html',{timeout:60000,waitUntil:'domcontentloaded'});
  for(let i=0;i<30;i++){ if(await p.evaluate(()=>document.querySelectorAll('#types button').length)) break; await sleep(1000); }
  await p.evaluate(()=>document.querySelector("#types button[data-sides='20']").click());
  await sleep(1500); await p.evaluate(()=>window.setSimSpeed(8));
  for(let i=0;i<160;i++){ if(!await p.evaluate(()=>__dbg().rolling)) break; await sleep(500); }
  return;
}catch(e){ console.log('fresh retry',e.message); try{if(b)await b.close();}catch{} b=null; await sleep(3000);} } throw new Error('fresh failed'); }
async function ev(fn,arg){ for(let a=0;a<4;a++){ try{ return await p.evaluate(fn,arg); }catch(e){ console.log('ev retry',e.message); try{if(b)await b.close();}catch{} b=null; await fresh(); } } throw new Error('ev failed'); }
const counts={}; const N=100; let done=0;
log({start:Date.now(),N});
await fresh();
while(done<N){
  try{
    for(let i=0;i<160;i++){ if(!await ev(()=>__dbg().rolling)) break; await sleep(500); }
    await ev(()=>document.querySelector('#roll').click());
    for(let i=0;i<160;i++){
      const still=await ev(()=>__dbg().rolling);
      if(!still){
        const ok=await ev(()=>{const w=__dbg().world; return w.bodies.every(x=>x.type!==1||(Math.abs(x.velocity.x)+Math.abs(x.velocity.y)+Math.abs(x.velocity.z))<0.02);});
        if(ok) break;
      }
      await sleep(500);
    }
    const v=await ev(()=>{const d=__dbg().dice.find(x=>x.sides===20); return (d&&d.value!=null)?d.value:null;});
    log({n:done+1,v});
    if(v==null) counts.cocked=(counts.cocked||0)+1; else counts[v]=(counts[v]||0)+1;
    done++;
    if(done%25===0) log({progress:done,counts});
  }catch(e){ console.log('recover',e.message); try{if(b)await b.close();}catch{} b=null; p=null; await fresh(); }
}
log({FINAL:counts});
process.exit(0);
