// car-data의 워크플로가 실행하는 발송 코드. 판단은 js/notify.js, 이 파일은 파일 읽기와 전송만 한다
const fs=require('fs'),path=require('path'),Calc=require('../js/calc.js'),Data=require('../js/data.js'),Notify=require('../js/notify.js');
const at=f=>path.join(process.env.DATA_DIR,f),read=f=>fs.existsSync(at(f))?JSON.parse(fs.readFileSync(at(f),'utf8')):null;
(async()=>{
  const privateKey=(process.env.VAPID_PRIVATE_KEY||'').trim();if(!privateKey)throw Error('Actions Secret에 VAPID_PRIVATE_KEY가 없습니다'); // 붙여 넣을 때 섞인 줄바꿈은 뺀다
  if(!/^[\w-]{43}$/.test(privateKey))throw Error(`VAPID_PRIVATE_KEY의 형식이 다릅니다. 43자여야 하는데 ${privateKey.length}자입니다. 비밀키를 다시 복사해 등록해 주세요`);
  const{sendNotification}=await import('web-push'),raw=read('data.json'),log=read('sent.json')||{},now=new Date();
  const vapidDetails={subject:'https://kyungmin90.github.io/car-app/',publicKey:Notify.KEY,privateKey};
  // 실행이 늦어도 하루 안에는 받게 하고, 그 뒤에는 오래된 알림이 되므로 버린다
  const send=(sub,msg)=>sendNotification({endpoint:sub.endpoint,keys:sub.keys},JSON.stringify(msg),{vapidDetails,TTL:86400,urgency:'high',timeout:20000}).then(r=>r.statusCode,e=>{console.log('전송 실패',e.statusCode||e.code||e.message);return e.statusCode||0});
  // 테스트 요청으로 실행됐을 때는 테스트만 보낸다. 오늘 날짜는 워크플로의 TZ(Asia/Seoul) 기준
  const r=await Notify.deliver({S:raw&&Data.clean(raw),push:read('push.json'),log,test:read('push-test.json'),today:Calc.iso(now),at:now.toISOString(),daily:process.env.GITHUB_EVENT_NAME!=='push'},send);
  fs.writeFileSync(at('sent.json'),JSON.stringify(log,null,1)+'\n');
  console.log(`보냄 ${r.count}건, 실패 ${r.errors}건`);if(r.errors)process.exitCode=1; // 알림 내용은 로그에 남기지 않는다
})().catch(e=>{console.error(e.message);process.exitCode=1});
