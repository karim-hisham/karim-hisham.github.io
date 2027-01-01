/* Chapter 4, finance AI restructuring: the drifting objects, the hanging cards, the skill catalogue and the scripted question sheet */
(function(){
'use strict';
var S=window.SITE,D=window.DATA,root=document.getElementById('ai');
if(!S||!D||!root)return;
var $=S.$,$$=S.$$,F=D.F,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth;

/* ================= A. type wall ================= */
var wall=$('.x-ai-wall',root),stage=$('.x-ai-stage',root),type=$('.x-ai-type',stage),lines=$$('.x-ai-line',type),verbs=$$('.x-ai-verbs li',stage),room=$('.x-ai-room path',stage),shades=$$('.x-ai-shade',stage);
var W=0,H=0,floorY=0,p=0,time=0,phone=false,form='wide',keep=[],barH=76,DRIFT=[.045,-.03,.024,-.022];
var texts=['.x-ai-head','.x-ai-verbs','.x-ai-lede'].map(function(q){return $(q,stage)});
/* each object: size, content radius (and half height for a wide one, ry) and turn; then for wide screens, phones and
   upright tablets: centre at the start of the scroll, centre at the end, size, and the place it rests when movement is
   paused (shares of the stage) */
var OBJ={
 knot:{max:360,rad:.44,r:[-8,16],f:0,
   wide:[[.885,.45],[.66,.58],.25,[.885,.44]],phone:[[.22,.31],[.68,.50],.50,[.22,.30]],upright:[[.74,.30],[.60,.56],.40,[.75,.31]]},
 /* the waving note: 24 moments of one wave, about one and a half times as wide as it is high */
 note:{max:400,rad:.47,ry:.31,r:[-7,4],f:2,
   wide:[[.542,.375],[.672,.325],.212,[.56,.355]],phone:[[.68,.755],[.60,.745],.50,[.68,.755]],upright:[[.66,.755],[.40,.70],.31,[.66,.76]]},
 hammer:{max:470,rad:.43,r:[37,-4],f:0,
   wide:[[.18,.568],[.215,.556],.255,[.19,.562]],phone:[[.75,.29],[.56,.25],.42,[.73,.29]],upright:[[.30,.255],[.72,.29],.36,[.32,.26]]},
 clip:{max:280,rad:.40,r:[-6,-34],f:0,
   wide:[[.91,.71],[.85,.62],.15,[.915,.69]],phone:[[.14,.76],[.36,.66],.24,[.16,.74]],upright:[[.12,.74],[.16,.755],.18,[.14,.73]]},
 check:{max:240,rad:.41,r:[-10,14],f:0,
   wide:[[.60,.715],[.72,.69],.12,[.63,.71]],phone:[[.15,.865],[.19,.88],.25,[.16,.865]],upright:[[.30,.80],[.64,.80],.20,[.34,.80]]}
};
var objs=$$('.x-ai-obj',stage).map(function(el,i){
 var name=el.className.match(/x-ai-o-(\w+)/)[1],o=OBJ[name];
 return{el:el,name:name,o:o,i:i,cv:$('canvas',el),img:null,key:'',size:0,shown:true,shade:shades[i]};
});

function drawSprite(x,frame){
 if(!x.img||!x.img.complete||!x.img.naturalWidth)return;
 /* a turning object holds each moment and cross-fades to the next; a wave never rests, so it fades all the way */
 var f=((frame%24)+24)%24,a=Math.floor(f),m=x.name==='note'?Math.round((f-a)*8)/8:Math.round(smooth(clamp((f-a-.3)/.4))*6)/6,key=a+':'+m;
 if(key===x.key)return;x.key=key;x.el.classList.add('live');
 var g=x.cv.getContext('2d'),b=(a+1)%24,s=320;
 g.globalCompositeOperation='source-over';g.clearRect(0,0,s,s);
 g.globalAlpha=1-m;g.drawImage(x.img,(a%6)*s,Math.floor(a/6)*s,s,s,0,0,s,s);
 if(m>0){g.globalCompositeOperation='lighter';g.globalAlpha=m;g.drawImage(x.img,(b%6)*s,Math.floor(b/6)*s,s,s,0,0,s,s)}
 g.globalAlpha=1;
}
/* the turn sheets are the heavy pictures: fetched only when the chapter is close and movement is allowed */
var near=false;
function loadSheets(){if(S.still||!near)return;objs.forEach(function(x){
 if(!x.cv||x.img||!x.shown)return;
 var im=new Image();im.decoding='async';im.onload=function(){x.key='';place()};im.src=x.el.getAttribute('data-sheet');x.img=im;
})}

function place(){
 if(!W)return;
 var still=S.still,q=still?0:p;
 /* the left lines move right and the right lines move left, at two speeds */
 var dw=phone?.6:1;
 for(var i=0;i<lines.length;i++)lines[i].style.transform='translate3d('+(q*DRIFT[i]*W*dw).toFixed(1)+'px,0,0)';
 for(i=0;i<verbs.length;i++){var on=still||p>=.035+i*.135;if(on!==verbs[i].classList.contains('on'))verbs[i].classList.toggle('on',on)}
 for(i=0;i<objs.length;i++){
  var x=objs[i];if(!x.shown)continue;
  var o=x.o,g=o[form],A=g[0],B=g[1],cx,cy,rot,t=still?0:time,k=x.i*1.7;
  if(still){cx=g[3][0]*W;cy=g[3][1]*H;rot=o.r[0]*.9}
  else{cx=lerp(A[0],B[0],p)*W+Math.sin(t*.23+k)*W*.006;cy=lerp(A[1],B[1],p)*H+Math.sin(t*.37+k*2.1)*H*.012;rot=lerp(o.r[0],o.r[1],p)+Math.sin(t*.29+k)*3.5}
  /* no object may cross the title, the verbs, the lines at the bottom left or the header */
  var ry=o.ry||o.rad,rx=x.size*o.rad+18,rv=x.size*ry+18;
  for(var j=0;j<keep.length;j++){var z=keep[j],dx=cx-clamp(cx,z.l,z.r),dy=cy-clamp(cy,z.t,z.b),dd=Math.sqrt(dx*dx/(rx*rx)+dy*dy/(rv*rv));
   if(dd>=1)continue;if(dx*dx+dy*dy>.25){cx+=dx*(1/dd-1);cy+=dy*(1/dd-1)}else cy=z.t<H/2?z.b+rv:z.t-rv}
  cy=Math.max(cy,barH+x.size*ry*.9);
  x.el.style.transform='translate3d('+(cx-x.size/2).toFixed(1)+'px,'+(cy-x.size/2).toFixed(1)+'px,0) rotate('+rot.toFixed(2)+'deg)';
  if(x.cv){if(still){if(x.key!=='still'){x.key='still';x.el.classList.remove('live')}}else drawSprite(x,o.f+(x.name==='note'?t*5.5+p*16:t*4.2+p*16))}
  /* a contact shadow only when the object comes near the floor */
  var low=clamp(1-(floorY-(cy+x.size*.3))/(H*.08));
  x.shade.style.opacity=(low*.9).toFixed(3);
  if(low>0)x.shade.style.transform='translate3d('+cx.toFixed(1)+'px,'+Math.max(cy+x.size*(o.ry?o.ry+.06:.43),floorY+H*.035).toFixed(1)+'px,0) scale('+(x.size/210*(0.8+low*.2)).toFixed(3)+',1)';
 }
}

/* the white tiled room: one vanishing point, back wall, floor and two side walls */
function drawRoom(){
 var cx=W/2,hz=H*.52,yb=H*.80,xl=W*.07,xr=W*.93,t=Math.max(64,(xr-xl)/(phone?5:12)),n=Math.max(1,Math.round((xr-xl)/t)),d='',i,k,y,x;
 t=(xr-xl)/n;floorY=yb;
 var line=function(a,b,c,e){d+='M'+a.toFixed(1)+' '+b.toFixed(1)+'L'+c.toFixed(1)+' '+e.toFixed(1)};
 for(i=0;i<=n;i++){x=xl+i*t;line(x,0,x,yb);var m=(H-hz)/(yb-hz);line(x,yb,cx+(x-cx)*m,H)}
 for(y=yb;y>0;y-=t)line(xl,y,xr,y);
 var depth=8.5,prev=1;
 for(k=1;k<8;k++){var s=depth/(depth-k);y=hz+(yb-hz)*s;var a=cx+(xl-cx)*s,b=cx+(xr-cx)*s;
  if(y<H+2||a>0){line(Math.max(0,a),y,Math.min(W,b),y)}
  if(a>0){line(a,0,a,y);line(b,0,b,y)}
  prev=s}
 for(y=yb;y>-H;y-=t){var sx=(cx-0)/(cx-xl),yy=hz+(y-hz)*sx;line(xl,y,0,yy);line(xr,y,W,yy)}
 line(xl,yb,xr,yb);
 room.setAttribute('d',d);
 room.ownerSVGElement.setAttribute('viewBox','0 0 '+W+' '+H);
}
/* the first three lines share one size. The long fourth line takes the width of the page by changing its letter width */
function fitType(){
 var four=lines[3];
 type.style.fontSize='';four.style.fontSize='';four.style.fontStretch='';
 var avail=type.clientWidth,size=parseFloat(getComputedStyle(type).fontSize),sr=stage.getBoundingClientRect();
 var dw=phone?.25:1,room=function(i){return avail-Math.abs(DRIFT[i])*W*dw};
 /* on a wide screen the title and the two sentences sit above the type, so the four lines must fit under them */
 if(matchMedia('(min-width:901px) and (orientation:landscape)').matches){
  var under=Math.max($('.x-ai-head',stage).getBoundingClientRect().bottom,$('.x-ai-lede',stage).getBoundingClientRect().bottom)-sr.top;
  size=Math.min(size,(H*.954-under-4)/3.36)}
 type.style.fontSize=size+'px';
 var scale=1;for(var i=0;i<3;i++)scale=Math.min(scale,room(i)/lines[i].offsetWidth);
 if(scale<1){size*=scale;type.style.fontSize=size.toFixed(2)+'px'}
 var lo=62,hi=125,fit=room(3);
 for(i=0;i<8;i++){var mid=(lo+hi)/2;four.style.fontStretch=mid+'%';if(four.offsetWidth>fit)hi=mid;else lo=mid}
 four.style.fontStretch=lo.toFixed(1)+'%';
 if(four.offsetWidth>fit)four.style.fontSize=(size*fit/four.offsetWidth).toFixed(2)+'px';
}
function layout(){
 W=stage.clientWidth;H=stage.clientHeight;phone=innerWidth<=600;form=phone?'phone':H>W*1.05?'upright':'wide';
 fitType();drawRoom();
 var sr=stage.getBoundingClientRect();barH=phone?64:76;
 keep=texts.map(function(el){var r=el.getBoundingClientRect();return{l:r.left-sr.left,r:r.right-sr.left,t:r.top-sr.top,b:r.bottom-sr.top}});
 var unit=form==='wide'?Math.min(W,H*1.6):W;
 objs.forEach(function(x){
  x.shown=!(phone&&x.name==='clip');
  x.el.style.display=x.shown?'':'none';x.shade.style.display=x.shown?'':'none';
  x.size=Math.round(Math.min(x.o.max,x.o[form][2]*unit));
  /* a short phone has no room for the check mark between the type and the two sentences: it stays out */
  if(phone&&x.name==='check'&&keep[2].t-(lines[3].getBoundingClientRect().bottom-sr.top)<x.size*.8){x.shown=false;x.el.style.display=x.shade.style.display='none'}
  x.el.style.width=x.el.style.height=x.size+'px';
 });
 place();
}
S.scene(stage,{init:function(){near=true;layout();loadSheets();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(layout)},
 resize:function(){layout();loadSheets()},tick:function(t){time=t;place()},draw:function(){place()}});
S.progress(wall,function(v){p=v;
 /* once the stage lets go it scrolls under the header, which then needs a solid ground */
 if(v>=.999){wall.setAttribute('data-tone','light');wall.setAttribute('data-bar','#fafafa')}else{wall.removeAttribute('data-tone');wall.removeAttribute('data-bar')}
 if(W)place();
});
S.onStill(function(){objs.forEach(function(x){x.key=''});requestAnimationFrame(function(){layout();loadSheets();S.mark()})});

/* ================= B. cards ================= */
var cards=$$('.x-ai-card',root);
/* the two sentences of the fifth card come from the data, then type one letter at a time */
var wk=D.move(D.WEEKS[11],D.WEEKS[12]),tot=function(k){return D.sum(wk,k)};
var W1={open:tot('open'),inv:tot('inv'),rec:tot('rec'),cn:tot('cn'),close:tot('close')};W1.change=W1.close-W1.open;
(function(){
 var say=$$('.x-ai-d5 [data-say]',root);if(say.length<2)return;
 var s=['Receivables '+(W1.change<=0?'fell ':'rose ')+F.k(Math.abs(W1.change))+'.',W1.rec>=W1.inv?'Collections led.':'New invoices led.'],n=0;
 say.forEach(function(el,j){el.textContent='';s[j].split(' ').forEach(function(word,w){
  if(w)el.appendChild(document.createTextNode(' '));
  var nw=document.createElement('span');nw.style.whiteSpace='nowrap';
  word.split('').forEach(function(c){var i=document.createElement('i');i.textContent=c;i.style.setProperty('--i',n++);nw.appendChild(i)});el.appendChild(nw)})});
})();
if('IntersectionObserver' in window){
 var seen=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
 var live=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('on',e.isIntersecting)})});
 /* observe the list item's place, not the sliding card */
 cards.forEach(function(c){seen.observe(c);live.observe(c)});
 var pend=$('.x-ai-pendant',root);
}else cards.forEach(function(c){c.classList.add('in')});
/* keyboard or a jump straight to a later part must never leave a card hidden */
S.progress($('.x-ai-cards',root),function(){cards.forEach(function(c){if(!c.classList.contains('in')&&c.getBoundingClientRect().top<innerHeight*.9)c.classList.add('in')})});

