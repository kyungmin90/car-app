// 테스트용 예시 데이터. 실제 앱에서는 불러오지 않는다
function seed(){
  const s=base(),t=now();s.demo=true;let km=90180;
  const step=[452,478,431,466,489,440,472,458,425,481,463,447,470],e=[12.900,12.400,13.300,13.100,12.600,12.200,13.500,13,12.700,13.200,12.500,12.800,12.900],pr=[1652,1648,1655,1661,1670,1668,1659,1645,1640,1638,1649,1658,1660];
  step.forEach((k,i)=>{const l=+(k/e[i]).toFixed(1);s.recs.push({id:'f'+i,t:'fuel',date:Calc.plus(t,-4-i*14),km,l,price:pr[i],won:Math.round(l*pr[i]/100)*100,full:true,place:i%3?'집 근처 주유소':'회사 앞 주유소'});km-=k});
  const f=(d,km,won,items,part,place,memo='')=>s.recs.push({id:'m'+d,t:'fix',date:Calc.plus(t,-d),km,won,items,part,place,memo});
  f(163,85010,28000,['cabin'],'활성탄 필터','직접 교체');f(273,81100,124000,['oil','air'],'합성유 0W-20','동네 정비소','오일필터 같이 교체');f(480,74300,612000,['tire','bfluid'],'타이어 4본','타이어 전문점','휠 얼라인먼트 포함');f(700,67100,145000,['batt'],'AGM 배터리','출장 교체');
  [[2,'주차',12000,'시내 공영주차장'],[9,'세차',15000,'셀프세차'],[16,'통행료',9800,'고속도로'],[37,'세차',15000,'셀프세차'],[44,'주차',8000,''],[66,'용품',32000,'워셔액, 와이퍼'],[95,'통행료',14200,'고속도로'],[128,'세차',35000,'손세차'],[299,'보험',684000,'자동차보험 1년']].forEach(([d,cat,won,memo])=>s.recs.push({id:'e'+d,t:'etc',date:Calc.plus(t,-d),won,cat,memo}));
  s.events=[{id:'ins',name:'자동차보험 만기',date:Calc.plus(t,66),repeat:12},{id:'chk',name:'정기검사',date:Calc.plus(t,112),repeat:24}];return s}
