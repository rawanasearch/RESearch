/* RESearch Service Worker v4: Network-first for live freshness, offline app-shell fallback, query-param resilient. */
const V="res-v183",SHELL=["./","index.html","style.css","app.js","manifest.json","icon-192.png","icon-512.png","opensearch.xml","privacy.html","terms.html","config.js","API.md"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
/* Speed (Google Core Web Vitals): app.js (~560KB, never loaded by index.html)
   and API.md are trimmed from the precache so phones do not download them. */
["app.js","API.md","style.css"].forEach(x=>{const i=SHELL.indexOf(x);if(i>=0)SHELL.splice(i,1);});
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin||u.pathname.endsWith("data.json"))return;
  if(r.mode==="navigate"){
    /* Network-first for freshness; >2.5s (Google LCP good threshold) serve the
       cached shell instantly while the cache keeps updating in background. */
    const net=fetch(r,{cache:"no-cache"}).then(res=>{
      if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put("index.html",cp));}
      return res;
    });
    e.waitUntil(net.catch(()=>{}));
    e.respondWith((async()=>{
      const cached=await caches.match("index.html");
      if(!cached)return net.catch(()=>caches.match("index.html"));
      const slow=new Promise(res=>setTimeout(()=>res(null),2500));
      const winner=await Promise.race([net.catch(()=>null),slow]);
      return winner||cached;
    })());
    return;
  }
  /* Static assets: stale-while-revalidate (instant repeat visits, fresh in background). */
  const net=fetch(r,/\.(?:html|js|css|json)$/.test(u.pathname)?{cache:"no-cache"}:undefined).then(async res=>{
    if(res.ok){const c=await caches.open(V);await c.put(r,res.clone());}
    return res;
  });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(caches.match(r).then(cached=>cached||net.catch(()=>caches.match("index.html"))));
});
