import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/scratch/u10000/.cache/ms-playwright/chrome-headless-shell/linux-153.0.8010.52/chrome-headless-shell-linux64/chrome-headless-shell',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],env:{...process.env,LD_LIBRARY_PATH:'/scratch/u10000/tmp/debs/root/usr/lib/x86_64-linux-gnu'}});
const p = await b.newPage();
await p.goto('http://127.0.0.1:8077/index.html',{timeout:60000,waitUntil:'domcontentloaded'});
for(let i=0;i<30;i++){const n=await p.evaluate(()=>document.querySelectorAll('#types button').length); if(n)break; await new Promise(r=>setTimeout(r,1000));}
await p.evaluate(()=>document.querySelector("#types button[data-sides='20']").click());
for(let i=0;i<60;i++){const r=await p.evaluate(()=>__dbg().rolling); if(!r)break; await new Promise(r=>setTimeout(r,1000));}
await p.evaluate(()=>document.querySelector('#roll').click());
for(let i=0;i<40;i++){const ok=await p.evaluate(()=>{const w=__dbg().world; return w.bodies.every(x=>x.type!==1||(Math.abs(x.velocity.x)+Math.abs(x.velocity.y)+Math.abs(x.velocity.z))<0.01);}); if(ok)break; await new Promise(r=>setTimeout(r,1000));}
const info = await p.evaluate(()=>{
  const die=__dbg().dice.find(x=>x.sides===20); window.__die=die;
  return { normals: die.info.faceNormalsArr.map(n=>[n.x,n.y,n.z]), values: die.info.values };
});
// For each face i: place die with face i pointing UP and check readDie
const results=[];
for(let i=0;i<info.values.length;i++){
  const res = await p.evaluate((nrm)=>{
    const die=window.__die;
    const C=window.CANNON.CANNON? window.CANNON.CANNON.Quaternion : window.CANNON.Quaternion;
    const V=window.CANNON.Vec3;
    const n=new V(nrm[0],nrm[1],nrm[2]);
    // rotate local normal n to world up (0,1,0): q = (1+dot, cross(n,up))
    const dot=n.y;
    const cx=n.z*0-0*0, cy=0*0-n.x*0, cz=n.x*0-n.z*0; // cross(n,(0,1,0)) = (n.z*1? compute properly)
    // cross(n, up) where up=(0,1,0): (n.y*0 - n.z*1, n.z*0 - n.x*0, n.x*1 - n.y*0)
    const cross=[-n.z, 0, n.x];
    const q=new C(cross[0],cross[1],cross[2],1+dot);
    const ql=Math.sqrt(q.x*q.x+q.y*q.y+q.z*q.z+q.w*q.w);
    q.x/=ql;q.y/=ql;q.z/=ql;q.w/=ql;
    die.body.position.set(0,2,0);
    die.body.quaternion.copy(q);
    die.body.velocity.set(0,0,0); die.body.angularVelocity.set(0,0,0);
    die.body.sleepState=2;
    die.mesh.position.copy(die.body.position); die.mesh.quaternion.copy(q);
    const up=new V(0,1,0);
    let best=-Infinity,bi=0;
    die.info.faceNormalsArr.forEach((nrm2,j)=>{
      const wn=die.body.quaternion.vmult(new V(nrm2.x,nrm2.y,nrm2.z));
      const dot=die.info.downFacing? -wn.dot(up): wn.dot(up);
      if(dot>best){best=dot;bi=j;}
    });
    const rd = best>=0.95 ? die.info.values[bi] : null;
    const rdb = die.info.values[bi];
    return {clean: rd, closest: rdb};
  }, info.normals[i]);
  results.push({faceIdx:i, ...res});
}
console.log(JSON.stringify(results,null,1));
await b.close();
