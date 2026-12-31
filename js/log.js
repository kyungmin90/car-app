// log.html
let filt='all';
show(()=>{
  const R=sorted(),E=ecos();
  $('filters').innerHTML=[['all','전체'],...Object.entries(T)].map(([k,l])=>`<button data-f="${k}" aria-pressed="${k===filt}">${l}</button>`).join('');
  const q=$('q').value.trim().toLowerCase(),L=R.filter(r=>(filt==='all'||r.t===filt)&&(!q||[title(r),r.part,r.place,r.memo].join(' ').toLowerCase().includes(q)));let m='',h='';
  for(const r of L){const k=r.date.slice(0,7);if(k!==m){m=k;h+=`<div class="month"><span>${k.slice(0,4)}년 ${+k.slice(5)}월</span><span>${n(L.filter(x=>x.date.startsWith(k)).reduce((a,x)=>a+(x.won||0),0))}원</span></div>`}h+=rec(r,E)}
  $('loglist').innerHTML=h||'<p class="sub" style="padding:24px 0">해당하는 기록이 없습니다.</p>'
});
$('q').addEventListener('input',()=>render());
$('filters').addEventListener('click',e=>{const b=e.target.closest('button');if(b){filt=b.dataset.f;render()}});
