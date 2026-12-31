// 계산과 데이터 형식 테스트. Node: node test/calc.test.js   브라우저: test/index.html 열기
(()=>{
const C=typeof module!=='undefined'&&typeof require!=='undefined'?require('../js/calc.js'):Calc;
const Dt=typeof module!=='undefined'&&typeof require!=='undefined'?require('../js/data.js'):Data;
const out=[];
const test=(name,fn)=>{try{fn();out.push({name,ok:true})}catch(e){out.push({name,ok:false,why:e.message})}};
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

const bad=out.filter(r=>!r.ok);
for(const r of out)console.log((r.ok?'통과  ':'실패  ')+r.name+(r.ok?'':': '+r.why));
console.log(`${out.length}개 중 ${out.length-bad.length}개 통과`);
if(typeof document!=='undefined'){document.getElementById('out').textContent=out.map(r=>(r.ok?'통과  ':'실패  ')+r.name+(r.ok?'':': '+r.why)).join('\n')+`\n\n${out.length}개 중 ${out.length-bad.length}개 통과`}
else if(bad.length)process.exitCode=1;
})();
