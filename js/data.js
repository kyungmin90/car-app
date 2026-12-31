// 데이터 형식(v4) 관리. 화면과 저장소에 직접 접근하지 않아 Node에서도 쓸 수 있다
const Data=(()=>{
const LISTS=['recs','parts','events'],body=x=>JSON.stringify({...x,updatedAt:0});
// 바꾸기 전(old)과 비교해 추가·수정한 항목에 updatedAt을, 지운 항목을 deleted에 남긴다.
// 되돌리기도 새 변경으로 본다. 그래야 나중에 백업과 합칠 때 되돌린 내용이 최신으로 남는다
function stamp(old,S,at){
  const del=new Map([...(S.deleted||[]),...(old.deleted||[])].map(d=>[d.id,d]));
  for(const k of LISTS){
    const was=new Map(old[k].map(x=>[x.id,x])),ids=new Set();
    for(const x of S[k]){ids.add(x.id);const w=was.get(x.id);if(!w||body(w)!==body(x))x.updatedAt=at;del.delete(x.id)}
    for(const id of was.keys())if(!ids.has(id))del.set(id,{id,at})}
  if(prefs(old)!==prefs(S))S.setAt=at; // 차 정보와 알림 기준은 한 묶음으로 본다
  S.deleted=[...del.values()];return S}
const prefs=S=>JSON.stringify([S.car,S.days,S.akm]);

// 두 데이터를 합친다. 같은 id는 updatedAt이 최신인 쪽을, 삭제는 마지막 수정보다 나중일 때만 반영한다. 같으면 a를 남긴다
function merge(a,b){
  const o={...a},del=new Map();
  for(const d of[...(a.deleted||[]),...(b.deleted||[])])if(!(del.get(d.id)?.at>=d.at))del.set(d.id,d);
  for(const k of LISTS){
    const m=new Map(a[k].map(x=>[x.id,x]));
    for(const x of b[k]){const w=m.get(x.id);if(!w||(x.updatedAt||'')>(w.updatedAt||''))m.set(x.id,x)}
    for(const[id,x]of m){const d=del.get(id);if(!d)continue;if(d.at>=(x.updatedAt||''))m.delete(id);else del.delete(id)}
    o[k]=[...m.values()]}
  if((b.setAt||'')>(a.setAt||''))Object.assign(o,{car:b.car,days:b.days,akm:b.akm,setAt:b.setAt});
  o.deleted=[...del.values()];return o}

// 순서와 상관없이 내용이 같은지
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>[k,canon(x[k])])):x;
const same=(a,b)=>{const f=S=>JSON.stringify([canon(S.car),S.days,S.akm,S.setAt||'',...[...LISTS,'deleted'].map(k=>[...(S[k]||[])].sort((x,y)=>x.id<y.id?-1:1).map(canon))]);return f(a)===f(b)};

// 백업이나 파일에서 읽은 값을 확인한다. 형식이 다르면 멈추고, 숫자와 글자 종류를 맞춘다
function clean(o){
  const bad=()=>{throw Error('이 앱의 기록 파일이 아니거나 내용이 손상됐습니다')},num=x=>Number.isFinite(+x)?+x:0,str=x=>typeof x==='string'?x:'';
  if(!o||typeof o!=='object')bad();if(o.v>4)throw Error('더 새로운 버전에서 만든 기록입니다. 앱을 먼저 업데이트해 주세요');
  if(o.v!==4||!o.car||typeof o.car!=='object')bad();
  const list=(k,fix)=>{if(!Array.isArray(o[k]))bad();return o[k].map(x=>{if(!x||typeof x.id!=='string'||!x.id)bad();const y={...x};
    for(const f of['km','won','price','l','mo','repeat'])if(f in y)y[f]=num(y[f]);
    for(const f of['name','place','memo','part','cat','note','updatedAt','photoId'])if(f in y&&typeof y[f]!=='string')delete y[f];
    fix(y);return y})},day=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(x.date))bad()};
  return{v:4,demo:false,car:{name:str(o.car.name),plate:str(o.car.plate),spec:str(o.car.spec),odo:num(o.car.odo)},days:num(o.days),akm:num(o.akm),setAt:str(o.setAt),
    parts:list('parts',x=>{x.name??='';x.act=x.act==='점검'?'점검':'교환'}),events:list('events',x=>{x.name??='';day(x)}),
    recs:list('recs',x=>{day(x);if(!['fuel','fix','etc','odo'].includes(x.t))bad();if('items'in x)x.items=Array.isArray(x.items)?x.items.filter(i=>typeof i==='string'):[];if(x.photoId&&!/^[\w-]+$/.test(x.photoId))delete x.photoId}),
    deleted:(Array.isArray(o.deleted)?o.deleted:[]).filter(d=>typeof d?.id==='string'&&typeof d.at==='string').map(({id,at})=>({id,at}))}}

// 엑셀에서 열 수 있는 CSV. 수식으로 실행될 수 있는 글자로 시작하면 앞에 '를 붙인다
function csv(recs,kind,title){
  const q=v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return/[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  return'\ufeff'+[['날짜','종류','내용','주행거리(km)','금액(원)','단가(원/L)','주유량(L)','가득 주유','장소','부품·작업','메모'],
    ...recs.map(r=>[r.date,kind[r.t],title(r),r.km||'',r.won||'',r.price||'',r.l||'',r.t==='fuel'?(r.full?'예':'아니요'):'',r.place,r.part,r.memo])].map(a=>a.map(q).join(',')).join('\r\n')+'\r\n'}
return{stamp,merge,same,clean,csv}})();

if(typeof module!=='undefined')module.exports=Data;
