// Makes Hold'em coach work offline. It opens from the copy on the device, then the page asks it to check for a newer version.
// A new version is only taken when every file of it has arrived, so old and new files never mix.
// The version number is in index.html (data-v and the script addresses), app.js and the change log. test/engine.test.js checks they agree.
const CACHE='holdem-coach',FONTS='holdem-coach-fonts',BASE=new URL('./',self.location).href;
const FILES=['engine.js','ranges.js','charts.js','review.js','app.js','solved-0.js','solved-1.js','solved-2.js','spots.js','manifest.webmanifest','icons/icon-192.png','icons/apple-180.png'];
const keyOf=url=>{const u=new URL(url,BASE);u.search='';u.hash='';return u.href===BASE+'index.html'?BASE:u.href};
const get=async f=>{const r=await fetch(f,{cache:'no-cache'});if(!r.ok)throw Error(f);return r};
async function update(first){
  const c=await caches.open(CACHE),page=await get('./'),html=await page.clone().text(),old=await c.match(BASE);
  if(!first&&old&&await old.text()===html)return false;
  const v=(html.match(/data-v="([\d.]+)"/)||[])[1],got=await Promise.all(FILES.map(async f=>[keyOf(f),await get(`${f}?v=${v}`)]));
  if(!(await got.find(x=>x[0].endsWith('/app.js'))[1].clone().text()).includes(`VERSION='${v}'`))throw Error('mixed versions');
  for(const[k,r]of got)await c.put(k,r);await c.put(BASE,page);return true;
}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(update(true))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(update().then(async y=>{if(y)for(const p of await self.clients.matchAll())p.postMessage('updated')}).catch(()=>{}))});
async function answer(req,name,key){const c=await caches.open(name),old=await c.match(key);if(old)return old;const r=await fetch(req);if(name===FONTS&&(r.ok||r.type==='opaque'))c.put(key,r.clone());return r}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
  if(r.url.startsWith(BASE))e.respondWith(answer(r,CACHE,keyOf(r.url)));
  else if(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url))e.respondWith(answer(r,FONTS,r.url))});
