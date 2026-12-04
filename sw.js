const V='nq-v43';
const SHELL=['./','index.html','manifest.webmanifest','icon-192-v3.png','icon-512-v3.png','icon-180-v3.png'];
const DATA=['data/N5.json','data/N4.json','data/KAIWA.json','data/TANGO.json','data/K-N5.json','data/K-N4.json'];
self.addEventListener('install',e=>{e.waitUntil(Promise.all([caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))),caches.open('nq-data').then(c=>Promise.all(DATA.map(u=>fetch(u,{cache:'no-cache'}).then(r=>r.ok&&c.put(u,r)).catch(()=>{}))))]).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='nq-data'&&k!=='nq-font'&&k!=='nq-audio').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(0),ms))]);
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin===location.origin&&u.pathname.includes('/data/')){
  e.respondWith(caches.open('nq-data').then(async c=>{
   const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok)c.put(r,res.clone());return res});
   try{return await timeout(net,2000)}catch(_){const hit=await c.match(r,{ignoreSearch:true});return hit||net}
  }));return;
 }
 if(u.origin===location.origin&&u.pathname.includes('/audio/')&&u.pathname.endsWith('.mp3'))return;
 if(u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com')){
  e.respondWith(caches.open('nq-font').then(async c=>{const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}));return;
 }
 if(u.origin===location.origin){
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('index.html'))));
 }
});
