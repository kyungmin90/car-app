// 계산과 데이터 형식 테스트. Node: node test/calc.test.js   브라우저: test/index.html 열기
(()=>{
const C=typeof module!=='undefined'&&typeof require!=='undefined'?require('../js/calc.js'):Calc;
const Dt=typeof module!=='undefined'&&typeof require!=='undefined'?require('../js/data.js'):Data;
const Nt=typeof module!=='undefined'&&typeof require!=='undefined'?require('../js/notify.js'):Notify;
const out=[],wait=[];
const test=(name,fn)=>{try{fn();out.push({name,ok:true})}catch(e){out.push({name,ok:false,why:e.message})}};
const later=(name,fn)=>wait.push(fn().then(()=>out.push({name,ok:true}),e=>out.push({name,ok:false,why:e.message})));
const eq=(got,want)=>{const a=JSON.stringify(got),b=JSON.stringify(want);if(a!==b)throw Error(`결과 ${a}, 기대 ${b}`)};
const near=(got,want)=>{if(!(Math.abs(got-want)<1e-9))throw Error(`결과 ${got}, 기대 ${want}`)};

const OIL={id:'oil',name:'엔진오일',km:12000,mo:12,act:'교환'},ROT={id:'rot',name:'위치 교환',km:12000,mo:0,act:'교환'},PAD={id:'pad',name:'패드',km:15000,mo:0,act:'점검'},WIPER={id:'wiper',name:'와이퍼',km:0,mo:6,act:'교환'},BATT={id:'batt',name:'배터리',km:0,mo:0,act:'교환'};
const state=(recs=[],x={})=>({car:{odo:0},days:14,akm:500,parts:[OIL,ROT,PAD,WIPER,BATT],events:[],recs,...x});
const km=(date,km)=>({id:'o'+date+km,t:'odo',date,km}),fix=(date,km,...items)=>({id:'m'+date,t:'fix',date,km,items}),fuel=(date,km,l,full=true)=>({id:'f'+km,t:'fuel',date,km,l,full,won:1000});
// 하루 30 km: 100일 동안 3,000 km. 위치 교환까지 남은 9,000 km는 300일
const DRIVE=[fix('2026-01-01',50000,'rot'),km('2026-04-11',53000)];

test('월말 날짜 더하기',()=>{
  eq(C.addM('2026-01-31',1),'2026-02-28');eq(C.addM('2028-01-31',1),'2028-02-29');eq(C.addM('2026-08-31',6),'2027-02-28');eq(C.addM('2026-12-15',1),'2027-01-15');eq(C.addM('2028-02-29',12),'2029-02-28')});
test('날짜 차이와 월 이동',()=>{eq(C.gap('2026-12-31','2027-01-01'),1);eq(C.gap('2026-03-01','2026-02-28'),-1);eq(C.shift('2026-01',-1),'2025-12')});

test('현재 주행거리는 기록과 car.odo 중 가장 큰 값',()=>{
  eq(C.odo(state()),0);eq(C.odo(state([km('2026-01-01',500),km('2026-01-02',400)])),500);eq(C.odo(state([km('2026-01-01',500)],{car:{odo:900}})),900)});
test('하루 평균',()=>near(C.perDay(state(DRIVE)),30));
test('하루 평균: 기록이 없거나 1개뿐이면 계산하지 않음',()=>{eq(C.perDay(state()),0);eq(C.perDay(state([km('2026-01-01',500)])),0)});
test('하루 평균: 간격 7일 미만은 계산하지 않음',()=>{eq(C.perDay(state([km('2026-01-01',500),km('2026-01-07',800)])),0);near(C.perDay(state([km('2026-01-01',500),km('2026-01-08',850)])),50)});
test('하루 평균: 180일보다 오래된 기록은 제외',()=>near(C.perDay(state([km('2025-01-01',0.5),...DRIVE])),30));
test('같은 날 여러 기록',()=>{
  near(C.perDay(state([km('2026-01-11',1300),km('2026-01-11',1200),km('2026-01-01',1000)])),30);
  eq(C.perDay(state([km('2026-01-01',1000),km('2026-01-01',1100)])),0);
  eq(C.sorted(state([km('2026-01-01',1000),km('2026-01-01',1100)])).map(r=>r.km),[1100,1000])});

test('교체 예상일 = 마지막 주행거리 기록일 + 남은 km ÷ 하루 평균',()=>{
  const d=C.due(state(DRIVE),ROT,'2026-04-11');eq([d.kl,d.date,d.days],[9000,C.plus('2026-04-11',300),300])});
test('날짜만 지나면 예상일은 그대로이고 남은 날만 줄어듦',()=>{
  const S=state(DRIVE),want=C.plus('2026-04-11',300);
  for(let i=0;i<=400;i++){const d=C.due(S,ROT,C.plus('2026-04-11',i));eq([d.date,d.days],[want,300-i])}});
test('예상일이 되면 교체 시기로 표시',()=>{
  const S=state(DRIVE);eq(C.left(C.due(S,ROT,C.plus('2026-04-11',299))),'1일 뒤');
  for(const i of[300,350]){const d=C.due(S,ROT,C.plus('2026-04-11',i));eq([C.left(d),d.hot],['교체 시기',true])}});
test('주행거리를 새로 넣으면 다시 계산',()=>eq(C.due(state([...DRIVE,km('2026-04-21',53300)]),ROT,'2026-04-21').date,C.plus('2026-04-21',290)));
test('거리와 기간 중 먼저 오는 쪽',()=>{
  const S=state([fix('2026-01-01',50000,'oil'),km('2026-04-11',53000)]),d=C.due(S,OIL,'2026-04-11');eq([d.date,d.byKm],['2027-01-01',false]);
  const F=state([fix('2026-01-01',50000,'oil'),km('2026-04-11',60000)]);eq([C.due(F,OIL,'2026-04-11').date,C.due(F,OIL,'2026-04-11').byKm],['2026-05-01',true])});
test('기간이 지나면 며칠 지났는지 표시',()=>eq(C.left(C.due(state([fix('2026-01-01',50000,'wiper')]),WIPER,'2026-07-11')),'10일 지남'));
test('거리를 넘기면 교체 시기 또는 점검 시기',()=>{
  const S=state([fix('2026-01-01',50000,'rot','pad'),km('2026-04-11',66000)]);
  eq([C.left(C.due(S,ROT,'2026-04-20')),C.near(C.due(S,ROT,'2026-04-20'))],['교체 시기','4,000 km 지남']);eq(C.left(C.due(S,PAD,'2026-04-20')),'점검 시기')});
test('하루 평균을 모르면 남은 거리만 표시',()=>{const d=C.due(state([fix('2026-01-01',50000,'rot')]),ROT,'2026-01-05');eq([d.date,C.left(d),d.hot],[null,'12,000 km',false])});
test('남은 거리가 akm 이하이면 강조',()=>eq(C.due(state([fix('2026-01-01',50000,'rot'),km('2026-01-03',61500)]),ROT,'2026-01-03').hot,true));
test('주기가 없는 소모품은 이력만',()=>{const d=C.due(state([fix('2026-01-01',50000,'batt')]),BATT,'2026-06-01');eq([C.free(BATT),d.date,d.hot,C.left(d)],[true,null,false,'이력만'])});
test('이력이 없는 소모품은 추정하지 않고 할 일에도 넣지 않음',()=>{const S=state([km('2026-01-01',90000)]);eq(C.due(S,OIL,'2026-06-01'),{p:OIL,unknown:true});eq(C.stops(S,'2026-06-01'),[])});

test('연비: 부분 주유를 다음 가득 주유에 합산',()=>eq(C.ecos(state([fuel('2026-01-01',1000,40),fuel('2026-01-05',1200,10,false),fuel('2026-01-10',1500,30)])).map(e=>[e.k,e.l,e.v]),[[500,40,12.5]]));
test('연비: 첫 가득 주유 전의 부분 주유는 제외',()=>eq(C.ecos(state([fuel('2026-01-01',900,10,false),fuel('2026-01-02',1000,40),fuel('2026-01-10',1300,20)])).map(e=>e.v),[15]));
test('월 지출 합계',()=>eq(C.sum(state([fuel('2026-01-01',1000,40),fuel('2026-01-31',1200,10),fuel('2026-02-01',1500,30)]),'2026-01'),2000));

test('일정 완료: 반복이 없으면 다음 날짜 없음',()=>{eq(C.nextDate({date:'2026-01-01'},'2026-01-02'),null);eq(C.nextDate({date:'2026-01-01',repeat:0},'2026-01-02'),null)});
test('일정 완료: 다음 날짜로 넘김',()=>{
  eq(C.nextDate({date:'2026-03-10',repeat:12},'2026-03-12'),'2027-03-10');
  eq(C.nextDate({date:'2026-03-10',repeat:12},'2026-03-01'),'2027-03-10'); // 미리 완료
  eq(C.nextDate({date:'2023-03-10',repeat:12},'2026-03-10'),'2027-03-10'); // 여러 번 밀림
  eq(C.nextDate({date:'2026-01-31',repeat:1},'2026-03-01'),'2026-03-31')});
test('지난 일정은 완료하기 전까지 자동으로 넘어가지 않음',()=>eq(C.stops(state([],{events:[{id:'a',name:'보험',date:'2026-01-01',repeat:12}]}),'2026-01-11').map(s=>[s.lab,s.hot]),[['10일 지남',true]]));

// 변경 표시(백업 합치기의 기준)
const T0='2026-01-01T00:00:00.000Z',T1='2026-01-02T00:00:00.000Z',data=(recs,deleted=[])=>({recs,parts:[],events:[],deleted}),rec=(id,won,updatedAt)=>({id,t:'etc',date:'2026-01-01',won,...(updatedAt?{updatedAt}:{})});
test('변경 표시: 추가·수정한 기록에만 updatedAt',()=>eq(Dt.stamp(data([rec('a',1,T0),rec('b',1,T0)]),data([rec('a',1,T0),rec('b',2,T0),rec('c',1)]),T1).recs.map(r=>r.updatedAt),[T0,T1,T1]));
test('변경 표시: 지운 기록은 deleted에 남김',()=>eq(Dt.stamp(data([rec('a',1,T0)]),data([]),T1).deleted,[{id:'a',at:T1}]));
test('변경 표시: 삭제를 되돌리면 deleted에서 빠지고 새 변경이 됨',()=>{const S=Dt.stamp(data([],[{id:'a',at:T0}]),data([rec('a',1,T0)]),T1);eq([S.deleted,S.recs[0].updatedAt],[[],T1])});
test('변경 표시: 추가를 되돌리면 deleted에 남김',()=>eq(Dt.stamp(data([rec('a',1,T0)],[{id:'z',at:T0}]),data([]),T1).deleted,[{id:'z',at:T0},{id:'a',at:T1}]));

// 백업 충돌 합치기
const T2='2026-01-03T00:00:00.000Z',full=(recs,x={})=>({v:4,demo:false,car:{name:'a',plate:'',spec:'',odo:0},days:14,akm:500,setAt:'',parts:[],events:[],recs,deleted:[],...x});
const won=S=>S.recs.map(r=>r.id+r.won);
test('합치기: 양쪽에만 있는 기록을 모두 남김',()=>eq(won(Dt.merge(full([rec('a',1,T0)]),full([rec('b',2,T0)]))),['a1','b2']));
test('합치기: 같은 기록은 나중에 고친 쪽',()=>{const A=full([rec('a',1,T1)]),B=full([rec('a',2,T0)]);eq([won(Dt.merge(A,B)),won(Dt.merge(B,A))],[['a1'],['a1']])});
test('합치기: 고친 뒤 지웠으면 삭제, 지운 뒤 고쳤으면 유지',()=>{
  const D=full([],{deleted:[{id:'a',at:T1}]});
  for(const m of[Dt.merge(D,full([rec('a',1,T0)])),Dt.merge(full([rec('a',1,T0)]),D)])eq([won(m),m.deleted],[[],[{id:'a',at:T1}]]);
  for(const m of[Dt.merge(D,full([rec('a',1,T2)])),Dt.merge(full([rec('a',1,T2)]),D)])eq([won(m),m.deleted],[['a1'],[]])});
test('합치기: 지운 소모품이 새로 설치한 앱의 기본 목록 때문에 되살아나지 않음',()=>eq(Dt.merge(full([],{parts:[OIL,PAD]}),full([],{parts:[OIL],deleted:[{id:'pad',at:T0}]})).parts.map(p=>p.id),['oil']));
test('합치기: 차 정보는 나중에 고친 쪽',()=>{const A=full([],{setAt:T0,car:{name:'옛'}}),B=full([],{setAt:T1,car:{name:'새'},days:7});eq([Dt.merge(A,B).car.name,Dt.merge(B,A).days],['새',7])});
test('합치기: 순서만 다르면 같은 내용, 다시 합쳐도 그대로',()=>{const A=full([rec('a',1,T0),rec('b',1,T1)]),B=full([rec('b',1,T1),rec('a',1,T0)]);eq([Dt.same(A,B),Dt.same(Dt.merge(A,B),A),Dt.same(A,full([rec('a',2,T0)]))],[true,true,false])});
test('변경 표시: 차 정보를 바꾸면 setAt',()=>eq([Dt.stamp(full([]),full([],{days:7}),T1).setAt,Dt.stamp(full([]),full([]),T1).setAt],[T1,'']));
const throws=o=>{try{Dt.clean(o)}catch{return true}return false};
test('읽은 파일 확인: 다른 형식은 거절',()=>eq([null,{},{v:3},full([{id:'a',t:'etc',date:'x'}]),full([{id:'a',t:'<b>',date:'2026-01-01'}]),full([{t:'etc',date:'2026-01-01'}]),full([],{v:5})].map(throws),Array(7).fill(true)));
test('읽은 파일 확인: 정상 데이터는 그대로, 값 종류는 맞춤',()=>{const A=full([rec('a',1,T0)],{parts:[{...OIL}],events:[{id:'e',name:'보험',date:'2026-01-01',repeat:12}]});eq(Dt.same(Dt.clean(A),A),true);const c=Dt.clean(full([{...rec('a','5'),photoId:'../x'}],{parts:[{id:'p',name:'x',km:'<b>',mo:1,act:'<img>'}]}));eq([c.recs[0].won,c.recs[0].photoId,c.parts[0].km,c.parts[0].act],[5,undefined,0,'교환'])});
test('CSV: 쉼표·따옴표·수식 처리',()=>eq(Dt.csv([{...rec('a',1000),memo:'=1+1, "x"'}],{etc:'지출'},()=>'세차').split('\r\n')[1],`2026-01-01,지출,세차,,1000,,,,,,"'=1+1, ""x"""`));

// 알림
const keys=(S,today,sent={},x={})=>Nt.list(S,{today,sent,...x}).map(k=>k.key),mark=ks=>Object.fromEntries(ks.map(k=>[k,'x']));
const EV=full([],{events:[{id:'e',name:'보험',date:'2026-06-20',repeat:12}]});
test('알림: 일정은 기간 안에 들면 1회, 당일 1회',()=>{
  eq([keys(EV,'2026-06-05'),keys(EV,'2026-06-06'),keys(EV,'2026-06-20')],[[],['event:e:2026-06-20:soon'],['event:e:2026-06-20:now']]);
  eq([keys(EV,'2026-06-10',mark(['event:e:2026-06-20:soon'])),keys(EV,'2026-06-20',mark(['event:e:2026-06-20:soon','event:e:2026-06-20:now']))],[[],[]])});
test('알림: 실행이 빠져도 다음에 보내고, 당일을 보낸 뒤에는 미리 알림을 보내지 않음',()=>{eq([keys(EV,'2026-06-09'),keys(EV,'2026-06-22')],[['event:e:2026-06-20:soon'],['event:e:2026-06-20:now']]);eq(keys(EV,'2026-06-10',mark(['event:e:2026-06-20:now'])),[])});
test('알림: 다음 날짜로 넘기면 다시 알림',()=>eq(keys({...EV,events:[{id:'e',name:'보험',date:'2027-06-20',repeat:12}]},'2027-06-10',mark(['event:e:2026-06-20:soon'])),['event:e:2027-06-20:soon']));
const PT=recs=>full(recs,{parts:[ROT,OIL,BATT]});
test('알림: 소모품은 예상일이 가깝거나 남은 거리가 적을 때, 시기가 됐을 때',()=>{
  const far=PT([...DRIVE]),day=i=>C.plus('2026-04-11',i),odoOff=mark(Array.from({length:20},(_,i)=>`odo:2026-04-11:${i}`)),f=(S,t)=>keys(S,t,odoOff);
  eq([f(far,day(285)),f(far,day(286)),f(far,day(300))],[[],['part:rot:m2026-01-01:soon'],['part:rot:m2026-01-01:now']]);
  eq([keys(PT([fix('2026-01-01',50000,'rot'),km('2026-01-03',61500)]),'2026-01-03'),keys(PT([fix('2026-01-01',50000,'rot'),km('2026-01-03',62000)]),'2026-01-03')],[['part:rot:m2026-01-01:soon'],['part:rot:m2026-01-01:now']])});
test('알림: 교체하면 새 기록 기준으로 다시 알림',()=>eq(keys(PT([fix('2026-01-01',50000,'rot'),fix('2026-06-01',62000,'rot'),km('2026-06-03',73900)]),'2026-06-03',mark(['part:rot:m2026-01-01:soon','part:rot:m2026-01-01:now'])),['part:rot:m2026-06-01:soon']));
test('알림: 이력이 없거나 주기가 없는 소모품은 보내지 않음',()=>eq(keys(PT([fix('2020-01-01',10,'batt'),km('2026-01-01',90000)]),'2026-01-02'),[]));
test('알림: 주행거리 입력 요청은 30일을 넘긴 뒤 30일마다',()=>{const S=full([km('2026-01-01',1000)]),d=i=>C.plus('2026-01-01',i);eq([keys(S,d(30)),keys(S,d(31)),keys(S,d(60)),keys(S,d(61)),keys(full([]),d(99))],[[],['odo:2026-01-01:1'],['odo:2026-01-01:1'],['odo:2026-01-01:2'],[]])});
test('알림: 토큰 만료 14일 전 1회',()=>{const x={expires:'2026-03-15'};eq([keys(full([]),'2026-02-28',{},x),keys(full([]),'2026-03-01',{},x),keys(full([]),'2026-03-02',mark(['token:2026-03-15']),x)],[[],['token:2026-03-15'],[]])});
const job=(x={})=>({S:EV,push:{subs:{a:{endpoint:'A'}}},log:{},today:'2026-06-10',at:'T',daily:true,...x}),sender=code=>{const got=[];return[got,async(s,m)=>(got.push(s.endpoint+' '+m.tag),typeof code==='function'?code(s):code)]};
later('발송: 두 번 실행해도 한 번만 보냄',async()=>{const[got,send]=sender(201),j=job();await Nt.deliver(j,send);await Nt.deliver(j,send);eq([got,j.log.sent],[['A event:e:2026-06-20:soon'],{'event:e:2026-06-20:soon':'T'}])});
later('발송: 실패하면 기록하지 않고 다음에 다시 보냄',async()=>{const[g1,bad]=sender(500),[g2,good]=sender(201),j=job();eq((await Nt.deliver(j,bad)).errors,1);eq(j.log.sent,{});await Nt.deliver(j,good);eq(g2.length,1)});
later('발송: 만료된 구독은 기록하고 건너뜀. 다시 켜면 보냄',async()=>{const[got,send]=sender(410),j=job();await Nt.deliver(j,send);await Nt.deliver(j,send);eq([got.length,j.log.gone,j.log.sent],[1,{a:'A'},{}]);j.push.subs.a={endpoint:'A2'};const[g2,ok]=sender(201);await Nt.deliver(j,ok);eq(g2,['A2 event:e:2026-06-20:soon'])});
later('발송: 테스트는 요청한 기기에만 1회, 매일 알림과 섞이지 않음',async()=>{const[got,send]=sender(201),j=job({daily:false,test:{id:'t1',device:'b'},push:{subs:{a:{endpoint:'A'},b:{endpoint:'B'}}}});await Nt.deliver(j,send);await Nt.deliver(j,send);eq(got,['B test:t1'])});

Promise.all(wait).then(()=>{
const bad=out.filter(r=>!r.ok);
for(const r of out)console.log((r.ok?'통과  ':'실패  ')+r.name+(r.ok?'':': '+r.why));
console.log(`${out.length}개 중 ${out.length-bad.length}개 통과`);
if(typeof document!=='undefined'){document.getElementById('out').textContent=out.map(r=>(r.ok?'통과  ':'실패  ')+r.name+(r.ok?'':': '+r.why)).join('\n')+`\n\n${out.length}개 중 ${out.length-bad.length}개 통과`}
else if(bad.length)process.exitCode=1;
});
})();
