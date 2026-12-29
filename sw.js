const V='shell-v1';
const FILES=['./','index.html','app.js','manifest.webmanifest','icon-192.png','icon-512.png','privacy.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('shell-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  const font=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(e.request.method!=='GET'||(u.origin!==location.origin&&!font))return;
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{
    if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(V).then(x=>x.put(e.request,c))}
    return res;
  })));
});
