/* Chapter 5: the market panels, the two drawings made from the data, and the folder stack */
(function(){
'use strict';
var S=window.SITE,D=window.DATA,root=document.querySelector('.x-offer');if(!S||!root)return;
var row=S.$('.x-offer-row',root),cells=S.$$('.x-offer-cell',row),btns=cells.map(function(c){return S.$('button',c)});

/* ---- one market open at a time ---- */
function open(i){row.setAttribute('data-open',i);cells.forEach(function(c,j){c.classList.toggle('on',i===j);btns[j].setAttribute('aria-expanded',String(i===j))});var f=S.$('.x-offer-fold',cells[i]);f.scrollTop=0}
var later;
btns.forEach(function(b,i){
 b.addEventListener('click',function(){if(cells[i].classList.contains('on'))return;open(i);
  /* on phones the panel above closes, so bring the chosen one back under the header */
  clearTimeout(later);if(S.small())later=setTimeout(function(){var r=cells[i].getBoundingClientRect();if(r.top<64||r.top>innerHeight*.6)scrollTo({top:scrollY+r.top-70,behavior:S.still?'auto':'smooth'})},S.still?30:620)});
 b.addEventListener('keydown',function(e){var k=e.key,n=k==='ArrowRight'||k==='ArrowDown'?i+1:k==='ArrowLeft'||k==='ArrowUp'?i-1:-1;if(k==='Home')n=0;if(k==='End')n=btns.length-1;if(n<0&&k!=='Home')return;e.preventDefault();n=(n+btns.length)%btns.length;btns[n].focus();if(!S.small())open(n)})});
/* the clipped panels must not be scrolled sideways by focus */
cells.forEach(function(c){var p=S.$('.x-offer-p',c);p.addEventListener('scroll',function(){p.scrollLeft=0;p.scrollTop=0})});
S.scene(row,{enter:function(){row.classList.add('run')},leave:function(){row.classList.remove('run')}});

/* ---- the country words: large and cropped while a panel is closed; whole, and clear of every line of text, when it opens ---- */
function marks(){
 var small=S.small(),FOOT=62,ROOM=18;row.style.minHeight='';
 var m=cells.map(function(c){var cols=S.$('.x-offer-cols',c);cols.style.paddingBottom='';
  var box=cols.getBoundingClientRect(),cs=getComputedStyle(cols),at=function(e){return S.$(e,cols).getBoundingClientRect()},now=at('.x-offer-now ul'),place=at('.x-offer-place'),list=at('.x-offer-place ul'),btn=at('.x-offer-first .btn');
  var mark=S.$('.x-offer-mark',c),em=parseFloat(getComputedStyle(mark).fontSize),uk=c.getAttribute('data-k')==='uk';
  return{c:c,cols:cols,mark:mark,uk:uk,em:em,wem:mark.offsetWidth/em,over:uk?0:c.getAttribute('data-k')==='uae'?.21:.14,
   facts:now.bottom-box.top,rest:Math.max(list.bottom,btn.bottom)-box.top,x0:place.left-box.left,x1:box.width-parseFloat(cs.paddingRight),inset:parseFloat(cs.paddingRight),one:Math.abs(place.left-now.left)<2,top:S.$('.x-offer-fold',c).offsetTop}});
 /* height of a word's ink, per pixel of font size */
 var tall=function(x){return x.uk?.72:1.06+x.over};
 if(!small){
  var need=0;m.forEach(function(x){need=Math.max(need,x.top+x.facts+28,x.top+x.rest+ROOM+96+FOOT)});
  if(need+12>Math.max(600,innerHeight*.74))row.style.minHeight=Math.ceil(need+12)+'px';
  var H=cells[0].offsetHeight;
  m.forEach(function(x){var s=getComputedStyle(x.mark),W=x.wem*x.em,aw=x.x1-x.x0,ah=H-FOOT-(x.top+x.rest+ROOM),k=Math.min(1,aw/W,ah/(tall(x)*x.em),x.uk?(x.x1+x.inset)*.17/(.72*x.em):1),
    dx=x.uk?x.x0-parseFloat(s.left):parseFloat(s.right)-x.inset,dy=parseFloat(s.bottom)-FOOT-x.over*x.em*k;
   x.c.style.setProperty('--k',k.toFixed(3));x.c.style.setProperty('--dx',dx.toFixed(1)+'px');x.c.style.setProperty('--dy',dy.toFixed(1)+'px')})}
 else m.forEach(function(x){var body=Math.max(x.facts,x.rest),aw=(x.x1-x.x0)*(x.one?.78:1),free=body-ROOM-x.rest,
   fs=Math.min(aw/x.wem,Math.max(free,x.one?120:104)/tall(x),x.uk?150:999),pad=Math.max(FOOT,x.rest+ROOM+fs*tall(x)+FOOT-body);
  x.cols.style.paddingBottom=Math.ceil(pad)+'px';
  x.c.style.setProperty('--mfs',fs.toFixed(1)+'px');x.c.style.setProperty('--mb',(FOOT+x.over*fs).toFixed(1)+'px');x.c.style.setProperty('--mx',x.x0.toFixed(1)+'px')});
}
var markW=0,markH=innerHeight,markT;function remark(){clearTimeout(markT);markT=setTimeout(marks,80)}
new ResizeObserver(function(){if(row.clientWidth!==markW){markW=row.clientWidth;remark()}}).observe(row);
/* a phone's address bar changes the height while scrolling: that is not a reason to measure again */
addEventListener('resize',function(){if(!S.small()&&Math.abs(innerHeight-markH)>4){markH=innerHeight;remark()}});marks();
if(document.fonts){document.fonts.ready.then(remark);if(document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',remark)}

/* ---- drawings from the data ---- */
var NS='http://www.w3.org/2000/svg';
function add(p,tag,a,text){var e=document.createElementNS(NS,tag);for(var k in a)e.setAttribute(k,a[k]);if(text!==undefined)e.textContent=text;p.appendChild(e);return e}
if(D){(function(){
 /* six aging columns, stacked by segment; one real cell is pulled out */
 var svg=S.$('.x-offer-d3',root),a=D.aging(),max=Math.max.apply(0,a.bucket),H=148,base=164,x0=6,step=49,bw=38,cls=['a','b','c','a','b'],pick={s:0,b:1};
 a.grid.forEach(function(r,s){if(r[1]>a.grid[pick.s][1])pick.s=s});
 var held=null;
 a.bucket.forEach(function(_,b){var y=base,x=x0+b*step;a.grid.forEach(function(r,s){if(!r[b])return;var h=r[b]/max*H;y-=h;var box={x:x,y:y.toFixed(1),width:bw,height:Math.max(1,h-1.5).toFixed(1),'class':cls[s]};
   if(b===pick.b&&s===pick.s){held={x:x,y:y,h:h,v:r[b],s:s,box:box}}else add(svg,'rect',box)})});
 add(svg,'path',{d:'M0 '+(base+.5)+'H300','class':'base'});
 add(svg,'text',{x:x0,y:base+20},'Not due');add(svg,'text',{x:x0+5*step+bw,y:base+20,'text-anchor':'end'},D.BUCKET[5]);
 if(held){add(svg,'rect',{x:held.box.x+.75,y:+held.box.y+.75,width:bw-1.5,height:Math.max(1,held.h-3),'class':'hole'});
  var tx=146,ty=50,g=add(svg,'g',{'class':'pull'});g.style.setProperty('--dx',(tx-held.x)+'px');g.style.setProperty('--dy',(ty-held.y)+'px');
  var r=add(g,'rect',held.box);r.style.stroke='var(--ink)';r.style.strokeWidth='2';
  var n=add(svg,'g',{'class':'note'});
  add(n,'path',{d:'M'+(held.x+bw+4)+' '+(held.y-3).toFixed(1)+'C'+(tx-36)+' '+(ty+30)+' '+(tx-30)+' '+(ty+held.h/2)+' '+(tx-6)+' '+(ty+held.h/2),'class':'lead'});
  var big=add(n,'text',{x:tx+bw+10,y:ty+held.h/2+7},D.F.k(held.v));big.style.fontSize='22px';big.style.fontWeight='800';
  add(n,'text',{x:tx,y:ty-12},D.SEG[held.s]+', '+D.BUCKET[pick.b])}
 })();
(function(){
 /* thirteen weeks of cash, and the same weeks if customers pay 14 days late */
 var svg=S.$('.x-offer-d4',root),p=D.cash(),q=D.cash({late:14}),A=[p.open].concat(p.close),B=[q.open].concat(q.close),all=A.concat(B),hi=Math.max.apply(0,all),lo=Math.min.apply(0,all);
 var X=function(i){return 6+i*(288/13)},Y=function(v){return 24+(hi-v)/(hi-lo)*122},line=function(v){return v.map(function(n,i){return(i?'L':'M')+X(i).toFixed(1)+' '+Y(n).toFixed(1)}).join('')};
 add(svg,'path',{d:'M6 162H294'+A.map(function(_,i){return'M'+X(i).toFixed(1)+' 162v5'}).join(''),'class':'axis'});
 add(svg,'text',{x:6,y:187},'Week 1');add(svg,'text',{x:294,y:187,'text-anchor':'end'},'Week '+p.close.length);
 var lw=add(svg,'g',{'class':'lw'});add(lw,'path',{d:line(B),'class':'late'});
 add(svg,'path',{d:line(A),'class':'plan',pathLength:100});
 var w=p.lowWeek,mk=add(svg,'g',{'class':'mk'});
 add(mk,'circle',{cx:X(w),cy:Y(p.low),r:6,'class':'low'});add(mk,'circle',{cx:X(w),cy:Y(p.low),r:12,'class':'halo'});
 add(mk,'text',{x:X(w),y:12,'text-anchor':'middle'},'Lowest: week '+w);
 add(mk,'path',{d:'M'+X(w).toFixed(1)+' 18V'+(Y(p.low)-15).toFixed(1),'class':'axis'});
 var key=add(svg,'g',{'class':'key'});add(key,'text',{x:162,y:187,'class':'k','text-anchor':'middle'},'14 days late');add(key,'path',{d:'M96 182h16','class':'late'});
 })();}

/* ---- the folder stack ---- */
var stack=S.$('.x-offer-stack',root),cards=S.$$('.x-offer-card',stack),lastW=0,lastH=0;
function fit(){
 stack.classList.remove('flat');stack.style.removeProperty('--h');
 /* the cards share one height, tall enough for the fullest of them */
 var need=0;cards.forEach(function(c){var over=0;S.$$('.x-offer-get,.x-offer-show',c).forEach(function(e){over=Math.max(over,e.scrollHeight-e.clientHeight)});
  var cr=c.getBoundingClientRect(),bottom=0;S.$$('.x-offer-get ul,.x-offer-show .btn',c).forEach(function(e){bottom=Math.max(bottom,e.getBoundingClientRect().bottom-cr.top)});
  need=Math.max(need,c.offsetHeight+over,bottom+18)});
 var h=Math.ceil(Math.max(need,cards[0].offsetHeight));stack.style.setProperty('--h',h+'px');
 var tab=parseFloat(getComputedStyle(stack).getPropertyValue('--tabh'))||64,top=(S.small()?68:84)+4*tab;
 if(top+h>innerHeight-(S.small()?46:0))stack.classList.add('flat')}
addEventListener('resize',function(){if(innerWidth===lastW&&Math.abs(innerHeight-lastH)<100)return;lastW=innerWidth;lastH=innerHeight;clearTimeout(fit.t);fit.t=setTimeout(fit,120)});
lastW=innerWidth;lastH=innerHeight;fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
/* keyboard: a card under the others is brought to its place when something in it takes focus */
var keyed=false;addEventListener('keydown',function(e){if(e.key==='Tab')keyed=true},true);addEventListener('pointerdown',function(){keyed=false},true);
function rest(i){var y=stack.getBoundingClientRect().top+scrollY,gap=parseFloat(getComputedStyle(cards[1]).marginTop)+parseFloat(getComputedStyle(cards[0]).marginBottom);
 for(var j=0;j<i;j++)y+=cards[j].offsetHeight+gap;return y-parseFloat(getComputedStyle(cards[i]).top)}
cards.forEach(function(c,i){c.addEventListener('focusin',function(){if(keyed&&!stack.classList.contains('flat'))requestAnimationFrame(function(){scrollTo({top:rest(i),behavior:'instant'})})});
 /* a click on a folder tab brings that folder to the front */
 var t=S.$('.x-offer-tab',c);t.addEventListener('click',function(){if(stack.classList.contains('flat'))return;scrollTo({top:rest(i),behavior:S.still?'auto':'smooth'})})});
/* each drawing starts its loop when it comes into view */
var seen=new IntersectionObserver(function(es){es.forEach(function(e){e.target.closest('.x-offer-card').classList.toggle('run',e.isIntersecting)})},{threshold:.3});
S.$$('.x-offer-draw',stack).forEach(function(s){seen.observe(s)});
})();
