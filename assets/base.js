/* Shared behaviour: header tone, chapter strip, pause button, tooltips, and one clock for every moving scene */
(function(){
'use strict';
/* a copy on another address without guard.js gets it from here */
if(!window.KH&&/^http/.test(location.protocol)&&!/^(karim-hisham\.github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname)){var gs=document.createElement('script');gs.src=document.currentScript.src.replace(/base\.js.*/,'guard.js');document.head.appendChild(gs);return}
var d=document,root=d.documentElement,$=function(s,e){return(e||d).querySelector(s)},$$=function(s,e){return[].slice.call((e||d).querySelectorAll(s))};
var rm=matchMedia('(prefers-reduced-motion: reduce)'),stillFns=[],saved=null;try{saved=localStorage.getItem('k-still')}catch(e){}
var S={$:$,$$:$$,still:saved===null?rm.matches:saved==='1',small:function(){return innerWidth<=900},dpr:function(){return Math.min(devicePixelRatio||1,2)},
 clamp:function(x,a,b){return Math.max(a===undefined?0:a,Math.min(b===undefined?1:b,x))},lerp:function(a,b,t){return a+(b-a)*t},
 out:function(t){return t>=1?1:1-Math.pow(2,-10*t)},io:function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},smooth:function(t){return t*t*(3-2*t)},
 onStill:function(f){stillFns.push(f)}};window.SITE=S;
/* a very short window (a phone on its side) cannot hold a full-screen stage: those chapters use their stacked layout there, as they do when movement is paused */
var low=matchMedia('(max-height:519px)');S.flat=function(){return S.still||low.matches};S.onFlat=function(f){S.onStill(f);low.addEventListener('change',function(){f(S.still)})};

root.classList.add('js');root.classList.toggle('still',S.still);
/* ---- scenes: init once when near, tick while on screen, one drawing when movement is paused ----
   SITE.scene(element,{init(),resize(w,h),tick(t,dt),draw(),enter(),leave(),margin}) t and dt in seconds */
var scenes=[],raf=0,last=0;
function loop(now){raf=0;var t=now/1000,dt=Math.min(.05,t-last||.016);last=t;var any=false;scenes.forEach(function(s){if(s.on&&!S.still&&s.o.tick){any=true;s.t+=dt;s.o.tick(s.t,dt)}});if(any)raf=requestAnimationFrame(loop)}
function wake(){if(!raf&&!d.hidden){last=performance.now()/1000;raf=requestAnimationFrame(loop)}}
S.scene=function(el,o){if(typeof el==='string')el=$(el);if(!el)return null;var s={el:el,o:o,on:false,ready:false,t:0};scenes.push(s);
 var size=function(){if(o.resize)o.resize(el.clientWidth,el.clientHeight);if(s.ready&&(S.still||!s.on)&&o.draw)o.draw(s.t)},prep=function(){if(s.ready)return;s.ready=true;if(o.init)o.init();size()};
 new IntersectionObserver(function(e){if(e[e.length-1].isIntersecting)prep()},{rootMargin:(o.margin||900)+'px 0px'}).observe(el);
 new IntersectionObserver(function(e){var v=e[e.length-1].isIntersecting;if(v===s.on)return;if(v)prep();s.on=v;if(v){if(o.enter)o.enter();if(S.still&&o.draw)o.draw(s.t);wake()}else if(o.leave)o.leave()}).observe(el);
 var rt;new ResizeObserver(function(){if(!s.ready)return;clearTimeout(rt);rt=setTimeout(size,60)}).observe(el);
 S.onStill(function(){if(s.ready&&S.still&&o.draw)o.draw(s.t)});return s};
d.addEventListener('visibilitychange',function(){if(!d.hidden)wake()});
/* ---- scroll progress of a tall section with a sticky stage: fn(p) with p from 0 to 1 ---- */
var prog=[],sq=false;function run(){sq=false;prog.forEach(function(x){var r=x.el.getBoundingClientRect(),L=r.height-innerHeight,p=L>0?S.clamp(-r.top/L):r.top<=0?1:0;if(p!==x.p){x.p=p;x.fn(p)}});mark()}
function ask(){if(!sq){sq=true;requestAnimationFrame(run)}}
S.progress=function(el,fn){if(typeof el==='string')el=$(el);if(el){prog.push({el:el,fn:fn,p:null});ask()}};
addEventListener('scroll',ask,{passive:true});addEventListener('resize',function(){prog.forEach(function(x){x.p=null});ask()});
/* ---- header tone and the chapter strip ----  sections: data-tone="dark", data-ch="1".."6" for the six services (0 opening, 7 bundles, 8 introduction and 9 contact light no cell); data-bar="#fff" gives the header that solid colour while the section scrolls under it. SITE.strip=true or false shows or hides the strip by force (undefined: automatic); call SITE.mark() after changing it */
var strip=$('.strip'),cells=$$('.strip a'),page=d.body.dataset.page,own=+d.body.dataset.ch||0;
var barBg='',here=null;
function mark(){var y=S.small()?32:40,mid=innerHeight*.5,tone='light',bg='transparent',ch=0,at=0;
 $$('[data-tone]').forEach(function(s){if(s===root)return;var r=s.getBoundingClientRect();if(r.top<=y&&r.bottom>y){tone=s.dataset.tone;bg=s.dataset.bar||'transparent'}});if(barBg!==bg){barBg=bg;root.style.setProperty('--barbg',bg)}
 if(root.dataset.tone!==tone)root.dataset.tone=tone;
 if(page==='home')$$('[data-ch]').forEach(function(s){var r=s.getBoundingClientRect();if(r.top<=mid&&r.bottom>mid){ch=+s.dataset.ch;at=S.clamp((mid-r.top)/r.height);here={el:s,at:at}}});
 else{ch=own;at=S.clamp(scrollY/Math.max(1,d.body.scrollHeight-innerHeight))}
 if(!strip)return;cells.forEach(function(a,i){var on=i+1===ch;if(on!==a.hasAttribute('aria-current')){if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}if(on)a.style.setProperty('--at',at.toFixed(3))});
 var hide=S.strip!==undefined?!S.strip:page==='home'&&!!$('[data-nostrip]')&&$$('[data-nostrip]').some(function(s){var r=s.getBoundingClientRect();return r.top<innerHeight*.5&&r.bottom>innerHeight*.5});if(strip.hidden!==hide)strip.hidden=hide;
 if(page==='home')$$('.pill a[data-for]').forEach(function(a){var on=a.dataset.for.split(' ').indexOf(String(ch))>-1;if(on!==a.hasAttribute('aria-current')){if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}})}
S.mark=mark;
/* turning a phone changes the height of every chapter: bring the reader back to the same place in the same chapter */
low.addEventListener('change',function(){var w=here;if(w)setTimeout(function(){var r=w.el.getBoundingClientRect(),mid=innerHeight*.5;if(r.top<=mid&&r.bottom>mid)return;scrollTo({top:Math.round(scrollY+r.top+w.at*r.height-mid),behavior:'instant'})},90)});
/* a section may change its own colour after the page has stopped moving: the header follows */
new MutationObserver(ask).observe(d.body,{subtree:true,attributes:true,attributeFilter:['data-tone','data-bar']});
/* ---- pause button ---- */
var sb=$('.still-btn');function still(v,keep){S.still=v;root.classList.toggle('still',v);if(sb){sb.setAttribute('aria-pressed',v);sb.title=v?'Play movement':'Pause movement'}if(keep)try{localStorage.setItem('k-still',v?'1':'0')}catch(e){}stillFns.forEach(function(f){f(v)});if(!v)wake()}
S.setStill=function(v){still(v,true)};if(sb)sb.onclick=function(){still(!S.still,true)};rm.addEventListener('change',function(){if(saved===null)still(rm.matches)});still(S.still);
/* ---- menu on phones ---- */
var mb=$('.menu'),nav=$('.pill');if(mb){mb.onclick=function(){mb.setAttribute('aria-expanded',nav.classList.toggle('open'))};var shut=function(){nav.classList.remove('open');mb.setAttribute('aria-expanded','false')};nav.addEventListener('click',shut);d.addEventListener('keydown',function(e){if(e.key==='Escape')shut()});d.addEventListener('click',function(e){if(!e.target.closest('.pill,.menu'))shut()})}
/* ---- tooltip: SITE.tip(html,x,y) and SITE.tip() to hide. Any element with data-tip gets one on hover and focus ---- */
var tip;S.tip=function(html,x,y){if(!tip){tip=d.createElement('div');tip.className='tip';tip.setAttribute('role','status');d.body.appendChild(tip)}if(!html){tip.classList.remove('on');return}if(tip.innerHTML!==html)tip.innerHTML=html;var w=tip.offsetWidth,h=tip.offsetHeight;tip.style.transform='translate('+Math.round(S.clamp(x-w/2,8,innerWidth-w-8))+'px,'+Math.round(y-h-12<8?y+20:y-h-12)+'px)';tip.classList.add('on')};
var tipAt=function(e){var t=e.target.closest&&e.target.closest('[data-tip]');if(!t)return S.tip();var r=t.getBoundingClientRect();S.tip(t.dataset.tip,r.left+r.width/2,r.top)};d.addEventListener('mouseover',tipAt);d.addEventListener('focusin',tipAt);d.addEventListener('focusout',function(){S.tip()});
/* ---- jump to a chapter without breaking sticky stages (an element may keep clear of the header with scroll-margin-top). Fonts and pictures that arrive on the way change the height of the page: once it has stopped, look again and correct, unless the reader has moved ---- */
var trip=0;['wheel','touchstart','keydown','pointerdown'].forEach(function(n){addEventListener(n,function(){trip++},{passive:true,capture:true})});
S.go=function(sel){var e=$(sel);if(!e)return;var me=++trip,t0=performance.now(),last=-1,same=0,fixes=0;
 var to=function(){var y=sel==='#top'?0:e.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(e).scrollMarginTop)||0);return Math.max(0,Math.min(y,root.scrollHeight-innerHeight))};
 var look=function(){if(me!==trip||performance.now()-t0>9000)return;var y=Math.round(scrollY);same=y===last?same+1:0;last=y;
  if(same>2){var g=to()-scrollY;if(Math.abs(g)>3&&fixes<5){fixes++;same=0;scrollTo({top:to(),behavior:S.still||Math.abs(g)>innerHeight?'instant':'smooth'})}else if(d.readyState==='complete'&&(!d.fonts||d.fonts.status!=='loading'))return}
  setTimeout(look,90)};
 scrollTo({top:to(),behavior:S.still?'instant':'smooth'});setTimeout(look,160)};
