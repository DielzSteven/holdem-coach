// Makes Hold'em coach work offline. It opens from the copy on the device, then the page asks it to check
// for a newer version, which replaces all the files together. There is no version number to change here.
const CACHE='holdem-coach',FONTS='holdem-coach-fonts',FILES=['./','engine.js','app.js','manifest.webmanifest','icons/icon-192.png','icons/apple-180.png'],BASE=new URL('./',self.location).href;
const keyOf=url=>{const u=new URL(url,BASE);u.search='';u.hash='';return u.href===BASE+'index.html'?BASE:u.href};
const load=async()=>{const all=await Promise.all(FILES.map(async f=>{const r=await fetch(f,{cache:'no-cache'});if(!r.ok)throw Error(f);return[keyOf(f),r]}));return all};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{const c=await caches.open(CACHE);for(const[k,r]of await load())await c.put(k,r)})())});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const same=async(a,b)=>{if(!a)return false;const[x,y]=(await Promise.all([a.arrayBuffer(),b.arrayBuffer()])).map(v=>new Uint8Array(v));return x.length===y.length&&x.every((v,i)=>v===y[i])};
async function check(){const c=await caches.open(CACHE),got=await load();let diff=false;for(const[k,r]of got)if(!await same(await c.match(k),r.clone()))diff=true;
  if(diff){for(const[k,r]of got)await c.put(k,r);for(const p of await self.clients.matchAll())p.postMessage('updated')}}
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(check().catch(()=>{}))});
async function answer(req,name,key){const c=await caches.open(name),old=await c.match(key);if(old)return old;const r=await fetch(req);if(name===FONTS&&(r.ok||r.type==='opaque'))c.put(key,r.clone());return r}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
  if(r.url.startsWith(BASE))e.respondWith(answer(r,CACHE,keyOf(r.url)));
  else if(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url))e.respondWith(answer(r,FONTS,r.url))});
