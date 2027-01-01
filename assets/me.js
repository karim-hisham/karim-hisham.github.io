/* Introduction: rolling role, the eyes, the card filters, the timeline links, the six cells and the nerve map */
(function(){
'use strict';
var S=window.SITE;if(!S)return;
var $=S.$,$$=S.$$,d=document;
var fine=matchMedia('(hover: hover) and (pointer: fine)');

/* ---------- where the eyes should look: the pointer, a card, the last touch ---------- */
var aim={x:0,y:0,seen:false,at:0,touch:false,card:null};
function point(x,y,touch){aim.x=x;aim.y=y;aim.seen=true;aim.touch=touch;aim.at=performance.now()}
addEventListener('pointermove',function(e){if(e.pointerType!=='touch')point(e.clientX,e.clientY,false)},{passive:true});
['touchstart','touchmove'].forEach(function(n){addEventListener(n,function(e){var t=e.touches[0];if(t)point(t.clientX,t.clientY,true)},{passive:true})});
function lookAtCard(el){var r=el.getBoundingClientRect();aim.card={x:r.left+r.width/2,y:r.top+scrollY+r.height/2}}
$$('.x-me-card,.x-me-now').forEach(function(c){
 c.addEventListener('pointerenter',function(e){if(e.pointerType!=='touch')lookAtCard(c)});
 c.addEventListener('pointerleave',function(){aim.card=null});
 c.addEventListener('focusin',function(){lookAtCard(c)});
 c.addEventListener('focusout',function(){aim.card=null})});

/* ---------- eyes ---------- */
function Eyes(box){
 var eyes=$$('.x-me-eye',box).map(function(el){return{el:el,look:$('.x-me-look',el),x:0,y:0,cx:0,cy:0}}),D=0,next=3,open=0,wander={x:0,y:0,next:0};
 function measure(){eyes.forEach(function(e){var r=e.el.getBoundingClientRect();D=r.width;e.cx=r.left+scrollX+r.width/2;e.cy=r.top+scrollY+r.height*.31})}
 function place(e){e.look.style.transform='translate('+e.x.toFixed(1)+'px,'+e.y.toFixed(1)+'px)'}
 return{measure:measure,
  rest:function(){box.classList.remove('shut');eyes.forEach(function(e){e.x=e.y=0;place(e)})},
  tick:function(t,dt){
   var now=performance.now(),tx=null,ty=null,sy=scrollY;
   if(aim.card){tx=aim.card.x;ty=aim.card.y-sy}
   else if(aim.seen&&(!aim.touch||now-aim.at<2600)){tx=aim.x;ty=aim.y}
   else if(!fine.matches){
    if(t>wander.next){wander.next=t+2.4+Math.random()*1.8;wander.x=(Math.random()-.5)*innerWidth*1.3;wander.y=Math.random()<.35?0:-Math.random()*420}}
   var k=1-Math.exp(-dt*8);
   eyes.forEach(function(e){
    var dx,dy;if(tx===null){dx=fine.matches?0:wander.x;dy=fine.matches?0:wander.y}else{dx=tx-(e.cx-scrollX);dy=ty-(e.cy-sy)}
    var len=Math.sqrt(dx*dx+dy*dy)||1,far=Math.min(1,len/(D*1.1+80)),
     gx=dx/len*far*D*.23,gy=dy/len*far*D*(dy<0?.115:.1),
     nx=e.x+(gx-e.x)*k,ny=e.y+(gy-e.y)*k;
    if(Math.abs(nx-e.x)>.04||Math.abs(ny-e.y)>.04){e.x=nx;e.y=ny;place(e)}});
   if(t>next){next=t+4+Math.random()*3;open=t+.14;box.classList.add('shut')}
   else if(open&&t>open){open=0;box.classList.remove('shut')}
  }}
}

/* ---------- first screen: rolling role and the eyes ---------- */
var hello=$('.x-me-hello');
if(hello){
 var roleBtn=$('.x-me-role',hello),roles=$$('.x-me-role>span>span',hello),ends=$$('.x-me-ends b',hello),slot=$('.x-me-ends',hello),
  big=Eyes($('.x-me-eyes',hello)),i=0,wait=0,widths=[];
 var size=function(){widths=ends.map(function(b){return b.offsetWidth});slot.style.width=widths[i]+'px'};
 var show=function(n){
  var p=i;i=n%roles.length;
  [roles,ends].forEach(function(list){list.forEach(function(el,k){el.classList.toggle('on',k===i);el.classList.toggle('was',k===p&&p!==i)})});
  if(widths[i])slot.style.width=widths[i]+'px'};
 roleBtn.addEventListener('click',function(){wait=0;show(i+1)});
 size();if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){size();big.measure()});
 addEventListener('load',function(){size();big.measure()});
 S.scene(hello,{init:function(){size();big.measure()},resize:function(){size();big.measure()},enter:function(){big.measure()},
  tick:function(t,dt){wait+=dt;if(wait>=2.6){wait=0;show(i+1)}big.tick(t,dt)},
  draw:function(){big.rest()}});
}
var band=$('.x-me-band');
if(band){
 var small=Eyes($('.x-me-eyes',band));
 var bm=function(){small.measure()};
 addEventListener('load',bm);
 S.scene(band,{init:bm,resize:bm,enter:bm,tick:function(t,dt){small.tick(t,dt)},draw:function(){small.rest()}});
}

