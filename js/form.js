// 입력 화면 공통: fuel, fix, expense, part, event. ?id=가 있으면 수정, 없으면 새로 추가
const k=document.body.dataset.form,qs=new URLSearchParams(location.search);
const list={part:'parts',ev:'events'}[k]||'recs',found=S[list].find(r=>r.id===qs.get('id'));
const back={part:'parts.html',ev:'settings.html'}[k]||(found?'log.html':'index.html');
const draft={k,id:found?.id,v:found?{...found}:{date:now(),
  ...(k==='fuel'?{full:true,price:sorted().find(r=>r.t==='fuel')?.price}:{}),
  ...(k==='fix'?{items:qs.get('item')?[qs.get('item')]:[]}:{}),
  ...(k==='etc'?{cat:'주차'}:{})}};
const F=(k,l,v,x='')=>`<label class="f" for="d-${k}">${l}<input id="d-${k}" name="${k}" value="${esc(v??'')}" ${x}></label>`,N='inputmode="numeric" data-n autocomplete="off"',nv=v=>v?n(v):'';
{
  const d=draft,v=d.v;let h='';
  const kmHint=odo()?`placeholder="최근 ${n(odo())}"`:'';
  if(k==='fuel')h=F('date','날짜',v.date,'type="date"')+F('km','주행거리 (km)',nv(v.km),N+' '+kmHint)+`<div class="two" style="margin:0">${F('won','금액 (원)',nv(v.won),N)}${F('price','리터당 단가 (원)',nv(v.price),N)}</div>`+F('l','주유량 (L), 금액과 단가로 자동 계산',v.l||'','inputmode="decimal" autocomplete="off"')+`<label class="check"><input type="checkbox" name="full" id="d-full" ${v.full?'checked':''}>가득 주유 (연비 계산에 사용)</label>`+F('place','주유소',v.place)+F('memo','메모',v.memo);
  if(k==='odo')h=F('date','날짜',v.date,'type="date"')+F('km','계기판 주행거리 (km)',nv(v.km),N+' '+kmHint)+'<p class="sub" style="margin-top:8px">하루 평균 주행거리와 소모품 교체 예상일을 다시 계산합니다.</p>'+(odo()?'':'<a class="link" href="settings.html#backup">백업에서 복원하기</a>');
  if(k==='fix')h=F('date','날짜',v.date,'type="date"')+F('km','주행거리 (km)',nv(v.km),N+' '+kmHint)+`<p style="font-weight:600;font-size:15px;margin-top:14px">교체·점검한 항목</p><div class="chips" style="margin-top:6px">${S.parts.map(p=>`<label><input type="checkbox" name="items" value="${esc(p.id)}" ${v.items?.includes(p.id)?'checked':''}>${esc(p.name)}</label>`).join('')}</div>`+F('part','부품명 또는 작업 내용',v.part)+F('won','비용 (원)',nv(v.won),N)+F('place','정비소',v.place)+F('memo','메모',v.memo)+`<label class="f" for="d-file">명세서 사진<input id="d-file" type="file" accept="image/*" style="display:block"></label><div id="ph"></div>`;
  if(k==='etc')h=F('date','날짜',v.date,'type="date"')+`<label class="f" for="d-cat">항목<select id="d-cat" name="cat">${CATS.map(c=>`<option ${c===v.cat?'selected':''}>${c}</option>`).join('')}</select></label>`+F('won','금액 (원)',nv(v.won),N)+F('memo','메모',v.memo);
  if(k==='part')h=F('name','이름',v.name)+`<div class="two" style="margin:0">${F('km','주기 (km)',nv(v.km),N)}${F('mo','주기 (개월)',v.mo||'',N)}</div><p class="sub" style="margin-top:8px">한쪽만 쓰면 다른 쪽은 비워 두세요.</p><label class="f" for="d-act">구분<select id="d-act" name="act">${['교환','점검'].map(a=>`<option ${a===(v.act||'교환')?'selected':''}>${a}</option>`).join('')}</select></label>${v.note?`<p class="sub" style="margin-top:12px">${esc(v.note)}</p>`:''}${d.id?`<div class="acts"><a class="btn" href="fix.html?item=${encodeURIComponent(d.id)}">${v.act==='점검'?'점검':'교체'} 기록하기</a></div>`:''}`;
  if(k==='ev')h=F('name','일정 이름',v.name)+F('date','날짜',v.date,'type="date"')+`<label class="f" for="d-repeat">반복<select id="d-repeat" name="repeat">${[...new Set([0,1,3,6,12,24,v.repeat||0])].sort((a,b)=>a-b).map(m=>`<option value="${m}" ${m===(v.repeat||0)?'selected':''}>${!m?'반복 없음':m%12?m+'개월마다':m/12+'년마다'}</option>`).join('')}</select></label>${d.id?'<div class="acts"><button type="button" class="btn" id="done">완료</button></div><p class="sub" style="margin-top:8px">완료하면 다음 날짜로 넘어가고, 반복이 없으면 목록에서 지웁니다.</p>':''}`;
  $('title').textContent=({part:'소모품',ev:'일정'}[k]||T[k])+(d.id?' 수정':k==='part'||k==='ev'?' 추가':k==='odo'?' 입력':' 기록');
  $('back').href=back;
  $('form').innerHTML=h+`<p class="warn" id="warn" role="alert" hidden></p><div class="foot">${d.id?'<button type="button" class="btn d" id="del">삭제</button>':''}<button class="btn p">저장</button></div>`;
}
const showPhoto=b=>{$('ph').innerHTML=`<img class="thumb" alt="첨부한 명세서" src="${URL.createObjectURL(b)}">`};
if(k==='fix'&&draft.v.photoId)getPhoto(draft.v.photoId).then(b=>{if(b&&!draft.photo)showPhoto(b)}).catch(()=>{});
const read=()=>{const f=new FormData($('form')),g=k=>String(f.get(k)??'').trim(),k=draft.k,v={...draft.v};
  if(k==='part')return{...v,name:g('name'),km:num(g('km')),mo:num(g('mo')),act:g('act')};if(k==='ev')return{...v,name:g('name'),date:g('date'),repeat:num(g('repeat'))};
  Object.assign(v,{t:k,date:g('date'),won:num(g('won')),memo:g('memo')});if(k!=='etc'){v.km=num(g('km'));v.place=g('place')}
  if(k==='fuel')Object.assign(v,{l:num(g('l')),price:num(g('price')),full:f.has('full')});if(k==='fix')Object.assign(v,{items:f.getAll('items'),part:g('part')});if(k==='etc')v.cat=g('cat');return v};
