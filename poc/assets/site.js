(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=n=>n<0?'('+Math.abs(n).toLocaleString('en-US')+')':n.toLocaleString('en-US');
const cell=(n,c='')=>'<td class="num '+(n<0?'neg ':'')+c+'">'+fmt(n)+'</td>';

// menu
const mb=$('.menu'),nav=$('.top nav');
if(mb){mb.onclick=()=>{const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)};$$('a',nav).forEach(a=>a.onclick=()=>{nav.classList.remove('open');mb.setAttribute('aria-expanded','false')})}

// travelling file on the home map
const run=$('[data-run]');
if(run){
  const map=$('.map',run),msg=$('.ticker p',run),btn=$('.ticker button',run);
  const t=document.createElement('div');t.className='token';t.setAttribute('aria-hidden','true');map.appendChild(t);
  const path=[['route','','A request arrives and is routed to the right skill.'],['prepare','','The file is prepared and leaves with a hand-off note.'],['review','bad','Review: returned. One difference is not explained.'],['prepare','bad','The preparer explains the difference.'],['review','ok','Review again: pass with points.'],['read','ok','Executive read: one sentence says what matters.'],['people','ok','A person approves, posts and sends.']];
  const put=k=>{const s=$('.'+k,map);t.style.transform='translate('+(s.offsetLeft+s.offsetWidth-44)+'px,'+(s.offsetTop+14)+'px)'};
  let timer,at=0;
  const step=i=>{at=i;const p=path[i];put(p[0]);t.className='token live '+p[1];msg.textContent=p[2];if(i<path.length-1)timer=setTimeout(()=>step(i+1),1900)};
  const go=()=>{clearTimeout(timer);still?step(path.length-1):step(0)};
  btn.onclick=go;addEventListener('resize',()=>put(path[at][0]));
  (document.fonts?document.fonts.ready:Promise.resolve()).then(()=>setTimeout(go,500));
}

// stage details
const det=$('[data-detail]');
if(det){const D=JSON.parse($('#stage-data').textContent);
  const show=k=>{$$('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.stage===k));const d=D[k];det.innerHTML='<div><h3>'+d.t+'</h3><p class="ct">'+d.c+'</p></div><div><p>'+d.a+'</p><p>'+d.b+'</p></div>'};
  $$('[data-stage]').forEach(b=>b.onclick=()=>show(b.dataset.stage));show('route')}

// one file, start to finish
const walk=$('[data-walk]');
if(walk){const docs=$$('.doc',walk),bs=$$('ol button',walk),pv=$('[data-prev]',walk),nx=$('[data-next]',walk);let i=0;
  const go=n=>{i=Math.max(0,Math.min(docs.length-1,n));docs.forEach((d,k)=>d.hidden=k!==i);bs.forEach((b,k)=>k===i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));pv.disabled=i===0;nx.disabled=i===docs.length-1;[pv,nx].forEach(b=>b.style.opacity=b.disabled?.35:1)};
  bs.forEach((b,k)=>b.onclick=()=>go(k));pv.onclick=()=>go(i-1);nx.onclick=()=>go(i+1);go(0)}

// capability filters
const fl=$('[data-filters]');
if(fl){const cnt=$('.count');const go=v=>{$$('button',fl).forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===v));let n=0;
   $$('.cat').forEach(c=>{let any=0;$$('.cap',c).forEach(x=>{const ok=v==='all'||x.dataset.s===v;x.hidden=!ok;if(ok){any++;n++}});c.hidden=!any});
   cnt.textContent=v==='all'?n+' capabilities, drawn from 41 skills':n+(n===1?' capability':' capabilities')+' at this stage'};
  $$('button',fl).forEach(b=>b.onclick=()=>go(b.dataset.f));go('all')}

// tooltip
let tip;const showTip=(h,x,y)=>{if(!tip){tip=document.createElement('div');tip.className='tip';document.body.appendChild(tip)}tip.innerHTML=h;tip.style.opacity=1;const w=tip.offsetWidth;tip.style.left=Math.max(8,Math.min(innerWidth-w-8,x-w/2))+'px';tip.style.top=Math.max(8,y-tip.offsetHeight-14)+'px'};
const bindTips=r=>$$('[data-tip]',r).forEach(e=>{const s=()=>{const b=e.getBoundingClientRect();showTip(e.dataset.tip,b.left+b.width/2,b.top)};e.addEventListener('mouseenter',s);e.addEventListener('focus',s);e.addEventListener('click',s);['mouseleave','blur'].forEach(v=>e.addEventListener(v,()=>{if(tip)tip.style.opacity=0}))});

