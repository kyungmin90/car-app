// settings.html
show(()=>{
  for(const[i,v]of[['s-name',S.car.name],['s-plate',plate()],['s-spec',S.car.spec],['s-days',S.days],['s-km',S.akm]])$(i).value=v;
  $('evs').innerHTML=[...S.events].sort((x,y)=>x.date.localeCompare(y.date)).map(e=>`<a class="part row" style="display:flex" href="event.html?id=${encodeURIComponent(e.id)}"><b>${esc(e.name)}</b><span>${ymd(e.date)}</span></a>`).join('')||'<p class="sub">등록한 일정이 없습니다.</p>';
  const s=stops()[0];$('push').innerHTML=s?`<div class="push"><b>${esc(s.name)}, ${esc(s.lab)}</b><span class="sub">${esc(s.sub)}</span></div>`:'<p class="sub">예정된 알림이 없습니다.</p>';
});
for(const[i,f]of[['s-name',v=>S.car.name=v],['s-plate',v=>S.car.plate=v.trim()],['s-spec',v=>S.car.spec=v],['s-days',v=>S.days=+v],['s-km',v=>S.akm=+v]])$(i).addEventListener('change',async e=>{const x=e.target.value,ok=await change(()=>f(x));render();if(ok)Backup.auto();else toast(FAIL)});
$('copy').onclick=()=>navigator.clipboard.writeText(JSON.stringify(S,null,1)).then(()=>toast('전체 기록을 복사했습니다'),()=>toast('복사할 수 없습니다'));

// 폰에 기록이 있을 때 합칠지 묻는다
const ask=(from,o)=>new Promise(ok=>{$('ask-text').textContent=`이 폰에 기록 ${n(S.recs.length)}개, ${from}에 ${n(o.recs.length)}개가 있습니다. 같은 기록은 나중에 고친 쪽을 남기고, 지운 기록은 되살리지 않습니다.`;
  $('ask').returnValue='';$('ask').addEventListener('close',()=>ok($('ask').returnValue==='yes'),{once:true});$('ask').showModal()});

// GitHub 백업
let editing=false;
const when=s=>{const d=new Date(s);return`${md(Calc.iso(d))} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
function drawBackup(){const b=Backup.info,form=!b||editing;
  $('b-form').hidden=!form;$('b-state').hidden=form;$('b-cancel').hidden=!b;$('b-text').hidden=!!b;if(!b)return;
  const g=b.expires?gap(now(),b.expires):null;
  $('b-info').innerHTML=[esc(b.repo),b.busy?'백업하는 중입니다':b.lastAt?'마지막 백업 '+when(b.lastAt):'아직 백업하지 않았습니다',!b.busy&&b.waiting&&!b.error?'아직 올리지 않은 기록이 있습니다. 인터넷에 연결되면 올립니다':'',
    g==null?'토큰 만료일 입력 안 함':`토큰 만료일 ${ymd(b.expires)}${g<0?', 만료됨':g<=14?`, ${g}일 남음`:''}`].filter(Boolean).join('<br>');
  $('b-err').textContent=b.error||'';$('b-err').hidden=!b.error||b.busy;$('b-now').disabled=b.busy}
Backup.watch=drawBackup;drawBackup();
const openForm=()=>{const b=Backup.info;$('b-repo').value=b?.repo||(location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]+'/car-data':'');$('b-exp').value=b?.expires||'';$('b-key').value='';$('b-warn').hidden=true};
openForm();
$('b-token').onclick=()=>{editing=true;openForm();drawBackup()};$('b-cancel').onclick=()=>{editing=false;drawBackup()};
$('b-form').addEventListener('submit',async e=>{e.preventDefault();const go=$('b-go');if(go.disabled)return;go.disabled=true;go.textContent='확인하는 중';$('b-warn').hidden=true;
  try{const r=await Backup.connect({repo:$('b-repo').value,token:$('b-key').value,expires:$('b-exp').value},o=>ask('백업',o));
    if(r!==null){editing=false;$('b-key').value='';Push.check();toast(r?'연결하고 백업을 마쳤습니다':'연결했지만 백업하지 못했습니다')}}
  catch(e){$('b-warn').textContent=e.kind?e.message:FAIL;$('b-warn').hidden=false}
  go.disabled=false;go.textContent='연결 확인';drawBackup()});
$('b-now').onclick=async()=>toast(await Backup.now()?'백업했습니다':'백업하지 못했습니다');
$('b-off').onclick=async()=>{await Backup.disconnect();editing=false;openForm();toast('연결을 끊었습니다. 기록은 폰과 GitHub에 그대로 있습니다')};

// 푸시 알림
function drawPush(){const p=Push.state,on=p&&!p.lost;
  $('n-info').textContent=on?'알림이 켜져 있습니다. 매일 오전 8시쯤 확인해서 보낼 것이 있으면 알려드립니다.':p?'알림이 끊겼습니다. 다시 켜 주세요.':'알림을 켜면 앱이 닫혀 있어도 교체 시기와 일정을 알려드립니다.';
  $('n-on').hidden=!!on;$('n-test').hidden=!on;$('n-off').hidden=!on}
Push.watch=drawPush;drawPush();
for(const[id,fn,done]of[['n-on',Push.enable,'알림을 켰습니다'],['n-test',Push.test,'테스트를 요청했습니다. 앱을 닫고 1~2분 기다려 주세요'],['n-off',Push.disable,'알림을 껐습니다']])$(id).onclick=async e=>{const b=e.currentTarget;b.disabled=true;$('n-warn').hidden=true;
  try{await fn();toast(done)}catch(e){$('n-warn').textContent=e.kind?e.message.replace('다시 올립니다','다시 눌러 주세요'):FAIL;$('n-warn').hidden=false}
  b.disabled=false};

// 파일로 내보내기와 가져오기
const down=(name,type,text)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
const dataURL=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
$('x-json').onclick=async()=>{try{const photos={};for(const r of S.recs)if(r.photoId){const b=await getPhoto(r.photoId);if(b)photos[r.photoId]=await dataURL(b)}down(`내차관리-${now()}.json`,'application/json',JSON.stringify({...S,photos},null,1))}catch{toast('파일을 만들지 못했습니다')}};
$('x-csv').onclick=()=>down(`내차관리-${now()}.csv`,'text/csv',Data.csv(sorted(),T,title));
$('x-in').onclick=()=>$('x-file').click();
$('x-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let o,photos=[];
  try{o=JSON.parse(await f.text());const raw=o?.photos||{};if(o?.recs&&(o.v||1)<4)o=upgrade(o,photos);o=Data.clean(o);
    for(const r of o.recs){const m=/^data:image\/jpeg;base64,(.+)$/.exec(Object.hasOwn(raw,r.photoId)?raw[r.photoId]:'');if(m)photos.push({id:r.photoId,blob:new Blob([Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0))],{type:'image/jpeg'})})}}
  catch(e){toast(e instanceof SyntaxError||e instanceof TypeError||e.name==='InvalidCharacterError'?'기록 파일이 아니거나 손상됐습니다':e.message);return}
  if((S.recs.length||S.events.length)&&!(await ask('파일',o)))return;
  try{S=await mergeIn(o,photos,true);render();toast('기록을 가져왔습니다');Backup.auto()}catch{toast(FAIL)}};
