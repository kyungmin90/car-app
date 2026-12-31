// 데이터 저장, 정비 주기표. 계산은 js/calc.js
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const P={odo:'M4 18a9 9 0 1 1 16 0M12 14l4-5',fuel:'M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M7 7h5v4H7zM15 12h2a1 1 0 0 1 1 1v4a1.5 1.5 0 0 0 3 0V9l-3-3',fix:'M14.5 6.5a4.5 4.5 0 0 0-6 5.5L3 17.5 6.5 21l5.500-5.500a4.500 4.500 0 0 0 5.500-6L15 12l-3-3z',etc:'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6',home:'M3 11l9-8 9 8M5 10v11h14V10',log:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',parts:'M12 3a9 9 0 1 0 9 9M12 12l5-5M12 7v0',stats:'M4 21V11M10 21V4M16 21v-8M22 21H2',more:'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const{n,num,gap,md,ymd,shift,free,cyc,left,near}=Calc;
const now=()=>Calc.iso(new Date()),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

// 화면 공통 이름
const T={fuel:'주유',fix:'정비',etc:'지출',odo:'주행거리'},CATS=['보험','세금','주차','통행료','세차','용품','할부','기타'];
// 취급설명서 383~386쪽 주기점검표(일반 조건): 이름, km, 개월, 교환/점검, 안내. 0은 해당 주기 없음
const PARTS=[
  ['oil','엔진오일·필터',12000,12,'교환','계기판에 엔진 오일 즉시 교환 메시지가 뜨면 주기와 상관없이 1,000 km 안에 교환'],
  ['cabin','에어컨 필터',12000,12,'교환','먼지나 정체가 많은 지역은 더 자주 교환'],
  ['rot','타이어 위치 교환',12000,0,'교환','공기압과 마모도 함께 점검'],
  ['air','에어클리너',72000,48,'교환','19,000 km 또는 1년마다 점검'],
  ['plug','점화플러그',96000,0,'교환',''],
  ['cool','냉각수',240000,60,'교환',''],
  ['bfluid','브레이크액',0,24,'교환',''],
  ['pad','브레이크 패드·디스크',15000,12,'점검','주차 브레이크와 브레이크 라인 포함, 필요하면 교환'],
  ['wiper','와이퍼',0,6,'교환','취급설명서는 5,000 km 또는 6개월마다 점검'],
  ['evap','증발가스 장치',72000,0,'점검','연료·증기 라인과 호스의 연결 상태'],
  ['belt','구동벨트',240000,120,'점검','풀림, 균열, 손상 확인'],
  ['strut','후드 가스 스트럿',120000,0,'교환','장착된 차량만 해당. 없으면 삭제하세요'],
  ['cvt','변속기 오일',0,0,'교환','일반 조건 표에는 교환 주기가 없음 (가혹 조건은 72,000 km)'],
  ['tire','타이어 교체',0,0,'교환','취급설명서에 정해진 주기가 없어 이력만 관리'],
  ['batt','배터리',0,0,'교환','취급설명서에 정해진 주기가 없어 이력만 관리']
].map(([id,name,km,mo,act,note])=>({id,name,km,mo,act,note}));

// 빈 데이터. 예시 데이터는 test/seed.js
function base(){return{v:4,demo:false,car:{name:'말리부 1.35',plate:'',spec:'2021년식, 휘발유',odo:0},days:14,akm:500,parts:PARTS.map(p=>({...p})),events:[],recs:[],deleted:[],setAt:''}}

// 저장소: IndexedDB 'mycar'. kv의 'data'에 전체 기록, photos에 사진(photoId별 Blob).
// kv의 'dirty'는 아직 백업하지 않은 변경이 있다는 표시, 'backup'은 GitHub 연결 정보(js/backup.js). 토큰은 기록과 섞지 않는다
let S,dbp;
const openDB=()=>dbp??=new Promise((ok,no)=>{const q=indexedDB.open('mycar',1);
  q.onupgradeneeded=()=>{q.result.createObjectStore('kv');q.result.createObjectStore('photos')};
  q.onsuccess=()=>{q.result.onversionchange=()=>{q.result.close();dbp=null};ok(q.result)};q.onerror=()=>{dbp=null;no(q.error)}});
// fn이 돌려준 요청의 결과를, 저장이 끝난 뒤에 돌려준다
const tx=async(mode,fn)=>{const d=await openDB();return new Promise((ok,no)=>{const t=d.transaction(['kv','photos'],mode,{durability:'strict'}),q=fn(t.objectStore('kv'),t.objectStore('photos'));t.oncomplete=()=>ok(q?.result);t.onabort=()=>no(t.error)})};
// setAt이 없던 때의 차 정보도 새로 설치한 앱의 기본값보다는 우선하게 한다
const fill=s=>{if(s)s.setAt??='1970-01-01T00:00:00.000Z';return s};
const load=()=>tx('readonly',kv=>kv.get('data')).then(fill),getPhoto=id=>tx('readonly',(_,ph)=>ph.get(id));
const save=(photos=[])=>tx('readwrite',(kv,ph)=>{kv.put(S,'data');kv.put(uid(),'dirty');for(const p of photos)ph.put(p.blob,p.id)});
// 백업이나 파일의 기록을 저장된 기록과 합친다. 그사이 저장된 내용을 잃지 않게 한 번에 읽고 쓴다
const mergeIn=(o,photos=[],dirty=false)=>{let out;return tx('readwrite',(kv,ph)=>{for(const p of photos)ph.put(p.blob,p.id);
  kv.get('data').onsuccess=e=>{const cur=fill(e.target.result)||base();out=Data.merge(cur,o);if(!e.target.result||!Data.same(cur,out)){kv.put(out,'data');if(dirty)kv.put(uid(),'dirty')}}}).then(()=>out)};
// 어느 기록에도 연결되지 않은 사진을 지운다. 되돌리기 시간이 지난 뒤에 부른다
const sweep=()=>tx('readwrite',(kv,ph)=>{kv.get('data').onsuccess=e=>{const s=e.target.result;if(!s)return;const used=new Set(s.recs.map(r=>r.photoId));ph.getAllKeys().onsuccess=e=>{for(const id of e.target.result)if(!used.has(id))ph.delete(id)}}});
// 데이터를 바꾸고 저장한다. 다른 탭에서 바꾼 내용을 덮지 않게 저장된 값부터 다시 읽는다. 성공하면 바꾸기 전 데이터, 실패하면 null
async function change(fn,photos){let old=JSON.stringify(S);
  try{S=await load()||S;old=JSON.stringify(S);fn();Data.stamp(JSON.parse(old),S,new Date().toISOString());await save(photos);return old}catch{S=JSON.parse(old);return null}}

// 목업(localStorage, v3 이하)에서 직접 쓰던 기록을 옮긴다. 예시 데이터는 옮기지 않는다
function upgrade(o,photos){
  if((o.v||1)<3)o.parts=[...PARTS.map(p=>p.id==='wiper'?{...p,...o.parts.find(x=>x.id==='wiper')}:{...p}),...o.parts.filter(x=>!PARTS.some(p=>p.id===x.id))];
  if(o.car.odo===90000)o.car.odo=0; // 목업에 고정돼 있던 값
  o.car.plate??='';o.deleted=[];o.v=4;const at=new Date().toISOString();
  for(const e of o.events)e.repeat??=0;
  for(const x of[...o.recs,...o.parts,...o.events])x.updatedAt=at;
  for(const r of o.recs)if(r.photo){const b=atob(r.photo.split(',')[1]),id=uid();photos.push({id,blob:new Blob([Uint8Array.from(b,c=>c.charCodeAt(0))],{type:'image/jpeg'})});r.photoId=id;delete r.photo}
  return o}
// 저장된 기록을 다 읽으면 끝난다. 화면 코드는 그 뒤에 실행한다(js/ui.js)
const ready=(async()=>{S=await load();if(S)return;
  let o;try{o=JSON.parse(localStorage.getItem('mycar-v1'))}catch{}
  if(!o?.recs||o.demo){S=base();return}
  const photos=[];S=upgrade(o,photos);await save(photos)})();

const url=r=>`${{fuel:'fuel',fix:'fix',etc:'expense',odo:'odo'}[r.t]}.html?id=${encodeURIComponent(r.id)}`;

const plate=()=>S.car.plate||'';
// js/calc.js의 계산에 지금 데이터와 오늘 날짜를 넣어 화면에서 쓴다
const sorted=()=>Calc.sorted(S),odo=()=>Calc.odo(S),perDay=()=>Calc.perDay(S),first=p=>Calc.first(S,p),dues=()=>Calc.dues(S,now()),ecos=()=>Calc.ecos(S),sum=m=>Calc.sum(S,m),stops=()=>Calc.stops(S,now());
const title=r=>r.t==='odo'?'주행거리 입력':r.t==='fuel'?'주유 '+(r.l?(+r.l).toFixed(1)+' L':''):r.t==='etc'?r.cat:(r.items||[]).map(i=>S.parts.find(p=>p.id===i)?.name).filter(Boolean).join(', ')||r.part||'기타 정비';
function rec(r,E){const v=E.find(e=>e.id===r.id);return`<a class="rec" href="${url(r)}">${ic(r.t)}<span><b>${esc(title(r))}</b><small>${esc([md(r.date),r.km?n(r.km)+' km':'',v?'연비 '+v.v.toFixed(1):'',r.place||r.memo].filter(Boolean).join(' · '))}</small></span><b>${r.t==='odo'?'':n(r.won||0)+'원'}</b></a>`}