// ---- report data: every figure is invented ----
const PL=[['Revenue',[['Product sales',4180,4050],['Services',620,700],['Other income',95,80]]],['Cost of sales',[['Materials',-610,-580],['Delivery',-540,-560],['Payment fees',-118,-110]]],['Operating costs',[['People',-1820,-1790],['Marketing',-465,-520],['Premises and admin',-298,-290]]]];
const CASH={open:3200,min:1500,r:[820,610,940,560,700,980,520,640,1010,1090,760,890,920],p:[760,1240,690,980,1120,700,1190,820,760,950,740,810,830]};
const TR=[['Payroll',9,9],['Bank and cash',24,24],['Revenue',18,21],['Payables',22,26],['Fixed assets',11,14],['Reporting',6,16]];
const BS=[['Cash',3200,3200,'ok'],['Receivables',2845,2845,'ok'],['Inventory',1360,1328,'bad'],['Fixed assets',4210,4210,'ok'],['Payables',-2190,-2190,'pt'],['Accruals',-874,-887,'bad'],['Loans',-2400,-2400,'ok'],['Equity',-6151,-6151,'ok']];
const sum=(a,i)=>a.reduce((s,x)=>s+x[i],0);

const rPL=$('[data-pl]');
if(rPL){const all=PL.flatMap(g=>g[1]),A=sum(all,1),P=sum(all,2);
  $('#pl-title').textContent='Operating result '+fmt(A)+', '+fmt(Math.abs(A-P))+(A>=P?' ahead of':' behind')+' plan';
  const rv=sum(PL[0][1],1),cs=sum(PL[1][1],1);
  $('#pl-k').innerHTML=[[fmt(rv),'Revenue'],[((rv+cs)/rv*100).toFixed(1)+'%','Gross margin'],[fmt(A),'Operating result'],[fmt(A-P),'Against plan']].map(k=>'<div><strong>'+k[0]+'</strong><span>'+k[1]+'</span></div>').join('');
  rPL.innerHTML='<thead><tr><th>Line</th><th>Actual</th><th>Plan</th><th>Variance</th></tr></thead>'+PL.map((g,i)=>'<tbody><tr class="g"><td><button aria-expanded="true">'+g[0]+'</button></td>'+cell(sum(g[1],1))+cell(sum(g[1],2))+cell(sum(g[1],1)-sum(g[1],2))+'</tr>'+g[1].map(l=>'<tr class="c"><td>'+l[0]+'</td>'+cell(l[1])+cell(l[2])+cell(l[1]-l[2])+'</tr>').join('')+'</tbody>').join('')+'<tbody><tr class="tot"><td>Operating result</td>'+cell(A)+cell(P)+cell(A-P)+'</tr></tbody>';
  $$('button',rPL).forEach(b=>b.onclick=()=>{const o=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',o);$$('.c',b.closest('tbody')).forEach(r=>r.hidden=!o)});
  const v=all.map(l=>[l[0],l[1]-l[2],l]).sort((a,b)=>b[1]-a[1]),W=460,x0=245,k=1.25,h=34;
  $('#pl-ch').innerHTML='<svg class="ch" viewBox="0 0 '+W+' '+(v.length*h+6)+'" role="img" aria-label="Variance to plan by line, from product sales 130 favourable to services 80 adverse"><line x1="'+x0+'" x2="'+x0+'" y1="0" y2="'+(v.length*h)+'" stroke="#9da2a9"/>'+v.map((d,i)=>{const w=Math.abs(d[1])*k,y=i*h+8,pos=d[1]>=0,x=pos?x0:x0-w,r=Math.min(4,w);
    const p=pos?'M'+x0+' '+y+'h'+(w-r)+'q'+r+' 0 '+r+' '+r+'v'+(18-2*r)+'q0 '+r+' -'+r+' '+r+'h-'+(w-r)+'z':'M'+x0+' '+y+'h-'+(w-r)+'q-'+r+' 0 -'+r+' '+r+'v'+(18-2*r)+'q0 '+r+' '+r+' '+r+'h'+(w-r)+'z';
    return '<g tabindex="0" data-tip="<b>'+d[0]+'</b><br>Actual '+fmt(d[2][1])+', plan '+fmt(d[2][2])+'"><rect x="0" y="'+(y-8)+'" width="'+W+'" height="'+h+'" fill="transparent"/><path d="'+p+'" fill="'+(pos?'var(--c-pos)':'var(--c-neg)')+'"/><text x="0" y="'+(y+14)+'">'+d[0]+'</text><text class="v" x="'+(pos?x0+w+7:x0-w-7)+'" y="'+(y+14)+'" text-anchor="'+(pos?'start':'end')+'">'+fmt(d[1])+'</text></g>'}).join('')+'</svg>';
}
const rC=$('#cash-ch');
if(rC){const c=[];CASH.r.reduce((b,r,i)=>c[i]=b+r-CASH.p[i],CASH.open);const lo=Math.min(...c),wk=c.indexOf(lo)+1;
  $('#cash-title').textContent='Cash falls '+fmt(CASH.min-lo)+' below the minimum in week '+wk;
  $('#cash-k').innerHTML=[[fmt(CASH.open),'Opening cash'],[fmt(lo),'Lowest point, week '+wk],[fmt(c[12]),'Closing cash, week 13'],[fmt(CASH.min),'Agreed minimum']].map(k=>'<div><strong>'+k[0]+'</strong><span>'+k[1]+'</span></div>').join('');
  const W=900,H=320,L=56,R=70,T=14,B=34,X=i=>L+i*(W-L-R)/12,Y=v=>T+(4000-v)*(H-T-B)/4000;
  rC.innerHTML='<svg class="ch" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Closing cash by week against the agreed minimum of 1,500">'+[0,1000,2000,3000,4000].map(v=>'<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="#e0e2e5"/><text x="'+(L-10)+'" y="'+(Y(v)+5)+'" text-anchor="end">'+fmt(v)+'</text>').join('')
   +'<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(CASH.min)+'" y2="'+Y(CASH.min)+'" stroke="#5b606b" stroke-width="1.5" stroke-dasharray="6 4"/><text x="'+L+'" dx="8" y="'+(Y(CASH.min)+20)+'">Minimum 1,500</text>'
   +'<polyline fill="none" stroke="var(--c-pos)" stroke-width="2" stroke-linejoin="round" points="'+c.map((v,i)=>X(i)+','+Y(v)).join(' ')+'"/>'
   +c.map((v,i)=>'<g tabindex="0" data-tip="<b>Week '+(i+1)+'</b><br>Closing '+fmt(v)+'<br>In '+fmt(CASH.r[i])+', out '+fmt(CASH.p[i])+'"><rect x="'+(X(i)-32)+'" y="'+T+'" width="64" height="'+(H-T-B)+'" fill="transparent"/><circle cx="'+X(i)+'" cy="'+Y(v)+'" r="'+(v===lo?6.5:4.5)+'" fill="'+(v===lo?'var(--c-neg)':'var(--c-pos)')+'" stroke="#fff" stroke-width="2"/></g><text x="'+X(i)+'" y="'+(H-8)+'" text-anchor="middle">'+(i+1)+'</text>').join('')
   +'<text class="v" x="'+(X(12)+12)+'" y="'+(Y(c[12])+5)+'">'+fmt(c[12])+'</text><text class="v" x="'+X(wk-1)+'" y="'+(Y(lo)+26)+'" text-anchor="middle">'+fmt(lo)+'</text></svg>';
  $('#cash-t').innerHTML='<thead><tr><th>Week</th><th>Receipts</th><th>Payments</th><th>Closing</th></tr></thead><tbody>'+c.map((v,i)=>'<tr><td>'+(i+1)+'</td>'+cell(CASH.r[i])+cell(-CASH.p[i])+cell(v)+'</tr>').join('')+'</tbody>';
}
const rS=$('#st-bars');
if(rS){const d=sum(TR,1),t=sum(TR,2);$('#st-title').textContent=d+' of '+t+' lines are done, and reporting is waiting on revenue';
  $('#st-k').innerHTML=[[Math.round(d/t*100)+'%','Lines complete'],[t-d,'Lines still open'],[TR.filter(x=>x[1]===x[2]).length+' of '+TR.length,'Tracks finished'],[3,'Decisions needed']].map(k=>'<div><strong>'+k[0]+'</strong><span>'+k[1]+'</span></div>').join('');
  rS.innerHTML=TR.map(x=>'<div class="bar"><span>'+x[0]+'</span><div class="tr"><div class="fl" style="width:'+x[1]/x[2]*100+'%"></div></div><span class="num">'+x[1]+' / '+x[2]+'</span></div>').join('')}
const rB=$('#bs-t');
if(rB){const V={ok:'<span class="vd ok">✓ Pass</span>',pt:'<span class="vd pt">● Pass with points</span>',bad:'<span class="vd bad">↩ Return</span>'},dif=BS.reduce((s,b)=>s+Math.abs(b[1]-b[2]),0),ok=BS.filter(b=>b[3]!=='bad').length;
  $('#bs-title').textContent=ok+' of '+BS.length+' balances are supported, and '+dif+' is still to explain';
  $('#bs-k').innerHTML=[[BS.length,'Balances reviewed'],[ok,'Supported'],[BS.length-ok,'Returned to the preparer'],[dif,'Unexplained, in total']].map(k=>'<div><strong>'+k[0]+'</strong><span>'+k[1]+'</span></div>').join('');
  rB.innerHTML='<thead><tr><th>Balance</th><th class="tx">Verdict</th><th>Ledger</th><th>Support</th><th>Difference</th></tr></thead><tbody>'+BS.map(b=>'<tr><td>'+b[0]+'</td><td class="tx">'+V[b[3]]+'</td>'+cell(b[1])+cell(b[2])+cell(b[1]-b[2])+'</tr>').join('')+'<tr class="tot"><td>Total</td><td></td>'+cell(sum(BS,1))+cell(sum(BS,2))+cell(sum(BS,1)-sum(BS,2))+'</tr></tbody>'}
const tb=$('.tabs');
if(tb){const bs=$$('button',tb),go=(b,f)=>{bs.forEach(x=>{const on=x===b;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;$('#'+x.getAttribute('aria-controls')).hidden=!on});if(f)b.focus()};
  bs.forEach((b,i)=>{b.onclick=()=>go(b);b.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d)go(bs[(i+d+bs.length)%bs.length],1)}});go(bs.find(b=>'#'+b.getAttribute('aria-controls')===location.hash)||bs[0])}
bindTips(document);
})();