/* ---------- filters: cards leave with a short scale and fade, the rest glide to their places ---------- */
var list=$('.x-me-list'),filterBtns=$$('.x-me-filters button');
var current='All';
function filter(tag,instant){
 if(!list||tag===current)return;current=tag;
 var cards=$$('.x-me-card',list),early=$('.x-me-early',list),move=!instant&&!S.still&&!!list.animate;
 var base=list.getBoundingClientRect(),h0=list.offsetHeight;
 var first=cards.map(function(c){if(!c.offsetParent)return null;var r=c.getBoundingClientRect();return{l:r.left-base.left,t:r.top-base.top,w:r.width,h:r.height}});
 /* clear whatever is still moving */
 if(list.getAnimations)list.getAnimations({subtree:true}).forEach(function(a){if(a.id==='flip')a.cancel()});
 cards.forEach(function(c){c.classList.remove('x-me-ghost');c.style.cssText=''});
 var match=function(c){return tag==='All'||(' '+c.dataset.tags+' ').indexOf(' '+tag+' ')>-1};
 var shown=0;cards.forEach(function(c){var m=match(c);c.hidden=!m;if(m)shown++});
 if(early)early.hidden=!$$('.x-me-card',early).some(match);
 filterBtns.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.f===tag)});
 var count=$('.x-me-count');if(count)count.textContent=shown+' of '+cards.length+' roles shown';
 if(!move){S.mark();return}
 var h1=list.offsetHeight,after=list.getBoundingClientRect(),ease='cubic-bezier(.16,1,.3,1)';
 var run=function(el,frames,o){var a=el.animate(frames,o);a.id='flip';return a};
 var leaving=cards.some(function(c,k){return first[k]&&!match(c)});
 cards.forEach(function(c,k){
  var f=first[k],m=match(c);
  if(m){
   var r=c.getBoundingClientRect(),l=r.left-after.left,t=r.top-after.top;
   if(f){var dx=f.l-l,dy=f.t-t;if(dx||dy)run(c,[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:620,delay:leaving?110:0,easing:ease,fill:'backwards'})}
   else run(c,[{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:440,delay:160,easing:ease,fill:'backwards'});
  }else if(f&&c.parentNode.offsetParent){
   c.hidden=false;c.style.cssText='position:absolute;margin:0;pointer-events:none;z-index:0;left:'+f.l+'px;top:'+f.t+'px;width:'+f.w+'px;height:'+f.h+'px';
   c.classList.add('x-me-ghost');
   run(c,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.9)'}],{duration:240,easing:'ease-out',fill:'forwards'}).onfinish=function(){c.hidden=true;c.classList.remove('x-me-ghost');c.style.cssText='';this.cancel()};
  }
 });
 if(h0!==h1)run(list,[{height:h0+'px'},{height:h1+'px'}],{duration:520,delay:h1<h0?90:0,easing:ease,fill:'backwards'});
}
filterBtns.forEach(function(b){b.addEventListener('click',function(){filter(b.dataset.f)})});

/* ---------- timeline: each item goes to its card ---------- */
var foundTimer;
$$('.x-me-tl').forEach(function(a){
 a.addEventListener('click',function(e){
  var id=a.getAttribute('href').slice(1),el=d.getElementById(id);if(!el)return;
  e.preventDefault();e.stopPropagation();S.tip();
  if(el.hidden||(el.closest('[hidden]')))filter('All',true);
  var r=el.getBoundingClientRect(),room=innerHeight-r.height,y=r.top+scrollY-Math.max(96,room/2);
  history.replaceState(null,'','#'+id);
  scrollTo({top:y,behavior:S.still?'auto':'smooth'});
  el.focus({preventScroll:true});
  clearTimeout(foundTimer);$$('.found').forEach(function(x){x.classList.remove('found')});el.classList.add('found');
  foundTimer=setTimeout(function(){el.classList.remove('found')},2600)})});

/* ---------- what I bring: one cell open, the others strips ---------- */
var cells=$$('.x-me-cell');
if(cells.length){
 var btns=cells.map(function(c){return $('button',c)}),hover;
 var open=function(n){cells.forEach(function(c,k){c.classList.toggle('open',k===n);btns[k].setAttribute('aria-expanded',k===n)})};
 btns.forEach(function(b,k){
  b.addEventListener('click',function(){open(k)});
  b.addEventListener('keydown',function(e){
   var n={ArrowRight:k+1,ArrowDown:k+1,ArrowLeft:k-1,ArrowUp:k-1,Home:0,End:btns.length-1}[e.key];
   if(n===undefined)return;e.preventDefault();n=(n+btns.length)%btns.length;open(n);btns[n].focus()});
  cells[k].addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse'||S.small())return;clearTimeout(hover);hover=setTimeout(function(){open(k)},160)});
  cells[k].addEventListener('pointerleave',function(){clearTimeout(hover)})});
}

