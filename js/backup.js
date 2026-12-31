// GitHub 비공개 저장소에 백업하고 합친다. data.json에 전체 기록, photos/<photoId>.jpg에 사진
const Backup=(()=>{
let info=null,busy=false,watch=()=>{}; // info: 화면에 보여줄 연결 상태
const fail=(kind,msg)=>Object.assign(Error(msg),{kind});
const get=k=>tx('readonly',kv=>kv.get(k)),meta=()=>get('backup');
const setMeta=p=>{let m=null;return tx('readwrite',kv=>{kv.get('backup').onsuccess=e=>{if(!e.target.result&&!p.repo)return;m={...e.target.result,...p};kv.put(m,'backup')}}).then(()=>show(m))};
const show=async m=>{info=m?{repo:m.repo,expires:m.expires,lastAt:m.lastAt,error:m.error,kind:m.kind,busy,waiting:!!(await get('dirty'))||!!m.retry}:null;watch();return m};
// 여러 화면에서 동시에 올리지 않게 하나씩 실행한다. GitHub도 쓰기 요청을 동시에 받지 않는다
const lock=fn=>navigator.locks?navigator.locks.request('mycar-backup',fn):fn();

const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));

// body가 있으면 올리기. none이면 404일 때 null
async function call(m,path,{body,none,as='json',accept='application/vnd.github+json'}={}){
  let r;
  try{r=await fetch('https://api.github.com/repos/'+m.repo+path,{method:body?'PUT':'GET',body:body&&JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(60000),
      headers:{Authorization:'Bearer '+m.token,Accept:accept,'X-GitHub-Api-Version':'2022-11-28'}});
    if(r.ok)return await r[as]()}
  catch{throw fail('offline','GitHub에 연결하지 못했습니다. 인터넷에 연결되면 다시 올립니다')}
  const s=r.status;
  if(s===404&&none)return null;
  if(s===409||(s===422&&body))throw fail('conflict','다른 곳에서 백업이 바뀌는 중입니다. 잠시 뒤 다시 올립니다');
  if(s===401)throw fail('auth','토큰이 만료됐거나 올바르지 않습니다. 새 토큰을 입력해 주세요');
  if(s===429||(s===403&&(r.headers.get('retry-after')||r.headers.get('x-ratelimit-remaining')==='0')))throw fail('wait','GitHub 요청 한도에 걸렸습니다. 잠시 뒤 다시 올립니다');
  if(s===403)throw fail('auth','토큰에 이 저장소의 Contents 읽기·쓰기 권한이 없습니다');
  if(s===404)throw fail('auth','저장소를 찾을 수 없습니다. 저장소 이름과 토큰에 허용한 저장소를 확인해 주세요');
  throw fail('server',`GitHub에 문제가 있어 올리지 못했습니다 (${s}). 잠시 뒤 다시 올립니다`)}

// 백업된 기록. 없으면 null. 읽을 수 없으면 덮어쓰지 않고 멈춘다
async function remote(m){
  const j=await call(m,'/contents/data.json',{none:true});if(!j)return null;
  const text=j.encoding==='base64'?unb64(j.content):await call(m,'/contents/data.json',{as:'text',accept:'application/vnd.github.raw+json'}); // 1MB가 넘으면 내용이 따로 온다
  try{return{sha:j.sha,data:Data.clean(JSON.parse(text))}}catch(e){throw fail('data','백업 파일을 읽을 수 없어 덮어쓰지 않고 멈췄습니다. '+(e instanceof SyntaxError?'data.json이 손상됐습니다':e.message))}}

const photoPath=id=>`/contents/photos/${encodeURIComponent(id)}.jpg`;
async function sendPhoto(m,id){
  const blob=await getPhoto(id);if(!blob)return;
  try{await call(m,photoPath(id),{body:{message:'사진 '+id,content:b64(new Uint8Array(await blob.arrayBuffer()))}})}
  catch(e){if(e.kind!=='conflict'||!(await call(m,photoPath(id),{none:true,accept:'application/vnd.github.object+json'})))throw e}} // 이미 올라가 있으면 넘어간다

