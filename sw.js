const C='wird-v13',F=['./','index.html','manifest.webmanifest','icon-180.png','icon-512.png','data/surahs.json','data/quran.json','fonts/amiri-quran-arabic-400-normal.woff2','fonts/amiri-arabic-700-normal.woff2','fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2','fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2','fonts/ibm-plex-sans-arabic-latin-400-normal.woff2','fonts/ibm-plex-sans-arabic-latin-700-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
/* session reminders sent by the wird-push server */
self.addEventListener('push',e=>{let m={};try{m=e.data.json()}catch(_){m={title:'وِرد',body:e.data?e.data.text():''}}
 e.waitUntil(self.registration.showNotification(m.title||'وِرد',{body:m.body||'حان وقت وِردك',icon:'icon-180.png',badge:'icon-180.png',tag:m.tag||'wird',lang:'ar',dir:'rtl',data:{url:'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l)if('focus' in c)return c.focus();return clients.openWindow('./')}))});