/* ================= the skill catalogue ================= */
(function(){
 var K=window.SKILLS,box=$('.x-ai-catalog',root);if(!K||!box)return;
 var table=$('.x-ai-table',box),tiles=$$('.x-ai-el',table),panel=$('.x-ai-panel',box),board=$('.x-ai-board',box),said=$('.x-ai-said',box),count=$('.x-ai-count',table),svg=$('.x-ai-strand',table),filters=$$('.x-ai-filter button',box);
 var FLOW=['--d2','--d1','--d5','--d3','--d4'],WORD='zero one two three four five six seven eight nine ten'.split(' ');
 var NS='http://www.w3.org/2000/svg',narrow=matchMedia('(max-width:1000px)'),phone=matchMedia('(max-width:600px)');
 var sel=1,flow=-1,route=[],total=0,pulses=[],ready=0,drawn='';
 var skill=function(no){return K.list[no-1]},catOf=function(id){return K.cats.filter(function(c){return c.id===id})[0]};
 var tileOf=function(no){return tiles.filter(function(t){return +t.getAttribute('data-no')===no})[0]};
 var esc=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')};

 /* every name and number is written from the catalogue data */
 $('[data-k=total]',box).textContent=K.total;$('[data-k=cats]',box).textContent=WORD[K.cats.length]||K.cats.length;
 K.cats.forEach(function(c){var h=$('[data-cat='+c.id+'] h4',table);if(!h)return;$('span',h).textContent=c.name;$('small',h).textContent=c.n+' skills'});
 tiles.forEach(function(t){var s=skill(+t.getAttribute('data-no'));$('.no',t).textContent=s.no;$('b',t).textContent=s.sym;$('.nm',t).textContent=s.name});

 function entry(s){var c=catOf(s.cat);
  return'<article class="on" style="--tint:var('+c.tint+')"><div class="top"><div class="big" aria-hidden="true"><span>'+s.no+'</span><b>'+s.sym+'</b></div><p class="of"><strong>'+esc(c.name)+'</strong> '+esc(c.line)+'</p></div>'+
   '<h4>'+esc(s.name)+'</h4><p class="does">'+esc(s.does)+'</p><dl><div><dt>What you get</dt><dd>'+esc(s.get)+'</dd></div><div><dt>When it runs</dt><dd>'+esc(s.when)+'</dd></div><div><dt>Who approves</dt><dd>'+esc(s.ok)+'</dd></div>'+
   '<div class="in"><dt>Works in</dt><dd><ul>'+s.flows.map(function(f){return'<li style="--f:var('+FLOW[f]+')">'+K.flows[f]+'</li>'}).join('')+'</ul></dd></div></dl></article>'}

 /* narrow screens: the panel opens under the row of the chosen tile. Wide screens: it stands beside the table */
 function seat(){
  var t=tileOf(sel);
  if(!narrow.matches){if(panel.parentNode!==board)board.insertBefore(panel,said);labels();return}
  var group=t.parentNode,row=$$('.x-ai-el',group);
  if(panel.parentNode)panel.parentNode.removeChild(panel);
  var last=t;row.forEach(function(x){if(x.offsetTop===t.offsetTop)last=x});
  group.insertBefore(panel,last.nextSibling);
  labels();
 }
 /* on a tablet the category name keeps the first column beside all its rows, the panel's included */
 function labels(){
  var side=narrow.matches&&!phone.matches;
  $$('.x-ai-cat',table).forEach(function(g){var h=g.querySelector('h4'),n=g.querySelectorAll('.x-ai-el').length;
   h.style.gridRow=side?'1 / span '+(Math.ceil(n/5)+(panel.parentNode===g?1:0)):''});
 }
 function select(no,byUser){
  var t=tileOf(no),before=byUser&&narrow.matches?t.getBoundingClientRect().top:null;
  sel=no;
  tiles.forEach(function(x){var on=x===t;x.setAttribute('aria-pressed',on?'true':'false');x.tabIndex=on?0:-1});
  var s=skill(no);panel.innerHTML=entry(s);
  seat();
  /* the tapped tile stays under the finger when the panel moves from above it */
  if(before!==null){var dy=t.getBoundingClientRect().top-before;if(Math.abs(dy)>1)scrollBy({top:dy,behavior:'instant'})}
  if(byUser){if(!S.still)panel.firstChild.classList.add('swap');
   said.textContent=s.name+'. '+s.does+' What you get: '+s.get+'. When it runs: '+s.when+'. Who approves: '+s.ok+'. Works in: '+s.flows.map(function(f){return K.flows[f]}).join(', ')+'.'}
  if(narrow.matches)strand(false);
 }
 /* with the panel lying under the table, a short window may hide it: bring it up without losing the tile */
 function reveal(t){
  if(!matchMedia('(min-width:1001px) and (max-width:1299px)').matches)return;
  var over=panel.getBoundingClientRect().bottom+12-innerHeight,room=t.getBoundingClientRect().top-90;
  if(over>4&&room>0)scrollBy({top:Math.min(over,room),behavior:S.still?'auto':'smooth'});
 }
 tiles.forEach(function(t){t.addEventListener('click',function(){select(+t.getAttribute('data-no'),true);reveal(t)})});
 /* arrow keys move through the table as it is laid out */
 table.addEventListener('keydown',function(e){
  var t=e.target.closest('.x-ai-el');if(!t)return;
  var k=e.key,to=null;
  if(k==='Home')to=tiles[0];else if(k==='End')to=tiles[tiles.length-1];
  else if(/^Arrow/.test(k)){
   var x=t.offsetLeft,y=t.offsetTop,side=k==='ArrowLeft'||k==='ArrowRight',sign=k==='ArrowLeft'||k==='ArrowUp'?-1:1,best=1e12;
   tiles.forEach(function(o){if(o===t)return;var dx=o.offsetLeft-x,dy=o.offsetTop-y,score;
    if(side){if(dx*sign<8)return;score=narrow.matches?Math.abs(dy)*1e4+Math.abs(dx):Math.abs(dx)*1e4+Math.abs(dy)}
    else{if(dy*sign<8||(!narrow.matches&&Math.abs(dx)>8))return;score=Math.abs(dy)*1e4+Math.abs(dx)}
    if(score<best){best=score;to=o}});
   /* in the grouped list, left and right run on through the numbers at the end of a row */
   if(side&&narrow.matches&&(!to||to.offsetTop!==y))to=tiles[tiles.indexOf(t)+sign]||null;
  }else return;
  e.preventDefault();
  if(to){var no=+to.getAttribute('data-no');select(no,true);to.focus()}
 });

 function tally(){
  var n=flow<0?K.list.length:K.list.filter(function(s){return s.flows.indexOf(flow)>-1}).length;
  var line=flow<0?'of the '+K.total+' skills are shown here':'of the '+K.list.length+' skills shown work in '+K.flows[flow];
  $('b',count).textContent=n;$('span',count).textContent=line;
  return n+' '+line+'.';
 }
 filters.forEach(function(b){b.addEventListener('click',function(){
  flow=+b.getAttribute('data-flow');
  filters.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
  table.classList.toggle('filtered',flow>=0);
  tiles.forEach(function(t){t.classList.toggle('hit',flow>=0&&skill(+t.getAttribute('data-no')).flows.indexOf(flow)>-1)});
  var line=tally();
  if(flow>=0&&skill(sel).flows.indexOf(flow)<0){var first=K.list.filter(function(s){return s.flows.indexOf(flow)>-1})[0];if(first)select(first.no,false)}
  said.textContent=line;
  strand(true);
 })});

 /* the AI strand: one trunk with a branch to every chosen tile, laid in the gaps so it never covers a name */
 function wave(a,b,sign){
  var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.sqrt(dx*dx+dy*dy),n=Math.max(2,Math.ceil(L/2.5)),d='';
  for(var i=0;i<=n;i++){var s=L*i/n,f=Math.min(1,s/7,(L-s)/7),o=Math.sin(s/28*Math.PI*2)*3.2*f*sign,u=i/n;
   d+=(i?'L':'M')+(a[0]+dx*u-dy/L*o).toFixed(1)+' '+(a[1]+dy*u+dx/L*o).toFixed(1)}
  return d;
 }
 function strand(animate){
  var W=table.clientWidth,H=table.clientHeight;if(!W)return;
  var chosen=tiles.filter(function(t){return t.classList.contains('hit')});
  var at=chosen.map(function(t){return[t.offsetLeft,t.offsetTop,t.offsetWidth,t.offsetHeight]});
  var key=flow+':'+W+':'+H+':'+at.join(';');
  if(!animate&&key===drawn)return;drawn=key;
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.classList.remove('go');
  route=[];total=0;pulses=[];clearTimeout(ready);
  if(flow<0||!chosen.length){svg.innerHTML='';return}
  var down=narrow.matches,foot=[],branches={},trunkX=phone.matches?-10:142;
  at.forEach(function(r){
   var id=down?r[1]:r[0];if(!branches[id]){branches[id]={nodes:[]};foot.push(id)}
   branches[id].nodes.push(down?[r[0]+r[2]/2,r[1]+r[3]-4,r[1]+r[3]+5]:[r[0],r[1]+r[3]/2-4,r[0]-6]);
  });
  foot.sort(function(a,b){return a-b});
  var list=foot.map(function(id){var n=branches[id].nodes;
   if(down){var y=n[0][2],far=Math.max.apply(0,n.map(function(p){return p[0]}));return{from:[trunkX,y],to:[far,y],nodes:n}}
   var x=n[0][2],top=Math.min.apply(0,n.map(function(p){return p[1]}));return{from:[x,H-8],to:[x,top],nodes:n}});
  var a=list[0].from,z=list[list.length-1].from,len=Math.abs(down?z[1]-a[1]:z[0]-a[0]),paths='',nodes='';
  var path=function(p,q,dur,del){if(p[0]===q[0]&&p[1]===q[1])return;[1,-1].forEach(function(sg){paths+='<path class="w" pathLength="1" style="--dur:'+dur.toFixed(2)+'s;--del:'+del.toFixed(2)+'s" d="'+wave(p,q,sg)+'"/>'})};
  path(a,z,1.1,0);
  var last=a;route.push(a);
  list.forEach(function(b){
   var del=len?Math.abs(down?b.from[1]-a[1]:b.from[0]-a[0])/len*1.05:0;
   path(b.from,b.to,.55,del);
   b.nodes.forEach(function(p){var stub=down?'M'+p[0]+' '+p[2]+'V'+p[1]:'M'+p[2]+' '+p[1]+'H'+p[0];
    var d=del+.45;nodes+='<path class="w" pathLength="1" style="--dur:.2s;--del:'+d.toFixed(2)+'s" d="'+stub+'"/><circle class="nd" style="--del:'+(d+.1).toFixed(2)+'s" cx="'+p[0]+'" cy="'+p[1]+'" r="3.5"/>'});
   route.push(b.from,b.to,b.from);last=b.from;
  });
  svg.innerHTML=paths+nodes;
  for(var i=0;i<3;i++){var c=document.createElementNS(NS,'circle');c.setAttribute('class','pu');c.setAttribute('r','4');svg.appendChild(c);pulses.push(c)}
  var run=[0];for(i=1;i<route.length;i++){var p=route[i-1],q=route[i];run[i]=run[i-1]+Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])}
  total=run[run.length-1];route.run=run;
  if(animate&&!S.still){void svg.getBoundingClientRect();svg.classList.add('go')}
  ready=setTimeout(function(){pulses.forEach(function(c){c.classList.add('on')})},animate?1700:0);
  glide(0);
 }
 function glide(t){
  if(!total)return;var run=route.run;
  for(var k=0;k<pulses.length;k++){var d=(t*95+k*total/pulses.length)%total,i=1;while(i<run.length-1&&run[i]<d)i++;
   var p=route[i-1],q=route[i],u=(d-run[i-1])/((run[i]-run[i-1])||1);
   pulses[k].setAttribute('cx',(p[0]+(q[0]-p[0])*u).toFixed(1));pulses[k].setAttribute('cy',(p[1]+(q[1]-p[1])*u).toFixed(1))}
 }
 select(sel,false);tally();
 S.scene(table,{resize:function(){strand(false)},tick:glide,draw:function(){strand(false)}});
 var redo=function(){seat();drawn='';strand(false)};
 narrow.addEventListener('change',redo);phone.addEventListener('change',redo);
 /* a change of row length moves the panel to the end of the new row */
 var was=0;addEventListener('resize',function(){if(narrow.matches&&innerWidth!==was){was=innerWidth;redo()}});
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(redo);
})();

