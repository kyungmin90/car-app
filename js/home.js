// index.html
// 주행거리가 하나도 없으면(처음 시작) 입력 화면을 먼저 연다. 뒤로 돌아올 수 있게 한 번만 연다
if(!odo()&&!sessionStorage.getItem('mycar-first')){sessionStorage.setItem('mycar-first','1');location.href='odo.html'}
show(()=>{
  const E=ecos(),t=now(),M=t.slice(0,7),a=perDay(),ds=dues(),unk=ds.filter(d=>d.unknown&&!free(d.p));
  $('carname').textContent=S.car.name;$('carsub').textContent=S.car.spec;$('plate').textContent=plate();$('plate').hidden=!plate();$('demo').hidden=!S.demo;
  $('quick').innerHTML=[['fuel','fuel','주유'],['fix','fix','정비'],['etc','expense','지출']].map(([k,f,l])=>`<a href="${f}.html">${ic(k)}${l}</a>`).join('');
  $('odo').innerHTML=`<b>${n(odo())}<small>km</small></b><span class="sub">${a?'하루 평균<br>'+n(a)+' km':'기록이 쌓이면<br>교체일을 예측합니다'}</span>`;
  const nt=[Backup.notice(t),Push.notice()].filter(Boolean).map(x=>({...x,hot:true}));
  $('lane').innerHTML=[...nt,...stops()].map(s=>`<a class="stop ${s.hot?'hot':''}" href="${s.to}"><span><b>${esc(s.name)}</b><span class="sub">${esc(s.sub)}</span></span><em>${esc(s.lab)}</em></a>`).join('')+(unk.length?`<a class="stop" href="parts.html"><span><b>마지막 기록을 모르는 항목</b><span class="sub">${esc(unk.map(d=>d.p.name).join(', '))}</span></span><em>${unk.length}개</em></a>`:'')||'<p class="sub" style="padding:14px 0">예정된 일이 없습니다.</p>';
  const m6=[5,4,3,2,1,0].map(i=>sum(shift(M,-i)));$('mini').innerHTML=m6.map(v=>`<i style="height:${Math.max(5,v/Math.max(1,...m6)*100)}%"></i>`).join('');
  const c=sum(M),pv=sum(shift(M,-1));$('mtotal').textContent=n(c)+'원';
  $('mdiff').textContent=pv?`지난달 전체 ${n(pv)}원보다 ${n(Math.abs(c-pv))}원 ${c>pv?'많음':'적음'}`:'지난달 기록이 없습니다';
  $('recent').innerHTML=sorted().slice(0,4).map(r=>rec(r,E)).join('')||'<p class="sub" style="padding:14px 0">아직 기록이 없습니다. 위에서 첫 주유를 기록해 보세요.</p>';
});