d.addEventListener('click',function(e){var a=e.target.closest('a[href]');if(!a||a.target||e.metaKey||e.ctrlKey)return;var h=a.getAttribute('href'),i=h.indexOf('#');if(i<0||h.length===i+1)return;var f=h.slice(0,i);if(f&&!(page==='home'&&/(^|\/)index\.html$/.test(f)))return;var t=d.getElementById(h.slice(i+1));if(!t)return;e.preventDefault();history.pushState(null,'','#'+t.id);S.go('#'+t.id);if(a.classList.contains('skip')){t.tabIndex=-1;t.focus({preventScroll:true})}});
['pageswap','pagereveal'].forEach(function(n){addEventListener(n,function(e){var v=e.viewTransition;if(v)[v.ready,v.finished,v.updateCallbackDone].forEach(function(q){if(q&&q.catch)q.catch(function(){})})})});
/* ---- arriving from another page at a chapter: land there at once, and again when fonts and pictures are in, unless the reader has already moved ---- */
(function(){var id='',nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0],moved=false;try{id=decodeURIComponent(location.hash.slice(1))}catch(e){}
 if(!id||id==='top'||page==='reports'||nav&&nav.type!=='navigate')return;
 ['wheel','touchstart','keydown','pointerdown'].forEach(function(n){addEventListener(n,function(){moved=true},{passive:true,once:true})});
 var land=function(){var e=d.getElementById(id);if(!e||moved)return;var y=Math.max(0,e.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(e).scrollMarginTop)||0));if(Math.abs(y-scrollY)>2)scrollTo({top:y,behavior:'instant'})};
 var all=function(){land();setTimeout(land,200);setTimeout(land,800);if(d.fonts)d.fonts.ready.then(land)};if(d.readyState==='complete')all();else{d.addEventListener('DOMContentLoaded',land);addEventListener('load',all)}})();
/* ---- service sheets: their lines arrive when the sheet comes into view ---- */
var sheets=$$('.svc');if(sheets.length){var so=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');so.unobserve(x.target)}})},{rootMargin:'0px 0px -22% 0px'});sheets.forEach(function(s){so.observe(s)})}
run();addEventListener('load',ask);
})();
