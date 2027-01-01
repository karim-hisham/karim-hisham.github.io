/* Location button, map, arrival on inner pages, and the scroll journey on the home page */
(function(){
var C=window.CORPUS,W=window.WEB,doc=document,root=doc.documentElement,up=doc.body.dataset.up||'',HOME=doc.body.dataset.home!==undefined;
var $=function(s,e){return(e||doc).querySelector(s)},$$=function(s,e){return[].slice.call((e||doc).querySelectorAll(s))};
var paused=false;try{paused=localStorage.getItem('w-still')==='1'}catch(e){}
function part(id){return C.parts.filter(function(p){return p.id===id})[0]}
/* ---- you are here ---- */
var loc=$('.w-loc'),hereId=null;
function locate(id,label){if(hereId===(id||'')+label)return;hereId=(id||'')+label;var p=part(id);root.style.setProperty('--part',p?p.col:'#14152b');root.style.setProperty('--on-part',p?p.ink:'#ffffff');
 $('small',loc).textContent=!p&&innerWidth<=760?'Kareem Hesham':'You are here';$('b',loc).textContent=label||(p?p.name:'The whole web');var m=$('.mini',loc);m.classList.toggle('at',!!p);$$('path',m).forEach(function(x){x.classList.toggle('on',x.dataset.p===id)})}
var mb=$('.w-menu'),nav=$('.w-bar nav');mb.onclick=function(){mb.setAttribute('aria-expanded',nav.classList.toggle('open'))};
nav.addEventListener('click',function(){nav.classList.remove('open');mb.setAttribute('aria-expanded','false')});
/* ---- the map ---- */
var dlg,mapWeb;
function goPart(id){if(HOME){if(dlg&&dlg.open)dlg.close();trip.go(id)}else location.href=up+'index.html#'+id}
function openMap(){if(!dlg){dlg=doc.createElement('dialog');dlg.className='w-map';dlg.setAttribute('aria-labelledby','w-map-t');
  dlg.innerHTML='<div class="w-stage"></div><aside><div class="top"><h2 id="w-map-t">Where to next?</h2><button class="w-btn" type="button">Close</button></div><ul>'+C.parts.map(function(p){return'<li style="--c:'+p.col+'"><a data-part="'+p.id+'" href="'+up+'index.html#'+p.id+'"><i></i>'+p.name.replace('&','&amp;')+'</a></li>'}).join('')+'</ul><h3>Pages</h3><ul>'+$$('.w-bar nav a').map(function(a){return'<li style="--c:#14152b"><a href="'+a.getAttribute('href')+'">'+a.textContent+'</a></li>'}).join('')+'</ul></aside>';
  doc.body.appendChild(dlg);$('.w-btn',dlg).onclick=function(){dlg.close()};
  dlg.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;if(HOME&&a.dataset.part){e.preventDefault();goPart(a.dataset.part)}else if(HOME&&a.getAttribute('href').indexOf('index.html#')===0){e.preventDefault();dlg.close();$('#contact').scrollIntoView()}})}
 dlg.showModal();if(!mapWeb)mapWeb=new W.Web($('.w-stage',dlg),{onPart:goPart});
 var cur=HOME?trip.now():doc.body.dataset.part;drawMap();mapWeb.focus(cur||'',null);$$('a[data-part]',dlg).forEach(function(a){a.toggleAttribute('aria-current',a.dataset.part===cur);if(a.dataset.part===cur)a.setAttribute('aria-current','location')})}
