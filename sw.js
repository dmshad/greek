const VERSION='2026-12-28.1';
const CACHE='el-'+VERSION;
const FILES=['./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const page=await fetch('./index.html?v='+VERSION,{cache:'no-store'});
 if(!page.ok||!(await page.clone().text()).includes('window.APPV='+JSON.stringify(VERSION)))throw Error('Version mismatch');
 const cache=await caches.open(CACHE);
 await cache.addAll(FILES.map(u=>new Request(u,{cache:'reload'})));
 await cache.put('./',page.clone());
 await cache.put('./index.html',page);
})());});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('el-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('message',e=>{if(e.data==='skip')e.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||new URL(r.url).pathname.endsWith('version.json'))return;
 if(new URL(r.url).searchParams.has('u'))return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).catch(()=>r.mode==='navigate'?c.match('./index.html'):undefined))));});
