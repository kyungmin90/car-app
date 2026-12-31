// 계산 모음. 화면(브라우저)과 알림(Node)이 같은 파일을 쓴다.
// 화면, 저장소, 현재 시각에 직접 접근하지 않는다. 데이터 S와 오늘 날짜 t('YYYY-MM-DD')를 받아서 계산한다.
const Calc=(()=>{
// 숫자와 날짜
const n=x=>Math.round(x).toLocaleString('ko-KR'),num=s=>+String(s??'').replace(/[^\d.]/g,'')||0;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const D=s=>{const[a,b,c]=s.split('-');return new Date(+a,b-1,+c)};
const plus=(s,k)=>{const d=D(s);d.setDate(d.getDate()+k);return iso(d)};
const addM=(s,m)=>{const d=D(s),q=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+m);d.setDate(Math.min(q,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return iso(d)};
const gap=(a,b)=>Math.round((D(b)-D(a))/864e5);
const md=s=>{const d=D(s);return`${d.getMonth()+1}월 ${d.getDate()}일`},ymd=s=>s.slice(0,4)+'년 '+md(s);
const shift=(m,k)=>addM(m+'-01',k).slice(0,7);

// 주행거리
const sorted=S=>[...S.recs].sort((a,b)=>b.date.localeCompare(a.date)||(b.km||0)-(a.km||0));
const odo=S=>S.recs.reduce((m,r)=>Math.max(m,r.km||0),S.car.odo||0);
// 마지막 주행거리 기록일. 없으면 ''
const kmDate=S=>S.recs.reduce((m,r)=>r.km&&r.date>m?r.date:m,'');
// 하루 평균. 180일은 오늘이 아니라 마지막 주행거리 기록일부터 센다.
// 오늘부터 세면 날짜만 지나도 오래된 기록이 빠져 평균과 교체 예상일이 바뀐다
function perDay(S){
  const z=kmDate(S),a=S.recs.filter(r=>r.km&&gap(r.date,z)<=180).sort((x,y)=>x.date.localeCompare(y.date)||x.km-y.km);
  if(a.length<2)return 0;
  const d=gap(a[0].date,a.at(-1).date);return d<7?0:Math.max(0,(a.at(-1).km-a[0].km)/d)}

// 소모품. 결과의 date는 교체 예상일, days는 오늘부터 그날까지, kl은 남은 거리, mo는 기간 기준으로 남은 날짜,
// byKm은 거리 기준이 먼저 온다는 뜻
function due(S,p,t){
  const r=sorted(S).find(r=>r.t==='fix'&&r.items?.includes(p.id));if(!r)return{p,unknown:true};
  const a=perDay(S),kl=p.km&&r.km?r.km+p.km-odo(S):null;
  // 예상일 = 마지막 주행거리 기록일 + 남은 km ÷ 하루 평균. 이미 주기를 넘겼으면 그 기록일
  const kd=kl==null?null:kl<=0?kmDate(S):a?plus(kmDate(S),Math.ceil(kl/a)):null;
  const pd=p.mo?addM(r.date,p.mo):null;
  const byKm=kd!=null&&(pd==null||kd<=pd),date=byKm?kd:pd,days=date==null?null:gap(t,date);
  const used=Math.max(p.km&&r.km?(odo(S)-r.km)/p.km:0,pd?gap(r.date,t)/Math.max(1,gap(r.date,pd)):0);
  return{p,r,kl,date,days,mo:pd?gap(t,pd):null,byKm,used,hot:(days!=null&&days<=S.days)||(kl!=null&&kl<=S.akm)}}
const free=p=>!p.km&&!p.mo;
const cyc=p=>[p.km?n(p.km)+' km':'',p.mo?(p.mo%12?p.mo+'개월':p.mo/12+'년'):''].filter(Boolean).join(' 또는 ')+'마다 '+(p.act||'교환');
const rank=d=>free(d.p)?2:d.unknown?1:0;
// 기록이 없는 항목: 출고 후 첫 주기 기준으로 안내
const first=(S,p)=>{const k=p.km-odo(S);return'기록 없음'+(p.km?k>0?p.mo?`, 출고 후 ${p.mo/12}년이 지났는지 확인`:`, 첫 ${p.act||'교환'}까지 ${n(k)} km`:`, 첫 주기 ${n(p.km)} km 지남`:'')};
const dues=(S,t)=>S.parts.map(p=>due(S,p,t)).sort((a,b)=>rank(a)-rank(b)||(a.days??9e9)-(b.days??9e9));
const late=k=>-k+'일 지남';
function left(d){
  if(d.days==null)return d.kl!=null?n(d.kl)+' km':'이력만';
  if(d.mo<0)return late(d.mo);
  if(d.byKm&&d.days<=0)return d.p.act==='점검'?'점검 시기':'교체 시기';
  if(d.days<0)return late(d.days);
  return d.days===0?'오늘':d.days>90?'약 '+Math.round(d.days/30)+'개월':d.days+'일 뒤'}
const near=d=>[d.kl!=null?(d.kl>0?n(d.kl)+' km 남음':n(-d.kl)+' km 지남'):'',d.days>0||(d.byKm&&d.kl>0)?ymd(d.date)+'쯤':''].filter(Boolean).join(', ');

// 날짜 일정을 완료했을 때의 다음 날짜. 반복이 없으면 null. 여러 번 밀렸으면 오늘 이후가 될 때까지 넘긴다
function nextDate(e,t){
  if(!(e.repeat>0))return null;
  let k=1;while(addM(e.date,e.repeat*k)<=t)k++;
  return addM(e.date,e.repeat*k)}

// 연비와 지출
function ecos(S){const f=S.recs.filter(r=>r.t==='fuel'&&r.km&&r.l).sort((a,b)=>a.km-b.km),o=[];let last=null,l=0;for(const r of f){if(last!=null)l+=r.l;if(r.full){if(last!=null&&r.km>last)o.push({id:r.id,date:r.date,k:r.km-last,l,v:(r.km-last)/l});last=r.km;l=0}}return o}
const sum=(S,m)=>S.recs.filter(r=>r.date.startsWith(m)).reduce((a,r)=>a+(r.won||0),0);

// 가까운 순서로 정렬한 할 일 (소모품 + 날짜 일정)
const tasks=(S,t)=>[
  ...dues(S,t).filter(d=>!d.unknown&&!free(d.p)).map(d=>({id:d.p.id,d,name:d.p.name+(d.p.act==='점검'?' 점검':''),sub:near(d),lab:left(d),days:d.days??9e9,hot:d.hot,to:'part.html?id='+encodeURIComponent(d.p.id)})),
  ...S.events.map(e=>{const g=gap(t,e.date);return{id:e.id,date:e.date,name:e.name,sub:ymd(e.date),lab:left({days:g}),days:g,hot:g<=S.days,to:'event.html?id='+encodeURIComponent(e.id)}})
].sort((x,y)=>x.days-y.days);
const stops=(S,t)=>tasks(S,t).slice(0,5);

return{n,num,iso,D,plus,addM,gap,md,ymd,shift,sorted,odo,kmDate,perDay,due,free,cyc,first,dues,left,near,nextDate,ecos,sum,tasks,stops}})();
if(typeof module!=='undefined')module.exports=Calc;
