// This worker controls terminal.html only. The origin also hosts other apps.
const namespace = "ibmpc-terminal-";
const version = namespace+"1";
const here = new URL("./", self.location.href);
const entry = new URL("terminal.html", here).href;
const allowed = value => {
  try {
    const u = new URL(value,here);
    if(u.origin!==here.origin || !u.pathname.startsWith(here.pathname))return false;
    return /^(assets\/[^/]+\.(js|woff2?|css)|tk-lab\/[^/]+|tk-[^/]+\.(png|svg|webmanifest))$/.test(u.pathname.slice(here.pathname.length));
  } catch {return false;}
};

self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll([entry,"./tk-manifest.webmanifest","./tk-favicon.svg"]);
  await self.skipWaiting();
})()));

self.addEventListener("activate",e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(namespace)&&k!==version).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));

self.addEventListener("message",e=>{
  if(e.data?.type!=="warm"||!Array.isArray(e.data.urls)||!e.source?.url||new URL(e.source.url).pathname!==new URL(entry).pathname)return;
  const files=[...new Set(e.data.urls.filter(allowed))];
  e.waitUntil((async()=>{
    const cache=await caches.open(version);
    await Promise.all(files.map(async url=>{
      if(!await cache.match(url))await cache.add(url).catch(()=>null);
    }));
    e.source.postMessage({type:"terminal-ready"});
  })());
});

self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const page=req.mode==="navigate";
  if(page?new URL(req.url).pathname!==new URL(entry).pathname:!allowed(req.url))return;
  e.respondWith((async()=>{
    const cache=await caches.open(version);
    const key=page?entry:req;
    // Module requests can carry Origin while the URL used to prefetch them
    // has no request headers. Retry the original warm key for static assets
    // on servers with Vary: Origin. Keep all other Vary checks intact.
    let hit=await cache.match(key);
    if(!hit&&!page&&new URL(req.url).pathname.startsWith(here.pathname+"assets/")){
      const warm=await cache.match(req.url);
      if(warm?.headers.get("vary")?.trim().toLowerCase()==="origin")hit=warm;
    }
    if(hit&&!page)return hit;
    try {
      const res=await fetch(req);
      if(res.ok&&res.status===200)await cache.put(key,res.clone()).catch(()=>null);
      return res;
    } catch(err){if(hit)return hit;throw err;}
  })());
});
