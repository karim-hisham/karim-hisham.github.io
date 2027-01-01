/* Behaviour of the pages about the AI skills: the travelling file, the map, one file step by step, and the stage filter */
(function(){
'use strict';
var S=window.SITE;if(!S)return;
var $=S.$,$$=S.$$;

/* ---- the travelling file on the overview map ---- */
var run=$('[data-run]');
if(run){(function(){
 var map=$('.map',run),msg=$('.ticker p',run),btn=$('.ticker button',run),
  t=document.createElement('div');t.className='token';t.setAttribute('aria-hidden','true');map.appendChild(t);
 var path=[['route','','A request arrives and is routed to the right skill.'],['prepare','','The file is prepared and leaves with a hand-off note.'],['review','bad','Review: returned. One difference is not explained.'],['prepare','bad','The preparer explains the difference.'],['review','ok','Review again: pass with points.'],['read','ok','Executive read: one sentence says what matters.'],['people','ok','A person approves, posts and sends.']];
 var HOLD=1.5,MOVE=.95,at=0,clock=0,pts=[],legs=[],done=false,seen=false;
 /* rest positions and the ways between them, read on resize only */
 function measure(){var loop=$('.loop',map),wide=loop.offsetParent!==null&&loop.offsetHeight>0;
  pts=path.map(function(p){var s=$('.'+p[0],map);return[s.offsetLeft+s.offsetWidth-42,s.offsetTop+14]});
  legs=pts.map(function(b,i){if(!i)return[b,b];var a=pts[i-1];
   if(path[i][0]==='prepare'&&path[i-1][0]==='review'&&wide){var y=loop.offsetTop+loop.offsetHeight-19,xr=loop.offsetLeft+loop.offsetWidth-15,xl=loop.offsetLeft-15;return[a,[xr,a[1]+46],[xr,y],[xl,y],[xl,b[1]+46],b]}
   return wide?[a,[(a[0]+b[0])/2,a[1]-22],b]:[a,b]})}
 function along(q,k){var len=[0],i;for(i=1;i<q.length;i++)len.push(len[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));var s=k*len[len.length-1];i=1;while(i<q.length-1&&len[i]<s)i++;var f=(s-len[i-1])/((len[i]-len[i-1])||1);return[S.lerp(q[i-1][0],q[i][0],f),S.lerp(q[i-1][1],q[i][1],f)]}
 function put(p){t.style.transform='translate3d('+p[0].toFixed(1)+'px,'+p[1].toFixed(1)+'px,0)'}
 function mark(i){at=i;t.className='token live '+path[i][1];msg.textContent=path[i][2]}
 function finish(){done=true;mark(path.length-1);if(pts.length)put(pts[at])}
 function play(){done=false;clock=0;mark(0);put(pts[0])}
 function tick(_,dt){if(done||!seen)return;clock+=dt;
  var step=HOLD+MOVE,i=Math.floor(clock/step),r=clock-i*step;
  if(i>=path.length-1){finish();return}
  if(r<HOLD){if(at!==i)mark(i);put(pts[i])}
  else{var leg=legs[i+1],k=S.io(S.clamp((r-HOLD)/(leg.length>3?MOVE:MOVE)));put(along(leg,k))}}
 btn.addEventListener('click',function(){if(S.still)finish();else{seen=true;play()}});
 S.scene(map,{margin:200,init:function(){measure();if(S.still)finish();else{mark(0);put(pts[0])}
   if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){measure();put(pts[at])})},
  resize:function(){measure();put(pts[at])},enter:function(){if(!seen){seen=true;clock=-.5}},tick:tick,
  draw:function(){if(S.still)finish();else if(pts.length)put(pts[at])}});
})()}

/* ---- what each part of the map does ---- */
var det=$('[data-detail]');
if(det){(function(){var D=JSON.parse($('#stage-data').textContent);
 function show(k){$$('[data-stage]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.stage===k)});var d=D[k];det.innerHTML='<div><h3>'+d.t+'</h3><p class="ct">'+d.c+'</p></div><div><p>'+d.a+'</p><p>'+d.b+'</p></div>'}
 $$('[data-stage]').forEach(function(b){b.addEventListener('click',function(){show(b.dataset.stage)})});show('route')})()}

/* ---- one file, start to finish ---- */
var walk=$('[data-walk]');
if(walk){(function(){var docs=$$('.doc',walk),bs=$$('ol button',walk),pv=$('[data-prev]',walk),nx=$('[data-next]',walk),i=0;
 function go(n){var had=document.activeElement;i=Math.max(0,Math.min(docs.length-1,n));docs.forEach(function(d,k){d.hidden=k!==i});bs.forEach(function(b,k){if(k===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});pv.disabled=i===0;nx.disabled=i===docs.length-1;
  if(had===pv&&pv.disabled)nx.focus();if(had===nx&&nx.disabled)pv.focus()}
 bs.forEach(function(b,k){b.addEventListener('click',function(){go(k)})});pv.addEventListener('click',function(){go(i-1)});nx.addEventListener('click',function(){go(i+1)});go(0)})()}

/* ---- capability filter ---- */
var fl=$('[data-filters]');
if(fl){(function(){var cnt=$('.count');
 function go(v){$$('button',fl).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.f===v)});var n=0;
  $$('.cat').forEach(function(c){var any=0;$$('.cap',c).forEach(function(x){var ok=v==='all'||x.dataset.s===v;x.hidden=!ok;if(ok){any++;n++}});c.hidden=!any});
  cnt.textContent=v==='all'?n+' capabilities, drawn from 41 skills':n+(n===1?' capability':' capabilities')+' at this stage'}
 $$('button',fl).forEach(function(b){b.addEventListener('click',function(){go(b.dataset.f)})});go('all')})()}
})();
