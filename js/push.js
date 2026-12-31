// 푸시 구독. 구독 정보는 비공개 저장소의 push.json에 두고, 발송은 그 저장소의 워크플로가 한다
const Push=(()=>{
let st=null,watch=()=>{}; // st: 이 기기의 상태 {id,endpoint,expires,repo,checked,lost}
const fail=msg=>Object.assign(Error(msg),{kind:'push'});
const keep=async x=>{st=x;await tx('readwrite',kv=>{if(x)kv.put(x,'push');else kv.delete('push')});watch()};
const able=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window&&location.protocol!=='file:';
const manager=async()=>{const r=await Promise.race([navigator.serviceWorker.ready,new Promise(ok=>setTimeout(ok,10000))]);if(!r)throw fail('앱이 아직 준비되지 않았습니다. 앱을 닫았다가 다시 열어 주세요');return r.pushManager};
async function upload(sub,id){
  const{endpoint,keys}=sub.toJSON(),{repo,expires=''}=Backup.info;
  await Backup.edit('push.json',o=>({subs:{...o.subs,[id]:{endpoint,keys,at:new Date().toISOString()}},expires}),'알림 구독');
  await keep({id,endpoint,expires,repo,checked:Date.now(),lost:false})}

// 권한 요청은 '알림 켜기'를 눌렀을 때만 한다
async function enable(){
  if(!able())throw fail('이 브라우저에서는 알림을 쓸 수 없습니다');
  if(!Backup.info)throw fail('알림은 백업 저장소에서 보냅니다. 먼저 아래의 GitHub 백업을 연결해 주세요');
  if(await Notification.requestPermission()!=='granted')throw fail('알림이 차단돼 있습니다. 폰 설정에서 이 앱의 알림을 허용한 뒤 다시 눌러 주세요');
  const pm=await manager(),old=await pm.getSubscription();if(old)await old.unsubscribe();
  let sub;try{sub=await pm.subscribe({userVisibleOnly:true,applicationServerKey:Notify.KEY})}catch{throw fail('알림을 등록하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요')}
  await upload(sub,st?.id||uid())}
async function disable(){
  const id=st?.id;await Backup.edit('push.json',o=>{if(!o.subs?.[id])return null;const subs={...o.subs};delete subs[id];return{...o,subs}},'알림 끄기');
  await(await(await manager()).getSubscription())?.unsubscribe();await keep(null)}
async function test(){
  if(!await Backup.read('.github/workflows/notify.yml'))throw fail('저장소에 알림을 보내는 워크플로가 없습니다. notify.yml을 먼저 추가해 주세요');
  await Backup.edit('push-test.json',()=>({id:uid(),device:st.id,at:new Date().toISOString()}),'테스트 알림 요청')}

// 앱을 열 때: 구독이나 토큰 만료일이 바뀌었으면 다시 올리고, 끊겼으면 다시 켜라고 안내한다
async function check(){
  if(!st||st.lost||!able()||!Backup.info||Backup.info.kind==='auth'||!navigator.onLine)return;
  const sub=Notification.permission==='granted'?await(await manager()).getSubscription():null;
  if(!sub)return keep({...st,lost:true});
  if(sub.endpoint!==st.endpoint||(Backup.info.expires||'')!==st.expires||Backup.info.repo!==st.repo)return upload(sub,st.id);
  if(Date.now()-st.checked<216e5)return; // 만료 기록은 6시간에 한 번만 본다
  const log=await Backup.read('sent.json');await keep({...st,checked:Date.now(),lost:log?.gone?.[st.id]===st.endpoint})}
const notice=()=>st?.lost?{name:'알림이 꺼졌습니다',sub:'설정에서 알림을 다시 켜 주세요',lab:'확인',to:'settings.html#notify'}:null;
return{init:async()=>{st=await tx('readonly',kv=>kv.get('push'))||null},enable,disable,test,check:()=>check().catch(()=>{}),notice,get state(){return st},set watch(f){watch=f}}})();