function drawMap(){mapWeb.size();mapWeb.set({a:0,r:0,k:mapWeb.fit(40)},mapWeb.w/2,mapWeb.h/2,true)}
loc.onclick=openMap;
/* ---- camera helpers ---- */
function unwrap(a,b){while(b-a>180)b-=360;while(b-a<-180)b+=360;return b}
function between(A,B,t,dip){var e=W.smooth(t);return{a:W.lerp(A.a,B.a,e),r:W.lerp(A.r,B.r,e),k:Math.exp(W.lerp(Math.log(A.k),Math.log(B.k),e))*(1-dip*Math.sin(Math.PI*e))}}
/* ---- arrival band on inner pages ---- */
var land=$('.w-land');
if(land){var id=doc.body.dataset.part,p=part(id),web=new W.Web($('.w-stage',land),{onPart:goPart,onPiece:function(x){goPart(C.index[x].part.id+'.'+x)}}),last=null;try{last=part(sessionStorage.getItem('w-last'))}catch(e){}
 var view=function(){web.size();var small=innerWidth<=760,sh=$('.w-sheet',land).getBoundingClientRect(),L=land.getBoundingClientRect(),fx=small?web.w/2:(sh.right-L.left+web.w)/2,fy=small?118:web.h/2,wide=small?web.w:web.w-(sh.right-L.left);
  return{fx:fx,fy:fy,c:p?{a:p.a,r:small?770:800,k:small?Math.min(.86,210/W.TH):Math.max(.62,Math.min(1,wide/760,web.h/620))}:{a:0,r:0,k:web.fit(24,wide,small?225:web.h)}}};
 var v=view(),settle=function(){v=view();web.set(v.c,v.fx,v.fy,true)};
 if(W.RM||paused){settle();web.focus(id||'',null)}
 else{var from=last&&last!==p?{a:p?unwrap(p.a,last.a):last.a,r:VRsafe(),k:v.c.k*.9}:{a:p?p.a:0,r:0,k:web.fit(0)},dist=last&&p?Math.abs(from.a-p.a):0,t0=null,D=1100+dist*6;if(!p)v.c.a=from.a;
  web.set(from,v.fx,v.fy);requestAnimationFrame(function step(t){if(t0===null)t0=t;var q=Math.min(1,(t-t0)/D);web.set(between(from,v.c,q,last&&p?.35:0),v.fx,v.fy,q===1);if(q<1)requestAnimationFrame(step);else web.focus(id||'',null)});
  setTimeout(function(){web.focus(id||'',null);settle()},D+900)}
 locate(id,doc.body.dataset.at||'');try{if(id)sessionStorage.setItem('w-last',id)}catch(e){}
 addEventListener('resize',function(){settle();if(dlg&&dlg.open)drawMap()});
}else if(!HOME)locate(doc.body.dataset.part,doc.body.dataset.at||'');
function VRsafe(){return W.VR}
/* ---- the journey ---- */
var trip=HOME?journey():null;
function journey(){
 var stage=$('.w-trip>.w-stage'),stops=$$('.w-stop'),web=new W.Web(stage,{live:true,onPart:function(x){go(x)},onPiece:function(x){pick(x)}}),views=[],pos=[],cur=null,goal=null,piece=null,active=-1,run=false,clock=0,seen=true,last=0,nud=0;
 if(!W.RM&&!paused){web.svg.classList.add('weave','spin')}
 function measure(){web.size();var small=innerWidth<=760,vh=web.h;views=[];pos=[];stops.forEach(function(s,i){var sh=$('.w-sheet',s),h=sh.offsetHeight,t=small?innerHeight-h-12:Math.max(84,66+(vh-h)/2);seat(sh);
   var w=sh.offsetWidth+sh.offsetLeft,r=small?0:(s.getBoundingClientRect().left+parseFloat(getComputedStyle(s).paddingLeft)+sh.offsetWidth),W1=web.w-r,H1=small?Math.max(190,innerHeight-h-12-66):vh,p=part(s.dataset.part),c;
   if(p)c={a:p.a,r:small?770:p.id==='review'?885:VR2(),k:small?Math.min(.95,(web.w-20)/360,(H1-14)/W.TH):Math.min(1.25,W1/880,H1/900)};
   else if(s.dataset.hub!==undefined)c={a:i<2?-90:225,r:0,k:small?Math.min(.5,H1/560):Math.min(.62,H1/1150)};
   else c={a:-90,r:0,k:web.fit(small?16:30,W1,H1)};
   c.fx=small?web.w/2:r+W1/2;c.fy=small?H1/2:vh/2;views.push(c);pos.push(s.offsetTop+(i===0?0:s.offsetHeight/2-innerHeight/2+33))});
  var base=$('.w-stops').getBoundingClientRect().top+scrollY;pos=pos.map(function(x,i){return i?base+x:0});kick()}
 function VR2(){return 850}
 function seat(sh){var h=sh.offsetHeight,small=innerWidth<=760;sh.style.setProperty('--t',Math.max(small?76:78,small?innerHeight-h-12:66+(innerHeight-66-h)/2)+'px')}
 function target(){var y=scrollY,i=0;while(i<pos.length-2&&y>=pos[i+1])i++;var q=Math.max(0,Math.min(1,(y-pos[i])/(pos[i+1]-pos[i]))),t=Math.max(0,Math.min(1,(q-.26)/.48)),A=views[i],B=views[i+1],e=W.smooth(t),both=stops[i].dataset.part&&stops[i+1].dataset.part,c=between(A,B,t,both?.36:0);c.fx=W.lerp(A.fx,B.fx,e);c.fy=W.lerp(A.fy,B.fy,e);c.s=i+e;c.stop=e<.5?i:i+1;c.still=t===0||t===1;return c}
 function frame(t){if(!run)return;var dt=Math.min(.05,(t-last)/1000||.016);last=t;goal=target();var j=W.RM?1:1-Math.exp(-dt*8);if(W.RM){goal=Object.assign({},views[goal.stop],{s:goal.stop,stop:goal.stop,still:true})}
  if(!cur)cur=Object.assign({},goal);['a','r','fx','fy','s'].forEach(function(n){cur[n]=W.lerp(cur[n],goal[n],j)});cur.k=Math.exp(W.lerp(Math.log(cur.k),Math.log(goal.k),j));
  var want=piece&&goal.still&&innerWidth>760?1:0;nud=W.lerp(nud,want,j);var pp=piece&&W.POS[piece],base=W.P(cur.r,cur.a);cur.dx=pp?(pp[0]-base[0])*.22*nud:0;cur.dy=pp?(pp[1]-base[1])*.22*nud:0;
  if(goal.stop!==active)enter(goal.stop);
  var moving=Math.abs(cur.a-goal.a)+Math.abs(cur.r-goal.r)*.1+Math.abs(cur.s-goal.s)*50+Math.abs(cur.fx-goal.fx)+Math.abs(nud-want)*20+Math.abs(Math.log(cur.k/goal.k))*300>.15,beat=!paused&&!W.RM;
  web.set(cur,cur.fx,cur.fy,!moving);web.walk(Math.min(9,cur.s));if(beat)clock+=dt*1000;web.live(W.RM?null:clock);
  /* light the threads once the view has nearly arrived, so travelling stays smooth */
  if(!piece&&(goal.still&&Math.abs(cur.s-goal.s)<.06||!web.key))web.focus(now(),null);
  if((moving||beat)&&seen&&!doc.hidden)requestAnimationFrame(frame);else run=false}
 function kick(){if(!run){run=true;last=performance.now();requestAnimationFrame(frame)}}
 function now(){return stops[active]?stops[active].dataset.part||'':''}
 function enter(i){active=i;piece=null;var s=stops[i],id=s.dataset.part||'';locate(id,s.dataset.at||'');$$('.w-pieces button').forEach(function(b){b.setAttribute('aria-pressed','false')});stops.forEach(function(x){var q=$('.w-slot',x);if(q&&q.dataset.d&&q.innerHTML!==q.dataset.d){q.innerHTML=q.dataset.d;seat($('.w-sheet',x))}});try{if(id)sessionStorage.setItem('w-last',id)}catch(e){}}
 function go(id,quick){var a=id.split('.'),i=stops.findIndex(function(s){return s.dataset.part===a[0]});if(i<0)return;scrollTo({top:pos[i],behavior:quick||W.RM?'instant':'smooth'});if(a[1]){var n=0,w=setInterval(function(){if(active===i&&Math.abs(scrollY-pos[i])<4||++n>60){clearInterval(w);if(active===i)pick(a[1])}},60)}}
 function pick(id){var x=C.index[id],s=stops[active];if(!s||s.dataset.part!==x.part.id){go(x.part.id+'.'+id);return}
  piece=id;web.focus(x.part.id,id);$$('.w-pieces button',s).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.id===id)});var q=$('.w-slot',s);if(!q.dataset.d)q.dataset.d=q.innerHTML;
  q.innerHTML='<p><b>'+x.name.replace('&','&amp;')+'.</b> '+x.text+'</p><div class="w-kin"><span>Follow a thread:</span>'+C.near(id).map(function(k){var y=C.index[k];return'<button type="button" data-id="'+k+'" style="--c:'+y.part.col+'">'+y.name.replace('&','&amp;')+'</button>'}).join('')+'</div>';seat($('.w-sheet',s));kick()}
 doc.addEventListener('click',function(e){var b=e.target.closest('.w-pieces button,.w-kin button');if(b)pick(b.dataset.id);var g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go)}});
 var pb=$('.w-pause'),pc=doc.createElement('button');pc.type='button';pc.className='w-still';nav.appendChild(pc);function label(){pc.textContent=pb.textContent=paused?'Resume movement':'Pause movement'}if(W.RM)pb.hidden=pc.hidden=true;label();pc.onclick=pb.onclick=function(){paused=!paused;try{localStorage.setItem('w-still',paused?'1':'0')}catch(e){}label();kick()};
 new IntersectionObserver(function(es){seen=es[0].isIntersecting;if(seen)kick()}).observe(stage);doc.addEventListener('visibilitychange',kick);addEventListener('scroll',kick,{passive:true});
 var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){measure();cur=null;if(dlg&&dlg.open)drawMap()},80)});
 measure();if(doc.fonts&&doc.fonts.ready)doc.fonts.ready.then(measure);addEventListener('load',measure);
 function fromHash(quick){var h=decodeURIComponent(location.hash.slice(1));if(h&&part(h.split('.')[0]))go(h,quick)}
 addEventListener('load',function(){fromHash(true)});addEventListener('hashchange',function(){fromHash(false)});
 setTimeout(function(){web.svg.classList.remove('spin')},60);setTimeout(function(){web.svg.classList.remove('weave')},2200);
 return{go:go,pick:pick,now:now,web:web,state:function(){return{cur:cur,goal:goal,pos:pos,active:active,piece:piece}}}}
window.TRIP=trip;
})();
