// 알림 판단. 앱과 car-data의 워크플로(push/send.js)가 같은 파일을 쓴다. 계산은 js/calc.js와 같다
const Notify=(()=>{
const C=typeof module!=='undefined'&&typeof require!=='undefined'?require('./calc.js'):Calc;
// VAPID 공개키. 짝이 되는 비밀키는 car-data의 Actions Secret에만 있다
const KEY='BA-xoJ-KA9dj4YR1tTgAGnY_LmLZiktnZTfJs41z_POFlhLs6lptC1Xq8oLfPlSD8gnl-9woMEKXH2O0hqZTYYc';

// 지금 보내야 할 알림. sent에 있는 key는 뺀다.
// '정확히 며칠 전'이 아니라 '기간 안이고 아직 안 보냄'으로 판단해, 실행이 빠져도 다음에 보낸다
function list(S,{today:t,sent={},expires=''}){
  const o=[],add=(key,x)=>{if(!sent[key])o.push({key,...x})};
  // 미리 알림과 당일 알림. 당일 알림을 이미 보냈으면 미리 알림은 보내지 않는다
  const two=(base,now,soon,x)=>{if(now)add(base+':now',x);else if(soon&&!sent[base+':now'])add(base+':soon',x)};
  for(const k of C.tasks(S,t)){
    const x={title:k.name+', '+k.lab,body:k.sub,url:k.to};
    if(k.d)two(`part:${k.id}:${k.d.r.id}`,(k.d.days!=null&&k.d.days<=0)||(k.d.kl!=null&&k.d.kl<=0),k.hot,x); // 마지막 정비 기록이 바뀌면 다시 알린다
    else two(`event:${k.id}:${k.date}`,k.days<=0,k.hot,x)}
  const z=C.kmDate(S),g=z?C.gap(z,t):0; // 30일을 넘긴 뒤 30일마다
  if(g>30)add(`odo:${z}:${Math.floor((g-1)/30)}`,{title:'주행거리를 입력해 주세요',body:`마지막 기록이 ${C.ymd(z)}, ${g}일 전입니다`,url:'odo.html'});
  if(expires&&C.gap(t,expires)<=14)add('token:'+expires,{title:'백업 토큰 만료, '+C.left({days:C.gap(t,expires)}),body:C.ymd(expires)+', 새 토큰을 입력해 주세요',url:'settings.html#backup'});
  return o}

// 보내고 기록한다. log는 sent.json의 내용: sent(보낸 알림), gone(만료된 구독).
// send는 상태 번호를 돌려준다. 한 기기라도 받으면 보낸 것으로 하고, 모두 실패하면 남겨 두어 다음 실행에서 다시 보낸다
async function deliver({S,push,log,test,today,at,daily},send){
  const sent=log.sent??={},gone=log.gone??={};let count=0,errors=0;
  const go=async(x,ids)=>{let ok=false;
    for(const id of ids){const s=push.subs[id];if(!s||gone[id]===s.endpoint)continue;
      const code=await send(s,{title:x.title,body:x.body,url:x.url,tag:x.key});
      if(code>=200&&code<300)ok=true;else if(code===404||code===410)gone[id]=s.endpoint;else errors++}
    if(ok){sent[x.key]=at;count++}};
  const all=Object.keys(push?.subs||{});if(!all.length)return{count,errors};
  if(test?.id&&!sent['test:'+test.id])await go({key:'test:'+test.id,title:'테스트 알림',body:'알림이 정상으로 도착했습니다',url:'settings.html#notify'},[test.device]);
  if(daily&&S)for(const x of list(S,{today,sent,expires:push.expires}))await go(x,all);
  return{count,errors}}
return{KEY,list,deliver}})();
if(typeof module!=='undefined')module.exports=Notify;