/* ---------- how it connects: fibres between industry, discipline and what was left running ---------- */
var web=$('.x-me-web');
if(web){
 var map=$('.x-me-map',web),cv=$('canvas',map),g=cv.getContext('2d'),title=$('.x-me-words h3',web);
 var HUE={Control:'#e8b8a0',Planning:'#aadece',Reporting:'#a0c8e8',Analytics:'#c8c2e8',AI:'#ecd6a0',Change:'#e8bcc6',Automation:'#dff1ec'};
 var nodes={},threads=$$('.x-me-words li',web).map(function(li){return{li:li,i:li.dataset.i,d:li.dataset.d,r:li.dataset.r}});
 threads.forEach(function(t){t.li.style.setProperty('--lc',HUE[t.d])});
 $$('button',map).forEach(function(b){nodes[b.dataset.k+':'+b.dataset.n]=b;if(b.dataset.k==='d')b.style.setProperty('--lc',HUE[b.dataset.n])});
 var segs={},W=0,H=0,sel={k:'i',n:'Commercial real estate'},time=0;
 threads.forEach(function(t){
  [['i:'+t.i,'d:'+t.d],['d:'+t.d,'r:'+t.r]].forEach(function(p){var key=p.join('|');(segs[key]=segs[key]||{a:p[0],b:p[1],threads:[]}).threads.push(t)})});
 var keys=Object.keys(segs);
 var on=function(t){return t[sel.k]===sel.n};
 var apply=function(){
  title.textContent=sel.n;var lit={};
  threads.forEach(function(t){var v=on(t);t.li.hidden=!v;if(v){lit['i:'+t.i]=lit['d:'+t.d]=lit['r:'+t.r]=1}
   $$('b',t.li).forEach(function(b,k){b.classList.toggle('same',k===['i','d','r'].indexOf(sel.k))})});
  Object.keys(nodes).forEach(function(key){var b=nodes[key];b.classList.toggle('lit',!!lit[key]);b.setAttribute('aria-pressed',b.dataset.k===sel.k&&b.dataset.n===sel.n)});
  draw(time)};
 var measure=function(){
  if(!cv.offsetWidth){W=0;return}
  W=map.clientWidth;H=map.clientHeight;var dpr=Math.min(devicePixelRatio||1,1.5);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g.setTransform(dpr,0,0,dpr,0,0);
  keys.forEach(function(key){var s=segs[key],a=nodes[s.a],b=nodes[s.b],
   pos=function(e,right){var x=0,y=0,n=e;while(n&&n!==map){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}return{x:x+(right?e.offsetWidth:0),y:y+e.offsetHeight/2}};
   var p=pos(a,true),q=pos(b,false),m=(q.x-p.x)*.55;s.p=[p.x,p.y,p.x+m,p.y,q.x-m,q.y,q.x,q.y]})};
 var at=function(p,u){var v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u,e=u*u*u;return[a*p[0]+b*p[2]+c*p[4]+e*p[6],a*p[1]+b*p[3]+c*p[5]+e*p[7]]};
 var curve=function(p,off){g.beginPath();g.moveTo(p[0],p[1]);g.bezierCurveTo(p[2],p[3]+off,p[4],p[5]+off,p[6],p[7]);g.stroke()};
 var draw=function(t){
  if(!W)return;g.clearRect(0,0,W,H);var lit=[];
  keys.forEach(function(key,k){var s=segs[key];if(!s.p)return;var l=s.threads.filter(on);if(l.length){lit.push({s:s,c:HUE[l[0].d],k:k});return}
   g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;curve(s.p,0)});
  lit.forEach(function(x){
   g.strokeStyle=x.c;g.globalAlpha=.32;g.lineWidth=1;curve(x.s.p,-7);curve(x.s.p,7);g.globalAlpha=1;g.lineWidth=1.8;curve(x.s.p,0)});
  lit.forEach(function(x){
   for(var n=0;n<2;n++){var u=(t*.22+x.k*.137+n*.5)%1;if(n)u=1-u;var q=at(x.s.p,u);
    g.fillStyle=n?x.c:'#fff';g.beginPath();g.arc(q[0],q[1],n?2.6:3.4,0,6.2832);g.fill()}})};
 $$('button',map).forEach(function(b){b.addEventListener('click',function(){sel={k:b.dataset.k,n:b.dataset.n};apply()})});
 var resize=function(){measure();if(!cv.offsetWidth&&sel.k!=='i')sel={k:'i',n:'Commercial real estate'};apply()};
 apply();
 S.scene(map,{init:resize,resize:resize,tick:function(t){time=t;draw(t)},draw:function(){draw(1.3)}});
 if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){measure();draw(time)});
}
})();
