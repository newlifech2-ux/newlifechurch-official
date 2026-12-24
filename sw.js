const CACHE='newlifechurch-official-v2';
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',event=>{
  event.waitUntil(
    caches.open(CACHE)
      .then(c=>Promise.all(CORE.map(u=>fetch(new Request(u,{cache:'reload'})).then(res=>{if(res.ok)return c.put(u,res);}))))
      .then(()=>self.skipWaiting())
  );
});
self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  // 頁面導覽：network-first 且繞過 HTTP 快取，確保新版連結即時到達；離線才用快取
  if(req.mode==='navigate'){
    event.respondWith(
      fetch(req,{cache:'no-store'})
        .then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',copy));return res;})
        .catch(()=>caches.match('./index.html'))
    );
    return;
  }
  // manifest 與圖示等同源資源：stale-while-revalidate，先給快取、背景更新
  event.respondWith(
    caches.match(req).then(hit=>{
      const network=fetch(req,{cache:'no-cache'}).then(res=>{
        if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}
        return res;
      }).catch(()=>hit);
      return hit||network;
    })
  );
});
