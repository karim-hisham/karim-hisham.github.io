/* Behaviour of the showroom: industry picker, the nerve of five stages, and the close stepper */
(function(){
'use strict';
var S=window.SITE,X=window.INDUSTRY,d=document;
var picks=S&&S.$('.sr-picks');if(!picks||!X)return;
var root=S.$('.sr'),nerve=S.$('.sr-nerve'),cv=S.$('canvas',nerve),ctx=cv.getContext('2d'),live=S.$('[data-live]'),
 tabs=S.$$('.sr-nums button'),panels=S.$$('.sr-panel'),cur='saas',step=0;

/* ---- pick an industry ---- */
function show(k,animate){
 var was={};S.$$('.sr-stages ul li',nerve).forEach(function(li){was[li.textContent]=li.classList.contains('own')});
 cur=k;root.style.setProperty('--pick',S.$('[data-k="'+k+'"]',picks).style.getPropertyValue('--c'));
 S.$$('button',picks).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===k)});
 var lists=S.$$('.sr-stages ul',nerve),n=0;
 X.STEP.forEach(function(s,i){var own=X.IND[k][s[0]];
  lists[i].innerHTML=own.map(function(x){return[x,true]}).concat(s[2].map(function(x){return[x,false]})).map(function(it){
   var fresh=animate&&was[it[0]]!==it[1],cls=(it[1]?'own':'')+(fresh?' in':'');
   return'<li'+(cls?' class="'+cls.trim()+'"':'')+(fresh?' style="--d:'+(n++)+'"':'')+'><i aria-hidden="true"></i><span></span></li>'}).join('');
  var all=own.concat(s[2]);S.$$('li span',lists[i]).forEach(function(sp,j){sp.textContent=all[j]})});
 closeLines();
 if(animate)live.textContent=X.IND[k].n+': '+X.IND[k].need;
 measure();if(S.still)draw(0)}
function closeLines(){panels.forEach(function(p,i){var ul=S.$('ul',p),own=X.IND[cur].st[i],old=S.$('.own',ul);if(old)old.remove();
 if(own){var li=d.createElement('li');li.className='own';li.innerHTML='<b></b><span></span>';li.firstChild.textContent=own;li.lastChild.textContent=X.IND[cur].n;ul.insertBefore(li,ul.firstChild)}})}
picks.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||b.dataset.k===cur)return;show(b.dataset.k,true);try{sessionStorage.setItem('w-ind',cur)}catch(x){}});

/* ---- walk the close: a tab list ---- */
function open(i,focus){step=i;tabs.forEach(function(t,k){var on=k===i;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;panels[k].hidden=!on});if(focus)tabs[i].focus()}
tabs.forEach(function(t,i){t.addEventListener('click',function(){open(i)});t.addEventListener('keydown',function(e){var n=tabs.length,k=e.key,
 to=k==='ArrowRight'||k==='ArrowDown'?(i+1)%n:k==='ArrowLeft'||k==='ArrowUp'?(i+n-1)%n:k==='Home'?0:k==='End'?n-1:-1;if(to>-1){e.preventDefault();open(to,true)}})});
open(0);

/* ---- atoms: signals running along the nerve in both directions, and in from the branches ---- */
var W=0,H=0,main=null,twigs=[],T=0;
function at(el){var a=el.getBoundingClientRect(),b=nerve.getBoundingClientRect();return[a.left-b.left+a.width/2,a.top-b.top+a.height/2]}
function path(pts){var len=[0],i;for(i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{p:pts,l:len,L:len[len.length-1]}}
function along(q,t){var s=S.clamp(t)*q.L,i=1;while(i<q.p.length-1&&q.l[i]<s)i++;var a=q.p[i-1],b=q.p[i],k=(s-q.l[i-1])/((q.l[i]-q.l[i-1])||1);return[S.lerp(a[0],b[0],k),S.lerp(a[1],b[1],k)]}
/* positions are read here, never inside tick */
function measure(){if(!cv.width)return;var dots=S.$$('.sr-dot',nerve).map(at),down=dots[1][0]-dots[0][0]<2;
 main=down?path([dots[0],[dots[0][0],H]]):path([[0,dots[0][1]],[W,dots[0][1]]]);
 twigs=[];S.$$('.sr-stages>li',nerve).forEach(function(col,i){S.$$('ul li i',col).forEach(function(dot){var a=at(dot),o=dots[i],x=o[0];
  twigs.push(path([a,[x+12,a[1]],[x+4,a[1]-3],[x,a[1]-11],o]))})})}
function size(w,h){W=nerve.clientWidth;H=nerve.clientHeight;var r=Math.min(S.dpr(),1.5);cv.width=Math.round(W*r);cv.height=Math.round(H*r);ctx.setTransform(r,0,0,r,0,0);measure()}
function atom(p,r,c,a){ctx.globalAlpha=a===undefined?1:a;ctx.fillStyle=c;ctx.beginPath();ctx.arc(p[0],p[1],r,0,7);ctx.fill()}
function draw(t){if(!main)return;t=Math.max(0,t);ctx.clearRect(0,0,W,H);
 var n=main.L>700?6:4,i,f;
 for(i=0;i<n;i++){f=(t*62/main.L+i/n)%1;atom(along(main,f),5,'#13253f');f=(t*46/main.L+(i+.5)/n)%1;atom(along(main,1-f),4,'#37725f')}
 if(twigs.length)for(i=0;i<5;i++){var period=3.2,k=t/period+i/5,turn=Math.floor(k),tw=twigs[(turn*7+i*5)%twigs.length];f=k-turn;
  atom(along(tw,S.io(turn%3===2?1-f:f)),3.5,'#335e8b',Math.min(1,Math.min(f,1-f)*6))}
 ctx.globalAlpha=1}
S.scene(nerve,{resize:size,init:function(){size();if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){size();if(S.still)draw(2.1)})},
 tick:function(t){T=t;draw(t)},draw:function(){draw(T||2.1)}});
S.$$('.sr-stages',nerve).forEach(function(el){el.addEventListener('animationend',function(){measure()})});

try{var k=sessionStorage.getItem('w-ind');if(X.IND[k]&&k!==cur)show(k,false)}catch(x){}
})();
