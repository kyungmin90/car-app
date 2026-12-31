// stats.html
let mon=now().slice(0,7);
function chart(E=ecos().slice(-12)){const s=$('ecoc'),W=s.clientWidth,H=180;if(!W)return;s.style.display=E.length>1?'block':'none';if(E.length<2){s.innerHTML='';return}
  const v=E.map(e=>e.v),lo=Math.floor(Math.min(...v)-.3),hi=Math.ceil(Math.max(...v)+.3),x=i=>34+i*(W-50)/(E.length-1),y=q=>H-28-(q-lo)/(hi-lo)*(H-48),tx=(a,b,c,k='middle')=>`<text x="${a}" y="${b}" text-anchor="${k}" font-size="13" fill="var(--sub)">${c}</text>`;
  s.innerHTML=[lo,hi].map(q=>`<path d="M34 ${y(q)}H${W-8}" stroke="var(--line)"/>`+tx(26,y(q)+4,q,'end')).join('')+`<path d="M${E.map((e,i)=>x(i)+' '+y(e.v)).join('L')}" fill="none" stroke="var(--link)" stroke-width="3" stroke-linejoin="round"/>`+E.map((e,i)=>`<circle cx="${x(i)}" cy="${y(e.v)}" r="4" fill="var(--link)"/>`).join('')+tx(34,H-6,md(E[0].date),'start')+tx(W-8,H-6,md(E.at(-1).date),'end')}
show(()=>{
  const E=ecos(),M=now().slice(0,7);
  $('stm').textContent=`${mon.slice(0,4)}년 ${+mon.slice(5)}월`;$('next').disabled=mon>=M;$('next').style.opacity=mon>=M?.3:1;const tot=sum(mon);$('sttotal').textContent=n(tot)+'원';
  const g={};S.recs.filter(r=>r.date.startsWith(mon)&&r.won).forEach(r=>{const k=r.t==='etc'?r.cat:T[r.t];g[k]=(g[k]||0)+(r.won||0)});
  $('cats').innerHTML=Object.entries(g).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="cat"><span>${esc(k)}</span><span class="bar"><i style="width:${tot?v/tot*100:0}%"></i></span><b>${n(v)}원</b></div>`).join('')||'<p class="sub">이 달에는 기록이 없습니다.</p>';
  const ms=[5,4,3,2,1,0].map(i=>shift(M,-i)),mx=Math.max(1,...ms.map(sum));
  $('cols').innerHTML=ms.map(m=>`<button data-m="${m}" class="${m===mon?'on':''}" aria-label="${+m.slice(5)}월 ${n(sum(m))}원"><span>${(sum(m)/1e4).toFixed(1)}</span><i style="height:${sum(m)/mx*130}px"></i><span>${+m.slice(5)}월</span></button>`).join('');
  const k=E.reduce((a,e)=>a+e.k,0),l=E.reduce((a,e)=>a+e.l,0);$('eco').innerHTML=E.length?`<div><small>최근 연비</small><b>${E.at(-1).v.toFixed(1)} km/L</b></div><div><small>전체 평균</small><b>${(k/l).toFixed(1)} km/L</b></div>`:'<p class="sub">가득 주유를 두 번 기록하면 계산됩니다.</p>';chart(E.slice(-12))
});
const ro=new ResizeObserver(()=>chart());ro.observe($('ecoc'));
$('prev').onclick=()=>{mon=shift(mon,-1);render()};
$('next').onclick=()=>{if(mon<now().slice(0,7)){mon=shift(mon,1);render()}};
$('cols').addEventListener('click',e=>{const b=e.target.closest('button');if(b){mon=b.dataset.m;render()}});
