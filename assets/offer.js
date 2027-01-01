/* Chapter 5: a topic compared across three maps, one market opened, the filing calendar of 2027 and the audit line */
(function(){
'use strict';
var S=window.SITE,R=window.RULES,M=window.MAPS,root=document.querySelector('.x-offer');if(!S||!R||!M||!root)return;
var $=S.$,$$=S.$$,NS='http://www.w3.org/2000/svg';
function svg(p,tag,a){var e=document.createElementNS(NS,tag);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function el(p,tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;if(p)p.appendChild(e);return e}
var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
var BOX={uae:[400,330],ksa:[400,330],uk:[250,370]},HUB={uae:[54.4,23.9],ksa:[45.6,23.9],uk:[-1.7,52.9]};

/* a country as a field of dots with a fine outline */
function map(k,step){
 var w=BOX[k][0],h=BOX[k][1],s=svg(null,'svg',{viewBox:'0 0 '+w+' '+h,preserveAspectRatio:'xMidYMid meet',focusable:'false','aria-hidden':'true'}),r=(step*.37).toFixed(1),d='';
 M.dots(k,w,h,step,3).forEach(function(p){d+='M'+(p[0]-r).toFixed(1)+' '+p[1]+'a'+r+' '+r+' 0 1 0 '+(2*r)+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0'});
 svg(s,'path',{d:d,'class':'dots'});svg(s,'path',{d:M.path(k,w,h,3),'class':'edge'});return s}

/* ================= the stage ================= */
var stage=$('.x-offer-stage',root),row=$('.x-offer-row',stage),cells=$$('.x-offer-cell',row),topics=$('.x-offer-topics',root),tBtns=$$('button',topics);
var link=$('.x-offer-link',row),wire=$('path',link),dotsG=$('g',link),tag1=$('.x-offer-t1',row),tag2=$('.x-offer-t2',row),say=$('.x-offer-say-sr',root);
var topic='vat',openK='',pts=[],len=0,ends=[],wave=-1,clock=0,moveT;
cells.forEach(function(c){var k=c.getAttribute('data-k');$('.x-offer-map',c).appendChild(map(k,k==='uk'?10.5:11.5))});

function size(s){return s.length<=4?'s':s.length<=11&&!/^[A-Z]{3}/.test(s)?'m':'l'}
function rhythm(t){return t.id==='own'?'Kept up to date':{rate:'Rate',month:'Every month',quarter:'Every quarter',year:'Every year',event:'Once',listing:'Listing'}[t.freq]}
function sources(p,list){p.textContent='';p.hidden=!list.length;if(!list.length)return;p.appendChild(document.createTextNode('Source: '));
 list.forEach(function(s,i){if(i)p.appendChild(document.createTextNode(' '));var a=el(p,'a','',s[0]);a.href=s[1];a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',s[0]+', source, opens in a new tab')})}
/* the value changes like a departure board: the old one leaves upwards, the new one comes from below */
function roll(box,text,delay){
 $$('.gone',box).forEach(function(e){e.remove()});
 var old=$('span',box);if(old.textContent===text)return;
 var now=el(null,'span','',text);now.setAttribute('data-len',size(text));box.appendChild(now);
 if(S.still||!now.animate){old.remove();return}
 old.className='gone';var o={duration:350,delay:delay,easing:'cubic-bezier(.65,0,.35,1)',fill:'both'};
 now.animate([{transform:'translateY(105%)'},{transform:'none'}],o);
 var a=old.animate([{transform:'none'},{transform:'translateY(-105%)'}],o);a.onfinish=function(){old.remove()}}
function setTopic(id){
 var t=R.topic(id);if(!t)return;var same=id===topic;topic=id;
 tBtns.forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-t')===id))});
 if(openK)open('');
 if(same)return;
 var words=[t.name];
 cells.forEach(function(c,i){var k=c.getAttribute('data-k'),v=t[k];words.push(M.name[k]+': '+v.main);
  var s=$('.x-offer-say',c),p=$('.x-offer-text',s),src=$('.x-offer-src',s);
  $('.x-offer-topic',s).textContent=t.name;roll($('.x-offer-val',s),v.main,i*70);p.textContent=v.text;sources(src,v.src);
  if(!S.still&&p.animate)[p,src].forEach(function(e){e.animate([{opacity:0},{opacity:1}],{duration:350,delay:150+i*70,fill:'backwards'})})});
 tag1.textContent=t.name;tag2.textContent=rhythm(t);say.textContent=words.join('. ');
 place();
 if(!S.still)wave=0}
tBtns.forEach(function(b){b.addEventListener('click',function(){setTopic(b.getAttribute('data-t'));
 if(topics.scrollWidth>topics.clientWidth+2){var r=b.getBoundingClientRect(),o=topics.getBoundingClientRect();topics.scrollBy({left:r.left-o.left-(o.width-r.width)/2,behavior:S.still?'auto':'smooth'})}})});

/* ---- one market opened ---- */
function open(k,from){
 if(k===openK)return;openK=k;
 row.setAttribute('data-open',k);row.classList.toggle('is-open',!!k);row.classList.add('moving');
 cells.forEach(function(c){var on=c.getAttribute('data-k')===k;c.classList.toggle('on',on);
  $('.x-offer-open',c).setAttribute('aria-expanded',String(on));$('.x-offer-more',c).setAttribute('aria-expanded',String(on))});
 clearTimeout(moveT);moveT=setTimeout(function(){row.classList.remove('moving');layout()},S.still||S.small()?60:740);
 if(!k)return;
 var c=cellOf(k);
 if(from==='more')$('.x-offer-back',c).focus({preventScroll:true});
 /* bring the opened market into view: on phones the panel itself, on desktop the row */
 setTimeout(function(){var e=S.small()?c:stage,r=e.getBoundingClientRect(),top=S.small()?64:76;if(r.top<top-2||r.top>innerHeight*.35)scrollTo({top:scrollY+r.top-top,behavior:S.still?'auto':'smooth'})},30)}
function cellOf(k){return cells.filter(function(c){return c.getAttribute('data-k')===k})[0]}
function close(){if(!openK)return;var c=cellOf(openK);open('');$('.x-offer-open',c).focus({preventScroll:true});
 if(S.small())setTimeout(function(){var r=c.getBoundingClientRect();if(r.top<64)scrollTo({top:scrollY+r.top-70,behavior:S.still?'auto':'smooth'})},80)}
cells.forEach(function(c){var k=c.getAttribute('data-k');
 $('.x-offer-open',c).addEventListener('click',function(){open(openK===k?'':k)});
 $('.x-offer-more',c).addEventListener('click',function(){open(k,'more')});
 $('.x-offer-back',c).addEventListener('click',close);
 var p=$('.x-offer-p',c);
 p.addEventListener('click',function(e){if(openK!==k&&!S.small()&&!e.target.closest('a,button'))open(k)});
 /* the clipped panels must not be scrolled by focus */
 p.addEventListener('scroll',function(){p.scrollLeft=0;p.scrollTop=0})});
root.addEventListener('keydown',function(e){if(e.key==='Escape'&&openK&&row.contains(e.target))close()});

/* ---- the line from map to map: measured when the layout changes, never while it moves ---- */
var atoms=[0,1,2,3,4,5].map(function(i){return svg(dotsG,'circle',{r:i%2?4:3.5,'class':i%2?'o':''})}),
    hubs=[0,1,2].map(function(){return svg(link,'circle',{r:6,'class':'end'})});
function str(a){var d='M'+a[0][0].toFixed(1)+' '+a[0][1].toFixed(1);for(var i=1;i<a.length;i++)d+='L'+a[i][0].toFixed(1)+' '+a[i][1].toFixed(1);return d}
function at(f){var x=S.clamp(f)*(pts.length-1),i=Math.min(pts.length-2,x|0),u=x-i,a=pts[i],b=pts[i+1];return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}
function layout(){
 if(S.small())row.style.removeProperty('--ow');else row.style.setProperty('--ow',((row.clientWidth-12)*3.4/5.4).toFixed(1)+'px');
 if(openK||row.classList.contains('moving'))return;
 var rr=row.getBoundingClientRect();
 ends=cells.map(function(c){var k=c.getAttribute('data-k'),s=$('.x-offer-map svg',c),m=s.getScreenCTM(),p=M.fit(k,BOX[k][0],BOX[k][1],3)(HUB[k][0],HUB[k][1]);
  if(!m)return null;return[m.a*p[0]+m.c*p[1]+m.e-rr.left,m.b*p[0]+m.d*p[1]+m.f-rr.top]});
 if(ends.some(function(p){return!p})||!rr.width){row.classList.remove('linked');return}
 var a=ends[0],b=ends[1],c=ends[2],d,W=rr.width;
 var n=function(v){return v.toFixed(1)},P=function(p){return n(p[0])+' '+n(p[1])};
 if(!S.small()){var dx=b[0]-a[0],ex=c[0]-b[0],L=54;
  d='M'+P(a)+'C'+P([a[0]+dx*.38,a[1]-L])+' '+P([b[0]-dx*.38,b[1]-L])+' '+P(b)+'C'+P([b[0]+ex*.38,b[1]+L])+' '+P([c[0]-ex*.38,c[1]+L])+' '+P(c)}
 else if(innerWidth>620){var dy=b[1]-a[1],ey=c[1]-b[1];
  d='M'+P(a)+'C'+P([a[0]+90,a[1]+dy*.35])+' '+P([b[0]+90,b[1]-dy*.35])+' '+P(b)+'C'+P([b[0]-90,b[1]+ey*.35])+' '+P([c[0]-90,c[1]-ey*.35])+' '+P(c)}
 else{var x=W-14;
  d='M'+P(a)+'Q'+P([x,a[1]])+' '+P([x,a[1]+56])+'V'+n(b[1]-56)+'Q'+P([x,b[1]])+' '+P(b)+'Q'+P([x,b[1]])+' '+P([x,b[1]+56])+'V'+n(c[1]-56)+'Q'+P([x,c[1]])+' '+P(c)}
 wire.setAttribute('d',d);len=wire.getTotalLength();
 pts=[];for(var i=0;i<=200;i++){var q=wire.getPointAtLength(len*i/200);pts.push([q.x,q.y])}
 hubs.forEach(function(h,i){h.setAttribute('cx',ends[i][0]);h.setAttribute('cy',ends[i][1])});
 row.classList.add('linked');place();paint(clock)}
/* the two labels sit where the line crosses from one panel into the next */
function place(){
 if(!pts.length||openK)return;var v=S.small(),W=row.clientWidth;
 [tag1,tag2].forEach(function(t,i){var c=cells[i],edge=v?c.offsetTop+c.offsetHeight+3:c.offsetLeft+c.offsetWidth+3,p=pts[pts.length-1];
  for(var j=0;j<pts.length;j++)if(pts[j][v?1:0]>=edge){p=pts[j];break}
  var x=v?p[0]:edge,half=t.offsetWidth/2;x=Math.max(half+2,Math.min(x,W-half-2));
  t.style.left=x.toFixed(1)+'px';t.style.top=(v?edge:p[1]).toFixed(1)+'px'})}
function paint(t){
 if(!pts.length)return;
 atoms.forEach(function(a,i){var back=i%2,f=(i/6+(S.still?0:t*(back?-.045:.06)))%1;if(f<0)f+=1;var p=at(f);a.setAttribute('cx',p[0].toFixed(1));a.setAttribute('cy',p[1].toFixed(1))})}
/* a wave runs along the line when the topic changes */
function ripple(dt){
 wave+=dt/1.1;
 if(wave>=1){wave=-1;wire.setAttribute('d',str(pts));return}
 var head=-.15+wave*1.3,amp=11*(1-wave*.4),out=pts.map(function(p,i){var f=i/(pts.length-1),g=(f-head)/.085;
  if(g<-2.5||g>2.5)return p;var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],n=Math.sqrt(x*x+y*y)||1,o=amp*Math.exp(-g*g)*Math.sin(g*3.2);
  return[p[0]-y/n*o,p[1]+x/n*o]});
 wire.setAttribute('d',str(out))}
S.scene(stage,{init:function(){layout()},resize:function(){layout()},
 tick:function(t,dt){clock=t;if(openK)return;paint(t);if(wave>=0&&pts.length)ripple(dt)},
 draw:function(){wave=-1;if(pts.length)wire.setAttribute('d',str(pts));paint(clock)},
 enter:function(){stage.classList.add('run')},leave:function(){stage.classList.remove('run')}});
if(document.fonts)document.fonts.ready.then(function(){setTimeout(layout,60)});
addEventListener('load',function(){setTimeout(layout,120)});

/* ================= the filing calendar ================= */
var board=$('.x-offer-board',root),list=$('.x-offer-list',root),filters=$$('.x-offer-filters button',root),swit=$$('.x-offer-switch button',root),lands=$$('.x-offer-land',list);
var filter='all',lanes=[];
function xf(d){return(d.month-1+(d.day-.5)/new Date(2027,d.month,0).getDate())/12}
function ord(n){return n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th')}
(function build(){
 var head=el(board,'div','x-offer-months'),h=el(head,'div');head.setAttribute('aria-hidden','true');MONTHS.forEach(function(m){el(h,'span','',m.slice(0,3))});
 M.keys.forEach(function(k){
  var lane=el(board,'div','x-offer-lane'),key=el(lane,'div','x-offer-key'),who=el(key,'div','who');lane.setAttribute('data-k',k);lane.setAttribute('role','group');lane.setAttribute('aria-label',M.name[k]+', filings of 2027');
  who.appendChild(map(k,28));el(who,'h4','',M.name[k]);
  var ul=el(key,'ul');R.due.filter(function(d){return d.m===k&&d.freq==='month'}).forEach(function(d){el(ul,'li','',d.what+', '+ord(d.on[0][1]))});
  var track=el(lane,'div','x-offer-track'),i;for(i=1;i<12;i++)el(track,'i').style.left=(i/12*100)+'%';
  var rule=el(track,'u'),items=R.dates(k).map(function(d){
   var b=el(track,'button','x-offer-mk '+d.freq),date=d.day+' '+MONTHS[d.month-1],o={d:d,b:b,f:xf(d),lb:null};b.type='button';b.tabIndex=-1;
   b.setAttribute('data-tip','<b>'+date+', '+M.name[k]+'</b>'+d.what+'<br>'+d.text);b.setAttribute('aria-label',date+', '+d.what+'. '+d.text);
   if(d.freq!=='month'){o.lb=el(track,'span','x-offer-lb '+d.freq);o.lb.setAttribute('aria-hidden','true');if(d.freq!=='quarter')el(o.lb,'b','',d.day+' '+MONTHS[d.month-1].slice(0,3));o.lb.appendChild(document.createTextNode(d.what))}
   return o});
  track.addEventListener('keydown',function(e){var vis=items.filter(shown),n=vis.map(function(o){return o.b}).indexOf(e.target),k2=e.key;if(n<0)return;
   var to=k2==='ArrowRight'||k2==='ArrowDown'?n+1:k2==='ArrowLeft'||k2==='ArrowUp'?n-1:k2==='Home'?0:k2==='End'?vis.length-1:null;if(to===null)return;e.preventDefault();
   to=Math.max(0,Math.min(vis.length-1,to));vis.forEach(function(o,j){o.b.tabIndex=j===to?0:-1});vis[to].b.focus()});
  track.addEventListener('focusout',function(){S.tip()});
  lanes.push({track:track,key:key,items:items,rule:rule})})
})();
function shown(o){return filter==='all'||o.d.freq===filter}
function tabs(){lanes.forEach(function(l){var first=true;l.items.forEach(function(o){var on=shown(o)&&first;if(on)first=false;o.b.tabIndex=on?0:-1;o.b.setAttribute('aria-hidden',String(!shown(o)))})})}
/* names sit beside their marks; where two would meet, one moves to the next line */
function arrange(){
 if(S.small()||!board.offsetWidth)return;
 lanes.forEach(function(l){
  var W=l.track.clientWidth,levels=[],big=l.items.filter(function(o){return o.d.freq==='year'||o.d.freq==='once'});
  var free=function(L,a,b){return!(levels[L]||[]).some(function(s){return a<s[1]+8&&b>s[0]-8})};
  /* every large mark keeps its own place, so that no name runs over one */
  big.forEach(function(o){o.x=o.f*W;o.w=o.lb.offsetWidth});
  big.forEach(function(o){var L,a,b,side=0;
   for(L=0;L<6&&!side;L++){
    var clear=function(a,b){return a>=0&&b<=W&&free(L,a,b)};
    if(clear(o.x-10,o.x+15+o.w)){side=1;a=o.x-10;b=o.x+15+o.w}else if(clear(o.x-15-o.w,o.x+10)){side=-1;a=o.x-15-o.w;b=o.x+10}
    if(side){o.L=L;o.side=side;(levels[L]=levels[L]||[]).push([a,b])}}
   if(!side){o.L=levels.length;o.side=o.x>W/2?-1:1;levels.push([[0,W]])}});
  var n=Math.max(1,levels.length),H=Math.max(l.key.offsetHeight,18+n*28+62);
  l.track.style.height=H+'px';
  var qy=H-48,my=H-18;l.rule.style.top=my+'px';
  l.items.forEach(function(o){var f=o.d.freq,y=f==='month'?my:f==='quarter'?qy:20+o.L*28,x=f==='month'?o.f*W:Math.min(o.f*W,W-11);
   o.b.style.left=x.toFixed(1)+'px';o.b.style.top=y+'px';
   if(o.lb){o.lb.style.top=y+'px';var side=o.side,off=f==='quarter'?11:15;
    if(f==='quarter')side=x+off+o.lb.offsetWidth>W?-1:1;
    o.lb.style.left=(side>0?x+off:x-off-o.lb.offsetWidth).toFixed(1)+'px'}})})}
function setFilter(f){
 filter=f;filters.forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-f')===f))});
 board.setAttribute('data-f',f);list.setAttribute('data-f',f);tabs();S.tip();
 lands.forEach(function(l){var any=false;$$('ol>li',l).forEach(function(m){var has=f==='all'||!!$('.x-offer-f-'+f,m);m.classList.toggle('empty',!has);if(has)any=true});
  var note=$('.none',l);if(note)note.remove();
  if(!any&&f!=='month'&&f!=='all')el(l,'p','none',f==='once'?'No one-time filings in 2027.':'No filings in this group.')})}
filters.forEach(function(b){b.addEventListener('click',function(){setFilter(b.getAttribute('data-f'))})});
function land(k){swit.forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-k')===k))});lands.forEach(function(l){l.classList.toggle('on',l.getAttribute('data-k')===k)})}
swit.forEach(function(b){b.addEventListener('click',function(){land(b.getAttribute('data-k'))})});
land('uae');setFilter('all');
var bw=0;new ResizeObserver(function(){if(board.clientWidth!==bw){bw=board.clientWidth;arrange()}}).observe(board);
if(document.fonts)document.fonts.ready.then(arrange);

/* the next three due dates from the visitor's own date, or the first three of the year */
(function(){
 var now=new Date(),all=R.dates();
 if(now.getFullYear()===2027){var m=now.getMonth()+1,d=now.getDate();all=all.filter(function(x){return x.month>m||x.month===m&&x.day>=d})}
 var ol=$('.x-offer-next ol',root);ol.textContent='';
 all.slice(0,3).forEach(function(x){var li=el(ol,'li'),p=el(li,'p','x-offer-nd'),w=el(li,'p','x-offer-nw');el(p,'b','',x.day);p.appendChild(document.createTextNode(' '+MONTHS[x.month-1]));
  el(w,'b','',x.what);el(w,'span','',M.name[x.m]);el(li,'p','x-offer-rule',x.text)})
})();

/* ================= the audit line ================= */
(function(){
 var line=$('.x-offer-line',root),sts=$$('.x-offer-st',line),btns=sts.map(function(s){return $('button',s)}),folder=$('.x-offer-folder',line),nodes=$$('.x-offer-node',line);
 var rail=el(null,'li','x-offer-rail');rail.setAttribute('aria-hidden','true');el(rail,'b');el(rail,'b','o');line.appendChild(rail);
 var carry=el(line,'li','x-offer-carry');carry.setAttribute('aria-hidden','true');
 var s=svg(carry,'svg',{viewBox:'0 0 28 36'});svg(s,'path',{d:'M2 2h17l7 7v25H2z',fill:'#fff',stroke:'#13253f','stroke-width':2.5,'stroke-linejoin':'round'});svg(s,'path',{d:'M7 14h14M7 20h14M7 26h9',stroke:'#13253f','stroke-width':2.5,fill:'none'});
 var picked=false,ran=false,timers=[];
 function select(i){btns.forEach(function(b,j){b.setAttribute('aria-expanded',String(i===j))})}
 btns.forEach(function(b,i){
  var go=function(){picked=true;select(i)};b.addEventListener('click',go);b.addEventListener('focus',go);
  b.addEventListener('keydown',function(e){var k=e.key,n=k==='ArrowRight'||k==='ArrowDown'?i+1:k==='ArrowLeft'||k==='ArrowUp'?i-1:-1;if(n<0||n>=btns.length)return;e.preventDefault();btns[n].focus()})});
 var top0=function(n){return n.offsetTop+n.offsetHeight/2},host=function(n){var y=0,x=0,e=n;while(e&&e!==line){y+=e.offsetTop;x+=e.offsetLeft;e=e.offsetParent}return[x+n.offsetWidth/2,y+n.offsetHeight/2]};
 var at=[];
 function measure(){at=nodes.map(host);
  if(S.small()){rail.style.left=(at[0][0]-1)+'px';rail.style.top=at[0][1]+'px';rail.style.height=(at[6][1]-at[0][1])+'px'}
  else{rail.style.left='';rail.style.height='';rail.style.top=(at[0][1]-1)+'px'}}
 function move(i){carry.style.transform='translate('+at[i][0].toFixed(1)+'px,'+at[i][1].toFixed(1)+'px)'}
 function finish(){ran=true;timers.forEach(clearTimeout);line.classList.remove('wait');carry.style.transition='';carry.style.opacity=0;sts.forEach(function(s){s.classList.add('done')})}
 function run(){
  if(ran)return;ran=true;measure();move(0);carry.style.opacity=1;
  var later=function(f,t){timers.push(setTimeout(f,t))};
  later(function(){carry.style.transition='transform .6s cubic-bezier(.65,0,.35,1),opacity .3s'},30);
  sts.forEach(function(s,i){later(function(){move(i)},150+i*950);
   later(function(){s.classList.add('done');if(!picked)select(i)},650+i*950);
   later(function(){folder.classList.add('f'+(i+1))},950+i*950)});
  later(function(){move(6)},150+6*950);later(function(){carry.style.opacity=0},800+6*950);later(finish,1200+6*950)}
 new ResizeObserver(measure).observe(line);
 if(document.fonts)document.fonts.ready.then(measure);
 if(!S.still){line.classList.add('wait');
  /* on a wide screen the run starts when the line is in view; on a narrow one each station fills as it arrives */
  var seen=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;
   if(!S.small()){if(e.target===line){run();seen.disconnect()}return}
   var i=sts.indexOf(e.target);
   if(i>-1){sts[i].classList.add('done');folder.classList.add('f'+(i+1));seen.unobserve(e.target)}
   else if(e.target===folder){for(var j=1;j<=6;j++)folder.classList.add('f'+j)}})},{threshold:.6});
  if(!S.small())seen.observe(line);else{sts.forEach(function(s){seen.observe(s)});seen.observe(folder)}}
 S.onStill(function(v){if(v)finish()});
 /* the atoms on the line move only while it is on screen */
 new IntersectionObserver(function(e){line.classList.toggle('run',e[e.length-1].isIntersecting)}).observe(line);
})();
})();
