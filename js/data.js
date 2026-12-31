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
  S.deleted=[...del.values()];return S}
return{stamp}})();
if(typeof module!=='undefined')module.exports=Data;
