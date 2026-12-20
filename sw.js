/* RESearch Service Worker v4: Network-first for live freshness, offline app-shell fallback, query-param resilient. */
const V="res-v150",SHELL=["./","index.html","style.css","app.js","manifest.json","icon-192.png","icon-512.png","opensearch.xml","privacy.html","terms.html","config.js","API.md"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin||u.pathname.endsWith("data.json"))return;
  if(r.mode==="navigate"){
    e.respondWith(fetch(r,{cache:"no-cache"}).then(res=>{
      const cp=res.clone();caches.open(V).then(c=>c.put("index.html",cp));return res;
    }).catch(()=>caches.match("index.html")));
    return;
  }
  e.respondWith(fetch(r,/\.(?:html|js|css|json)$/.test(u.pathname)?{cache:"no-cache"}:undefined).then(res=>{
    if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}
    return res;
  }).catch(()=>caches.match(r).then(m=>m||caches.match("index.html"))));
});
