const files=["apps/eight/index.html","orbit-mission-control.js","orbit-mission-control.css","apps/foundry/index.html","apps/foundry/engine.mjs","apps/foundry/foundry.mjs","apps/foundry/foundry.css","orbit-dashboard.js","orbit-dashboard.css","owner.html","owner.js","updates.html","nexus-share.jpg","nexus-launch.js","nexus-launch.css","apps/frontier/index.html","apps/frontier/engine.js","apps/frontier/app.js","apps/frontier/style.css","build.json","apps/expedition/index.html","apps/expedition/engine.js","apps/expedition/app.js","apps/expedition/style.css","orbit-lineups.js","orbit-lineups.css","apps/hyper-suite/index.html","orbit-mega-features.css","orbit-mega-features.js","apps/dead-signal/app.css","apps/dead-signal/app.js","apps/dead-signal/audio.js","apps/dead-signal/data.js","apps/dead-signal/engine.js","apps/dead-signal/favicon.svg","apps/dead-signal/fonts/barlow-500.ttf","apps/dead-signal/fonts/barlow-600.ttf","apps/dead-signal/fonts/barlow-700.ttf","apps/dead-signal/fonts/dm-sans-400.ttf","apps/dead-signal/fonts/dm-sans-600.ttf","apps/dead-signal/fonts/plex-mono-400.ttf","apps/dead-signal/images/arena-floor.jpg","apps/dead-signal/images/dead-signal-hero.jpg","apps/dead-signal/index.html","apps/riftbound/index.html","missions.html","missions.js","missions.css","apps/arcade/arcade-premium.js","apps/arcade/arcade-premium.css","apps/musicbook.js","apps/musicbook.css","account.js", "apple-touch-icon.png", "apps/arcade/arcade-pro.js", "apps/arcade/arcade.js", "apps/arcade/index.html", "apps/arcade2/index.html", "apps/arena2/index.html", "apps/builds/builds.js", "apps/builds/guide.js", "apps/builds/index.html", "apps/builds/painter-core.js", "apps/builds/painter.html", "apps/builds/painter.js", "apps/builds/palette.js", "apps/calculator/index.html", "apps/chess/auth-config.js", "apps/chess/chess-pro.js", "apps/chess/index.html", "apps/chess/stockfish-19-lite.js", "apps/chess/stockfish-19-lite.wasm", "apps/christmas/index.html", "apps/drift/flight.js", "apps/drift/game.js", "apps/drift/index.html", "apps/drift/maps.js", "apps/four/FourNums_Offline.html", "apps/four/archive/index.html", "apps/four/bank.js", "apps/four/builder/index.html", "apps/four/catalog.js", "apps/four/challenges.js", "apps/four/coach.js", "apps/four/desk.js", "apps/four/desk/index.html", "apps/four/engine.js", "apps/four/extras.js", "apps/four/friends/index.html", "apps/four/game.js", "apps/four/index.html", "apps/four/leaderboard/index.html", "apps/four/orbit.css", "apps/four/orbit.js", "apps/four/packs.html", "apps/four/packs.js", "apps/four/packs/index.html", "apps/four/play/index.html", "apps/four/profiles.js", "apps/four/progress/index.html", "apps/four/scores.js", "apps/four/vault/100.tsv", "apps/four/vault/12.tsv", "apps/four/vault/120.tsv", "apps/four/vault/144.tsv", "apps/four/vault/18.tsv", "apps/four/vault/200.tsv", "apps/four/vault/24.tsv", "apps/four/vault/256.tsv", "apps/four/vault/36.tsv", "apps/four/vault/48.tsv", "apps/four/vault/60.tsv", "apps/four/vault/72.tsv", "apps/four/vault/index.html", "apps/four/wide-catalog.js", "apps/games2/index.html", "apps/keystory/apple-touch-icon.png", "apps/keystory/favicon.ico", "apps/keystory/favicon.png", "apps/keystory/index.html", "apps/keystory/keystory-config.js", "apps/keystory/keystory-pro.js", "apps/lab/index.html", "apps/lab2/index.html", "apps/mega/index.html", "apps/music/index.html", "apps/night.css", "apps/nile/auth.js", "apps/nile/curation.js", "apps/nile/firebase-config.js", "apps/nile/index.html", "apps/studio/index.html", "apps/summit/game.js", "apps/summit/index.html", "apps/summit/range.js", "apps/summit/set.js", "apps/trivia/index.html", "apps/vault/index.html", "apps/voxel/engine.js", "apps/voxel/index.html","apps/voxel/fallback.html","apps/voxel/fallback.js", "apps/voxel/jszip.min.js", "apps/voxel/three.min.js", "apps/voxel/voxel-pro.js", "apps/voxel/voxel.css", "apps/wordwise/index.html", "apps/wordwise/wordwise-pro.js", "apps/zen/index.html", "arena.html", "arena.js", "cosmos.js", "favicon.ico", "favicon.png", "favicon.svg", "hub.css", "icon-192.png", "icon-512.png", "index.html", "orbit-plus-features.css", "orbit-plus-features.js", "orbit-quality.js", "session-tools.js", "sunmill.jpg"];
const scope=self.registration.scope,cacheName='nexus-shell-orbit-80-field-pay'
const link=p=>new URL(p.replace(/(^|\/)index\.html$/,'$1'),scope).href
const names=new Map()
for(const f of files){
 names.set(f,f)
 if(f.endsWith('/index.html')||f==='index.html'){
  names.set(f.slice(0,-10),f)
  names.set(f.slice(0,-11),f)
 }else if(f.endsWith('.html'))names.set(f.slice(0,-5),f)
}
const core=["apps/eight/index.html","orbit-mission-control.js","orbit-mission-control.css","apps/foundry/index.html","apps/foundry/engine.mjs","apps/foundry/foundry.mjs","apps/foundry/foundry.css",'orbit-dashboard.js','orbit-dashboard.css','nexus-launch.js','nexus-launch.css','index.html','account.js','hub.css','orbit-lineups.css','orbit-lineups.js','orbit-plus-features.js','orbit-plus-features.css','orbit-quality.js','cosmos.js','orbit-mega-features.js','orbit-mega-features.css','favicon.svg','sunmill.jpg','build.json']
function cacheable(r){return r.ok&&r.type!=='opaque'&&r.type!=='opaqueredirect'&&r.status===200}
function staticCopy(r){return r.redirected?new Response(r.body,{headers:r.headers,status:r.status,statusText:r.statusText}):r}
async function fill(paths,strict=false){const cache=await caches.open(cacheName),queue=paths.slice();await Promise.all(Array.from({length:5},async()=>{while(queue.length){const f=queue.shift();try{if(!strict&&await cache.match(link(f)))continue;const res=await fetch(link(f),{cache:'reload'});if(!cacheable(res))throw Error(f);await cache.put(link(f),staticCopy(res))}catch(e){if(strict)throw e}}}))}
self.addEventListener('install',e=>e.waitUntil((async()=>{await fill(core,true);await self.skipWaiting()})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 // Delete only superseded Orbit shell caches. Browser/account save storage is untouched.
 for(const k of await caches.keys())if(k.startsWith('nexus-shell-')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
 for(const c of await self.clients.matchAll({type:'window'}))c.postMessage({type:'ORBIT_SHELL_UPDATED',build:'80-field-pay'})
})()))
let warming=null
self.addEventListener('message',e=>{if(e.data?.type==='ORBIT_WARM_CACHE'){warming=warming||fill(files,false).finally(()=>{warming=null});e.waitUntil(warming)}})
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(scope)||req.headers.has('range'))return
 const url=new URL(req.url),path=req.url.slice(scope.length).split('?')[0]
 // These bypass the shell cache: repair, config, account API, session APIs, service worker.
 if(path.startsWith('api/')||['refresh','refresh.html','cloud-check','cloud-check.html','google-config.json','sw.js'].includes(path))return
 if(req.mode==='navigate'&&/(^|\/)index\.html$/.test(path)){url.pathname=url.pathname.slice(0,-10);e.respondWith(Response.redirect(url.href,308));return}
 const file=names.get(path)
 if(!file)return
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const cached=await cache.match(link(file))
  // Network-first navigations and root scripts prevent stale headers following redeployment.
  const fresh=req.mode==='navigate'||file.endsWith('.html')||file==='build.json'||file==='account.js'||file==='owner.js'||file==='hub.css'||file.startsWith('orbit-')||file.startsWith('nexus-launch.')||file.startsWith('apps/voxel/')||file.startsWith('apps/dead-signal/')||file.startsWith('apps/frontier/')||file.startsWith('apps/expedition/')||file.startsWith('apps/foundry/')||file.startsWith('apps/summit/')||file.startsWith('apps/drift/')||file.startsWith('apps/four/')||file.startsWith('apps/arcade/')
  if(!fresh&&cached)return cached
  try{const live=await fetch(req,{cache:'no-store'});if(cacheable(live)){try{await cache.put(link(file),staticCopy(live.clone()))}catch{}return live}if(!cached||live.status===404)return live}catch(e){if(!cached)throw e}
  if(file===path+'/index.html')return Response.redirect(link(path+'/')+url.search)
  return cached
 })())
})
