// Radio Hub offline cache. Site files are precached; OpenStreetMap tiles you view are kept for offline use.
const CACHE='radio-hub-8d974943fd';
const TILES='rh-tiles-v1', TILE_MAX=2500;
const PRECACHE=[
"./",
"hub/",
"index.html",
"hub/assets/gen.js",
"hub/assets/geo.js",
"hub/assets/hub-base.css",
"hub/assets/hub.css",
"hub/assets/hub.js",
"hub/assets/maps.js",
"hub/assets/study.js",
"hub/assets/tips.js",
"hub/data/Manatee_Amateur_Repeaters_Area_Only_OsmAnd.gpx",
"hub/data/Parrish_Radio_Towers_OSM_uMap.geojson",
"hub/data/pools/extra.json",
"hub/data/pools/fig/e5-1.png",
"hub/data/pools/fig/e6-1.png",
"hub/data/pools/fig/e6-2.png",
"hub/data/pools/fig/e6-3.png",
"hub/data/pools/fig/e7-1.png",
"hub/data/pools/fig/e7-2.png",
"hub/data/pools/fig/e7-3.png",
"hub/data/pools/fig/e9-1.png",
"hub/data/pools/fig/e9-2.png",
"hub/data/pools/fig/e9-3.png",
"hub/data/pools/fig/g7-1.png",
"hub/data/pools/fig/grol-3b1.png",
"hub/data/pools/fig/grol-3b2.png",
"hub/data/pools/fig/grol-3b3.png",
"hub/data/pools/fig/grol-3c4.png",
"hub/data/pools/fig/grol-3c5.png",
"hub/data/pools/fig/grol-3d10.png",
"hub/data/pools/fig/grol-3d11.png",
"hub/data/pools/fig/grol-3d6.png",
"hub/data/pools/fig/grol-3d7.png",
"hub/data/pools/fig/grol-3d8.png",
"hub/data/pools/fig/grol-3d9.png",
"hub/data/pools/fig/grol-3e12.png",
"hub/data/pools/fig/grol-3e13.png",
"hub/data/pools/fig/grol-3e14.png",
"hub/data/pools/fig/grol-3f15.png",
"hub/data/pools/fig/grol-3f16.png",
"hub/data/pools/fig/grol-3h17.png",
"hub/data/pools/fig/t-1.png",
"hub/data/pools/fig/t-2.png",
"hub/data/pools/fig/t-3.png",
"hub/data/pools/general.json",
"hub/data/pools/grol-e1.json",
"hub/data/pools/grol-e3.json",
"hub/data/pools/index.json",
"hub/data/pools/tech.json",
"hub/icons/icon-180.png",
"hub/icons/icon-192.png",
"hub/icons/icon-512.png",
"hub/index.html",
"hub/inventory.html",
"hub/lmr-toolkit.html",
"hub/manifest.webmanifest",
"hub/maps.html",
"hub/meshtastic.html",
"hub/study.html",
"hub/vendor/fonts/OFL-Barlow.txt",
"hub/vendor/fonts/OFL-IBM-Plex.txt",
"hub/vendor/fonts/barlow-condensed-latin-600-normal.woff2",
"hub/vendor/fonts/barlow-condensed-latin-700-normal.woff2",
"hub/vendor/fonts/ibm-plex-mono-latin-400-normal.woff2",
"hub/vendor/fonts/ibm-plex-mono-latin-500-normal.woff2",
"hub/vendor/fonts/ibm-plex-mono-latin-600-normal.woff2",
"hub/vendor/fonts/ibm-plex-sans-latin-400-normal.woff2",
"hub/vendor/fonts/ibm-plex-sans-latin-500-normal.woff2",
"hub/vendor/fonts/ibm-plex-sans-latin-600-normal.woff2",
"hub/vendor/fonts/ibm-plex-sans-latin-700-normal.woff2",
"hub/vendor/leaflet/images/layers-2x.png",
"hub/vendor/leaflet/images/layers.png",
"hub/vendor/leaflet/images/marker-icon-2x.png",
"hub/vendor/leaflet/images/marker-icon.png",
"hub/vendor/leaflet/images/marker-shadow.png",
"hub/vendor/leaflet/leaflet.css",
"hub/vendor/leaflet/leaflet.js"
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(PRECACHE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('radio-hub-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
let puts=0;
async function trimTiles(){const c=await caches.open(TILES);const k=await c.keys();if(k.length>TILE_MAX){for(const r of k.slice(0,k.length-TILE_MAX))await c.delete(r);}}
async function tile(req){
  const c=await caches.open(TILES);
  const hit=await c.match(req);
  if(hit)return hit;
  try{const res=await fetch(req);if(res&&res.ok&&res.type!=='opaque'){await c.put(req,res.clone());if(++puts%50===0)trimTiles();}return res;}
  catch(err){return new Response('',{status:504});}
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.hostname==='tile.openstreetmap.org'){e.respondWith(tile(req));return;}
  if(url.origin!==location.origin)return;
  // network first, so updates show on the next load; the cache is the offline fallback
  e.respondWith(caches.open(CACHE).then(async cache=>{
    try{
      // a navigation Request cannot be re-initialized, so refetch it by URL
      const res=await fetch(req.mode==='navigate'?new Request(req.url,{cache:'no-cache',credentials:'same-origin'}):new Request(req,{cache:'no-cache'}));
      if(res&&res.ok)cache.put(req,res.clone());
      return res;
    }catch(err){
      const hit=await cache.match(req,{ignoreSearch:true});
      if(hit)return hit;
      if(req.mode==='navigate'){const fb=await cache.match('hub/index.html');if(fb)return fb;}
      return new Response('Offline and not cached.',{status:503,headers:{'Content-Type':'text/plain'}});
    }
  }));
});