// 받아서 합치고, 사진을 주고받은 뒤, 달라졌으면 올린다. 기록이 없는 사진을 가리키지 않게 사진을 먼저 올린다
async function once(m){
  const mark=await get('dirty'),r=await remote(m),cur=r?await mergeIn(r.data):await load()||base();
  const have=new Set(await tx('readonly',(_,ph)=>ph.getAllKeys())),up=new Set([...(m.up||[]),...(r?r.data.recs.map(x=>x.photoId):[])]);
  for(const id of new Set(cur.recs.map(x=>x.photoId).filter(Boolean))){
    if(!have.has(id)){const b=await call(m,photoPath(id),{none:true,as:'blob',accept:'application/vnd.github.raw+json'});if(b)await tx('readwrite',(_,ph)=>ph.put(new Blob([b],{type:'image/jpeg'}),id))}
    else if(!up.has(id)){await sendPhoto(m,id);up.add(id);m=await setMeta({up:[...up].filter(Boolean)})||m}}
  if(!r||!Data.same(cur,r.data))await call(m,'/contents/data.json',{body:{message:'백업 '+now(),content:b64(new TextEncoder().encode(JSON.stringify(cur,null,1))),...(r?{sha:r.sha}:{})}});
  await tx('readwrite',kv=>{kv.get('dirty').onsuccess=e=>{if(e.target.result===mark)kv.delete('dirty')}}); // 올리는 사이 또 저장했으면 표시를 남긴다
}
async function run(){
  const m=await meta();if(!m?.token)return false;
  busy=true;await show(m);let p;
  try{for(let i=0;;i++)try{await once(m);break}catch(e){if(e.kind!=='conflict'||i>2)throw e;await new Promise(r=>setTimeout(r,300*(i+1)))}
    p={lastAt:new Date().toISOString(),error:'',kind:'',failAt:0,retry:false}}
  catch(e){p={error:e.kind?e.message:'폰에 저장하지 못해 백업을 멈췄습니다',kind:e.kind||'local',failAt:Date.now(),retry:true}}
  busy=false;await setMeta(p);await refresh();return!p.error}

// 올릴 것이 있을 때만 백업한다. 토큰 문제는 사용자가 고칠 때까지 다시 시도하지 않는다
const auto=force=>lock(async()=>{
  const m=await meta();if(!m?.token||m.kind==='auth'||!navigator.onLine)return;
  if(!force&&Date.now()-(m.failAt||0)<30000)return;
  if(m.retry||await get('dirty'))await run();else await show(m)}).catch(()=>{});

// 연결. 폰과 백업 양쪽에 기록이 있으면 ask로 합칠지 묻는다. 취소하면 null
async function connect({repo,token,expires},ask){
  repo=repo.trim().replace(/^https:\/\/github\.com\//,'').replace(/(\.git)?\/*$/,'');token=token.trim();
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw fail('input','저장소를 계정/저장소 형식으로 입력해 주세요');
  if(!/^[\x21-\x7e]+$/.test(token))throw fail('input','토큰을 입력해 주세요');
  const g=await call({repo,token},'');
  if(!g.private)throw fail('input','공개 저장소입니다. 차량번호와 정비 기록이 공개되지 않게 비공개 저장소를 연결해 주세요');
  const r=await remote({repo,token}),old=await meta(),again=old?.repo===g.full_name&&!!old.lastAt,cur=await load(),any=s=>!!(s&&(s.recs.length||s.events.length));
  if(!again&&any(cur)&&any(r?.data)&&!(await ask(r.data)))return null;
  return lock(async()=>{await setMeta({repo:g.full_name,token,expires,error:'',kind:'',failAt:0,retry:true,...(again?{}:{up:[],lastAt:''})});return run()})}
const disconnect=()=>lock(()=>tx('readwrite',kv=>{kv.delete('backup')}).then(()=>show(null)));

// 저장소의 다른 JSON 파일 읽기와 고치기(js/push.js). fn이 null을 돌려주면 그대로 둔다
const need=async()=>{const m=await meta();if(!m?.token)throw fail('input','먼저 GitHub 백업을 연결해 주세요');return m};
const read=async path=>{const j=await call(await need(),'/contents/'+path,{none:true});if(!j)return null;try{return JSON.parse(unb64(j.content))}catch{return{}}};
const edit=(path,fn,message)=>lock(async()=>{const m=await need();
  for(let i=0;;i++)try{const j=await call(m,'/contents/'+path,{none:true});let o={};if(j)try{o=JSON.parse(unb64(j.content))}catch{}
    const x=fn(o);if(x)await call(m,'/contents/'+path,{body:{message,content:b64(new TextEncoder().encode(JSON.stringify(x,null,1))),...(j?{sha:j.sha}:{})}});return}
  catch(e){if(e.kind!=='conflict'||i>2)throw e;await new Promise(r=>setTimeout(r,300*(i+1)))}});

// 홈에 보여줄 안내: 토큰 문제로 멈췄거나 만료 14일 전
function notice(t){
  if(!info)return null;
  if(info.kind==='auth')return{name:'백업이 멈췄습니다',sub:info.error,lab:'확인',to:'settings.html#backup'};
  const g=info.expires?gap(t,info.expires):99;
  return g<=14?{name:'백업 토큰 만료',sub:ymd(info.expires)+', 새 토큰을 입력해 주세요',lab:left({days:g}),to:'settings.html#backup'}:null}

return{init:async()=>{await show(await meta())},auto,now:()=>lock(run),connect,disconnect,read,edit,notice,get info(){return info},set watch(f){watch=f}}})();
