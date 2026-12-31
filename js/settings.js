// settings.html
show(()=>{
  for(const[i,v]of[['s-name',S.car.name],['s-plate',plate()],['s-spec',S.car.spec],['s-days',S.days],['s-km',S.akm]])$(i).value=v;
  $('evs').innerHTML=[...S.events].sort((x,y)=>x.date.localeCompare(y.date)).map(e=>`<a class="part row" style="display:flex" href="event.html?id=${encodeURIComponent(e.id)}"><b>${esc(e.name)}</b><span>${ymd(e.date)}</span></a>`).join('')||'<p class="sub">등록한 일정이 없습니다.</p>';
  const s=stops()[0];$('push').innerHTML=s?`<div class="push"><b>${esc(s.name)}, ${esc(s.lab)}</b><span class="sub">${esc(s.sub)}</span></div>`:'<p class="sub">예정된 알림이 없습니다.</p>';
});
for(const[i,f]of[['s-name',v=>S.car.name=v],['s-plate',v=>S.car.plate=v.trim()],['s-spec',v=>S.car.spec=v],['s-days',v=>S.days=+v],['s-km',v=>S.akm=+v]])$(i).addEventListener('change',async e=>{const x=e.target.value,ok=await change(()=>f(x));render();if(!ok)toast(FAIL)});
$('copy').onclick=()=>navigator.clipboard.writeText(JSON.stringify(S,null,1)).then(()=>toast('전체 기록을 복사했습니다'),()=>toast('복사할 수 없습니다'));
