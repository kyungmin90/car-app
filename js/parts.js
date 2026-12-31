// parts.html
show(()=>{
  const ds=dues();
  $('partlist').innerHTML=ds.map(d=>`<a class="part ${d.hot?'hot':''}" href="part.html?id=${encodeURIComponent(d.p.id)}"><span class="row"><b>${esc(d.p.name)}</b><span class="left">${free(d.p)?'이력만':d.unknown?'확인 필요':left(d)}</span></span>${free(d.p)?`<small>${d.r?'마지막 '+ymd(d.r.date)+(d.r.km?', '+n(d.r.km)+' km':''):'정해진 주기 없음'}</small>`:d.unknown?`<small>${cyc(d.p)}<br>${first(d.p)}</small>`:`<span class="bar" style="display:block"><i style="width:${Math.min(100,Math.max(0,d.used*100))}%"></i></span><small>${cyc(d.p)}<br>${esc(near(d))}</small>`}</a>`).join('');
});
