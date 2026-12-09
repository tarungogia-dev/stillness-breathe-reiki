const CACHE='stillness-v4';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./portrait.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
function inboxDB(){return new Promise((res,rej)=>{const r=indexedDB.open('stillness-sanctuary',2);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('items')){const st=d.createObjectStore('items',{keyPath:'id'});st.createIndex('created','created');}
    if(!d.objectStoreNames.contains('inbox'))d.createObjectStore('inbox',{keyPath:'id'});};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.pathname.endsWith('/share-target')){
    e.respondWith((async()=>{
      try{const fd=await e.request.formData();const d=await inboxDB();
        const entries=[];const files=fd.getAll('media').filter(f=>f&&f.size);
        const base={title:fd.get('title')||'',text:fd.get('text')||'',url:fd.get('url')||'',at:Date.now()};
        if(files.length)files.forEach((f,i)=>entries.push({id:'s'+Date.now()+'-'+i,...base,blob:f,mime:f.type,name:f.name}));
        else if(base.text||base.url)entries.push({id:'s'+Date.now(),...base});
        await new Promise((res,rej)=>{const t=d.transaction('inbox','readwrite');entries.forEach(x=>t.objectStore('inbox').put(x));t.oncomplete=res;t.onerror=()=>rej(t.error);});
      }catch(err){}
      return Response.redirect('./index.html?shared=1',303);
    })());
    return;
  }
  if(e.request.method!=='GET'||e.request.url.endsWith('.mp3'))return;
  e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});return r;}).catch(()=>caches.match(e.request).then(m=>m||caches.match('./index.html'))));
});
