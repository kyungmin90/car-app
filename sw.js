// 오프라인 실행. 앱 파일을 하나라도 바꿔서 배포할 때는 아래 버전을 꼭 올린다. 올리지 않으면 폰에 새 파일이 가지 않는다
const VERSION='3';
// 같은 주소를 쓰는 다른 Pages 사이트의 캐시를 건드리지 않게 이름을 구분한다
const PRE='mycar-app-',CACHE=PRE+VERSION;
const FILES=['index.html','log.html','parts.html','stats.html','settings.html','fuel.html','fix.html','expense.html','odo.html','part.html','event.html',
  'css/app.css','js/calc.js','js/data.js','js/store.js','js/backup.js','js/notify.js','js/push.js','js/ui.js','js/form.js','js/home.js','js/log.js','js/parts.js','js/settings.js','js/stats.js',
  'fonts/PretendardVariable.woff2','img/malibu.webp','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/badge-96.png','manifest.webmanifest'];

// 새 버전은 받아 두기만 한다. 사용자가 업데이트를 누르거나 앱을 모두 닫으면 바뀐다
addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PRE)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener('message',e=>{if(e.data==='update')skipWaiting()});
addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const key=u.href===registration.scope?new URL('index.html',registration.scope).href:e.request;
  e.respondWith(caches.open(CACHE).then(c=>c.match(key,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});

// 푸시 알림. 내용은 push/send.js가 보낸다
addEventListener('push',e=>{let m={};try{m=e.data.json()}catch{}
  e.waitUntil(registration.showNotification(m.title||'내 차 관리',{body:m.body||'',tag:m.tag,icon:'icons/icon-192.png',badge:'icons/badge-96.png',data:m.url||'index.html'}))});
// 누르면 해당 화면을 연다. 입력하던 화면은 내용을 잃지 않게 그대로 두고 새로 연다
addEventListener('notificationclick',e=>{e.notification.close();
  let u=new URL(e.notification.data,registration.scope).href;if(!u.startsWith(registration.scope))u=registration.scope;
  e.waitUntil(clients.matchAll({type:'window'}).then(async cs=>{const c=cs.find(c=>/\/((index|log|parts|stats|settings)\.html)?([?#].*)?$/.test(c.url));
    if(c)try{await c.focus();if(await c.navigate(u))return}catch{}
    await clients.openWindow(u)}))});