function check(v){const k=draft.k;if(k==='part')return v.name?'':'이름을 입력해 주세요.';if(!v.date)return'날짜를 선택해 주세요.';if(k==='ev')return v.name?'':'일정 이름을 입력해 주세요.';
  if(k==='fuel'&&(!v.km||!v.won||!v.l))return'주행거리, 금액, 주유량을 입력해 주세요.';if((k==='fix'||k==='odo')&&!v.km)return'주행거리를 입력해 주세요.';if(k==='fix'&&!v.items.length&&!v.part)return'소모품을 고르거나 작업 내용을 적어 주세요.';if(k==='etc'&&!v.won)return'금액을 입력해 주세요.';
  if(v.km&&draft.ok!==v.km+v.date){const o=S.recs.filter(r=>r.km&&r.id!==draft.id),b=Math.max(0,...o.filter(r=>r.date<v.date).map(r=>r.km)),a=Math.min(...o.filter(r=>r.date>v.date).map(r=>r.km));if(v.km<b||v.km>a){draft.ok=v.km+v.date;return`앞뒤 기록(${v.km<b?n(b):n(a)} km)과 맞지 않습니다. 맞는 값이면 저장을 한 번 더 눌러 주세요.`}}return''}
$('form').addEventListener('submit',e=>{e.preventDefault();const v=read(),w=check(v);
  if(w){$('warn').textContent=w;$('warn').hidden=false;$('warn').scrollIntoView({block:'center'});return}
  commit('저장했습니다',()=>{if(draft.id)S[list]=S[list].map(r=>r.id===draft.id?{...v,id:r.id}:r);else S[list].push({...v,id:uid()})},back,draft.photo?[draft.photo]:[])});
if($('del'))$('del').onclick=()=>commit('삭제했습니다',()=>{S[list]=S[list].filter(r=>r.id!==draft.id)},back);
if($('done'))$('done').onclick=()=>{const v=read(),w=check(v);if(w){$('warn').textContent=w;$('warn').hidden=false;return}
  const d=Calc.nextDate(v,now());commit(d?`완료했습니다. 다음 날짜는 ${ymd(d)}입니다`:'완료한 일정을 지웠습니다',()=>{S.events=d?S.events.map(e=>e.id===draft.id?{...v,id:e.id,date:d}:e):S.events.filter(e=>e.id!==draft.id)},back)};
$('form').addEventListener('input',e=>{const t=e.target;$('warn').hidden=true;if(t.dataset.n!=null)t.value=nv(num(t.value));
  if(draft.k==='fuel'&&(t.name==='won'||t.name==='price')){const w=num($('d-won').value),p=num($('d-price').value);if(w&&p)$('d-l').value=(w/p).toFixed(2)}});
$('form').addEventListener('change',async e=>{if(e.target.id!=='d-file'||!e.target.files[0])return;const d=draft;try{const b=await createImageBitmap(e.target.files[0]),z=Math.min(1,1000/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*z;c.height=b.height*z;c.getContext('2d').drawImage(b,0,0,c.width,c.height);const blob=await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),'image/jpeg',.7));d.photo={id:uid(),blob};d.v.photoId=d.photo.id;showPhoto(blob)}catch{toast('이 사진은 열 수 없습니다')}});
