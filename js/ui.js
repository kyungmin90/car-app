// 하단 메뉴, 알림 메시지, 저장 공통 처리
const TABS=[['home','홈','index'],['log','기록','log'],['parts','소모품','parts'],['stats','통계','stats'],['more','설정','settings']];
document.body.insertAdjacentHTML('beforeend',(document.body.dataset.tab?`<nav aria-label="화면 이동"><div>${TABS.map(([k,l,f])=>`<a href="${f}.html" ${k===document.body.dataset.tab?'aria-current="page"':''}>${ic(k)}${l}</a>`).join('')}</div></nav>`:'')+'<div id="toast" role="status" hidden></div>');
let render=()=>{},tt,busy=false,upd=null;
// act는 [버튼 이름, 누르면 할 일]
function toast(m,act,ms=act?6000:2600){clearTimeout(tt);$('toast').innerHTML=`<span style="padding:10px 0">${esc(m)}</span>${act?`<button>${act[0]}</button>`:''}`;$('toast').hidden=false;
  if(act)$('toast').querySelector('button').onclick=act[1];
  tt=setTimeout(()=>{$('toast').hidden=true;askUpdate()},ms)}
const undo=old=>['되돌리기',async()=>{const ok=await change(()=>{S=JSON.parse(old)});render();toast(ok?'되돌렸습니다':FAIL);if(ok)Backup.auto()}];
const FAIL='저장하지 못했습니다. 폰의 저장 공간을 확인해 주세요';
// 데이터를 바꾸고 저장. to가 있으면 그 화면으로 이동한 뒤 메시지를 보여준다. 저장 중에 두 번 눌러도 한 번만 처리한다
async function commit(m,fn,to,photos){if(busy)return;busy=true;const old=await change(fn,photos);
  if(old&&to){try{sessionStorage.setItem('mycar-msg',JSON.stringify([m,old]))}catch{}go(to);return}
  busy=false;render();if(old){toast(m,undo(old));Backup.auto()}else toast(FAIL)}
function show(fn){render=fn;fn();try{const x=JSON.parse(sessionStorage.getItem('mycar-msg'));sessionStorage.removeItem('mycar-msg');if(x)toast(x[0],undo(x[1]));else sweep().catch(()=>{})}catch{}}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
// 앱을 다시 앞으로 가져오면 오늘 날짜와 저장된 기록으로 다시 그린다. 입력 중에는 건드리지 않는다
const refresh=async()=>{if(!document.body.dataset.tab||document.activeElement?.matches('input,select'))return;try{S=await load()||S;render()}catch{}};
addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();Backup.auto()}});
addEventListener('online',()=>Backup.auto(true));

// 화면 이동. 메뉴를 오가도 방문 기록이 쌓이지 않게, 이미 지나온 화면이면 그리로 돌아가고 아니면 지금 화면과 바꾼다.
// 그래야 홈이 맨 앞에 남아 뒤로가기로 앱이 종료된다
const page=u=>new URL(u,location.href).pathname.replace(/\/$/,'/index.html'),atHome=page('')===page('index.html');
function go(to){
  if(!window.navigation||atHome){location.href=to;return}
  const i=navigation.currentEntry.index,e=to.includes('#')?null:navigation.entries().slice(0,i).findLast(x=>page(x.url)===page(to));
  if(e)history.go(e.index-i);else location.replace(to)}
addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||atHome||!TABS.some(t=>page(t[2]+'.html')===page(a.href)))return;e.preventDefault();go(a.href)});
// 설치한 앱의 홈에서는 뒤로가기를 두 번 눌러야 종료한다. 2초가 지나면 다시 처음부터 센다
function guard(){if(navigation.canGoBack)return;new CloseWatcher().onclose=()=>{toast('한 번 더 누르면 종료됩니다',null,2000);setTimeout(guard,2000)}}
if(atHome&&window.CloseWatcher&&window.navigation&&matchMedia('(display-mode: standalone)').matches)guard();

// 저장된 기록을 읽은 뒤 화면별 코드를 실행
{const src=document.currentScript.dataset.page;
ready.then(Backup.init).then(Push.init).then(()=>{const s=document.createElement('script');s.src=src;document.body.append(s);navigator.storage?.persist?.().catch(()=>{});Backup.auto().then(Push.check)},
  ()=>{document.querySelector('main').innerHTML='<div class="pad"><h1>기록을 열지 못했습니다</h1><p class="sub" style="margin-top:8px">저장된 기록은 그대로 있습니다. 앱을 완전히 닫았다가 다시 열어 주세요.</p></div>'})}

// 오프라인 실행과 새 버전 안내. 안내는 메뉴 화면에서만 하고, 버튼을 눌러야 바뀐다
function askUpdate(){if(upd&&document.body.dataset.tab&&$('toast').hidden)toast('새 버전이 있습니다',['새 버전으로 업데이트',()=>{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});upd.postMessage('update')}],10000)}
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').then(r=>{
  const found=w=>{if(w&&navigator.serviceWorker.controller){upd=w;askUpdate()}};
  found(r.waiting);r.addEventListener('updatefound',()=>{const w=r.installing;w.addEventListener('statechange',()=>{if(w.state==='installed')found(w)})})}).catch(()=>{});