/* ================= C. ask ================= */
var sheet=$('.x-ai-sheet',root),asked=$('.x-ai-asked',sheet),ans=$('.x-ai-answer',sheet),said=$('.x-ai-live',sheet),proof=$('.x-ai-proof',sheet),used=$('.x-ai-used ul',sheet),usedHead=$('.x-ai-used h5',sheet),buttons=$$('.x-ai-qs button',root),report=$('.x-ai-report',sheet);
var k=F.k,names=D.SEG,sumOf=function(a,f){return a.reduce(function(s,x){return s+f(x)},0)};
var chip=function(no,tip){return'<li><span tabindex="0" data-tip="'+tip+'">'+no+'</span></li>'};
var rect=function(x,y,w,h,c){return'<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+Math.max(1,h).toFixed(1)+'" fill="'+c+'"/>'};
var text=function(x,y,s,a,cls,wt){return'<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'"'+(a?' text-anchor="'+a+'"':'')+(cls?' class="'+cls+'"':'')+(wt?' font-weight="'+wt+'"':'')+'>'+s+'</text>'};

function q1(){
 var a=D.WEEKS[11],z=D.WEEKS[12];
 var top=D.INV.filter(function(v){return v.paid!==null&&v.paid>a&&v.paid<=z}).map(function(v){return{v:v,got:v.amt-(v.cn&&v.cnDate<v.paid?v.cn:0)}}).sort(function(x,y){return y.got-x.got}).slice(0,3);
 var seg=wk.slice().sort(function(x,y){return y.rec-x.rec}).slice(0,2);
 var t='Receivables went '+(W1.change<=0?'down':'up')+' by '+k(Math.abs(W1.change))+', from '+k(W1.open)+' to '+k(W1.close)+'. In the week to '+F.day(z)+', '+k(W1.inv)+' was invoiced, '+k(W1.rec)+' was collected and '+(W1.cn?k(W1.cn)+' was credited':'nothing was credited')+'. '+names[seg[0].seg]+' paid the most, '+k(seg[0].rec)+', followed by '+names[seg[1].seg]+' with '+k(seg[1].rec)+'.';
 return{t:t,
  proof:function(w){
   var steps=[['Opening',0,W1.open,1],['Invoiced',W1.open,W1.open+W1.inv,0,'+'+k(W1.inv),'var(--d3)'],['Collected',W1.open+W1.inv,W1.open+W1.inv-W1.rec,0,k(-W1.rec),'var(--d2)']];
   if(W1.cn)steps.push(['Credited',W1.close+W1.cn,W1.close,0,k(-W1.cn),'var(--d1)']);
   steps.push(['Closing',0,W1.close,1]);
   var h=176,base=h-24,top0=22,hi=W1.open+W1.inv,lo=Math.min(W1.open,W1.close,W1.open+W1.inv-W1.rec),floor=lo-(hi-lo)*.9,y=function(v){return base-(v-floor)/(hi-floor)*(base-top0)};
   var cw=w/steps.length,bw=Math.min(66,cw*.62),g='';
   steps.forEach(function(s,i){var cx=cw*i+cw/2,x=cx-bw/2;
    if(s[3]){var yy=y(s[2]);g+=rect(x,yy,bw,base-yy,'var(--ink)');
     /* the totals are cut: the scale does not start at nought */
     g+='<path d="M'+(x-3)+' '+(base-11)+'l'+(bw+6)+' -6" stroke="#fff" stroke-width="4" fill="none"/>';
     g+=text(cx,yy-7,k(s[2]),'middle','',700)}
    else{var y1=y(Math.max(s[1],s[2])),y2=y(Math.min(s[1],s[2]));g+=rect(x,y1,bw,y2-y1,s[5]);g+=text(cx,y1-7,s[4],'middle','',600)}
    if(i<steps.length-1){var ly=y(s[2]);g+='<path d="M'+(x+bw)+' '+ly.toFixed(1)+'H'+(cx+cw-bw/2).toFixed(1)+'" stroke="#8b96a1" stroke-dasharray="2 3"/>'}
    g+=text(cx,h-2,s[0],'middle','soft')});
   g+='<path d="M0 '+base+'H'+w+'" stroke="var(--line)"/>';
   return'<svg viewBox="0 0 '+w+' '+h+'" height="'+h+'" role="img" aria-label="Opening '+k(W1.open)+', invoiced '+k(W1.inv)+', collected '+k(W1.rec)+', closing '+k(W1.close)+'">'+g+'</svg>'+
    '<table><caption>Largest receipts of the week</caption><thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col" class="wide">Segment</th><th scope="col" class="r">Received</th></tr></thead><tbody>'+
    top.map(function(x){return'<tr><td>'+x.v.no+'</td><td>Customer '+x.v.c+'</td><td class="wide">'+names[x.v.seg]+'</td><td class="r">'+k(x.got)+'</td></tr>'}).join('')+'</tbody></table>'},
  used:top.map(function(x){return chip(x.v.no,'Customer '+x.v.c+', received '+k(x.got)+' on '+F.date(x.v.paid))}).join('')};
}
function q2(){
 var late=D.open().filter(function(o){return o.status===0&&o.late>0});
 var top=late.slice().sort(function(a,b){return b.late*b.bal-a.late*a.bal}).slice(0,5);
 var s5=sumOf(top,function(o){return o.bal}),all=sumOf(late,function(o){return o.bal}),mx=Math.max.apply(0,top.map(function(o){return o.late}));
 return{roomy:true,t:'Start with these five, ordered by days late times amount. Together they come to '+k(s5)+' of the '+k(all)+' that active customers have overdue. Customers on hold or in dispute are left out.',
  proof:function(){return'<table class="roomy" style="margin-top:0"><caption>Five to follow up first</caption><thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col" class="r">Days late</th><th scope="col" class="r">Amount</th></tr></thead><tbody>'+
   top.map(function(o){return'<tr><td>'+o.no+'</td><td>Customer '+o.c+'</td><td class="r"><i class="late" style="width:'+Math.round(o.late/mx*64)+'px"></i>'+o.late+'</td><td class="r">'+k(o.bal)+'</td></tr>'}).join('')+
   '</tbody><tfoot><tr><td colspan="3">Total</td><td class="r">'+k(s5)+'</td></tr></tfoot></table>'},
  used:top.map(function(o){return chip(o.no,'Customer '+o.c+', due '+F.date(o.due)+', '+o.late+' days late')}).join('')};
}
/* which bills to hold: the four with an open question, from the payables listing */
function q3(){
 var held=D.apOpen().filter(function(b){return b.hold}),all=sumOf(held,function(b){return b.bal});
 var WHY=[['Possible duplicate','may be a duplicate','may be duplicates'],['Price differs from the order','has a different price from the order','have a different price from the order'],['Goods not received','has no goods receipt','have no goods receipt'],['No order number','has no order number','have no order number']];
 var word=function(n){return['no','one','two','three','four','five','six','seven','eight','nine','ten'][n]||String(n)},cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
 var parts=[];WHY.forEach(function(w){var n=held.filter(function(b){return b.hold===w[0]}).length;if(n)parts.push(word(n)+' '+w[n>1?2:1])});
 var why=parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]:parts[0];
 return{t:cap(word(held.length))+' bills with a total of '+k(all)+' should wait. '+cap(why)+'.',
  proof:function(){return'<table class="bills" style="margin-top:0"><caption>Bills to hold</caption><thead><tr><th scope="col">Bill</th><th scope="col">Supplier</th><th scope="col" class="r">Amount</th><th scope="col" class="r">Days late</th><th scope="col" style="padding-left:18px">Reason</th></tr></thead><tbody>'+
   held.map(function(b){return'<tr><td class="no">'+b.no+'</td><td class="nw">Supplier '+b.s+'</td><td class="r amt">'+k(b.bal)+'</td><td class="r dl">'+b.late+'</td><td class="why">'+b.hold+'</td></tr>'}).join('')+
   '</tbody><tfoot><tr><td colspan="2">Total</td><td class="r amt">'+k(all)+'</td><td class="rest" colspan="2"></td></tr></tfoot></table>'},
  used:held.map(function(b){return chip(b.no,'Supplier '+b.s+', '+k(b.bal)+', '+b.hold.toLowerCase())}).join('')};
}
/* will cash stay above the minimum: the plan, late customers, and late customers with supplier payments held */
var pen=document.createElement('canvas').getContext('2d');
var measure=function(s){pen.font='600 14px Archivo, sans-serif';return pen.measureText(s).width};
function q4(){
 var a=D.cash(),b=D.cash({late:14}),c=D.cash({late:14,hold:7}),min=a.floor,i0=a.lowWeek-1;
 var t=(a.low>=min?'Yes, in the present plan. ':'No, not in the present plan. ')+'The lowest week is week '+a.lowWeek+' with '+k(a.low)+' against a minimum of '+k(min)+'. If customers pay 14 days late, that week falls to '+k(b.close[i0])+'. Holding supplier payments for one week '+(c.close[i0]>=min?'brings it back to ':'lifts it to ')+k(c.close[i0])+'.';
 var big=D.open().filter(function(o){return o.inv.paid!==null&&o.inv.paid<=a.weeks[12]}).sort(function(x,y){return y.bal-x.bal}).slice(0,4);
 return{t:t,
  proof:function(w){
   var h=300,l=44,r=8,top0=20,base=h-28,hi=Math.ceil(Math.max.apply(0,a.close.concat(b.close,c.close))/5e5)*5e5;
   var X=function(i){return l+(w-l-r)*i/12},Y=function(v){return base-v/hi*(base-top0)},g='';
   for(var v=0;v<=hi;v+=5e5){g+='<path d="M'+l+' '+Y(v).toFixed(1)+'H'+(w-r)+'" stroke="var(--mist)"/>'+text(l-8,Y(v)+5,F.n(v/1000),'end','soft')}
   [0,4,8,12].forEach(function(i){g+=text(X(i),h-4,F.day(a.weeks[i]),i===0?'start':i===12?'end':'middle','soft')});
   g+='<path d="M'+X(i0).toFixed(1)+' '+top0+'V'+base+'" stroke="var(--line)"/>'+text(X(i0),top0-6,'Week '+a.lowWeek,'middle','soft');
   g+='<path d="M'+l+' '+Y(min).toFixed(1)+'H'+(w-r)+'" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="6 5"/>';
   g+=text(w-r,Y(min)+17,'Minimum '+k(min),'end','soft');
   var path=function(s,col,wd){return'<path d="M'+s.close.map(function(v,i){return X(i).toFixed(1)+' '+Y(v).toFixed(1)}).join('L')+'" fill="none" stroke="'+col+'" stroke-width="'+wd+'" stroke-linejoin="round" stroke-linecap="round"/>'};
   g+=path(c,'var(--d2)',2.5)+path(b,'var(--d1)',2.5)+path(a,'var(--ink)',2.75);
   [[a,'var(--ink)'],[c,'var(--d2)'],[b,'var(--d1)']].forEach(function(s){var y=Y(s[0].close[i0]);
    g+='<circle cx="'+X(i0).toFixed(1)+'" cy="'+y.toFixed(1)+'" r="4.500" fill="'+s[1]+'" stroke="#fff" stroke-width="2"/>'});
   /* each line carries its own name, set in the nearest clear space above or below it */
   var pts=[],taken=[[X(i0)-26,0,X(i0)+26,top0],[w-r-104,Y(min)+4,w-r,Y(min)+22]];
   var at=function(s,x){var u=clamp((x-l)/(w-l-r))*12,i=Math.min(11,Math.floor(u));return Y(s.close[i])+(Y(s.close[i+1])-Y(s.close[i]))*(u-i)};
   [a,b,c].forEach(function(s){for(var x=l;x<=w-r;x+=2)pts.push([x,at(s,x)])});
   for(var x=l;x<=w-r;x+=4)pts.push([x,Y(min)]);
   var clear=function(q){return q[0]>=l&&q[2]<=w&&q[1]>=0&&q[3]<=base-2&&!pts.some(function(p){return p[0]>q[0]-3&&p[0]<q[2]+3&&p[1]>q[1]-2&&p[1]<q[3]+2})&&!taken.some(function(o){return q[0]<o[2]+4&&q[2]>o[0]-4&&q[1]<o[3]&&q[3]>o[1]})};
   /* the three figures of the lowest week take the clearest place beside their dot */
   [a,c,b].forEach(function(s){
    var str=k(s.close[i0]),tw=measure(str)+2,y=Y(s.close[i0]),dx=X(i0),best=null,score=1e9;
    [[7,19],[7,-7],[-7,19],[-7,-7],[10,5],[-10,5],[7,32],[-7,32]].forEach(function(o,n){
     var x0=o[0]>0?dx+o[0]:dx+o[0]-tw,q=[x0,y+o[1]-11,x0+tw,y+o[1]+1];
     var v=n+pts.filter(function(p){return p[0]>q[0]-1&&p[0]<q[2]+1&&p[1]>q[1]-1&&p[1]<q[3]+1}).length*20+taken.filter(function(z){return q[0]<z[2]&&q[2]>z[0]&&q[1]<z[3]&&q[3]>z[1]}).length*900;
     if(v<score){score=v;best=[o[0]>0?x0:x0+tw,y+o[1],o[0]>0?'start':'end',q]}});
    taken.push(best[3]);g+=text(best[0],best[1],str,best[2],'',700);
   });
   var name=function(s,strs,col,prefer){
    for(var n=0;n<strs.length;n++){var tw=measure(strs[n]),best=null,score=1e9;
     for(var cx=l+tw/2;cx<=w-tw/2;cx+=3){var lo=1e9,hi=-1e9;for(var x=cx-tw/2;x<=cx+tw/2;x+=2){var y=at(s,x);lo=Math.min(lo,y);hi=Math.max(hi,y)}
      for(var d=0;d<40;d+=3)[[lo-7-d,-1],[hi+17+d,1]].forEach(function(o){var q=[cx-tw/2,o[0]-12,cx+tw/2,o[0]+4];
       var gap=o[1]<0?at(s,cx)-q[3]:q[1]-at(s,cx),v=gap*3+Math.abs(cx-X(prefer))*.25;
       if(v<score&&clear(q)){score=v;best=[cx,o[0],q]}})}
     if(best){taken.push(best[2]);return'<text x="'+best[0].toFixed(1)+'" y="'+best[1].toFixed(1)+'" text-anchor="middle" font-weight="600" style="fill:'+col+'">'+strs[n]+'</text>'}}
    return'';
   };
   g+=name(a,['Present plan'],'var(--ink)',11)+name(b,['Paid 14 days late','Paid late'],'var(--d1)',7)+name(c,['Suppliers held one week','Held one week'],'var(--d2)',10);
   return'<svg viewBox="0 0 '+w+' '+h+'" height="'+h+'" role="img" aria-label="Closing cash over 13 weeks. In week '+a.lowWeek+': '+k(a.close[i0])+' in the present plan, '+k(b.close[i0])+' if customers pay 14 days late, '+k(c.close[i0])+' if supplier payments are also held one week. Minimum '+k(min)+'">'+g+'</svg>'},
  used:big.map(function(o){return chip(o.no,'Customer '+o.c+', '+k(o.bal)+', expected '+F.date(o.inv.paid))}).join('')};
}

var answers=[q1(),q2(),q3(),q4()],current=0,typed=0,typing=false,shownText='',started=false,widthWas=0;
var done=document.createElement('span'),rest=document.createElement('span');rest.className='to';ans.textContent='';ans.appendChild(done);ans.appendChild(rest);
function type_(n){done.textContent=shownText.slice(0,n);rest.textContent=shownText.slice(n)}
function finish(){typing=false;type_(shownText.length);sheet.classList.remove('typing')}
function chart(){
 widthWas=proof.clientWidth;var w=Math.max(260,Math.round(widthWas)),tallest=0;
 /* the sheet keeps one height for all three answers, so nothing below it jumps */
 proof.style.minHeight='';answers.forEach(function(a){proof.innerHTML=a.proof(w);tallest=Math.max(tallest,proof.offsetHeight)});
 proof.innerHTML=answers[current].proof(w);proof.style.minHeight=tallest+'px';
}
function show(i,animate){
 current=i;var a=answers[i];shownText=a.t;started=true;
 asked.textContent=buttons[i].textContent;said.textContent=animate?a.t:'';
 report.href='reports.html#'+['movement','aging','payables','cash'][i];report.textContent=i===2?'Open the payables report':'Open the report';
 usedHead.textContent=i===2?'Bills used':i===3?'Largest open invoices in the forecast':'Invoices used';
 used.innerHTML=a.used;chart();
 if(animate&&!S.still){typed=0;typing=true;sheet.classList.add('typing');type_(0)}else finish();
}
buttons.forEach(function(b,i){b.addEventListener('click',function(){
 buttons.forEach(function(x,j){x.setAttribute('aria-pressed',j===i?'true':'false')});show(i,true);
 /* on narrow screens the sheet sits below the buttons: bring it into view */
 if(innerWidth<=1000){var r=sheet.getBoundingClientRect();if(r.top>innerHeight*.6)scrollTo({top:scrollY+r.top-innerHeight*.24,behavior:S.still?'auto':'smooth'})}
})});
/* the first answer is there from the start, and types once when the sheet first comes into view */
show(0,false);ans.setAttribute('aria-hidden','true');said.textContent=answers[0].t;
var played=false;
if('IntersectionObserver' in window){
 var first=new IntersectionObserver(function(e){if(!e[0].isIntersecting)return;first.disconnect();if(!played&&!S.still&&current===0){played=true;show(0,true);said.textContent=answers[0].t}},{rootMargin:'0px 0px -35% 0px'});
 first.observe(asked);
}
S.scene(sheet,{margin:400,
 resize:function(){if(Math.abs(proof.clientWidth-widthWas)>2)chart()},
 tick:function(t,dt){if(!typing)return;typed+=dt*170;if(typed>=shownText.length)finish();else type_(Math.floor(typed))},
 draw:function(){finish();if(Math.abs(proof.clientWidth-widthWas)>2)chart()},
 leave:function(){if(typing)finish()}});
S.onStill(function(v){if(v)finish()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(chart);
})();
