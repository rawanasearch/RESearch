/* RESearch Service Worker v5 (res-v163): Google-style speed / mobile UX.
   - Precache only the real app shell. app.js (~560KB, never loaded by index.html)
     and API.md dropped: they wasted phone data/bandwidth on every install.
   - Navigations: network-first for freshness, but if the network takes >2.5s
     (Google LCP "good" threshold) serve the cached shell instantly and keep
     updating the cache in the background, so slow mobile data still opens fast.
   - Static assets (css/js/json/images): stale-while-revalidate - instant repeat
     visits from cache, fresh copy fetched in the background for next time. */
const V="res-v163",SHELL=["./","index.html","style.css","manifest.json","icon-192.png","icon-512.png","opensearch.xml","privacy.html","terms.html","config.js"];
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
  const net=fetch(r,/\.(?:html|js|css|json)$/.test(u.pathname)?{cache:"no-cache"}:undefined).then(async res=>{
    if(res.ok){const c=await caches.open(V);await c.put(r,res.clone());}
    return res;
  });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(caches.match(r).then(cached=>cached||net.catch(()=>caches.match("index.html"))));
});
